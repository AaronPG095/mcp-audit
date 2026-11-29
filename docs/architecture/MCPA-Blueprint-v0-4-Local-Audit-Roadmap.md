---
title: Blueprint: v0.4 Local Audit Roadmap
status: active
version: v0.4.0
plannerModel: Codex
created: 2026-11-29
---
# Architecture Blueprint: v0.4 Local Audit Roadmap

## Goal & Non-Goals

Give developers and local AI agents a repeatable workflow to verify scan coverage, review remediation, and compare saved MCP metadata after an update.

Package publication, new audit rules, and hosted reporting are outside this release. The separate v0.3 Action smoke test is maintenance work.

## Architecture & Boundaries

- Discovery records an outcome for each candidate path. The engine exposes safe coverage metadata to terminal and JSON consumers.
- Local remediation reports use the rule engine's existing redacted findings and provide sufficient context for human review.
- An offline comparison reads two lockfiles and compares stored hashes and identities. Existing opt-in metadata collection produces the snapshots.

## Contracts & Invariants

- MCP config inputs stay read-only. Inspection stays opt-in and retains its metadata-only allowlist.
- Runtime dependencies stay empty. Reports and snapshots may expose approved identifiers and redacted evidence only.
- Existing CLI exit behavior stays the default. A caller can explicitly require at least one successfully scanned configuration.
- Use local builds, tests, and independent AI review. Add zero hosted GitHub Actions jobs.

## PR Slice Breakdown

1. **Scan coverage.** Report successfully scanned, missing, skipped, and invalid config inputs and enabled server inventory. Add an opt-in coverage gate. Verify repository-only scans, mixed outcomes, and compatibility with existing exit codes.
2. **Local remediation reports.** Improve actionable context in Markdown and JSON. Verify that exported reports identify the affected config and server, explain the finding, give a fix to review, and preserve secret redaction.
3. **Offline snapshot comparison and release.** Report added, removed, and changed tools, resources, and prompts from two valid saved snapshots. Verify offline operation and run the three-stage walkthrough from a clean local checkout before tagging v0.4.0.

## Living Updates & ADRs

2026-11-29. Aaron approved the three-slice release scope, including offline comparison.
