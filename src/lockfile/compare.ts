import { readLockfile, sha256Text } from './lockfile.js';

type ItemFields = Record<string, string>;
type ItemMap = Map<string, ItemFields>;
type ItemKind = 'server' | 'tool' | 'resource' | 'prompt';

interface SnapshotServer {
  transport: string;
  tools: ItemMap;
  resources: ItemMap;
  prompts?: ItemMap;
}

interface SnapshotChange {
  server: string;
  kind: ItemKind;
  identifier: string;
  change: 'added' | 'removed' | 'changed';
  changedFields?: string[];
}

interface SnapshotComparison {
  comparisonVersion: 1;
  changes: SnapshotChange[];
  promptCoverageUnavailable: string[];
}

const HASH = /^[0-9a-f]{64}$/i;
const TRANSPORTS = new Set(['stdio', 'http', 'sse', 'unknown']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readItemMap(value: unknown, hashes: string[], optionalFields: string[] = []): ItemMap {
  if (!isRecord(value)) throw new Error('Expected an item map');
  const items: ItemMap = new Map();
  for (const [identifier, entry] of Object.entries(value)) {
    if (!isRecord(entry)) throw new Error('Expected an item object');
    const fields: ItemFields = {};
    for (const hash of hashes) {
      const digest = entry[hash];
      if (typeof digest !== 'string' || !HASH.test(digest)) throw new Error('Invalid item hash');
      fields[hash] = digest.toLowerCase();
    }
    for (const field of optionalFields) {
      const attribute = entry[field];
      if (attribute === undefined) continue;
      if (typeof attribute !== 'string') throw new Error('Invalid item attribute');
      fields[field] = attribute;
    }
    items.set(identifier, fields);
  }
  return items;
}

function readSnapshot(filePath: string): Map<string, SnapshotServer> {
  try {
    const snapshot = readLockfile(filePath);
    if (!isRecord(snapshot.servers) ||
      typeof snapshot.generatedAt !== 'string' || typeof snapshot.toolVersion !== 'string') {
      throw new Error('Invalid snapshot metadata');
    }
    const servers = new Map<string, SnapshotServer>();
    for (const [identifier, server] of Object.entries(snapshot.servers)) {
      if (!isRecord(server) || typeof server.transport !== 'string' || !TRANSPORTS.has(server.transport)) {
        throw new Error('Invalid server entry');
      }
      servers.set(identifier, {
        transport: server.transport,
        tools: readItemMap(server.tools, ['descriptionHash', 'inputSchemaHash']),
        resources: readItemMap(server.resources, ['descriptionHash'], ['name', 'mimeType']),
        prompts: server.prompts === undefined
          ? undefined
          : readItemMap(server.prompts, ['descriptionHash', 'argumentsHash']),
      });
    }
    return servers;
  } catch {
    throw new Error(`Could not read a valid version 1 lockfile from ${JSON.stringify(filePath)}`);
  }
}

function resourceLabel(identifier: string): string {
  const fingerprint = sha256Text(identifier).slice(0, 12);
  try {
    const uri = new URL(identifier);
    if (!identifier.includes('://')) return `${uri.protocol} [${fingerprint}]`;
    uri.username = '';
    uri.password = '';
    uri.search = '';
    uri.hash = '';
    return uri.href === identifier ? uri.href : `${uri.href} [${fingerprint}]`;
  } catch {
    return `resource [${fingerprint}]`;
  }
}

function orderedKeys<T>(before?: Map<string, T>, after?: Map<string, T>): string[] {
  return [...new Set([...(before?.keys() ?? []), ...(after?.keys() ?? [])])].sort();
}

function compareItems(
  changes: SnapshotChange[],
  server: string,
  kind: ItemKind,
  before?: ItemMap,
  after?: ItemMap,
): void {
  for (const key of orderedKeys(before, after)) {
    const previous = before?.get(key);
    const current = after?.get(key);
    const identifier = kind === 'resource' ? resourceLabel(key) : key;
    if (!previous || !current) {
      changes.push({ server, kind, identifier, change: previous ? 'removed' : 'added' });
      continue;
    }
    const fields = new Set([...Object.keys(previous), ...Object.keys(current)]);
    const changedFields = [...fields].filter((field) => previous[field] !== current[field]);
    if (changedFields.length > 0) {
      changes.push({ server, kind, identifier, change: 'changed', changedFields });
    }
  }
}

export function compareSnapshots(beforePath: string, afterPath: string): SnapshotComparison {
  const before = readSnapshot(beforePath);
  const after = readSnapshot(afterPath);
  const changes: SnapshotChange[] = [];
  const promptCoverageUnavailable: string[] = [];
  for (const server of orderedKeys(before, after)) {
    const previous = before.get(server);
    const current = after.get(server);
    if (!previous || !current) {
      changes.push({ server, kind: 'server', identifier: server, change: previous ? 'removed' : 'added' });
    } else if (previous.transport !== current.transport) {
      changes.push({ server, kind: 'server', identifier: server, change: 'changed', changedFields: ['transport'] });
    }
    compareItems(changes, server, 'tool', previous?.tools, current?.tools);
    compareItems(changes, server, 'resource', previous?.resources, current?.resources);
    if (previous && current && (!previous.prompts || !current.prompts)) {
      promptCoverageUnavailable.push(server);
    } else {
      compareItems(changes, server, 'prompt', previous?.prompts, current?.prompts);
    }
  }
  return { comparisonVersion: 1, changes, promptCoverageUnavailable };
}

export function formatSnapshotComparison(report: SnapshotComparison, format: 'terminal' | 'json'): string {
  if (format === 'json') return JSON.stringify(report, null, 2);

  const lines = [report.changes.length === 0 ? 'No snapshot drift detected.' : `Snapshot changes: ${report.changes.length}`];
  for (const change of report.changes) {
    const fields = change.changedFields?.length ? ` (${change.changedFields.join(', ')})` : '';
    const server = change.kind === 'server' ? '' : ` on ${JSON.stringify(change.server)}`;
    lines.push(`- ${change.change} ${change.kind} ${JSON.stringify(change.identifier)}${server}${fields}`);
  }
  for (const server of report.promptCoverageUnavailable) {
    lines.push(`- Prompt comparison unavailable for ${JSON.stringify(server)}. At least one snapshot lacks prompt data.`);
  }
  return lines.join('\n');
}
