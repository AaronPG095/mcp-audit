import path from 'node:path';
import { loadAllConfigs } from './discovery/loader.js';
import { getCandidateConfigPaths } from './discovery/paths.js';
import {
  applySuppressions,
  DEFAULT_IGNORE_FILE_NAME,
  loadIgnoreFile,
} from './ignore/ignore.js';
import { DEFAULT_INSPECT_TIMEOUT_MS, inspectServer } from './inspect/client.js';
import { diffLockfile, readLockfile } from './lockfile/lockfile.js';
import { applyPolicyToFindings, resolvePolicy } from './policy/policy.js';
import {
  DYNAMIC_INSPECTION_RULES,
  evaluateDynamicToxicCombination,
  evaluateSchemaTokenBloat,
} from './rules/dynamicRules.js';
import { getOwaspMcpTags } from './rules/owasp.js';
import {
  isEnvReferenceValue,
  redactArgs,
  redactSecret,
  redactSecretsInText,
  SECRET_KEY_NAME_REGEX,
} from './rules/redact.js';
import { STATIC_CONFIG_RULES, STATIC_SERVER_RULES } from './rules/staticRules.js';
import {
  SEVERITY_RANK,
  type AuditResult,
  type AuditSummary,
  type ConfigCoverage,
  type DiscoveredConfig,
  type ExpiredSuppressionWarning,
  type FailOnThreshold,
  type Finding,
  type PolicyConfig,
  type ScanOptions,
  type ServerInspectionResult,
  type Severity,
  type SuppressedFinding,
} from './types.js';

import { TOOL_VERSION } from './version.js';

export { TOOL_VERSION };

export function sortFindings(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => {
    const rankDiff = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    if (rankDiff !== 0) return rankDiff;
    const pathDiff = a.filePath.localeCompare(b.filePath);
    if (pathDiff !== 0) return pathDiff;
    const serverDiff = a.serverName.localeCompare(b.serverName);
    if (serverDiff !== 0) return serverDiff;
    return a.ruleId.localeCompare(b.ruleId);
  });
}

export function shouldFailAudit(findings: Finding[], failOn: FailOnThreshold): boolean {
  if (failOn === 'none') return false;
  const thresholdRank = SEVERITY_RANK[failOn];
  return findings.some((f) => SEVERITY_RANK[f.severity] >= thresholdRank);
}

function sanitizeConfigs(configs: DiscoveredConfig[]): DiscoveredConfig[] {
  return configs.map((cfg) => ({
    ...cfg,
    servers: cfg.servers.map((srv) => ({
      ...srv,
      command: srv.command !== undefined ? redactSecretsInText(srv.command) : undefined,
      url: srv.url !== undefined ? redactSecretsInText(srv.url) : undefined,
      args: redactArgs(srv.args),
      env: Object.fromEntries(
        Object.entries(srv.env).map(([k, v]) => [
          k,
          isEnvReferenceValue(v)
            ? v
            : SECRET_KEY_NAME_REGEX.test(k)
              ? redactSecret(v)
              : redactSecretsInText(v),
        ]),
      ),
      headers: Object.fromEntries(
        Object.entries(srv.headers).map(([k, v]) => [
          k,
          isEnvReferenceValue(v)
            ? v
            : SECRET_KEY_NAME_REGEX.test(k)
              ? redactSecret(v)
              : redactSecretsInText(v),
        ]),
      ),
      raw: {},
    })),
  }));
}

function sanitizeFindings(findings: Finding[]): Finding[] {
  return findings.map((f) => {
    const owaspMcp = f.owaspMcp ?? getOwaspMcpTags(f.ruleId);
    return {
      ...f,
      message: redactSecretsInText(f.message),
      remediation: redactSecretsInText(f.remediation),
      evidence: f.evidence !== undefined ? redactSecretsInText(f.evidence) : undefined,
      ...(owaspMcp ? { owaspMcp } : {}),
    };
  });
}

function buildSummary(
  configs: DiscoveredConfig[],
  configsWithErrors: number,
  serversScanned: number,
  findings: Finding[],
  suppressedCount?: number,
  expiredSuppressionsCount?: number,
): AuditSummary {
  const countsBySeverity: Record<Severity, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    INFO: 0,
  };
  for (const f of findings) {
    countsBySeverity[f.severity]++;
  }
  const summary: AuditSummary = {
    configsScanned: configs.length,
    configsWithErrors,
    serversScanned,
    totalFindings: findings.length,
    countsBySeverity,
  };
  if (suppressedCount !== undefined && suppressedCount > 0) {
    summary.suppressedCount = suppressedCount;
  }
  if (expiredSuppressionsCount !== undefined && expiredSuppressionsCount > 0) {
    summary.expiredSuppressionsCount = expiredSuppressionsCount;
  }
  return summary;
}

function evaluateStaticStage(options: ScanOptions): {
  cwd: string;
  rawConfigs: DiscoveredConfig[];
  coverage: ConfigCoverage[];
  findings: Finding[];
  serversScanned: number;
  configsWithErrors: number;
} {
  const cwd = options.cwd ?? process.cwd();
  const candidates = getCandidateConfigPaths(options);
  const { configs: rawConfigs, coverage } = loadAllConfigs(candidates);

  const findings: Finding[] = [];
  let serversScanned = 0;
  let configsWithErrors = 0;

  for (const config of rawConfigs) {
    if (config.parseError) {
      configsWithErrors++;
      continue;
    }

    for (const server of config.servers) {
      if (server.disabled) continue;
      serversScanned++;
      for (const rule of STATIC_SERVER_RULES) {
        findings.push(...rule.evaluate(server, config));
      }
    }

    for (const configRule of STATIC_CONFIG_RULES) {
      findings.push(...configRule.evaluate(config));
    }
  }

  return { cwd, rawConfigs, coverage, findings, serversScanned, configsWithErrors };
}

function finalizeAuditResult(
  stage: ReturnType<typeof evaluateStaticStage>,
  rawFindings: Finding[],
  inspections: ServerInspectionResult[] | undefined,
  options: ScanOptions,
  policy?: PolicyConfig,
): AuditResult {
  let activeFindings = policy ? applyPolicyToFindings(rawFindings, policy) : rawFindings;
  let suppressedFindings: SuppressedFinding[] | undefined;
  let expiredSuppressions: ExpiredSuppressionWarning[] | undefined;

  if (!options.noIgnore) {
    const required = Boolean(options.ignoreFilePath);
    const ignorePath = options.ignoreFilePath
      ? path.resolve(stage.cwd, options.ignoreFilePath)
      : path.join(stage.cwd, DEFAULT_IGNORE_FILE_NAME);
    const ignoreFile = loadIgnoreFile(ignorePath, required);
    if (ignoreFile) {
      const applied = applySuppressions(activeFindings, ignoreFile, stage.cwd, options.now);
      activeFindings = applied.activeFindings;
      if (applied.suppressedFindings.length > 0) {
        suppressedFindings = applied.suppressedFindings;
      }
      if (applied.expiredSuppressions.length > 0) {
        expiredSuppressions = applied.expiredSuppressions;
      }
    }
  }

  const sortedFindings = sanitizeFindings(sortFindings(activeFindings));
  const sanitizedSuppressed = suppressedFindings?.map((entry) => ({
    ...entry,
    finding: sanitizeFindings([entry.finding])[0]!,
  }));
  const sanitizedConfigs = sanitizeConfigs(stage.rawConfigs);

  return {
    tool: 'mcp-audit',
    version: TOOL_VERSION,
    scannedAt: new Date().toISOString(),
    cwd: stage.cwd,
    configs: sanitizedConfigs,
    coverage: stage.coverage,
    findings: sortedFindings,
    suppressedFindings: sanitizedSuppressed,
    expiredSuppressions,
    inspections,
    appliedPolicy: policy?.name,
    summary: buildSummary(
      sanitizedConfigs,
      stage.configsWithErrors,
      stage.serversScanned,
      sortedFindings,
      sanitizedSuppressed?.length,
      expiredSuppressions?.length,
    ),
  };
}

export function runStaticAudit(options: ScanOptions = {}): AuditResult {
  const stage = evaluateStaticStage(options);
  const policy = options.policy ? resolvePolicy(options.policy, stage.cwd) : undefined;
  return finalizeAuditResult(stage, stage.findings, undefined, options, policy);
}

export async function runAudit(options: ScanOptions = {}): Promise<AuditResult> {
  const stage = evaluateStaticStage(options);
  const policy = options.policy ? resolvePolicy(options.policy, stage.cwd) : undefined;
  let findings = [...stage.findings];
  let inspections: ServerInspectionResult[] | undefined;

  if (options.lockfilePath && !options.inspect) {
    throw new Error('--lockfile with scan requires --inspect (or use "mcp-audit diff").');
  }

  if (options.inspect) {
    const timeoutMs = options.inspectTimeoutMs ?? DEFAULT_INSPECT_TIMEOUT_MS;
    const inspectionTargets: Array<{ config: DiscoveredConfig; serverIdx: number }> = [];

    for (const config of stage.rawConfigs) {
      if (config.parseError) continue;
      config.servers.forEach((srv, idx) => {
        if (!srv.disabled) {
          inspectionTargets.push({ config, serverIdx: idx });
        }
      });
    }

    inspections = await Promise.all(
      inspectionTargets.map(({ config, serverIdx }) =>
        inspectServer(config.servers[serverIdx]!, config.path, timeoutMs),
      ),
    );

    const configByPath = new Map(stage.rawConfigs.map((c) => [c.path, c]));
    for (const insp of inspections) {
      const cfg = configByPath.get(insp.configPath);
      if (!cfg) continue;
      for (const rule of DYNAMIC_INSPECTION_RULES) {
        if (rule.id === 'MCP-PERF-001' && policy?.schemaBloat) {
          findings.push(...evaluateSchemaTokenBloat(insp, cfg, policy.schemaBloat));
        } else {
          findings.push(...rule.evaluate(insp, cfg));
        }
      }
    }

    for (const config of stage.rawConfigs) {
      if (config.parseError) continue;
      const upgraded = evaluateDynamicToxicCombination(inspections, config);
      if (upgraded.length > 0) {
        findings = findings.filter(
          (f) => !(f.ruleId === 'MCP-PRIV-004' && f.filePath === config.path),
        );
        findings.push(...upgraded);
      }
    }

    if (options.lockfilePath) {
      const lockfile = readLockfile(options.lockfilePath);
      findings.push(...diffLockfile(lockfile, inspections, stage.rawConfigs, stage.cwd));
    }
  }

  return finalizeAuditResult(stage, findings, inspections, options, policy);
}
