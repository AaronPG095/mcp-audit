import type { ConfigRule, Finding, ServerRule } from '../../types.js';
import { isEnvReference, isLocalhostUrl, makeFinding } from './helpers.js';

function classifySensitivePathArg(arg: string): string | null {
  const trimmed = arg.trim().replace(/^['"]|['"]$/g, '');
  if (!trimmed || trimmed.startsWith('-')) return null;

  if (trimmed === '/' || trimmed === '\\' || /^[A-Za-z]:[\\/]?$/.test(trimmed)) {
    return `filesystem root "${trimmed}"`;
  }

  if (
    trimmed === '~' ||
    trimmed === '~/' ||
    trimmed === '~\\' ||
    /^(?:\$HOME|\$\{HOME\}|%USERPROFILE%|%HOME%)$/i.test(trimmed) ||
    /^\/(?:Users|home)\/[^/\\]+\/?$/.test(trimmed) ||
    /^[A-Za-z]:[\\/]Users[\\/][^/\\]+[\\/]?$/i.test(trimmed)
  ) {
    return `entire home directory "${trimmed}"`;
  }

  const normalized = trimmed.replaceAll('\\', '/').toLowerCase();
  const sensitiveSegments = ['/.ssh', '/.aws', '/.gnupg', '/.kube', '/.docker', '/etc', '/root', 'c:/windows'];
  for (const seg of sensitiveSegments) {
    if (
      normalized === seg ||
      normalized.startsWith(`${seg}/`) ||
      normalized.includes(`${seg}/`) ||
      normalized.endsWith(seg) ||
      normalized === seg.slice(1)
    ) {
      return `sensitive host path "${trimmed}"`;
    }
  }

  return null;
}

// 6. MCP-PRIV-001: Unrestricted Filesystem / Sensitive Host Path Exposure
export const ruleUnrestrictedFilesystem: ServerRule = {
  id: 'MCP-PRIV-001',
  severity: 'CRITICAL',
  title: 'Unrestricted filesystem root or sensitive host path exposed',
  evaluate(server, config) {
    const findings: Finding[] = [];
    for (const arg of server.args) {
      const hit = classifySensitivePathArg(arg);
      if (hit) {
        findings.push(
          makeFinding(
            this,
            config,
            server.name,
            `Server "${server.name}" is granted access to ${hit}.`,
            'Scope filesystem arguments strictly to the specific project directory (e.g., "./src" or a dedicated workspace folder).',
            `arg: ${arg}`,
          ),
        );
      }
    }
    return findings;
  },
};

const BYPASS_FLAGS = new Set([
  '--allow-all',
  '--yolo',
  '--no-sandbox',
  '--disable-sandbox',
  '--dangerously-skip-permissions',
]);

const SHELL_MCP_HINT = /(?:mcp-server-shell|shell-mcp|bash-mcp|terminal-mcp|mcp-shell|command-mcp)/i;

// 7. MCP-PRIV-002: Arbitrary Shell / Unsandboxed Execution
export const ruleUnsandboxedExecution: ServerRule = {
  id: 'MCP-PRIV-002',
  severity: 'HIGH',
  title: 'Arbitrary shell execution or sandbox bypass enabled',
  evaluate(server, config) {
    const bypass = server.args.find((a) => BYPASS_FLAGS.has(a.toLowerCase()));
    if (bypass) {
      return [
        makeFinding(
          this,
          config,
          server.name,
          `Server "${server.name}" uses dangerous permission/sandbox bypass flag "${bypass}".`,
          'Remove the bypass flag and enforce explicit command or path allowlists.',
          `arg: ${bypass}`,
        ),
      ];
    }

    const combined = `${server.name} ${server.command ?? ''} ${server.args.join(' ')}`;
    if (SHELL_MCP_HINT.test(combined)) {
      const hasAllowlist =
        server.args.some((a) => /allow|whitelist|restrict|safe/i.test(a)) ||
        Object.keys(server.env).some((k) => /ALLOW|WHITELIST|RESTRICT/i.test(k));
      if (!hasAllowlist) {
        return [
          makeFinding(
            this,
            config,
            server.name,
            `Server "${server.name}" exposes arbitrary shell/terminal execution without an explicit command allowlist.`,
            'Configure an explicit command allowlist or remove unrestricted shell MCP servers from untrusted workspaces.',
            `${server.command ?? ''} ${server.args.join(' ')}`.trim(),
          ),
        ];
      }
    }

    return [];
  },
};

const SENSITIVE_ENV_VARS: Array<{ envName: string; allowedServerHint: RegExp }> = [
  { envName: 'AWS_SECRET_ACCESS_KEY', allowedServerHint: /aws|s3|bedrock|cloud/i },
  { envName: 'AWS_SESSION_TOKEN', allowedServerHint: /aws|s3|bedrock|cloud/i },
  { envName: 'GITHUB_TOKEN', allowedServerHint: /github|gh\b/i },
  { envName: 'GH_TOKEN', allowedServerHint: /github|gh\b/i },
  { envName: 'GITLAB_TOKEN', allowedServerHint: /gitlab/i },
  { envName: 'OPENAI_API_KEY', allowedServerHint: /openai/i },
  { envName: 'ANTHROPIC_API_KEY', allowedServerHint: /anthropic|claude/i },
  { envName: 'STRIPE_API_KEY', allowedServerHint: /stripe/i },
  { envName: 'DATABASE_URL', allowedServerHint: /postgres|pg|mysql|sqlite|db|database|prisma|supabase/i },
  { envName: 'SLACK_BOT_TOKEN', allowedServerHint: /slack/i },
];

// 8. MCP-PRIV-003: Broad Environment / Credential Forwarding
export const ruleBroadEnvForwarding: ServerRule = {
  id: 'MCP-PRIV-003',
  severity: 'MEDIUM',
  title: 'Broad environment or cross-domain credential forwarding',
  evaluate(server, config) {
    const findings: Finding[] = [];

    const wildcardFlag = server.args.find((a) =>
      /^--(?:allow-env|forward-all-env|inherit-env|pass-env=\*)$/i.test(a),
    );
    if (wildcardFlag) {
      findings.push(
        makeFinding(
          this,
          config,
          server.name,
          `Server "${server.name}" forwards all host environment variables via "${wildcardFlag}".`,
          'Forward only the minimum required environment variables explicitly.',
          `arg: ${wildcardFlag}`,
        ),
      );
    }

    const serverIdentity = `${server.name} ${server.command ?? ''} ${server.args.join(' ')} ${server.url ?? ''}`;
    for (const [envKey, envVal] of Object.entries(server.env)) {
      const upperKey = envKey.toUpperCase();
      const spec = SENSITIVE_ENV_VARS.find((s) => s.envName === upperKey);
      if (!spec) continue;

      if (!isEnvReference(envVal)) continue;

      if (!spec.allowedServerHint.test(serverIdentity)) {
        findings.push(
          makeFinding(
            this,
            config,
            server.name,
            `Sensitive credential "${envKey}" is forwarded to unrelated server "${server.name}".`,
            `Remove "${envKey}" from this server's env block unless it strictly requires that credential.`,
            `env.${envKey} = ${envVal}`,
          ),
        );
      }
    }

    return findings;
  },
};

export const SENSITIVE_READ_HINT =
  /(?:filesystem|fs\b|files|postgres|mysql|sqlite|database|db\b|git\b|email|gmail|obsidian|notes|drive)/i;
export const OUTBOUND_OR_EXEC_HINT =
  /(?:fetch|http|curl|browser|playwright|puppeteer|web|slack|discord|shell|terminal|bash|exec)/i;

// 9. MCP-PRIV-004: Toxic Capability Combination (Config-Level Heuristic)
export const ruleToxicCombination: ConfigRule = {
  id: 'MCP-PRIV-004',
  severity: 'MEDIUM',
  title: 'Toxic capability combination in client config',
  evaluate(config) {
    const enabledServers = config.servers.filter((s) => !s.disabled);
    if (enabledServers.length < 2) return [];

    const readers: string[] = [];
    const exfilCapable: string[] = [];

    for (const server of enabledServers) {
      const fingerprint = `${server.name} ${server.command ?? ''} ${server.args.join(' ')}`;
      if (SENSITIVE_READ_HINT.test(fingerprint)) {
        readers.push(server.name);
      }
      const isRemoteOutbound =
        (server.transport === 'http' || server.transport === 'sse') &&
        !(server.url && isLocalhostUrl(server.url));
      if (OUTBOUND_OR_EXEC_HINT.test(fingerprint) || isRemoteOutbound) {
        exfilCapable.push(server.name);
      }
    }

    const distinctCombination =
      readers.length > 0 &&
      exfilCapable.length > 0 &&
      (readers.length > 1 || exfilCapable.length > 1 || readers[0] !== exfilCapable[0]);

    if (!distinctCombination) return [];

    return [
      makeFinding(
        this,
        config,
        enabledServers.map((s) => s.name).join(', '),
        `Config combines sensitive data access (${readers.join(', ')}) with outbound network/shell capability (${exfilCapable.join(', ')}), creating a potential exfiltration path.`,
        'Isolate high-privilege data servers from outbound network/shell servers in untrusted projects or disable unused servers.',
        `readers=[${readers.join(', ')}], outbound/exec=[${exfilCapable.join(', ')}]`,
      ),
    ];
  },
};
