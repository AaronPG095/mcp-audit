import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { runCli } from '../src/cli.js';
import { extractServersFromParsedConfig } from '../src/discovery/loader.js';
import { getCandidateConfigPaths } from '../src/discovery/paths.js';
import { runStaticAudit } from '../src/engine.js';

describe('Config path discovery', () => {
  it('discovers Windows global and repo paths without duplicates', () => {
    const paths = getCandidateConfigPaths({
      platform: 'win32',
      cwd: 'C:\\repo',
      homeDir: 'C:\\Users\\dev',
      env: { APPDATA: 'C:\\Users\\dev\\AppData\\Roaming' },
      includeGlobal: true,
    });

    const rawPaths = paths.map((p) => p.path);
    assert.ok(rawPaths.includes('C:\\repo\\.mcp.json'));
    assert.ok(rawPaths.includes('C:\\repo\\.cursor\\mcp.json'));
    assert.ok(rawPaths.includes('C:\\repo\\.vscode\\mcp.json'));
    assert.ok(rawPaths.includes('C:\\repo\\.codex\\config.toml'));
    assert.ok(rawPaths.includes('C:\\Users\\dev\\AppData\\Roaming\\Claude\\claude_desktop_config.json'));
    assert.ok(rawPaths.includes('C:\\Users\\dev\\.gemini\\antigravity\\mcp_config.json'));
    assert.ok(rawPaths.includes('C:\\Users\\dev\\.codex\\config.toml'));
    assert.ok(rawPaths.includes('C:\\Users\\dev\\.codeium\\windsurf\\mcp_config.json'));
    assert.ok(rawPaths.includes('C:\\Users\\dev\\AppData\\Roaming\\Zed\\settings.json'));
    assert.ok(
      rawPaths.includes(
        'C:\\Users\\dev\\AppData\\Roaming\\Code\\User\\globalStorage\\saoudrizwan.claude-dev\\settings\\cline_mcp_settings.json',
      ),
    );
    assert.ok(
      rawPaths.includes(
        'C:\\Users\\dev\\AppData\\Roaming\\Code\\User\\globalStorage\\rooveterinaryinc.roo-cline\\settings\\mcp_settings.json',
      ),
    );
    assert.equal(new Set(rawPaths.map((p) => p.toLowerCase())).size, rawPaths.length);
  });

  it('discovers macOS and Linux global paths', () => {
    const mac = getCandidateConfigPaths({
      platform: 'darwin',
      cwd: '/work/app',
      homeDir: '/Users/dev',
      env: {},
      includeGlobal: true,
    }).map((p) => p.path);
    assert.ok(mac.includes('/Users/dev/Library/Application Support/Claude/claude_desktop_config.json'));
    assert.ok(mac.includes('/Users/dev/.codex/config.toml'));
    assert.ok(mac.includes('/Users/dev/.codeium/windsurf/mcp_config.json'));
    assert.ok(mac.includes('/Users/dev/.config/zed/settings.json'));
    assert.ok(
      mac.includes(
        '/Users/dev/Library/Application Support/Code/User/globalStorage/saoudrizwan.claude-dev/settings/cline_mcp_settings.json',
      ),
    );
    assert.ok(
      mac.includes(
        '/Users/dev/Library/Application Support/Code/User/globalStorage/rooveterinaryinc.roo-cline/settings/mcp_settings.json',
      ),
    );
    assert.equal(new Set(mac).size, mac.length);

    const linux = getCandidateConfigPaths({
      platform: 'linux',
      cwd: '/work/app',
      homeDir: '/home/dev',
      env: {},
      includeGlobal: true,
    }).map((p) => p.path);
    assert.ok(linux.includes('/home/dev/.config/Claude/claude_desktop_config.json'));
    assert.ok(linux.includes('/home/dev/.claude.json'));
    assert.ok(linux.includes('/home/dev/.codeium/windsurf/mcp_config.json'));
    assert.ok(linux.includes('/home/dev/.config/zed/settings.json'));
    assert.ok(
      linux.includes(
        '/home/dev/.config/Code/User/globalStorage/saoudrizwan.claude-dev/settings/cline_mcp_settings.json',
      ),
    );
    assert.ok(
      linux.includes(
        '/home/dev/.config/Code/User/globalStorage/rooveterinaryinc.roo-cline/settings/mcp_settings.json',
      ),
    );
    assert.equal(new Set(linux).size, linux.length);
  });

  it('skips global paths when includeGlobal is false', () => {
    const paths = getCandidateConfigPaths({
      platform: 'win32',
      cwd: 'C:\\repo',
      homeDir: 'C:\\Users\\dev',
      includeGlobal: false,
    });
    assert.equal(paths.length, 4);
    assert.ok(paths.every((p) => p.scope === 'repo'));
  });
});

describe('Config server extraction', () => {
  it('extracts servers from mcpServers, servers, mcp.servers, mcp_servers, and projects', () => {
    const parsed = {
      mcpServers: { a: { command: 'node', args: ['a.js'] } },
      servers: { b: { type: 'http', url: 'https://b.example.com/mcp' } },
      mcp: { servers: { c: { command: 'uvx', args: ['c==1.0.0'] } } },
      mcp_servers: { d: { command: 'npx', args: ['d@1.0.0'] } },
      context_servers: { z: { command: 'node', args: ['z.js'] } },
      projects: {
        '/proj': {
          mcpServers: { e: { command: 'node', args: ['e.js'] } },
        },
      },
    };
    const servers = extractServersFromParsedConfig(parsed);
    assert.deepEqual(
      servers.map((s) => s.name),
      ['a', 'b', 'c', 'd', 'z', 'e'],
    );
  });
});

describe('Scan coverage', () => {
  it('reports missing, skipped, invalid, and scanned configs with only enabled server names', async (context) => {
    const cwd = mkdtempSync(path.join(tmpdir(), 'mcp-audit-coverage-'));
    context.after(() => rmSync(cwd, { recursive: true, force: true }));
    mkdirSync(path.join(cwd, '.cursor', 'mcp.json'), { recursive: true });
    mkdirSync(path.join(cwd, '.vscode'));
    writeFileSync(path.join(cwd, '.vscode', 'mcp.json'), 'invalid-test-input');
    writeFileSync(path.join(cwd, '.mcp.json'), JSON.stringify({
      mcpServers: {
        enabled: { command: 'node' },
        disabled: { command: 'node', disabled: true },
      },
    }));

    const args = ['scan', '--cwd', cwd, '--no-global', '--require-config'];
    const expected = [
      { path: path.join(cwd, '.mcp.json'), client: 'repo', scope: 'repo', status: 'scanned', enabledServers: ['enabled'] },
      { path: path.join(cwd, '.cursor', 'mcp.json'), client: 'cursor', scope: 'repo', status: 'skipped', enabledServers: [] },
      { path: path.join(cwd, '.vscode', 'mcp.json'), client: 'vscode', scope: 'repo', status: 'error', enabledServers: [] },
      { path: path.join(cwd, '.codex', 'config.toml'), client: 'codex', scope: 'repo', status: 'missing', enabledServers: [] },
    ];
    const audit = runStaticAudit({ cwd, includeGlobal: false });
    assert.equal(audit.summary.configsScanned, 2);
    assert.equal(audit.summary.configsWithErrors, 1);
    assert.equal(audit.summary.serversScanned, 1);

    const json = await runCli([...args, '--format', 'json']);
    assert.equal(json.exitCode, 0);
    assert.deepEqual(JSON.parse(json.stdout).coverage, expected);
    assert.doesNotMatch(json.stdout, /invalid-test-input/);

    const terminal = await runCli([...args, '--no-color']);
    assert.equal(terminal.exitCode, 0);
    for (const { status, path: configPath } of expected) {
      assert.ok(terminal.stdout.includes(`[${status}] ${configPath}`));
    }
    assert.match(terminal.stdout, /enabled: enabled/);
    assert.doesNotMatch(terminal.stdout, /invalid-test-input|disabled/);
  });

  it('fails only the opt-in coverage check when no config can be parsed', async (context) => {
    const cwd = mkdtempSync(path.join(tmpdir(), 'mcp-audit-empty-'));
    context.after(() => rmSync(cwd, { recursive: true, force: true }));
    const args = ['scan', '--cwd', cwd, '--no-global', '--no-color', '--fail-on', 'none'];

    const empty = await runCli(args);
    assert.equal(empty.exitCode, 0);
    assert.match(empty.stdout, /No config was successfully scanned/);
    assert.doesNotMatch(empty.stdout, /PASS/);
    assert.equal((await runCli([...args, '--require-config'])).exitCode, 1);
    const markdown = await runCli([...args, '--require-config', '--format', 'markdown']);
    assert.equal(markdown.exitCode, 1);
    assert.match(markdown.stdout, /No config was successfully scanned/);
    assert.doesNotMatch(markdown.stdout, /PASS/);

    const config = path.join(cwd, '.mcp.json');
    writeFileSync(config, 'invalid-test-input');
    assert.equal((await runCli(args)).exitCode, 0);
    const invalid = await runCli([...args, '--require-config']);
    assert.equal(invalid.exitCode, 1);
    assert.match(invalid.stderr, /at least one successfully parsed config/);

    writeFileSync(config, '{}');
    assert.equal((await runCli([...args, '--require-config'])).exitCode, 0);
  });
});
