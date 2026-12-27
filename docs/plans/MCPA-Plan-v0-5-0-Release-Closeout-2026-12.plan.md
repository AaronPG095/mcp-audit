---
title: Plan - Feature: v0.5.0 Release Closeout
ticket: local://MCPA:MCPA-Plan-v0-5-0-Release-Closeout-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-5-0-Release-Closeout-2026-12
agent: Gemini
branch: chore/release-0-5-0
worktree: MCP-Audit
startedAt: 2026-12-27
reviewedBy: Other
reviewVerdict: pass
reviewSession: research-subagent
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 496fd7e5cd32906c7929ffb06e34c0dbe7acd3c0cefb134b602b061e7c18528b
pr: https://github.com/AaronPG095/mcp-audit/pull/15
---
# v0.5.0 Release Closeout

## Summary

Close out milestone `0.5.0` by bumping `package.json` and `TOOL_VERSION` to `0.5.0`, promoting `[Unreleased]` in `CHANGELOG.md` (and fixing the `0.4.0` release date to `2026-11-29`), updating `docs/ROADMAP.md` to ship `0.5.0` and promote `0.6.0`, and archiving merged plans.

## Context

- `MCP-PERF-001` Schema Token Bloat Rule (PR #13) and ADW Universal Sync & Canonical Docs (PR #14) are both merged into `main`.
- `package.json` and `src/engine.ts` (`TOOL_VERSION`) are currently at `0.4.0`.
- `docs/ROADMAP.md` already has PR #13 and PR #14 checked off under `0.5.0` (`[2/3]`).

## Open questions

None

## Acceptance criteria

- [x] AC1: `package.json` and `src/engine.ts` (`TOOL_VERSION`) are bumped to `0.5.0` with `dependencies: {}`. verified(cmd): `npm run typecheck` exit 0 @f2120d8
- [x] AC2: `CHANGELOG.md` promotes `[Unreleased]` to `0.5.0` (`2026-12-27`) including PR #13 and PR #14, and corrects `0.4.0` date to `2026-11-29`. verified: CHANGELOG.md promotes [Unreleased] to 0.5.0 (2026-12-27) and corrects 0.4.0 date to 2026-11-29
- [x] AC3: `docs/ROADMAP.md` marks `0.5.0` as `Shipped` under `Recently Shipped` and promotes `0.6.0` to `Active Milestone`, and `adw roadmap` exits `0`. verified(cmd): `adw roadmap` exit 0 @f2120d8
- [x] AC4: `npm run typecheck`, `npm run build`, `npm test`, `npm pack --dry-run`, and `adw doctor` all pass. verified(cmd): `npm test` exit 0 @f2120d8

## Steps

- [x] Bump `package.json` and `src/engine.ts` to `0.5.0` (AC1)
- [x] Update `CHANGELOG.md` and `docs/ROADMAP.md` and archive merged plans via `adw archive` (AC2, AC3)
- [x] Verify `npm run typecheck`, `npm run build`, `npm test`, `npm pack --dry-run`, `adw doctor`, and `adw roadmap` (AC4)

## Risks

- A test could assert a hardcoded `0.4.0` version string; mitigated by running `npm test` after the version bump.
- Untracked `docs/plans/MCPA-Plan-Local-v0-3-Action-Smoke-Test-2026-11.plan.md` must not be staged or deleted; mitigated by staging explicit paths only.

## Out of scope

- Running `npm publish` (only `npm pack --dry-run` is verified).
- Implementing `0.6.0` features.

## Notes

Release closeout for milestone `0.5.0` following PR #13 (`MCP-PERF-001`) and PR #14 (ADW Universal Sync & Canonical Docs).

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-27 09:53 UTC, Other (review: pass): Independent review passed: v0.5.0 bump, CHANGELOG/ROADMAP updates, zero runtime deps, and 43/43 tests pass. [reviewer: research-subagent]
