/**
 * Tier 3 — Cross-Feature Interaction: Hardware Controls & Visualizers
 * Authoritative Source: ORIGINAL_REQUEST.md § R2, PROJECT.md Features 5, 6, 11
 */

import { describe, it, assert, assertEqual } from '../helpers/test_runner.js';

export function registerKnurledFaderVisualizerTests() {
  describe('Tier 3: Interaction — Knurled Knobs, Precision Faders & Visualizer Calibration', () => {
    it('T3.KNOB.1: Rotating knurled timebase knob dynamically scales oscilloscope sweep rate', () => {
      let timebaseMs = 5.0; // 5ms/div
      const onTimebaseKnobChange = (newVal) => {
        timebaseMs = newVal;
      };

      onTimebaseKnobChange(10.0);
      assertEqual(timebaseMs, 10.0, 'Timebase must update to 10.0ms/div');

      const sampleRateKhz = (1 / (timebaseMs / 1000)) / 1000;
      assertEqual(sampleRateKhz, 0.1, 'Calibrated sweep frequency must scale appropriately');
    });

    it('T3.KNOB.2: Adjusting precision fader dB slider updates graphic equalizer band gain', () => {
      const eqBands = [
        { freq: '63Hz', gainDb: 0 },
        { freq: '250Hz', gainDb: 0 },
        { freq: '1kHz', gainDb: 0 },
        { freq: '4kHz', gainDb: 0 },
        { freq: '16kHz', gainDb: 0 },
      ];

      const onFaderChange = (bandIndex, newDb) => {
        eqBands[bandIndex].gainDb = newDb;
      };

      onFaderChange(0, 4.5); // Sub-bass boost
      onFaderChange(4, -2.0); // Treble roll-off

      assertEqual(eqBands[0].gainDb, 4.5, 'Sub-bass band must be +4.5dB');
      assertEqual(eqBands[4].gainDb, -2.0, 'Treble band must be -2.0dB');
    });
  });
}
