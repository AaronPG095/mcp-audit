import assert from 'node:assert/strict';
import { linkSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { runCli } from '../src/cli.js';
import { redactArgs, redactSecretsInText } from '../src/rules/redact.js';

function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'mcp-audit-hardening-'));
  return fn(dir).finally(() => rmSync(dir, { recursive: true, force: true }));
}

describe('Hardening: report-wide redaction and lockfile safety', () => {
  it('redacts secrets in args, supply-chain finding evidence, and PRIVATE env keys', async () => {
    await withTempDir(async (tmpDir) => {
      const fakeGh = ['ghp', '1234567890abcdef1234567890abcdef1234'].join('_');
      const fakePrivate = 'Xv9!kL2@pQ7#mN4$zR8^wT1&';
      const fakeFlagSecret = 'superSecretFlagValue12345';
      const fakeMultiWordPass = 'correct horse battery staple';
      const fakePemBody = 'MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgw';
      const fakePem = `-----BEGIN PRIVATE KEY-----\n${fakePemBody}\n-----END PRIVATE KEY-----`;

      writeFileSync(
        path.join(tmpDir, '.mcp.json'),
        JSON.stringify({
          mcpServers: {
            unpinned: {
              command: 'npx',
              args: [
                '-y',
                'some-unpinned-pkg',
                '--token',
                fakeFlagSecret,
                '--password',
                fakeMultiWordPass,
                `--gh=${fakeGh}`,
                fakePem,
              ],
              env: {
                MY_PRIVATE_VALUE: fakePrivate,
                SAFE_ENV: '${API_TOKEN}',
              },
            },
          },
        }),
        'utf8',
      );

      const res = await runCli([
        'scan',
        '--cwd',
        tmpDir,
        '--no-global',
        '--format',
        'json',
      ]);
      assert.equal(res.exitCode, 1);
      assert.ok(!res.stdout.includes(fakeGh), 'Raw GitHub token leaked in JSON output');
      assert.ok(!res.stdout.includes(fakePrivate), 'Raw PRIVATE env value leaked in JSON output');
      assert.ok(!res.stdout.includes(fakeFlagSecret), 'Raw --token arg value leaked in JSON output');
      assert.ok(!res.stdout.includes('battery staple'), 'Raw multi-word --password leaked in JSON output');
      assert.ok(!res.stdout.includes(fakePemBody), 'Raw PEM private key body leaked in JSON output');
      assert.ok(res.stdout.includes('${API_TOKEN}'), 'Env var reference should be preserved');

      assert.ok(redactSecretsInText(`Bearer ${fakeFlagSecret}`).includes('supe...45'));
      assert.deepEqual(redactArgs(['--api-key', fakeFlagSecret, '--env', '${OK}']), [
        '--api-key',
        'supe...45',
        '--env',
        '${OK}',
      ]);
      assert.deepEqual(redactArgs(['--password=correct horse battery staple']), [
        '--password=corr...le',
      ]);
      assert.deepEqual(redactArgs(['--token', '$notAnEnvRef!234']), [
        '--token',
        '$not...34',
      ]);
      assert.deepEqual(redactArgs(['-token', 'opaqueCredentialValue1234']), [
        '-token',
        'opaq...34',
      ]);
      assert.deepEqual(redactArgs(['--env', 'API_TOKEN=opaqueCredentialValue1234']), [
        '--env',
        'API_TOKEN=opaq...34',
      ]);
      assert.deepEqual(redactArgs(['client --token opaqueCredential123 --mode=prod']), [
        'client --token opaq...23 --mode=prod',
      ]);
      assert.equal(
        redactSecretsInText('--header "X-API-Key: opaqueCredential123"'),
        '--header "X-API-Key: opaq...23"',
      );
      assert.equal(
        redactSecretsInText('--header "X-Private: opaqueCredential123"'),
        '--header "X-Private: opaq...23"',
      );
      assert.equal(
        redactSecretsInText('--header "Authorization: Basic dXNlcjpzZWNyZXQ="'),
        '--header "Authorization: Basic dXNl...Q="',
      );
      assert.equal(
        redactSecretsInText('X-API-Key: opaqueCredential123\nX-Other: safe'),
        'X-API-Key: opaq...23\nX-Other: safe',
      );
      assert.equal(
        redactSecretsInText('Authorization:Basic opaqueCredential123'),
        'Authorization:Basic opaq...23',
      );
      assert.deepEqual(redactArgs(['X-API-Key:opaqueCredential123==']), [
        'X-API-Key:opaq...==',
      ]);
      assert.equal(
        redactSecretsInText('--header "Authorization: Negotiate opaqueCredential123"'),
        '--header "Authorization: Negotiate opaq...23"',
      );
      assert.deepEqual(redactArgs(['--no-auth', '--token', 'opaqueCredential123']), [
        '--no-auth',
        '--token',
        'opaq...23',
      ]);
      assert.ok(
        !redactArgs([`--token-${fakeGh}`]).join(' ').includes(fakeGh),
        'Secret embedded inside flag name must be redacted',
      );
      assert.deepEqual(redactArgs(['--no-auth', 'unpinned-pkg']), ['--no-auth', 'unpinned-pkg']);
      assert.deepEqual(redactArgs(['--always-auth', 'unpinned-pkg']), ['--always-auth', 'unpinned-pkg']);
      assert.deepEqual(redactArgs(['--password', '-opaqueCredential123']), [
        '--password',
        '-opa...23',
      ]);
      assert.deepEqual(redactArgs(['--with-token', 'opaqueValue12345']), [
        '--with-token',
        'opaq...45',
      ]);
      assert.equal(
        redactSecretsInText('client --password -opaqueValue12345'),
        'client --password -opa...45',
      );
      assert.deepEqual(redactArgs(['--password', '--opaqueValue12345']), [
        '--password',
        '--op...45',
      ]);
      assert.deepEqual(redactArgs(['-api-key', 'opaqueValue12345']), [
        '-api-key',
        'opaq...45',
      ]);
      assert.deepEqual(redactArgs(['-refresh-token', 'opaqueValue12345']), [
        '-refresh-token',
        'opaq...45',
      ]);
      assert.equal(
        redactSecretsInText('client --token --password opaqueValue12345'),
        'client --token --password opaq...45',
      );
      assert.equal(
        redactSecretsInText('client --password "correct horse battery staple"'),
        'client --password "corr...le"',
      );
      const inlineQuotedAssign = redactSecretsInText('client --password="correct horse battery staple"');
      assert.ok(!inlineQuotedAssign.includes('correct'));
      assert.ok(!inlineQuotedAssign.includes('battery'));
      assert.ok(!inlineQuotedAssign.includes('staple'));
      assert.equal(inlineQuotedAssign, 'client --password=[REDACTED]');
      assert.deepEqual(redactArgs(['-db.password', 'opaqueValue12345']), [
        '-db.password',
        'opaq...45',
      ]);
      assert.deepEqual(redactArgs(['-access_token', 'opaqueValue12345']), [
        '-access_token',
        'opaq...45',
      ]);
      assert.deepEqual(redactArgs(['-accessToken', 'opaqueValue12345']), [
        '-accessToken',
        'opaq...45',
      ]);
      assert.equal(
        redactSecretsInText('client "--password" opaqueCredential123'),
        'client "--password" opaq...23',
      );
      assert.equal(
        redactSecretsInText('client --password --opaqueValue12345'),
        'client --password --op...45',
      );
      assert.equal(
        redactSecretsInText('--header "X-API-Key: prefix opaqueValue12345"'),
        '--header "X-API-Key: pref...45"',
      );

      // npx --db.password opaqueCredential123 real-package must not leak credential as package name
      writeFileSync(
        path.join(tmpDir, '.mcp.json'),
        JSON.stringify({
          mcpServers: {
            dotted: {
              command: 'npx',
              args: ['--db.password', 'opaqueDbPass12345', 'real-dotted-pkg'],
            },
          },
        }),
        'utf8',
      );
      const dottedRes = await runCli(['scan', '--cwd', tmpDir, '--no-global', '--format', 'json']);
      assert.ok(!dottedRes.stdout.includes('opaqueDbPass12345'), 'Dotted secret leaked as package name');
      assert.ok(dottedRes.stdout.includes('real-dotted-pkg'), 'Actual package should still be reported');
      assert.equal(
        redactSecretsInText('client --no-auth --token opaqueCredential123'),
        'client --no-auth --token opaq...23',
      );
      assert.deepEqual(redactArgs(['--db.password', 'superSecretDbPass123']), [
        '--db.password',
        'supe...23',
      ]);

      // npx --token opaqueCredential must NOT treat credential as the package name
      writeFileSync(
        path.join(tmpDir, '.mcp.json'),
        JSON.stringify({
          mcpServers: {
            tokFirst: {
              command: 'npx',
              args: ['--token', 'opaqueCredentialValue1234', 'real-unpinned-pkg'],
            },
          },
        }),
        'utf8',
      );
      const tokRes = await runCli(['scan', '--cwd', tmpDir, '--no-global', '--format', 'json']);
      assert.ok(!tokRes.stdout.includes('opaqueCredentialValue1234'), 'Credential leaked as package name');
      assert.ok(tokRes.stdout.includes('real-unpinned-pkg'), 'Actual package should still be reported');
    });
  });

  it('refuses lock --lockfile pointing at a discovered MCP config file', async () => {
    await withTempDir(async (tmpDir) => {
      const configPath = path.join(tmpDir, '.mcp.json');
      const original = JSON.stringify({
        mcpServers: {
          broken: { command: 'definitely-nonexistent-mcp-binary-12345', args: [] },
        },
      });
      writeFileSync(configPath, original, 'utf8');

      const res = await runCli([
        'lock',
        '--cwd',
        tmpDir,
        '--no-global',
        '--lockfile',
        configPath,
      ]);
      assert.equal(res.exitCode, 2);
      assert.match(res.stderr, /cannot overwrite/i);
      assert.equal(readFileSync(configPath, 'utf8'), original);

      const hardLinkPath = path.join(tmpDir, 'alias.lock.json');
      linkSync(configPath, hardLinkPath);
      const hardLinkRes = await runCli([
        'lock',
        '--cwd',
        tmpDir,
        '--no-global',
        '--lockfile',
        hardLinkPath,
      ]);
      assert.equal(hardLinkRes.exitCode, 2);
      assert.match(hardLinkRes.stderr, /cannot overwrite/i);
      assert.equal(readFileSync(configPath, 'utf8'), original);
    });
  });

  it('fails closed on inspection errors in lock and diff without clobbering existing lockfile', async () => {
    await withTempDir(async (tmpDir) => {
      const configPath = path.join(tmpDir, '.mcp.json');
      const lockPath = path.join(tmpDir, 'mcp-audit.lock.json');
      const baseline = JSON.stringify(
        {
          lockfileVersion: 1,
          generatedAt: '2026-01-01T00:00:00.000Z',
          toolVersion: '0.9.0',
          servers: { existing: { transport: 'stdio', tools: {}, resources: {}, prompts: {} } },
        },
        null,
        2,
      );

      writeFileSync(
        configPath,
        JSON.stringify({
          mcpServers: {
            broken: { command: 'definitely-nonexistent-mcp-binary-12345', args: [] },
          },
        }),
        'utf8',
      );
      writeFileSync(lockPath, baseline, 'utf8');

      const lockRes = await runCli([
        'lock',
        '--cwd',
        tmpDir,
        '--no-global',
        '--lockfile',
        lockPath,
        '--timeout',
        '1000',
      ]);
      assert.equal(lockRes.exitCode, 2);
      assert.match(lockRes.stderr, /Refusing to write lockfile/i);
      assert.equal(readFileSync(lockPath, 'utf8'), baseline);

      const diffRes = await runCli([
        'diff',
        '--cwd',
        tmpDir,
        '--no-global',
        '--lockfile',
        lockPath,
        '--timeout',
        '1000',
      ]);
      assert.equal(diffRes.exitCode, 2);
      assert.match(diffRes.stderr, /Cannot complete diff/i);
    });
  });

  it('paginateList follows cursors across pages, detects loops, and flags truncation', async () => {
    const { paginateList } = await import('../src/inspect/shared.js');
    const pages = new Map<string | undefined, { tools: Array<{ name: string }>; nextCursor?: string }>([
      [undefined, { tools: [{ name: 't1' }], nextCursor: 'p2' }],
      ['p2', { tools: [{ name: 't2' }], nextCursor: 'p3' }],
      ['p3', { tools: [{ name: 't3' }] }],
    ]);

    const full = await paginateList(
      'tools/list',
      'tools',
      async (cursor) => ({ jsonrpc: '2.0', id: 1, result: pages.get(cursor) }),
      (raw) => (Array.isArray(raw) ? (raw as Array<{ name: string }>) : []),
      { required: true, maxPages: 5 },
    );
    assert.deepEqual(full.items.map((t) => t.name), ['t1', 't2', 't3']);
    assert.equal(full.truncated, false);

    const capped = await paginateList(
      'tools/list',
      'tools',
      async (cursor) => ({ jsonrpc: '2.0', id: 1, result: pages.get(cursor) }),
      (raw) => (Array.isArray(raw) ? (raw as Array<{ name: string }>) : []),
      { required: true, maxPages: 2 },
    );
    assert.deepEqual(capped.items.map((t) => t.name), ['t1', 't2']);
    assert.equal(capped.truncated, true);

    const looped = await paginateList(
      'resources/list',
      'resources',
      async () => ({ jsonrpc: '2.0', id: 1, result: { resources: [{ uri: 'file:///a' }], nextCursor: 'same' } }),
      (raw) => (Array.isArray(raw) ? (raw as Array<{ uri: string }>) : []),
      { required: false, maxPages: 5 },
    );
    assert.equal(looped.items.length, 2);
    assert.equal(looped.truncated, true);

    // Multi-step cycle (undefined -> A -> B -> A) stops on first repeated cursor A
    let calls = 0;
    const cycleMap = new Map<string | undefined, { resources: Array<{ uri: string }>; nextCursor: string }>([
      [undefined, { resources: [{ uri: 'file:///0' }], nextCursor: 'A' }],
      ['A', { resources: [{ uri: 'file:///1' }], nextCursor: 'B' }],
      ['B', { resources: [{ uri: 'file:///2' }], nextCursor: 'A' }],
    ]);
    const multiCycle = await paginateList(
      'resources/list',
      'resources',
      async (cursor) => {
        calls++;
        return { jsonrpc: '2.0', id: calls, result: cycleMap.get(cursor) };
      },
      (raw) => (Array.isArray(raw) ? (raw as Array<{ uri: string }>) : []),
      { required: false, maxPages: 10 },
    );
    assert.equal(calls, 3);
    assert.equal(multiCycle.items.length, 3);
    assert.equal(multiCycle.truncated, true);
  });

  it('inspectStdioServer sends TOOL_VERSION in initialize and surfaces truncatedLists', async () => {
    const { inspectStdioServer } = await import('../src/inspect/stdio.js');
    const { TOOL_VERSION } = await import('../src/version.js');
    await withTempDir(async (tmpDir) => {
      const mockPath = path.join(tmpDir, 'mock-version-server.mjs');
      writeFileSync(
        mockPath,
        `import readline from 'node:readline';
const rl = readline.createInterface({ input: process.stdin });
let seenClientVersion = '';
rl.on('line', (line) => {
  const msg = JSON.parse(line);
  if (msg.id === undefined) return;
  let result = {};
  if (msg.method === 'initialize') {
    seenClientVersion = msg.params?.clientInfo?.version ?? '';
    result = { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'mock', version: '1.0.0' } };
  } else if (msg.method === 'tools/list') {
    result = { tools: [{ name: 'echo', description: 'v=' + seenClientVersion }], nextCursor: 'loop' };
  } else if (msg.method === 'resources/list') {
    result = { resources: [] };
  } else if (msg.method === 'prompts/list') {
    result = { prompts: [] };
  }
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }) + '\\n');
});
`,
        'utf8',
      );

      const res = await inspectStdioServer(
        {
          name: 'mock',
          transport: 'stdio',
          command: process.execPath,
          args: [mockPath],
          env: {},
          headers: {},
          disabled: false,
          raw: {},
        },
        path.join(tmpDir, '.mcp.json'),
        3000,
      );
      assert.equal(res.status, 'ok');
      assert.equal(res.tools[0]?.description, `v=${TOOL_VERSION}`);
      assert.deepEqual(res.truncatedLists, ['tools']);
    });
  });

  it('requires --inspect when running scan with --lockfile', async () => {
    await withTempDir(async (tmpDir) => {
      writeFileSync(
        path.join(tmpDir, '.mcp.json'),
        JSON.stringify({
          mcpServers: {
            broken: { command: 'definitely-nonexistent-mcp-binary-12345', args: [] },
          },
        }),
        'utf8',
      );
      const res = await runCli([
        'scan',
        '--cwd',
        tmpDir,
        '--no-global',
        '--lockfile',
        path.join(tmpDir, 'mcp-audit.lock.json'),
      ]);
      assert.equal(res.exitCode, 2);
      assert.match(res.stderr, /requires --inspect/i);
    });
  });
});
