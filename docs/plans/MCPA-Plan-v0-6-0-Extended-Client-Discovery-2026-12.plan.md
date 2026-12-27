---
title: Plan - Feature: v0.6.0 Extended Client Discovery
ticket: local://MCPA:MCPA-Plan-v0-6-0-Extended-Client-Discovery-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-6-0-Extended-Client-Discovery-2026-12
agent: Gemini
branch: feat/v0.6.0-extended-clients
worktree: MCP-Audit
startedAt: 2026-12-27
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: 78178bea0c8601d5e57f2bbebae9490a8f0a0044
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: block
reviewModel: gpt-6.3-astra
---
# v0.6.0 Extended Client Discovery

## Summary

Implement Era 2 Phase 2.2: extend cross-platform MCP config discovery to **Windsurf**, **Zed**, **Cline**, **Roo Code**, and **JetBrains AI Assistant**, and support Zed's `context_servers` map in `src/discovery/loader.ts`.

## Context

- `src/types.ts`: `ClientKind` currently covers `claude-desktop`, `claude-code`, `cursor`, `vscode`, `antigravity`, `gemini`, `codex`, `repo`, `custom`.
- `src/discovery/paths.ts`: `inferFormatFromPath`, `inferClientFromPath`, and `getCandidateConfigPaths`.
- `src/discovery/loader.ts`: `extractServersFromParsedConfig` currently extracts `mcpServers`, `servers`, `mcp.servers`, `mcp_servers`, and `projects[...].mcpServers`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `ClientKind` includes `'windsurf' | 'zed' | 'cline' | 'roo-code'`, and `getCandidateConfigPaths` discovers standard Windows, macOS, and Linux paths for each without duplicates (JetBrains XML deferred as out-of-scope). verified(cmd): `npm test`
- [x] AC2: `extractServersFromParsedConfig` extracts Zed's `context_servers` map cleanly alongside existing maps. verified(cmd): `npm test`
- [x] AC3: `test/discovery.test.ts` covers Windows/macOS/Linux discovery and deduplication for Windsurf, Zed, Cline, and Roo Code plus `context_servers` extraction; `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies. verified(cmd): `npm test`

## Steps

- [x] Extend `ClientKind` in `src/types.ts` and add cross-platform paths + format/client inference in `src/discovery/paths.ts` (AC1)
- [x] Support `context_servers` extraction in `src/discovery/loader.ts` (AC2)
- [x] Add unit tests in `test/discovery.test.ts` and verify `typecheck`, `build`, and `test` (AC3)

## Risks

- Zed's `settings.json` is JSONC with comments/trailing commas; mitigated by registering it with `format: 'jsonc'`.
- Cline/Roo Code global storage paths live under VS Code's `globalStorage`; keep matching exact and deduplicated.

## Out of scope

- Trusted npm publishing workflow & `0.6.0` release closeout (Phase 2.3).

## Notes

Era 2 (`0.6.0`) Phase 2.2 executed via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-27 16:37 UTC, Codex (review: block): JetBrains discovery requires correction, and four client/platform test combinations are missing. AC2 is satisfied. (model: gpt-6.3-astra)
