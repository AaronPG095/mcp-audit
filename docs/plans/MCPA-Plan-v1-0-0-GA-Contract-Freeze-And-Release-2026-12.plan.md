---
title: Plan - Feature: v1.0.0 GA Contract Freeze And Release
ticket: local://MCPA:MCPA-Plan-v1-0-0-GA-Contract-Freeze-And-Release-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v1-0-0-GA-Contract-Freeze-And-Release-2026-12
agent: Gemini
---
# v1.0.0 GA Contract Freeze And Release

## Summary

Complete Era 3 (`1.0.0` GA): add explicit contract freeze tests (`test/contract.test.ts`) locking down CLI commands/flags, exit codes (`0`/`1`/`2`), `AuditResult` JSON schema, SARIF v2.1.0 schema, and `AuditLockfile` v1 shape; bump `package.json`, `package-lock.json`, and `src/version.ts` to `1.0.0`; sync `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` (marking `1.0.0` shipped).

## Context

- Era 1 (`0.10.0`, PR #30/#31) modularized `paths.ts` and `dynamicRules.ts` and prepared distribution hygiene.
- Era 2 (`0.11.0`, PR #32) added OWASP MCP Top 10 mapping (`MCP01`–`MCP06`) and the golden eval suite.

## Open questions

None

## Acceptance criteria

- [ ] AC1: `test/contract.test.ts` locks down `mcp-audit --version` (`1.0.0`), CLI help commands/flags, exit codes (`0`/`1`/`2`), `AuditResult` JSON keys, SARIF v2.1.0 top-level shape, and `lockfileVersion: 1`.
- [ ] AC2: `package.json`, `package-lock.json`, and `src/version.ts` are bumped to `1.0.0` with zero runtime dependencies; `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` are synced with `1.0.0` shipped and `- None currently active.`.
- [ ] AC3: `adw roadmap lint --strict`, `npm run typecheck`, `npm run build`, `npm test`, and `npm pack --dry-run` (`mcp-audit-1.0.0.tgz`) all pass.

## Steps

- [ ] Add `test/contract.test.ts` freezing CLI, JSON, SARIF, and lockfile v1 contracts (AC1)
- [ ] Bump version to `1.0.0` and sync `README.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, and `docs/ROADMAP.md` (AC2)
- [ ] Verify `adw roadmap lint --strict`, `typecheck`, `build`, `test`, and `npm pack --dry-run` (AC3)

## Risks

- Updating `TOOL_VERSION` must keep `package.json`, `package-lock.json`, and `src/version.ts` synchronized; `test/contract.test.ts` asserts `--version` matches `package.json`.

## Out of scope

- Post-1.0.0 feature expansion and manual npmjs.com Trusted Publisher setup.

## Notes

Era 3 (`1.0.0` GA) executed via `/adw-loop` with Codex review.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
