/**
 * Tier 3 — Cross-Feature Combinations (Pairwise) Master Suite
 * Aggregates 10 pairwise interaction test suites (20 total interaction tests).
 */

import { setTier } from './helpers/test_runner.js';
import { registerTelemetryTabSwitchingTests } from './tier3_interactions/telemetry_tab_switching.test.js';
import { registerAudioActionTriggersTests } from './tier3_interactions/audio_action_triggers.test.js';
import { registerRadarPortFiltersTests } from './tier3_interactions/radar_port_filters.test.js';
import { registerM4ThermalMatrixSyncTests } from './tier3_interactions/m4_thermal_matrix_sync.test.js';
import { registerBluetoothNotchStreamingTests } from './tier3_interactions/bluetooth_notch_streaming.test.js';
import { registerApfsSnapshotUpdatesTests } from './tier3_interactions/apfs_snapshot_updates.test.js';
import { registerKnurledFaderVisualizerTests } from './tier3_interactions/knurled_fader_visualizer.test.js';
import { registerClipboardVaultSyncTests } from './tier3_interactions/clipboard_vault_sync.test.js';
import { registerMasterMuteControlsTests } from './tier3_interactions/master_mute_controls.test.js';
import { registerThermalSupernovaFlowTests } from './tier3_interactions/thermal_supernova_flow.test.js';

export function registerTier3() {
  setTier('Tier 3: Cross-Feature Combinations');
  registerTelemetryTabSwitchingTests();
  registerAudioActionTriggersTests();
  registerRadarPortFiltersTests();
  registerM4ThermalMatrixSyncTests();
  registerBluetoothNotchStreamingTests();
  registerApfsSnapshotUpdatesTests();
  registerKnurledFaderVisualizerTests();
  registerClipboardVaultSyncTests();
  registerMasterMuteControlsTests();
  registerThermalSupernovaFlowTests();
}
