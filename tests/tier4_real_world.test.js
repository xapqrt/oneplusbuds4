/**
 * Tier 4 — Real-World Application Scenarios Master Suite
 * Aggregates 6 end-to-end multi-subsystem workload scenarios.
 */

import { setTier } from './helpers/test_runner.js';
import { registerWorkload1Tests } from './tier4_workloads/workload1_dev_compile_contention.test.js';
import { registerWorkload2Tests } from './tier4_workloads/workload2_audiophile_rf_degradation.test.js';
import { registerWorkload3Tests } from './tier4_workloads/workload3_zero_trust_privacy_lockdown.test.js';
import { registerWorkload4Tests } from './tier4_workloads/workload4_apfs_storage_stress.test.js';
import { registerWorkload5Tests } from './tier4_workloads/workload5_thermal_emergency_supernova.test.js';
import { registerWorkload6Tests } from './tier4_workloads/workload6_cold_boot_convergence.test.js';

export function registerTier4() {
  setTier('Tier 4: Real-World Scenarios');
  registerWorkload1Tests();
  registerWorkload2Tests();
  registerWorkload3Tests();
  registerWorkload4Tests();
  registerWorkload5Tests();
  registerWorkload6Tests();
}
