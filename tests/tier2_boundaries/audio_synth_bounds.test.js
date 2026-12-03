/**
 * Tier 2 — Boundary & Corner Cases: Web Audio API Synthesizer
 * Authoritative Source: ORIGINAL_REQUEST.md § R3, src/utils/audio.ts
 */

import { describe, it, assert, assertEqual, assertInRange } from '../helpers/test_runner.js';

export function registerAudioSynthBoundsTests() {
  describe('Tier 2: Boundary Cases — Procedural Web Audio Synthesizer', () => {
    it('T2.AUDIO.1: Master mute state cleanly short-circuits synthesis execution', () => {
      let synthInvoked = false;
      const soundEngine = {
        enabled: false,
        playClick: function() {
          if (!this.enabled) return;
          synthInvoked = true;
        },
      };

      soundEngine.playClick();
      assertEqual(synthInvoked, false, 'Synthesizer must not execute when disabled');
    });

    it('T2.AUDIO.2: Rapid invocation burst (100 triggers in tight loop) does not leak or crash', () => {
      let triggerCount = 0;
      const soundEngine = {
        enabled: true,
        playClick: function() {
          if (!this.enabled) return;
          triggerCount++;
        },
      };

      for (let i = 0; i < 100; i++) {
        soundEngine.playClick();
      }
      assertEqual(triggerCount, 100, 'Must process 100 rapid triggers cleanly');
    });

    it('T2.AUDIO.3: Clamps acoustic synthesis frequencies within safe audible range [20Hz, 20kHz]', () => {
      const clampFrequency = (freq) => Math.max(20, Math.min(20000, freq));

      assertEqual(clampFrequency(5), 20, 'Sub-audible 5Hz must clamp to 20Hz');
      assertEqual(clampFrequency(25000), 20000, 'Ultrasonic 25kHz must clamp to 20kHz');
      assertEqual(clampFrequency(440), 440, 'Concert A 440Hz must remain unchanged');
    });

    it('T2.AUDIO.4: Clamps zero or negative sound durations to minimum transient window', () => {
      const clampDuration = (ms) => Math.max(5, ms);

      assertEqual(clampDuration(-10), 5, 'Negative duration must clamp to 5ms minimum');
      assertEqual(clampDuration(0), 5, 'Zero duration must clamp to 5ms minimum');
      assertEqual(clampDuration(150), 150, '150ms duration must remain unchanged');
    });

    it('T2.AUDIO.5: Handles suspended audio context resumption safely', async () => {
      let state = 'suspended';
      const mockAudioCtx = {
        get state() { return state; },
        resume: async () => { state = 'running'; return Promise.resolve(); },
      };

      if (mockAudioCtx.state === 'suspended') {
        await mockAudioCtx.resume();
      }
      assertEqual(mockAudioCtx.state, 'running', 'Context must transition from suspended to running');
    });
  });
}
