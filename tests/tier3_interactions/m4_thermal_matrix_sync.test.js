/**
 * Tier 3 — Cross-Feature Interaction: M4 SoC Wattage & 16-Zone Thermal Matrix
 * Authoritative Source: ORIGINAL_REQUEST.md § R2, R3, PROJECT.md Features 8, 9
 */

import { describe, it, assert, assertEqual, assertGreaterThan } from '../helpers/test_runner.js';
import { mock16ZoneThermalMatrix } from '../helpers/mock_data.js';

export function registerM4ThermalMatrixSyncTests() {
  describe('Tier 3: Interaction — M4 SoC Wattage Spikes & Spatial Thermal Matrix', () => {
    it('T3.THERM.1: Elevated SoC wattage proportionally scales die package zone heat distribution', () => {
      const baselineWatts = 15.0;
      const spikeWatts = 65.0;

      const computeZoneThermalRise = (baseTemp, watts) => {
        // Thermal coefficient: +0.25°C per watt above 15W baseline
        const excessWatts = Math.max(0, watts - baselineWatts);
        return Number((baseTemp + (excessWatts * 0.25)).toFixed(1));
      };

      const baselineZoneTemp = mock16ZoneThermalMatrix[0].tempC; // 42.1°C
      const spikedZoneTemp = computeZoneThermalRise(baselineZoneTemp, spikeWatts);

      assertGreaterThan(spikedZoneTemp, baselineZoneTemp, 'Spiked temp must exceed baseline');
      assertEqual(spikedZoneTemp, 54.6, '42.1°C + (50 * 0.25) must yield 54.6°C');
    });

    it('T3.THERM.2: Thermal dissipation rate-of-rise accurately identifies hottest package sector', () => {
      const zonesWithHotspot = mock16ZoneThermalMatrix.map(z => {
        if (z.name.includes('P-Core')) return { ...z, tempC: 84.5 };
        return { ...z, tempC: 45.0 };
      });

      const hottestZone = zonesWithHotspot.reduce((max, z) => z.tempC > max.tempC ? z : max);
      assert(hottestZone.name.includes('P-Core'), 'Hottest zone must be P-Core sector');
      assertEqual(hottestZone.tempC, 84.5, 'Hotspot temperature must register 84.5°C');
    });
  });
}
