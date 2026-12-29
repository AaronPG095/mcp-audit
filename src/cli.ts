#!/usr/bin/env node
import { realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { getCandidateConfigPaths } from './discovery/paths.js';
import { runAudit, shouldFailAudit, TOOL_VERSION } from './engine.js';
import { buildCapabilityGraph, renderCapabilityGraphMermaid } from './graph/capabilityGraph.js';
import { DEFAULT_INSPECT_TIMEOUT_MS } from './inspect/client.js';
import { compareSnapshots, formatSnapshotComparison } from './lockfile/compare.js';
import { buildLockfile, DEFAULT_LOCKFILE_NAME, writeLockfile } from './lockfile/lockfile.js';
import { resolvePolicy } from './policy/policy.js';
import { formatJsonReport } from './reporters/json.js';
import { formatMarkdownReport } from './reporters/markdown.js';
import { formatRemediationReport } from './reporters/remediation.js';
import { formatSarifReport } from './reporters/sarif.js';
import { formatTerminalReport } from './reporters/terminal.js';
import type { FailOnThreshold, OutputFormat } from './types.js';

const HELP_TEXT = `mcp-audit v${TOOL_VERSION} — Read-only MCP Security & Permission Auditor

Usage:
  mcp-audit [scan|lock|diff|graph] [options]
  mcp-audit compare <baseline> <current> [--format terminal|json]

Commands:
  scan                   Audit MCP configs (default). Add --inspect for live tools/list checks
  lock                   Inspect configured servers (read-only) and write mcp-audit.lock.json
  diff                   Inspect configured servers and fail on schema/description drift vs lockfile
  graph                  Export cross-server capability graph (--format mermaid|json)
  compare                Compare two saved lockfiles without inspecting any servers

Options:
  --cwd <dir>            Project directory to scan (default: current directory)
  --config <path>        Additional MCP config file to scan (repeatable)
  --no-global            Skip user/global client configs (repo + --config only)
  --require-config       For scan, exit 1 unless at least one config is successfully parsed
  --remediation          For scan, emit a findings-only report (Markdown by default, or JSON)
  --inspect              Enable read-only live tools/list + resources/list inspection
  --timeout <ms>         Per-server inspection timeout in ms (default: ${DEFAULT_INSPECT_TIMEOUT_MS})
  --lockfile <path>      Path to lockfile (default: <cwd>/${DEFAULT_LOCKFILE_NAME})
  --ignore-file <path>   Path to suppression file (default: <cwd>/.mcp-audit-ignore.json)
  --no-ignore            Disable loading .mcp-audit-ignore.json suppressions
  --policy <name|path>   Apply built-in preset (strict-ci | local-dev | zero-trust | readonly-audit) or custom policy JSON
  --format <fmt>         Output format: terminal | json | sarif | markdown (default: terminal)
  --fail-on <sev>        Exit 1 if findings >= severity: CRITICAL | HIGH | MEDIUM | INFO | none (default: HIGH)
  --no-color             Disable ANSI color output
  -h, --help             Show this help message
  -v, --version          Show version

Exit codes:
  0  No findings at or above --fail-on threshold
  1  Finding threshold or --require-config check failed
  2  Invalid CLI usage or runtime error

For compare: 0 = no drift, 1 = drift, 2 = invalid input.
`;

function parseFailOn(raw: string | undefined): FailOnThreshold {
  if (!raw) return 'HIGH';
  const upper = raw.toUpperCase();
  if (upper === 'NONE') return 'none';
  if (upper === 'CRITICAL' || upper === 'HIGH' || upper === 'MEDIUM' || upper === 'INFO') {
    return upper;
  }
  throw new Error(`Invalid --fail-on value "${raw}". Expected CRITICAL, HIGH, MEDIUM, INFO, or none.`);
}

function parseFormat(raw: string | undefined): OutputFormat {
  if (!raw || raw === 'terminal') return 'terminal';
  if (raw === 'json' || raw === 'sarif' || raw === 'markdown') return raw;
  throw new Error(
    `Invalid --format value "${raw}". Expected terminal, json, sarif, or markdown.`,
  );
}

function parseTimeout(raw: string | undefined): number {
  if (!raw) return DEFAULT_INSPECT_TIMEOUT_MS;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error(`Invalid --timeout value "${raw}". Expected a positive number of milliseconds.`);
  }
  return num;
}

function normalizePathForCompare(target: string): string {
  const resolved = path.resolve(target);
  let canonical = resolved;
  try {
    canonical = realpathSync(resolved);
  } catch {
    // Target does not exist yet; compare resolved path
  }
  return process.platform === 'win32' ? canonical.toLowerCase() : canonical;
}

function isSameFileByInode(a: string, b: string): boolean {
  try {
    const statA = statSync(a);
    const statB = statSync(b);
    return statA.ino !== 0 && statA.dev === statB.dev && statA.ino === statB.ino;
  } catch {
    return false;
  }
}

function isLockfileCollidingWithConfig(
  lockfilePath: string,
  configPaths: string[],
): boolean {
  const normalizedLock = normalizePathForCompare(lockfilePath);
  return configPaths.some(
    (cfgPath) =>
      normalizePathForCompare(cfgPath) === normalizedLock ||
      isSameFileByInode(cfgPath, lockfilePath),
  );
}

function formatFailedInspectionsMessage(
  inspections: Array<{ serverName: string; status: string; error?: string }>,
): string | null {
  const failed = inspections.filter((i) => i.status === 'error');
  if (failed.length === 0) return null;
  const details = failed
    .map((i) => `${i.serverName}${i.error ? ` (${i.error})` : ''}`)
    .join(', ');
  return `Inspection failed for ${failed.length} server(s): ${details}`;
}

export async function runCli(
  argv: string[],
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  try {
    const parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        cwd: { type: 'string' },
        config: { type: 'string', multiple: true },
        'no-global': { type: 'boolean', default: false },
        'require-config': { type: 'boolean', default: false },
        remediation: { type: 'boolean', default: false },
        inspect: { type: 'boolean', default: false },
        timeout: { type: 'string' },
        lockfile: { type: 'string' },
        'ignore-file': { type: 'string' },
        'no-ignore': { type: 'boolean', default: false },
        policy: { type: 'string' },
        format: { type: 'string' },
        'fail-on': { type: 'string' },
        'no-color': { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', short: 'v', default: false },
      },
    });

    if (parsed.values.help) {
      return { exitCode: 0, stdout: HELP_TEXT, stderr: '' };
    }
    if (parsed.values.version) {
      return { exitCode: 0, stdout: `mcp-audit v${TOOL_VERSION}\n`, stderr: '' };
    }

    const command = parsed.positionals[0] ?? 'scan';
    if (
      command !== 'scan' &&
      command !== 'lock' &&
      command !== 'diff' &&
      command !== 'compare' &&
      command !== 'graph'
    ) {
      return {
        exitCode: 2,
        stdout: '',
        stderr: `Unknown command "${command}". Run "mcp-audit --help" for usage.\n`,
      };
    }

    const cwd = parsed.values.cwd ? path.resolve(parsed.values.cwd) : process.cwd();
    if (parsed.values['require-config'] && command !== 'scan') {
      throw new Error('--require-config is supported only by scan.');
    }
    const rawFormat = parsed.values.format;
    if (command === 'graph') {
      const graphFormat = rawFormat ?? 'mermaid';
      if (graphFormat !== 'mermaid' && graphFormat !== 'json') {
        throw new Error(`Invalid --format value "${graphFormat}" for graph. Expected mermaid or json.`);
      }
      const result = await runAudit({
        cwd,
        extraConfigs: parsed.values.config,
        includeGlobal: !parsed.values['no-global'],
        inspect: parsed.values.inspect,
        inspectTimeoutMs: parseTimeout(parsed.values.timeout),
        noIgnore: true,
      });
      const graph = buildCapabilityGraph(result.configs, result.inspections);
      const stdout =
        graphFormat === 'json'
          ? `${JSON.stringify(graph, null, 2)}\n`
          : `${renderCapabilityGraphMermaid(graph)}\n`;
      const failedInspections = (result.inspections ?? []).filter((i) => i.status !== 'ok');
      if (result.summary.configsWithErrors > 0 || failedInspections.length > 0) {
        const parts: string[] = [];
        if (result.summary.configsWithErrors > 0) {
          const failed = result.configs
            .filter((c) => c.parseError)
            .map((c) => `${c.path}: ${c.parseError}`)
            .join('; ');
          parts.push(`${result.summary.configsWithErrors} config(s) failed to parse (${failed})`);
        }
        if (failedInspections.length > 0) {
          const failed = failedInspections
            .map((i) => `${i.serverName}: ${i.error ?? i.status}`)
            .join('; ');
          parts.push(`${failedInspections.length} server inspection(s) failed (${failed})`);
        }
        return {
          exitCode: 2,
          stdout,
          stderr: `Error: incomplete capability graph: ${parts.join('; ')}\n`,
        };
      }
      return { exitCode: 0, stdout, stderr: '' };
    }
    const format = parseFormat(rawFormat);
    if (parsed.values.remediation && (
      command !== 'scan' || (parsed.values.format && format !== 'json' && format !== 'markdown')
    )) {
      throw new Error('--remediation is supported by scan with Markdown or JSON output.');
    }
    if (command === 'compare') {
      const [, baseline, current] = parsed.positionals;
      if (!baseline || !current || parsed.positionals.length !== 3) {
        throw new Error('Usage: mcp-audit compare <baseline> <current> [--format terminal|json]');
      }
      if (format !== 'terminal' && format !== 'json') {
        throw new Error('compare supports terminal or JSON output.');
      }
      if (parsed.values.inspect || parsed.values.config || parsed.values.lockfile ||
        parsed.values.timeout || parsed.values['ignore-file'] || parsed.values['no-ignore'] ||
        parsed.values.policy || parsed.values['fail-on']) {
        throw new Error('compare reads only the supplied lockfiles. Audit and inspection flags do not apply.');
      }
      const comparison = compareSnapshots(path.resolve(cwd, baseline), path.resolve(cwd, current));
      return {
        exitCode: comparison.changes.length > 0 ? 1 : 0,
        stdout: `${formatSnapshotComparison(comparison, format)}\n`,
        stderr: '',
      };
    }
    const policySpec = parsed.values.policy;
    const resolvedPolicy = policySpec ? resolvePolicy(policySpec, cwd) : undefined;
    const failOn = parsed.values['fail-on']
      ? parseFailOn(parsed.values['fail-on'])
      : (resolvedPolicy?.failOn ?? 'HIGH');
    const inspectTimeoutMs = parseTimeout(parsed.values.timeout);
    const resolvedLockfile = parsed.values.lockfile
      ? path.resolve(cwd, parsed.values.lockfile)
      : path.join(cwd, DEFAULT_LOCKFILE_NAME);

    if (command === 'lock') {
      const candidatePaths = getCandidateConfigPaths({
        cwd,
        extraConfigs: parsed.values.config,
        includeGlobal: !parsed.values['no-global'],
      }).map((c) => c.path);
      if (isLockfileCollidingWithConfig(resolvedLockfile, candidatePaths)) {
        return {
          exitCode: 2,
          stdout: '',
          stderr: `Error: --lockfile "${resolvedLockfile}" cannot overwrite a discovered or configured MCP config file.\n`,
        };
      }

      const result = await runAudit({
        cwd,
        extraConfigs: parsed.values.config,
        includeGlobal: !parsed.values['no-global'],
        inspect: true,
        inspectTimeoutMs,
        policy: policySpec,
      });

      const failedMsg = formatFailedInspectionsMessage(result.inspections ?? []);
      if (failedMsg) {
        return {
          exitCode: 2,
          stdout: '',
          stderr: `Error: Refusing to write lockfile because ${failedMsg}\n`,
        };
      }

      const finalConfigPaths = [...candidatePaths, ...result.configs.map((c) => c.path)];
      if (isLockfileCollidingWithConfig(resolvedLockfile, finalConfigPaths)) {
        return {
          exitCode: 2,
          stdout: '',
          stderr: `Error: --lockfile "${resolvedLockfile}" cannot overwrite a discovered or configured MCP config file.\n`,
        };
      }

      const lockfile = buildLockfile(result.inspections ?? [], cwd, TOOL_VERSION);
      writeLockfile(resolvedLockfile, lockfile);

      if (format === 'json') {
        return {
          exitCode: 0,
          stdout: `${JSON.stringify({ lockfilePath: resolvedLockfile, lockfile, summary: result.summary }, null, 2)}\n`,
          stderr: '',
        };
      }

      const serverCount = Object.keys(lockfile.servers).length;
      const toolCount = Object.values(lockfile.servers).reduce(
        (acc, s) => acc + Object.keys(s.tools).length,
        0,
      );
      return {
        exitCode: 0,
        stdout: `Wrote ${resolvedLockfile} (${serverCount} server(s), ${toolCount} tool(s)).\n`,
        stderr: '',
      };
    }

    const result = await runAudit({
      cwd,
      extraConfigs: parsed.values.config,
      includeGlobal: !parsed.values['no-global'],
      inspect: command === 'diff' ? true : parsed.values.inspect,
      inspectTimeoutMs,
      lockfilePath: command === 'diff' ? resolvedLockfile : parsed.values.lockfile ? resolvedLockfile : undefined,
      ignoreFilePath: parsed.values['ignore-file'],
      noIgnore: parsed.values['no-ignore'],
      policy: policySpec,
    });

    if (command === 'diff') {
      const failedMsg = formatFailedInspectionsMessage(result.inspections ?? []);
      if (failedMsg) {
        return {
          exitCode: 2,
          stdout: '',
          stderr: `Error: Cannot complete diff because ${failedMsg}\n`,
        };
      }
    }

    const stdout = parsed.values.remediation
      ? `${formatRemediationReport(result, format === 'json' ? 'json' : 'markdown')}\n`
      : format === 'json'
        ? `${formatJsonReport(result)}\n`
        : format === 'sarif'
          ? `${formatSarifReport(result)}\n`
          : format === 'markdown'
            ? `${formatMarkdownReport(result)}\n`
            : `${formatTerminalReport(result, {
                useColor: parsed.values['no-color'] ? false : undefined,
              })}\n`;

    const coverageFailed = parsed.values['require-config'] &&
      !result.coverage.some((config) => config.status === 'scanned');
    const exitCode = coverageFailed || shouldFailAudit(result.findings, failOn) ? 1 : 0;
    return {
      exitCode,
      stdout,
      stderr: coverageFailed ? 'Error: --require-config needs at least one successfully parsed config.\n' : '',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { exitCode: 2, stdout: '', stderr: `Error: ${message}\n` };
  }
}

// Execute when invoked as CLI entrypoint
const isMain =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] !== undefined &&
  (process.argv[1].endsWith('cli.js') || process.argv[1].endsWith('cli.ts'));

if (isMain) {
  runCli(process.argv.slice(2)).then(({ exitCode, stdout, stderr }) => {
    if (stdout) process.stdout.write(stdout);
    if (stderr) process.stderr.write(stderr);
    process.exitCode = exitCode;
  });
}
