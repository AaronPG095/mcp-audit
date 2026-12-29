---
title: Plan - Feature: v0.6.0 Policy Presets
ticket: local://MCPA:MCPA-Plan-v0-6-0-Policy-Presets-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-6-0-Policy-Presets-2026-12
agent: Gemini
branch: feat/v0.6.0-policy-presets
worktree: MCP-Audit
startedAt: 2026-12-27
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: 718256a6c328a16b78f723ac578b65a33aafbd74
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: warn
reviewModel: gpt-6.3-astra
reviewSession: 01a2b859-c5a7-7503-8db3-73e699a0d7fd
reviewProvenance: codex-exec
baseBranch: main
reviewFingerprint: bdb29c7281788ae5be3d55ed31381ce90c41ade13f035c76ee4ef9ce553fd23d
pr: https://github.com/AaronPG095/mcp-audit/pull/18
---
# v0.6.0 Policy Presets

## Summary

Implement Era 2 Phase 2.1: reusable policy presets (`--policy strict-ci | local-dev | <file>`) supporting `failOn` defaults, per-rule severity overrides or disable flags, and configurable `MCP-PERF-001` schema-bloat thresholds across CLI, engine, and `action.yml`. Also promote `0.5.1` to `Recently Shipped` and `0.6.0` to `Active Milestone` in `docs/ROADMAP.md`.

## Context

- `docs/ROADMAP.md` still shows `0.5.1` active (post-merge promotion was reverted locally when popping stash).
- `src/engine.ts` runs `STATIC_SERVER_RULES`, `STATIC_CONFIG_RULES`, `DYNAMIC_INSPECTION_RULES`, and `finalizeAuditResult`.
- `src/rules/dynamicRules.ts` evaluates `MCP-PERF-001` with hardcoded `SCHEMA_BLOAT_TOOL_THRESHOLD` / `SCHEMA_BLOAT_TOKEN_THRESHOLD`.
- `action.yml` passes all inputs safely via `env:` after PR #16.

## Open questions

None

## Acceptance criteria

- [x] AC1: `src/policy/policy.ts` resolves built-in `strict-ci` and `local-dev` presets plus custom JSON policy files, validating `version === 1`, `failOn`, `rules` severity/`disabled`, and positive numeric `schemaBloat` thresholds. verified(cmd): `npm test` exit 0 @6c2c9ac
- [x] AC2: `src/engine.ts` and `src/cli.ts` wire `--policy <preset|path>` to apply rule overrides, disabled rules, `MCP-PERF-001` custom thresholds, and default `failOn` (explicit `--fail-on` still overrides policy `failOn`). verified(cmd): `npm test` exit 0 @6c2c9ac
- [x] AC3: `action.yml` exposes optional `policy` input via `env:` and quotes safely; `docs/ROADMAP.md` promotes `0.5.1` to `Recently Shipped` and `0.6.0` to `Active Milestone` with `adw roadmap lint --strict` exiting `0`. verified(cmd): `adw roadmap lint --strict` exit 0 @6c2c9ac
- [x] AC4: `test/policy.test.ts` covers presets, custom policy file, invalid policy exit code `2`, rule overrides, disabled rules, and `MCP-PERF-001` thresholds; `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies. verified(cmd): `npm test` exit 0 @6c2c9ac

## Steps

- [x] Promote `0.5.1` and `0.6.0` in `docs/ROADMAP.md` (AC3)
- [x] Implement `src/policy/policy.ts`, extend `src/types.ts`, and wire into `src/rules/dynamicRules.ts`, `src/engine.ts`, `src/cli.ts`, and `action.yml` (AC1, AC2, AC3)
- [x] Add `test/policy.test.ts` and verify `adw roadmap lint --strict`, `npm run typecheck`, `npm run build`, and `npm test` (AC4)

## Risks

- Disabling a rule in policy could hide findings unintentionally; policy application happens explicitly only when `--policy` is supplied (default behavior is unchanged), and `strict-ci` only tightens/keeps strict rules.
- Untracked `docs/plans/MCPA-Plan-Local-v0-3-Action-Smoke-Test-2026-11.plan.md` must not be deleted or staged.

## Out of scope

- Extended client discovery (Phase 2.2) and trusted npm publishing workflow (Phase 2.3).

## Notes

Era 2 (`0.6.0`) Phase 2.1 executed via `/adw-loop with codex` after the `GREEN` `repo-health` gate (`e5edd8b`).

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-27 16:31 UTC, Codex (review: block): The Action silently overrides policy thresholds, and invalid preset names can bypass validation. Correct both issues and refresh verification evidence before merging. (model: gpt-6.3-astra)
- 2026-12-27 16:33 UTC, Codex (review: warn): The core policy implementation satisfies the scan requirements. Address lock-command consistency, strengthen threshold coverage, and refresh verification evidence. [reviewer: 01a2b858-e1ee-7a12-9e0c-6e3e4f9832d8] (model: gpt-6.3-astra)
- 2026-12-27 16:34 UTC, Codex (review: warn): No blocking implementation defects found. Strengthen threshold coverage and refresh verification evidence before merging. [reviewer: 01a2b859-c5a7-7503-8db3-73e699a0d7fd] (model: gpt-6.3-astra)
