/**
 * Tier 1 — Feature Coverage: Absence of Neon Glow Classes & Arbitrary Halos
 * Authoritative Source: ORIGINAL_REQUEST.md § R1, Acceptance Criteria § Visual Cohesion
 */

import { describe, it, assert, assertNotMatch } from '../helpers/test_runner.js';
import { getFileContent, getAllSourceFiles } from '../helpers/ast_analyzer.js';
import fs from 'node:fs';

export function registerNeonGlowPurgeTests() {
  describe('Tier 1: Purge Neon Glow Classes & Arbitrary Chromatic Shadows', () => {
    it('T1.NEON.1: src/index.css has completely stripped .neon-glow-cyan', () => {
      const css = getFileContent('src/index.css');
      assert(css !== null, 'src/index.css must exist');
      assertNotMatch(css, /\.neon-glow-cyan\b/, '.neon-glow-cyan must be purged from index.css');
    });

    it('T1.NEON.2: src/index.css has completely stripped .neon-glow-rose and .neon-glow-purple', () => {
      const css = getFileContent('src/index.css');
      assert(css !== null, 'src/index.css must exist');
      assertNotMatch(css, /\.neon-glow-rose\b/, '.neon-glow-rose must be purged from index.css');
      assertNotMatch(css, /\.neon-glow-purple\b/, '.neon-glow-purple must be purged from index.css');
    });

    it('T1.NEON.3: src/index.css has stripped .neon-glow-emerald class definition', () => {
      const css = getFileContent('src/index.css');
      assert(css !== null, 'src/index.css must exist');
      assertNotMatch(css, /\.neon-glow-emerald\b/, '.neon-glow-emerald must be purged from index.css');
    });

    it('T1.NEON.4: Zero .neon-glow-* classes remain referenced across all component TSX files', () => {
      const files = getAllSourceFiles('src');
      const offendingFiles = [];
      for (const f of files) {
        const content = fs.readFileSync(f, 'utf8');
        if (/neon-glow-[a-z]+/i.test(content)) {
          offendingFiles.push(f);
        }
      }
      assert(
        offendingFiles.length === 0,
        `Found ${offendingFiles.length} files still referencing neon-glow classes: ${offendingFiles.join(', ')}`
      );
    });

    it('T1.NEON.5: UI components eliminate arbitrary multi-colored glowing halos on container headers', () => {
      const files = getAllSourceFiles('src/components');
      const arbitraryGlows = [];
      for (const f of files) {
        const content = fs.readFileSync(f, 'utf8');
        const matches = content.match(/shadow-\[0_0_\d+px_rgba\((?:6,182,212|168,85,247|244,63,94|192,132,252)[^\]]*\)\]/g);
        if (matches) {
          arbitraryGlows.push({ file: f, matches });
        }
      }
      assert(
        arbitraryGlows.length === 0,
        `Detected remaining arbitrary colored glow shadows in: ${arbitraryGlows.map(g => g.file).join(', ')}`
      );
    });
  });
}
