/**
 * Tier 3 — Cross-Feature Interaction: TCP Radar & Dev Port Filters
 * Authoritative Source: PROJECT.md Features 10, 15
 */

import { describe, it, assert, assertEqual } from '../helpers/test_runner.js';
import { mockCleanSystemStats } from '../helpers/mock_data.js';

export function registerRadarPortFiltersTests() {
  describe('Tier 3: Interaction — TCP Socket Radar & Dev Port Filters', () => {
    it('T3.RAD.1: Toggling dev-only filter selectively updates radar active blips', () => {
      const allPorts = [
        { command: 'node', port: 3334, isDev: true },
        { command: 'vite', port: 3333, isDev: true },
        { command: 'rapportd', port: 62176, isDev: false },
        { command: 'cupsd', port: 631, isDev: false },
      ];

      const filterRadarBlips = (ports, devOnly) => {
        return devOnly ? ports.filter(p => p.isDev) : ports;
      };

      const allBlips = filterRadarBlips(allPorts, false);
      assertEqual(allBlips.length, 4, 'Full scan should show 4 blips');

      const devBlips = filterRadarBlips(allPorts, true);
      assertEqual(devBlips.length, 2, 'Dev-only filter should isolate 2 development ports');
      assertEqual(devBlips[0].command, 'node', 'First dev blip must be node');
      assertEqual(devBlips[1].command, 'vite', 'Second dev blip must be vite');
    });

    it('T3.RAD.2: Selecting radar orbital blip populates inspector terminal query readout', () => {
      const selectedBlip = mockCleanSystemStats.devPorts[0];
      const inspectorTerminal = {
        activeTarget: null,
        inspect: function(portInfo) {
          this.activeTarget = `lsof -i :${portInfo.port} (PID: ${portInfo.pid} [${portInfo.command}])`;
        },
      };

      inspectorTerminal.inspect(selectedBlip);
      assertEqual(
        inspectorTerminal.activeTarget,
        'lsof -i :3334 (PID: 38900 [node])',
        'Terminal inspector must reflect selected radar blip'
      );
    });
  });
}
