# MCPA Product & Release Roadmap

## Current Status

- **Latest shipped:** 0.5.0
- **Active milestone:** 0.5.1

## Active Milestone

### 0.5.1 — Stabilization, CI Parity & Repo Hygiene (Era 1)
- **Status:** In Progress
- **Goal:** Clear both `P1` and the `P2` hygiene/doc-drift findings from the `YELLOW` `repo-health` audit (`ab2eaf8`) and pass a fresh `GREEN` re-audit exit gate before any Era 2 expansion.
- **Done when:** `adw roadmap lint --strict` exits `0`, `action.yml` exposes all `scan` flags, `THREAT_MODEL.md` & `ARCHITECTURE.md` match v0.5.0, merged plans are archived, and a fresh `repo-health` re-audit returns `GREEN`.
- **Depends on:** 0.5.0

#### Phase 1: Roadmap & GitHub Action Parity
- [x] v0.5.1 Roadmap And Action Parity — `docs/plans/archive/2026-12/MCPA-Plan-v0-5-1-Roadmap-And-Action-Parity-2026-12.plan.md`

#### Phase 2: Doc Sync, Plan Archive & GREEN Exit Gate
- [x] v0.5.1 Doc Sync, Plan Archive & GREEN Re-Audit Gate — `docs/plans/MCPA-Plan-v0-5-1-Doc-Sync-And-Plan-Archive-2026-12.plan.md`

## Upcoming Milestones

### 0.6.0 — Policy Packs, Client Parity & Trusted Distribution (Era 2)
- **Status:** Planned
- **Goal:** Add reusable policy presets (`--policy strict-ci | local-dev | <file>`), extend client discovery (Windsurf, Zed, Cline/Roo Code, JetBrains AI), and add OIDC trusted npm publishing.
- **Depends on:** 0.5.1 (`GREEN` re-audit exit gate)
- **Done when:** Policy presets and new client discovery paths pass regression tests and trusted publishing workflow validates on tag.

### 0.7.0 — Modular Rule Engine & Cross-Server Capability Graph (Era 3)
- **Status:** Planned
- **Goal:** Split `src/rules/staticRules.ts` by rule domain and `src/inspect/client.ts` by transport, and upgrade `MCP-PRIV-004` to model multi-server read → transform → exfil chains with optional Mermaid export.
- **Depends on:** 0.6.0
- **Done when:** Domain-split modules preserve full test coverage and cross-server capability graphs render deterministically.

## Recently Shipped

### 0.5.0 — Schema Token Bloat & Workflow Modernization
- **Status:** Shipped
- [x] ADW Universal Sync And Docs — `docs/plans/archive/2026-12/MCPA-Plan-ADW-Universal-Sync-And-Docs-2026-12.plan.md` (PR #14)
- [x] Schema Token Bloat Rule (`MCP-PERF-001`) — `docs/plans/archive/2026-12/MCPA-Plan-Schema-Token-Bloat-Rule-2026-12.plan.md` (PR #13)
- [x] Release closeout — `docs/plans/archive/2026-12/MCPA-Plan-v0-5-0-Release-Closeout-2026-12.plan.md` (PR #15)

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
