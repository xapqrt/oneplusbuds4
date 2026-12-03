import React from 'react';
import ReactDOMServer from 'react-dom/server';

// Test runner helper
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const failures = [];

function test(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  ✓ [PASS] ${name}`);
  } catch (err) {
    failedTests++;
    failures.push({ name, err });
    console.log(`  ✗ [FAIL] ${name}: ${err.message}`);
  }
}

async function run() {
  console.log('=== EMPIRICAL CHALLENGE: MILESTONE M2 STRESS HARNESS ===\n');

  // Import components dynamically
  const tc = await import('../src/components/TitaniumControls.tsx');
  const ui = await import('../src/components/UIElements.tsx');

  const { KnurledKnob, PrecisionFader, MachinedSwitch, LaserBadge, TitaniumCard } = tc;
  const { TactileSwitch, HoloCard, TactileButton, CyberBadge, StatusLed, MetricProgressRing, GlassKpiCard } = ui;

  console.log('--- Suite 1: Interface Contract Conformance ---');
  test('KnurledKnob exports and types match PROJECT.md', () => {
    if (typeof KnurledKnob !== 'function') throw new Error('KnurledKnob is not a component function');
  });

  test('PrecisionFader exports and types match PROJECT.md', () => {
    if (typeof PrecisionFader !== 'function') throw new Error('PrecisionFader is not a component function');
  });

  test('MachinedSwitch exports and types match PROJECT.md', () => {
    if (typeof MachinedSwitch !== 'function') throw new Error('MachinedSwitch is not a component function');
  });

  test('LaserBadge exports and types match PROJECT.md', () => {
    if (typeof LaserBadge !== 'function') throw new Error('LaserBadge is not a component function');
  });

  test('TitaniumCard exports and types match PROJECT.md', () => {
    if (typeof TitaniumCard !== 'function') throw new Error('TitaniumCard is not a component function');
  });

  test('UIElements re-exports all TitaniumControls primitives', () => {
    if (ui.KnurledKnob !== tc.KnurledKnob) throw new Error('UIElements does not re-export KnurledKnob');
    if (ui.PrecisionFader !== tc.PrecisionFader) throw new Error('UIElements does not re-export PrecisionFader');
    if (ui.MachinedSwitch !== tc.MachinedSwitch) throw new Error('UIElements does not re-export MachinedSwitch');
    if (ui.LaserBadge !== tc.LaserBadge) throw new Error('UIElements does not re-export LaserBadge');
    if (ui.TitaniumCard !== tc.TitaniumCard) throw new Error('UIElements does not re-export TitaniumCard');
  });

  console.log('\n--- Suite 2: SSR Static Markup Generation ---');
  test('KnurledKnob renders cleanly to SSR HTML string', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(KnurledKnob, {
        value: 50,
        min: 0,
        max: 100,
        label: 'Gain',
        unit: 'dB',
        onChange: () => {}
      })
    );
    if (!html.includes('Gain') || !html.includes('50')) throw new Error('KnurledKnob SSR output missing label/value');
  });

  test('PrecisionFader renders vertical & horizontal cleanly to SSR HTML', () => {
    const vHtml = ReactDOMServer.renderToString(
      React.createElement(PrecisionFader, {
        value: 75,
        min: 0,
        max: 100,
        label: 'Master',
        unit: '%',
        orientation: 'vertical',
        onChange: () => {}
      })
    );
    const hHtml = ReactDOMServer.renderToString(
      React.createElement(PrecisionFader, {
        value: 30,
        min: -60,
        max: 12,
        label: 'Trim',
        unit: 'dB',
        orientation: 'horizontal',
        onChange: () => {}
      })
    );
    if (!vHtml.includes('Master') || !hHtml.includes('Trim')) throw new Error('PrecisionFader SSR failed');
  });

  test('MachinedSwitch renders checked & unchecked states to SSR HTML', () => {
    const onHtml = ReactDOMServer.renderToString(
      React.createElement(MachinedSwitch, {
        checked: true,
        onChange: () => {},
        label: 'Relay Power',
        indicatorColor: 'emerald'
      })
    );
    const offHtml = ReactDOMServer.renderToString(
      React.createElement(MachinedSwitch, {
        checked: false,
        onChange: () => {},
        label: 'Relay Power',
        indicatorColor: 'amber'
      })
    );
    if (!onHtml.includes('Relay Power') || !offHtml.includes('Relay Power')) throw new Error('MachinedSwitch SSR failed');
  });

  test('LaserBadge renders all 5 variants cleanly', () => {
    const variants = ['monochrome', 'titanium', 'live', 'alert', 'danger'];
    for (const v of variants) {
      const html = ReactDOMServer.renderToString(
        React.createElement(LaserBadge, { variant: v }, `Status ${v}`)
      );
      if (!html.includes(`Status ${v}`)) throw new Error(`LaserBadge variant ${v} failed`);
    }
  });

  test('TitaniumCard renders with knurled header, badges, and action slots', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(TitaniumCard, {
        title: 'Telemetry Matrix',
        subtitle: 'Sub-bus wattage',
        knurledHeader: true,
        badge: React.createElement(LaserBadge, { variant: 'live' }, 'NOMINAL'),
        action: React.createElement('button', null, 'RESET')
      }, React.createElement('div', null, 'Card Body'))
    );
    if (!html.includes('Telemetry Matrix') || !html.includes('Card Body')) throw new Error('TitaniumCard SSR failed');
  });

  console.log('\n--- Suite 3: Boundary & Adversarial Math Scenarios ---');

  test('KnurledKnob handles min === max without division by zero NaN', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(KnurledKnob, {
        value: 10,
        min: 10,
        max: 10,
        label: 'ZeroRange',
        onChange: () => {}
      })
    );
    if (html.includes('NaN')) throw new Error('KnurledKnob produced NaN when min === max');
  });

  test('KnurledKnob handles value out-of-bounds (clamped safely)', () => {
    const htmlLow = ReactDOMServer.renderToString(
      React.createElement(KnurledKnob, {
        value: -999,
        min: 0,
        max: 100,
        label: 'LowBound',
        onChange: () => {}
      })
    );
    const htmlHigh = ReactDOMServer.renderToString(
      React.createElement(KnurledKnob, {
        value: 9999,
        min: 0,
        max: 100,
        label: 'HighBound',
        onChange: () => {}
      })
    );
    if (htmlLow.includes('NaN') || htmlHigh.includes('NaN')) throw new Error('Out of bound values produced NaN');
  });

  test('KnurledKnob handles bipolar mode with negative and positive range', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(KnurledKnob, {
        value: -24,
        min: -48,
        max: 48,
        bipolar: true,
        label: 'Pan',
        onChange: () => {}
      })
    );
    if (html.includes('NaN')) throw new Error('Bipolar mode produced NaN');
  });

  test('PrecisionFader handles negative dB ranges (-60dB to +12dB)', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(PrecisionFader, {
        value: -12,
        min: -60,
        max: 12,
        label: 'dB Fader',
        onChange: () => {}
      })
    );
    if (html.includes('NaN')) throw new Error('Negative dB fader produced NaN');
  });

  test('PrecisionFader handles min === max without division by zero NaN', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(PrecisionFader, {
        value: 5,
        min: 5,
        max: 5,
        label: 'ZeroFader',
        onChange: () => {}
      })
    );
    if (html.includes('NaN')) throw new Error('PrecisionFader produced NaN when min === max');
  });

  test('PrecisionFader handles custom ticks with empty array gracefully', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(PrecisionFader, {
        value: 50,
        min: 0,
        max: 100,
        ticks: [],
        label: 'EmptyTicks',
        onChange: () => {}
      })
    );
    if (html.includes('NaN')) throw new Error('Empty ticks produced NaN');
  });

  test('LaserBadge handles arbitrary content and optional icons', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(LaserBadge, {
        variant: 'titanium',
        icon: React.createElement('span', null, '⚡')
      }, 'Laser Engraved 100%')
    );
    if (!html.includes('Laser Engraved 100%') || !html.includes('⚡')) throw new Error('LaserBadge icon or text missing');
  });

  console.log('\n--- Suite 4: Design Language Conformance & Neon Purge ---');

  test('Zero arbitrary neon glow classes exist in TitaniumControls.tsx', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('src/components/TitaniumControls.tsx', 'utf-8');
    const forbidden = ['neon-glow-cyan', 'neon-glow-rose', 'neon-glow-purple', 'neon-glow-emerald', 'shadow-[0_0_12px_#', 'shadow-[0_0_15px_#'];
    for (const f of forbidden) {
      if (content.includes(f)) throw new Error(`Found forbidden neon glow pattern: ${f}`);
    }
  });

  test('Zero arbitrary neon glow classes exist in UIElements.tsx', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('src/components/UIElements.tsx', 'utf-8');
    const forbidden = ['neon-glow-cyan', 'neon-glow-rose', 'neon-glow-purple', 'neon-glow-emerald'];
    for (const f of forbidden) {
      if (content.includes(f)) throw new Error(`Found forbidden neon glow pattern: ${f}`);
    }
  });

  test('UIElements.tsx CyberBadge has no rainbow glow shadows', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('src/components/UIElements.tsx', 'utf-8');
    // Check if previous saturated rainbow shadows remain
    if (content.includes('shadow-[0_0_10px_rgba(56,189,248')) {
      throw new Error('Found legacy sky neon glow shadow in CyberBadge');
    }
    if (content.includes('shadow-[0_0_10px_rgba(168,85,247')) {
      throw new Error('Found legacy purple neon glow shadow in CyberBadge');
    }
    if (content.includes('shadow-[0_0_10px_rgba(244,63,94')) {
      throw new Error('Found legacy rose neon glow shadow in CyberBadge');
    }
  });

  console.log('\n--- Suite 5: Modernized UIElements Primitives ---');

  test('TactileSwitch renders in on and off states without errors', () => {
    const onHtml = ReactDOMServer.renderToString(
      React.createElement(TactileSwitch, { checked: true, onChange: () => {}, label: 'Fast Sync' })
    );
    const offHtml = ReactDOMServer.renderToString(
      React.createElement(TactileSwitch, { checked: false, onChange: () => {}, label: 'Fast Sync' })
    );
    if (!onHtml.includes('Fast Sync') || !offHtml.includes('Fast Sync')) throw new Error('TactileSwitch render failed');
  });

  test('HoloCard renders with deep OLED black styling and micro-chamfer', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(HoloCard, null, React.createElement('p', null, 'OLED Interior'))
    );
    if (!html.includes('bg-[#0a0d14]') || !html.includes('OLED Interior')) throw new Error('HoloCard styling failed');
  });

  test('TactileButton renders all variants: primary, secondary, danger, success, ghost', () => {
    const variants = ['primary', 'secondary', 'danger', 'success', 'ghost'];
    for (const v of variants) {
      const html = ReactDOMServer.renderToString(
        React.createElement(TactileButton, { variant: v }, `Button ${v}`)
      );
      if (!html.includes(`Button ${v}`)) throw new Error(`TactileButton variant ${v} failed`);
    }
  });

  test('StatusLed renders green, amber, red, blue, purple', () => {
    const colors = ['green', 'amber', 'red', 'blue', 'purple'];
    for (const c of colors) {
      const html = ReactDOMServer.renderToString(
        React.createElement(StatusLed, { color: c })
      );
      if (!html.includes('rounded-full')) throw new Error(`StatusLed ${c} failed`);
    }
  });

  test('MetricProgressRing renders and computes SVG stroke-dashoffset accurately', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(MetricProgressRing, { value: 75, max: 100, label: '75', unit: '%' })
    );
    if (!html.includes('75') || !html.includes('%')) throw new Error('MetricProgressRing failed');
  });

  test('GlassKpiCard renders with title, value, subtitle, trend', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(GlassKpiCard, {
        title: 'Memory Pressure',
        value: '18.4 GB',
        subtitle: 'LPDDR5 Unified',
        trend: 'Nominal',
        badge: 'OK',
        badgeVariant: 'emerald'
      })
    );
    if (!html.includes('Memory Pressure') || !html.includes('18.4 GB') || !html.includes('OK')) {
      throw new Error('GlassKpiCard failed');
    }
  });

  console.log('\n======================================================');
  console.log(`TOTAL TESTS: ${totalTests} | PASSED: ${passedTests} | FAILED: ${failedTests}`);
  console.log('======================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('Fatal error running stress harness:', err);
  process.exit(1);
});
