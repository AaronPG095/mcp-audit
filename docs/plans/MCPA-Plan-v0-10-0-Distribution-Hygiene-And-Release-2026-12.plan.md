---
title: Plan - Feature: v0.10.0 Distribution Hygiene And Release
ticket: local://MCPA:MCPA-Plan-v0-10-0-Distribution-Hygiene-And-Release-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-10-0-Distribution-Hygiene-And-Release-2026-12
agent: Gemini
branch: chore/v0.10.0-distribution-hygiene-release
worktree: MCP-Audit
startedAt: 2026-12-30
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: eb14a7bd66f151844a84f9cc8f466d9084c2c6c2
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: warn
reviewSession: 01a2c737-7576-7550-96d2-b2c4f52a7d71
reviewProvenance: codex-exec
reviewModel: gpt-6.3-astra
baseBranch: main
reviewFingerprint: ae13b8a1cb6bbf2c6d421be0694a9df18aa0ce33858a079c4c6fe8bccb39b25d
pr: https://github.com/AaronPG095/mcp-audit/pull/31
---
# v0.10.0 Distribution Hygiene And Release

## Summary

Complete Era 1 (`0.10.0`): configure `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: 'true'` in `.github/workflows/release.yml`, bump package version and `TOOL_VERSION` to `0.10.0`, document the npm `mcp-audit@0.0.1` name collision / scoped publishing option in `README.md`, and sync `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` (promoting `0.11.0` to Active Milestone).

## Context

- `npm view mcp-audit` shows `0.0.1` is already registered on npmjs.com, which causes `404`/conflict on unauthenticated/unlinked OIDC publishes until the user confirms ownership or switches to `@aaronpg095/mcp-audit`.
- `.github/workflows/release.yml` logs a GitHub Actions Node 20 deprecation warning on `actions/checkout@v4` and `actions/setup-node@v4`.
- `src/discovery/paths.ts` and `src/rules/dynamic/*` were modularized in PR #30.

## Open questions

None

## Acceptance criteria

- [x] AC1: `.github/workflows/release.yml` sets `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: 'true'`; `package.json`, `package-lock.json`, and `src/version.ts` are bumped to `0.10.0` with zero runtime dependencies. verified: verified(cmd): npm run typecheck && npm run build && npm test (65/65 pass) @564849b
- [x] AC2: `README.md` documents the `mcp-audit@0.0.1` npm collision / initial publish requirement and updates version references to `v0.10.0`; `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` are synced to `0.10.0`. verified: verified(cmd): adw roadmap lint --strict (91 lines, 0 warnings) @564849b
- [x] AC3: `adw roadmap lint --strict`, `npm run typecheck`, `npm run build`, `npm test`, and `npm pack --dry-run` (`mcp-audit-0.10.0.tgz`) pass. verified: verified(cmd): adw roadmap lint --strict && npm run typecheck && npm run build && npm test && npm pack --dry-run (mcp-audit-0.10.0.tgz) @564849b

## Steps

- [x] Update `.github/workflows/release.yml` and bump version to `0.10.0` in `package.json`, `package-lock.json`, and `src/version.ts` (AC1) verified: verified(cmd): npm run typecheck && npm run build && npm test (65/65 pass) @564849b
- [x] Sync `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` (AC2) verified: verified(cmd): adw roadmap lint --strict (91 lines, 0 warnings) @564849b
- [x] Verify `adw roadmap lint --strict`, `typecheck`, `build`, `test`, and `npm pack --dry-run` (AC3)

## Risks

- Do not rename `package.json` `"name"` automatically without explicit user approval; document the scoped `@aaronpg095/mcp-audit` option clearly in `README.md`.

## Out of scope

- OWASP MCP Top 10 metadata and eval suite (`0.11.0`).

## Notes

Era 1 (`0.10.0`) Phase 2 executed via `/adw-loop` with Codex review.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-30 13:50 UTC, Codex (review: warn): The release changes satisfy the acceptance criteria. Clarify that scoped publishing requires updating the package name and lockfile before publishing. [reviewer: 01a2c737-7576-7550-96d2-b2c4f52a7d71] (model: gpt-6.3-astra)
