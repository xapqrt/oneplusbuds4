# Task Assignment: Worker M3 — High-End Luxury Visualizers (1,000+ Lines)

## 2026-09-04T17:54:20Z

## Context
You are Worker M3. You are implementing Milestone M3: Building the three high-end luxury telemetry visualizers for Mac Guardian Pro.

## Authoritative Requirements & Context
- Authoritative user request: `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/ORIGINAL_REQUEST.md`
- Project specification: `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/orchestrator_1/PROJECT.md`
- Survey Explorer 2 handoff (visualizers specifications): `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_explorer_survey_2/handoff.md`
- Hardware controls library: `/Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/TitaniumControls.tsx`
- Modernized UI elements: `/Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/UIElements.tsx`
- Telemetry contracts: `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_explorer_survey_3/handoff.md`

## MANDATORY INTEGRITY WARNING
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Scope & File Ownership
You exclusively own:
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/PrecisionOscilloscopeThreadMonitor.tsx`
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/APFSPhysicalContainerGrid.tsx`
- `/Users/xapqrt/Documents/antigravity/epic-pasteur/src/components/UnifiedSoCThermalMatrix.tsx`

## Line Expansion Requirement
The three visualizers MUST collectively add at least **1,000+ lines** of production-grade, highly refined, functional TypeScript/React code with authentic canvas rendering, state management, mathematical modeling, and interactive hardware controls.

## Component Specifications

### 1. `PrecisionOscilloscopeThreadMonitor.tsx` (~350+ lines)
- Dual-channel 60fps lab oscilloscope canvas with CRT/digital phosphor decay simulation.
- Visualizes real-time Mach thread execution bursts and CPU core telemetry.
- Controls integrated from `TitaniumControls.tsx`:
  - `KnurledKnob` for Timebase (e.g. 0.5ms/div to 50ms/div) with detent clicks.
  - `KnurledKnob` for Amplitude / Volts per division ($V/\text{div}$).
  - `KnurledKnob` for Trigger Level with horizontal trigger cursor line on canvas.
  - `MachinedSwitch` for Run/Hold, Phosphor Persistence, and CRT Grid Graticule.
- Header with `LaserBadge` indicators for Sampling Rate (e.g. 48 kHz / Mach 100 Hz), Trigger Lock, and Peak Voltage.
- Tabular SF Mono telemetry readouts (Vpp, Vrms, Frequency, Duty Cycle, Thread Count).

### 2. `APFSPhysicalContainerGrid.tsx` (~350+ lines)
- Interactive 128-block APFS Container NAND allocation matrix (16x8 or 32x4 grid).
- Block types: Superblock, Spaceman Allocator, Object Map (OMAP), Checkpoint Map, B-Tree Extents, Snapshot Copy-on-Write (CoW), and Free Blocks.
- Interactive block inspection: Hover/click shows physical offset (LBA), block ID, generation count, encryption tag, and transaction ID.
- Controls integrated from `TitaniumControls.tsx`:
  - `KnurledKnob` for NAND Cluster Zoom / Block Size inspect.
  - `MachinedSwitch` for Live Allocation Stream, Snapshot Extents Overlay, and Trim Simulator.
- Consumes `stats.disk` and `stats.apfsSnapshots`.
- Laser-etched badges for APFS Container ID, Block Size (4096 bytes), Free Pool, and Snapshot Count.

### 3. `UnifiedSoCThermalMatrix.tsx` (~350+ lines)
- 16-zone spatial die package thermal sensor contour matrix (4x4 spatial zone grid mapping P-Cores 0-3, E-Cores 0-5, GPU Clusters, Neural Engine, DRAM Controller, and Media Engine).
- Live thermal gradient computation using bilinear interpolation and rate-of-rise calculus ($dT/dt$ in °C/sec, $dW/dt$ in W/sec).
- Consumes `stats.m4Telemetry.tempC`, `stats.m4Telemetry.watts`, `stats.m4Telemetry.voltV`, and `stats.cpu`.
- Controls integrated from `TitaniumControls.tsx`:
  - `KnurledKnob` for Thermal Throttle Limit Alert threshold (50°C - 105°C).
  - `MachinedSwitch` for Interpolated Heatmap Contour vs Raw Sensor Zone Grid.
- Laser-etched badges for Thermal State, Junction Temp ($T_j$), Package Wattage, and Dissipation Status.

## Verification
- Run `npm run build` and ensure exit code 0.
- Verify that `node tests/run_all_tests.js --tier=1 --feature=visualizer` passes.
- Write handoff report to `/Users/xapqrt/Documents/antigravity/epic-pasteur/.agents/teamwork_preview_worker_m3/handoff.md`.
- Notify orchestrator when done.
