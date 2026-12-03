/**
 * Tier 1 — Feature Coverage: Zero-Asset Web Audio Synthesizer Engine
 * Authoritative Source: ORIGINAL_REQUEST.md § R3, src/utils/audio.ts
 */

import { describe, it, assert, assertMatch } from '../helpers/test_runner.js';
import { getFileContent, fileExists } from '../helpers/ast_analyzer.js';

export function registerWebAudioSynthesisTests() {
  describe('Tier 1: Web Audio Synthesis — Zero-Asset Procedural Soundboard', () => {
    it('T1.AUDIO.1: src/utils/audio.ts exists and declares SoundManager class and exports sound singleton', () => {
      assert(fileExists('src/utils/audio.ts'), 'src/utils/audio.ts must exist');
      const content = getFileContent('src/utils/audio.ts');
      assertMatch(content, /class\s+SoundManager/, 'Must define SoundManager class');
      assertMatch(content, /export\s+const\s+sound\s*=\s*new\s+SoundManager/, 'Must export sound singleton instance');
    });

    it('T1.AUDIO.2: Implements all 8 required procedural synthesis methods', () => {
      const content = getFileContent('src/utils/audio.ts');
      assert(content !== null, 'src/utils/audio.ts must exist');
      const methods = [
        'playClick',
        'playSuccess',
        'playPurge',
        'playReap',
        'playLaser',
        'playSubBass',
        'playHapticRelay',
        'playBeacon',
      ];
      for (const m of methods) {
        const regex = new RegExp(`\\b${m}\\s*\\(`, 'm');
        assertMatch(content, regex, `SoundManager must implement ${m}()`);
      }
    });

    it('T1.AUDIO.3: Zero external audio file assets (.mp3, .wav, .ogg) are imported or bundled', () => {
      const content = getFileContent('src/utils/audio.ts');
      assert(content !== null, 'src/utils/audio.ts must exist');
      assert(!/\.(mp3|wav|ogg|m4a|aac)/i.test(content), 'Audio engine must not reference static audio asset files');
      assertMatch(content, /createOscillator/, 'Must use native Web Audio oscillator for procedural synthesis');
    });

    it('T1.AUDIO.4: Handles browser autoplay policy with AudioContext resume guard', () => {
      const content = getFileContent('src/utils/audio.ts');
      assert(content !== null, 'src/utils/audio.ts must exist');
      assertMatch(content, /state\s*===?\s*['"]suspended['"]/, 'Must check for suspended audio context');
      assertMatch(content, /resume\(\)/, 'Must call resume() when context is suspended');
    });

    it('T1.AUDIO.5: Supports master mute toggle via public enabled property', () => {
      const content = getFileContent('src/utils/audio.ts');
      assert(content !== null, 'src/utils/audio.ts must exist');
      assertMatch(content, /public\s+enabled:\s*boolean/, 'Must define public enabled boolean flag');
      assertMatch(content, /if\s*\(!this\.enabled\)\s*return/, 'Must immediately abort synthesis if enabled is false');
    });
  });
}
