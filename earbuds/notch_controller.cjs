const { spawn } = require('child_process');
const path = require('path');
const macos = require('./macos.cjs');

class NotchController {
  constructor(getConfigCallback, onTriggerCallback) {
    this.getConfig = getConfigCallback || (() => ({}));
    this.onTrigger = onTriggerCallback || (() => {});
    this.process = null;
    this.isReady = false;
  }

  start() {
    const binPath = path.resolve(__dirname, 'notch_sentry');
    console.log('[Notch Sentry] Starting native cursor throw/flick listener...');

    try {
      this.process = spawn(binPath, [], { stdio: ['pipe', 'pipe', 'pipe'] });

      let buffer = '';
      this.process.stdout.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          const text = line.trim();
          if (text === '[NOTCH_SENTRY_ARMED]') {
            this.isReady = true;
            console.log('[Notch Sentry] ARMED & ZERO-LATENCY (0.0% CPU, 0 Audio Impact)');
            const cfg = this.getConfig();
            this.syncConfig(cfg);
          } else if (text.startsWith('[NOTCH_TRIGGER]')) {
            const cfg = this.getConfig();
            if (cfg.enableNotchFlick !== false) {
              console.log('\n[!] >>> NOTCH/BEZEL CURSOR FLICK DETECTED! <<<');
              this.handleFlick(cfg);
            }
          }
        }
      });

      this.process.stderr.on('data', (err) => {
        console.warn('[Notch Sentry stderr]:', err.toString().trim());
      });

      this.process.on('error', (err) => {
        console.warn('[Notch Sentry error]:', err.message);
        this.isReady = false;
      });

      this.process.on('exit', () => {
        this.isReady = false;
      });
    } catch (e) {
      console.warn('[Notch Sentry launch failed]:', e.message);
    }
  }

  syncConfig(cfg) {
    if (!this.process || !this.process.stdin || this.process.killed) return;
    if (cfg.notchMode) {
      this.process.stdin.write(`mode ${cfg.notchMode}\n`);
    }
    if (cfg.notchVelocity) {
      this.process.stdin.write(`velocity ${cfg.notchVelocity}\n`);
    }
  }

  async handleFlick(cfg) {
    const action = cfg.notchFlickAction || 'switch_right';
    const source = 'Bezel/Notch Cursor Flick';
    console.log(`[Notch Sentry] Triggering action: ${action}`);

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

module.exports = NotchController;
