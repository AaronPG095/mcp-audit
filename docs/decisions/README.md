# Architecture Decision Records (`mcp-audit`)

This directory stores durable architecture decision records (ADRs) for `mcp-audit`. Create new ADRs with `adw adr "<Topic>"`.

## Recorded Decisions

- **Zero runtime dependencies** — `package.json` `dependencies` remains `{}`; use Node.js 20+ built-ins only (`ARCHITECTURE.md`, `AGENTS.md`).
- **Structural read-only MCP allowlist** — `assertReadOnlyMethod()` in `src/inspect/client.ts` permits only `initialize`, `notifications/initialized`, `tools/list`, `resources/list`, and `prompts/list`, blocking `tools/call`, `resources/read`, and `prompts/get` (`THREAT_MODEL.md`).
- **Universal ADW workflow** — Repo uses `AaronPG095/AI-Dev-Workflow/.github/workflows/reusable-plan-check.yml@main` with zero vendored `dev-workflow` skills (`AGENTS.md`).
