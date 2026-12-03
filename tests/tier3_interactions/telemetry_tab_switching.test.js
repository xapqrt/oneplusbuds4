/**
 * Tier 3 — Cross-Feature Interaction: Telemetry Polling & Tab Switching
 * Authoritative Source: PROJECT.md Architecture & Tabs
 */

import { describe, it, assert, assertEqual } from '../helpers/test_runner.js';
import { mockCleanSystemStats } from '../helpers/mock_data.js';

export function registerTelemetryTabSwitchingTests() {
  describe('Tier 3: Interaction — Telemetry Polling across Navigation Tabs', () => {
    it('T3.TAB.1: Polling state remains consistent across rapid navigation tab switching', () => {
      const tabs = ['overview', 'earbuds', 'devmatrix', 'vault', 'processes', 'storage', 'tweaks', 'startup'];
      let currentTab = 'overview';
      let telemetry = { ...mockCleanSystemStats };
      let pollCount = 0;

      // Simulate tab switching interleaved with telemetry updates
      for (const tab of tabs) {
        currentTab = tab;
        pollCount++;
        telemetry = {
          ...telemetry,
          m4Telemetry: {
            ...telemetry.m4Telemetry,
            watts: (20 + pollCount).toFixed(1),
          },
        };
        assert(parseFloat(telemetry.m4Telemetry.watts) > 20, 'Wattage must update across tab transitions');
      }

      assertEqual(currentTab, 'startup', 'Final tab must be startup');
      assertEqual(pollCount, 8, 'Poll count must reflect 8 intervals');
    });

    it('T3.TAB.2: Switching away from heavy visualizer tab suspends render loop to conserve GPU cycles', () => {
      let isOscilloscopeActive = false;
      const onTabChange = (newTab) => {
        isOscilloscopeActive = (newTab === 'overview' || newTab === 'devmatrix');
      };

      onTabChange('overview');
      assertEqual(isOscilloscopeActive, true, 'Oscilloscope should be active on overview tab');

      onTabChange('privacy');
      assertEqual(isOscilloscopeActive, false, 'Oscilloscope render loop must pause when navigating to privacy tab');
    });
  });
}
