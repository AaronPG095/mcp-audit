import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { it } from 'node:test';
import { runCli } from '../src/cli.js';

it('exports a reduced Markdown and JSON worklist with compatible exit thresholds', async (context) => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'mcp-audit-remediation-'));
  context.after(() => rmSync(cwd, { recursive: true, force: true }));
  const marker = 'private-package-marker';
  const config = path.join(cwd, '.mcp.json');
  writeFileSync(config, JSON.stringify({
    mcpServers: {
      '<local>': { command: 'npx', args: [marker] },
    },
  }));
  const args = ['scan', '--cwd', cwd, '--no-global', '--remediation'];
  const markdown = await runCli(args);
  assert.equal(markdown.exitCode, 1);
  assert.match(markdown.stdout, /Suggested fix.*exact audited version/);
  assert.match(markdown.stdout, /&lt;local&gt;/);
  assert.doesNotMatch(markdown.stdout, /private-package-marker|<local>/);

  const json = await runCli([...args, '--format', 'json']);
  assert.equal(json.exitCode, 1);
  const report = JSON.parse(json.stdout);
  assert.equal(report.reportVersion, 1);
  assert.equal(report.scannedConfigs, 1);
  assert.equal(report.enabledServers, 1);
  assert.equal(report.suppressedCount, 0);
  assert.equal(report.findings.length, 1);
  assert.deepEqual(report.findings[0], {
    ruleId: 'MCP-SC-001',
    severity: 'HIGH',
    filePath: config,
    client: 'repo',
    serverName: '<local>',
    reason: 'Unpinned ephemeral package runner',
    suggestedFix: report.findings[0].suggestedFix,
  });
  assert.match(report.findings[0].suggestedFix, /exact audited version/);
  assert.doesNotMatch(json.stdout, /private-package-marker|"configs"|"evidence"|"inspections"/);
  assert.equal((await runCli([...args, '--fail-on', 'none'])).exitCode, 0);
  assert.equal((await runCli([...args, '--format', 'sarif'])).exitCode, 2);

  writeFileSync(path.join(cwd, '.mcp-audit-ignore.json'), JSON.stringify({
    version: 1,
    suppressions: [{ ruleId: 'MCP-SC-001', serverName: '<local>', reason: 'Accepted for the test' }],
  }));
  const suppressed = await runCli(args);
  assert.equal(suppressed.exitCode, 0);
  assert.match(suppressed.stdout, /Suppressed findings: 1/);
  assert.match(suppressed.stdout, /No active findings to review/);
  assert.doesNotMatch(suppressed.stdout, /Accepted for the test|MCP-SC-001/);
});

it('shows when a remediation scan had no usable configuration', async (context) => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'mcp-audit-remediation-empty-'));
  context.after(() => rmSync(cwd, { recursive: true, force: true }));
  const result = await runCli(['scan', '--cwd', cwd, '--no-global', '--require-config', '--remediation']);
  assert.equal(result.exitCode, 1);
  assert.match(result.stdout, /No config was successfully scanned/);
  assert.doesNotMatch(result.stdout, /No active findings to review/);
});
