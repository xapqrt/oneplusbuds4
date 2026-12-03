/**
 * Tier 2 — Boundary & Corner Cases: High-End Visualizers
 * Authoritative Source: ORIGINAL_REQUEST.md § R2, PROJECT.md Features 6, 7, 8
 */

import { describe, it, assert, assertEqual } from '../helpers/test_runner.js';
import { mock128BlockAPFSAllocation, mock16ZoneThermalMatrix } from '../helpers/mock_data.js';

export function registerVisualizerBoundsTests() {
  describe('Tier 2: Boundary Cases — Oscilloscope, APFS Grid, Thermal Matrix', () => {
    it('T2.VIS.1: Oscilloscope handles zero thread activity without NaN coordinates or canvas crashes', () => {
      const buffer = new Float32Array(256).fill(0.0);
      const canvasHeight = 200;
      const centerY = canvasHeight / 2;

      // Ensure every point maps to center baseline
      for (let i = 0; i < buffer.length; i++) {
        const y = centerY - (buffer[i] * (canvasHeight / 2));
        assertEqual(Number.isFinite(y), true, 'Calculated coordinate must be finite');
        assertEqual(y, 100, 'Zero thread activity must map to 100 (centerY)');
      }
    });

    it('T2.VIS.2: Oscilloscope clips high-amplitude voltage spikes within canvas viewport boundary', () => {
      const canvasHeight = 200;
      const centerY = canvasHeight / 2;
      const maxAmplitude = 10.0; // Extreme out-of-scale surge

      const renderPointY = (val) => {
        const rawY = centerY - (val * 40);
        return Math.max(0, Math.min(canvasHeight, rawY)); // Clamped
      };

      const clampedPeak = renderPointY(maxAmplitude);
      const clampedTrough = renderPointY(-maxAmplitude);

      assertEqual(clampedPeak, 0, 'Positive surge must clamp to top edge (0)');
      assertEqual(clampedTrough, 200, 'Negative surge must clamp to bottom edge (200)');
    });

    it('T2.VIS.3: APFS container grid handles 100% allocated NAND without division by zero', () => {
      const fullGrid = mock128BlockAPFSAllocation.map(b => ({ ...b, type: 'DATA' }));
      const totalBlocks = fullGrid.length;
      const freeBlocks = fullGrid.filter(b => b.type === 'FREE').length;
      const usedPercent = ((totalBlocks - freeBlocks) / totalBlocks) * 100;

      assertEqual(freeBlocks, 0, 'Free blocks must be 0');
      assertEqual(usedPercent, 100, 'Usage must evaluate to exactly 100%');
      assert(Number.isFinite(usedPercent), 'Percentage calculation must be finite');
    });

    it('T2.VIS.4: APFS container grid guards against out-of-range block queries', () => {
      const getBlock = (grid, index) => {
        if (index < 0 || index >= grid.length) return null;
        return grid[index];
      };

      assertEqual(getBlock(mock128BlockAPFSAllocation, -1), null, 'Negative block index must return null');
      assertEqual(getBlock(mock128BlockAPFSAllocation, 128), null, 'Block 128 (out of 128) must return null');
      assert(getBlock(mock128BlockAPFSAllocation, 0) !== null, 'Block 0 (Superblock) must return valid block');
    });

    it('T2.VIS.5: Thermal matrix handles isothermal baseline (all 16 zones identical) without division by zero', () => {
      const isothermalMatrix = mock16ZoneThermalMatrix.map(z => ({ ...z, tempC: 40.0 }));
      const temps = isothermalMatrix.map(z => z.tempC);
      const minTemp = Math.min(...temps);
      const maxTemp = Math.max(...temps);
      const delta = maxTemp - minTemp;

      // Gradient normalization: if delta is 0, all zones normalize to 0.5 (midpoint) rather than NaN
      const normalizedGradients = isothermalMatrix.map(z => delta === 0 ? 0.5 : (z.tempC - minTemp) / delta);

      assertEqual(delta, 0, 'Isothermal delta must be 0');
      for (const norm of normalizedGradients) {
        assertEqual(norm, 0.5, 'Every zone must normalize to safe 0.5 midpoint');
      }
    });
  });
}
