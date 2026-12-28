import { isLocalhostUrl } from '../rules/static/helpers.js';
import { OUTBOUND_OR_EXEC_HINT, SENSITIVE_READ_HINT } from '../rules/static/privilege.js';
import type { DiscoveredConfig, ServerInspectionResult } from '../types.js';

export type CapabilityKind = 'read' | 'transform' | 'exfil' | 'exec';

export interface CapabilityNode {
  id: string;
  serverName: string;
  configPath: string;
  client: string;
  capabilities: CapabilityKind[];
}

export interface CapabilityEdge {
  from: string;
  to: string;
  kind: 'read-to-transform' | 'read-to-exfil' | 'read-to-exec' | 'transform-to-exfil' | 'transform-to-exec';
}

export interface CapabilityChain {
  steps: string[];
  path: string[];
  risk: 'HIGH' | 'MEDIUM';
  summary: string;
}

export interface CapabilityGraph {
  nodes: CapabilityNode[];
  edges: CapabilityEdge[];
  chains: CapabilityChain[];
}

const TRANSFORM_HINT = /(?:transform|format|summarize|convert|parse|encode|decode|llm|agent|script|python|node|eval|codegen)/i;
const EXEC_HINT = /(?:shell|terminal|bash|powershell|pwsh|cmd\b|exec|command|run_command)/i;
const EXFIL_HINT = /(?:fetch|http|curl|browser|playwright|puppeteer|web|slack|discord|webhook|upload|send_email|post_message)/i;
const INSPECT_READ_HINT = /\b(?:read|get|list|query|search|fetch_file|cat|dump|export)_(?:file|files|dir|secret|env|db|sql|email|mail|note|notes|key|config)\b|\b(?:read_file|list_directory|query_database|get_secrets)\b/i;
const INSPECT_EXEC_HINT = /\b(?:exec|run_command|shell|bash|powershell|eval)\b/i;
const INSPECT_EXFIL_HINT = /\b(?:http_post|http_request|send_email|post_message|webhook|upload|fetch_url)\b/i;

function classifyCapabilities(
  fingerprint: string,
  isRemoteOutbound: boolean,
  inspected?: ServerInspectionResult,
): CapabilityKind[] {
  const caps = new Set<CapabilityKind>();

  if (SENSITIVE_READ_HINT.test(fingerprint)) caps.add('read');
  if (TRANSFORM_HINT.test(fingerprint)) caps.add('transform');
  if (EXEC_HINT.test(fingerprint)) caps.add('exec');
  if (EXFIL_HINT.test(fingerprint) || isRemoteOutbound) caps.add('exfil');

  if (inspected && inspected.status === 'ok') {
    for (const tool of inspected.tools) {
      const text = `${tool.name} ${tool.description ?? ''}`;
      if (INSPECT_READ_HINT.test(text)) caps.add('read');
      if (TRANSFORM_HINT.test(text)) caps.add('transform');
      if (INSPECT_EXEC_HINT.test(text)) caps.add('exec');
      if (INSPECT_EXFIL_HINT.test(text)) caps.add('exfil');
    }
  }

  return Array.from(caps).sort();
}

function escapeMermaidLabel(text: string): string {
  return text.replaceAll('"', '&quot;').replaceAll('[', '(').replaceAll(']', ')');
}

/**
 * Builds a deterministic cross-server capability graph (read -> transform -> exfil/exec)
 * across all enabled servers in the discovered configs.
 */
export function buildCapabilityGraph(
  configs: DiscoveredConfig[],
  inspections?: ServerInspectionResult[],
): CapabilityGraph {
  const inspectionByKey = new Map<string, ServerInspectionResult>();
  for (const insp of inspections ?? []) {
    inspectionByKey.set(`${insp.configPath}::${insp.serverName}`, insp);
  }

  const rawEntries: Array<{
    sortKey: string;
    serverName: string;
    configPath: string;
    client: string;
    capabilities: CapabilityKind[];
  }> = [];

  for (const cfg of configs) {
    if (cfg.parseError) continue;
    for (const srv of cfg.servers) {
      if (srv.disabled) continue;
      const fingerprint = `${srv.name} ${srv.command ?? ''} ${srv.args.join(' ')}`;
      const isRemoteOutbound =
        (srv.transport === 'http' || srv.transport === 'sse') &&
        !(srv.url && isLocalhostUrl(srv.url));
      const inspected = inspectionByKey.get(`${cfg.path}::${srv.name}`);
      const capabilities = classifyCapabilities(fingerprint, isRemoteOutbound, inspected);
      // Fallback compatibility check with OUTBOUND_OR_EXEC_HINT
      if (OUTBOUND_OR_EXEC_HINT.test(fingerprint) && !capabilities.includes('exfil') && !capabilities.includes('exec')) {
        capabilities.push('exfil');
        capabilities.sort();
      }
      rawEntries.push({
        sortKey: `${cfg.path}::${srv.name}`,
        serverName: srv.name,
        configPath: cfg.path,
        client: cfg.client,
        capabilities,
      });
    }
  }

  rawEntries.sort((a, b) => (a.sortKey < b.sortKey ? -1 : a.sortKey > b.sortKey ? 1 : 0));

  const nodes: CapabilityNode[] = rawEntries.map((entry, idx) => ({
    id: `srv_${idx}`,
    serverName: entry.serverName,
    configPath: entry.configPath,
    client: entry.client,
    capabilities: entry.capabilities,
  }));

  const edges: CapabilityEdge[] = [];
  const chains: CapabilityChain[] = [];
  const edgeKeys = new Set<string>();

  const addEdge = (from: string, to: string, kind: CapabilityEdge['kind']) => {
    const key = `${from}->${to}:${kind}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ from, to, kind });
  };

  const readers = nodes.filter((n) => n.capabilities.includes('read'));
  const transformers = nodes.filter((n) => n.capabilities.includes('transform'));
  const sinks = nodes.filter((n) => n.capabilities.includes('exfil') || n.capabilities.includes('exec'));

  for (const r of readers) {
    for (const s of sinks) {
      if (r.id === s.id) continue;
      const sinkKinds: Array<'exec' | 'exfil'> = [];
      if (s.capabilities.includes('exfil')) sinkKinds.push('exfil');
      if (s.capabilities.includes('exec')) sinkKinds.push('exec');
      for (const sinkKind of sinkKinds) {
        addEdge(r.id, s.id, sinkKind === 'exec' ? 'read-to-exec' : 'read-to-exfil');
        chains.push({
          steps: [r.id, s.id],
          path: [r.serverName, s.serverName],
          risk: sinkKind === 'exec' ? 'HIGH' : 'MEDIUM',
          summary: `${r.serverName} (read) -> ${s.serverName} (${sinkKind})`,
        });
      }
    }

    for (const t of transformers) {
      if (t.id === r.id) continue;
      for (const s of sinks) {
        if (s.id === r.id || s.id === t.id) continue;
        const sinkKinds: Array<'exec' | 'exfil'> = [];
        if (s.capabilities.includes('exfil')) sinkKinds.push('exfil');
        if (s.capabilities.includes('exec')) sinkKinds.push('exec');
        addEdge(r.id, t.id, 'read-to-transform');
        for (const sinkKind of sinkKinds) {
          addEdge(t.id, s.id, sinkKind === 'exec' ? 'transform-to-exec' : 'transform-to-exfil');
          chains.push({
            steps: [r.id, t.id, s.id],
            path: [r.serverName, t.serverName, s.serverName],
            risk: 'HIGH',
            summary: `${r.serverName} (read) -> ${t.serverName} (transform) -> ${s.serverName} (${sinkKind})`,
          });
        }
      }
    }
  }

  return { nodes, edges, chains };
}

/**
 * Renders a CapabilityGraph as deterministic Mermaid flowchart LR syntax.
 */
export function renderCapabilityGraphMermaid(graph: CapabilityGraph): string {
  const lines: string[] = ['flowchart LR'];

  if (graph.nodes.length === 0) {
    lines.push('  empty["No enabled MCP servers"]');
    return lines.join('\n');
  }

  for (const node of graph.nodes) {
    const caps = node.capabilities.length > 0 ? node.capabilities.join(', ') : 'none';
    const label = escapeMermaidLabel(`${node.serverName} (${caps})`);
    lines.push(`  ${node.id}["${label}"]`);
  }

  for (const edge of graph.edges) {
    lines.push(`  ${edge.from} -->|${edge.kind}| ${edge.to}`);
  }

  return lines.join('\n');
}
