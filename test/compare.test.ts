import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { it } from 'node:test';
import { runCli } from '../src/cli.js';
import { sha256Text, writeLockfile } from '../src/lockfile/lockfile.js';
import type { AuditLockfile, LockfileServerEntry } from '../src/types.js';

const SERVER = '.mcp.json::example';
const HASH_A = sha256Text('before');
const HASH_B = sha256Text('after');

function snapshot(servers: AuditLockfile['servers']): AuditLockfile {
  return { lockfileVersion: 1, toolVersion: '0.3.0', generatedAt: '2026-11-29T12:00:00Z', servers };
}

it('compares existing snapshots locally and lists changes by metadata kind', async (context) => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'mcp-audit-compare-'));
  context.after(() => rmSync(cwd, { recursive: true, force: true }));
  const resource = 'https://example.invalid/data?reference=private-marker#private-fragment';
  const previous: LockfileServerEntry = {
    transport: 'stdio',
    tools: {
      removed: { descriptionHash: HASH_A, inputSchemaHash: HASH_A },
      changed: { descriptionHash: HASH_A, inputSchemaHash: HASH_A },
    },
    resources: { [resource]: { descriptionHash: HASH_A } },
    prompts: { render: { descriptionHash: HASH_A, argumentsHash: HASH_A } },
  };
  const current: LockfileServerEntry = {
    transport: 'http',
    tools: {
      added: { descriptionHash: HASH_A, inputSchemaHash: HASH_A },
      changed: { descriptionHash: HASH_A, inputSchemaHash: HASH_B },
    },
    resources: {
      [resource]: { descriptionHash: HASH_B },
      'https://example.invalid/added': { descriptionHash: HASH_A },
    },
    prompts: { summarize: { descriptionHash: HASH_A, argumentsHash: HASH_A } },
  };
  writeFileSync(path.join(cwd, '.mcp.json'), 'invalid-config-that-compare-does-not-load');
  writeLockfile(path.join(cwd, 'before.json'), snapshot({ [SERVER]: previous }));
  writeLockfile(path.join(cwd, 'after.json'), snapshot({ [SERVER]: current }));
  const args = ['compare', 'before.json', 'after.json', '--cwd', cwd];

  const terminal = await runCli(args);
  assert.equal(terminal.exitCode, 1);
  assert.match(terminal.stdout, /changed tool "changed".*inputSchemaHash/);
  assert.match(terminal.stdout, /removed prompt "render"/);

  const json = await runCli([...args, '--format', 'json']);
  assert.equal(json.exitCode, 1);
  assert.equal(json.stderr, '');
  const { comparisonVersion, changes, promptCoverageUnavailable } = JSON.parse(json.stdout);
  assert.equal(comparisonVersion, 1);
  assert.deepEqual(promptCoverageUnavailable, []);
  assert.deepEqual(changes.map(({ kind, change }: { kind: string; change: string }) => [kind, change]), [
    ['server', 'changed'],
    ['tool', 'added'],
    ['tool', 'changed'],
    ['tool', 'removed'],
    ['resource', 'added'],
    ['resource', 'changed'],
    ['prompt', 'removed'],
    ['prompt', 'added'],
  ]);
  assert.match(json.stdout, /https:\/\/example\.invalid\/data \[[a-f0-9]{12}\]/);
  assert.doesNotMatch(json.stdout, /private-marker|private-fragment|invalid-config/);
});

it('ignores order and timestamp, reports missing legacy prompt data, and rejects invalid input', async (context) => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'mcp-audit-compare-legacy-'));
  context.after(() => rmSync(cwd, { recursive: true, force: true }));
  const legacy: LockfileServerEntry = { transport: 'stdio', tools: {}, resources: {} };
  const current = {
    ...legacy,
    prompts: { render: { descriptionHash: HASH_A, argumentsHash: HASH_B } },
  };
  const before = snapshot({ [SERVER]: legacy, 'other::server': current });
  const after = {
    ...snapshot({ 'other::server': current, [SERVER]: current }),
    generatedAt: '2026-11-30T10:00:00Z',
    toolVersion: '0.4.0',
  };
  writeLockfile(path.join(cwd, 'before.json'), before);
  writeLockfile(path.join(cwd, 'after.json'), after);
  const args = ['compare', 'before.json', 'after.json', '--cwd', cwd, '--format', 'json'];
  const unchanged = await runCli(args);
  assert.equal(unchanged.exitCode, 0);
  assert.deepEqual(JSON.parse(unchanged.stdout), {
    comparisonVersion: 1,
    changes: [],
    promptCoverageUnavailable: [SERVER],
  });
  assert.equal((await runCli([...args, '--inspect'])).exitCode, 2);
  writeFileSync(path.join(cwd, 'after.json'), JSON.stringify({ ...after, servers: [] }));
  assert.equal((await runCli(args)).exitCode, 2);
  writeFileSync(path.join(cwd, 'after.json'), 'private-snapshot-text');
  const invalid = await runCli(args);
  assert.equal(invalid.exitCode, 2);
  assert.match(invalid.stderr, /valid version 1 lockfile.*after\.json/);
  assert.doesNotMatch(invalid.stderr, /private-snapshot-text/);
});
