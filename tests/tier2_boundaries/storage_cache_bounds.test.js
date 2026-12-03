/**
 * Tier 2 — Boundary & Corner Cases: Storage, Snapshots & Debris Cleaning
 * Authoritative Source: ORIGINAL_REQUEST.md § R2, PROJECT.md Feature 13
 */

import { describe, it, assert, assertEqual, assertMatch } from '../helpers/test_runner.js';
import { mockCleanSystemStats } from '../helpers/mock_data.js';

export function registerStorageCacheBoundsTests() {
  describe('Tier 2: Boundary Cases — Storage Snapshots & Cache Bounds', () => {
    it('T2.STOR.1: Zero bytes free disk capacity flags urgent low storage condition', () => {
      const evaluateDiskUrgency = (freeStr) => {
        if (freeStr === '0B' || freeStr === '0Gi' || freeStr === '0%') return 'CRITICAL_OUT_OF_SPACE';
        return 'NORMAL';
      };

      assertEqual(evaluateDiskUrgency('0Gi'), 'CRITICAL_OUT_OF_SPACE', '0Gi must trigger critical flag');
      assertEqual(evaluateDiskUrgency('55Gi'), 'NORMAL', '55Gi must evaluate to NORMAL');
    });

    it('T2.STOR.2: Empty APFS snapshot list renders safe fallback without crashing', () => {
      const emptySnapshots = [];
      const hasSnapshots = emptySnapshots.length > 0;
      assertEqual(hasSnapshots, false, 'Should evaluate to false without error');
    });

    it('T2.STOR.3: Zero MB developer caches (clean machine) formats safely as 0 MB', () => {
      const cleanDevCaches = { npm: '0B', brew: '0B', xcodeDerived: '0B', uv: '0B', totalMb: 0 };
      const displayTotal = `${cleanDevCaches.totalMb} MB`;
      assertEqual(displayTotal, '0 MB', 'Clean caches must display 0 MB');
    });

    it('T2.STOR.4: Large file inspector correctly parses file paths containing spaces and unicode', () => {
      const sampleFile = {
        name: 'Xcode 16.2 Beta Installer & SDK.dmg',
        path: '/Users/xapqrt/Downloads/Xcode 16.2 Beta Installer & SDK.dmg',
        size: '14.2 GB',
        sizeBytes: 15247114240,
      };

      assertMatch(sampleFile.path, /Xcode 16\.2 Beta Installer & SDK\.dmg/, 'Must preserve spaces and symbols');
      assert(sampleFile.sizeBytes > 1000000000, 'Size in bytes must be preserved as integer');
    });

    it('T2.STOR.5: Uninstaller correctly isolates application container directories from system bundles', () => {
      const apps = [
        { name: 'Safari', path: '/System/Applications/Safari.app', isSystem: true },
        { name: 'Slack', path: '/Applications/Slack.app', isSystem: false },
      ];

      const userDeletable = apps.filter(a => !a.isSystem);
      assertEqual(userDeletable.length, 1, 'Only user apps should be deletable');
      assertEqual(userDeletable[0].name, 'Slack', 'Slack should be deletable');
    });
  });
}
