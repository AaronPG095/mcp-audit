---
title: Plan - Feature: v0.8.0 Policy Library And Release
ticket: local://MCPA:MCPA-Plan-v0-8-0-Policy-Library-And-Release-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-8-0-Policy-Library-And-Release-2026-12
agent: Gemini
branch: feat/v0.8.0-policy-library-release
worktree: MCP-Audit
startedAt: 2026-12-28
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: 11fc44647b5421e025d0a9a037c2725ad3f73904
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: warn
reviewSession: 01a2bca3-abf3-7fe3-9221-22bc1e1ae750
reviewProvenance: codex-exec
reviewModel: gpt-6.3-astra
baseBranch: main
reviewFingerprint: cbdeebe6332fd75d356850d211be554df2f4a374e31898f6d287f4f9d52e4807
pr: https://github.com/AaronPG095/mcp-audit/pull/24
---
# v0.8.0 Policy Library And Release

## Summary

Implement `0.8.0` Phase 2: expand the built-in policy preset library in `src/policy/policy.ts` with `zero-trust` and `readonly-audit`, add unit tests in `test/policy.test.ts`, bump the package version to `0.8.0` (`package.json`, `package-lock.json`, `src/engine.ts`), and sync `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` for the `v0.8.0` release.

## Context

- `src/policy/policy.ts`: defines `BUILTIN_POLICIES` (`strict-ci`, `local-dev`) with `Object.hasOwn()` lookup.
- `test/policy.test.ts`: covers built-in presets, custom JSON policies, and `schemaBloat` thresholds.
- `package.json`, `package-lock.json`, `src/engine.ts` (`TOOL_VERSION`): currently at `0.7.0`.
- `docs/ROADMAP.md`: `Active milestone: 0.8.0`, next planned milestone `0.9.0`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `BUILTIN_POLICIES` includes `zero-trust` (`failOn: 'INFO'`, upgrades `MCP-SC-003`, `MCP-PRIV-003`, `MCP-PRIV-004`, `MCP-INJ-004` to `HIGH`, `schemaBloat: { maxTools: 8, maxTokens: 1200 }`) and `readonly-audit` (`failOn: 'none'`). verified: verified(cmd): npm run typecheck && npm run build && npm test (exit 0) @1eba9c8
- [x] AC2: `test/policy.test.ts` tests `zero-trust` and `readonly-audit` resolution, rule upgrades, and CLI exit codes (`1` vs `0`). verified: verified(cmd): npm run typecheck && npm run build && npm test (exit 0) @1eba9c8
- [x] AC3: `package.json`, `package-lock.json`, and `TOOL_VERSION` are bumped to `0.8.0`; `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` are synced; `adw roadmap lint --strict`, `npm run typecheck`, `npm run build`, `npm test`, and `npm pack --dry-run` pass with zero runtime dependencies. verified: verified(cmd): adw roadmap lint --strict && npm run typecheck && npm run build && npm test && npm pack --dry-run (mcp-audit-0.8.0.tgz) @1eba9c8

## Steps

- [x] Add `zero-trust` and `readonly-audit` presets to `src/policy/policy.ts` and tests in `test/policy.test.ts` (AC1, AC2)
- [x] Bump version to `0.8.0` in `package.json`, `package-lock.json`, and `src/engine.ts` (AC3)
- [x] Sync `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` and verify release checks (AC3) verified: verified(cmd): adw roadmap lint --strict && npm run typecheck && npm run build && npm test && npm pack --dry-run (exit 0) @1eba9c8

## Risks

- Changing existing preset defaults could break callers; we only add new presets (`zero-trust`, `readonly-audit`) without altering `strict-ci` or `local-dev`.
- Version drift between `package.json`, `package-lock.json`, and `TOOL_VERSION` is prevented by updating all three together and verifying `npm pack --dry-run` outputs `mcp-audit-0.8.0.tgz`.

## Out of scope

- Configuring npmjs.com Trusted Publisher credentials (manual user setting).

## Notes

Milestone `0.8.0` Phase 2 executed via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-28 12:33 UTC, Codex (review: warn): All three acceptance criteria are structurally satisfied. CLI threshold coverage and preset discoverability need minor improvements. [reviewer: 01a2bca3-abf3-7fe3-9221-22bc1e1ae750] (model: gpt-6.3-astra)
