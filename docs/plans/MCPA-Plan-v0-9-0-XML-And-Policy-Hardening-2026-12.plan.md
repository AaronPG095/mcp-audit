---
title: Plan - Feature: v0.9.0 XML And Policy Hardening
ticket: local://MCPA:MCPA-Plan-v0-9-0-XML-And-Policy-Hardening-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-9-0-XML-And-Policy-Hardening-2026-12
agent: Gemini
branch: fix/v0.9.0-xml-and-policy-hardening
worktree: MCP-Audit
startedAt: 2026-12-28
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: 6e354effeae5f5ec1efe092d5cc26f493ac62628
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: pass
reviewModel: gpt-6.3-astra
reviewSession: 01a2bd20-1857-71f0-b47e-192dc05defb3
reviewProvenance: codex-exec
baseBranch: main
reviewFingerprint: b480cc5f814c64d2f803ebcd7996f176f1cdb5d323adf6b8373fc8f4f7e41eae
pr: https://github.com/AaronPG095/mcp-audit/pull/25
---
# v0.9.0 XML And Policy Hardening

## Summary

Resolve the remaining non-blocking review items from `v0.8.0`: harden JetBrains XML attribute parsing in `src/parsers/xml.ts` (reject unescaped `<` and duplicate attributes), strengthen policy threshold test coverage in `test/policy.test.ts` (INFO-only fixture under `zero-trust`, HIGH fixture under `readonly-audit`), advertise `zero-trust` and `readonly-audit` in `src/cli.ts` and `action.yml`, and mark the stale worktree/PR #7 backlog cleanup done in `docs/ROADMAP.md`.

## Context

- `src/parsers/xml.ts`: `readQuotedValue()` currently accepts unescaped `<`, and `parseAttributes()` silently overwrites duplicate attributes.
- `test/policy.test.ts`: existing `zero-trust` / `readonly-audit` test upgrades `MCP-SC-003` to `HIGH`, which does not isolate the `INFO` vs `none` thresholds.
- `src/cli.ts:41` and `action.yml:61`: still list only `strict-ci | local-dev`.
- Stale worktree `codex/universal-v5-workflow-sync` and superseded PR #7 are already pruned/closed.

## Open questions

None

## Acceptance criteria

- [x] AC1: `src/parsers/xml.ts` rejects unescaped `<` inside attribute values and duplicate attributes on the same element, with regression tests in `test/xml.test.ts`. verified: verified(cmd): npm run typecheck && npm run build && npm test (59/59 pass) @1754a88
- [x] AC2: `test/policy.test.ts` verifies `zero-trust` fails (exit `1`) on a finding below `HIGH` (`INFO`/`MEDIUM` without severity upgrade) and `readonly-audit` exits `0` on a `HIGH` finding. verified: verified(cmd): npm run typecheck && npm run build && npm test (59/59 pass) @1754a88
- [x] AC3: `src/cli.ts` and `action.yml` advertise `strict-ci | local-dev | zero-trust | readonly-audit`, `docs/ROADMAP.md` marks the backlog cleanup item done, and `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies. verified: verified(cmd): adw roadmap lint --strict && npm run typecheck && npm run build && npm test (59/59 pass) @1754a88

## Steps

- [x] Harden XML attribute validation in `src/parsers/xml.ts` and add regression tests in `test/xml.test.ts` (AC1)
- [x] Strengthen threshold tests in `test/policy.test.ts` and update preset help text in `src/cli.ts` and `action.yml` (AC2, AC3)
- [x] Update `docs/ROADMAP.md` backlog item and verify `typecheck`, `build`, and `test` (AC3)

## Risks

- Existing valid XML configs with escaped `&lt;` must continue to decode properly; check `<` on the raw attribute slice before entity decoding.

## Out of scope

- Version bump to `0.9.0`, CI/CD trusted publishing documentation, and GitHub Release creation (Phase 2).

## Notes

Milestone `0.9.0` Phase 1 executed via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-28 14:47 UTC, Codex (review: block): AC2 lacks the required zero-trust CLI exit-code regression test. The roadmap also contains contradictory completion states. (model: gpt-6.3-astra)
- 2026-12-28 14:49 UTC, Codex (review: pass): All three acceptance criteria are satisfied by static inspection. The previous AC2 and roadmap blockers are resolved, runtime dependencies remain empty, and the reported 59/59 test results were not independently rerun. [reviewer: 01a2bd20-1857-71f0-b47e-192dc05defb3] (model: gpt-6.3-astra)
