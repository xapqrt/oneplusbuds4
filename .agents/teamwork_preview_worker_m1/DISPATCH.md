# Task Assignment: Worker M1 — Design System & CSS Foundation

## Context
You are a teamwork_preview_worker. You are implementing Milestone M1: Establishing the Clean Titanium & OLED Monochrome design system foundation for Mac Guardian Pro.

## Authoritative Requirements & Context
- Authoritative user request: `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/ORIGINAL_REQUEST.md`
- Project specification: `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/orchestrator_1/PROJECT.md`
- Survey Explorer 1 handoff (styling audit & proposed token schemas): `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_explorer_survey_1/handoff.md`
- Survey Explorer 2 handoff (architecture audit): `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_explorer_survey_2/handoff.md`

## MANDATORY INTEGRITY WARNING
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Scope & File Ownership
You exclusively own:
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/tailwind.config.js`
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/src/index.css`
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/index.html`

## Instructions
1. Update `tailwind.config.js`:
   - Extend theme colors:
     - `oled`: `{ pitch: '#05070a', surface: '#0a0d14', subtle: '#0e121b' }`
     - `titanium`: `{ hairline: 'rgba(255, 255, 255, 0.06)', border: 'rgba(255, 255, 255, 0.09)', highlight: 'rgba(255, 255, 255, 0.14)' }`
     - `functional`: `{ emerald: '#10b981', amber: '#f59e0b', danger: '#ef4444' }`
   - Extend fontFamily:
     - `sans`: `['"SF Pro Display"', '"SF Pro Text"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif']`
     - `mono`: `['"SF Mono"', 'SFMono-Regular', 'ui-monospace', 'Menlo', 'monospace']`
2. Update `src/index.css`:
   - Purge all 4 legacy arbitrary neon glow classes: `.neon-glow-cyan`, `.neon-glow-emerald`, `.neon-glow-rose`, `.neon-glow-purple`.
   - Modernize `:root` variables to deep OLED black (`#05070a`), surface (`rgba(10, 13, 20, 0.9)`), panel border (`rgba(255, 255, 255, 0.09)`), and clean monochrome typography.
   - Modernize `.glass-panel-glow` into a clean titanium specular panel (remove cyan glow box-shadow).
   - Add `.titanium-card`, `.titanium-knurled`, `.chamfer-card`, and `.chamfer-control` utility classes.
3. Update `index.html`:
   - Set body background to `bg-[#05070a]` and clean monochrome selection.
4. Verify by running `npm run build` in the workspace and ensure exit code 0.
5. Write your handoff report to `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_worker_m1/handoff.md`.
6. Send completion message to the orchestrator.


## 2026-09-04T17:36:45Z
You are Worker M1.
Your working directory is: /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_worker_m1
Read your dispatch instructions in: /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_worker_m1/DISPATCH.md
Read the authoritative requirements in: /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/ORIGINAL_REQUEST.md
Read the project architecture in: /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/orchestrator_1/PROJECT.md
Read Survey Explorer 1 handoff at /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_explorer_survey_1/handoff.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

You exclusively own:
- /Users/xapqrt/Documents/antigravity/epic-pasteur/tailwind.config.js
- /Users/xapqrt/Documents/antigravity/epic-pasteur/src/index.css
- /Users/xapqrt/Documents/antigravity/epic-pasteur/index.html

Implement Milestone M1:
1. Extend tailwind.config.js with OLED colors, titanium borders, functional accents, and Apple SF Pro / SF Mono typography.
2. Update src/index.css to purge all 4 neon glow classes (.neon-glow-cyan, .neon-glow-emerald, .neon-glow-rose, .neon-glow-purple), set OLED root variables, modernize glassmorphism, and add titanium utility classes (.titanium-card, .titanium-knurled, .chamfer-card, .chamfer-control).
3. Update index.html for OLED background.
4. Run npm run build and verify it exits 0.
Write your handoff report to /Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_worker_m1/handoff.md.
Update your progress.md periodically with 'Last visited: [timestamp]'.
When done, notify the orchestrator via send_message.
