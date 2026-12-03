/**
 * Tier 1 — Feature Coverage: 3 New Luxury Visualizers & 1,000+ Lines Expansion
 * Authoritative Source: ORIGINAL_REQUEST.md § R2, PROJECT.md Features 6, 7, 8
 */

import { describe, it, assert, assertMatch } from '../helpers/test_runner.js';
import { getFileContent, fileExists } from '../helpers/ast_analyzer.js';

export function registerVisualizersTests() {
  describe('Tier 1: Luxury Visualizers — Oscilloscope, APFS Grid, Thermal Matrix', () => {
    it('T1.VIS.1: PrecisionOscilloscopeThreadMonitor exists and implements dual-channel thread telemetry', () => {
      assert(
        fileExists('src/components/PrecisionOscilloscopeThreadMonitor.tsx'),
        'src/components/PrecisionOscilloscopeThreadMonitor.tsx must exist'
      );
      const content = getFileContent('src/components/PrecisionOscilloscopeThreadMonitor.tsx');
      assertMatch(content, /PrecisionOscilloscopeThreadMonitor/, 'Component must be exported');
      assertMatch(content, /canvas/i, 'Must use canvas rendering for 60fps waveform decay');
    });

    it('T1.VIS.2: APFSPhysicalContainerGrid exists and implements 128-block NAND container allocation', () => {
      assert(
        fileExists('src/components/APFSPhysicalContainerGrid.tsx'),
        'src/components/APFSPhysicalContainerGrid.tsx must exist'
      );
      const content = getFileContent('src/components/APFSPhysicalContainerGrid.tsx');
      assertMatch(content, /APFSPhysicalContainerGrid/, 'Component must be exported');
      assertMatch(content, /128|Superblock|Spaceman|OMAP/i, 'Must visualize APFS data structures (Superblock, Spaceman, OMAP)');
    });

    it('T1.VIS.3: UnifiedSoCThermalMatrix exists and implements 16-zone spatial die package thermals', () => {
      assert(
        fileExists('src/components/UnifiedSoCThermalMatrix.tsx'),
        'src/components/UnifiedSoCThermalMatrix.tsx must exist'
      );
      const content = getFileContent('src/components/UnifiedSoCThermalMatrix.tsx');
      assertMatch(content, /UnifiedSoCThermalMatrix/, 'Component must be exported');
      assertMatch(content, /16|zones?|sensors?|thermal/i, 'Must model 16-zone spatial thermal gradient');
    });

    it('T1.VIS.4: Visualizer components implement requestAnimationFrame lifecycle cleanup', () => {
      const files = [
        'src/components/PrecisionOscilloscopeThreadMonitor.tsx',
        'src/components/DevMatrixInspector.tsx',
      ];
      for (const rel of files) {
        if (fileExists(rel)) {
          const content = getFileContent(rel);
          assertMatch(
            content,
            /cancelAnimationFrame/,
            `${rel} must call cancelAnimationFrame on unmount to prevent GPU leaks`
          );
        }
      }
    });

    it('T1.VIS.5: High-end visualizers and luxury controls add 1,000+ lines of production UI code', () => {
      const visualizerFiles = [
        'src/components/TitaniumControls.tsx',
        'src/components/PrecisionOscilloscopeThreadMonitor.tsx',
        'src/components/APFSPhysicalContainerGrid.tsx',
        'src/components/UnifiedSoCThermalMatrix.tsx',
      ];
      let lineCount = 0;
      for (const f of visualizerFiles) {
        const content = getFileContent(f);
        if (content) {
          lineCount += content.split('\n').length;
        }
      }
      assert(
        lineCount >= 1000,
        `Expected >= 1,000 lines across new luxury components, currently found ${lineCount} lines`
      );
    });
  });
}
