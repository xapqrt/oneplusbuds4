# Project: Mac Guardian Pro UI Revamp

## Architecture
Mac Guardian Pro is a macOS system telemetry dashboard and audio controller combining a Node.js Darwin kernel telemetry daemon (`server.js`) and a React 18 + TypeScript + Tailwind CSS frontend built with Vite.
- **Frontend Core**: Single-page application rendering 8 navigation tabs (`OverviewTab`, `EarbudsTab`, `DevGhostHunter`, `PrivacyVaultTab`, `StorageTab`, `ProcessesTab`, `TweaksTab`, `StartupTab`), hardware visualizers, Dynamic Island Cockpit, ActionHUD, and audio feedback engine.
- **Design Language**: Transition from multi-tinted cyberpunk neon glowing badges and classes to an ultra-luxury Clean Titanium & OLED Monochrome aesthetic inspired by Teenage Engineering and Apple Pro hardware. Deep OLED blacks (`#05070a`, `#0a0d14`), brushed titanium borders (`rgba(255, 255, 255, 0.08)` to `0.14`), crisp typography (`SF Pro Display`, `SF Pro Text`, `SF Mono`), and micro-specular chamfers.
- **Hardware Controls**: Knurled rotary knobs with detent click physics, calibrated linear faders with decibel/percentage rules, machined metal toggle switches with tactile LED state indicators, and monochromatic laser-etched badges.
- **New Luxury Visualizers**:
  1. `PrecisionOscilloscopeThreadMonitor`: Dual-channel 60fps oscilloscope with CRT/digital phosphor decay, knurled timebase/amplitude dials, trigger cursor, and Mach thread burst telemetry.
  2. `APFSPhysicalContainerGrid`: 128-block interactive container NAND allocation matrix with Superblock, Spaceman, OMAP, and snapshot copy-on-write extents.
  3. `UnifiedSoCThermalMatrix`: 16-zone spatial die package thermal sensor contour matrix with real-time temperature gradients and wattage dissipation rate-of-rise calculations.
- **Telemetry & Audio**: Preserved live M4 wattage calculation from `ioreg`, OnePlus Buds Nord 4 bluetooth daemon live telemetry (`log stream` / WebSocket), active TCP listening sockets radar (`lsof`), clipboard shredder (`pbcopy < /dev/null`), and 8-waveform zero-asset procedural Web Audio synthesizer.

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Purge Neon Glow Classes | Strip `.neon-glow-cyan`, `.neon-glow-emerald`, `.neon-glow-rose`, `.neon-glow-purple` from `src/index.css` | M1 | R1 |
| 2 | OLED & Titanium Design Tokens | Configure Tailwind colors (`oled.*`, `titanium.*`, `functional.*`) and typography in `tailwind.config.js` | M1 | R1 |
| 3 | Micro-Specular Chamfers & Utility Classes | Implement `.titanium-card`, `.titanium-knurled`, `.chamfer-card`, `.chamfer-control` in `src/index.css` | M1 | R1 |
| 4 | Monochromatic Badge Modernization | Modernize `CyberBadge` and `HoloCard` in `src/components/UIElements.tsx` to monochromatic laser-etched plates | M2 | R1, R2 |
| 5 | Tactile Titanium Hardware Controls | Implement `KnurledKnob`, `PrecisionFader`, `MachinedSwitch`, `LaserBadge`, `TitaniumCard` in `src/components/TitaniumControls.tsx` | M2 | R2 |
| 6 | Precision Oscilloscope Thread Monitor | Dual-channel lab oscilloscope component with phosphor decay and thread telemetry | M3 | R2 |
| 7 | APFS Physical Container Grid | 128-block interactive container NAND allocation matrix with Superblock, Spaceman, and snapshots | M3 | R2 |
| 8 | Unified SoC Thermal Matrix | 16-zone spatial die package thermal sensor contour matrix with real-time gradients | M3 | R2 |
| 9 | M4DieArchitectVisualizer Re-Architecture | Re-architect M4 visualizer with Titanium design, monochromatic power distribution, and knurled controls | M4 | R2, R3 |
| 10 | DevMatrixInspector Re-Architecture | Monochromatic titanium radar sweeps, precision frequency selector knobs, and laser-etched badges | M4 | R2, R3 |
| 11 | OnePlusAudiophileStudio Re-Architecture | Replace raw range inputs with `PrecisionFader` controls, knurled knobs, and machined mode switches | M4 | R2, R3 |
| 12 | OverviewTab Re-Architecture | Integrate Oscilloscope and Thermal Matrix, clean OLED cards, tactile danger switch, tabular numbers | M4 | R2, R3 |
| 13 | ProcessesTab & StorageTab Re-Architecture | Fix TypeScript errors, embed APFS Grid into StorageTab, update ProcessMemoryRing and SunburstDisk | M4 | R2, R3, R4 |
| 14 | PrivacyVaultTab & AudioSoundboardStudio | Brushed titanium MPC-style physical knurled pads, clean white LED triggers, preserve Web Audio feedback | M4 | R2, R3 |
| 15 | Live Telemetry Pipeline Preservation | Retain M4 SoC wattage, battery telemetry, OnePlus bluetooth daemon, TCP sockets radar, clipboard shredder | M4, M5 | R3 |
| 16 | Production Build & TypeScript Verification | `npm run build` exits 0 with zero TypeScript or CSS errors | M5 | R4 |
| 17 | Dashboard Runtime Verification | Dashboard at http://localhost:3334/ renders smoothly with live telemetry and zero console runtime errors | M5 | R4 |
| 18 | Dual-Track Opaque-Box E2E Test Suite | Design comprehensive E2E test suite across Tiers 1-4 with automated test runner | M_TEST | Dual Track |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M_TEST | E2E Testing Suite Track | Design opaque-box test suite (Tiers 1-4), test runner, and publish TEST_READY.md | none | DONE |
| M1 | Design System & CSS Foundation | Purge neon glow classes, configure Tailwind theme extensions, add OLED & titanium tokens and micro-specular chamfers | none | DONE |
| M2 | Tactile Hardware Controls Library | Implement `TitaniumControls.tsx` (KnurledKnob, PrecisionFader, MachinedSwitch, LaserBadge, TitaniumCard) and update UIElements | M1 | DONE |
| M3 | High-End Luxury Visualizers | Implement `PrecisionOscilloscopeThreadMonitor.tsx`, `APFSPhysicalContainerGrid.tsx`, `UnifiedSoCThermalMatrix.tsx` (1,000+ lines) | M1, M2 | PLANNED |
| M4 | Tab & Component Luxury Re-Architecture | Re-architect M4DieArchitect, DevMatrixInspector, OnePlusAudiophile, OverviewTab, ProcessesTab, StorageTab, PrivacyVault | M2, M3 | PLANNED |
| M5 | Final E2E Test Pass & Hardening | Verify 100% E2E test suite pass (Tiers 1-4), adversarial stress-testing (Tier 5), forensic integrity audit, build verification | M4, M_TEST | PLANNED |

## Interface Contracts

### Design Tokens & Base CSS (`src/index.css` & `tailwind.config.js`)
- **OLED Surface Backgrounds**: `--oled-pitch: #05070a`, `--oled-surface: #0a0d14`, `--oled-surface-subtle: #0e121b`.
- **Titanium Borders**: `rgba(255, 255, 255, 0.08)` to `rgba(255, 255, 255, 0.14)`.
- **Micro-Specular Chamfers**: `box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.12), inset 0 -1px 0 0 rgba(0, 0, 0, 0.5)`.
- **Functional Semantics**: Muted emerald (`#10b981`, `bg-emerald-500/10`) for nominal/live states; muted amber (`#f59e0b`, `bg-amber-500/10`) for alerts/power/sleep assertions.

### Tactile Controls (`src/components/TitaniumControls.tsx`)
```ts
export interface KnurledKnobProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  size?: 'sm' | 'md' | 'lg';
  label: string;
  unit?: string;
  onChange: (value: number) => void;
  detents?: number[];
  disabled?: boolean;
}

export interface PrecisionFaderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  label: string;
  unit?: string;
  onChange: (value: number) => void;
  ticks?: Array<{ value: number; label: string }>;
  disabled?: boolean;
}

export interface MachinedSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  size?: 'sm' | 'md';
  indicatorColor?: 'emerald' | 'amber' | 'titanium';
  disabled?: boolean;
}

export interface LaserBadgeProps {
  children: React.ReactNode;
  variant?: 'monochrome' | 'titanium' | 'live' | 'alert' | 'danger';
  size?: 'xs' | 'sm';
  icon?: React.ReactNode;
}
```

### Telemetry Pipeline Contracts (`SystemStats`)
All re-architected components and visualizers MUST consume properties directly from `SystemStats`:
- `stats.m4Telemetry`: `chipBrand`, `watts`, `tempC`, `voltV`, `cycles`, `health`, `totalCores`, `pCores`, `eCores`.
- `stats.battery`: `percent`, `state`, `remaining`, `cycles`, `health`.
- `stats.onePlusBuds`: `deviceName`, `battery`, `connected`, `rssi`, `bitrate`, `codec`, `snr`, `jitter`.
- `stats.devPorts`: `command`, `pid`, `user`, `port`, `address`, `isCurrentServer`.
- `stats.clipboard`: `clean`, `isSensitive`, `preview`, `type`, `length`.

## Code Layout
- `tailwind.config.js`: Tailwind theme palette extensions and font stacks.
- `src/index.css`: Root variables, micro-specular chamfers, titanium utility classes, zero neon glow classes.
- `src/components/TitaniumControls.tsx`: Hardware controls library (`KnurledKnob`, `PrecisionFader`, `MachinedSwitch`, `LaserBadge`, `TitaniumCard`).
- `src/components/UIElements.tsx`: Base UI primitives upgraded to titanium styling.
- `src/components/PrecisionOscilloscopeThreadMonitor.tsx`: Laboratory-grade CRT/digital thread oscilloscope.
- `src/components/APFSPhysicalContainerGrid.tsx`: 128-block APFS physical container & cluster allocation visualizer.
- `src/components/UnifiedSoCThermalMatrix.tsx`: 16-zone spatial die package thermal matrix.
- `src/components/M4DieArchitectVisualizer.tsx`: Apple M4 die floorplan upgraded with Titanium aesthetics.
- `src/components/DevMatrixInspector.tsx`: Concentric radar upgraded with monochromatic titanium sweeps.
- `src/components/OnePlusAudiophileStudio.tsx`: Audiophile studio upgraded with PrecisionFaders and KnurledKnobs.
- `src/components/OverviewTab.tsx`: Modernized overview dashboard embedding the Oscilloscope & Thermal Matrix.
- `src/components/ProcessesTab.tsx`: Fixed TypeScript errors and modernized process inspector.
- `src/components/StorageTab.tsx`: Storage dashboard embedding the APFS Physical Container Grid.
- `src/components/PrivacyVaultTab.tsx` & `AudioSoundboardStudio.tsx`: Tactile MPC pads and privacy shredder.
- `tests/`: Opaque-box E2E test suite scripts and runners.
