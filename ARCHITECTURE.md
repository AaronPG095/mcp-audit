# Architecture (`mcp-audit`)

`mcp-audit` is a zero-dependency, read-only TypeScript/Node.js CLI that audits local and repository MCP configurations for security, supply-chain, and privilege risks.

## Milestone 1 Pipeline (Static Audit)

```
CLI (src/cli.ts)
  └─> Engine (src/engine.ts)
        ├─> Discovery (src/discovery/paths.ts)
        │     Resolves repo-local & OS-specific global client paths (Windows/macOS/Linux, incl. Windsurf, Zed, Cline, Roo Code, JetBrains AI XML)
        ├─> Loader & Parsers (src/discovery/loader.ts, src/parsers/jsonc.ts, src/parsers/toml.ts, src/parsers/xml.ts)
        │     Reads JSON, JSONC, TOML, and JetBrains XML read-only (incl. Zed context_servers) and normalizes into McpServerConfig[]
        ├─> Static Rule Engine (src/rules/staticRules.ts -> src/rules/static/*, src/rules/redact.ts)
        │     Domain-split helpers, secrets, supplyChain, network, privilege rules with mandatory secret redaction
        └─> Reporters (src/reporters/terminal.ts, src/reporters/json.ts)
              Formats deterministic terminal or JSON output and computes CI exit code
```

## Milestone 2 Pipeline (Dynamic Read-Only Inspection & Schema Drift)

```
CLI (scan --inspect | lock | diff)
  └─> Engine (src/engine.ts: runAudit)
        ├─> Static Pipeline (same as Milestone 1)
        ├─> Read-Only Inspector (src/inspect/client.ts -> src/inspect/{shared,stdio,http}.ts)
        │     Stdio (child_process) & Streamable HTTP/SSE (fetch)
        │     Structurally restricted to: initialize, notifications/initialized, tools/list, resources/list, prompts/list
        ├─> Dynamic Rule Engine (src/rules/dynamicRules.ts -> src/rules/dynamic/*)
        │     MCP-INJ-001..004 (prompt injection, exfiltration, shadowing, hidden Unicode across tools/resources/prompts)
        │     MCP-PERF-001 (schema token bloat & footprint estimation)
        │     Dynamic upgrade of MCP-PRIV-004 when live schemas confirm read + outbound/exec
        ├─> Baseline Suppressions (src/ignore/ignore.ts)
        │     Scoped, justified, optionally expiring waivers via .mcp-audit-ignore.json
        ├─> Policy Presets (src/policy/policy.ts)
        │     Built-in strict-ci / local-dev / zero-trust / readonly-audit presets or custom policy JSON (--policy)
        ├─> Capability Graph (src/graph/capabilityGraph.ts)
        │     Deterministic cross-server read -> transform -> exfil/exec chains & Mermaid export (mcp-audit graph)
        └─> Schema Lockfile, Drift & Offline Comparison (src/lockfile/lockfile.ts, src/lockfile/compare.ts)
              Canonical SHA-256 hashes in mcp-audit.lock.json; MCP-DRIFT-001 on rug-pull/schema drift; offline snapshot compare
```

## Milestone 3+ Reporters, CI & Threat Model

```
AuditResult
  ├─> src/reporters/terminal.ts     Human-readable ANSI/plain report
  ├─> src/reporters/json.ts         Deterministic JSON report
  ├─> src/reporters/sarif.ts        SARIF v2.1.0 (GitHub Code Scanning, partialFingerprints, relative URIs)
  ├─> src/reporters/markdown.ts     GitHub-flavored Markdown report for PR comments
  └─> src/reporters/remediation.ts  Findings-only remediation report (Markdown or JSON via --remediation)

CI & Packaging (v0.10.0)
  ├─> action.yml                  Composite GitHub Action with optional upload-sarif & policy
  ├─> .github/workflows/ci.yml    Cross-OS (ubuntu-latest, windows-latest) typecheck, build, test
  ├─> .github/workflows/release.yml OIDC trusted npm publishing on v* tags (npm >= 11.5.1, --provenance)
  └─> THREAT_MODEL.md             Trust boundaries, 15-rule coverage, and explicit non-goals
```
