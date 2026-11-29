---
title: Plan - Feature: v0.4 Offline Snapshot Comparison
ticket: local://MCPA:MCPA-Plan-v0-4-Offline-Snapshot-Comparison-2026-11
status: shipped
priority: 
state: 
due: 
appetite: L
version: 0.4.0
impact: minor
blueprint: docs/architecture/MCPA-Blueprint-v0-4-Local-Audit-Roadmap.md
devTicketKey: MCPA:MCPA-Plan-v0-4-Offline-Snapshot-Comparison-2026-11
agent: Codex
branch: feat/v0.4-offline-snapshot-comparison
worktree: MCP-Audit
startedAt: 2026-11-29
reviewedBy: Codex
reviewVerdict: warn
reviewSession: /root/coverage_review
baseBranch: main
reviewFingerprint: e35f4609e08ea92d9d63df5923b08f08cb8f301417e8bca4f32b32740dd1faf3
pr: https://github.com/AaronPG095/mcp-audit/pull/10
---
# v0.4 Offline Snapshot Comparison

## Summary

Compare two existing MCP Audit lockfiles locally and report metadata drift. Finish the v0.4.0 release after verifying the end-to-end local workflow.

## Context

See architecture blueprint: `docs/architecture/MCPA-Blueprint-v0-4-Local-Audit-Roadmap.md`

- `src/lockfile/lockfile.ts` already produces version 1 snapshots with stable per-item hashes.
- The existing `diff` command inspects live servers. Comparison consumes explicit local files and performs no discovery or inspection.
- Pre-prompt version 1 snapshots omit the prompts map. A missing prompt map represents unavailable coverage, distinct from a captured empty map.

## Open questions

None.

## Acceptance criteria

- [x] AC1: `compare <baseline> <current>` reads only the two snapshots and reports added, removed, and changed servers, tools, resources, and prompts in terminal or JSON output. Metadata hashes determine changes. Snapshot timestamps and serialization order do not. verified(test): Tests verify metadata drift, transport changes, terminal and JSON output, timestamp and order independence.
- [x] AC2: Comparison exits 0 for no drift, 1 for drift, and 2 for invalid input. Malformed snapshots produce a clear diagnostic without exposing file contents. Older snapshots without prompt data are readable and surface incomparable prompt coverage explicitly. verified(test): Tests verify status 0, 1 and 2, omitted raw diagnostics, and missing legacy prompt data.
- [x] AC3: Version metadata and the README describe v0.4.0 and the verified local install and comparison paths. Typecheck, build, tests, and the coverage, remediation, and comparison walkthrough pass locally. verified(cmd): Typecheck, build, 41 tests, clean offline install and build, three-part local walkthrough, and package dry run passed.

## Steps

- [x] Read, validate, and compare two existing version 1 snapshots with no dynamic inspection (AC1, AC2). verified: CLI integration compares saved snapshots without loading config and verifies invalid and legacy input.
- [x] Wire the command, release version, and documentation, then run local regression checks and the release walkthrough (AC1, AC2, AC3). verified: A clean staged export built using npm ci --offline and passed the complete local walkthrough and package dry run.

## Risks

- Older snapshots can lack prompt coverage. Warn when only one comparable server entry has prompt data and avoid speculative prompt changes.
- Lockfiles are input files. Validate their structure, keep error messages content-free, and use safe display labels for resources.

## Out of scope

- Changes to live inspection or MCP configuration, new audit rules, npm publication, and additional hosted workflow jobs.

## Notes

Approved scope from the v0.4 proposal:

> Compare two saved snapshots locally and report added, removed, and changed tools, resources, and prompts.
>
> You can review an update against an approved snapshot without reconnecting to either server during comparison.

Tag v0.4.0 from the merged, locally verified release commit.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-11-29 12:32 UTC, Codex (handoff): Done: Offline comparison and release candidate verified locally.; Next: Review, merge, and tag the verified release.; Open: none; Tree: 8 dirty file(s)
- 2026-11-29 12:33 UTC, Codex (review: warn): Independent review verified local comparison and all 41 tests. README now explains that sanitized resource labels can retain hosts and paths. [reviewer: /root/coverage_review]
