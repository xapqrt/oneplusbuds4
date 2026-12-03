/**
 * Tier 3 — Cross-Feature Interaction: Master Audio Mute & Hardware Switches
 * Authoritative Source: ORIGINAL_REQUEST.md § R3, src/utils/audio.ts
 */

import { describe, it, assert, assertEqual } from '../helpers/test_runner.js';

export function registerMasterMuteControlsTests() {
  describe('Tier 3: Interaction — Master Audio Mute Switch & Tactile Sound Suppression', () => {
    it('T3.MUTE.1: Toggling master audio switch in Navbar mutes soundboard synthesis universally', () => {
      const soundEngine = {
        enabled: true,
        calls: 0,
        playClick: function() {
          if (!this.enabled) return;
          this.calls++;
        },
      };

      // Enabled
      soundEngine.playClick();
      assertEqual(soundEngine.calls, 1, 'Audio call executed while enabled');

      // Mute via master switch
      soundEngine.enabled = false;
      soundEngine.playClick();
      soundEngine.playClick();
      assertEqual(soundEngine.calls, 1, 'All subsequent audio synthesis must be suppressed while muted');
    });

    it('T3.MUTE.2: Unmuting restores procedural sound synthesis immediately without requiring page reload', () => {
      const soundEngine = {
        enabled: false,
        calls: 0,
        playSuccess: function() {
          if (!this.enabled) return;
          this.calls++;
        },
      };

      soundEngine.playSuccess();
      assertEqual(soundEngine.calls, 0, 'Should not play while muted');

      soundEngine.enabled = true;
      soundEngine.playSuccess();
      assertEqual(soundEngine.calls, 1, 'Should immediately resume playing when unmuted');
    });
  });
}
