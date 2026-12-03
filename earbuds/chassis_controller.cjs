const { spawn } = require('child_process');
const path = require('path');
const macos = require('./macos.cjs');

class ChassisController {
  constructor(getConfigCallback, onTriggerCallback, onTelemetryCallback) {
    this.getConfig = getConfigCallback || (() => ({}));
    this.onTrigger = onTriggerCallback || (() => {});
    this.onTelemetry = onTelemetryCallback || (() => {});
    this.process = null;
    this.isReady = false;
  }

  start() {
    const binPath = path.resolve(__dirname, 'chassis_listener');
    console.log('[Chassis Sentry] Starting native acoustic impulse listener...');

    try {
      this.process = spawn(binPath, [], { stdio: ['pipe', 'pipe', 'pipe'] });

      let buffer = '';
      this.process.stdout.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          const text = line.trim();
          if (text === '[CHASSIS_READY]') {
            this.isReady = true;
            console.log('[Chassis Sentry] ARMED & ACTIVE (Zero Bluetooth impact)');
            // Apply initial threshold
            const cfg = this.getConfig();
            const th = cfg.chassisThreshold || 0.08;
            this.setThreshold(th);
          } else if (text.startsWith('[VIBRATION_TRIGGER]')) {
            const cfg = this.getConfig();
            if (cfg.enableChassisTap !== false) {
              console.log('\n[!] >>> CHASSIS MECHANICAL TAP DETECTED! <<<');
              this.handleTap(cfg);
            }
          } else if (text.startsWith('[TELEMETRY]')) {
            const parts = text.split(' ');
            if (parts.length >= 4) {
              const peak = parseFloat(parts[1]) || 0;
              const threshold = parseFloat(parts[2]) || 0.08;
              const baseline = parseFloat(parts[3]) || 0.005;
              this.onTelemetry({ peak, threshold, baseline, time: Date.now() });
            }
          }
        }
      });

      this.process.stderr.on('data', (err) => {
        console.warn('[Chassis Sentry stderr]:', err.toString().trim());
      });

      this.process.on('error', (err) => {
        console.warn('[Chassis Sentry error]:', err.message);
        this.isReady = false;
      });

      this.process.on('exit', () => {
        this.isReady = false;
      });
    } catch (e) {
      console.warn('[Chassis Sentry launch failed]:', e.message);
    }
  }

  setThreshold(val) {
    if (this.process && this.process.stdin && !this.process.killed) {
      this.process.stdin.write(`threshold ${val}\n`);
    }
  }

  async handleTap(cfg) {
    const action = cfg.chassisTapAction || 'switch_right';
    const source = 'Chassis / Desk Contact Tap';
    console.log(`[Chassis Sentry] Executing configured action: ${action}`);

    if (action === 'panic') {
      const res = await macos.triggerPanic(cfg);
      this.onTrigger(source, res.status);
    } else if (action === 'return') {
      const res = await macos.restore(cfg);
      this.onTrigger(source, res.status);
    } else {
      const res = await macos.executeAction(action, cfg);
      this.onTrigger(`${source} [${action}]`, res.status || 'success');
    }
  }

  stop() {
    if (this.process) {
      this.process.kill();
      this.process = null;
    }
  }
}

module.exports = ChassisController;
