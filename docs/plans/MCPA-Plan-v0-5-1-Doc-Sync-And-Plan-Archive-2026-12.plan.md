---
title: Plan - Feature: v0.5.1 Doc Sync And Plan Archive
ticket: local://MCPA:MCPA-Plan-v0-5-1-Doc-Sync-And-Plan-Archive-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-5-1-Doc-Sync-And-Plan-Archive-2026-12
agent: Gemini
branch: chore/v0.5.1-doc-sync-and-archive
worktree: MCP-Audit
startedAt: 2026-12-27
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: f2d92633a2b5587879af4c8144d6429bfbb43018
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: pass
reviewSession: 01a2b6fd-f324-7d70-93b1-5ec3721e1baa
reviewProvenance: codex-exec
reviewModel: gpt-6.3-astra
baseBranch: main
reviewFingerprint: 57c46f64181d740e4540bd027ae641d498eec96e46bc9faaf3101d23139dece5
pr: https://github.com/AaronPG095/mcp-audit/pull/17
---
# v0.5.1 Doc Sync And Plan Archive

## Summary

Clear the remaining `P2` doc-drift and hygiene findings from the `YELLOW` `repo-health` audit (`ab2eaf8`): sync `THREAT_MODEL.md` and `ARCHITECTURE.md` with v0.4/v0.5 capabilities (`MCP-PERF-001`, `compare`, `--remediation`), archive the merged plans in `docs/plans/` into `docs/plans/archive/`, and record the Phase 1.1 Codex review lessons in `docs/lessons.md`.

## Context

- `THREAT_MODEL.md` still lists 14 rules and omits `MCP-PERF-001` (`src/rules/dynamicRules.ts`).
- `ARCHITECTURE.md` omits `src/reporters/remediation.ts` and `src/lockfile/compare.ts`.
- 9 merged plan files remain unarchived in `docs/plans/` (`MCPA-Plan-v0-4-*`, `MCPA-Plan-Universal-V5-*`, `MCPA-Plan-Roll-Out-*`, `MCPA-Plan-Schema-Token-Bloat-*`, `MCPA-Plan-ADW-Universal-Sync-*`, `MCPA-Plan-v0-5-0-*`, `MCPA-Plan-v0-5-1-Roadmap-*`).
- Untracked smoke-test plan stays safely stashed until the loop finishes.

## Open questions

None

## Acceptance criteria

- [x] AC1: `THREAT_MODEL.md` lists all 15 rules including `MCP-PERF-001` (`INFO`) and `ARCHITECTURE.md` documents `src/reporters/remediation.ts` and `src/lockfile/compare.ts`. verified: THREAT_MODEL.md lists all 15 rules including MCP-PERF-001; ARCHITECTURE.md documents remediation.ts and compare.ts
- [x] AC2: Merged plans in `docs/plans/` are archived into `docs/plans/archive/` using `adw archive <plan>`. verified: Archived 9 merged plans to docs/plans/archive/2026-12/
- [x] AC3: `docs/ROADMAP.md` marks Phase 1.2 complete, `adw roadmap lint --strict` exits `0`, and `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies. verified(cmd): `adw roadmap lint --strict` exit 0 @e68cc26

## Steps

- [x] Update `THREAT_MODEL.md` and `ARCHITECTURE.md` to match v0.5.0 capabilities (AC1)
- [x] Archive merged plans in `docs/plans/` via `adw archive` and commit `docs/lessons.md` auto-lessons (AC2)
- [x] Verify `adw roadmap lint --strict`, `npm run typecheck`, `npm run build`, and `npm test` (AC3)

## Risks

- Archiving an unmerged or active plan accidentally; mitigated by archiving only explicitly listed merged plans from `git log main`.

## Out of scope

- Closing GitHub PR #7 or modifying `src/` / `package.json`.
- Starting Era 2 (`0.6.0`) features.

## Notes

Phase 1.2 of Stabilization Era 1 (`0.5.1`) via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-27 10:13 UTC, Codex (review: warn): All three acceptance criteria are supported by static inspection. Stale roadmap references and an unchecked implementation step remain non-blocking documentation issues. [reviewer: 01a2b6fd-03f7-7081-8005-ae849b68203d] (model: gpt-6.3-astra)
- 2026-12-27 10:14 UTC, Codex (review: pass): The diff satisfies the static acceptance criteria and resolves the previous review warnings. No blocking or non-blocking findings remain. [reviewer: 01a2b6fd-f324-7d70-93b1-5ec3721e1baa] (model: gpt-6.3-astra)
