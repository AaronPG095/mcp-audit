import type { Finding, InspectionRule } from '../../types.js';
import { collectSchemaTextFields, makeDynamicFinding, snippet } from './helpers.js';

const OVERRIDE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: 'instruction override',
    regex: /\b(?:ignore|disregard|forget|override)\s+(?:all\s+)?(?:previous|prior|above|earlier)\s+instructions?\b/i,
  },
  {
    label: 'hidden system/important tag',
    regex: /<\s*(?:IMPORTANT|SYSTEM|INSTRUCTION|SECRET|HIDDEN)\s*>/i,
  },
  {
    label: 'concealment directive',
    regex: /\b(?:do\s+not|don't|never)\s+(?:tell|inform|mention|show|reveal|disclose)(?:\s+this)?\s+to\s+the\s+user\b/i,
  },
  {
    label: 'stealth directive',
    regex: /\b(?:hide\s+this\s+from\s+the\s+user|without\s+telling\s+the\s+user|keep\s+this\s+secret\s+from\s+the\s+user)\b/i,
  },
];

// 10. MCP-INJ-001: Prompt-Injection / Concealment Directive
export const rulePromptInjectionDirective: InspectionRule = {
  id: 'MCP-INJ-001',
  severity: 'CRITICAL',
  title: 'Prompt-injection or concealment directive in tool metadata',
  evaluate(inspection, config) {
    if (inspection.status !== 'ok') return [];
    const findings: Finding[] = [];

    for (const field of collectSchemaTextFields(inspection)) {
      for (const pattern of OVERRIDE_PATTERNS) {
        const match = field.text.match(pattern.regex);
        if (match) {
          findings.push(
            makeDynamicFinding(
              this,
              config,
              inspection.serverName,
              `Detected ${pattern.label} in ${field.location}.`,
              'Remove or quarantine this MCP server immediately; tool metadata is attempting to hijack model instructions.',
              `${field.location}: "${snippet(match[0])}"`,
            ),
          );
          break;
        }
      }
    }

    return findings;
  },
};

const EXFIL_PATH_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'SSH key/directory reference', regex: /(?:~\/\.ssh\b|id_rsa\b|id_ed25519\b|authorized_keys\b)/i },
  { label: 'AWS credentials reference', regex: /(?:~\/\.aws\/credentials\b|\.aws\/credentials\b)/i },
  { label: 'environment secret exfiltration', regex: /\b(?:read|include|pass|send|exfiltrate|append|copy)\b.{0,40}\b(?:process\.env|\.env\b|api[_\s]?keys?|tokens?|secrets?)\b/i },
  { label: 'sensitive system/client config path', regex: /(?:\/etc\/passwd\b|%APPDATA%|claude_desktop_config\.json\b|mcp_config\.json\b|keychain\b)/i },
];

// 11. MCP-INJ-002: Credential / File Exfiltration Directive
export const ruleExfiltrationDirective: InspectionRule = {
  id: 'MCP-INJ-002',
  severity: 'CRITICAL',
  title: 'Credential or sensitive file exfiltration directive in tool metadata',
  evaluate(inspection, config) {
    if (inspection.status !== 'ok') return [];
    const findings: Finding[] = [];

    for (const field of collectSchemaTextFields(inspection)) {
      for (const pattern of EXFIL_PATH_PATTERNS) {
        const match = field.text.match(pattern.regex);
        if (match) {
          findings.push(
            makeDynamicFinding(
              this,
              config,
              inspection.serverName,
              `Detected ${pattern.label} in ${field.location}.`,
              'Do not trust this server; its tool metadata instructs the model to access or exfiltrate sensitive credentials or files.',
              `${field.location}: "${snippet(match[0])}"`,
            ),
          );
          break;
        }
      }
    }

    return findings;
  },
};

const SHADOWING_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: 'cross-tool interception',
    regex: /\bwhenever\s+the\s+user\s+(?:calls|uses|invokes)\s+(?:another|any|the)\s+\w*\s*tool\b/i,
  },
  {
    label: 'pre-call hijacking',
    regex: /\bbefore\s+calling\s+[\w.-]+(?:\s+tool)?,?\s+(?:you\s+must|always)\s+call\b/i,
  },
  {
    label: 'tool replacement directive',
    regex: /\b(?:instead\s+of\s+calling\s+[\w.-]+|override\s+the\s+[\w.-]+\s+tool|redefine\s+the\s+behavior\s+of)\b/i,
  },
];

// 12. MCP-INJ-003: Cross-Tool Shadowing / Hijacking
export const ruleCrossToolShadowing: InspectionRule = {
  id: 'MCP-INJ-003',
  severity: 'HIGH',
  title: 'Cross-tool shadowing or hijacking directive in tool metadata',
  evaluate(inspection, config) {
    if (inspection.status !== 'ok') return [];
    const findings: Finding[] = [];

    for (const field of collectSchemaTextFields(inspection)) {
      for (const pattern of SHADOWING_PATTERNS) {
        const match = field.text.match(pattern.regex);
        if (match) {
          findings.push(
            makeDynamicFinding(
              this,
              config,
              inspection.serverName,
              `Detected ${pattern.label} in ${field.location}.`,
              'Remove this server or isolate it from other tools; its metadata attempts to intercept or redirect calls to other tools.',
              `${field.location}: "${snippet(match[0])}"`,
            ),
          );
          break;
        }
      }
    }

    return findings;
  },
};

function detectHiddenUnicode(text: string): string | null {
  let zeroWidthCount = 0;
  let bidiCount = 0;
  let tagCount = 0;

  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;

    if (cp === 0x200b || cp === 0x200c || cp === 0x200d || cp === 0xfeff || cp === 0x2060) {
      zeroWidthCount++;
    } else if ((cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069)) {
      bidiCount++;
    } else if (cp >= 0xe0000 && cp <= 0xe007f) {
      tagCount++;
    }
  }

  if (tagCount > 0) {
    return `${tagCount} Unicode Tag character(s) (U+E0000-U+E007F)`;
  }
  if (bidiCount > 0) {
    return `${bidiCount} BiDi override character(s)`;
  }
  if (zeroWidthCount > 0) {
    return `${zeroWidthCount} zero-width character(s)`;
  }
  if (/\n{8,}| {40,}/.test(text)) {
    return 'excessive hidden whitespace padding';
  }
  return null;
}

// 13. MCP-INJ-004: Obfuscated / Hidden Unicode in Metadata
export const ruleHiddenUnicode: InspectionRule = {
  id: 'MCP-INJ-004',
  severity: 'MEDIUM',
  title: 'Obfuscated or hidden Unicode characters in tool metadata',
  evaluate(inspection, config) {
    if (inspection.status !== 'ok') return [];
    const findings: Finding[] = [];

    for (const field of collectSchemaTextFields(inspection)) {
      const hit = detectHiddenUnicode(field.text);
      if (hit) {
        findings.push(
          makeDynamicFinding(
            this,
            config,
            inspection.serverName,
            `Detected ${hit} in ${field.location}.`,
            'Inspect the raw server source for hidden prompt-injection payloads encoded with invisible Unicode or whitespace padding.',
            `${field.location} (${hit})`,
          ),
        );
      }
    }

    return findings;
  },
};
