# Task Assignment: Worker M2 — Tactile Hardware Controls Library

## 2026-09-04T17:44:00Z
Received dispatch for Milestone M2:
Implement TitaniumControls.tsx (KnurledKnob, PrecisionFader, MachinedSwitch, LaserBadge, TitaniumCard) and modernize UIElements.tsx (CyberBadge, HoloCard, TactileSwitch, TactileButton).
Exclusively own:
- /Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/TitaniumControls.tsx
- /Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/UIElements.tsx

## Context
You are Worker M2. You are tasked with implementing Milestone M2: The Teenage Engineering & Apple Pro hardware controls library for Mac Guardian Pro.

## Authoritative Requirements & Context
- Authoritative user request: `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/ORIGINAL_REQUEST.md`
- Project specification: `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/orchestrator_1/PROJECT.md`
- Survey Explorer 2 handoff (component architecture & controls design): `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_explorer_survey_2/handoff.md`
- Worker M1 handoff (design tokens & CSS utilities): `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_worker_m1/handoff.md`

## MANDATORY INTEGRITY WARNING
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Scope & File Ownership
You exclusively own:
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/TitaniumControls.tsx`
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/UIElements.tsx`

## Instructions
1. Create `/Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/TitaniumControls.tsx`:
   - Implement `KnurledKnob`:
     - 360°/270° rotational interaction with pointer drag calculation.
     - Knurled circumferential grip texture, machined metallic dial face, laser-engraved indicator line.
     - Numeric readout in SF Mono with tabular numbers (`tabular-nums`) and unit display.
     - Detent haptic/audio integration using `sound.playClick()`.
   - Implement `PrecisionFader`:
     - Precision linear fader (vertical and horizontal orientation).
     - Machined aluminum thumb cap with micro-chamfers and centerline groove.
     - Calibrated rule tick marks with dB or percentage numeric markings.
     - Interactive drag handling and keyboard stepping.
   - Implement `MachinedSwitch`:
     - Physical bistable metallic toggle / rocker switch inspired by Teenage Engineering OB-4 and Apple hardware.
     - Integrated micro-LED indicator (muted emerald for active, muted amber for alert, or titanium white).
     - Audio feedback on state change via `sound.playHapticRelay()` or `sound.playClick()`.
   - Implement `LaserBadge`:
     - Recessed dark titanium plate with laser-etched monospaced typography.
     - Monochromatic variants: `monochrome`, `titanium`, `live` (muted emerald), `alert` (muted amber), `danger` (muted red).
   - Implement `TitaniumCard`:
     - Container with brushed titanium hairline border (`rgba(255,255,255,0.09)`), micro-specular chamfer (`var(--chamfer-card)`), deep OLED black background (`#0a0d14`), and optional knurled header accent.
2. Update `/Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/UIElements.tsx`:
   - Modernize `CyberBadge` to render sleek monochromatic laser-etched badges with subtle functional indicators, eliminating rainbow saturated colors and glowing drop shadows.
   - Modernize `HoloCard` to use OLED black background (`#0a0d14`), titanium borders, and micro-specular chamfers.
   - Modernize `TactileSwitch` and `TactileButton` to adopt clean titanium finishes and tactile physical switches.
3. Verify that `npm run build` passes with exit code 0.
4. Write your handoff report to `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_worker_m2/handoff.md`.
5. Send a completion message to the orchestrator.
