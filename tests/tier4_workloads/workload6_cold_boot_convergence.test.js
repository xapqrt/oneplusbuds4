/**
 * Tier 4 — Real-World Application Scenario: Workload 6
 * "Full Dashboard Cold Boot & Telemetry Convergence"
 * Exercises: Server Port 3334 + Static Assets + WebSocket Handshake + API Contract + Production Build Sanity
 */

import { describe, it, assert, assertEqual } from '../helpers/test_runner.js';
import { isServerOnline, getSystemStats, collectWebSocketMessages } from '../helpers/telemetry_client.js';
import { fileExists, getFileContent } from '../helpers/ast_analyzer.js';

export function registerWorkload6Tests() {
  describe('Tier 4: Workload 6 — Full Dashboard Cold Boot & Telemetry Convergence', () => {
    it('T4.WL6: Cold boot verifies live server, WebSocket stream, API contracts, and static assets', async () => {
      // Step 1: Check server runtime accessibility
      const online = await isServerOnline();
      assert(online, 'server.js must be running and responding on port 3334');

      // Step 2: Verify live /api/stats contract integrity
      const stats = await getSystemStats();
      assert(stats.m4Telemetry !== undefined, 'm4Telemetry must be present');
      assert(stats.battery !== undefined, 'battery must be present');
      assert(stats.devPorts !== undefined, 'devPorts must be present');
      assert(stats.clipboard !== undefined, 'clipboard must be present');
      assert(stats.ram !== undefined, 'ram must be present');
      assert(stats.disk !== undefined, 'disk must be present');

      // Step 3: Verify WebSocket streaming connection
      const wsMsgs = await collectWebSocketMessages({ maxMessages: 1, timeoutMs: 3000 });
      assert(wsMsgs.length > 0, 'WebSocket must establish live connection on port 3334');

      // Step 4: Verify production bundle assets exist
      assert(fileExists('dist/index.html'), 'dist/index.html must be generated and present');
      const indexHtml = getFileContent('dist/index.html');
      assert(indexHtml !== null && indexHtml.length > 100, 'dist/index.html must be non-empty production HTML');

      // Step 5: Verify entry JS and CSS references in dist/index.html
      assert(/assets\/index-.*\.js/.test(indexHtml), 'dist/index.html must reference bundled JS');
      assert(/assets\/index-.*\.css/.test(indexHtml), 'dist/index.html must reference bundled CSS');
    });
  });
}
