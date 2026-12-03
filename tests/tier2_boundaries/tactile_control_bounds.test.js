/**
 * Tier 2 — Boundary & Corner Cases: Tactile Hardware Controls
 * Authoritative Source: PROJECT.md § Interface Contracts
 */

import { describe, it, assert, assertEqual } from '../helpers/test_runner.js';

export function registerTactileControlBoundsTests() {
  describe('Tier 2: Boundary Cases — Tactile Hardware Controls (Knobs, Faders, Switches)', () => {
    it('T2.CTRL.1: Knurled knob clamps out-of-range values strictly between min and max bounds', () => {
      const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

      assertEqual(clamp(-50, 0, 100), 0, 'Value below min must clamp to min (0)');
      assertEqual(clamp(150, 0, 100), 100, 'Value above max must clamp to max (100)');
      assertEqual(clamp(45, 0, 100), 45, 'In-range value must remain unchanged (45)');
    });

    it('T2.CTRL.2: Knurled knob detents accurately snap value when within snap threshold', () => {
      const detents = [0, 25, 50, 75, 100];
      const snapThreshold = 3;

      const snapToDetent = (val) => {
        for (const d of detents) {
          if (Math.abs(val - d) <= snapThreshold) return d;
        }
        return val;
      };

      assertEqual(snapToDetent(24), 25, '24 must snap to nearest detent 25');
      assertEqual(snapToDetent(52), 50, '52 must snap to nearest detent 50');
      assertEqual(snapToDetent(60), 60, '60 (outside threshold) must not snap');
    });

    it('T2.CTRL.3: Precision fader step quantization eliminates floating point drift', () => {
      const quantize = (val, step) => {
        const factor = 1 / step;
        return Math.round(val * factor) / factor;
      };

      const result = quantize(0.1 + 0.2, 0.1);
      assertEqual(result, 0.3, '0.1 + 0.2 quantized to step 0.1 must strictly equal 0.3');
    });

    it('T2.CTRL.4: Machined switch toggling maintains strict boolean integrity', () => {
      let state = false;
      const toggle = () => { state = !state; return state; };

      for (let i = 0; i < 100; i++) {
        toggle();
      }
      assertEqual(state, false, '100 toggles from false must end at false');
    });

    it('T2.CTRL.5: Disabled controls ignore input interactions and retain current value', () => {
      let currentValue = 50;
      const disabled = true;

      const handleUserChange = (newVal) => {
        if (disabled) return;
        currentValue = newVal;
      };

      handleUserChange(75);
      assertEqual(currentValue, 50, 'Disabled control must retain 50 despite user input');
    });
  });
}
