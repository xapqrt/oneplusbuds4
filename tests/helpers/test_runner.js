/**
 * Mac Guardian Pro — Unified Test Runner & Assertion Harness
 * Provides isolated test execution, ANSI formatted reporting, tier filtering, and exit code handling.
 */

import { performance } from 'node:perf_hooks';

// ANSI Color Codes
export const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  italic: '\x1b[3m',
  underline: '\x1b[4m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgDark: '\x1b[48;5;235m',
};

// Global Registry
class TestRegistry {
  constructor() {
    this.tests = [];
    this.currentContext = {
      tier: 'General',
      feature: 'General',
      suite: 'General',
    };
  }

  setContext(tier, feature, suite) {
    this.currentContext = {
      tier: tier || this.currentContext.tier,
      feature: feature || this.currentContext.feature,
      suite: suite || this.currentContext.suite,
    };
  }

  register(name, fn, options = {}) {
    this.tests.push({
      tier: options.tier || this.currentContext.tier,
      feature: options.feature || this.currentContext.feature,
      suite: options.suite || this.currentContext.suite,
      name,
      fn,
      skip: !!options.skip,
      timeout: options.timeout || 15000,
    });
  }

  clear() {
    this.tests = [];
  }
}

export const registry = new TestRegistry();

export function setTier(tier) {
  registry.currentContext.tier = tier;
}

export function setFeature(feature) {
  registry.currentContext.feature = feature;
}

export function describe(suiteName, fn) {
  const prevSuite = registry.currentContext.suite;
  registry.currentContext.suite = suiteName;
  try {
    fn();
  } finally {
    registry.currentContext.suite = prevSuite;
  }
}

export function it(testName, fn, options = {}) {
  registry.register(testName, fn, options);
}

export const test = it;

it.skip = (testName, fn, options = {}) => {
  registry.register(testName, fn, { ...options, skip: true });
};

// Assertion Helpers
export function assert(condition, message = 'Assertion failed') {
  if (!condition) {
    const err = new Error(message);
    err.name = 'AssertionError';
    throw err;
  }
}

export function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    const msg = message || `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`;
    const err = new Error(msg);
    err.name = 'AssertionError';
    err.actual = actual;
    err.expected = expected;
    throw err;
  }
}

export function assertNotEqual(actual, expected, message) {
  if (actual === expected) {
    const msg = message || `Expected value not to equal ${JSON.stringify(expected)}`;
    const err = new Error(msg);
    err.name = 'AssertionError';
    throw err;
  }
}

export function assertDeepEqual(actual, expected, message) {
  const actualStr = JSON.stringify(actual, Object.keys(actual || {}).sort());
  const expectedStr = JSON.stringify(expected, Object.keys(expected || {}).sort());
  if (actualStr !== expectedStr) {
    const msg = message || `Deep equal mismatch:\nActual:   ${actualStr}\nExpected: ${expectedStr}`;
    const err = new Error(msg);
    err.name = 'AssertionError';
    err.actual = actual;
    err.expected = expected;
    throw err;
  }
}

export function assertMatch(string, regex, message) {
  if (!regex.test(string)) {
    const msg = message || `String "${string}" did not match regex ${regex}`;
    const err = new Error(msg);
    err.name = 'AssertionError';
    throw err;
  }
}

export function assertNotMatch(string, regex, message) {
  if (regex.test(string)) {
    const msg = message || `String "${string}" unexpectedly matched regex ${regex}`;
    const err = new Error(msg);
    err.name = 'AssertionError';
    throw err;
  }
}

export function assertGreaterThan(actual, threshold, message) {
  if (!(actual > threshold)) {
    const msg = message || `Expected ${actual} > ${threshold}`;
    const err = new Error(msg);
    err.name = 'AssertionError';
    throw err;
  }
}

export function assertGreaterThanOrEqual(actual, threshold, message) {
  if (!(actual >= threshold)) {
    const msg = message || `Expected ${actual} >= ${threshold}`;
    const err = new Error(msg);
    err.name = 'AssertionError';
    throw err;
  }
}

export function assertLessThanOrEqual(actual, threshold, message) {
  if (!(actual <= threshold)) {
    const msg = message || `Expected ${actual} <= ${threshold}`;
    const err = new Error(msg);
    err.name = 'AssertionError';
    throw err;
  }
}

export function assertInRange(actual, min, max, message) {
  if (actual < min || actual > max) {
    const msg = message || `Expected ${actual} to be between [${min}, ${max}]`;
    const err = new Error(msg);
    err.name = 'AssertionError';
    throw err;
  }
}

export async function assertRejects(asyncFn, message) {
  let threw = false;
  try {
    await asyncFn();
  } catch {
    threw = true;
  }
  if (!threw) {
    const msg = message || 'Expected async function to reject, but it resolved successfully';
    const err = new Error(msg);
    err.name = 'AssertionError';
    throw err;
  }
}

export function assertThrows(syncFn, message) {
  let threw = false;
  try {
    syncFn();
  } catch {
    threw = true;
  }
  if (!threw) {
    const msg = message || 'Expected function to throw, but it succeeded';
    const err = new Error(msg);
    err.name = 'AssertionError';
    throw err;
  }
}

// Runner Execution Engine
export async function runRegistry(options = {}) {
  const {
    tierFilter = null,
    featureFilter = null,
    bail = false,
    verbose = true,
  } = options;

  let filteredTests = registry.tests;
  if (tierFilter) {
    filteredTests = filteredTests.filter(t => 
      t.tier.toString().toLowerCase().includes(tierFilter.toString().toLowerCase())
    );
  }
  if (featureFilter) {
    filteredTests = filteredTests.filter(t => 
      t.feature.toString().toLowerCase().includes(featureFilter.toString().toLowerCase())
    );
  }

  const results = {
    total: filteredTests.length,
    passed: 0,
    failed: 0,
    skipped: 0,
    durationMs: 0,
    byTier: {},
    failures: [],
  };

  const startTime = performance.now();

  let currentTier = '';
  let currentSuite = '';

  for (const t of filteredTests) {
    if (t.tier !== currentTier) {
      currentTier = t.tier;
      if (verbose) {
        console.log(`\n${ANSI.bold}${ANSI.cyan}━━━ ${currentTier.toUpperCase()} ━━━${ANSI.reset}`);
      }
      if (!results.byTier[currentTier]) {
        results.byTier[currentTier] = { total: 0, passed: 0, failed: 0, skipped: 0 };
      }
    }

    if (t.suite !== currentSuite) {
      currentSuite = t.suite;
      if (verbose) {
        console.log(`\n  ${ANSI.bold}${ANSI.white}${currentSuite}${ANSI.reset} ${ANSI.gray}(${t.feature})${ANSI.reset}`);
      }
    }

    results.byTier[currentTier].total++;

    if (t.skip) {
      results.skipped++;
      results.byTier[currentTier].skipped++;
      if (verbose) {
        console.log(`    ${ANSI.yellow}○ [SKIP]${ANSI.reset} ${t.name}`);
      }
      continue;
    }

    const testStart = performance.now();
    try {
      // Timeout promise race
      let timer;
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Test timed out after ${t.timeout}ms`));
        }, t.timeout);
      });

      await Promise.race([t.fn(), timeoutPromise]);
      clearTimeout(timer);

      const testDuration = (performance.now() - testStart).toFixed(1);
      results.passed++;
      results.byTier[currentTier].passed++;
      if (verbose) {
        console.log(`    ${ANSI.green}✓ [PASS]${ANSI.reset} ${t.name} ${ANSI.gray}(${testDuration}ms)${ANSI.reset}`);
      }
    } catch (err) {
      const testDuration = (performance.now() - testStart).toFixed(1);
      results.failed++;
      results.byTier[currentTier].failed++;
      const failureRecord = {
        tier: t.tier,
        feature: t.feature,
        suite: t.suite,
        name: t.name,
        duration: testDuration,
        error: err.message || String(err),
        stack: err.stack,
      };
      results.failures.push(failureRecord);

      if (verbose) {
        console.log(`    ${ANSI.red}✗ [FAIL]${ANSI.reset} ${t.name} ${ANSI.gray}(${testDuration}ms)${ANSI.reset}`);
        console.log(`      ${ANSI.red}Error: ${err.message}${ANSI.reset}`);
      }

      if (bail) {
        console.log(`\n${ANSI.red}Bailing early after first failure.${ANSI.reset}`);
        break;
      }
    }
  }

  results.durationMs = (performance.now() - startTime).toFixed(1);
  return results;
}

export function printSummaryReport(results) {
  console.log(`\n${ANSI.bold}${ANSI.white}════════════════════════════════════════════════════════════════════════════${ANSI.reset}`);
  console.log(`${ANSI.bold}             MAC GUARDIAN PRO — E2E TEST EXECUTION SUMMARY${ANSI.reset}`);
  console.log(`${ANSI.bold}${ANSI.white}════════════════════════════════════════════════════════════════════════════${ANSI.reset}\n`);

  console.log(`${ANSI.bold}TIER BREAKDOWN:${ANSI.reset}`);
  for (const [tier, stats] of Object.entries(results.byTier)) {
    const rate = stats.total > 0 ? ((stats.passed / stats.total) * 100).toFixed(1) : '0.0';
    const statusColor = stats.failed === 0 ? ANSI.green : ANSI.yellow;
    console.log(
      `  • ${ANSI.bold}${tier.padEnd(28)}${ANSI.reset}: ` +
      `${ANSI.green}Pass: ${stats.passed.toString().padStart(3)}${ANSI.reset} | ` +
      `${ANSI.red}Fail: ${stats.failed.toString().padStart(3)}${ANSI.reset} | ` +
      `${ANSI.gray}Skip: ${stats.skipped.toString().padStart(2)}${ANSI.reset} | ` +
      `${ANSI.bold}Total: ${stats.total.toString().padStart(3)}${ANSI.reset} ` +
      `(${statusColor}${rate}%${ANSI.reset})`
    );
  }

  console.log(`\n${ANSI.bold}AGGREGATE TOTALS:${ANSI.reset}`);
  console.log(`  Total Tests Executed : ${ANSI.bold}${results.total}${ANSI.reset}`);
  console.log(`  Passed               : ${ANSI.green}${ANSI.bold}${results.passed}${ANSI.reset}`);
  console.log(`  Failed               : ${results.failed > 0 ? ANSI.red : ANSI.green}${ANSI.bold}${results.failed}${ANSI.reset}`);
  console.log(`  Skipped              : ${ANSI.yellow}${results.skipped}${ANSI.reset}`);
  console.log(`  Total Duration       : ${ANSI.cyan}${results.durationMs}ms${ANSI.reset}`);

  if (results.failures.length > 0) {
    console.log(`\n${ANSI.bold}${ANSI.red}FAILED TESTS DETAILED LOG (${results.failures.length}):${ANSI.reset}`);
    results.failures.forEach((f, idx) => {
      console.log(`\n  ${ANSI.red}${idx + 1}. [${f.tier} > ${f.feature}] ${f.suite} > ${f.name}${ANSI.reset}`);
      console.log(`     ${ANSI.dim}Reason:${ANSI.reset} ${f.error}`);
    });
  }

  console.log(`\n${ANSI.bold}${ANSI.white}════════════════════════════════════════════════════════════════════════════${ANSI.reset}\n`);
}
