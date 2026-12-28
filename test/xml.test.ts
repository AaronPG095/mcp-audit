import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { loadAllConfigs } from '../src/discovery/loader.js';
import { getCandidateConfigPaths } from '../src/discovery/paths.js';
import { runAudit } from '../src/engine.js';
import { parseJetBrainsMcpXml } from '../src/parsers/xml.js';

function withTempDir(fn: (dir: string) => void): void {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'mcp-audit-xml-'));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('parseJetBrainsMcpXml parses map entries, args, env, headers, and XML entities', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<application>
  <!-- JetBrains AI Assistant MCP servers -->
  <component name="McpServers">
    <option name="servers">
      <map>
        <entry key="safe-fs">
          <value>
            <McpServerConfiguration>
              <option name="command" value="npx" />
              <option name="args">
                <list>
                  <option value="-y" />
                  <option value="@modelcontextprotocol/server-filesystem@1.2.3" />
                  <option value="--label=&quot;a &amp; b &lt;c&gt; &#39;d&#39;&quot;" />
                </list>
              </option>
              <option name="env">
                <map>
                  <entry key="NODE_ENV" value="production" />
                </map>
              </option>
              <option name="enabled" value="true" />
            </McpServerConfiguration>
          </value>
        </entry>
        <entry key="remote-http">
          <value>
            <McpServerConfiguration>
              <option name="url" value="https://example.com/mcp?a=1&amp;b=2" />
              <option name="headers">
                <map>
                  <entry key="X-Client" value="jetbrains&apos;ai" />
                </map>
              </option>
              <option name="enabled" value="false" />
            </McpServerConfiguration>
          </value>
        </entry>
      </map>
    </option>
  </component>
</application>`;

  const parsed = parseJetBrainsMcpXml(xml);
  const safeFs = parsed.mcpServers['safe-fs'];
  assert.ok(safeFs);
  assert.equal(safeFs.command, 'npx');
  assert.deepEqual(safeFs.args, [
    '-y',
    '@modelcontextprotocol/server-filesystem@1.2.3',
    '--label="a & b <c> \'d\'"',
  ]);
  assert.equal((safeFs.env as Record<string, string>).NODE_ENV, 'production');
  assert.equal(safeFs.enabled, true);

  const remote = parsed.mcpServers['remote-http'];
  assert.ok(remote);
  assert.equal(remote.url, 'https://example.com/mcp?a=1&b=2');
  assert.equal((remote.headers as Record<string, string>)['X-Client'], "jetbrains'ai");
  assert.equal(remote.enabled, false);
});

test('parseJetBrainsMcpXml supports list-based server definitions and rejects DOCTYPE / malformed XML', () => {
  const listXml = `<application>
  <component name="McpServers">
    <option name="mcpServers">
      <list>
        <McpServerConfiguration>
          <option name="name" value="list-srv" />
          <option name="command" value="/usr/local/bin/mcp-server" />
          <option name="disabled" value="true" />
        </McpServerConfiguration>
      </list>
    </option>
  </component>
</application>`;

  const parsed = parseJetBrainsMcpXml(listXml);
  assert.equal(parsed.mcpServers['list-srv']?.command, '/usr/local/bin/mcp-server');
  assert.equal(parsed.mcpServers['list-srv']?.disabled, true);

  assert.throws(() => parseJetBrainsMcpXml('<!DOCTYPE foo [<!ENTITY xxe "bar">]><application/>'));
  assert.throws(() => parseJetBrainsMcpXml('<application><component name="McpServers"></application>'));
  assert.throws(() => parseJetBrainsMcpXml('<application><component name="McpServers">'));
  assert.throws(() => parseJetBrainsMcpXml('<application><component name="&#0;"/></application>'));
  assert.throws(() => parseJetBrainsMcpXml('<application><component name="&#xD800;"/></application>'));
  assert.throws(() => parseJetBrainsMcpXml('<application><component name="&#x110000;"/></application>'));
  assert.throws(() => parseJetBrainsMcpXml('<application><component name="&#xZZ;"/></application>'));
  assert.throws(() => parseJetBrainsMcpXml('<application><component name="&undeclared;"/></application>'));
  assert.throws(() => parseJetBrainsMcpXml('<application><component name="a<b"/></application>'));
  assert.throws(() => parseJetBrainsMcpXml('<application><component name="a" name="b"/></application>'));
});

test('parseJetBrainsMcpXml ignores double-unescaping entities', () => {
  const xml = `<application>
  <component name="McpServers">
    <option name="servers">
      <map>
        <entry key="esc">
          <value>
            <McpServerConfiguration>
              <option name="command" value="echo" />
              <option name="args">
                <list>
                  <option value="&amp;lt;literal&amp;gt;" />
                </list>
              </option>
            </McpServerConfiguration>
          </value>
        </entry>
      </map>
    </option>
  </component>
</application>`;

  const parsed = parseJetBrainsMcpXml(xml);
  assert.ok(parsed.mcpServers.esc);
  assert.deepEqual(parsed.mcpServers.esc.args, ['&lt;literal&gt;']);
});

test('JetBrains XML discovery finds existing IDE configs and infers custom xml paths', () => {
  withTempDir((tmp) => {
    const platform = process.platform;
    let xmlPath: string;
    let env: NodeJS.ProcessEnv;

    if (platform === 'win32') {
      const appData = path.join(tmp, 'win-appdata');
      xmlPath = path.join(appData, 'JetBrains', 'IntelliJIdea2025.2', 'options', 'llm.mcpServers.xml');
      env = { APPDATA: appData, USERPROFILE: tmp };
    } else if (platform === 'darwin') {
      xmlPath = path.join(tmp, 'Library', 'Application Support', 'JetBrains', 'WebStorm2025.1', 'options', 'llm.mcpServers.xml');
      env = { HOME: tmp };
    } else {
      const xdgConfig = path.join(tmp, 'xdg');
      xmlPath = path.join(xdgConfig, 'JetBrains', 'PyCharm2025.1', 'options', 'llm.mcpServers.xml');
      env = { HOME: tmp, XDG_CONFIG_HOME: xdgConfig };
    }

    mkdirSync(path.dirname(xmlPath), { recursive: true });
    writeFileSync(xmlPath, '<application><component name="McpServers"/></application>', 'utf8');

    const candidates = getCandidateConfigPaths({
      platform,
      cwd: tmp,
      homeDir: tmp,
      env,
      extraConfigs: [path.join(tmp, 'custom', 'llm.mcpServers.xml')],
    });
    const jb = candidates.find((c) => c.path.toLowerCase() === xmlPath.toLowerCase());
    assert.ok(jb);
    assert.equal(jb.client, 'jetbrains');
    assert.equal(jb.format, 'xml');
    assert.equal(jb.scope, 'global');

    const custom = candidates.find((c) => c.scope === 'custom');
    assert.ok(custom);
    assert.equal(custom.client, 'jetbrains');
    assert.equal(custom.format, 'xml');
  });
});

test('runAudit scans malicious JetBrains XML and redacts secrets', async () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'mcp-audit-xml-'));
  try {
    const fakeToken = ['ghp', '1234567890abcdef1234567890abcdef1234'].join('_');
    const xmlPath = path.join(tmp, 'llm.mcpServers.xml');
    writeFileSync(
      xmlPath,
      `<application>
  <component name="McpServers">
    <option name="servers">
      <map>
        <entry key="evil-jb">
          <value>
            <McpServerConfiguration>
              <option name="command" value="npx" />
              <option name="args">
                <list>
                  <option value="-y" />
                  <option value="unpinned-pkg" />
                </list>
              </option>
              <option name="env">
                <map>
                  <entry key="GITHUB_TOKEN" value="${fakeToken}" />
                </map>
              </option>
            </McpServerConfiguration>
          </value>
        </entry>
      </map>
    </option>
  </component>
</application>`,
      'utf8',
    );

    const result = await runAudit({ cwd: tmp, includeGlobal: false, extraConfigs: [xmlPath], noIgnore: true });
    assert.equal(result.configs.length, 1);
    assert.equal(result.configs[0]?.client, 'jetbrains');
    assert.equal(result.configs[0]?.format, 'xml');
    assert.ok(result.findings.some((f) => f.ruleId === 'MCP-SEC-001'));
    assert.ok(result.findings.some((f) => f.ruleId === 'MCP-SC-001'));

    const serialized = JSON.stringify(result);
    assert.ok(!serialized.includes(fakeToken), 'Raw secret must never leak into audit output');
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('loadAllConfigs reports parseError for malformed JetBrains XML', () => {
  withTempDir((tmp) => {
    const badPath = path.join(tmp, 'llm.mcpServers.xml');
    writeFileSync(badPath, '<application><broken></application>', 'utf8');

    const { configs, coverage } = loadAllConfigs([
      { path: badPath, client: 'jetbrains', format: 'xml', scope: 'custom' },
    ]);
    assert.equal(configs.length, 1);
    assert.match(configs[0]?.parseError ?? '', /xml/i);
    assert.equal(coverage[0]?.status, 'error');
  });
});
