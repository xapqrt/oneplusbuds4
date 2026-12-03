/**
 * Tier 2 — Boundary & Corner Cases Master Suite
 * Aggregates all 10 boundary test suites (>= 5 tests each = 50 total).
 */

import { setTier } from './helpers/test_runner.js';
import { registerClipboardBoundariesTests } from './tier2_boundaries/clipboard_boundaries.test.js';
import { registerSocketRadarBoundariesTests } from './tier2_boundaries/socket_radar_boundaries.test.js';
import { registerBluetoothBoundariesTests } from './tier2_boundaries/bluetooth_boundaries.test.js';
import { registerM4ThermalBoundariesTests } from './tier2_boundaries/m4_thermal_boundaries.test.js';
import { registerTactileControlBoundsTests } from './tier2_boundaries/tactile_control_bounds.test.js';
import { registerVisualizerBoundsTests } from './tier2_boundaries/visualizer_bounds.test.js';
import { registerAudioSynthBoundsTests } from './tier2_boundaries/audio_synth_bounds.test.js';
import { registerTokenColorBoundsTests } from './tier2_boundaries/token_color_bounds.test.js';
import { registerApfsGridBoundsTests } from './tier2_boundaries/apfs_grid_bounds.test.js';
import { registerProcessDataBoundsTests } from './tier2_boundaries/process_data_bounds.test.js';
import { registerStorageCacheBoundsTests } from './tier2_boundaries/storage_cache_bounds.test.js';

export function registerTier2() {
  setTier('Tier 2: Boundary & Corner Cases');
  registerClipboardBoundariesTests();
  registerSocketRadarBoundariesTests();
  registerBluetoothBoundariesTests();
  registerM4ThermalBoundariesTests();
  registerTactileControlBoundsTests();
  registerVisualizerBoundsTests();
  registerAudioSynthBoundsTests();
  registerTokenColorBoundsTests();
  registerApfsGridBoundsTests();
  registerProcessDataBoundsTests();
  registerStorageCacheBoundsTests();
}
