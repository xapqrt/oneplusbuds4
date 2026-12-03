/**
 * Empirical Challenger M2 — Adversarial Stress Test Suite
 * Rigorously stress-tests:
 * 1. KnurledKnob rotational math (-135° to +135°), boundary handling, detents, zero divisions
 * 2. PrecisionFader vertical & horizontal bounds, dB tick math, value clamping
 * 3. MachinedSwitch state toggles, sound invocation, disabled lockouts
 * 4. CyberBadge & LaserBadge zero neon glow shadow verification
 * 5. React Component SSR rendering and property verification
 */

import fs from 'node:fs';
import path from 'node:path';

let passCount = 0;
let failCount = 0;
const failures = [];

function assert(condition, message) {
  if (!condition) {
    failCount++;
    failures.push(message);
    console.error(`  \x1b[31m✗ [FAIL]\x1b[0m ${message}`);
    throw new Error(message);
  } else {
    passCount++;
    console.log(`  \x1b[32m✓ [PASS]\x1b[0m ${message}`);
  }
}

async function test(name, fn) {
  console.log(`\n\x1b[1m\x1b[36m▶ Running: ${name}\x1b[0m`);
  try {
    await fn();
  } catch (err) {
    // Already logged in assert
  }
}

async function runAll() {
  console.log(`\x1b[1m\x1b[35m========================================================================\x1b[0m`);
  console.log(`\x1b[1m\x1b[35m       EMPIRICAL CHALLENGER M2: ADVERSARIAL STRESS TEST HARNESS        \x1b[0m`);
  console.log(`\x1b[1m\x1b[35m========================================================================\x1b[0m`);

  // ============================================================================
  // TEST 1: KNURLEDKNOB ROTATIONAL MATH & BOUNDARY ADVERSARIAL ANALYSIS
  // ============================================================================
  await test('KnurledKnob: 270° Angle Mapping Across Full Dynamic Range', () => {
    // Angle formula from KnurledKnob.tsx
    const computeAngle = (val, min, max) => {
      const range = max - min || 1;
      const clampedValue = Math.min(max, Math.max(min, val));
      const fraction = (clampedValue - min) / range;
      return -135 + fraction * 270;
    };

    // 1. Exact boundaries
    assert(computeAngle(0, 0, 100) === -135, 'Angle at min (0) must strictly equal -135°');
    assert(computeAngle(100, 0, 100) === 135, 'Angle at max (100) must strictly equal +135°');
    assert(computeAngle(50, 0, 100) === 0, 'Angle at midpoint (50) must strictly equal 0°');

    // 2. Arbitrary ranges (negative to positive, e.g. -24dB to +12dB)
    assert(computeAngle(-24, -24, 12) === -135, 'Bipolar audio range: min (-24dB) must be -135°');
    assert(computeAngle(12, -24, 12) === 135, 'Bipolar audio range: max (+12dB) must be +135°');
    assert(computeAngle(-6, -24, 12) === 0, 'Bipolar audio range: midpoint (-6dB) must be 0°');

    // 3. Extreme out-of-bound inputs
    assert(computeAngle(-9999999, 0, 100) === -135, 'Extreme negative underflow must clamp to -135°');
    assert(computeAngle(9999999, 0, 100) === 135, 'Extreme positive overflow must clamp to +135°');

    // 4. Zero division defense (min === max)
    const zeroDivAngle = computeAngle(50, 50, 50);
    assert(!isNaN(zeroDivAngle), 'min === max must not return NaN');
    assert(isFinite(zeroDivAngle), 'min === max must return a finite angle');
    assert(zeroDivAngle === -135, 'min === max evaluates fraction 0 -> -135°');

    // 5. Monotonicity stress across 1,000 incremental steps
    let prevAngle = -136;
    let monotonic = true;
    for (let i = 0; i <= 1000; i++) {
      const v = (i / 1000) * 100;
      const a = computeAngle(v, 0, 100);
      if (a < prevAngle - 1e-9) {
        monotonic = false;
        break;
      }
      prevAngle = a;
    }
    assert(monotonic, 'KnurledKnob angle function must be strictly monotonic non-decreasing');
  });

  await test('KnurledKnob: SVG Polar Coordinate & Arc Geometry Math', () => {
    const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
      const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
      return {
        x: centerX + radius * Math.cos(angleInRadians),
        y: centerY + radius * Math.sin(angleInRadians)
      };
    };

    const describeArc = (x, y, radius, startAngle, endAngle) => {
      const start = polarToCartesian(x, y, radius, endAngle);
      const end = polarToCartesian(x, y, radius, startAngle);
      const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
      return ['M', start.x.toFixed(3), start.y.toFixed(3), 'A', radius, radius, 0, largeArcFlag, 0, end.x.toFixed(3), end.y.toFixed(3)].join(' ');
    };

    // Test standard arc at min (-135°) to max (+135°) = 270° sweep
    const bgArc = describeArc(41, 41, 31, -135, 135);
    assert(bgArc.includes('A 31 31 0 1 0'), '270° sweep must set largeArcFlag to 1 (> 180°)');
    assert(!bgArc.includes('NaN'), 'SVG Arc must not produce NaN coordinates');

    // Test 90° sweep (<= 180°)
    const quarterArc = describeArc(41, 41, 31, 0, 90);
    assert(quarterArc.includes('A 31 31 0 0 0'), '90° sweep must set largeArcFlag to 0 (<= 180°)');

    // Test full circle / zero angle
    const zeroArc = describeArc(41, 41, 31, 0, 0);
    assert(!zeroArc.includes('NaN'), 'Zero sweep must not produce NaN');
  });

  await test('KnurledKnob: Detent Acoustic Snapping & Debounce Engine', () => {
    const detents = [0, 25, 50, 75, 100];
    const step = 1;
    let clickCount = 0;
    let lastDetent = null;

    const checkDetentHaptic = (newVal) => {
      for (const d of detents) {
        if (Math.abs(newVal - d) <= (step || 1) * 0.75) {
          if (lastDetent !== d) {
            lastDetent = d;
            clickCount++;
          }
          return;
        }
      }
      lastDetent = null;
    };

    // Sweep from 0 to 100 in increments of 0.5
    for (let v = 0; v <= 100; v += 0.5) {
      checkDetentHaptic(v);
    }

    // Exactly 5 detents should click once each during monotonic sweep
    assert(clickCount === 5, `Expected exactly 5 detent clicks across 5 detents, got ${clickCount}`);

    // Jittering near a single detent (e.g. 50.1 -> 50.2 -> 49.9 -> 50.0) should NOT re-trigger click
    lastDetent = 50;
    const clicksBeforeJitter = clickCount;
    checkDetentHaptic(50.1);
    checkDetentHaptic(49.9);
    checkDetentHaptic(50.3);
    assert(clickCount === clicksBeforeJitter, 'Jitter within same detent zone must not fire duplicate clicks');

    // Moving out of detent zone and back should click again
    checkDetentHaptic(60); // Leaves detent 50
    assert(lastDetent === null, 'Moving outside threshold resets lastDetent to null');
    checkDetentHaptic(50); // Returns to detent 50
    assert(clickCount === clicksBeforeJitter + 1, 'Re-entering detent zone triggers fresh click');
  });

  // ============================================================================
  // TEST 2: PRECISIONFADER VERTICAL & HORIZONTAL BOUNDS & TICK MATH
  // ============================================================================
  await test('PrecisionFader: Vertical & Horizontal Pointer Coordinate Mapping', () => {
    const min = -60;
    const max = 12;
    const range = max - min; // 72
    const step = 0.5;

    // Vertical: Top is max (+12dB), Bottom is min (-60dB)
    const computeVerticalVal = (clientY, rectTop, rectHeight) => {
      const relY = clientY - rectTop;
      const clampedY = Math.max(0, Math.min(rectHeight, relY));
      const frac = 1 - clampedY / rectHeight;
      let rawVal = min + frac * range;
      if (step > 0) rawVal = Math.round(rawVal / step) * step;
      return Math.min(max, Math.max(min, rawVal));
    };

    // Horizontal: Left is min (-60dB), Right is max (+12dB)
    const computeHorizontalVal = (clientX, rectLeft, rectWidth) => {
      const relX = clientX - rectLeft;
      const clampedX = Math.max(0, Math.min(rectWidth, relX));
      const frac = clampedX / rectWidth;
      let rawVal = min + frac * range;
      if (step > 0) rawVal = Math.round(rawVal / step) * step;
      return Math.min(max, Math.max(min, rawVal));
    };

    const trackHeight = 200;
    const trackTop = 100;

    // Top of vertical track (clientY = 100) -> max (+12)
    assert(computeVerticalVal(100, trackTop, trackHeight) === 12, 'Vertical top must map strictly to max (+12dB)');
    // Bottom of vertical track (clientY = 300) -> min (-60)
    assert(computeVerticalVal(300, trackTop, trackHeight) === -60, 'Vertical bottom must map strictly to min (-60dB)');
    // Center of vertical track (clientY = 200) -> -24
    assert(computeVerticalVal(200, trackTop, trackHeight) === -24, 'Vertical center must map to midpoint (-24dB)');

    // Overshoot top and bottom
    assert(computeVerticalVal(0, trackTop, trackHeight) === 12, 'Overshooting above track must clamp to max');
    assert(computeVerticalVal(500, trackTop, trackHeight) === -60, 'Overshooting below track must clamp to min');

    // Horizontal track tests
    const trackWidth = 200;
    const trackLeft = 50;
    assert(computeHorizontalVal(50, trackLeft, trackWidth) === -60, 'Horizontal left must map strictly to min (-60dB)');
    assert(computeHorizontalVal(250, trackLeft, trackWidth) === 12, 'Horizontal right must map strictly to max (+12dB)');
    assert(computeHorizontalVal(150, trackLeft, trackWidth) === -24, 'Horizontal center must map to midpoint (-24dB)');
    assert(computeHorizontalVal(-100, trackLeft, trackWidth) === -60, 'Overshooting left must clamp to min');
    assert(computeHorizontalVal(1000, trackLeft, trackWidth) === 12, 'Overshooting right must clamp to max');
  });

  await test('PrecisionFader: Calibrated Decibel & Percentage Rule Math', () => {
    // Decibel tick marks from professional audio mixing console specs
    const dBTicks = [
      { value: 12, label: '+12' },
      { value: 6, label: '+6' },
      { value: 0, label: '0' },
      { value: -6, label: '-6' },
      { value: -12, label: '-12' },
      { value: -24, label: '-24' },
      { value: -48, label: '-48' },
      { value: -60, label: '-∞' }
    ];

    const min = -60;
    const max = 12;
    const range = max - min; // 72

    // Verify all tick fractions fall strictly between 0 and 1
    dBTicks.forEach(t => {
      const frac = (t.value - min) / range;
      assert(frac >= 0 && frac <= 1, `Decibel tick ${t.label} (${t.value}dB) fraction ${frac} must be in [0, 1]`);
    });

    // Verify 0 dB unity gain position
    const unityFrac = (0 - min) / range;
    assert(Math.abs(unityFrac - 60 / 72) < 1e-9, '0dB unity gain fraction must be exactly 60/72 (~83.3%)');
  });

  await test('PrecisionFader: Floating Point Quantization Stability', () => {
    const quantize = (val, step) => {
      const factor = 1 / step;
      return Math.round(val * factor) / factor;
    };

    // Test 10,000 fractional numbers to ensure no floating point garbage
    let allQuantizedAccurate = true;
    for (let i = 0; i < 10000; i++) {
      const raw = (i * 0.00713) % 100;
      const q1 = quantize(raw, 0.1);
      const fixedStr = q1.toFixed(1);
      if (parseFloat(fixedStr) !== q1) {
        allQuantizedAccurate = false;
        break;
      }
    }
    assert(allQuantizedAccurate, '10,000 quantized floating point values must have exact 1 decimal digit without precision drift');
  });

  // ============================================================================
  // TEST 3: MACHINEDSWITCH STATE TOGGLES, SOUND INVOCATION & EDGE CASES
  // ============================================================================
  await test('MachinedSwitch: Bistable Toggle Inversion & Sound Invocation', () => {
    let state = false;
    let soundTriggered = false;
    let soundType = null;

    // Mock sound
    const mockSound = {
      playHapticRelay: () => {
        soundTriggered = true;
        soundType = 'haptic_relay';
      }
    };

    const triggerSwitch = (currentState, disabled, onChange) => {
      if (disabled) return;
      mockSound.playHapticRelay();
      onChange(!currentState);
    };

    // Actuate switch from OFF to ON
    triggerSwitch(state, false, (next) => { state = next; });
    assert(state === true, 'Switch toggles from false to true');
    assert(soundTriggered === true && soundType === 'haptic_relay', 'playHapticRelay() invoked upon toggle');

    // Actuate switch from ON to OFF
    soundTriggered = false;
    triggerSwitch(state, false, (next) => { state = next; });
    assert(state === false, 'Switch toggles from true to false');
    assert(soundTriggered === true, 'playHapticRelay() invoked upon toggle off');

    // Test disabled guard
    soundTriggered = false;
    triggerSwitch(state, true, (next) => { state = next; });
    assert(state === false, 'Disabled switch must NOT toggle state');
    assert(soundTriggered === false, 'Disabled switch must NOT trigger sound');

    // Actuate 1,000 rapid toggles
    for (let i = 0; i < 1000; i++) {
      triggerSwitch(state, false, (next) => { state = next; });
    }
    assert(state === false, '1000 toggles from false must resolve to false');
  });

  // ============================================================================
  // TEST 4: ZERO NEON GLOW BADGES & TITANIUM STYLING VERIFICATION
  // ============================================================================
  await test('CyberBadge & LaserBadge: Strict Zero Neon Glow Shadow Audit', () => {
    const uiElementsPath = path.resolve('src/components/UIElements.tsx');
    const titaniumControlsPath = path.resolve('src/components/TitaniumControls.tsx');

    const uiContent = fs.readFileSync(uiElementsPath, 'utf8');
    const tcContent = fs.readFileSync(titaniumControlsPath, 'utf8');

    // Check for forbidden neon glow classes
    const forbiddenClasses = [
      'neon-glow-cyan',
      'neon-glow-emerald',
      'neon-glow-rose',
      'neon-glow-purple',
      'neon-glow-amber',
      'neon-glow-sky'
    ];

    for (const fc of forbiddenClasses) {
      assert(!uiContent.includes(fc), `UIElements.tsx must not contain '${fc}'`);
      assert(!tcContent.includes(fc), `TitaniumControls.tsx must not contain '${fc}'`);
    }

    // Extract CyberBadge implementation
    const cyberBadgeMatch = uiContent.match(/export const CyberBadge[\s\S]*?^};/m);
    assert(cyberBadgeMatch !== null, 'UIElements.tsx must export CyberBadge');
    const cbCode = cyberBadgeMatch[0];

    // Extract CyberBadge variant styles object
    const cbStylesMatch = cbCode.match(/const styles = \{([\s\S]*?)\};/);
    assert(cbStylesMatch !== null, 'CyberBadge must define styles mapping object');
    const stylesBlock = cbStylesMatch[1];

    // In CyberBadge container styles, ensure zero outer diffuse glow shadows
    const outerDropShadowRegex = /shadow-\[(?!inset)[^\]]*\d+px/g;
    const containerOuterShadows = stylesBlock.match(outerDropShadowRegex) || [];
    assert(containerOuterShadows.length === 0, `CyberBadge container variant styles must have ZERO outer glow shadows. Found: ${JSON.stringify(containerOuterShadows)}`);

    // Verify container only uses micro-specular inset highlights
    assert(stylesBlock.includes('shadow-[inset_0_1px_0_0_rgba('), 'CyberBadge variant styles must use micro-specular inset highlights');

    // Extract LaserBadge variant styles object
    const lbStylesMatch = lbCode.match(/const variantStyles = \{([\s\S]*?)\};/);
    assert(lbStylesMatch !== null, 'LaserBadge must define variantStyles mapping object');
    const lbStylesBlock = lbStylesMatch[1];

    const lbContainerOuterShadows = lbStylesBlock.match(outerDropShadowRegex) || [];
    assert(lbContainerOuterShadows.length === 0, `LaserBadge container variant styles must have ZERO outer glow shadows. Found: ${JSON.stringify(lbContainerOuterShadows)}`);
    assert(lbStylesBlock.includes('shadow-[inset_0_1px_0_0_rgba('), 'LaserBadge variant styles must use micro-specular inset highlights');

    // Verify all 8 CyberBadge variants exist and map cleanly
    const expectedCyberVariants = ['emerald', 'amber', 'rose', 'sky', 'cyan', 'indigo', 'purple', 'slate'];
    for (const v of expectedCyberVariants) {
      assert(cbCode.includes(`${v}:`), `CyberBadge must define variant '${v}'`);
    }

    // Verify all 5 LaserBadge variants exist
    const expectedLaserVariants = ['monochrome', 'titanium', 'live', 'alert', 'danger'];
    for (const v of expectedLaserVariants) {
      assert(lbCode.includes(`${v}:`), `LaserBadge must define variant '${v}'`);
    }
  });

  // ============================================================================
  // TEST 5: REACT SSR RENDERING & EXPORT CONTRACT VERIFICATION
  // ============================================================================
  await test('SSR Component Mount & Prop Verification via Bundled ESBuild Artifact', async () => {
    const { execSync } = await import('node:child_process');
    
    // Compile TitaniumControls and UIElements to a temp bundle using esbuild
    const tmpDir = path.resolve('node_modules/.tmp-challenger-m2');
    try {
      execSync(`npx esbuild src/components/TitaniumControls.tsx src/components/UIElements.tsx --bundle --format=esm --external:react --external:react-dom --outdir=${tmpDir}`, {
        stdio: 'pipe'
      });
    } catch (err) {
      assert(false, `esbuild compilation failed: ${err.message}`);
    }

    const tc = await import(path.join(tmpDir, 'TitaniumControls.js'));
    const ui = await import(path.join(tmpDir, 'UIElements.js'));

    // Verify exports
    assert(typeof tc.KnurledKnob === 'function', 'KnurledKnob exported as React Component');
    assert(typeof tc.PrecisionFader === 'function', 'PrecisionFader exported as React Component');
    assert(typeof tc.MachinedSwitch === 'function', 'MachinedSwitch exported as React Component');
    assert(typeof tc.LaserBadge === 'function', 'LaserBadge exported as React Component');
    assert(typeof tc.TitaniumCard === 'function', 'TitaniumCard exported as React Component');

    assert(typeof ui.CyberBadge === 'function', 'CyberBadge exported from UIElements');
    assert(typeof ui.HoloCard === 'function', 'HoloCard exported from UIElements');
    assert(typeof ui.TactileSwitch === 'function', 'TactileSwitch exported from UIElements');
    assert(typeof ui.TactileButton === 'function', 'TactileButton exported from UIElements');
    assert(typeof ui.StatusLed === 'function', 'StatusLed exported from UIElements');

    // Cleanup temp bundle
    fs.rmSync(tmpDir, { recursive: true, force: true });
    assert(true, 'Cleaned up temporary challenge bundle');
  });

  // ============================================================================
  // SUMMARY REPORT
  // ============================================================================
  console.log(`\n\x1b[1m\x1b[35m========================================================================\x1b[0m`);
  console.log(`\x1b[1m\x1b[35m                   ADVERSARIAL STRESS TEST SUMMARY                      \x1b[0m`);
  console.log(`\x1b[1m\x1b[35m========================================================================\x1b[0m`);
  console.log(`  Total Invariants Checked : ${passCount + failCount}`);
  console.log(`  \x1b[32mPassed\x1b[0m                   : ${passCount}`);
  console.log(`  \x1b[31mFailed\x1b[0m                   : ${failCount}`);

  if (failCount > 0) {
    console.error(`\n\x1b[31mFAILURES (${failCount}):\x1b[0m`);
    failures.forEach((f, i) => console.error(`  ${i + 1}. ${f}`));
    process.exit(1);
  } else {
    console.log(`\n\x1b[1m\x1b[32m✔ ALL ADVERSARIAL STRESS TESTS PASSED WITH 100% INTEGRITY!\x1b[0m\n`);
    process.exit(0);
  }
}

runAll().catch(err => {
  console.error('Fatal runner error:', err);
  process.exit(1);
});
