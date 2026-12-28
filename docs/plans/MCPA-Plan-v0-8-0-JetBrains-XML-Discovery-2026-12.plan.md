---
title: Plan - Feature: v0.8.0 JetBrains XML Discovery
ticket: local://MCPA:MCPA-Plan-v0-8-0-JetBrains-XML-Discovery-2026-12
status: shipped
priority: 
state: 
due: 
appetite: 
version: 
impact: 
devTicketKey: MCPA:MCPA-Plan-v0-8-0-JetBrains-XML-Discovery-2026-12
agent: Gemini
branch: feat/v0.8.0-jetbrains-xml-discovery
worktree: MCP-Audit
startedAt: 2026-12-28
reviewRole: reviewer
reviewAdapter: codex-exec
reviewRevision: a90d1e3a610899f090dc20f18bc22f312506cfbf
reviewRequestedModel: gpt-6.3-astra
reviewRequestedReasoning: medium
reviewObservedModel: null
reviewObservedReasoning: null
reviewObservedStatus: unavailable
reviewObservedSource: codex-exec
reviewedBy: Codex
reviewVerdict: warn
reviewModel: gpt-6.3-astra
reviewSession: 01a2bc9f-f2fd-7960-83c1-0a157f4aef29
reviewProvenance: codex-exec
baseBranch: main
reviewFingerprint: 15c906f653c1b6b1b999a1adba8e6af5d796ffb52fb97fa07ea90638554e715d
pr: https://github.com/AaronPG095/mcp-audit/pull/23
---
# v0.8.0 JetBrains XML Discovery

## Summary

Implement `0.8.0` Phase 1: add a minimal, zero-dependency XML reader (`src/parsers/xml.ts`) tailored for JetBrains AI Assistant `options/llm.mcpServers.xml` files, add `'jetbrains'` to `ClientKind` and `'xml'` to `ConfigFormat`, discover JetBrains IDE config directories across Windows, macOS, and Linux in `src/discovery/paths.ts`, and support XML loading in `src/discovery/loader.ts`.

## Context

- `src/types.ts`: `ConfigFormat = 'json' | 'jsonc' | 'toml'`.
- `src/discovery/paths.ts`: discovers JSON/JSONC/TOML configs; JetBrains AI Assistant stores MCP configs in versioned `JetBrains/<Product><Version>/options/llm.mcpServers.xml`.
- `src/discovery/loader.ts`: dispatches parsing by `candidate.format`.

## Open questions

None

## Acceptance criteria

- [x] AC1: `src/parsers/xml.ts` parses JetBrains `llm.mcpServers.xml` `<component>`/`<option>`/`<entry>`/`<map>`/`<list>` structures into normalized `{ mcpServers: { ... } }` records with zero runtime dependencies and safe XML entity unescaping. verified: verified(cmd): npm run typecheck && npm run build && npm test (58/58 pass) @29f492b
- [x] AC2: `ConfigFormat` includes `'xml'`, `ClientKind` includes `'jetbrains'`, `src/discovery/paths.ts` discovers existing JetBrains `<base>/options/llm.mcpServers.xml` files across Windows/macOS/Linux (and infers `xml` / `jetbrains` for `--config`), and `src/discovery/loader.ts` loads them read-only. verified: verified(cmd): npm run typecheck && npm run build && npm test (58/58 pass) @29f492b
- [x] AC3: `test/xml.test.ts` tests clean & malicious JetBrains XML fixtures (including secret redaction) and `npm run typecheck`, `npm run build`, and `npm test` pass with zero runtime dependencies. verified: verified(cmd): npm run typecheck && npm run build && npm test (58/58 pass) @29f492b

## Steps

- [x] Create `src/parsers/xml.ts` and extend `src/types.ts` with `'xml'` and `'jetbrains'` (AC1, AC2)
- [x] Wire JetBrains XML discovery and loading in `src/discovery/paths.ts` and `src/discovery/loader.ts` (AC2)
- [x] Add `test/xml.test.ts` and verify `typecheck`, `build`, and `test` (AC3)

## Risks

- Malformed XML or unescaped entities (`&amp;`, `&lt;`, `&quot;`, `&apos;`) could corrupt arguments or crash; handled by safe entity decoding and returning `parseError` in `loader.ts`.
- Avoid literal secret prefixes in `test/xml.test.ts`; construct synthetic tokens via `.join('_')`.

## Out of scope

- Expanding policy presets and `0.8.0` release closeout (Phase 2).

## Notes

Milestone `0.8.0` Phase 1 executed via `/adw-loop with codex`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
- 2026-12-28 12:25 UTC, Codex (review: block): Cross-platform discovery tests will fail on Ubuntu CI. XML character-reference validation also needs tightening. (model: gpt-6.3-astra)
- 2026-12-28 12:27 UTC, Codex (review: warn): The previous blocking findings are addressed. Malformed entity handling remains a non-blocking parser correctness issue. [reviewer: 01a2bc9e-0743-74d3-93ee-f8e5dc94b3ef] (model: gpt-6.3-astra)
- 2026-12-28 12:29 UTC, Codex (review: warn): The implementation substantially satisfies all three acceptance criteria. Malformed XML attribute validation remains a non-blocking correctness issue. [reviewer: 01a2bc9f-f2fd-7960-83c1-0a157f4aef29] (model: gpt-6.3-astra)
