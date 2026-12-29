---
title: Plan - Feature: v0.7.0 Capability Graph And Release
ticket: local://MCPA:MCPA-Plan-v0-7-0-Capability-Graph-And-Release-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-7-0-Capability-Graph-And-Release-2026-12
agent: Gemini
branch: feat/v0.7.0-capability-graph
worktree: MCP-Audit
startedAt: 2026-12-28
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: 2c6340c9e068e16ffde5ebd57ec3b936909177b6
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: warn
reviewModel: gpt-6.3-astra
reviewSession: 01a2bc97-9487-71b2-9910-1fa03a46d469
reviewProvenance: codex-exec
baseBranch: main
reviewFingerprint: d20c3d8edb0c13401e194df18152220610a9167b952538f75f3c8ccc78452adf
pr: https://github.com/AaronPG095/mcp-audit/pull/22
---
# v0.7.0 Capability Graph And Release

## Summary

Implement Era 3 Phase 2 (`0.7.0`): build a deterministic cross-server capability graph (`src/graph/capabilityGraph.ts`) modeling `read` → `transform` → `exfil`/`exec` chains across enabled MCP servers (with optional live inspection data), expose `mcp-audit graph [--format mermaid|json]`, add `test/capabilityGraph.test.ts`, sync docs/roadmap, and bump to `0.7.0`.

## Context

- `src/rules/static/privilege.ts` exports `SENSITIVE_READ_HINT` and `OUTBOUND_OR_EXEC_HINT` for `MCP-PRIV-004`.
- `src/cli.ts` supports `scan`, `lock`, `diff`, and `compare`.
- `package.json`, `package-lock.json`, and `src/engine.ts` (`TOOL_VERSION`) are at `0.6.0`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `src/graph/capabilityGraph.ts` builds a deterministic sorted `CapabilityGraph` (`nodes`, `edges`, `chains`) from `DiscoveredConfig[]` and optional `ServerInspectionResult[]`, detecting multi-server `read` → `exfil`/`exec` chains (and `read` → `transform` → `exfil`/`exec` when transform servers exist). verified(cmd): `npm test` exit 0 @f731efa
- [x] AC2: `renderCapabilityGraphMermaid` outputs valid deterministic Mermaid `flowchart LR` markup with sanitized node IDs and labels, and `mcp-audit graph [--format mermaid|json]` emits the graph cleanly. verified(cmd): `npm test` exit 0 @f731efa
- [x] AC3: `test/capabilityGraph.test.ts` verifies deterministic ordering, chain detection, clean single-capability configs (0 chains), Mermaid output, and CLI `graph` command; `package.json`, `package-lock.json`, `TOOL_VERSION`, `CHANGELOG.md`, `ARCHITECTURE.md`, and `docs/ROADMAP.md` reflect `0.7.0`, and `npm run typecheck`, `npm run build`, `npm test`, and `npm pack --dry-run` pass with zero runtime dependencies. verified(cmd): `npm test` exit 0 @f731efa

## Steps

- [x] Create `src/graph/capabilityGraph.ts` with deterministic graph builder and Mermaid renderer (AC1, AC2)
- [x] Add `graph` command to `src/cli.ts` and add `test/capabilityGraph.test.ts` (AC2, AC3)
- [x] Bump to `0.7.0`, sync `CHANGELOG.md`, `ARCHITECTURE.md`, and `docs/ROADMAP.md`, and verify `typecheck`, `build`, `test`, and `npm pack --dry-run` (AC3)

## Risks

- Server names with spaces, quotes, or punctuation could break Mermaid syntax; mitigated by deterministic alphanumeric node IDs (`srv_0`, `srv_1`, ...) and escaping quotes/brackets in labels.

## Out of scope

- JetBrains AI Assistant XML discovery and `0.8.0` policy presets (next milestone `0.8.0`).

## Notes

Era 3 (`0.7.0`) Phase 2 executed via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-28 12:13 UTC, Codex (review: block): Preserve both sink capabilities, add regression coverage, and refresh verification evidence against the implemented revision. (model: gpt-6.3-astra)
- 2026-12-28 12:15 UTC, Codex (review: block): The dual-capability fix is correct, but verification evidence still predates the implementation. (model: gpt-6.3-astra)
- 2026-12-28 12:17 UTC, Codex (review: block): The dual-capability fix and verification revision are correct. Surface configuration failures before reporting successful graph generation. (model: gpt-6.3-astra)
- 2026-12-28 12:18 UTC, Codex (review: block): Surface failed inspections when generating live capability graphs and refresh verification evidence against the latest implementation. (model: gpt-6.3-astra)
- 2026-12-28 12:20 UTC, Codex (review: warn): The implementation satisfies the core acceptance criteria and resolves the previous inspection-error blocker. Two non-blocking test coverage gaps remain. [reviewer: 01a2bc97-9487-71b2-9910-1fa03a46d469] (model: gpt-6.3-astra)
