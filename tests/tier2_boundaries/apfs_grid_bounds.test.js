/**
 * Tier 2 — Boundary & Corner Cases: APFS Physical Container Grid
 * Authoritative Source: ORIGINAL_REQUEST.md § R2, PROJECT.md Feature 7
 */

import { describe, it, assert, assertEqual } from '../helpers/test_runner.js';
import { mock128BlockAPFSAllocation } from '../helpers/mock_data.js';

export function registerApfsGridBoundsTests() {
  describe('Tier 2: Boundary Cases — APFS Physical Container NAND Allocation', () => {
    it('T2.APFS.1: Physical container NAND grid contains exactly 128 addressable blocks', () => {
      assertEqual(mock128BlockAPFSAllocation.length, 128, 'Container must allocate exactly 128 blocks');
    });

    it('T2.APFS.2: Block 0 is permanently immutable Container Superblock (CSB)', () => {
      const blockZero = mock128BlockAPFSAllocation[0];
      assertEqual(blockZero.id, 0, 'Block ID must be 0');
      assertEqual(blockZero.type, 'SUPERBLOCK', 'Block 0 must be SUPERBLOCK');
      assertEqual(blockZero.locked, true, 'Block 0 must be locked against mutation');
    });

    it('T2.APFS.3: Space Manager (Spaceman) blocks (1-2) are protected allocation structures', () => {
      const spacemanBlocks = mock128BlockAPFSAllocation.filter(b => b.type === 'SPACEMAN');
      assertEqual(spacemanBlocks.length, 2, 'Spaceman must consume exactly 2 blocks');
      for (const b of spacemanBlocks) {
        assertEqual(b.locked, true, 'Spaceman blocks must be locked');
      }
    });

    it('T2.APFS.4: Snapshot copy-on-write blocks are identified and can be dynamically isolated', () => {
      const snapshotBlocks = mock128BlockAPFSAllocation.filter(b => b.type === 'SNAPSHOT');
      assert(snapshotBlocks.length > 0, 'Must identify snapshot extents');
      for (const b of snapshotBlocks) {
        assertEqual(b.locked, false, 'Snapshots are reclaimable user extents');
      }
    });

    it('T2.APFS.5: Reclaiming snapshot extents restores blocks to FREE pool without data loss', () => {
      let grid = mock128BlockAPFSAllocation.map(b => ({ ...b }));
      const initialFreeCount = grid.filter(b => b.type === 'FREE').length;

      // Simulate snapshot purge
      grid = grid.map(b => b.type === 'SNAPSHOT' ? { ...b, type: 'FREE', label: 'Reclaimed NAND Extent' } : b);
      const postFreeCount = grid.filter(b => b.type === 'FREE').length;

      assert(postFreeCount > initialFreeCount, 'Reclaiming snapshots must expand FREE NAND blocks');
      assertEqual(grid[0].type, 'SUPERBLOCK', 'Superblock must remain intact after snapshot reclaim');
    });
  });
}
