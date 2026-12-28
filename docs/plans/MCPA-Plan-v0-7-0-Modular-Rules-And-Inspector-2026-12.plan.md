---
title: Plan - Feature: v0.7.0 Modular Rules And Inspector
ticket: local://MCPA:MCPA-Plan-v0-7-0-Modular-Rules-And-Inspector-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-7-0-Modular-Rules-And-Inspector-2026-12
agent: Gemini
branch: feat/v0.7.0-modular-rules-inspector
worktree: MCP-Audit
startedAt: 2026-12-28
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: 59f80173ef6356c942bc73faf06d43084c750827
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: warn
reviewSession: 01a2bc8d-edfc-7b41-865a-42fba64b876a
reviewProvenance: codex-exec
reviewModel: gpt-6.3-astra
baseBranch: main
reviewFingerprint: 4503fa03074877bb732e2c64231a20dda68fa69adc438e9c40f94908fdb6a645
pr: https://github.com/AaronPG095/mcp-audit/pull/21
---
# v0.7.0 Modular Rules And Inspector

## Summary

Split the two largest modules in `src/` into cohesive domain/transport modules while preserving 100% backward-compatible exports: `src/rules/staticRules.ts` (641L) into `src/rules/static/{helpers,secrets,supplyChain,network,privilege}.ts`, and `src/inspect/client.ts` (578L) into `src/inspect/{shared,stdio,http}.ts`.

## Context

- `src/rules/staticRules.ts` is 641 lines and mixes secrets, supply-chain, network, and privilege rules.
- `src/inspect/client.ts` is 578 lines and mixes shared JSON-RPC/read-only helpers, stdio spawning, and Streamable HTTP/SSE inspection.
- Existing tests and `src/engine.ts` import directly from `src/rules/staticRules.js` and `src/inspect/client.js`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `src/rules/static/{helpers,secrets,supplyChain,network,privilege}.ts` hold the domain-split static rules and `src/rules/staticRules.ts` is a thin re-export barrel preserving all existing exports. verified(cmd): `npm run typecheck` exit 0 @58de1a8
- [x] AC2: `src/inspect/{shared,stdio,http}.ts` hold the transport-split inspector logic and `src/inspect/client.ts` is a thin barrel preserving `ALLOWED_READ_ONLY_METHODS`, `assertReadOnlyMethod`, `inspectStdioServer`, `inspectHttpServer`, and `inspectServer`. verified(cmd): `npm run typecheck` exit 0 @58de1a8
- [x] AC3: `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies and zero behavior changes. verified(cmd): `npm test` exit 0 @58de1a8

## Steps

- [x] Split `src/rules/staticRules.ts` into `src/rules/static/{helpers,secrets,supplyChain,network,privilege}.ts` (AC1)
- [x] Split `src/inspect/client.ts` into `src/inspect/{shared,stdio,http}.ts` (AC2)
- [x] Verify `npm run typecheck`, `npm run build`, and `npm test` (AC3)

## Risks

- Relative `.js` import paths under ESM `NodeNext` could break if wrong; mitigated by `npm run typecheck` and `npm test`.
- Secret redaction or `assertReadOnlyMethod` guard could accidentally be bypassed during extraction; mitigated by keeping them enforced in every module and running full Codex review.

## Out of scope

- Changing rule behavior or adding new rules (handled in PR #22: Capability Graph).

## Notes

Era 3 (`0.7.0`) Phase 3.1 executed via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-28 12:06 UTC, Codex (review: pass): The refactor satisfies the structural acceptance criteria with no detected behavioral regressions. Runtime verification remains with the caller. [reviewer: 01a2bc8a-ffe1-7713-b025-ec0b059f799e] (model: gpt-6.3-astra)
- 2026-12-28 12:08 UTC, Codex (review: warn): The refactor is structurally correct with no detected behavioral regressions. Reconcile the tracking inconsistencies and refresh verification evidence against the implementation revision. [reviewer: 01a2bc8c-7653-7262-be67-f82db9a389a5] (model: gpt-6.3-astra)
- 2026-12-28 12:09 UTC, Codex (review: warn): No behavioral regressions detected. Correct the roadmap placement and refresh verification evidence. [reviewer: 01a2bc8d-edfc-7b41-865a-42fba64b876a] (model: gpt-6.3-astra)
