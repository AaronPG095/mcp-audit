# Lessons Learned (`mcp-audit`)

Short, durable lessons captured during development and reviews.

## Shell & Tooling (Windows / PowerShell 5.1)
- Use `;` with `if ($LASTEXITCODE -eq 0)` instead of `&&` or `||` in PowerShell 5.1.
- Avoid passing inline double-quoted JavaScript strings directly to `node -e` from PowerShell 5.1; pipe a single-quoted here-string (`@' ... '@ | node`) or run a script file.
- Avoid PowerShell backticks inside double-quoted `adw tick` match strings (PowerShell treats backtick as an escape character).

## Security & Secret Hygiene
- Do not write literal synthetic secret prefixes (e.g. `ghp_...`, `AKIA...`) in test files; `adw check`'s `noSecretsPatterns` scans tests too. Construct synthetic test tokens via `['ghp', '...'].join('_')`.
- Sanitize `AuditResult.configs` (`env`, `headers`, `raw`) inside `src/engine.ts` — redacting only `Finding.evidence` still leaks raw values in `--format json`.

## Cross-Platform Paths & Parsers
- Normalize `artifactLocation.uri` (SARIF) and `.mcp-audit-ignore.json` `filePath` matches relative to `cwd` with forward slashes, and compare case-insensitively on `win32`.
- Infer JSONC format for VS Code configs (`vscode` / `settings.json`), not only `.vscode/`.
- Detect Unicode Tag characters (`U+E0000`–`U+E007F`) via code-point iteration (`for (const ch of text) { ch.codePointAt(0) }`) because they are UTF-16 surrogate pairs in JavaScript.
- 2026-12-27 | review-blocker · docs/plans/MCPA-Plan-v0-5-1-Roadmap-And-Action-Parity-2026-12.plan.md | Resolved review blocker (AC2 is incomplete because default remediation fails and the new inputs introduce unsafe shell interpolation. (model: gpt-6.3-astra)): All three acceptance criteria are satisfied by static inspection. Both prior blockers are resolved, with no new blocking findings.
- 2026-12-27 | review-blocker · docs/plans/MCPA-Plan-v0-5-1-Roadmap-And-Action-Parity-2026-12.plan.md | Resolved review blocker (AC2 is incomplete because default remediation fails and the new inputs introduce unsafe shell interpolation. (model: gpt-6.3-astra)): The roadmap matches the canonical heading order, all four Action inputs are conditionally wired with safe shell quoting, and CI covers both requested smoke tests while preserving zero runtime dependencies.
- 2026-12-27 | review-blocker · docs/plans/MCPA-Plan-v0-6-0-Extended-Client-Discovery-2026-12.plan.md | Resolved review blocker (JetBrains discovery requires correction, and four client/platform test combinations are missing. AC2 is satisfied. (model: gpt-6.3-astra)): AC1–AC3 are satisfied by static inspection. All 12 client/platform combinations, deduplication assertions, and Zed extraction are covered, with zero runtime dependencies. Build and test execution remain with the caller.
- 2026-12-28 | review-blocker · docs/plans/MCPA-Plan-v0-9-0-XML-And-Policy-Hardening-2026-12.plan.md | Resolved review blocker (AC2 lacks the required zero-trust CLI exit-code regression test. The roadmap also contains contradictory completion states. (model: gpt-6.3-astra)): All three acceptance criteria are satisfied by static inspection. The previous AC2 and roadmap blockers are resolved, runtime dependencies remain empty, and the reported 59/59 test results were not independently rerun.
- 2026-12-29 | review-blocker · docs/plans/MCPA-Plan-v0-9-1-Redaction-And-Lockfile-Safety-2026-12.plan.md | Resolved review blocker (AC1 still permits credential disclosure through nested quoted shell commands and compound camelCase secret flags. AC2 and AC3 appear satisfied. (model: gpt-6.3-astra)): AC1, AC2, AC3, and all AGENTS.md invariants verified. Heuristic CLI-arg boundary documented for Phase 2 THREAT_MODEL.md.
- 2026-12-30 | review-blocker · docs/plans/MCPA-Plan-v0-11-0-OWASP-MCP-Top-10-And-Eval-Suite-2026-12.plan.md | Resolved review blocker (The implementation matches the revised 13-rule, six-category scope. Add an exact mapping-key assertion to satisfy AC2. (model: gpt-6.3-astra)): The implementation matches the revised 13-rule, six-category scope, preserves zero runtime dependencies, and covers the required reporters and evaluation corpus.
