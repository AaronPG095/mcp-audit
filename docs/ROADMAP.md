# MCPA Product & Release Roadmap

## Current Status

- **Latest shipped:** 0.9.1
- **Active milestone:** 0.10.0

## Active Milestone

### 0.10.0 — Modularity & Distribution Hygiene (Era 1)
- **Status:** In Progress
- **Goal:** Eliminate the last two 400+ line monolithic source files (`paths.ts`, `dynamicRules.ts`) and modernize CI/release distribution hygiene with zero runtime dependencies.
- **Depends on:** 0.9.1
- **Done when:** Modularized paths and dynamic rules pass all tests, CI workflows are updated off deprecated Node 20 defaults, and `v0.10.0` is released.

#### Phase 1: Modular Paths & Dynamic Rules
- [x] v0.10.0 Modular Paths And Dynamic Rules — `docs/plans/MCPA-Plan-v0-10-0-Modular-Paths-And-Dynamic-Rules-2026-12.plan.md`

#### Phase 2: Distribution Hygiene & Release
- [ ] v0.10.0 Distribution Hygiene And Release — `docs/plans/MCPA-Plan-v0-10-0-Distribution-Hygiene-And-Release-2026-12.plan.md`

## Upcoming Milestones

### 0.11.0 — OWASP MCP Top 10 & Rule Eval Suite (Era 2)
- **Status:** Planned
- **Goal:** Map all 15 rules to OWASP MCP Top 10 (`MCP01`–`MCP10`) across JSON/SARIF/Markdown outputs and add a golden precision/recall eval suite.
- **Depends on:** 0.10.0
- **Done when:** `owaspMcp` tags appear in reporters, the eval suite verifies 100% corpus recall with 0 false positives on clean fixtures, and `v0.11.0` is released.

### 1.0.0 — GA Stability & Contract Freeze (Era 3)
- **Status:** Planned
- **Goal:** Freeze CLI flags, exit codes, lockfile v1 schema, and JSON/SARIF output contracts with explicit contract tests and publish `v1.0.0` GA.
- **Depends on:** 0.11.0
- **Done when:** Contract tests pass, docs match `1.0.0` GA, and `v1.0.0` is tagged and released.

## Recently Shipped

### 0.9.1 — Stabilization & Hardening Era (GREEN Re-Audit Gate)
- **Status:** Shipped
- [x] v0.9.2 Paginate Cycle And Handshake Tests — `docs/plans/MCPA-Plan-v0-9-2-Paginate-Cycle-And-Handshake-Tests-2026-12.plan.md`
- [x] v0.9.1 Redaction And Lockfile Safety — `docs/plans/MCPA-Plan-v0-9-1-Redaction-And-Lockfile-Safety-2026-12.plan.md` (PR #27)
- [x] v0.9.1 Inspector Completeness And Release — `docs/plans/MCPA-Plan-v0-9-1-Inspector-Completeness-And-Release-2026-12.plan.md`

### 0.9.0 — Community Readiness & Extended Governance
- **Status:** Shipped
- [x] v0.9.0 XML And Policy Hardening — `docs/plans/archive/2026-12/MCPA-Plan-v0-9-0-XML-And-Policy-Hardening-2026-12.plan.md` (PR #25)
- [x] v0.9.0 Governance Docs And Release — `docs/plans/archive/2026-12/MCPA-Plan-v0-9-0-Governance-Docs-And-Release-2026-12.plan.md` (PR #26)

### 0.8.0 — Ecosystem Integrations & Policy Governance
- **Status:** Shipped
- [x] v0.8.0 JetBrains XML Discovery — `docs/plans/archive/2026-12/MCPA-Plan-v0-8-0-JetBrains-XML-Discovery-2026-12.plan.md` (PR #23)
- [x] v0.8.0 Policy Library And Release — `docs/plans/archive/2026-12/MCPA-Plan-v0-8-0-Policy-Library-And-Release-2026-12.plan.md` (PR #24)

### 0.7.0 — Modular Rule Engine & Cross-Server Capability Graph (Era 3)
- **Status:** Shipped
- [x] v0.7.0 Modular Rules And Inspector — `docs/plans/archive/2026-12/MCPA-Plan-v0-7-0-Modular-Rules-And-Inspector-2026-12.plan.md` (PR #21)
- [x] v0.7.0 Capability Graph And Release — `docs/plans/archive/2026-12/MCPA-Plan-v0-7-0-Capability-Graph-And-Release-2026-12.plan.md` (PR #22)

### 0.6.0 — Policy Packs, Client Parity & Trusted Distribution (Era 2)
- **Status:** Shipped
- [x] v0.6.0 Policy Presets — `docs/plans/archive/2026-12/MCPA-Plan-v0-6-0-Policy-Presets-2026-12.plan.md` (PR #18)
- [x] v0.6.0 Extended Client Discovery — `docs/plans/archive/2026-12/MCPA-Plan-v0-6-0-Extended-Client-Discovery-2026-12.plan.md` (PR #19)
- [x] v0.6.0 Trusted Publishing And Release — `docs/plans/archive/2026-12/MCPA-Plan-v0-6-0-Trusted-Publishing-And-Release-2026-12.plan.md` (PR #20)

### 0.5.1 — Stabilization, CI Parity & Repo Hygiene (Era 1)
- **Status:** Shipped
- [x] v0.5.1 Roadmap And Action Parity — `docs/plans/archive/2026-12/MCPA-Plan-v0-5-1-Roadmap-And-Action-Parity-2026-12.plan.md` (PR #16)
- [x] v0.5.1 Doc Sync, Plan Archive & GREEN Re-Audit Gate — `docs/plans/archive/2026-12/MCPA-Plan-v0-5-1-Doc-Sync-And-Plan-Archive-2026-12.plan.md` (PR #17)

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

- [x] Prune stale merged Codex worktree `codex/universal-v5-workflow-sync` and superseded PR #7.

## Standing Principles

- **Zero runtime dependencies:** `package.json` `dependencies` must remain `{}`.
- **Strictly read-only:** Never modify user or repository MCP configuration files; never invoke `tools/call`, `resources/read`, or `prompts/get`.
- **Mandatory secret redaction:** Any secret detected by `MCP-SEC-001` must be redacted via `redactSecret()` before leaving the rule engine.
- **Universal ADW workflow:** All non-trivial changes follow the 6-step `adw` process with independent review (`allowSelfReview: false`).
