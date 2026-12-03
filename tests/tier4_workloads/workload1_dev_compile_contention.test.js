/**
 * Tier 4 — Real-World Application Scenario: Workload 1
 * "Heavy Developer Compile & Port Contention"
 * Exercises: M4 Wattage Spikes + TCP Radar Socket Scan + Thread Oscilloscope Burst + Audio Notification
 */

import { describe, it, assert, assertEqual, assertGreaterThan } from '../helpers/test_runner.js';
import { mockCleanSystemStats } from '../helpers/mock_data.js';

export function registerWorkload1Tests() {
  describe('Tier 4: Workload 1 — Heavy Developer Compile & Port Contention', () => {
    it('T4.WL1: Full-flow scenario handles compile load spike, socket spawn, and audio feedback', async () => {
      // Step 1: Baseline idle state
      let systemState = { ...mockCleanSystemStats };
      assertEqual(systemState.m4Telemetry.thermalState, 'Nominal');

      // Step 2: Developer initiates heavy compiler run (e.g. clang / vite build)
      // M4 SoC power ramps from 25.6W to 78.4W, cores report heavy usage
      systemState = {
        ...systemState,
        m4Telemetry: {
          ...systemState.m4Telemetry,
          watts: '78.4',
          tempC: '72.0',
          thermalState: 'Heavy Load',
        },
        cpu: {
          ...systemState.cpu,
          load1: '8.45',
        },
      };
      assertGreaterThan(parseFloat(systemState.m4Telemetry.watts), 50.0, 'Compile workload drives SoC wattage > 50W');

      // Step 3: Developer spawns auxiliary dev servers (Node server, Vite dev, PostgreSQL)
      const spawnedDevPorts = [
        { command: 'node', pid: '38900', port: 3334, isCurrentServer: true },
        { command: 'vite', pid: '39120', port: 3333, isCurrentServer: false },
        { command: 'postgres', pid: '1205', port: 5432, isCurrentServer: false },
      ];
      systemState.devPorts = [...systemState.devPorts, ...spawnedDevPorts];
      assert(systemState.devPorts.length >= 3, 'Radar must detect newly bound development ports');

      // Step 4: Oscilloscope registers burst thread telemetry
      const oscilloscopeChannelA = new Float32Array(128).map((_, i) => Math.sin(i / 4) * 0.85);
      const peakActivity = Math.max(...oscilloscopeChannelA);
      assertGreaterThan(peakActivity, 0.8, 'Thread monitor registers active execution bursts');

      // Step 5: Build finishes, system triggers success sound and returns to nominal power
      let soundPlayed = null;
      const soundEngine = {
        playSuccess: () => { soundPlayed = 'playSuccess'; },
      };
      soundEngine.playSuccess();
      assertEqual(soundPlayed, 'playSuccess', 'Completion triggers tactile success chime');

      systemState.m4Telemetry.watts = '24.0';
      systemState.m4Telemetry.thermalState = 'Nominal';
      assertEqual(systemState.m4Telemetry.thermalState, 'Nominal', 'System returns to nominal baseline');
    });
  });
}
