# Task Assignment: E2E Test Writer — Dual Track Opaque-Box E2E Test Suite

## Context
You are a teamwork_preview_test_writer. You are tasked with creating the complete opaque-box E2E test suite and automated test runner for Mac Guardian Pro.

## Authoritative Requirements & Context
- Authoritative user request: `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/ORIGINAL_REQUEST.md`
- Project specification: `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/orchestrator_1/PROJECT.md`
- Survey Explorer 1 handoff (styling audit): `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_explorer_survey_1/handoff.md`
- Survey Explorer 2 handoff (architecture audit): `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_explorer_survey_2/handoff.md`
- Survey Explorer 3 handoff (telemetry & data contracts): `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_explorer_survey_3/handoff.md`

## Scope & File Ownership
You exclusively own:
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/tests/` (all test scripts, runners, harnesses)
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/TEST_INFRA.md`
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/TEST_READY.md`

You MUST NOT edit frontend source code in `src/` or `server.js`.

## Methodology (Systematic 4-Tier Testing)
Design automated test suites derived strictly from user requirements (opaque-box):
- **Tier 1 - Feature Coverage (>=5 per feature)**: Isolated happy-path tests for every inventoried feature (color tokens, typography, absence of neon glow classes, presence of tactile controls, 3 new visualizers, M4 wattage pipeline, bluetooth daemon telemetry, TCP radar sockets, clipboard shredder, Web Audio synthesis).
- **Tier 2 - Boundary & Corner Cases (>=5 per feature)**: Testing at extremes (empty clipboard, zero sockets, disconnected earbuds, high wattage/temperature, invalid inputs, edge slider/dial values).
- **Tier 3 - Cross-Feature Combinations (Pairwise)**: Interaction tests (e.g. telemetry polling during tab switches, audio feedback during action triggers, radar updates during dev port filters).
- **Tier 4 - Real-World Application Scenarios (>=5 workloads)**: Full-flow realistic scenarios exercising multiple subsystems simultaneously (e.g. background telemetry daemon + radar scan + audio playback + build verification).

## Mandatory Deliverables
1. Build an executable automated test runner (e.g. `node tests/run_all_tests.js`) that runs all Tier 1-4 tests, reports clear pass/fail status per tier and feature, and exits with code 0 if all pass or non-zero on failure.
2. Create `TEST_INFRA.md` at project root documenting architecture, methodology, and coverage thresholds.
3. Once the test suite is implemented and ready for runners, publish `TEST_READY.md` at `/Users/xapqrt/Documents/antigravity/epic-pasteur/TEST_READY.md` summarizing runner commands and tier coverage counts.
4. Write your completion report to `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_test_writer_track/handoff.md`.
5. Send a completion message to the orchestrator.

## 2026-09-04T17:36:26Z
You are the E2E Test Writer for Mac Guardian Pro.
Your working directory is: /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_test_writer_track
Read your dispatch instructions in: /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_test_writer_track/DISPATCH.md
Read the authoritative requirements in: /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/ORIGINAL_REQUEST.md
Read the project architecture in: /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/orchestrator_1/PROJECT.md

Build the comprehensive opaque-box E2E test suite across Tiers 1-4.
You exclusively own tests/, TEST_INFRA.md, and TEST_READY.md.
Create an automated test runner (e.g. node tests/run_all_tests.js) that validates all inventoried features, boundary conditions, cross-feature interactions, and realistic workloads.
Once the test suite is ready, publish TEST_READY.md at /Users/xapqrt/Documents/antigravity/epic-pasteur/TEST_READY.md.
Write your report to /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_test_writer_track/handoff.md.
Update your progress.md periodically with 'Last visited: [timestamp]'.
When done, notify the orchestrator via send_message.
