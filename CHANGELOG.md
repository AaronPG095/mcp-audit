# Changelog

All notable changes to `mcp-audit` are documented in this file.

## [Unreleased]

## [1.0.0] — 2026-12-30

### Added
- GA public contract test suite in `test/contract.test.ts` locking down `--version`, CLI commands/flags, exit codes (`0`/`1`/`2`), `AuditResult` JSON keys, SARIF v2.1.0 shape, and `lockfileVersion: 1`.

### Changed
- Promoted `mcp-audit` to `1.0.0` GA with zero runtime dependencies and synced all documentation.

## [0.11.0] — 2026-12-30

### Added
- Canonical OWASP MCP Top 10 mapping for the 13 applicable rules (`MCP01`–`MCP06`) in `src/rules/owasp.ts` (`MCP-NET-001` and `MCP-PERF-001` intentionally unmapped to avoid misclassification), enriched centrally in `src/engine.ts` and emitted in JSON, SARIF (`properties.owaspMcp` + `owasp-mcp:*` tags), and Markdown outputs.
- Golden precision/recall eval suite in `test/eval.test.ts` verifying 100% recall on line-jumping/exfil/shadowing/hidden Unicode payloads and 0 false positives on clean enterprise tools.

## [0.10.0] — 2026-12-30

### Changed
- Parameterized OS config roots in `src/discovery/paths.ts` (removing triplicated `win32`/`darwin`/`linux` candidate lists) and split `src/rules/dynamicRules.ts` into `src/rules/dynamic/{helpers,injection,toxic,performance}.ts` behind a thin barrel (PR #30).
- Upgraded `paginateList()` cursor-cycle detection to a `seenCursors` `Set` and added integration coverage for `TOOL_VERSION` in `initialize` and `truncatedLists` (PR #29).
- Set `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: 'true'` in `.github/workflows/release.yml` and documented the `mcp-audit@0.0.1` npm collision / first-time publish prerequisite in `README.md`.

## [0.9.1] — 2026-12-29

### Security & Fixed
- Centralized report-wide secret redaction across `command`, `url`, `args`, `env`, `headers`, `message`, `remediation`, and `evidence` (including full PEM blocks, `PRIVATE` keys, header-style auth, and shared `isSecretValueFlag()` helper) (PR #27).
- Guarded `lock --lockfile` against overwriting discovered/configured MCP configs (canonical `realpathSync` + hard-link `dev`/`ino` check + atomic temp-file rename) and made `lock`/`diff` fail closed (exit `2`) on inspection errors without clobbering baselines (PR #27).
- Paginated `tools/list`, `resources/list`, and `prompts/list` consistently on both stdio and HTTP transports via shared `paginateList()` with `truncatedLists` reporting.
- Replaced hardcoded `clientInfo.version: '0.2.0'` with shared `TOOL_VERSION` (`0.9.1`) in `initialize` handshakes and required explicit `--inspect` for `scan --lockfile`.

### Changed
- Synced `THREAT_MODEL.md` with extended clients, XML parser, Markdown/remediation reporters, and best-effort CLI-arg redaction boundary; archived merged `v0.5.1`–`v0.9.0` plans.

## [0.9.0] — 2026-12-28

### Fixed
- Hardened JetBrains XML attribute parsing in `src/parsers/xml.ts` to reject unescaped `<` and duplicate attributes with regression tests in `test/xml.test.ts` (PR #25).
- Added end-to-end `INFO`-only CLI threshold coverage for `zero-trust` and `HIGH` finding coverage for `readonly-audit` in `test/policy.test.ts`, and updated preset help text in `src/cli.ts` and `action.yml` (PR #25).

### Changed
- Documented exact npmjs.com Trusted Publisher configuration fields for `.github/workflows/release.yml`, updated stale version snippets in `README.md` to `v0.9.0`, and closed out the stale worktree / PR #7 backlog item.

## [0.8.0] — 2026-12-28

### Added
- Zero-dependency JetBrains AI Assistant XML config parser (`src/parsers/xml.ts`) and cross-platform discovery for `options/llm.mcpServers.xml` with strict entity/DOCTYPE validation (PR #23).
- Built-in `zero-trust` and `readonly-audit` policy presets (`--policy zero-trust | readonly-audit`) in `src/policy/policy.ts`.

## [0.7.0] — 2026-12-28

### Added
- Cross-server capability graph (`src/graph/capabilityGraph.ts`) detecting `read` → `transform` → `exfil`/`exec` chains with `mcp-audit graph [--format mermaid|json]`.

### Changed
- Modularized `src/rules/staticRules.ts` into `src/rules/static/{helpers,secrets,supplyChain,network,privilege}.ts` and `src/inspect/client.ts` into `src/inspect/{shared,stdio,http}.ts` (PR #21).

## [0.6.0] — 2026-12-27

### Added
- Policy presets (`--policy strict-ci | local-dev | <file>`) supporting `failOn` defaults, rule severity overrides/disables, and configurable `MCP-PERF-001` schema-bloat thresholds across CLI, engine, and `action.yml` (PR #18).
- Extended cross-platform client discovery for Windsurf, Zed (`context_servers`), Cline, and Roo Code (PR #19).
- OIDC trusted npm publishing workflow (`.github/workflows/release.yml`, triggered on `v*` tags).

## [0.5.1] — 2026-12-27

### Fixed
- Restored canonical `docs/ROADMAP.md` heading order (`adw roadmap lint --strict` exit `0`) and wired `require-config`, `remediation`, `ignore-file`, and `no-ignore` safely via `env:` in `action.yml` (PR #16).
- Synced `THREAT_MODEL.md` and `ARCHITECTURE.md` with v0.5.0 capabilities and archived 9 merged plans (PR #17).

## [0.5.0] — 2026-12-27

### Added
- Schema token bloat rule (`MCP-PERF-001`) and inspection footprint reporting (PR #13).
- Canonical ADW documentation: `docs/ROADMAP.md`, `docs/lessons.md`, `docs/decisions/README.md`, and `CHANGELOG.md` (PR #14).

### Changed
- Synchronized universal `AI-Dev-Workflow` setup and removed legacy vendored `dev-workflow` skill directories (PR #14).

## [0.4.0] — 2026-11-29

### Added
- Expanded local scan coverage across client configurations (PR #8).
- Local remediation reports (PR #9).
- Offline snapshot comparison (PR #10).

## [0.3.0] — 2026-11-27

### Added
- Baseline & suppression file (`.mcp-audit-ignore.json`, `--ignore-file`, `--no-ignore`) with mandatory `reason`, scoping (`serverName` or `filePath`), and `expiresAt` expiry warnings (PR #4).
- Read-only `prompts/list` inspection and prompt metadata drift detection (`MCP-DRIFT-001`) while keeping `prompts/get` and `tools/call` blocked (PR #5).
- GitHub-flavored Markdown reporter (`--format markdown`) and `markdown-file` output in `action.yml` (PR #6).

## [0.2.0] — 2026-11-26

### Added
- Read-only stdio and Streamable HTTP/SSE dynamic inspector (`--inspect`, `lock`, `diff`).
- Prompt-injection & capability rules (`MCP-INJ-001..004`) and dynamic `MCP-PRIV-004` upgrade (PR #2).
- SARIF v2.1.0 reporter (`--format sarif`), composite GitHub Action (`action.yml`), cross-OS CI, `THREAT_MODEL.md`, `README.md`, and MIT `LICENSE` (PR #3).

## [0.1.0] — 2026-11-24

### Added
- Zero-dependency static MCP security auditor with JSONC/TOML parsers, cross-platform discovery, 9 static rules (`MCP-SEC-001`, `MCP-SC-001..003`, `MCP-NET-001`, `MCP-PRIV-001..004`), terminal/JSON reporters, and red-team fixture suite (PR #1).
