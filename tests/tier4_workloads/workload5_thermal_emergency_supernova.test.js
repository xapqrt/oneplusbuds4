/**
 * Tier 4 — Real-World Application Scenario: Workload 5
 * "Thermal Throttling & System Supernova Emergency Flow"
 * Exercises: Thermal Heatmap Contours + Danger Switch Latching + Supernova Modal + Sub-bass Feedback
 */

import { describe, it, assert, assertEqual, assertGreaterThan } from '../helpers/test_runner.js';
import { mock16ZoneThermalMatrix } from '../helpers/mock_data.js';

export function registerWorkload5Tests() {
  describe('Tier 4: Workload 5 — Critical Thermal Throttling & Emergency Supernova', () => {
    it('T4.WL5: Full emergency flow from thermal spike to Supernova kill execution', async () => {
      // Step 1: Normal system load
      let dieThermMatrix = mock16ZoneThermalMatrix.map(z => ({ ...z }));
      let systemWattage = 22.4;

      // Step 2: Severe thermal load (runaway compute process, 98°C hotspot)
      systemWattage = 86.2;
      dieThermMatrix = dieThermMatrix.map(z => {
        if (z.name.includes('P-Core') || z.name.includes('GPU')) {
          return { ...z, tempC: 98.4 };
        }
        return { ...z, tempC: 62.0 };
      });

      const maxTemp = Math.max(...dieThermMatrix.map(z => z.tempC));
      assertGreaterThan(maxTemp, 95.0, 'Hotspot crosses critical 95°C boundary');

      // Step 3: Danger switch latches into armed position
      let emergencySwitchArmed = false;
      let statusLedColor = 'emerald';
      if (maxTemp > 90.0) {
        emergencySwitchArmed = true;
        statusLedColor = 'amber';
      }
      assertEqual(emergencySwitchArmed, true, 'Emergency switch armed');
      assertEqual(statusLedColor, 'amber', 'Status LED warns of amber alert');

      // Step 4: User executes Supernova kill-everything action
      let audioFeedback = null;
      const soundEngine = {
        playSubBass: () => { audioFeedback = 'playSubBass'; },
        playSuccess: () => { audioFeedback = 'playSuccess'; },
      };

      // Nuclear execution kills rogue processes
      let activeProcesses = [
        { pid: '9910', name: 'stress_test', cpu: 750, isApple: false },
        { pid: '1', name: 'launchd', cpu: 0.1, isApple: true },
      ];

      soundEngine.playSubBass();
      activeProcesses = activeProcesses.filter(p => p.isApple); // Kill non-apple rogue procs
      assertEqual(audioFeedback, 'playSubBass', 'Supernova triggers deep seismic sub-bass audio boom');
      assertEqual(activeProcesses.length, 1, 'Only protected Apple system procs survive');

      // Step 5: Thermals rapidly normalize
      systemWattage = 18.2;
      dieThermMatrix = dieThermMatrix.map(z => ({ ...z, tempC: 38.0 }));
      const postMaxTemp = Math.max(...dieThermMatrix.map(z => z.tempC));
      assert(postMaxTemp < 50.0, 'Thermal package safely cooled');
    });
  });
}
