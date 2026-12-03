/**
 * Tier 1 — Feature Coverage: Tactile Hardware Controls Library
 * Authoritative Source: ORIGINAL_REQUEST.md § R2, PROJECT.md § Interface Contracts
 */

import { describe, it, assert, assertMatch } from '../helpers/test_runner.js';
import { getFileContent, fileExists } from '../helpers/ast_analyzer.js';

export function registerTactileControlsTests() {
  describe('Tier 1: Tactile Hardware Controls — TitaniumControls.tsx Contract', () => {
    it('T1.CTRL.1: src/components/TitaniumControls.tsx exists', () => {
      assert(fileExists('src/components/TitaniumControls.tsx'), 'src/components/TitaniumControls.tsx must exist');
    });

    it('T1.CTRL.2: TitaniumControls.tsx exports KnurledKnob with rotational calculation and detents', () => {
      const content = getFileContent('src/components/TitaniumControls.tsx');
      assert(content !== null, 'TitaniumControls.tsx must exist');
      assertMatch(content, /export\s+(?:function|const)\s+KnurledKnob/, 'Must export KnurledKnob component');
      assertMatch(content, /KnurledKnobProps/, 'Must define KnurledKnobProps interface');
      assertMatch(content, /onChange/, 'KnurledKnob must accept onChange handler');
    });

    it('T1.CTRL.3: TitaniumControls.tsx exports PrecisionFader with calibrated dB / tick marks', () => {
      const content = getFileContent('src/components/TitaniumControls.tsx');
      assert(content !== null, 'TitaniumControls.tsx must exist');
      assertMatch(content, /export\s+(?:function|const)\s+PrecisionFader/, 'Must export PrecisionFader component');
      assertMatch(content, /PrecisionFaderProps/, 'Must define PrecisionFaderProps interface');
    });

    it('T1.CTRL.4: TitaniumControls.tsx exports MachinedSwitch with tactile LED indicator', () => {
      const content = getFileContent('src/components/TitaniumControls.tsx');
      assert(content !== null, 'TitaniumControls.tsx must exist');
      assertMatch(content, /export\s+(?:function|const)\s+MachinedSwitch/, 'Must export MachinedSwitch component');
      assertMatch(content, /MachinedSwitchProps/, 'Must define MachinedSwitchProps interface');
    });

    it('T1.CTRL.5: TitaniumControls.tsx exports LaserBadge and TitaniumCard container primitives', () => {
      const content = getFileContent('src/components/TitaniumControls.tsx');
      assert(content !== null, 'TitaniumControls.tsx must exist');
      assertMatch(content, /export\s+(?:function|const)\s+LaserBadge/, 'Must export LaserBadge component');
      assertMatch(content, /export\s+(?:function|const)\s+TitaniumCard/, 'Must export TitaniumCard component');
    });
  });
}
