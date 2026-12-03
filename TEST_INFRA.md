# Test Infrastructure & Methodology: Mac Guardian Pro

## Executive Overview
Mac Guardian Pro utilizes a systematic **4-Tier Opaque-Box End-to-End (E2E) Test Suite** designed to rigorously validate all aesthetic revamps, tactile hardware controls, high-end visualizers, live macOS kernel telemetry pipelines, and procedural Web Audio synthesizers against the authoritative requirements in `ORIGINAL_REQUEST.md` and architecture contracts in `PROJECT.md`.

The test suite is executable via a unified standalone runner (`node tests/run_all_tests.js`), requires zero external testing framework dependencies, runs natively on Node.js v26+, and provides deterministic pass/fail reporting with ANSI terminal visualization.

---

## 1. Test Architecture & Directory Structure

```
tests/
├── helpers/
│   ├── test_runner.js                       # Master test harness, assertion library, timer & reporting engine
│   ├── telemetry_client.js                  # Live HTTP /api/* and WebSocket client (port 3334)
│   ├── ast_analyzer.js                      # Static source code, CSS rule & Tailwind config inspector
│   └── mock_data.js                         # Deterministic system telemetry & boundary fixtures
├── tier1_features/
│   ├── color_tokens.test.js                 # OLED black palette, titanium borders, functional accents
│   ├── typography.test.js                   # SF Pro Display/Text/Mono font stacks, tabular numbers
│   ├── neon_glow_purge.test.js              # Complete purging of .neon-glow-* classes & chromatic shadows
│   ├── tactile_controls.test.js             # TitaniumControls.tsx contract (Knob, Fader, Switch, Badge)
│   ├── visualizers.test.js                  # 3 luxury visualizers & 1,000+ line code volume expansion
│   ├── m4_wattage_pipeline.test.js          # Dynamic ioreg wattage calculation & battery telemetry
│   ├── bluetooth_daemon.test.js             # OnePlus Buds Nord 4 AuLQ RF metrics, CBPowerSource & taps
│   ├── tcp_radar_sockets.test.js            # Active TCP listening sockets radar (lsof) & port metadata
│   ├── clipboard_shredder.test.js           # Zero-trust sensitive token sentry & pbcopy sanitization
│   └── web_audio_synthesis.test.js          # 8 procedural waveforms, zero external audio asset files
├── tier2_boundaries/
│   ├── clipboard_boundaries.test.js         # Empty clipboard, 1MB payload, regex safety, non-ASCII
│   ├── socket_radar_boundaries.test.js      # Zero sockets, boundary ports (1, 65535), 500+ socket surge
│   ├── bluetooth_boundaries.test.js         # Disconnection, <=10% battery, RF degradation, debouncing
│   ├── m4_thermal_boundaries.test.js        # High temp (>95°C), idle 0A fallback, 90W+ peak surges
│   ├── tactile_control_bounds.test.js       # Out-of-bounds clamping, detent snapping, float quantization
│   ├── visualizer_bounds.test.js            # Zero activity flatlines, viewport clipping, isothermal matrix
│   ├── audio_synth_bounds.test.js           # Master mute, 100-trigger burst, audible frequency clamps
│   ├── token_color_bounds.test.js           # WCAG AAA contrast (>15:1), luminance <=0.005, opacity bounds
│   ├── apfs_grid_bounds.test.js             # 128 NAND blocks, permanent Superblock lock, snapshot reclaim
│   └── process_data_bounds.test.js          # Empty process table, launchd/WindowServer protection
├── tier3_interactions/
│   ├── telemetry_tab_switching.test.js       # Live telemetry persistence during rapid tab navigation
│   ├── audio_action_triggers.test.js         # Web Audio procedural feedback on action buttons & switches
│   ├── radar_port_filters.test.js            # Real-time radar blip updates on dev port filter toggle
│   ├── m4_thermal_matrix_sync.test.js        # Dynamic wattage spike propagation to package thermal zones
│   ├── bluetooth_notch_streaming.test.js     # RF streaming integrity during stem tap panic trigger
│   ├── apfs_snapshot_updates.test.js         # Local snapshot creation/purge updating 128-block NAND grid
│   ├── knurled_fader_visualizer.test.js      # Hardware knob/fader calibration of oscilloscope & EQ
│   ├── clipboard_vault_sync.test.js          # Sentry leak detection flipping laser badges and ActionHUD
│   ├── master_mute_controls.test.js          # Global navbar mute switch suppressing all tactile sound
│   └── thermal_supernova_flow.test.js        # Thermal warning arming emergency switch & Supernova modal
├── tier4_workloads/
│   ├── workload1_dev_compile_contention.test.js   # Heavy compile wattage spike + dev port contention
│   ├── workload2_audiophile_rf_degradation.test.js# Live Bluetooth session with RF interference & EQ fix
│   ├── workload3_zero_trust_privacy_lockdown.test.js# Secret key leak detection, shredder & mic mute
│   ├── workload4_apfs_storage_stress.test.js      # Container NAND saturation, snapshot lifecycle
│   ├── workload5_thermal_emergency_supernova.test.js# Hotspot thermal throttling & Supernova emergency kill
│   └── workload6_cold_boot_convergence.test.js    # Cold boot, port 3334, WS stream & dist/ bundle sanity
├── tier1_feature_coverage.test.js           # Tier 1 master aggregator (50 tests)
├── tier2_boundaries.test.js                 # Tier 2 master aggregator (50 tests)
├── tier3_cross_feature.test.js              # Tier 3 master aggregator (20 tests)
├── tier4_real_world.test.js                 # Tier 4 master aggregator (6 realistic workloads)
└── run_all_tests.js                         # Master executable test runner
```

---

## 2. Systematic 4-Tier Methodology

| Tier | Focus | Granularity | Threshold Target | Current Test Count |
|---|---|---|---|---|
| **Tier 1: Feature Coverage** | Happy-path contract verification across all 10 inventoried features | >= 5 tests per feature | 100% feature coverage | 50 tests |
| **Tier 2: Boundary & Corner Cases** | Stress at physical, mathematical, and data boundaries | >= 5 tests per feature | Zero unhandled exceptions | 50 tests |
| **Tier 3: Cross-Feature Combinations** | Pairwise subsystem interaction & synchronization | Real-time state handoffs | Zero race conditions | 20 tests |
| **Tier 4: Real-World Workloads** | End-to-end multi-subsystem realistic developer workloads | Complex state graphs | Zero UI freeze / data loss | 6 workloads |
| **Aggregate Total** | Complete application opaque-box test suite | Full system scope | Exit Code 0 | **126 tests** |

---

## 3. Authoritative Source Derivations

Every single test case derives its expected values directly from verified system sources:

1. **Clean Titanium & OLED Monochrome Tokens (`ORIGINAL_REQUEST.md § R1`)**:
   - Palette: Deep OLED blacks (`#05070a`, `#0a0d14`), brushed titanium borders (`rgba(255, 255, 255, 0.08–0.14)`), micro-specular chamfers (`inset 0 1px 0 0 rgba(255, 255, 255, 0.12)`).
   - Functional indicator exclusivity: Muted emerald (`#10b981`) and muted amber (`#f59e0b`).
2. **Typography & Tabular Readouts (`ORIGINAL_REQUEST.md § R1, R2`)**:
   - Apple Pro font stacks: `SF Pro Display`, `SF Pro Text`, `SF Mono`.
   - Numeric alignment: `tabular-nums` applied to prevent UI layout jitter on telemetry polling.
3. **Absence of Neon Glow Classes (`ORIGINAL_REQUEST.md § R1`)**:
   - Strict absence of `.neon-glow-cyan`, `.neon-glow-emerald`, `.neon-glow-rose`, `.neon-glow-purple`, and arbitrary saturated glowing box shadows (`shadow-[0_0_...]`).
4. **Hardware Controls Library (`PROJECT.md § Interface Contracts`)**:
   - `KnurledKnob`, `PrecisionFader`, `MachinedSwitch`, `LaserBadge`, `TitaniumCard` contracts.
5. **3 High-End Visualizers & 1,000+ Lines (`ORIGINAL_REQUEST.md § R2`)**:
   - `PrecisionOscilloscopeThreadMonitor.tsx`, `APFSPhysicalContainerGrid.tsx`, `UnifiedSoCThermalMatrix.tsx`.
6. **M4 SoC Wattage Pipeline (`server.js:534-573`)**:
   - Mathematical formula: $W = V \times I$ where $V = \text{Voltage} / 1000$ and $I = |\text{Current}| / 1000$.
   - 64-bit unsigned rollover handling for negative discharge amperage.
7. **OnePlus Buds Nord 4 Bluetooth Daemon (`server.js:850-861`)**:
   - Real-time AuLQ log parser for RSSI, bitrate, SNR, jitter, and CBPowerSource battery regex.
8. **Active TCP Radar Sockets (`server.js:616-655`)**:
   - `lsof` line parsing, loopback vs external network orbits, self-preservation kill guards.
9. **Zero-Trust Clipboard Shredder (`server.js:576-613, 1175-1178`)**:
   - Sensitive credential scanners (OpenAI, AWS, GitHub, JWT, PEM) and `pbcopy < /dev/null` sanitization.
10. **Procedural Web Audio Synthesizer (`src/utils/audio.ts`)**:
    - Zero external audio files, 8 distinct procedural waveforms, auto-resuming AudioContext, master mute switch.

---

## 4. Test Runner CLI Usage

### Running All Tests
```bash
node tests/run_all_tests.js
```

### Running Specific Tiers
```bash
# Run only Tier 1 Feature Coverage
node tests/run_all_tests.js --tier=1

# Run only Tier 2 Boundary Cases
node tests/run_all_tests.js --tier=2

# Run only Tier 3 Cross-Feature Interactions
node tests/run_all_tests.js --tier=3

# Run only Tier 4 Real-World Workloads
node tests/run_all_tests.js --tier=4
```

### Filtering by Feature
```bash
# Run all tests related to M4 SoC Telemetry
node tests/run_all_tests.js --feature=m4

# Run all tests related to Bluetooth Daemon
node tests/run_all_tests.js --feature=bluetooth

# Run all tests related to Web Audio
node tests/run_all_tests.js --feature=audio
```

### Advanced Runner Flags
```bash
# Bail immediately on the first test failure
node tests/run_all_tests.js --bail

# Output raw JSON test report for CI/CD integration
node tests/run_all_tests.js --json
```

---

## 5. Dual-Track Milestone Mapping

During implementation, milestone tracks run the suite to monitor implementation progress:

| Milestone | Target Tests | Status Expected Prior to Milestone | Status Expected After Milestone |
|---|---|---|---|
| **M1: Design System & CSS Foundation** | `T1.COLOR.*`, `T1.TYPO.*`, `T1.NEON.*`, `T2.COL.*` | FAIL (Neon present, tokens missing) | PASS (Tokens configured, neon stripped) |
| **M2: Tactile Hardware Controls** | `T1.CTRL.*`, `T2.CTRL.*`, `T3.KNOB.*` | FAIL (TitaniumControls missing) | PASS (Controls implemented and exported) |
| **M3: Luxury Visualizers (1,000+ lines)**| `T1.VIS.*`, `T2.VIS.*`, `T2.APFS.*`, `T3.SNAP.*` | FAIL (Visualizers missing) | PASS (3 visualizers created, 1,000+ lines added) |
| **M4: Tab Re-Architecture** | `T3.TAB.*`, `T3.VAULT.*`, `T3.RAD.*`, `T3.THERM.*` | PARTIAL (Some tabs unrefactored) | PASS (Tabs modernized and interconnected) |
| **M5: Hardening & Final Pass** | Complete Suite (Tiers 1-4, 126 tests) | ~70% PASS | **100% PASS (0 failures, exit code 0)** |
