import assert from 'node:assert/strict';
import http from 'node:http';
import { describe, it } from 'node:test';
import { inspectHttpServer } from '../src/inspect/http.js';
import type { McpServerConfig } from '../src/types.js';

type Reply = (method: string, requestCount: number) => {
  status?: number;
  contentType?: string;
  body?: string;
};

async function replay(reply: Reply) {
  let requestCount = 0;
  const server = http.createServer((req, res) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => (body += chunk));
    req.on('end', () => {
      requestCount++;
      const method = (JSON.parse(body) as { method: string }).method;
      const response = reply(method, requestCount);
      res.writeHead(response.status ?? 200, {
        'content-type': response.contentType ?? 'application/json',
      });
      res.end(response.body ?? JSON.stringify({ jsonrpc: '2.0', id: 1, result: {} }));
    });
  });
  server.listen(0, '127.0.0.1');
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const config: McpServerConfig = {
      name: 'replay',
      transport: 'http',
      args: [],
      url: `http://127.0.0.1:${address.port}`,
      env: {},
      headers: {},
      disabled: false,
      raw: {},
    };
    return await inspectHttpServer(config, '/synthetic/mcp.json', 1000);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

function rpcError(message: string): string {
  return JSON.stringify({ jsonrpc: '2.0', id: 1, error: { code: -32000, message } });
}

describe('HTTP failure replay fixtures', () => {
  it('preserves initialize JSON-RPC errors', async () => {
    const result = await replay((method) => ({
      body: method === 'initialize' ? rpcError('synthetic initialize failure') : undefined,
    }));
    assert.equal(result.status, 'error');
    assert.equal(result.error, 'synthetic initialize failure');
  });

  it('preserves tools/list JSON-RPC errors', async () => {
    const result = await replay((method) => ({
      body: method === 'tools/list' ? rpcError('synthetic tools failure') : undefined,
    }));
    assert.equal(result.status, 'error');
    assert.equal(result.error, 'synthetic tools failure');
  });

  it('returns ok when tools/list result carries isError content', async () => {
    const result = await replay((method) => ({
      body:
        method === 'tools/list'
          ? JSON.stringify({
              jsonrpc: '2.0',
              id: 1,
              result: { isError: true, content: [{ type: 'text', text: 'synthetic failure' }] },
            })
          : undefined,
    }));
    assert.equal(result.status, 'ok');
    assert.deepEqual(result.tools, []);
  });

  it('returns an error for malformed JSON', async () => {
    const result = await replay((method) => ({ body: method === 'initialize' ? '{bad json' : undefined }));
    assert.equal(result.status, 'error');
    assert.match(result.error ?? '', /JSON|position|property/i);
  });

  it('ignores non-JSON SSE data and returns a deterministic empty inspection', async () => {
    const result = await replay((method) => ({
      contentType: 'text/event-stream',
      body:
        method === 'initialize'
          ? 'data: this is not JSON\n\ndata: still not JSON\n'
          : 'data: not JSON\n',
    }));
    assert.equal(result.status, 'ok');
    assert.deepEqual(result.tools, []);
    assert.deepEqual(result.resources, []);
    assert.deepEqual(result.prompts, []);
  });

  it('normalizes malformed tool entries safely', async () => {
    const result = await replay((method) => ({
      body:
        method === 'tools/list'
          ? JSON.stringify({
              jsonrpc: '2.0',
              id: 1,
              result: {
                tools: [null, 7, {}, { name: 3 }, { name: 'valid', description: 42 }],
              },
            })
          : undefined,
    }));
    assert.equal(result.status, 'ok');
    assert.deepEqual(result.tools, [{ name: 'valid', description: undefined, inputSchema: undefined }]);
  });

  it('stops repeated-cursor pagination and marks tools truncated', async () => {
    let toolsListCalls = 0;
    const result = await replay((method) => {
      if (method === 'tools/list') toolsListCalls += 1;
      return {
        body:
          method === 'tools/list'
            ? JSON.stringify({ jsonrpc: '2.0', id: 1, result: { tools: [], nextCursor: 'loop' } })
            : undefined,
      };
    });
    assert.equal(result.status, 'ok');
    assert.deepEqual(result.truncatedLists, ['tools']);
    assert.equal(toolsListCalls, 2);
  });
});
