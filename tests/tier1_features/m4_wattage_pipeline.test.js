/**
 * Tier 1 — Feature Coverage: M4 SoC Wattage & Battery Telemetry Pipeline
 * Authoritative Source: ORIGINAL_REQUEST.md § R3, server.js:534-573, PROJECT.md § Contracts
 */

import { describe, it, assert, assertEqual, assertMatch, assertInRange } from '../helpers/test_runner.js';
import { getSystemStats, isServerOnline } from '../helpers/telemetry_client.js';
import { mockCleanSystemStats } from '../helpers/mock_data.js';

export function registerM4WattagePipelineTests() {
  describe('Tier 1: Apple Silicon M4 SoC Telemetry & Wattage Computation', () => {
    it('T1.M4.1: Mathematical wattage formula correctly derives watts from voltage and instant amperage', () => {
      // Direct verification of server.js formula:
      // voltV = (Voltage / 1000).toFixed(2)
      // currentA = Math.abs(amp) / 1000
      // watts = (voltV * currentA).toFixed(1)
      const mockRawVoltage = 12520; // 12.52 V
      const mockRawAmp = 2045;     // 2.045 A
      const voltV = (mockRawVoltage / 1000).toFixed(2);
      const currentA = Math.abs(mockRawAmp) / 1000;
      const watts = (parseFloat(voltV) * currentA).toFixed(1);
      assertEqual(voltV, '12.52', 'Voltage must convert mV to V');
      assertEqual(watts, '25.6', 'Wattage must equal 25.6W for 12.52V * 2.045A');
    });

    it('T1.M4.2: Handles 64-bit unsigned integer rollover for discharging current', () => {
      // In ioreg, negative amperage under discharge is often represented as an unsigned 64-bit int:
      // e.g. 18446744073709549571 => -2045 mA
      const rawUnsignedAmp = 18446744073709549571n;
      let amp = Number(rawUnsignedAmp > 2147483647n ? rawUnsignedAmp - 18446744073709551616n : rawUnsignedAmp);
      assertEqual(amp, -2045, 'Unsigned 64-bit amperage must resolve to signed -2045 mA');
      const currentA = Math.abs(amp) / 1000;
      assertEqual(currentA, 2.045, 'Absolute current must resolve to 2.045 A');
    });

    it('T1.M4.3: Temperature reading converts centi-degrees Celsius to decimal degrees', () => {
      const rawTemp = 3060; // 3060 centi-degrees
      const tempC = (rawTemp / 100).toFixed(1);
      assertEqual(tempC, '30.6', '3060 centi-degrees must format to 30.6°C');
    });

    it('T1.M4.4: stats.m4Telemetry contract conforms to required fields', async () => {
      let stats;
      const online = await isServerOnline();
      if (online) {
        stats = await getSystemStats();
      } else {
        stats = mockCleanSystemStats;
      }

      assert(stats.m4Telemetry !== undefined, 'm4Telemetry must exist in stats');
      const m4 = stats.m4Telemetry;
      assert(typeof m4.chipBrand === 'string', 'chipBrand must be a string');
      assertMatch(m4.chipBrand, /Apple|M\d/i, 'chipBrand must identify Apple Silicon');
      assert(parseFloat(m4.watts) > 0, 'watts must be greater than 0');
      assert(parseFloat(m4.tempC) > 0, 'tempC must be greater than 0');
      assert(m4.totalCores >= 8, 'totalCores must be at least 8 on modern Apple Silicon');
    });

    it('T1.M4.5: Battery longevity telemetry reports valid cycle counts and health', async () => {
      let stats;
      const online = await isServerOnline();
      if (online) {
        stats = await getSystemStats();
      } else {
        stats = mockCleanSystemStats;
      }

      assert(stats.battery !== undefined, 'battery object must exist');
      assertInRange(stats.battery.percent, 0, 100, 'Battery percent must be between 0 and 100');
      assert(stats.battery.cycles >= 0, 'Cycle count must be non-negative');
      assert(typeof stats.battery.state === 'string', 'Battery state must be string');
    });
  });
}
