import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { runCli } from '../src/cli.js';
import { runStaticAudit, shouldFailAudit } from '../src/engine.js';
import { applyPolicyToFindings, resolvePolicy } from '../src/policy/policy.js';
import { evaluateSchemaTokenBloat } from '../src/rules/dynamicRules.js';
import type { DiscoveredConfig, ServerInspectionResult } from '../src/types.js';

describe('Policy presets (--policy)', () => {
  it('resolves built-in strict-ci, local-dev, zero-trust, and readonly-audit presets', () => {
    const strict = resolvePolicy('strict-ci', process.cwd());
    assert.equal(strict.failOn, 'MEDIUM');
    assert.equal(strict.rules?.['MCP-SC-003']?.severity, 'HIGH');
    assert.equal(strict.schemaBloat?.maxTools, 10);

    const local = resolvePolicy('local-dev', process.cwd());
    assert.equal(local.failOn, 'CRITICAL');
    assert.equal(local.rules?.['MCP-PERF-001']?.disabled, true);

    const zeroTrust = resolvePolicy('zero-trust', process.cwd());
    assert.equal(zeroTrust.failOn, 'INFO');
    assert.equal(zeroTrust.rules?.['MCP-SC-003']?.severity, 'HIGH');
    assert.equal(zeroTrust.rules?.['MCP-PRIV-003']?.severity, 'HIGH');
    assert.equal(zeroTrust.rules?.['MCP-PRIV-004']?.severity, 'HIGH');
    assert.equal(zeroTrust.rules?.['MCP-INJ-004']?.severity, 'HIGH');
    assert.deepEqual(zeroTrust.schemaBloat, { maxTools: 8, maxTokens: 1200 });

    const readonly = resolvePolicy('readonly-audit', process.cwd());
    assert.equal(readonly.failOn, 'none');
  });

  it('strict-ci upgrades MCP-SC-003 to HIGH and fails CLI even with default fail-on', async () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'mcp-audit-policy-strict-'));
    try {
      writeFileSync(
        path.join(tmpDir, '.mcp.json'),
        JSON.stringify({
          mcpServers: {
            wrapper: { command: 'bash', args: ['-c', 'node server.js'] },
          },
        }),
        'utf8',
      );

      // Default scan: MCP-SC-003 is MEDIUM -> exit 0
      const base = await runCli(['scan', '--cwd', tmpDir, '--no-global', '--format', 'json']);
      assert.equal(base.exitCode, 0);

      // strict-ci upgrades MCP-SC-003 to HIGH and uses failOn=MEDIUM -> exit 1
      const strict = await runCli([
        'scan',
        '--cwd',
        tmpDir,
        '--no-global',
        '--policy',
        'strict-ci',
        '--format',
        'json',
      ]);
      assert.equal(strict.exitCode, 1);
      const parsed = JSON.parse(strict.stdout) as {
        appliedPolicy: string;
        findings: Array<{ ruleId: string; severity: string }>;
      };
      assert.equal(parsed.appliedPolicy, 'strict-ci');
      assert.equal(parsed.findings[0]?.severity, 'HIGH');

      // Explicit --fail-on CRITICAL overrides policy failOn
      const override = await runCli([
        'scan',
        '--cwd',
        tmpDir,
        '--no-global',
        '--policy',
        'strict-ci',
        '--fail-on',
        'CRITICAL',
      ]);
      assert.equal(override.exitCode, 0);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('loads custom policy JSON, supports disabling rules, and rejects invalid policies', async () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'mcp-audit-policy-custom-'));
    try {
      writeFileSync(
        path.join(tmpDir, '.mcp.json'),
        JSON.stringify({
          mcpServers: {
            wrapper: { command: 'bash', args: ['-c', 'node server.js'] },
          },
        }),
        'utf8',
      );
      const customPath = path.join(tmpDir, 'policy.json');
      writeFileSync(
        customPath,
        JSON.stringify({
          version: 1,
          name: 'custom-team',
          failOn: 'HIGH',
          rules: { 'MCP-SC-003': { disabled: true } },
        }),
        'utf8',
      );

      const res = runStaticAudit({ cwd: tmpDir, includeGlobal: false, policy: customPath });
      assert.equal(res.appliedPolicy, 'custom-team');
      assert.equal(res.findings.length, 0);

      // Missing policy or inherited prototype property -> CLI exit 2 / throws
      const missing = await runCli(['scan', '--cwd', tmpDir, '--no-global', '--policy', 'nonexistent']);
      assert.equal(missing.exitCode, 2);
      assert.match(missing.stderr, /not found/);
      assert.throws(() => resolvePolicy('constructor', tmpDir), /not found/);

      // Invalid policy version -> throws
      const badPath = path.join(tmpDir, 'bad.json');
      writeFileSync(badPath, JSON.stringify({ version: 2 }), 'utf8');
      assert.throws(() => resolvePolicy(badPath, tmpDir), /version/);

      // Direct applyPolicyToFindings check
      const filtered = applyPolicyToFindings(
        [
          {
            ruleId: 'MCP-SC-003',
            severity: 'MEDIUM',
            title: 'Shell wrapper',
            message: 'Wrapped',
            remediation: 'Unwrap',
            filePath: '.mcp.json',
            client: 'repo',
            serverName: 's',
          },
        ],
        { version: 1, rules: { 'MCP-SC-003': { severity: 'CRITICAL' } } },
      );
      assert.equal(filtered[0]?.severity, 'CRITICAL');
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('supports custom schemaBloat thresholds for MCP-PERF-001', () => {
    const cfg: DiscoveredConfig = {
      path: '.mcp.json',
      client: 'repo',
      format: 'json',
      scope: 'repo',
      exists: true,
      servers: [],
    };
    const insp: ServerInspectionResult = {
      serverName: 'srv',
      configPath: '.mcp.json',
      transport: 'stdio',
      status: 'ok',
      tools: Array.from({ length: 4 }, (_, i) => ({ name: `tool_${i}`, description: 'ok' })),
      resources: [],
      prompts: [],
    };

    assert.equal(evaluateSchemaTokenBloat(insp, cfg).length, 0);
    assert.equal(evaluateSchemaTokenBloat(insp, cfg, { maxTools: 3 }).length, 1);
  });

  it('zero-trust fails on INFO findings while readonly-audit exits 0 on HIGH findings', async () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'mcp-audit-policy-zt-'));
    try {
      // Pure threshold verification: INFO fails under zero-trust (failOn: INFO) but not under strict-ci (failOn: MEDIUM)
      const zeroTrust = resolvePolicy('zero-trust', tmpDir);
      const strict = resolvePolicy('strict-ci', tmpDir);
      const infoFinding = {
        ruleId: 'MCP-PERF-001',
        severity: 'INFO' as const,
        title: 'Schema token bloat',
        message: 'Large schema',
        remediation: 'Trim descriptions',
        filePath: '.mcp.json',
        client: 'repo' as const,
        serverName: 's',
      };
      assert.equal(shouldFailAudit([infoFinding], zeroTrust.failOn!), true);
      assert.equal(shouldFailAudit([infoFinding], strict.failOn!), false);

      // HIGH finding (MCP-NET-001 unencrypted remote HTTP): default exits 1, readonly-audit exits 0
      writeFileSync(
        path.join(tmpDir, '.mcp.json'),
        JSON.stringify({
          mcpServers: {
            insecure: { url: 'http://example.com/mcp' },
          },
        }),
        'utf8',
      );

      const defaultRun = await runCli([
        'scan',
        '--cwd',
        tmpDir,
        '--no-global',
        '--format',
        'json',
      ]);
      assert.equal(defaultRun.exitCode, 1);

      const ro = await runCli([
        'scan',
        '--cwd',
        tmpDir,
        '--no-global',
        '--policy',
        'readonly-audit',
        '--format',
        'json',
      ]);
      assert.equal(ro.exitCode, 0);
      const roParsed = JSON.parse(ro.stdout) as {
        appliedPolicy: string;
        findings: Array<{ ruleId: string; severity: string }>;
      };
      assert.equal(roParsed.appliedPolicy, 'readonly-audit');
      assert.ok(roParsed.findings.some((f) => f.ruleId === 'MCP-NET-001' && f.severity === 'HIGH'));
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
