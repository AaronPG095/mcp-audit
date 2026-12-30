import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { runCli } from '../src/cli.js';
import { buildLockfile } from '../src/lockfile/lockfile.js';
import { TOOL_VERSION } from '../src/version.js';

describe('v1.0.0 GA public contract', () => {
  it('keeps package.json version, TOOL_VERSION, and --version synchronized with zero runtime deps', async () => {
    const pkg = JSON.parse(readFileSync(path.resolve('package.json'), 'utf8')) as {
      version: string;
      dependencies: Record<string, string>;
    };
    assert.equal(pkg.version, TOOL_VERSION);
    assert.deepEqual(pkg.dependencies, {});

    const ver = await runCli(['--version']);
    assert.equal(ver.exitCode, 0);
    assert.equal(ver.stdout.trim(), `mcp-audit v${TOOL_VERSION}`);
  });

  it('exposes all stable CLI commands and flags in --help', async () => {
    const help = await runCli(['--help']);
    assert.equal(help.exitCode, 0);
    for (const cmd of ['scan', 'lock', 'diff', 'graph', 'compare']) {
      assert.ok(help.stdout.includes(cmd), `Missing command "${cmd}" in --help`);
    }
    for (const flag of [
      '--cwd',
      '--config',
      '--no-global',
      '--require-config',
      '--remediation',
      '--inspect',
      '--timeout',
      '--lockfile',
      '--ignore-file',
      '--no-ignore',
      '--policy',
      '--format',
      '--fail-on',
      '--no-color',
    ]) {
      assert.ok(help.stdout.includes(flag), `Missing flag "${flag}" in --help`);
    }
  });

  it('preserves exit codes (0/1/2), JSON AuditResult shape, SARIF v2.1.0, and lockfile v1', async () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'mcp-audit-contract-'));
    try {
      writeFileSync(
        path.join(tmp, '.mcp.json'),
        JSON.stringify({ mcpServers: { clean: { command: 'node', args: ['server.js'] } } }),
        'utf8',
      );
      const okRun = await runCli(['scan', '--cwd', tmp, '--no-global', '--format', 'json']);
      assert.equal(okRun.exitCode, 0);
      const okJson = JSON.parse(okRun.stdout) as Record<string, unknown>;
      for (const key of ['tool', 'version', 'scannedAt', 'cwd', 'configs', 'coverage', 'findings', 'summary']) {
        assert.ok(key in okJson, `Missing AuditResult key "${key}"`);
      }
      assert.equal(okJson.tool, 'mcp-audit');
      assert.equal(okJson.version, TOOL_VERSION);

      writeFileSync(
        path.join(tmp, '.mcp.json'),
        JSON.stringify({ mcpServers: { bad: { command: 'npx', args: ['-y', 'unpinned-pkg'] } } }),
        'utf8',
      );
      const failRun = await runCli(['scan', '--cwd', tmp, '--no-global', '--format', 'sarif']);
      assert.equal(failRun.exitCode, 1);
      const sarif = JSON.parse(failRun.stdout) as { version: string; runs: unknown[] };
      assert.equal(sarif.version, '2.1.0');
      assert.equal(sarif.runs.length, 1);

      const errRun = await runCli(['unknown-command']);
      assert.equal(errRun.exitCode, 2);

      const lock = buildLockfile([], tmp, TOOL_VERSION);
      assert.equal(lock.lockfileVersion, 1);
      assert.equal(lock.toolVersion, TOOL_VERSION);
      assert.deepEqual(lock.servers, {});
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
