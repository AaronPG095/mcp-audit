import type { McpServerConfig, ServerInspectionResult } from '../types.js';
import { inspectHttpServer } from './http.js';
import {
  ALLOWED_READ_ONLY_METHODS,
  assertReadOnlyMethod,
  DEFAULT_INSPECT_TIMEOUT_MS,
} from './shared.js';
import { inspectStdioServer } from './stdio.js';

export {
  ALLOWED_READ_ONLY_METHODS,
  assertReadOnlyMethod,
  DEFAULT_INSPECT_TIMEOUT_MS,
  inspectHttpServer,
  inspectStdioServer,
};

export async function inspectServer(
  server: McpServerConfig,
  configPath: string,
  timeoutMs = DEFAULT_INSPECT_TIMEOUT_MS,
): Promise<ServerInspectionResult> {
  if (server.transport === 'stdio' || (!server.url && server.command)) {
    return inspectStdioServer(server, configPath, timeoutMs);
  }
  if (server.transport === 'http' || server.transport === 'sse' || server.url) {
    return inspectHttpServer(server, configPath, timeoutMs);
  }
  return {
    serverName: server.name,
    configPath,
    transport: server.transport,
    status: 'skipped',
    tools: [],
    resources: [],
    prompts: [],
    error: 'Unsupported or unknown MCP transport.',
  };
}
