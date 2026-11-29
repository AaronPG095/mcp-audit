---
title: Plan - Feature: v0.4 Scan Coverage
ticket: local://MCPA:MCPA-Plan-v0-4-Scan-Coverage-2026-11
status: planned
priority: 
state: 
due: 
appetite: M
version: 0.4.0
impact: minor
blueprint: docs/architecture/MCPA-Blueprint-v0-4-Local-Audit-Roadmap.md
devTicketKey: MCPA:MCPA-Plan-v0-4-Scan-Coverage-2026-11
agent: Codex
---
# v0.4 Scan Coverage

## Summary

Make scan coverage visible in terminal and JSON output. Add an opt-in flag that returns an audit failure when no config was successfully scanned.

## Context

See architecture blueprint: `docs/architecture/MCPA-Blueprint-v0-4-Local-Audit-Roadmap.md`

- `src/discovery/loader.ts` omits missing automatic candidates and skips paths that are not files.
- `src/engine.ts` counts enabled servers separately from config errors. The current config count includes entries with errors.
- `src/cli.ts` and `src/reporters/terminal.ts` report a clean run when no findings are present even if no configs were loaded.

## Open questions

None.

## Acceptance criteria

- [ ] AC1: Terminal and JSON show each candidate's path, client, scope, and outcome and inventory the enabled servers in successfully parsed configs. Outcomes distinguish scanned, missing, skipped, and erroneous inputs. Coverage exposes safe metadata and omits raw config values and parser snippets.
- [ ] AC2: `scan --require-config` returns exit code 1 with a clear diagnostic when no config was successfully parsed, including when every discovered config has an error. Existing exit behavior and summary fields remain compatible with v0.3.0.
- [ ] AC3: Repo-only verification covers zero candidates scanned, a directory skipped, an invalid config, and a successfully parsed config with enabled and disabled servers. Typecheck, build, and the full test suite pass locally.

## Steps

- [ ] Record the outcome of each candidate without changing the existing config-loading or rule evaluation contract. Add and render safe coverage metadata (AC1).
- [ ] Wire the opt-in scan gate and document its behavior and exit code (AC2).
- [ ] Verify coverage, gate behavior, and regression cases locally (AC1, AC2, AC3).

## Risks

- Existing automation may depend on the JSON summary and exit code. Keep the new JSON section additive and use an explicit flag for the gate.
- Error messages can quote config text. The coverage section carries a fixed outcome and reason rather than parser exception text.

## Out of scope

- Remediation reports, offline snapshot comparison, package publication, and additional GitHub Actions jobs.
- Changes to MCP configurations or dynamic inspection.

## Notes

Approved scope from the v0.4 proposal:

> An inventory of discovered configs and enabled servers, with skipped files and parse errors visible in terminal and JSON output. Add an opt-in check that fails when zero configs are scanned.
>
> An agent can tell whether a scan found no issues or had no usable input. Existing exit behavior stays the default.

Verification and independent AI review run locally.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
