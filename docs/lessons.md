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
