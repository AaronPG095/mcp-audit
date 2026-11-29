---
title: Plan - Feature: v0.4 Offline Snapshot Comparison
ticket: local://MCPA:MCPA-Plan-v0-4-Offline-Snapshot-Comparison-2026-11
status: planned
priority: 
state: 
due: 
appetite: L
version: 0.4.0
impact: minor
blueprint: docs/architecture/MCPA-Blueprint-v0-4-Local-Audit-Roadmap.md
devTicketKey: MCPA:MCPA-Plan-v0-4-Offline-Snapshot-Comparison-2026-11
agent: Codex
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

- [ ] AC1: `compare <baseline> <current>` reads only the two snapshots and reports added, removed, and changed servers, tools, resources, and prompts in terminal or JSON output. Metadata hashes determine changes. Snapshot timestamps and serialization order do not.
- [ ] AC2: Comparison exits 0 for no drift, 1 for drift, and 2 for invalid input. Malformed snapshots produce a clear diagnostic without exposing file contents. Older snapshots without prompt data are readable and surface incomparable prompt coverage explicitly.
- [ ] AC3: Version metadata and the README describe v0.4.0 and the verified local install and comparison paths. Typecheck, build, tests, and the coverage, remediation, and comparison walkthrough pass locally.

## Steps

- [ ] Read, validate, and compare two existing version 1 snapshots with no dynamic inspection (AC1, AC2).
- [ ] Wire the command, release version, and documentation, then run local regression checks and the release walkthrough (AC1, AC2, AC3).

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
