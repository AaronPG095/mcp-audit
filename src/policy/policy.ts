import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type {
  FailOnThreshold,
  Finding,
  PolicyConfig,
  PolicyRuleOverride,
  PolicySchemaBloatConfig,
  Severity,
} from '../types.js';

const VALID_SEVERITIES = new Set<Severity>(['CRITICAL', 'HIGH', 'MEDIUM', 'INFO']);

export const BUILTIN_POLICIES: Record<string, PolicyConfig> = {
  'strict-ci': {
    version: 1,
    name: 'strict-ci',
    failOn: 'MEDIUM',
    rules: {
      'MCP-SC-003': { severity: 'HIGH' },
      'MCP-PRIV-003': { severity: 'HIGH' },
      'MCP-PRIV-004': { severity: 'HIGH' },
    },
    schemaBloat: {
      maxTools: 10,
      maxTokens: 1500,
    },
  },
  'local-dev': {
    version: 1,
    name: 'local-dev',
    failOn: 'CRITICAL',
    rules: {
      'MCP-PERF-001': { disabled: true },
    },
    schemaBloat: {
      maxTools: 30,
      maxTokens: 6000,
    },
  },
  'zero-trust': {
    version: 1,
    name: 'zero-trust',
    failOn: 'INFO',
    rules: {
      'MCP-SC-003': { severity: 'HIGH' },
      'MCP-PRIV-003': { severity: 'HIGH' },
      'MCP-PRIV-004': { severity: 'HIGH' },
      'MCP-INJ-004': { severity: 'HIGH' },
    },
    schemaBloat: {
      maxTools: 8,
      maxTokens: 1200,
    },
  },
  'readonly-audit': {
    version: 1,
    name: 'readonly-audit',
    failOn: 'none',
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseFailOnValue(raw: unknown, label: string): FailOnThreshold {
  if (typeof raw !== 'string') {
    throw new Error(`Invalid policy ${label}: "failOn" must be CRITICAL, HIGH, MEDIUM, INFO, or none.`);
  }
  const upper = raw.toUpperCase();
  if (upper === 'NONE') return 'none';
  if (VALID_SEVERITIES.has(upper as Severity)) return upper as Severity;
  throw new Error(`Invalid policy ${label}: unsupported "failOn" value "${raw}".`);
}

function validatePolicy(raw: unknown, label: string): PolicyConfig {
  if (!isRecord(raw) || raw.version !== 1) {
    throw new Error(`Invalid policy ${label}: expected object with "version": 1.`);
  }

  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : label;
  const failOn = raw.failOn !== undefined ? parseFailOnValue(raw.failOn, label) : undefined;

  let rules: Record<string, PolicyRuleOverride> | undefined;
  if (raw.rules !== undefined) {
    if (!isRecord(raw.rules)) {
      throw new Error(`Invalid policy ${label}: "rules" must be an object keyed by rule ID.`);
    }
    rules = {};
    for (const [ruleId, entry] of Object.entries(raw.rules)) {
      if (!isRecord(entry)) {
        throw new Error(`Invalid policy ${label}: rule override for "${ruleId}" must be an object.`);
      }
      const override: PolicyRuleOverride = {};
      if (entry.severity !== undefined) {
        if (typeof entry.severity !== 'string' || !VALID_SEVERITIES.has(entry.severity.toUpperCase() as Severity)) {
          throw new Error(`Invalid policy ${label}: invalid severity "${String(entry.severity)}" for rule "${ruleId}".`);
        }
        override.severity = entry.severity.toUpperCase() as Severity;
      }
      if (entry.disabled !== undefined) {
        if (typeof entry.disabled !== 'boolean') {
          throw new Error(`Invalid policy ${label}: "disabled" for rule "${ruleId}" must be a boolean.`);
        }
        override.disabled = entry.disabled;
      }
      rules[ruleId] = override;
    }
  }

  let schemaBloat: PolicySchemaBloatConfig | undefined;
  if (raw.schemaBloat !== undefined) {
    if (!isRecord(raw.schemaBloat)) {
      throw new Error(`Invalid policy ${label}: "schemaBloat" must be an object.`);
    }
    schemaBloat = {};
    if (raw.schemaBloat.maxTools !== undefined) {
      if (
        typeof raw.schemaBloat.maxTools !== 'number' ||
        !Number.isFinite(raw.schemaBloat.maxTools) ||
        raw.schemaBloat.maxTools <= 0
      ) {
        throw new Error(`Invalid policy ${label}: "schemaBloat.maxTools" must be a positive number.`);
      }
      schemaBloat.maxTools = raw.schemaBloat.maxTools;
    }
    if (raw.schemaBloat.maxTokens !== undefined) {
      if (
        typeof raw.schemaBloat.maxTokens !== 'number' ||
        !Number.isFinite(raw.schemaBloat.maxTokens) ||
        raw.schemaBloat.maxTokens <= 0
      ) {
        throw new Error(`Invalid policy ${label}: "schemaBloat.maxTokens" must be a positive number.`);
      }
      schemaBloat.maxTokens = raw.schemaBloat.maxTokens;
    }
  }

  return {
    version: 1,
    name,
    failOn,
    rules,
    schemaBloat,
  };
}

export function resolvePolicy(spec: string, cwd: string): PolicyConfig {
  if (Object.hasOwn(BUILTIN_POLICIES, spec)) {
    return BUILTIN_POLICIES[spec]!;
  }

  const resolvedPath = path.resolve(cwd, spec);
  if (!existsSync(resolvedPath)) {
    throw new Error(
      `Policy "${spec}" not found. Expected a built-in preset (${Object.keys(BUILTIN_POLICIES).join(', ')}) or path to a policy JSON file.`,
    );
  }

  const rawText = readFileSync(resolvedPath, 'utf8');
  const cleanText = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  const parsed = JSON.parse(cleanText) as unknown;
  return validatePolicy(parsed, resolvedPath);
}

export function applyPolicyToFindings(findings: Finding[], policy: PolicyConfig): Finding[] {
  if (!policy.rules) return findings;
  const result: Finding[] = [];
  for (const finding of findings) {
    const override = policy.rules[finding.ruleId];
    if (override?.disabled) continue;
    if (override?.severity && override.severity !== finding.severity) {
      result.push({ ...finding, severity: override.severity });
    } else {
      result.push(finding);
    }
  }
  return result;
}
