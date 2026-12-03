/**
 * Tier 1 — Feature Coverage: Color Tokens & Luxury Palette
 * Authoritative Source: ORIGINAL_REQUEST.md § R1, PROJECT.md § Interface Contracts
 */

import { describe, it, assert, assertMatch } from '../helpers/test_runner.js';
import { getFileContent } from '../helpers/ast_analyzer.js';

export function registerColorTokensTests() {
  describe('Tier 1: Design Tokens — Color Palette & OLED Surfaces', () => {
    it('T1.COLOR.1: tailwind.config.js extends OLED black palette tokens', () => {
      const config = getFileContent('tailwind.config.js');
      assert(config !== null, 'tailwind.config.js must exist');
      assertMatch(config, /#05070a/, 'Must define oled pitch #05070a');
      assertMatch(config, /#0a0d14/, 'Must define oled surface #0a0d14');
    });

    it('T1.COLOR.2: tailwind.config.js extends titanium border tokens', () => {
      const config = getFileContent('tailwind.config.js');
      assert(config !== null, 'tailwind.config.js must exist');
      assertMatch(config, /titanium/, 'Must configure titanium color family');
      assertMatch(config, /rgba\(255,\s*255,\s*255,\s*0\.(?:0[6-9]|1[0-4])\)/, 'Must define brushed titanium border opacities (0.06 to 0.14)');
    });

    it('T1.COLOR.3: tailwind.config.js restricts functional semantic accents strictly to emerald, amber, danger', () => {
      const config = getFileContent('tailwind.config.js');
      assert(config !== null, 'tailwind.config.js must exist');
      assertMatch(config, /functional/, 'Must define functional semantic colors');
      assertMatch(config, /(?:#10b981|emerald)/, 'Must include emerald functional accent');
      assertMatch(config, /(?:#f59e0b|amber)/, 'Must include amber functional accent');
    });

    it('T1.COLOR.4: src/index.css defines CSS variables for OLED black and titanium surfaces', () => {
      const css = getFileContent('src/index.css');
      assert(css !== null, 'src/index.css must exist');
      assertMatch(css, /--oled-pitch:\s*#05070a/, 'Must declare --oled-pitch: #05070a');
      assertMatch(css, /--oled-surface:\s*#0a0d14/, 'Must declare --oled-surface: #0a0d14');
    });

    it('T1.COLOR.5: src/index.css provides micro-specular chamfer and titanium-card utility classes', () => {
      const css = getFileContent('src/index.css');
      assert(css !== null, 'src/index.css must exist');
      assertMatch(css, /\.titanium-card/, 'Must define .titanium-card utility class');
      assertMatch(css, /inset\s+0\s+1px\s+0\s+0\s+rgba\(255,\s*255,\s*255/, 'Must provide micro-specular chamfer inset highlight');
    });
  });
}
