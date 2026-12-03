/**
 * Tier 1 — Feature Coverage Master Suite
 * Aggregates all 10 inventoried feature test suites (>= 5 tests each = 50 total).
 */

import { setTier } from './helpers/test_runner.js';
import { registerColorTokensTests } from './tier1_features/color_tokens.test.js';
import { registerTypographyTests } from './tier1_features/typography.test.js';
import { registerNeonGlowPurgeTests } from './tier1_features/neon_glow_purge.test.js';
import { registerTactileControlsTests } from './tier1_features/tactile_controls.test.js';
import { registerVisualizersTests } from './tier1_features/visualizers.test.js';
import { registerM4WattagePipelineTests } from './tier1_features/m4_wattage_pipeline.test.js';
import { registerBluetoothDaemonTests } from './tier1_features/bluetooth_daemon.test.js';
import { registerTcpRadarSocketsTests } from './tier1_features/tcp_radar_sockets.test.js';
import { registerClipboardShredderTests } from './tier1_features/clipboard_shredder.test.js';
import { registerWebAudioSynthesisTests } from './tier1_features/web_audio_synthesis.test.js';

export function registerTier1() {
  setTier('Tier 1: Feature Coverage');
  registerColorTokensTests();
  registerTypographyTests();
  registerNeonGlowPurgeTests();
  registerTactileControlsTests();
  registerVisualizersTests();
  registerM4WattagePipelineTests();
  registerBluetoothDaemonTests();
  registerTcpRadarSocketsTests();
  registerClipboardShredderTests();
  registerWebAudioSynthesisTests();
}
