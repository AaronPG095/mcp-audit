---
title: Plan - Feature: v0.6.0 Extended Client Discovery
ticket: local://MCPA:MCPA-Plan-v0-6-0-Extended-Client-Discovery-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-6-0-Extended-Client-Discovery-2026-12
agent: Gemini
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

- [ ] AC1: `ClientKind` includes `'windsurf' | 'zed' | 'cline' | 'roo-code' | 'jetbrains'`, and `getCandidateConfigPaths` discovers standard Windows, macOS, and Linux paths for each without duplicates.
- [ ] AC2: `extractServersFromParsedConfig` extracts Zed's `context_servers` map cleanly alongside existing maps.
- [ ] AC3: `test/discovery.test.ts` covers Windows/macOS/Linux discovery for Windsurf, Zed, Cline, Roo Code, and JetBrains AI plus `context_servers` extraction; `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies.

## Steps

- [ ] Extend `ClientKind` in `src/types.ts` and add cross-platform paths + format/client inference in `src/discovery/paths.ts` (AC1)
- [ ] Support `context_servers` extraction in `src/discovery/loader.ts` (AC2)
- [ ] Add unit tests in `test/discovery.test.ts` and verify `typecheck`, `build`, and `test` (AC3)

## Risks

- Zed's `settings.json` is JSONC with comments/trailing commas; mitigated by registering it with `format: 'jsonc'`.
- Cline/Roo Code global storage paths live under VS Code's `globalStorage`; keep matching exact and deduplicated.

## Out of scope

- Trusted npm publishing workflow & `0.6.0` release closeout (Phase 2.3).

## Notes

Era 2 (`0.6.0`) Phase 2.2 executed via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
