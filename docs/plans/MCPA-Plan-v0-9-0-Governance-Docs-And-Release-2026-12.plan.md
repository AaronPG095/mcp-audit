---
title: Plan - Feature: v0.9.0 Governance Docs And Release
ticket: local://MCPA:MCPA-Plan-v0-9-0-Governance-Docs-And-Release-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-9-0-Governance-Docs-And-Release-2026-12
agent: Gemini
branch: feat/v0.9.0-governance-docs-and-release
worktree: MCP-Audit
startedAt: 2026-12-28
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: fbd4b5c39ced6922db6bfa1630082c87e2e7da75
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: pass
reviewSession: 01a2bd23-a4d7-72a0-a3c1-547487081965
reviewProvenance: codex-exec
reviewModel: gpt-6.3-astra
baseBranch: main
reviewFingerprint: df0a616c38c9f4c758b8c4c3c7c78897bc4de43d7682e5adcbc8925d51f601f1
pr: https://github.com/AaronPG095/mcp-audit/pull/26
---
# v0.9.0 Governance Docs And Release

## Summary

Complete milestone `0.9.0`: harden CI/CD trusted publishing guidance in `README.md`, bump package metadata and `TOOL_VERSION` to `0.9.0` (`package.json`, `package-lock.json`, `src/engine.ts`), sync `README.md` (including stale `v0.6.0` snippets), `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` (marking `0.9.0` shipped and closing out the active roadmap), and verify release readiness with zero runtime dependencies.

## Context

- `README.md`: sample terminal output and GitHub Actions usage snippet still reference `v0.6.0`, and the Trusted Publishing section lacks exact npmjs.com field names (`owner`, `repository`, `workflow`, `environment`).
- `package.json`, `package-lock.json`, `src/engine.ts` (`TOOL_VERSION`): currently at `0.8.0`.
- `docs/ROADMAP.md`: `Active milestone: 0.9.0`, Phase 1 (`PR #25`) done, Phase 2 remaining.

## Open questions

None

## Acceptance criteria

- [x] AC1: `package.json`, `package-lock.json`, and `TOOL_VERSION` in `src/engine.ts` are bumped to `0.9.0` with zero runtime dependencies (`dependencies: {}`). verified: verified(cmd): npm run typecheck && npm run build && npm test (59/59 pass) @e8f7743
- [x] AC2: `README.md` updates all `v0.6.0`/`v0.8.0` version references to `v0.9.0`, documents exact npmjs.com Trusted Publisher configuration for `.github/workflows/release.yml`, and `ARCHITECTURE.md` / `CHANGELOG.md` / `docs/ROADMAP.md` are synced with `0.9.0` shipped. verified: verified(cmd): adw roadmap lint --strict (72 lines, 0 warnings) @e8f7743
- [x] AC3: `adw roadmap lint --strict`, `npm run typecheck`, `npm run build`, `npm test`, and `npm pack --dry-run` (`mcp-audit-0.9.0.tgz`) all pass. verified: verified(cmd): adw roadmap lint --strict && npm run typecheck && npm run build && npm test && npm pack --dry-run (mcp-audit-0.9.0.tgz) @e8f7743

## Steps

- [x] Bump version to `0.9.0` in `package.json`, `package-lock.json`, and `src/engine.ts` (AC1)
- [x] Sync `README.md` (including Trusted Publishing setup guide and version references), `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` (AC2) verified: verified(cmd): adw roadmap lint --strict (72 lines, 0 warnings) @e8f7743
- [x] Verify `adw roadmap lint --strict`, `typecheck`, `build`, `test`, and `npm pack --dry-run` (AC3)

## Risks

- `adw roadmap lint --strict` enforces canonical heading structure; verify exact exit code `0` after moving `0.9.0` to `Recently Shipped`.

## Out of scope

- Configuring npmjs.com Trusted Publisher credentials on the user's npmjs.com account.

## Notes

Milestone `0.9.0` Phase 2 executed via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-28 14:53 UTC, Codex (review: pass): AC1 and AC2 are satisfied. Version metadata, zero runtime dependencies, release documentation, and Trusted Publisher settings align with the workflow. AC3 relies on the caller’s recorded verification, as requested. No blocking findings. [reviewer: 01a2bd23-a4d7-72a0-a3c1-547487081965] (model: gpt-6.3-astra)
