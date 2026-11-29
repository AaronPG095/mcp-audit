import type { AuditResult } from '../types.js';

// These rules include config-derived details in their standard remediation text.
const REPORT_GUIDANCE: Readonly<Record<string, string>> = {
  'MCP-SC-001': 'In the server arguments, pin the package to an exact audited version. Use package@version for npm runners or package==version for uvx.',
  'MCP-PRIV-003': 'Review the environment settings for this server. Forward only the variables it needs and remove forwarding options that expose the entire host environment.',
};

function escapeMarkdown(value: string): string {
  return value
    .replace(/[\x00-\x1f\x7f-\x9f]/g, ' ')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/[\\`*_\[\]~]/g, '\\$&');
}

export function formatRemediationReport(result: AuditResult, format: 'json' | 'markdown'): string {
  const report = {
    reportVersion: 1,
    scannedConfigs: result.coverage.filter((config) => config.status === 'scanned').length,
    enabledServers: result.summary.serversScanned,
    suppressedCount: result.suppressedFindings?.length ?? 0,
    findings: result.findings.map((finding) => ({
      ruleId: finding.ruleId,
      severity: finding.severity,
      filePath: finding.filePath,
      client: finding.client,
      serverName: finding.serverName,
      reason: finding.title,
      suggestedFix: REPORT_GUIDANCE[finding.ruleId] ?? finding.remediation,
    })),
  };

  if (format === 'json') return JSON.stringify(report, null, 2);

  const lines = [
    '# MCP Audit remediation report',
    '',
    `Scanned configs: ${report.scannedConfigs} · Enabled servers: ${report.enabledServers} · Suppressed findings: ${report.suppressedCount}`,
  ];
  if (report.scannedConfigs === 0) {
    lines.push('', 'No config was successfully scanned.');
  } else if (report.findings.length === 0) {
    lines.push('', 'No active findings to review.');
  }

  for (const finding of report.findings) {
    lines.push(
      '',
      `## ${finding.severity} · ${escapeMarkdown(finding.ruleId)}`,
      '',
      `- **Config** ${escapeMarkdown(finding.filePath)} (${finding.client})`,
      `- **Server** ${escapeMarkdown(finding.serverName)}`,
      `- **Reason** ${escapeMarkdown(finding.reason)}`,
      `- **Suggested fix** ${escapeMarkdown(finding.suggestedFix)}`,
    );
  }

  return lines.join('\n');
}
