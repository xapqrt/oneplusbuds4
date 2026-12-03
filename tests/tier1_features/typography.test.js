/**
 * Tier 1 — Feature Coverage: Typography & Numeric Readouts
 * Authoritative Source: ORIGINAL_REQUEST.md § R1, PROJECT.md § Architecture
 */

import { describe, it, assert, assertMatch } from '../helpers/test_runner.js';
import { getFileContent, getAllSourceFiles } from '../helpers/ast_analyzer.js';
import fs from 'node:fs';

export function registerTypographyTests() {
  describe('Tier 1: Typography — Apple Pro Font Stacks & Tabular Readouts', () => {
    it('T1.TYPO.1: tailwind.config.js or src/index.css specifies SF Pro Display / Text in sans font stack', () => {
      const config = getFileContent('tailwind.config.js');
      const css = getFileContent('src/index.css');
      const hasSFPro = (config && /SF Pro Display/i.test(config)) || (css && /SF Pro Display/i.test(css));
      assert(hasSFPro, 'Must configure SF Pro Display in font stack');
    });

    it('T1.TYPO.2: tailwind.config.js or src/index.css specifies SF Mono in mono font stack', () => {
      const config = getFileContent('tailwind.config.js');
      const css = getFileContent('src/index.css');
      const hasSFMono = (config && /SF Mono/i.test(config)) || (css && /SF Mono/i.test(css));
      assert(hasSFMono, 'Must configure SF Mono in mono font stack');
    });

    it('T1.TYPO.3: High-density numeric telemetry cards apply tabular-nums to eliminate layout jitter', () => {
      const files = getAllSourceFiles('src/components');
      let tabularCount = 0;
      for (const f of files) {
        const content = fs.readFileSync(f, 'utf8');
        if (content.includes('tabular-nums')) {
          tabularCount++;
        }
      }
      assert(tabularCount >= 3, `Expected at least 3 components using tabular-nums, found ${tabularCount}`);
    });

    it('T1.TYPO.4: Monospaced laser-etched badges apply uppercase tracking-widest or tracking-wider', () => {
      const badgeCode = getFileContent('src/components/TitaniumControls.tsx') || getFileContent('src/components/UIElements.tsx');
      assert(badgeCode !== null, 'UIElements or TitaniumControls must exist');
      const hasTracking = /font-mono.*tracking-(?:wider|widest)/.test(badgeCode) || /tracking-(?:wider|widest).*font-mono/.test(badgeCode);
      assert(hasTracking, 'Monospaced badges must specify tracking-wider or tracking-widest');
    });

    it('T1.TYPO.5: HTML body element or root CSS enforces subpixel/antialiased text rendering', () => {
      const html = getFileContent('index.html');
      const css = getFileContent('src/index.css');
      const hasAntialiased = (html && /antialiased/.test(html)) || (css && /-webkit-font-smoothing:\s*antialiased/.test(css));
      assert(hasAntialiased, 'Text rendering must enforce antialiased smoothing');
    });
  });
}
