#!/usr/bin/env node

/**
 * Mac Guardian Pro — Master E2E Automated Test Runner
 * Executes Tier 1-4 opaque-box test suites derived from ORIGINAL_REQUEST.md and PROJECT.md.
 * Usage:
 *   node tests/run_all_tests.js
 *   node tests/run_all_tests.js --tier=1
 *   node tests/run_all_tests.js --tier=2
 *   node tests/run_all_tests.js --tier=3
 *   node tests/run_all_tests.js --tier=4
 *   node tests/run_all_tests.js --feature=m4
 *   node tests/run_all_tests.js --bail
 */

import { runRegistry, printSummaryReport, ANSI } from './helpers/test_runner.js';
import { registerTier1 } from './tier1_feature_coverage.test.js';
import { registerTier2 } from './tier2_boundaries.test.js';
import { registerTier3 } from './tier3_cross_feature.test.js';
import { registerTier4 } from './tier4_real_world.test.js';

// Parse command line arguments
const args = process.argv.slice(2);
let tierFilter = null;
let featureFilter = null;
let bail = false;
let jsonOutput = false;

for (const arg of args) {
  if (arg.startsWith('--tier=')) {
    tierFilter = arg.replace('--tier=', '');
  } else if (arg.startsWith('--feature=')) {
    featureFilter = arg.replace('--feature=', '');
  } else if (arg === '--bail') {
    bail = true;
  } else if (arg === '--json') {
    jsonOutput = true;
  }
}

async function main() {
  if (!jsonOutput) {
    console.log(`\n${ANSI.bold}${ANSI.white}╔════════════════════════════════════════════════════════════════════════════╗${ANSI.reset}`);
    console.log(`${ANSI.bold}${ANSI.white}║               MAC GUARDIAN PRO — OPAQUE-BOX E2E TEST RUNNER                ║${ANSI.reset}`);
    console.log(`${ANSI.bold}${ANSI.white}║           Systematic 4-Tier Test Suite Derived From User Specs             ║${ANSI.reset}`);
    console.log(`${ANSI.bold}${ANSI.white}╚════════════════════════════════════════════════════════════════════════════╝${ANSI.reset}`);
    if (tierFilter) console.log(`  ${ANSI.dim}Filter by Tier:${ANSI.reset}    ${ANSI.cyan}${tierFilter}${ANSI.reset}`);
    if (featureFilter) console.log(`  ${ANSI.dim}Filter by Feature:${ANSI.reset} ${ANSI.cyan}${featureFilter}${ANSI.reset}`);
    if (bail) console.log(`  ${ANSI.dim}Bail on Failure:${ANSI.reset}   ${ANSI.yellow}Enabled${ANSI.reset}`);
  }

  // Register all 4 systematic tiers
  registerTier1();
  registerTier2();
  registerTier3();
  registerTier4();

  const results = await runRegistry({
    tierFilter,
    featureFilter,
    bail,
    verbose: !jsonOutput,
  });

  if (jsonOutput) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    printSummaryReport(results);
  }

  // Exit code: 0 if all tests pass, 1 if any failure
  if (results.failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

main().catch((err) => {
  console.error(`${ANSI.red}Fatal test runner error: ${err.message}${ANSI.reset}`);
  console.error(err.stack);
  process.exit(1);
});
