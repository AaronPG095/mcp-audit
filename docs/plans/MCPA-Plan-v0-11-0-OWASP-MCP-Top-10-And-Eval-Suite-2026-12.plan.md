---
title: Plan - Feature: v0.11.0 OWASP MCP Top 10 And Eval Suite
ticket: local://MCPA:MCPA-Plan-v0-11-0-OWASP-MCP-Top-10-And-Eval-Suite-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-11-0-OWASP-MCP-Top-10-And-Eval-Suite-2026-12
agent: Gemini
branch: feat/v0.11.0-owasp-and-eval-suite
worktree: MCP-Audit
startedAt: 2026-12-30
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: 4e40ebb9351183ed3a4502802fd9941304639952
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: pass
reviewModel: gpt-6.3-astra
reviewSession: 01a2c740-358b-7101-aee2-5c2e410d9b87
reviewProvenance: codex-exec
baseBranch: main
reviewFingerprint: 1780ff235ce4cce151bdd06dfae7b2b4d7cd44652d02a5bd8e8dd5cab423aaab
pr: https://github.com/AaronPG095/mcp-audit/pull/32
---
# v0.11.0 OWASP MCP Top 10 And Eval Suite

## Summary

Implement Era 2 (`0.11.0`): add canonical OWASP MCP Top 10 (`MCP01`–`MCP06`) mapping for the 13 applicable rules in `src/rules/owasp.ts` (`MCP-NET-001` and `MCP-PERF-001` intentionally unmapped), attach `owaspMcp` to `Finding` in `src/engine.ts` (emitted across JSON, SARIF `properties.owaspMcp`, and Markdown), add a golden precision/recall eval suite in `test/eval.test.ts`, bump to `0.11.0`, and sync docs/roadmap.

## Context

- `src/types.ts`: `Finding` lacks optional `owaspMcp?: string[]` metadata.
- `src/reporters/sarif.ts` and `src/reporters/markdown.ts`: emit finding details without OWASP MCP tags.
- `src/engine.ts`: `finalizeAuditResult()` is the single place where all findings (active and suppressed) are finalized.

## Open questions

None

## Acceptance criteria

- [x] AC1: `src/rules/owasp.ts` maps the 13 applicable `MCP-*` rule IDs to OWASP MCP Top 10 tags (`MCP01`–`MCP06`, intentionally omitting `MCP-NET-001` and `MCP-PERF-001`), attached centrally in `src/engine.ts` and emitted in JSON, SARIF (`properties.owaspMcp`), and Markdown outputs. verified: verified(cmd): npm run typecheck && npm run build && npm test (69/69 pass) @7ff915b
- [x] AC2: `test/eval.test.ts` runs a golden precision/recall corpus (poisoned line-jumping/exfil/shadowing/hidden Unicode tools + clean enterprise fixtures) confirming 100% recall, 0 false positives, and exact 13-rule / 6-category OWASP mapping assertions. verified: verified(cmd): npm run typecheck && npm run build && npm test (69/69 pass) @7ff915b
- [x] AC3: `package.json`, `package-lock.json`, and `src/version.ts` are bumped to `0.11.0`, `README.md`/`CHANGELOG.md`/`docs/ROADMAP.md` are synced, and `adw roadmap lint --strict`, `typecheck`, `build`, `test`, and `npm pack --dry-run` pass with zero runtime dependencies. verified: verified(cmd): adw roadmap lint --strict && npm run typecheck && npm run build && npm test && npm pack --dry-run (mcp-audit-0.11.0.tgz) @7ff915b

## Steps

- [x] Add `src/rules/owasp.ts`, `Finding.owaspMcp`, engine enrichment, and SARIF/Markdown reporter tags (AC1)
- [x] Add golden precision/recall eval suite in `test/eval.test.ts` (AC2)
- [x] Bump to `0.11.0`, sync docs/roadmap, and verify all checks (AC3) verified: verified(cmd): adw roadmap lint --strict && npm run typecheck && npm run build && npm test && npm pack --dry-run (mcp-audit-0.11.0.tgz) @7ff915b

## Risks

- Making `owaspMcp` optional preserves backwards compatibility with all existing tests and external consumers constructing `Finding` objects.

## Out of scope

- GA contract freeze & `1.0.0` release (`1.0.0`).

## Notes

Era 2 (`0.11.0`) executed via `/adw-loop` with Codex review.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-30 13:54 UTC, Codex (review: block): Correct the misleading OWASP classifications and strengthen coverage assertions before release. The version changes and reporter wiring otherwise look sound. (model: gpt-6.3-astra)
- 2026-12-30 13:56 UTC, Codex (review: block): Correct or explicitly qualify the OWASP mappings and reconcile complete coverage claims with the eight represented categories. Reporter integration looks sound. (model: gpt-6.3-astra)
- 2026-12-30 13:57 UTC, Codex (review: block): Reconcile the acceptance criteria, release documentation, and coverage assertions with the actual 13-rule, six-category mapping. Preserve classification accuracy when resolving the discrepancy. (model: gpt-6.3-astra)
- 2026-12-30 13:59 UTC, Codex (review: block): The implementation matches the revised 13-rule, six-category scope. Add an exact mapping-key assertion to satisfy AC2. (model: gpt-6.3-astra)
- 2026-12-30 14:00 UTC, Codex (review: pass): The implementation matches the revised 13-rule, six-category scope, preserves zero runtime dependencies, and covers the required reporters and evaluation corpus. [reviewer: 01a2c740-358b-7101-aee2-5c2e410d9b87] (model: gpt-6.3-astra)
