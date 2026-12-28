import { spawn } from 'node:child_process';
import { estimateToolSchemaTokens } from '../rules/dynamicRules.js';
import type {
  McpPromptSchema,
  McpResourceSchema,
  McpServerConfig,
  McpToolSchema,
  ServerInspectionResult,
} from '../types.js';
import {
  assertReadOnlyMethod,
  buildMinimalChildEnv,
  DEFAULT_INSPECT_TIMEOUT_MS,
  isRecord,
  type JsonRpcResponse,
  MAX_PAGINATION_PAGES,
  normalizePrompts,
  normalizeResources,
  normalizeTools,
} from './shared.js';

export async function inspectStdioServer(
  server: McpServerConfig,
  configPath: string,
  timeoutMs = DEFAULT_INSPECT_TIMEOUT_MS,
): Promise<ServerInspectionResult> {
  if (!server.command) {
    return {
      serverName: server.name,
      configPath,
      transport: server.transport,
      status: 'skipped',
      tools: [],
      resources: [],
      prompts: [],
      error: 'No command specified for stdio server.',
    };
  }

  const child = spawn(server.command, server.args, {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: buildMinimalChildEnv(server.env),
    shell: false,
    windowsHide: true,
  });

  let stderrTail = '';
  child.stderr?.setEncoding('utf8');
  child.stderr?.on('data', (chunk: string) => {
    stderrTail = (stderrTail + chunk).slice(-500);
  });

  const pending = new Map<
    number,
    { resolve: (res: JsonRpcResponse) => void; reject: (err: Error) => void }
  >();
  let nextId = 1;
  let buffer = Buffer.alloc(0);

  const rejectAllPending = (err: Error) => {
    for (const entry of pending.values()) {
      entry.reject(err);
    }
    pending.clear();
  };

  const handleParsedMessage = (msg: unknown) => {
    if (!isRecord(msg)) return;
    const id = msg.id;
    if (typeof id === 'number' && pending.has(id)) {
      const handler = pending.get(id)!;
      pending.delete(id);
      handler.resolve(msg as JsonRpcResponse);
    }
  };

  const drainBuffer = () => {
    while (buffer.length > 0) {
      const asText = buffer.toString('utf8');
      const headerMatch = asText.match(/^Content-Length:\s*(\d+)\r?\n\r?\n/i);
      if (headerMatch && headerMatch[1]) {
        const headerByteLen = Buffer.byteLength(headerMatch[0], 'utf8');
        const bodyLen = Number(headerMatch[1]);
        if (buffer.length < headerByteLen + bodyLen) {
          return;
        }
        const body = buffer.subarray(headerByteLen, headerByteLen + bodyLen).toString('utf8');
        buffer = buffer.subarray(headerByteLen + bodyLen);
        try {
          handleParsedMessage(JSON.parse(body));
        } catch {
          // ignore malformed non-JSON frame
        }
        continue;
      }

      const nlIdx = buffer.indexOf('\n');
      if (nlIdx === -1) {
        return;
      }
      const line = buffer.subarray(0, nlIdx).toString('utf8').trim();
      buffer = buffer.subarray(nlIdx + 1);
      if (!line) continue;
      try {
        handleParsedMessage(JSON.parse(line));
      } catch {
        // ignore non-JSON stdout noise
      }
    }
  };

  child.stdout?.on('data', (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk]);
    drainBuffer();
  });

  child.on('error', (err) => {
    rejectAllPending(new Error(`Failed to spawn server: ${err.message}`));
  });

  child.on('exit', (code, signal) => {
    if (pending.size > 0) {
      rejectAllPending(
        new Error(
          `Server exited prematurely (code=${code ?? 'null'}, signal=${signal ?? 'null'})${
            stderrTail ? `: ${stderrTail.trim()}` : ''
          }`,
        ),
      );
    }
  });

  const sendRequest = (method: string, params?: Record<string, unknown>): Promise<JsonRpcResponse> => {
    assertReadOnlyMethod(method);
    const id = nextId++;
    const payload = JSON.stringify({ jsonrpc: '2.0', id, method, params: params ?? {} }) + '\n';

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`MCP request "${method}" timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      pending.set(id, {
        resolve: (res) => {
          clearTimeout(timer);
          resolve(res);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });

      if (!child.stdin || child.stdin.destroyed) {
        clearTimeout(timer);
        pending.delete(id);
        reject(new Error('Server stdin is closed'));
        return;
      }

      child.stdin.write(payload, 'utf8');
    });
  };

  const sendNotification = (method: string): void => {
    assertReadOnlyMethod(method);
    if (child.stdin && !child.stdin.destroyed) {
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method }) + '\n', 'utf8');
    }
  };

  try {
    const initRes = await sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'mcp-audit', version: '0.2.0' },
    });

    if (initRes.error) {
      throw new Error(initRes.error.message ?? 'initialize failed');
    }

    const initResult = isRecord(initRes.result) ? initRes.result : {};
    const protocolVersion =
      typeof initResult.protocolVersion === 'string' ? initResult.protocolVersion : undefined;
    const serverInfo = isRecord(initResult.serverInfo)
      ? {
          name: typeof initResult.serverInfo.name === 'string' ? initResult.serverInfo.name : undefined,
          version:
            typeof initResult.serverInfo.version === 'string' ? initResult.serverInfo.version : undefined,
        }
      : undefined;

    sendNotification('notifications/initialized');

    const tools: McpToolSchema[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < MAX_PAGINATION_PAGES; page++) {
      const toolsRes = await sendRequest('tools/list', cursor ? { cursor } : {});
      if (toolsRes.error) {
        if (toolsRes.error.code === -32601) break;
        throw new Error(toolsRes.error.message ?? 'tools/list failed');
      }
      const resObj = isRecord(toolsRes.result) ? toolsRes.result : {};
      tools.push(...normalizeTools(resObj.tools));
      cursor = typeof resObj.nextCursor === 'string' && resObj.nextCursor ? resObj.nextCursor : undefined;
      if (!cursor) break;
    }

    const resources: McpResourceSchema[] = [];
    const resourcesRes = await sendRequest('resources/list', {});
    if (!resourcesRes.error && isRecord(resourcesRes.result)) {
      resources.push(...normalizeResources(resourcesRes.result.resources));
    }

    const prompts: McpPromptSchema[] = [];
    const promptsRes = await sendRequest('prompts/list', {});
    if (!promptsRes.error && isRecord(promptsRes.result)) {
      prompts.push(...normalizePrompts(promptsRes.result.prompts));
    }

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
  } finally {
    try {
      child.stdin?.end();
    } catch {
      // ignore
    }
    try {
      if (!child.killed) {
        child.kill();
      }
    } catch {
      // ignore
    }
  }
}
