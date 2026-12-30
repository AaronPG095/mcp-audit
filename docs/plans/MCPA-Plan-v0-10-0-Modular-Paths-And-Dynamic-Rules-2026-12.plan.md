---
title: Plan - Feature: v0.10.0 Modular Paths And Dynamic Rules
ticket: local://MCPA:MCPA-Plan-v0-10-0-Modular-Paths-And-Dynamic-Rules-2026-12
status: in-progress
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-10-0-Modular-Paths-And-Dynamic-Rules-2026-12
agent: Gemini
branch: refactor/v0.10.0-modular-paths-and-dynamic-rules
worktree: MCP-Audit
startedAt: 2026-12-30
---
# v0.10.0 Modular Paths And Dynamic Rules

## Summary

Implement Era 1 (`0.10.0`) Phase 1: remove triplicated platform candidate definitions in `src/discovery/paths.ts` by parameterizing OS roots (`win32`, `darwin`, `linux`) while keeping identical discovery paths, and split `src/rules/dynamicRules.ts` into `src/rules/dynamic/{helpers,injection,toxic,performance}.ts` behind a thin barrel preserving all existing exports.

## Context

- `src/discovery/paths.ts` (428 lines): repeats the same 12 global client entries three times across `win32`, `darwin`, and `linux`.
- `src/rules/dynamicRules.ts` (410 lines): last monolithic rule file alongside modularized `src/rules/static/*`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `src/discovery/paths.ts` parameterizes OS config roots and emits global candidates from a single shared definition with identical paths across Windows, macOS, and Linux. verified: verified(cmd): npm run typecheck && npm run build && npm test (65/65 pass) @7845540
- [x] AC2: `src/rules/dynamicRules.ts` is a thin barrel re-exporting from `src/rules/dynamic/{helpers,injection,toxic,performance}.ts` with zero behavioral change and all existing exports preserved. verified: verified(cmd): npm run typecheck && npm run build && npm test (65/65 pass) @7845540
- [x] AC3: `adw roadmap lint --strict`, `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies. verified: verified(cmd): adw roadmap lint --strict && npm run typecheck && npm run build && npm test (65/65 pass) @7845540

## Steps

- [x] Parameterize OS roots in `src/discovery/paths.ts` (AC1) verified: verified(cmd): npm run typecheck && npm run build && npm test (65/65 pass) @7845540
- [x] Split `src/rules/dynamicRules.ts` into `src/rules/dynamic/{helpers,injection,toxic,performance}.ts` (AC2)
- [x] Verify `adw roadmap lint --strict`, `typecheck`, `build`, and `test` (AC3)

## Risks

- Subtle OS path differences (e.g., Zed uses `~/.config/zed/settings.json` on macOS rather than `~/Library/Application Support`) are preserved explicitly via `zedConfigRoot`.

## Out of scope

- Distribution hygiene & `v0.10.0` release (`0.10.0-B`).

## Notes

Era 1 (`0.10.0`) Phase 1 executed via `/adw-loop` with Codex review.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
