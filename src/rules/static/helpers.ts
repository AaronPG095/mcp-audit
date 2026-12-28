import path from 'node:path';
import type { DiscoveredConfig, Finding } from '../../types.js';

export function makeFinding(
  rule: { id: string; severity: Finding['severity']; title: string },
  config: DiscoveredConfig,
  serverName: string,
  message: string,
  remediation: string,
  evidence?: string,
): Finding {
  return {
    ruleId: rule.id,
    severity: rule.severity,
    title: rule.title,
    message,
    remediation,
    filePath: config.path,
    client: config.client,
    serverName,
    evidence,
  };
}

export function isEnvReference(val: string): boolean {
  const t = val.trim();
  return (
    /^\$\{[A-Za-z0-9_.:-]+\}$/.test(t) ||
    /^\$[A-Za-z_][A-Za-z0-9_]*$/.test(t) ||
    /^%[A-Za-z_][A-Za-z0-9_]*%$/.test(t) ||
    /^\{\{[A-Za-z0-9_.-]+\}\}$/.test(t) ||
    /^op:\/\/.+/.test(t) ||
    /^env:[A-Za-z_][A-Za-z0-9_]*$/.test(t)
  );
}

export function isPlaceholder(val: string): boolean {
  const lower = val.trim().toLowerCase();
  if (!lower) return true;
  if (
    lower.includes('your-') ||
    lower.includes('your_') ||
    lower.includes('changeme') ||
    lower.includes('replace-me') ||
    lower.includes('placeholder') ||
    lower === 'example' ||
    lower === 'test' ||
    lower === 'dummy'
  ) {
    return true;
  }
  if (/^(x+|0+|\*+|\.+)$/.test(lower)) return true;
  if (/^<[^>]+>$/.test(lower)) return true;
  return false;
}

export function commandBasename(command?: string): string {
  if (!command) return '';
  const normalized = command.replaceAll('\\', '/');
  return path.posix.basename(normalized).toLowerCase().replace(/\.(exe|cmd|bat)$/, '');
}

export function isLocalhostUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
  } catch {
    return false;
  }
}
