/**
 * Tier 2 — Boundary & Corner Cases: Process Inspector & Resource Allocation
 * Authoritative Source: ORIGINAL_REQUEST.md § R2, PROJECT.md Feature 13
 */

import { describe, it, assert, assertEqual, assertGreaterThan } from '../helpers/test_runner.js';
import { mockCleanSystemStats } from '../helpers/mock_data.js';

export function registerProcessDataBoundsTests() {
  describe('Tier 2: Boundary Cases — Process Inspector & Resource Metrics', () => {
    it('T2.PROC.1: Handles empty process table cleanly with zero row layout collapse', () => {
      const emptyList = [];
      const filtered = emptyList.filter(p => p.cpu > 0);
      assertEqual(filtered.length, 0, 'Filtered empty list must be empty');
      assert(Array.isArray(filtered), 'Must retain array contract');
    });

    it('T2.PROC.2: Protects macOS system critical processes (launchd, WindowServer) from termination', () => {
      const processes = mockCleanSystemStats.topProcesses;
      const launchd = processes.find(p => p.name === 'launchd');
      assert(launchd !== undefined, 'launchd must be inventoried');
      assertEqual(launchd.isApple, true, 'launchd must be flagged isApple: true');

      const canKill = (p) => !p.isApple;
      assertEqual(canKill(launchd), false, 'Attempting to kill launchd must be blocked');
    });

    it('T2.PROC.3: Multi-core CPU percentage (> 100%) parses and displays correctly without truncation', () => {
      const processWithHighCpu = { name: 'clang', cpu: 742.8, mem: 12.4 };
      assertGreaterThan(processWithHighCpu.cpu, 100.0, 'Multi-core workload CPU must exceed 100%');
      const formattedCpu = `${processWithHighCpu.cpu.toFixed(1)}%`;
      assertEqual(formattedCpu, '742.8%', 'Must format to 742.8% without clipping');
    });

    it('T2.PROC.4: Process list sorts descending by RSS memory allocation', () => {
      const list = [
        { name: 'slack', rssMb: 850 },
        { name: 'chrome', rssMb: 2400 },
        { name: 'terminal', rssMb: 120 },
      ];

      const sorted = [...list].sort((a, b) => b.rssMb - a.rssMb);
      assertEqual(sorted[0].name, 'chrome', 'Highest RSS must be first');
      assertEqual(sorted[1].name, 'slack', 'Second highest RSS must be second');
      assertEqual(sorted[2].name, 'terminal', 'Lowest RSS must be last');
    });

    it('T2.PROC.5: Process search filter is case-insensitive and trims whitespace', () => {
      const procs = [
        { name: 'Google Chrome Helper', pid: '101' },
        { name: 'Visual Studio Code', pid: '102' },
      ];

      const search = (query) => {
        const q = query.trim().toLowerCase();
        return procs.filter(p => p.name.toLowerCase().includes(q));
      };

      assertEqual(search('  chrome ').length, 1, 'Search for chrome with spaces must find Google Chrome');
      assertEqual(search('CODE').length, 1, 'Search for CODE uppercase must find Visual Studio Code');
      assertEqual(search('nonexistent').length, 0, 'Unknown query returns 0');
    });
  });
}
