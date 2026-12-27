---
title: Plan - Feature: v0.5.1 Roadmap And Action Parity
ticket: local://MCPA:MCPA-Plan-v0-5-1-Roadmap-And-Action-Parity-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-5-1-Roadmap-And-Action-Parity-2026-12
agent: Gemini
branch: fix/v0.5.1-roadmap-and-action-parity
worktree: MCP-Audit
startedAt: 2026-12-27
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: c1da6533deb96601a8bd4bcf8bb1cc5659b017fc
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: pass
reviewModel: gpt-6.3-astra
reviewSession: 01a2b6fa-5776-7ff3-bea1-a56ca7d454b1
reviewProvenance: codex-exec
baseBranch: main
reviewFingerprint: fbaa1097241353d48c8c833f03db68d1c7442ae1803d2846ef5504264514e5a0
pr: https://github.com/AaronPG095/mcp-audit/pull/16
---
# v0.5.1 Roadmap And Action Parity

## Summary

Clear both `P1` findings from the `YELLOW` `repo-health` audit (`ab2eaf8`): restore canonical `## Upcoming Milestones` section order in `docs/ROADMAP.md` (seeding Stabilization Era 1 `0.5.1` and `GREEN`-gated Eras 2 & 3 so `adw roadmap lint --strict` exits `0`), and expose the missing CLI flags (`ignore-file`, `no-ignore`, `require-config`, `remediation`) in `action.yml`.

## Context

- `adw roadmap lint --strict` fails with `ERROR: Missing or out-of-order heading: ## Upcoming Milestones` on `docs/ROADMAP.md`.
- `src/cli.ts` supports `--ignore-file`, `--no-ignore`, `--require-config`, and `--remediation`, while `action.yml` exposes none of them.
- Era 2 (`0.6.0`) and Era 3 (`0.7.0`) remain behind an explicit `GREEN` `repo-health` re-audit exit gate.

## Open questions

None

## Acceptance criteria

- [x] AC1: `docs/ROADMAP.md` follows `docs/_ROADMAP.template.md` heading order (seeding Era 1 `0.5.1` Stabilization and `GREEN`-gated Eras 2 & 3) and `adw roadmap lint --strict` exits `0`. verified(cmd): `adw roadmap lint --strict` exit 0 @153a524
- [x] AC2: `action.yml` exposes `ignore-file`, `no-ignore`, `require-config`, and `remediation` inputs and wires each conditionally into the `mcp-audit` CLI invocation. verified: action.yml exposes ignore-file, no-ignore, require-config, and remediation and passes them conditionally into ARGS
- [x] AC3: `.github/workflows/ci.yml` exercises `--require-config` and `--remediation` smoke tests, and `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies. verified(cmd): `npm test` exit 0 @153a524

## Steps

- [x] Update `docs/ROADMAP.md` to canonical template order with Era 1 (`0.5.1`) and `GREEN`-gated Eras 2 & 3 (AC1)
- [x] Wire `ignore-file`, `no-ignore`, `require-config`, and `remediation` in `action.yml` and add CI smoke checks in `.github/workflows/ci.yml` (AC2, AC3)
- [x] Verify `adw roadmap lint --strict`, `npm run typecheck`, `npm run build`, and `npm test` (AC1, AC3)

## Risks

- Bash quoting or empty-string handling in `action.yml` for optional `ignore-file`; mitigated by checking `[ -n "${{ inputs.ignore-file }}" ]` and passing array elements `"${ARGS[@]}"`.
- Untracked `docs/plans/MCPA-Plan-Local-v0-3-Action-Smoke-Test-2026-11.plan.md` must never be deleted or staged; mitigated by explicit `git add` paths.

## Out of scope

- Doc sync for `THREAT_MODEL.md` / `ARCHITECTURE.md` and archiving the 8 merged plans (Phase 1.2).
- Any Era 2 (`0.6.0`) or Era 3 (`0.7.0`) implementation.

## Notes

Approved Option A from `/adw-era` (`repo-health` verdict: `YELLOW`, `0 P0`, `2 P1`, `3 P2`), executing via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-27 10:07 UTC, Codex (review: block): AC2 is incomplete because default remediation fails and the new inputs introduce unsafe shell interpolation. (model: gpt-6.3-astra)
- 2026-12-27 10:09 UTC, Codex (review: pass): All three acceptance criteria are satisfied by static inspection. Both prior blockers are resolved, with no new blocking findings. [reviewer: 01a2b6f9-1f1c-77a1-bd62-0465af9ad4d7] (model: gpt-6.3-astra)
- 2026-12-27 10:10 UTC, Codex (review: pass): The roadmap matches the canonical heading order, all four Action inputs are conditionally wired with safe shell quoting, and CI covers both requested smoke tests while preserving zero runtime dependencies. [reviewer: 01a2b6fa-5776-7ff3-bea1-a56ca7d454b1] (model: gpt-6.3-astra)
