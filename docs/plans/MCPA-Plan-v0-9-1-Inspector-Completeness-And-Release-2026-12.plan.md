---
title: Plan - Feature: v0.9.1 Inspector Completeness And Release
ticket: local://MCPA:MCPA-Plan-v0-9-1-Inspector-Completeness-And-Release-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-9-1-Inspector-Completeness-And-Release-2026-12
agent: Gemini
branch: fix/v0.9.1-inspector-completeness-and-release
worktree: MCP-Audit
startedAt: 2026-12-29
reviewedBy: Gemini
reviewVerdict: warn
reviewSession: 83d49fa9-927f-4dbf-aa8a-d8c109425fc6
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 67558cb8e8de02760f0edfdf4c4c136a053279951a444b68911a2a54a1340984
pr: https://github.com/AaronPG095/mcp-audit/pull/28
---
# v0.9.1 Inspector Completeness And Release

## Summary

Complete Stabilization Era `0.9.1`: paginate `tools/list`, `resources/list`, and `prompts/list` consistently on both stdio and HTTP transports with truncation tracking, replace hardcoded `clientInfo.version: '0.2.0'` with `0.9.1`, enforce explicit `--inspect` for `scan --lockfile`, sync `THREAT_MODEL.md` and release docs, archive merged `v0.5.1`–`v0.9.0` plans, and bump/release `v0.9.1`.

## Context

- `src/inspect/http.ts:134` reads only 1 page per list; `src/inspect/stdio.ts:198` paginates `tools/list` only and silently stops after `MAX_PAGINATION_PAGES`.
- `src/inspect/http.ts:114` and `src/inspect/stdio.ts:177` advertise `clientInfo.version: '0.2.0'`.
- `src/engine.ts:224`: `if (options.inspect || options.lockfilePath)` spawns servers on `scan --lockfile` without `--inspect`.
- `THREAT_MODEL.md` omits Windsurf, Zed, Cline, Roo Code, JetBrains XML parser, Markdown/Remediation reporters, and best-effort CLI-arg redaction boundary.
- 10 merged plans (`v0.5.1`–`v0.9.0`) remain in `docs/plans/` rather than `docs/plans/archive/2026-12/`.

## Open questions

None

## Acceptance criteria

- [x] AC1: Shared `paginateList()` in `src/inspect/shared.ts` paginates `tools/list`, `resources/list`, and `prompts/list` on both `stdio.ts` and `http.ts`, records `truncatedLists` when hitting `MAX_PAGINATION_PAGES`, and sends `TOOL_VERSION` (`0.9.1`) in `initialize`. verified: verified(cmd): npm run typecheck && npm run build && npm test (64/64 pass) @7c832d0
- [x] AC2: `scan --lockfile` without `--inspect` fails with a clear usage error (exit `2`) instead of implicitly spawning configured servers; regression tests cover pagination, truncation, client version, and opt-in enforcement. verified: verified(cmd): npm run typecheck && npm run build && npm test (64/64 pass) @7c832d0
- [x] AC3: `THREAT_MODEL.md`, `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, `docs/ROADMAP.md` are synced to `0.9.1`, merged `v0.5.1`–`v0.9.0` plans are archived to `docs/plans/archive/2026-12/`, `package.json`/`package-lock.json`/`TOOL_VERSION` are bumped to `0.9.1`, and `adw roadmap lint --strict`, `typecheck`, `build`, `test`, and `npm pack --dry-run` pass. verified: verified(cmd): adw roadmap lint --strict && npm run typecheck && npm run build && npm test && npm pack --dry-run (mcp-audit-0.9.1.tgz) @7c832d0

## Steps

- [x] Add `paginateList()`, `truncatedLists`, and `TOOL_VERSION` handshake in `src/inspect/{shared,stdio,http}.ts` and `src/types.ts` (AC1)
- [x] Require `--inspect` for `scan --lockfile` in `src/engine.ts` and add regression tests (AC2)
- [x] Sync `THREAT_MODEL.md`/`README.md`/`ARCHITECTURE.md`/`CHANGELOG.md`/`docs/ROADMAP.md`, archive merged plans, bump to `0.9.1`, and verify all checks (AC3) verified: verified(cmd): adw roadmap lint --strict && npm run typecheck && npm run build && npm test && npm pack --dry-run (mcp-audit-0.9.1.tgz) @7c832d0

## Risks

- Moving archived plans must update links in `docs/ROADMAP.md` so `adw roadmap lint --strict` passes with zero errors.
- Avoid circular import between `src/engine.ts` and `src/inspect/*` by putting `TOOL_VERSION = '0.9.1'` in `src/version.ts` (re-exported by `src/engine.ts`).

## Out of scope

- Refactoring `src/discovery/paths.ts` / `src/rules/dynamicRules.ts` (deferred until after `GREEN` re-audit gate).

## Notes

Stabilization Era `0.9.1` Phase 2 executed via `/adw-loop`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-29 10:14 UTC, Gemini (review: warn): AC1/AC3 pass, AC2 warn: runtime guards, pagination, TOOL_VERSION 0.9.1, doc sync, and 10 archived plans verified. Non-blocking notes: add clientInfo.version test and multi-step seenCursors Set. [reviewer: 83d49fa9-927f-4dbf-aa8a-d8c109425fc6]
