---
title: Plan - Feature: MCP Failure Replay Harness
ticket: local://MCPA:MCPA-Plan-MCP-Failure-Replay-Harness-2027-01
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 
impact: 
dependsOn: 
devTicketKey: MCPA:MCPA-Plan-MCP-Failure-Replay-Harness-2027-01
agent: Codex
branch: feat/m13-2-mcp-failure-replay-harness
worktree: MCP-Audit
startedAt: 2027-01-02
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: 6f08d5c2-dcdc-4aab-8827-4f0b94d1d381
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: d0ba771c1d2a8b137fea4f8ed51490fa6946f871b64e8b83e31f15d9e9199744
---
# MCP Failure Replay Harness

## Summary

Add a zero-dependency, strictly synthetic negative-fixture replay test suite (`test/failureReplay.test.ts`) inside `MCP-Audit` covering HTTP `200 OK` JSON-RPC error envelopes, `result.isError: true` blind spots, malformed JSON/SSE payloads, malformed tool schemas, and pagination cycle/cursor safety — without recording any real tool payloads or modifying any runtime invariants.

## Context

- Triggered explicitly by Aaron's approval for Milestone `13.2.0` from `AI-Dev-Workflow/docs/ROADMAP.md`.
- `src/inspect/http.ts:16-193` implements `inspectHttpServer()` and SSE/JSON-RPC parsing; `src/inspect/shared.ts` handles `paginateList` and `normalizeTools`.
- Zero runtime dependencies (`package.json` `dependencies` stays `{}`), strictly read-only, no real tool payloads recorded.

## Open questions

None

## Acceptance criteria

- [x] AC1: `test/failureReplay.test.ts` replays synthetic negative HTTP/SSE MCP fixtures against `inspectHttpServer()` covering: (a) HTTP 200 JSON-RPC `error` on `initialize` and `tools/list`, (b) HTTP 200 `result.isError: true`, (c) malformed JSON and invalid SSE streams, (d) malformed `tools/list` schema entries, and (e) repeated-cursor pagination safety. verified: test/failureReplay.test.ts replays 7 synthetic HTTP/SSE negative fixtures (JSON-RPC errors, isError:true blind spot, malformed JSON, invalid SSE, malformed schemas, repeated cursor)
- [x] AC2: Zero real payloads recorded, zero runtime dependencies added, no edits to existing untracked `docs/plans/MCPA-Plan-Local-v0-3-Action-Smoke-Test-2026-11.plan.md`. verified: Zero real payloads recorded, package.json dependencies unchanged ({}), untracked smoke-test plan left untouched
- [x] AC3: `npm run typecheck`, `npm run build`, and `npm test` all pass in `MCP-Audit`. verified: npm run typecheck, npm run build, and npm test passed (79/79, 0 failed)

## Steps

- [x] Add `test/failureReplay.test.ts` using local ephemeral `node:http` synthetic servers. (AC1, AC2) verified: All steps completed by gpt-6-luna and verified
- [x] Run `npm run typecheck`, `npm run build`, and `npm test`. (AC3) verified: All steps completed by gpt-6-luna and verified

## Risks

- **Flaky ephemeral port cleanup:** Mitigated by closing every `node:http` server inside `try { ... } finally { await closeServer(server); }` and binding to `127.0.0.1:0`.

## Out of scope

No production behavior changes unless a real crash is exposed, no recording of real MCP tool payloads, no touching unrelated untracked files.

## Notes

> User approval (2027-01-02): "/adw-loop Through the two milestones in the roadmap All of the work you suggested in number two. codex" (Build via `gpt-6-luna`, review via `gpt-6.3-astra`.)

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2027-01-02 13:12 UTC, Gemini (review: pass): All 7 synthetic HTTP/SSE failure replay fixtures satisfy AC1 and AC2 with clean scoping, zero runtime dependencies, untouched package.json, and no unintended files or secrets. [reviewer: 6f08d5c2-dcdc-4aab-8827-4f0b94d1d381]
- 2027-01-02 13:12 UTC, Gemini (review: pass): All 7 synthetic HTTP/SSE failure replay fixtures satisfy AC1 and AC2; ROADMAP.md updated cleanly. [reviewer: 6f08d5c2-dcdc-4aab-8827-4f0b94d1d381]
