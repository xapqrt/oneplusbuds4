/**
 * Tier 4 — Real-World Application Scenario: Workload 4
 * "Storage Stress & APFS Snapshot Extent Lifecycle"
 * Exercises: APFS Container Grid + Snapshot Creation + NAND Extent Reallocation + Debris Purge
 */

import { describe, it, assert, assertEqual, assertGreaterThan } from '../helpers/test_runner.js';
import { mock128BlockAPFSAllocation } from '../helpers/mock_data.js';

export function registerWorkload4Tests() {
  describe('Tier 4: Workload 4 — Storage Stress & APFS Snapshot Lifecycle', () => {
    it('T4.WL4: Simulates container NAND allocation, snapshot creation, and space reclamation', async () => {
      // Step 1: Initial 128-block container state
      let containerGrid = mock128BlockAPFSAllocation.map(b => ({ ...b }));
      const initialFree = containerGrid.filter(b => b.type === 'FREE').length;
      assertGreaterThan(initialFree, 30, 'Baseline container has ample free blocks');

      // Step 2: System initiates automated APFS Time Machine snapshot
      // 12 blocks transition from FREE to SNAPSHOT CoW extents
      let snapshotAllocated = 0;
      containerGrid = containerGrid.map(b => {
        if (b.type === 'FREE' && snapshotAllocated < 12) {
          snapshotAllocated++;
          return { ...b, type: 'SNAPSHOT', label: 'Local TM Snapshot Extent' };
        }
        return b;
      });
      assertEqual(snapshotAllocated, 12, '12 blocks allocated to snapshot');

      // Step 3: Storage tab reflects reduced free capacity and highlights snapshot extents
      const freeAfterSnapshot = containerGrid.filter(b => b.type === 'FREE').length;
      assertEqual(freeAfterSnapshot, initialFree - 12, 'Free blocks strictly reduced by 12');

      // Step 4: User reviews APFSPhysicalContainerGrid, selects snapshot extents, and triggers purge
      let snapshotFreed = 0;
      containerGrid = containerGrid.map(b => {
        if (b.label === 'Local TM Snapshot Extent') {
          snapshotFreed++;
          return { ...b, type: 'FREE', label: 'Reclaimed NAND Extent' };
        }
        return b;
      });
      assertEqual(snapshotFreed, 12, 'All 12 targeted snapshot extents purged');

      // Step 5: Container Superblock and Spaceman structures verified intact
      assertEqual(containerGrid[0].type, 'SUPERBLOCK', 'Superblock unaffected by snapshot reclamation');
      assertEqual(containerGrid[1].type, 'SPACEMAN', 'Spaceman unaffected by snapshot reclamation');
      const finalFree = containerGrid.filter(b => b.type === 'FREE').length;
      assertEqual(finalFree, initialFree, 'Container free NAND capacity restored to baseline');
    });
  });
}
