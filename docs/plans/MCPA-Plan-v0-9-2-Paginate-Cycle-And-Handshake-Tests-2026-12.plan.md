---
title: Plan - Feature: v0.9.2 Paginate Cycle And Handshake Tests
ticket: local://MCPA:MCPA-Plan-v0-9-2-Paginate-Cycle-And-Handshake-Tests-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-9-2-Paginate-Cycle-And-Handshake-Tests-2026-12
agent: Gemini
branch: fix/v0.9.2-paginate-cycle-and-handshake-tests
worktree: MCP-Audit
startedAt: 2026-12-30
---
# v0.9.2 Paginate Cycle And Handshake Tests

## Summary

Complete the two non-blocking follow-ups from the `v0.9.1-B` review: upgrade `paginateList()` cursor-cycle detection in `src/inspect/shared.ts` to track a `seenCursors = new Set<string>()` (stopping multi-step cycles on first repeat), and add integration tests in `test/hardening.test.ts` verifying `initialize` sends `clientInfo.version === TOOL_VERSION` and multi-step cycle truncation across `paginateList()`.

## Context

- `src/inspect/shared.ts:39`: currently checks `if (nextCursor === cursor)`, which stops immediate self-loops but waits until `maxPages` for multi-step cycles (`A -> B -> A`).
- `test/hardening.test.ts`: lacks a direct assertion that `inspectStdioServer` sends `clientInfo.version === TOOL_VERSION` (`'0.9.1'`) in `initialize` and that `truncatedLists` surfaces through `inspectStdioServer`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `paginateList()` in `src/inspect/shared.ts` tracks `seenCursors = new Set<string>()` so multi-step cursor cycles (`A -> B -> A`) stop on the first repeated cursor and return `truncated: true`. verified: verified(cmd): npm run typecheck && npm run build && npm test (65/65 pass) @600891b
- [x] AC2: `test/hardening.test.ts` adds integration tests covering multi-step cursor cycle detection, `clientInfo.version === TOOL_VERSION` in `initialize` via `inspectStdioServer`, and `truncatedLists` surfaced by `inspectStdioServer`. verified: verified(cmd): npm run typecheck && npm run build && npm test (65/65 pass) @600891b
- [x] AC3: `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies. verified: verified(cmd): npm run typecheck && npm run build && npm test (65/65 pass) @600891b

## Steps

- [x] Upgrade `paginateList()` cycle detection to `seenCursors` `Set` in `src/inspect/shared.ts` (AC1)
- [x] Add multi-step cycle, `clientInfo.version`, and `truncatedLists` tests in `test/hardening.test.ts` (AC2) verified: verified(cmd): npm run typecheck && npm run build && npm test (65/65 pass) @600891b
- [x] Verify `npm run typecheck`, `npm run build`, and `npm test` (AC3)

## Risks

- Empty string cursors are already ignored by the truthiness check before consulting `seenCursors`.

## Out of scope

- Next-era feature expansion and `1.0.0` roadmap edits (presented separately via `/adw-era` decision card).

## Notes

Follow-up polish from `v0.9.1-B` review (`83d49fa9`), reviewed with Codex.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
