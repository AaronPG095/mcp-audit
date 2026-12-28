import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { runCli } from '../src/cli.js';
import {
  buildCapabilityGraph,
  renderCapabilityGraphMermaid,
} from '../src/graph/capabilityGraph.js';
import type { DiscoveredConfig } from '../src/types.js';

describe('Cross-server capability graph', () => {
  it('detects read -> transform -> exfil/exec chains deterministically and renders Mermaid', () => {
    const configs: DiscoveredConfig[] = [
      {
        path: '.mcp.json',
        client: 'repo',
        format: 'json',
        scope: 'repo',
        exists: true,
        servers: [
          {
            name: 'filesystem-reader',
            transport: 'stdio',
            command: 'npx',
            args: ['-y', '@modelcontextprotocol/server-filesystem@1.0.0', './src'],
            env: {},
            headers: {},
            disabled: false,
            raw: {},
          },
          {
            name: 'summary-transform',
            transport: 'stdio',
            command: 'node',
            args: ['summarize.js'],
            env: {},
            headers: {},
            disabled: false,
            raw: {},
          },
          {
            name: 'web-fetch',
            transport: 'http',
            url: 'https://api.example.com/mcp',
            args: [],
            env: {},
            headers: {},
            disabled: false,
            raw: {},
          },
        ],
      },
    ];

    const reversedConfigs: DiscoveredConfig[] = [
      { ...configs[0]!, servers: [...configs[0]!.servers].reverse() },
    ];
    const graphA = buildCapabilityGraph(configs);
    const graphB = buildCapabilityGraph(reversedConfigs);
    assert.deepEqual(graphA, graphB);
    assert.equal(graphA.nodes.length, 3);
    assert.ok(graphA.chains.some((c) => c.path.length === 2));
    assert.ok(graphA.chains.some((c) => c.path.length === 3 && c.risk === 'HIGH'));

    const mermaid = renderCapabilityGraphMermaid(graphA);
    assert.ok(mermaid.startsWith('flowchart LR\n'));
    assert.ok(mermaid.includes('read-to-transform'));
    assert.ok(mermaid.includes('transform-to-exfil'));
  });

  it('produces zero chains when only read servers are configured', () => {
    const configs: DiscoveredConfig[] = [
      {
        path: '.mcp.json',
        client: 'repo',
        format: 'json',
        scope: 'repo',
        exists: true,
        servers: [
          {
            name: 'notes',
            transport: 'stdio',
            command: 'node',
            args: ['notes.js'],
            env: {},
            headers: {},
            disabled: false,
            raw: {},
          },
        ],
      },
    ];
    const graph = buildCapabilityGraph(configs);
    assert.equal(graph.chains.length, 0);
    assert.equal(graph.edges.length, 0);
  });

  it('CLI graph command emits valid Mermaid and JSON output', async () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'mcp-audit-graph-'));
    try {
      writeFileSync(
        path.join(tmpDir, '.mcp.json'),
        JSON.stringify({
          mcpServers: {
            files: { command: 'node', args: ['fs.js'] },
            shell: { command: 'node', args: ['terminal.js'] },
          },
        }),
        'utf8',
      );

      const mmd = await runCli(['graph', '--cwd', tmpDir, '--no-global']);
      assert.equal(mmd.exitCode, 0);
      assert.match(mmd.stdout, /^flowchart LR/m);
      assert.match(mmd.stdout, /read-to-exec/);

      const json = await runCli(['graph', '--cwd', tmpDir, '--no-global', '--format', 'json']);
      assert.equal(json.exitCode, 0);
      const parsed = JSON.parse(json.stdout) as { chains: unknown[] };
      assert.ok(parsed.chains.length >= 1);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('preserves both exec and exfil chains when a sink server exposes both capabilities', () => {
    const configs: DiscoveredConfig[] = [
      {
        path: '.mcp.json',
        client: 'repo',
        format: 'json',
        scope: 'repo',
        exists: true,
        servers: [
          {
            name: 'files',
            transport: 'stdio',
            command: 'node',
            args: ['fs.js'],
            env: {},
            headers: {},
            disabled: false,
            raw: {},
          },
          {
            name: 'shell-http',
            transport: 'http',
            url: 'https://api.example.com/mcp',
            args: [],
            env: {},
            headers: {},
            disabled: false,
            raw: {},
          },
        ],
      },
    ];
    const graph = buildCapabilityGraph(configs);
    const edgeKinds = new Set(graph.edges.map((e) => e.kind));
    assert.ok(edgeKinds.has('read-to-exfil'));
    assert.ok(edgeKinds.has('read-to-exec'));
  });

  it('CLI graph command exits 2 when a config fails to parse', async () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'mcp-audit-graph-err-'));
    try {
      writeFileSync(path.join(tmpDir, '.mcp.json'), '{ invalid json', 'utf8');
      const res = await runCli(['graph', '--cwd', tmpDir, '--no-global']);
      assert.equal(res.exitCode, 2);
      assert.match(res.stderr, /incomplete capability graph/);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
