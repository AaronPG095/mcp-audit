/**
 * Mapping from mcp-audit rule IDs to applicable OWASP MCP Top 10 categories.
 * Rules without a direct OWASP MCP Top 10 counterpart (MCP-NET-001 transport TLS,
 * MCP-PERF-001 context token footprint) are intentionally omitted rather than misclassified.
 */
export const RULE_OWASP_MCP_MAP: Record<string, string[]> = {
  'MCP-SEC-001': ['MCP01'],
  'MCP-SC-001': ['MCP04'],
  'MCP-SC-002': ['MCP04', 'MCP05'],
  'MCP-SC-003': ['MCP05'],
  'MCP-PRIV-001': ['MCP02'],
  'MCP-PRIV-002': ['MCP02', 'MCP05'],
  'MCP-PRIV-003': ['MCP01', 'MCP02'],
  'MCP-PRIV-004': ['MCP02', 'MCP06'],
  'MCP-INJ-001': ['MCP03', 'MCP06'],
  'MCP-INJ-002': ['MCP01', 'MCP06'],
  'MCP-INJ-003': ['MCP03', 'MCP06'],
  'MCP-INJ-004': ['MCP03', 'MCP06'],
  'MCP-DRIFT-001': ['MCP04', 'MCP03'],
};

export function getOwaspMcpTags(ruleId: string): string[] | undefined {
  return RULE_OWASP_MCP_MAP[ruleId];
}
