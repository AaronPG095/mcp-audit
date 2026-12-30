import type {
  McpPromptArgumentSchema,
  McpPromptSchema,
  McpResourceSchema,
  McpToolSchema,
} from '../types.js';

export const DEFAULT_INSPECT_TIMEOUT_MS = 5000;
export const MAX_PAGINATION_PAGES = 10;

export async function paginateList<T>(
  method: 'tools/list' | 'resources/list' | 'prompts/list',
  resultKey: 'tools' | 'resources' | 'prompts',
  sendPage: (cursor: string | undefined) => Promise<JsonRpcResponse | null>,
  normalize: (raw: unknown) => T[],
  options: { required: boolean; maxPages?: number },
): Promise<{ items: T[]; truncated: boolean }> {
  const maxPages = options.maxPages ?? MAX_PAGINATION_PAGES;
  const items: T[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;
  let truncated = false;

  for (let page = 0; page < maxPages; page++) {
    const res = await sendPage(cursor);
    if (res?.error) {
      if (res.error.code === -32601 || !options.required) break;
      throw new Error(res.error.message ?? `${method} failed`);
    }
    if (!res || !isRecord(res.result)) break;
    items.push(...normalize(res.result[resultKey]));
    const nextCursor =
      typeof res.result.nextCursor === 'string' && res.result.nextCursor
        ? res.result.nextCursor
        : undefined;
    if (!nextCursor) {
      cursor = undefined;
      break;
    }
    if (seenCursors.has(nextCursor)) {
      truncated = true;
      break;
    }
    seenCursors.add(nextCursor);
    cursor = nextCursor;
    if (page === maxPages - 1) {
      truncated = true;
    }
  }

  return { items, truncated };
}

export const ALLOWED_READ_ONLY_METHODS = new Set([
  'initialize',
  'notifications/initialized',
  'tools/list',
  'resources/list',
  'prompts/list',
]);

/**
 * Structural guard ensuring mcp-audit can never send tools/call or any mutating RPC method.
 */
export function assertReadOnlyMethod(method: string): void {
  if (!ALLOWED_READ_ONLY_METHODS.has(method)) {
    throw new Error(
      `Refusing non-read-only MCP method "${method}". Only ${Array.from(ALLOWED_READ_ONLY_METHODS).join(', ')} are permitted.`,
    );
  }
}

export interface JsonRpcResponse {
  jsonrpc?: string;
  id?: number | string | null;
  result?: unknown;
  error?: { code?: number; message?: string; data?: unknown };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function resolveEnvPlaceholders(value: string, hostEnv: NodeJS.ProcessEnv): string {
  const trimmed = value.trim();
  const braceMatch = trimmed.match(/^\$\{([A-Za-z_][A-Za-z0-9_]*)\}$/);
  if (braceMatch && braceMatch[1]) {
    return hostEnv[braceMatch[1]] ?? value;
  }
  const dollarMatch = trimmed.match(/^\$([A-Za-z_][A-Za-z0-9_]*)$/);
  if (dollarMatch && dollarMatch[1]) {
    return hostEnv[dollarMatch[1]] ?? value;
  }
  const winMatch = trimmed.match(/^%([A-Za-z_][A-Za-z0-9_]*)%$/);
  if (winMatch && winMatch[1]) {
    return hostEnv[winMatch[1]] ?? value;
  }
  return value;
}

export function buildMinimalChildEnv(serverEnv: Record<string, string>): Record<string, string> {
  const safeKeys = [
    'PATH',
    'PATHEXT',
    'SYSTEMROOT',
    'COMSPEC',
    'WINDIR',
    'HOME',
    'USERPROFILE',
    'TEMP',
    'TMP',
    'TMPDIR',
    'LANG',
    'LC_ALL',
    'NODE_ENV',
  ];

  const childEnv: Record<string, string> = {};
  for (const key of safeKeys) {
    const val = process.env[key];
    if (val !== undefined) {
      childEnv[key] = val;
    }
  }

  for (const [k, v] of Object.entries(serverEnv)) {
    childEnv[k] = resolveEnvPlaceholders(v, process.env);
  }

  return childEnv;
}

export function normalizeTools(rawTools: unknown): McpToolSchema[] {
  if (!Array.isArray(rawTools)) return [];
  const tools: McpToolSchema[] = [];
  for (const item of rawTools) {
    if (!isRecord(item) || typeof item.name !== 'string') continue;
    tools.push({
      name: item.name,
      description: typeof item.description === 'string' ? item.description : undefined,
      inputSchema: isRecord(item.inputSchema) ? item.inputSchema : undefined,
    });
  }
  return tools;
}

export function normalizeResources(rawResources: unknown): McpResourceSchema[] {
  if (!Array.isArray(rawResources)) return [];
  const resources: McpResourceSchema[] = [];
  for (const item of rawResources) {
    if (!isRecord(item) || typeof item.uri !== 'string') continue;
    resources.push({
      uri: item.uri,
      name: typeof item.name === 'string' ? item.name : undefined,
      description: typeof item.description === 'string' ? item.description : undefined,
      mimeType: typeof item.mimeType === 'string' ? item.mimeType : undefined,
    });
  }
  return resources;
}

export function normalizePrompts(rawPrompts: unknown): McpPromptSchema[] {
  if (!Array.isArray(rawPrompts)) return [];
  const prompts: McpPromptSchema[] = [];
  for (const item of rawPrompts) {
    if (!isRecord(item) || typeof item.name !== 'string') continue;
    let args: McpPromptArgumentSchema[] | undefined;
    if (Array.isArray(item.arguments)) {
      args = [];
      for (const argItem of item.arguments) {
        if (!isRecord(argItem) || typeof argItem.name !== 'string') continue;
        args.push({
          name: argItem.name,
          description: typeof argItem.description === 'string' ? argItem.description : undefined,
          required: typeof argItem.required === 'boolean' ? argItem.required : undefined,
        });
      }
    }
    prompts.push({
      name: item.name,
      description: typeof item.description === 'string' ? item.description : undefined,
      arguments: args,
    });
  }
  return prompts;
}
