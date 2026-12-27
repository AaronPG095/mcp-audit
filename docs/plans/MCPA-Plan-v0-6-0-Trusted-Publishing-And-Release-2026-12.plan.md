---
title: Plan - Feature: v0.6.0 Trusted Publishing And Release
ticket: local://MCPA:MCPA-Plan-v0-6-0-Trusted-Publishing-And-Release-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-6-0-Trusted-Publishing-And-Release-2026-12
agent: Gemini
branch: feat/v0.6.0-trusted-publishing-release
worktree: MCP-Audit
startedAt: 2026-12-27
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: 02d0b1540ef74516275ff3f570953f26a8e20a5d
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: pass
reviewModel: gpt-6.3-astra
reviewSession: 01a2b863-68a8-7391-87ce-95b37b49cefb
reviewProvenance: codex-exec
baseBranch: main
reviewFingerprint: 52ea8523d6edcde2aed5a8c17d01316b0a0e680306a63dbcdf907c569eb249c7
pr: https://github.com/AaronPG095/mcp-audit/pull/20
---
# v0.6.0 Trusted Publishing And Release

## Summary

Complete Era 2 (`0.6.0`): add an OIDC trusted npm publishing workflow (`.github/workflows/release.yml` triggered on `v*` tags), update `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` for `0.6.0` (including promoting `0.6.0` → `Recently Shipped` and `0.7.0` → `Active Milestone`), bump `package.json` & `src/engine.ts` (`TOOL_VERSION`) to `0.6.0`, and verify packaging.

## Context

- Phase 2.1 (PR #18: `--policy` presets) and Phase 2.2 (PR #19: Windsurf, Zed, Cline, Roo Code discovery + `context_servers`) are merged into `main`.
- `package.json` and `src/engine.ts` (`TOOL_VERSION`) are at `0.5.0`.
- Existing `.github/workflows/ci.yml` runs `npm ci`, `typecheck`, `build`, and `test` on `ubuntu-latest` and `windows-latest`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `.github/workflows/release.yml` triggers on `v*` tags with least-privilege permissions (`contents: read`, `id-token: write`), runs `npm ci`, `typecheck`, `build`, `test`, and `npm publish --provenance --access public`. verified: .github/workflows/release.yml triggers on v* tags with id-token: write, contents: read, and npm publish --provenance --access public
- [x] AC2: `package.json` and `src/engine.ts` (`TOOL_VERSION`) are bumped to `0.6.0` with `dependencies: {}`. verified(cmd): `npm run typecheck` exit 0 @07a2de0
- [x] AC3: `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` reflect `0.6.0` (policy presets, extended client discovery, trusted publishing) and `adw roadmap lint --strict` exits `0`. verified(cmd): `adw roadmap lint --strict` exit 0 @07a2de0
- [x] AC4: `npm run typecheck`, `npm run build`, `npm test`, and `npm pack --dry-run` (`mcp-audit-0.6.0.tgz`) pass. verified(cmd): `npm test` exit 0 @07a2de0

## Steps

- [x] Create `.github/workflows/release.yml` for OIDC trusted npm publishing (AC1)
- [x] Bump `package.json` and `src/engine.ts` to `0.6.0` and sync `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` (AC2, AC3)
- [x] Verify `adw roadmap lint --strict`, `npm run typecheck`, `npm run build`, `npm test`, and `npm pack --dry-run` (AC4)

## Risks

- Running `npm publish` without configuring Trusted Publishing on npmjs.com would fail on the tag push; `.github/workflows/release.yml` is cleanly scoped to `environment: npm` and documented in `README.md`.
- Untracked smoke-test plan stays safely stashed until the loop ends.

## Out of scope

- Implementing Era 3 (`0.7.0`) features.
- Publishing directly to npm from the local workstation.

## Notes

Era 2 (`0.6.0`) Phase 2.3 executed via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-27 16:41 UTC, Codex (review: block): The release workflow cannot authenticate through OIDC with the bundled npm version. Complete the missing documentation and upgrade npm before release. (model: gpt-6.3-astra)
- 2026-12-27 16:42 UTC, Codex (review: block): The OIDC workflow correction resolves the previous authentication blocker. Complete the release documentation and update stale version references to satisfy AC3. (model: gpt-6.3-astra)
- 2026-12-27 16:43 UTC, Codex (review: block): The OIDC workflow and package version bump satisfy AC1–AC2. Complete the release documentation and correct stale README versions to satisfy AC3. (model: gpt-6.3-astra)
- 2026-12-27 16:44 UTC, Codex (review: pass): AC1–AC3 are satisfied by static inspection, including the previous OIDC and documentation blockers. AC4 is consistent with the changes, with execution verification left to the caller. [reviewer: 01a2b863-68a8-7391-87ce-95b37b49cefb] (model: gpt-6.3-astra)
