---
title: Plan - Feature: Schema Token Bloat Rule
ticket: local://MCPA:MCPA-Plan-Schema-Token-Bloat-Rule-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-Schema-Token-Bloat-Rule-2026-12
agent: Gemini
branch: feat/schema-token-bloat
worktree: MCP-Audit
startedAt: 2026-12-15
reviewedBy: Gemini
reviewVerdict: pass
reviewSession: 05580876-ccc3-411c-8401-4d4c789fe0e0
reviewProvenance: session-id
baseBranch: main
reviewFingerprint: ec2165ccb12c67062ed7700538898900d711abbfd7a195725b1857388722a0fe
pr: https://github.com/AaronPG095/mcp-audit/pull/13
---
# Schema Token Bloat Rule

## Summary

Add `MCP-PERF-001` (`INFO`) and `estimatedSchemaTokens` to `mcp-audit` dynamic inspection (`scan --inspect`) so bloated MCP servers (>15 tools or >2,500 estimated schema tokens) are flagged with remediation pointing to `contextplane proxy --code-mode`.

## Context

- `src/types.ts`: `ServerInspectionResult` holds inspected `tools`, `resources`, and `prompts`.
- `src/rules/dynamicRules.ts`: exports `DYNAMIC_INSPECTION_RULES` evaluated during `scan --inspect`.
- `src/inspect/client.ts`: builds `ServerInspectionResult` for stdio and HTTP/SSE servers.
- `src/reporters/terminal.ts` & `src/reporters/markdown.ts`: format inspection summaries.
- Zero runtime dependencies (`package.json` `dependencies` must remain `{}`).

## Open questions

None

## Acceptance criteria

- [x] AC1: `ServerInspectionResult` includes `estimatedSchemaTokens` computed deterministically via `estimateToolSchemaTokens(tools)` (`Math.ceil(JSON.stringify(tools).length / 4)`, `0` when empty). verified: npm test (43/43 pass)
- [x] AC2: `MCP-PERF-001` (`INFO`) triggers when an `ok` inspection has `> 15` tools or `> 2500` estimated schema tokens, recommending `contextplane proxy --code-mode`. verified: npm test (43/43 pass)
- [x] AC3: Terminal and Markdown reporters display per-server tool count and estimated schema tokens when `inspections` are present. verified: npm test (43/43 pass)
- [x] AC4: `README.md` documents `MCP-PERF-001` in the Rule Catalog, and `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies. verified: typecheck, build, 43/43 tests pass, 0 deps

## Steps

- [x] Add `estimatedSchemaTokens?: number` to `ServerInspectionResult` in `src/types.ts` (AC1) verified: src/types.ts updated
- [x] Implement `estimateToolSchemaTokens` and `ruleSchemaTokenBloat` (`MCP-PERF-001`) in `src/rules/dynamicRules.ts` and attach `estimatedSchemaTokens` in `src/inspect/client.ts` (AC1, AC2) verified: dynamicRules.ts and client.ts updated
- [x] Render tool count and estimated schema tokens in `src/reporters/terminal.ts` and `src/reporters/markdown.ts` (AC3) verified: terminal.ts and markdown.ts updated
- [x] Update `README.md` Rule Catalog and add unit tests in `test/rules.test.ts`, `test/inspect.test.ts`, and `test/markdown.test.ts` (AC4) verified: README.md and tests updated

## Risks

- Changing terminal/markdown output could break existing snapshot-like assertions in tests; mitigated by running `npm test` and keeping output additive.

## Out of scope

- Modifying user or repository MCP configs; `mcp-audit` remains strictly read-only.
- Exact BPE tokenizer dependencies (`tiktoken`), which would violate the zero-dependency invariant.

## Notes

Approved plan: PR 1 of 4 (`MCP-Audit` Schema Token Bloat Rule `MCP-PERF-001`) as part of the Code Mode cross-repo rollout.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-15 08:34 UTC, Gemini (review: pass): Independent review passed: zero deps, strictly read-only, MCP-PERF-001 + reporters + 43/43 tests pass. [reviewer: 05580876-ccc3-411c-8401-4d4c789fe0e0]
