import type { Finding, ServerRule } from '../../types.js';
import {
  KNOWN_SECRET_PATTERNS,
  redactSecret,
  SECRET_KEY_NAME_REGEX,
  shannonEntropy,
} from '../redact.js';
import { isEnvReference, isPlaceholder, makeFinding } from './helpers.js';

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
