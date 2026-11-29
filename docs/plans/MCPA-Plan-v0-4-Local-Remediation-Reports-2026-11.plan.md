---
title: Plan - Feature: v0.4 Local Remediation Reports
ticket: local://MCPA:MCPA-Plan-v0-4-Local-Remediation-Reports-2026-11
status: planned
priority: 
state: 
due: 
appetite: M
version: 0.4.0
impact: minor
blueprint: docs/architecture/MCPA-Blueprint-v0-4-Local-Audit-Roadmap.md
devTicketKey: MCPA:MCPA-Plan-v0-4-Local-Remediation-Reports-2026-11
agent: Codex
---
# v0.4 Local Remediation Reports

## Summary

Add a focused remediation report for a developer or local AI agent. Include the affected config and server, rule, severity, reason, and editable guidance without including loaded config bodies, inspection contents, or raw evidence.

## Context

See architecture blueprint: `docs/architecture/MCPA-Blueprint-v0-4-Local-Audit-Roadmap.md`

- Existing Markdown combines findings with evidence. Existing JSON also exports audit internals needed by current consumers.
- Rule titles and remediation already provide the core guidance. Two existing rules interpolate input into their remediation text and need fixed guidance for the new output.

## Open questions

None.

## Acceptance criteria

- [ ] AC1: `scan --remediation` produces Markdown by default and `scan --remediation --format json` emits a versioned, findings-only JSON document. Both identify the affected config and server, report why the rule fired, and give a suggested action.
- [ ] AC2: Remediation output excludes raw config values, inspection contents, and free-form evidence. Suppressed findings stay out of the worklist, and coverage and suppression counts remain visible. Existing formats and exit thresholds remain available.
- [ ] AC3: Local tests cover both formats, empty and suppressed worklists, exclusion of a synthetic raw value, and existing exit behavior. Typecheck, build, and the full suite pass locally.

## Steps

- [ ] Build the reduced report from existing findings and coverage, render JSON and Markdown, and retain fixed guidance where existing remediation can contain input values (AC1, AC2).
- [ ] Wire and document the CLI path and verify output boundaries and exit codes locally (AC1, AC2, AC3).

## Risks

- Input values may contain credentials or untrusted instructions. Explicitly select fields, use rule titles as the reason, and exclude raw messages and evidence.
- An empty findings list can still mean no config was examined. Report scanned config count and give missing coverage its own text in Markdown.

## Out of scope

- Automatic config edits, new rules, new Actions jobs, and changes to existing report formats.

## Notes

Approved scope from the v0.4 proposal:

> A local Markdown and JSON report with the affected server and config location, the reason it was flagged, and a concrete fix to review.
>
> An agent can propose a targeted edit from the redacted report. MCP Audit leaves the config untouched.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
