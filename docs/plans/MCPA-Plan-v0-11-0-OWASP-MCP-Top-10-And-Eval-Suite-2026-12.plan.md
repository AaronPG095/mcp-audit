---
title: Plan - Feature: v0.11.0 OWASP MCP Top 10 And Eval Suite
ticket: local://MCPA:MCPA-Plan-v0-11-0-OWASP-MCP-Top-10-And-Eval-Suite-2026-12
status: planned
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-11-0-OWASP-MCP-Top-10-And-Eval-Suite-2026-12
agent: Gemini
---
# v0.11.0 OWASP MCP Top 10 And Eval Suite

## Summary

Implement Era 2 (`0.11.0`): add canonical OWASP MCP Top 10 (`MCP01`–`MCP10`) mapping for all 15 rules in `src/rules/owasp.ts`, attach `owaspMcp` to `Finding` in `src/engine.ts` (emitted across JSON, SARIF `properties.owaspMcp`, and Markdown), add a golden precision/recall eval suite in `test/eval.test.ts`, bump to `0.11.0`, and sync docs/roadmap.

## Context

- `src/types.ts`: `Finding` lacks optional `owaspMcp?: string[]` metadata.
- `src/reporters/sarif.ts` and `src/reporters/markdown.ts`: emit finding details without OWASP MCP tags.
- `src/engine.ts`: `finalizeAuditResult()` is the single place where all findings (active and suppressed) are finalized.

## Open questions

None

## Acceptance criteria

- [ ] AC1: `src/rules/owasp.ts` maps all 15 `MCP-*` rule IDs to OWASP MCP Top 10 tags (`MCP01`–`MCP10`), attached centrally in `src/engine.ts` and emitted in JSON, SARIF (`properties.owaspMcp`), and Markdown outputs.
- [ ] AC2: `test/eval.test.ts` runs a golden precision/recall corpus (poisoned line-jumping/exfil/shadowing/hidden Unicode tools + clean enterprise fixtures) confirming 100% recall, 0 false positives, and complete OWASP coverage.
- [ ] AC3: `package.json`, `package-lock.json`, and `src/version.ts` are bumped to `0.11.0`, `README.md`/`CHANGELOG.md`/`docs/ROADMAP.md` are synced, and `adw roadmap lint --strict`, `typecheck`, `build`, `test`, and `npm pack --dry-run` pass with zero runtime dependencies.

## Steps

- [ ] Add `src/rules/owasp.ts`, `Finding.owaspMcp`, engine enrichment, and SARIF/Markdown reporter tags (AC1)
- [ ] Add golden precision/recall eval suite in `test/eval.test.ts` (AC2)
- [ ] Bump to `0.11.0`, sync docs/roadmap, and verify all checks (AC3)

## Risks

- Making `owaspMcp` optional preserves backwards compatibility with all existing tests and external consumers constructing `Finding` objects.

## Out of scope

- GA contract freeze & `1.0.0` release (`1.0.0`).

## Notes

Era 2 (`0.11.0`) executed via `/adw-loop` with Codex review.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
