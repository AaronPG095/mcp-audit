---
title: Plan - Feature: ADW Universal Sync And Docs
ticket: local://MCPA:MCPA-Plan-ADW-Universal-Sync-And-Docs-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-ADW-Universal-Sync-And-Docs-2026-12
agent: Gemini
branch: chore/adw-v8-workflow-and-docs
worktree: MCP-Audit-adw-sync
startedAt: 2026-12-27
reviewedBy: Other
reviewVerdict: pass
reviewSession: research-subagent
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: 81574a7d8739909a65e8c04573f1fa35409d3f9ab4cfc2c5f1a7b042c25e42ea
pr: https://github.com/AaronPG095/mcp-audit/pull/14
---
# ADW Universal Sync And Docs

## Summary

Synchronize `MCP-Audit` with the latest universal `AI-Dev-Workflow` setup (removing the 2 remaining vendored `dev-workflow` skill directories and installing the pre-push hook), archive merged plans on `main`, and add the canonical ADW documentation (`docs/ROADMAP.md`, `docs/lessons.md`, `docs/decisions/README.md`, `CHANGELOG.md`).

## Context

- `MCP-Audit` `main` (`efea55c`) already uses universal `reusable-plan-check.yml@main` and current `AGENTS.md`.
- `node scripts/sync.mjs <repo> --universal --check --ensure-invariants` flags 2 legacy vendored directories: `.agents/skills/dev-workflow` and `.claude/skills/dev-workflow`.
- `adw doctor` shows `Pre-push: not installed`.
- Missing canonical ADW docs: `docs/ROADMAP.md`, `docs/lessons.md`, `docs/decisions/README.md`, `CHANGELOG.md`.
- Main checkout is on `feat/schema-token-bloat` (open PR #13) with 1 untracked file; all work runs in isolated worktree `C:\Users\Aaron\Desktop\CODING\MCP-Audit-adw-sync`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `node scripts/sync.mjs C:\Users\Aaron\Desktop\CODING\MCP-Audit-adw-sync --universal --check --ensure-invariants` reports 0 drifted/missing/vendored files. verified: node scripts/sync.mjs --universal --check --ensure-invariants reported Workflow bundle is up to date.
- [x] AC2: `docs/ROADMAP.md`, `docs/lessons.md`, `docs/decisions/README.md`, and `CHANGELOG.md` exist and `adw roadmap` exits `0` displaying active milestone `0.5.0`. verified(cmd): `adw roadmap` exit 0 @9b24a82
- [x] AC3: `adw hook install` completes and `adw doctor` reports `Pre-push: installed`, `Workflow: universal`, and `Invariants: 1/1 passed`. verified(cmd): `adw doctor` exit 0 @9b24a82
- [x] AC4: `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies. verified(cmd): `npm test` exit 0 @9b24a82

## Steps

- [x] Run universal ADW sync (`--universal --ensure-invariants`), verify 0 drift, and run `adw archive` (AC1)
- [x] Create `docs/ROADMAP.md`, `docs/lessons.md`, `docs/decisions/README.md`, and `CHANGELOG.md`, and verify `adw roadmap` (AC2)
- [x] Install pre-push hook (`adw hook install`), run `npm ci`, `npm run typecheck`, `npm run build`, `npm test`, and verify `adw doctor` (AC3, AC4)

## Risks

- `sync.mjs --universal` might overwrite repo-specific invariants in `AGENTS.md`; mitigated by reviewing `git diff` immediately after sync and passing `--ensure-invariants`.
- Fresh worktree lacks `node_modules`; mitigated by running `npm ci` before verification.

## Out of scope

- Modifying `feat/schema-token-bloat` (open PR #13) or `docs/plans/MCPA-Plan-Local-v0-3-Action-Smoke-Test-2026-11.plan.md` in the main checkout.
- Modifying `src/` or `package.json`.

## Notes

Approved plan:
> Update `MCP-Audit` to the latest `AI-Dev-Workflow` universal setup and add all canonical ADW documentation (`docs/ROADMAP.md`, `docs/lessons.md`, `docs/decisions/README.md`, `CHANGELOG.md`), working in an isolated worktree off `main` so `feat/schema-token-bloat` and the untracked file stay untouched.
> 1. Isolated worktree off `main`, `adw new`, `adw create --agent Gemini`, commit plan, `adw start`.
> 2. Run `sync.mjs --universal --ensure-invariants` (removing the 2 vendored `dev-workflow` dirs) and `adw archive`.
> 3. Add `docs/ROADMAP.md`, `docs/lessons.md`, `docs/decisions/README.md`, `CHANGELOG.md`.
> 4. Install pre-push hook (`adw hook install`) and verify `typecheck`, `build`, `test`, `adw doctor`.
> 5. `adw pack --test`, independent review, `adw check`, PR, merge, and remove temp worktree.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-27 09:45 UTC, Other (review: pass): Independent review passed: only workflow/doc files changed, vendored skills removed, ROADMAP/lessons/decisions/CHANGELOG accurate, zero runtime deps and all checks pass. [reviewer: research-subagent]
- 2026-12-27 09:46 UTC, Other (review: pass): Independent re-review passed: docs/ROADMAP.md checkbox updated for completed plan with no unintended changes. [reviewer: research-subagent]
