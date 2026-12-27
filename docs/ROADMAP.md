# MCPA Product & Release Roadmap

## Current Status

- **Latest shipped:** 0.4.0
- **Active milestone:** 0.5.0

## Active Milestone

### 0.5.0 — Schema Token Bloat & Workflow Modernization
- **Status:** In Progress
- **Goal:** Add schema token-bloat detection (`MCP-PERF-001`) and bring `MCP-Audit` onto the latest universal `AI-Dev-Workflow` setup with canonical documentation.
- **Done when:** `MCP-PERF-001` PR #13 merges, universal workflow drift is `0`, `adw roadmap` / `adw doctor` pass, and release closeout completes.
- **Depends on:** 0.4.0

#### Phase 1: Workflow & Schema Footprint
- [x] ADW Universal Sync And Docs — `docs/plans/MCPA-Plan-ADW-Universal-Sync-And-Docs-2026-12.plan.md`
- [ ] Schema Token Bloat Rule (`MCP-PERF-001`) — `docs/plans/MCPA-Plan-Schema-Token-Bloat-Rule-2026-12.plan.md`
- [ ] Release closeout (`adw release closeout 0.5.0`)

## Upcoming Milestones

### 0.6.0 — Policy Packs & Extended Client Coverage
- **Status:** Planned
- **Goal:** Add reusable policy/preset profiles and expand discovery for newly emerging MCP clients.
- **Depends on:** 0.5.0
- **Done when:** Preset profiles load from config/CLI flags with regression tests covering clean and malicious fixtures.

## Recently Shipped

### 0.4.0 — Local Audit, Remediation Reports & Offline Snapshot Comparison
- **Status:** Shipped
- Expanded local scan coverage, added remediation reports, and added offline snapshot comparison (PR #8, PR #9, PR #10).

### 0.3.0 — Baseline Suppressions, `prompts/list` Inspection & Markdown Reporter
- **Status:** Shipped
- Added scoped/expiring `.mcp-audit-ignore.json` suppressions (PR #4), read-only `prompts/list` inspection and prompt drift (PR #5), and GFM `--format markdown` output (PR #6).

### 0.2.0 — Read-Only Dynamic Inspector, SARIF v2.1.0 & GitHub Action
- **Status:** Shipped
- Added read-only stdio/HTTP dynamic inspection, `MCP-INJ-001..004`, canonical SHA-256 lockfile drift (`lock`/`diff`), SARIF v2.1.0 reporter, composite GitHub Action (`action.yml`), and `THREAT_MODEL.md` (PR #1, PR #2, PR #3).

## Backlog (Unassigned)

- [ ] Evaluate optional `npm publish` automation via GitHub Releases trusted publishing.
- [ ] Add preset policy profiles (strict CI vs. local dev).

## Standing Principles

- **Zero runtime dependencies:** `package.json` `dependencies` must remain `{}`.
- **Strictly read-only:** Never modify user or repository MCP configuration files; never invoke `tools/call`, `resources/read`, or `prompts/get`.
- **Mandatory secret redaction:** Any secret detected by `MCP-SEC-001` must be redacted via `redactSecret()` before leaving the rule engine.
- **Universal ADW workflow:** All non-trivial changes follow the 6-step `adw` process with independent review (`allowSelfReview: false`).
