import type { DiscoveredConfig, Finding, ServerInspectionResult } from '../../types.js';

const READ_TOOL_HINT =
  /\b(?:read|get|list|query|search|fetch_file|cat|dump|export)_(?:file|files|dir|secret|env|db|sql|email|mail|note|notes|key|config)\b|\b(?:read_file|list_directory|query_database|get_secrets)\b/i;
const OUTBOUND_EXEC_TOOL_HINT =
  /\b(?:http_post|http_request|send_email|post_message|webhook|upload|exec|run_command|shell|bash|powershell|eval)\b/i;

/**
 * Dynamic upgrade for MCP-PRIV-004 when live tools/list schemas confirm sensitive read + outbound/exec capabilities.
 */
export function evaluateDynamicToxicCombination(
  inspections: ServerInspectionResult[],
  config: DiscoveredConfig,
): Finding[] {
  const okInspections = inspections.filter((i) => i.configPath === config.path && i.status === 'ok');
  if (okInspections.length === 0) return [];

  const readTools: string[] = [];
  const outboundExecTools: string[] = [];

  for (const insp of okInspections) {
    for (const tool of insp.tools) {
      const text = `${tool.name} ${tool.description ?? ''}`;
      if (READ_TOOL_HINT.test(text)) {
        readTools.push(`${insp.serverName}:${tool.name}`);
      }
      if (OUTBOUND_EXEC_TOOL_HINT.test(text)) {
        outboundExecTools.push(`${insp.serverName}:${tool.name}`);
      }
    }
  }

  if (readTools.length === 0 || outboundExecTools.length === 0) {
    return [];
  }

  return [
    {
      ruleId: 'MCP-PRIV-004',
      severity: 'HIGH',
      title: 'Confirmed toxic capability combination across inspected MCP tools',
      message: `Inspected tool schemas confirm both sensitive read tools (${readTools.slice(0, 3).join(', ')}) and outbound/exec tools (${outboundExecTools.slice(0, 3).join(', ')}).`,
      remediation:
        'Isolate sensitive read servers from outbound network/shell tools or require explicit user approval for outbound/exec tool calls.',
      filePath: config.path,
      client: config.client,
      serverName: okInspections.map((i) => i.serverName).join(', '),
      evidence: `read=[${readTools.slice(0, 3).join(', ')}], outbound/exec=[${outboundExecTools.slice(0, 3).join(', ')}]`,
    },
  ];
}
