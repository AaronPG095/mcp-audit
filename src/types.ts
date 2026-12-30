export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'INFO';

export const SEVERITY_RANK: Record<Severity, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  INFO: 1,
};

export type ClientKind =
  | 'claude-desktop'
  | 'claude-code'
  | 'cursor'
  | 'vscode'
  | 'antigravity'
  | 'gemini'
  | 'codex'
  | 'windsurf'
  | 'zed'
  | 'cline'
  | 'roo-code'
  | 'jetbrains'
  | 'repo'
  | 'custom';

export type TransportKind = 'stdio' | 'http' | 'sse' | 'unknown';

export type ConfigFormat = 'json' | 'jsonc' | 'toml' | 'xml';

export type ConfigScope = 'repo' | 'global' | 'custom';

export interface CandidateConfigPath {
  path: string;
  client: ClientKind;
  format: ConfigFormat;
  scope: ConfigScope;
  /** Optional nested JSON path hint (e.g., "mcp.servers" for VS Code settings.json). */
  label?: string;
}

export interface McpServerConfig {
  name: string;
  transport: TransportKind;
  command?: string;
  args: string[];
  url?: string;
  env: Record<string, string>;
  headers: Record<string, string>;
  disabled: boolean;
  /** Optional project path if defined under Claude Code's projects[path].mcpServers. */
  projectPath?: string;
  /** Raw normalized entry for future M2 dynamic inspection or custom rules. */
  raw: Record<string, unknown>;
}

export interface DiscoveredConfig {
  path: string;
  client: ClientKind;
  format: ConfigFormat;
  scope: ConfigScope;
  exists: boolean;
  servers: McpServerConfig[];
  parseError?: string;
}

export type ConfigCoverageStatus = 'scanned' | 'missing' | 'skipped' | 'error';

export interface ConfigCoverage {
  path: string;
  client: ClientKind;
  scope: ConfigScope;
  status: ConfigCoverageStatus;
  enabledServers: string[];
}

export interface Finding {
  ruleId: string;
  severity: Severity;
  title: string;
  message: string;
  remediation: string;
  filePath: string;
  client: ClientKind;
  serverName: string;
  /** Optional redacted snippet or field reference; never contains raw secrets. */
  evidence?: string;
  /** Optional OWASP MCP Top 10 category identifiers (e.g. ["MCP03", "MCP06"]). */
  owaspMcp?: string[];
}

export interface AuditSummary {
  configsScanned: number;
  configsWithErrors: number;
  serversScanned: number;
  totalFindings: number;
  countsBySeverity: Record<Severity, number>;
  suppressedCount?: number;
  expiredSuppressionsCount?: number;
}

export interface AuditResult {
  tool: 'mcp-audit';
  version: string;
  scannedAt: string;
  cwd: string;
  configs: DiscoveredConfig[];
  coverage: ConfigCoverage[];
  findings: Finding[];
  suppressedFindings?: SuppressedFinding[];
  expiredSuppressions?: ExpiredSuppressionWarning[];
  inspections?: ServerInspectionResult[];
  appliedPolicy?: string;
  summary: AuditSummary;
}

export type OutputFormat = 'terminal' | 'json' | 'sarif' | 'markdown';

export type FailOnThreshold = Severity | 'none';

export interface PolicyRuleOverride {
  severity?: Severity;
  disabled?: boolean;
}

export interface PolicySchemaBloatConfig {
  maxTools?: number;
  maxTokens?: number;
}

export interface PolicyConfig {
  version: 1;
  name?: string;
  failOn?: FailOnThreshold;
  rules?: Record<string, PolicyRuleOverride>;
  schemaBloat?: PolicySchemaBloatConfig;
}

export interface ScanOptions {
  cwd?: string;
  extraConfigs?: string[];
  includeGlobal?: boolean;
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
  homeDir?: string;
  inspect?: boolean;
  inspectTimeoutMs?: number;
  lockfilePath?: string;
  ignoreFilePath?: string;
  noIgnore?: boolean;
  policy?: string;
  now?: Date;
}

export interface SuppressionRule {
  ruleId: string;
  serverName?: string;
  filePath?: string;
  reason: string;
  expiresAt?: string;
}

export interface IgnoreFile {
  version: 1;
  suppressions: SuppressionRule[];
}

export interface SuppressedFinding {
  finding: Finding;
  suppression: SuppressionRule;
}

export interface ExpiredSuppressionWarning {
  ruleId: string;
  serverName?: string;
  filePath?: string;
  reason: string;
  expiresAt: string;
}

export interface ServerRule {
  id: string;
  severity: Severity;
  title: string;
  evaluate: (server: McpServerConfig, config: DiscoveredConfig) => Finding[];
}

export interface ConfigRule {
  id: string;
  severity: Severity;
  title: string;
  evaluate: (config: DiscoveredConfig) => Finding[];
}

export interface McpToolSchema {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export interface McpResourceSchema {
  uri: string;
  name?: string;
  description?: string;
  mimeType?: string;
}

export interface McpPromptArgumentSchema {
  name: string;
  description?: string;
  required?: boolean;
}

export interface McpPromptSchema {
  name: string;
  description?: string;
  arguments?: McpPromptArgumentSchema[];
}

export interface ServerInspectionResult {
  serverName: string;
  configPath: string;
  transport: TransportKind;
  status: 'ok' | 'error' | 'skipped';
  protocolVersion?: string;
  serverInfo?: { name?: string; version?: string };
  tools: McpToolSchema[];
  resources: McpResourceSchema[];
  prompts: McpPromptSchema[];
  estimatedSchemaTokens?: number;
  truncatedLists?: Array<'tools' | 'resources' | 'prompts'>;
  error?: string;
}

export interface InspectionRule {
  id: string;
  severity: Severity;
  title: string;
  evaluate: (inspection: ServerInspectionResult, config: DiscoveredConfig) => Finding[];
}

export interface LockfileToolEntry {
  descriptionHash: string;
  inputSchemaHash: string;
}

export interface LockfileResourceEntry {
  name?: string;
  descriptionHash: string;
  mimeType?: string;
}

export interface LockfilePromptEntry {
  descriptionHash: string;
  argumentsHash: string;
}

export interface LockfileServerEntry {
  transport: TransportKind;
  tools: Record<string, LockfileToolEntry>;
  resources: Record<string, LockfileResourceEntry>;
  prompts?: Record<string, LockfilePromptEntry>;
}

export interface AuditLockfile {
  lockfileVersion: 1;
  generatedAt: string;
  toolVersion: string;
  servers: Record<string, LockfileServerEntry>;
}
