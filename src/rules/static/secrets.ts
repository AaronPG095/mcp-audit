import type { Finding, ServerRule } from '../../types.js';
import { redactSecret, shannonEntropy } from '../redact.js';
import { isEnvReference, isPlaceholder, makeFinding } from './helpers.js';

const KNOWN_SECRET_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: 'GitHub Token', regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/ },
  { label: 'GitHub Fine-Grained PAT', regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { label: 'Anthropic API Key', regex: /\bsk-ant-[A-Za-z0-9_-]{16,}\b/ },
  { label: 'OpenAI API Key', regex: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/ },
  { label: 'Google API Key', regex: /\bAIza[0-9A-Za-z_-]{30,}\b/ },
  { label: 'Slack Token', regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
  { label: 'Stripe Key', regex: /\b(?:sk|rk)_live_[0-9A-Za-z]{16,}\b/ },
  { label: 'Private Key Header', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
];

const SECRET_KEY_NAME_REGEX =
  /(?:key|token|secret|password|passwd|pwd|credential|auth|api_key|apikey|private)/i;

// 1. MCP-SEC-001: Hardcoded Secrets in Config
export const ruleHardcodedSecrets: ServerRule = {
  id: 'MCP-SEC-001',
  severity: 'CRITICAL',
  title: 'Hardcoded secret or credential in MCP config',
  evaluate(server, config) {
    const findings: Finding[] = [];

    const checkEntry = (location: string, key: string | undefined, value: string) => {
      if (isEnvReference(value) || isPlaceholder(value)) return;

      for (const pattern of KNOWN_SECRET_PATTERNS) {
        const match = value.match(pattern.regex);
        if (match) {
          findings.push(
            makeFinding(
              this,
              config,
              server.name,
              `${pattern.label} hardcoded in ${location}${key ? ` ("${key}")` : ''}.`,
              'Remove the literal credential from config and reference an environment variable (e.g., "${MY_TOKEN}") or OS keychain.',
              `${location}${key ? `.${key}` : ''} = ${redactSecret(match[0])}`,
            ),
          );
          return;
        }
      }

      if (key && /^authorization$/i.test(key)) {
        const bearerMatch = value.match(/^Bearer\s+(.+)$/i);
        if (bearerMatch && bearerMatch[1] && !isEnvReference(bearerMatch[1]) && !isPlaceholder(bearerMatch[1])) {
          findings.push(
            makeFinding(
              this,
              config,
              server.name,
              `Literal Bearer token hardcoded in ${location} ("${key}").`,
              'Replace the literal Bearer token with an environment variable reference or dynamic auth helper.',
              `${location}.${key} = Bearer ${redactSecret(bearerMatch[1])}`,
            ),
          );
          return;
        }
      }

      if (key && SECRET_KEY_NAME_REGEX.test(key) && value.length >= 16 && shannonEntropy(value) >= 3.2) {
        findings.push(
          makeFinding(
            this,
            config,
            server.name,
            `High-entropy credential hardcoded in ${location} ("${key}").`,
            'Store secrets outside MCP config files and inject them via environment variable references.',
            `${location}.${key} = ${redactSecret(value)}`,
          ),
        );
      }
    };

    for (const [k, v] of Object.entries(server.env)) {
      checkEntry('env', k, v);
    }
    for (const [k, v] of Object.entries(server.headers)) {
      checkEntry('headers', k, v);
    }
    server.args.forEach((arg, idx) => {
      checkEntry(`args[${idx}]`, undefined, arg);
    });

    return findings;
  },
};
