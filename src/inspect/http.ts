import { estimateToolSchemaTokens } from '../rules/dynamicRules.js';
import type { McpServerConfig, ServerInspectionResult } from '../types.js';
import {
  assertReadOnlyMethod,
  DEFAULT_INSPECT_TIMEOUT_MS,
  isRecord,
  type JsonRpcResponse,
  normalizePrompts,
  normalizeResources,
  normalizeTools,
  resolveEnvPlaceholders,
} from './shared.js';

function parseSseOrJsonRpc(contentType: string, bodyText: string): JsonRpcResponse | null {
  if (contentType.includes('text/event-stream')) {
    const lines = bodyText.split(/\r?\n/);
    let lastParsed: JsonRpcResponse | null = null;
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload);
        if (isRecord(parsed)) {
          lastParsed = parsed as JsonRpcResponse;
        }
      } catch {
        // ignore non-JSON SSE event
      }
    }
    return lastParsed;
  }

  const parsed = JSON.parse(bodyText);
  if (Array.isArray(parsed)) {
    return (parsed[0] as JsonRpcResponse) ?? null;
  }
  return isRecord(parsed) ? (parsed as JsonRpcResponse) : null;
}

export async function inspectHttpServer(
  server: McpServerConfig,
  configPath: string,
  timeoutMs = DEFAULT_INSPECT_TIMEOUT_MS,
): Promise<ServerInspectionResult> {
  if (!server.url) {
    return {
      serverName: server.name,
      configPath,
      transport: server.transport,
      status: 'skipped',
      tools: [],
      resources: [],
      prompts: [],
      error: 'No URL specified for HTTP/SSE server.',
    };
  }

  let sessionId: string | undefined;
  let nextId = 1;

  const baseHeaders: Record<string, string> = {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
  };
  for (const [k, v] of Object.entries(server.headers)) {
    baseHeaders[k] = resolveEnvPlaceholders(v, process.env);
  }

  const postRpc = async (
    method: string,
    params?: Record<string, unknown>,
    isNotification = false,
  ): Promise<JsonRpcResponse | null> => {
    assertReadOnlyMethod(method);
    const body = isNotification
      ? JSON.stringify({ jsonrpc: '2.0', method })
      : JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params: params ?? {} });

    const headers: Record<string, string> = { ...baseHeaders };
    if (sessionId) {
      headers['mcp-session-id'] = sessionId;
    }

    const res = await fetch(server.url!, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });

    const returnedSession = res.headers.get('mcp-session-id');
    if (returnedSession) {
      sessionId = returnedSession;
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }

    if (isNotification || res.status === 202) {
      return null;
    }

    const text = await res.text();
    if (!text.trim()) return null;
    return parseSseOrJsonRpc(res.headers.get('content-type') ?? '', text);
  };

  try {
    const initRes = await postRpc('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'mcp-audit', version: '0.2.0' },
    });

    if (initRes?.error) {
      throw new Error(initRes.error.message ?? 'initialize failed');
    }

    const initResult = initRes && isRecord(initRes.result) ? initRes.result : {};
    const protocolVersion =
      typeof initResult.protocolVersion === 'string' ? initResult.protocolVersion : undefined;
    const serverInfo = isRecord(initResult.serverInfo)
      ? {
          name: typeof initResult.serverInfo.name === 'string' ? initResult.serverInfo.name : undefined,
          version:
            typeof initResult.serverInfo.version === 'string' ? initResult.serverInfo.version : undefined,
        }
      : undefined;

    await postRpc('notifications/initialized', undefined, true);

    const toolsRes = await postRpc('tools/list', {});
    if (toolsRes?.error && toolsRes.error.code !== -32601) {
      throw new Error(toolsRes.error.message ?? 'tools/list failed');
    }
    const tools =
      toolsRes && isRecord(toolsRes.result) ? normalizeTools(toolsRes.result.tools) : [];

    const resourcesRes = await postRpc('resources/list', {});
    const resources =
      resourcesRes && !resourcesRes.error && isRecord(resourcesRes.result)
        ? normalizeResources(resourcesRes.result.resources)
        : [];

    const promptsRes = await postRpc('prompts/list', {});
    const prompts =
      promptsRes && !promptsRes.error && isRecord(promptsRes.result)
        ? normalizePrompts(promptsRes.result.prompts)
        : [];

    return {
      serverName: server.name,
      configPath,
      transport: server.transport,
      status: 'ok',
      protocolVersion,
      serverInfo,
      tools,
      resources,
      prompts,
      estimatedSchemaTokens: estimateToolSchemaTokens(tools),
    };
  } catch (err) {
    return {
      serverName: server.name,
      configPath,
      transport: server.transport,
      status: 'error',
      tools: [],
      resources: [],
      prompts: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
