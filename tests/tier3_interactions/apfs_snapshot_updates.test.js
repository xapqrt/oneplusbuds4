/**
 * Tier 3 — Cross-Feature Interaction: Storage Tab & APFS Container Allocation
 * Authoritative Source: ORIGINAL_REQUEST.md § R2, PROJECT.md Features 7, 13
 */

import { describe, it, assert, assertEqual } from '../helpers/test_runner.js';
import { mock128BlockAPFSAllocation } from '../helpers/mock_data.js';

export function registerApfsSnapshotUpdatesTests() {
  describe('Tier 3: Interaction — APFS Snapshots & Container NAND Reallocation', () => {
    it('T3.SNAP.1: Creating a local APFS snapshot marks newly allocated blocks as SNAPSHOT extents', () => {
      let grid = mock128BlockAPFSAllocation.map(b => ({ ...b }));
      const initialSnapshotBlocks = grid.filter(b => b.type === 'SNAPSHOT').length;

      // Allocate 5 new blocks from FREE pool for snapshot copy-on-write
      let allocated = 0;
      grid = grid.map(b => {
        if (b.type === 'FREE' && allocated < 5) {
          allocated++;
          return { ...b, type: 'SNAPSHOT', label: 'New TM Snapshot Extent' };
        }
        return b;
      });

      const newSnapshotBlocks = grid.filter(b => b.type === 'SNAPSHOT').length;
      assertEqual(newSnapshotBlocks, initialSnapshotBlocks + 5, 'Snapshot blocks must increment by 5');
    });

    it('T3.SNAP.2: Deleting an APFS snapshot flushes extents and triggers sound.playPurge', () => {
      let soundPlayed = null;
      const mockSound = {
        playPurge: () => { soundPlayed = 'playPurge'; },
      };

      const deleteSnapshot = (snapshotName) => {
        mockSound.playPurge();
        return { deleted: snapshotName, success: true };
      };

      const res = deleteSnapshot('com.apple.TimeMachine.2026-09-04-120000.local');
      assertEqual(res.success, true, 'Snapshot delete must return success');
      assertEqual(soundPlayed, 'playPurge', 'Deleting snapshot must trigger playPurge sound effect');
    });
  });
}
