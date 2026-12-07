const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PROFILE_PATH = path.join(__dirname, 'buds4_profile.json');
const DAEMON_PATH = path.join(__dirname, 'buds_ble_daemon');

const DEFAULT_PROFILE = {
  deviceName: 'OnePlus Buds 4',
  modelId: '065414',
  autoEnforceOnConnect: true,
  lockedSettings: {
    anc: true,
    eq: true,
    customEq: true,
    bassWave: true,
    wearDetection: true,
    gameMode: true,
    multipoint: true,
    highToneQuality: false,
    spatialAudio: true,
    autoVolume: true,
    autoOTA: false,
    promptVolume: true,
    gestures: true,
  },
  ancMode: 'off',
  eqPreset: 'balanced',
  customEq: {
    eqId: 4,
    name: 'Custom',
    bands: [
      { freq: 250, gain: 0 },
      { freq: 1000, gain: 0 },
      { freq: 2000, gain: 0 },
      { freq: 4000, gain: 0 },
      { freq: 8000, gain: 0 },
      { freq: 16000, gain: 0 },
    ],
  },
  bassWave: 0,
  switches: {
    wearDetection: false,
    gameMode: false,
    multipoint: true,
    highToneQuality: false,
    spatialAudio: false,
    autoVolume: false,
    bassWave: true,
    autoOTA: false,
  },
  promptVolume: 6,
  gestures: {
    left: {
      singleTap: 'none',
      doubleTap: 'next',
      tripleTap: 'previous',
      longPress: 'anc_cycle',
      slide: 'volume',
      callDoubleTap: 'answer_hangup',
      callLongPress: 'reject',
    },
    right: {
      singleTap: 'play_pause',
      doubleTap: 'next',
      tripleTap: 'previous',
      longPress: 'anc_cycle',
      slide: 'volume',
      callDoubleTap: 'answer_hangup',
      callLongPress: 'reject',
    },
  },
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function deepMerge(target, source) {
  const out = { ...target };
  for (const key of Object.keys(source || {})) {
    const val = source[key];
    if (val && typeof val === 'object' && !Array.isArray(val) && target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])) {
      out[key] = deepMerge(target[key], val);
    } else if (val !== undefined) {
      out[key] = val;
    }
  }
  return out;
}

class BudsBleController {
  constructor(onUpdate) {
    this.onUpdate = onUpdate || (() => {});
    this.profile = this.loadProfile();
    this.daemon = null;
    this.daemonReady = false;
    this.connected = false;
    this.hardware = null;
    this.syncing = false;
    this.lastSyncAt = null;
    this.lastVerifiedAt = null;
    this.multipointLockout = null;
    this.lastDiagnostic = null;
    this.enforcedKeys = new Set();
    this.autoHealCooldowns = new Map();
    this.pollKeyTimers = new Map();
    this.autoHealedCount = 0;
    this.lastAutoHealAt = null;
    this.respawnTimer = null;
    this.stopped = false;
    this.diagnosticWaiters = [];
  }

  loadProfile() {
    try {
      if (fs.existsSync(PROFILE_PATH)) {
        const raw = fs.readFileSync(PROFILE_PATH, 'utf8');
        return deepMerge(DEFAULT_PROFILE, JSON.parse(raw));
      }
    } catch (e) {
      console.warn('[BudsBleController] Failed to load profile, using defaults:', e.message);
    }
    this.saveProfile(DEFAULT_PROFILE);
    return JSON.parse(JSON.stringify(DEFAULT_PROFILE));
  }

  saveProfile(nextProfile) {
    this.profile = deepMerge(DEFAULT_PROFILE, nextProfile);
    try {
      fs.writeFileSync(PROFILE_PATH, JSON.stringify(this.profile, null, 2) + '\n', 'utf8');
    } catch (e) {
      console.error('[BudsBleController] Failed to save profile:', e.message);
    }
    this.syncAncGuardToDaemon();
    return this.profile;
  }

  syncAncGuardToDaemon() {
    if (!this.daemonReady) return;
    const enabled = Boolean(
      this.profile.autoEnforceOnConnect &&
      this.profile.lockedSettings?.anc !== false &&
      this.profile.ancMode &&
      this.profile.ancMode !== 'off'
    );
    this.sendDaemonCommand({ cmd: 'set_anc_guard', mode: enabled ? this.profile.ancMode : null });
  }

  start() {
    this.stopped = false;
    this.spawnDaemon();
  }

  stop() {
    this.stopped = true;
    if (this.respawnTimer) {
      clearTimeout(this.respawnTimer);
      this.respawnTimer = null;
    }
    if (this.daemon) {
      try { this.daemon.kill(); } catch (e) {}
      this.daemon = null;
    }
  }

  spawnDaemon() {
    if (this.stopped) return;
    if (!fs.existsSync(DAEMON_PATH)) {
      console.warn('[BudsBleController] buds_ble_daemon binary not found at', DAEMON_PATH);
      this.daemonReady = false;
      this.respawnTimer = setTimeout(() => this.spawnDaemon(), 5000);
      return;
    }

    try {
      this.daemon = spawn(DAEMON_PATH, [], { stdio: ['pipe', 'pipe', 'pipe'] });
      let buffer = '';

      this.daemon.stdout.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const msg = JSON.parse(trimmed);
            this.handleDaemonMessage(msg);
          } catch (e) {
            console.warn('[BudsBleController] Non-JSON daemon line:', trimmed);
          }
        }
      });

      this.daemon.stderr.on('data', (err) => {
        const text = err.toString().trim();
        if (text) console.warn('[buds_ble_daemon stderr]:', text);
      });

      this.daemon.on('error', (err) => {
        console.warn('[buds_ble_daemon error]:', err.message);
        this.daemonReady = false;
        this.connected = false;
        this.hardware = null;
        this.emitUpdate();
      });

      this.daemon.on('exit', (code) => {
        console.warn('[buds_ble_daemon] exited with code', code);
        this.daemonReady = false;
        this.connected = false;
        this.hardware = null;
        this.daemon = null;
        this.emitUpdate();
        if (!this.stopped) {
          this.respawnTimer = setTimeout(() => this.spawnDaemon(), 3000);
        }
      });
    } catch (e) {
      console.warn('[BudsBleController] Failed to spawn daemon:', e.message);
      this.daemonReady = false;
      if (!this.stopped) {
        this.respawnTimer = setTimeout(() => this.spawnDaemon(), 5000);
      }
    }
  }

  sendDaemonCommand(cmdObj) {
    if (!this.daemon || !this.daemon.stdin || this.daemon.killed) {
      return { sent: false, reason: 'daemon_unavailable' };
    }
    try {
      this.daemon.stdin.write(JSON.stringify(cmdObj) + '\n');
      return { sent: true };
    } catch (e) {
      return { sent: false, reason: e.message };
    }
  }

  handleDaemonMessage(msg) {
    const type = msg.type || msg.event;

    if (type === 'ready') {
      this.daemonReady = true;
      this.syncAncGuardToDaemon();
      this.sendDaemonCommand({ cmd: 'status' });
      this.emitUpdate();
      return;
    }

    if (type === 'status') {
      const wasConnected = this.connected;
      this.connected = Boolean(msg.connected);
      if (msg.multipointLockout !== undefined) {
        this.multipointLockout = msg.multipointLockout
          ? (this.multipointLockout || { active: true, since: new Date().toISOString(), message: 'Multipoint phone session holding control' })
          : null;
      }
      if (!this.connected) {
        this.hardware = null;
      } else if (!wasConnected) {
        this.hardware = this.normalizeHardware({ deviceName: msg.peripheralName || 'OnePlus Buds 4' }, this.hardware);
        this.sendDaemonCommand({ cmd: 'poll_all' });
      }
      this.emitUpdate();
      return;
    }

    if (type === 'connected') {
      this.connected = true;
      this.multipointLockout = null;
      this.hardware = this.normalizeHardware({ deviceName: msg.name || 'OnePlus Buds 4' }, this.hardware);
      this.sendDaemonCommand({ cmd: 'poll_all' });
      this.emitUpdate();
      if (this.profile.autoEnforceOnConnect) {
        setTimeout(() => {
          if (this.connected && !this.syncing) {
            this.syncAndVerifyAll('auto_connect').catch(() => {});
          }
        }, 600);
      }
      return;
    }

    if (type === 'disconnected') {
      this.connected = false;
      this.hardware = null;
      this.multipointLockout = null;
      this.emitUpdate();
      return;
    }

    if (type === 'telemetry' || type === 'poll_result' || type === 'push') {
      const data = msg.data || msg;
      if (data.connected === false) {
        this.connected = false;
        this.hardware = null;
      } else {
        this.connected = true;
        this.hardware = this.normalizeDaemonData(data, this.hardware);
        this.lastVerifiedAt = new Date().toISOString();
        this.checkAndAutoHeal();
      }
      this.emitUpdate();
      return;
    }

    if (type === 'ack') {
      if (msg.ok === true || msg.status === 0) {
        this.multipointLockout = null;
      }
      if (msg.json !== undefined) {
        this.lastDiagnostic = msg.json;
        while (this.diagnosticWaiters.length > 0) {
          const resolve = this.diagnosticWaiters.shift();
          resolve(this.lastDiagnostic);
        }
      }
      this.emitUpdate();
      return;
    }

    if (type === 'multipoint_lockout') {
      this.multipointLockout = {
        active: true,
        since: new Date().toISOString(),
        message: msg.reason || msg.message || 'Phone app (HeyMelody) is holding control session via Multipoint; Mac writes may be overridden or unacked.',
      };
      this.emitUpdate();
      return;
    }

    if (type === 'diagnostic' || type === 'diagnostic_reply') {
      this.lastDiagnostic = msg.data ?? msg.payload ?? msg;
      while (this.diagnosticWaiters.length > 0) {
        const resolve = this.diagnosticWaiters.shift();
        resolve(this.lastDiagnostic);
      }
      this.emitUpdate();
      return;
    }

    if (type === 'error') {
      console.warn('[buds_ble_daemon error msg]:', msg.message || msg);
    }
  }

  normalizeDaemonData(data, prev) {
    const patch = {};
    if (data.fwVersion !== undefined) patch.firmware = data.fwVersion;
    if (data.codec?.name !== undefined) patch.codec = data.codec.name;
    if (data.battery) {
      if (data.battery.left) {
        patch.left = { ...(prev?.left || {}), battery: data.battery.left.level, charging: Boolean(data.battery.left.charging) };
      }
      if (data.battery.right) {
        patch.right = { ...(prev?.right || {}), battery: data.battery.right.level, charging: Boolean(data.battery.right.charging) };
      }
    }
    if (data.wear) {
      if (data.wear.left) {
        patch.left = { ...(patch.left || prev?.left || {}), wear: data.wear.left.state };
      }
      if (data.wear.right) {
        patch.right = { ...(patch.right || prev?.right || {}), wear: data.wear.right.state };
      }
    }
    if (data.anc?.mode !== undefined) patch.ancMode = data.anc.mode;
    if (data.eqPreset?.name !== undefined) patch.eqPreset = data.eqPreset.name;
    if (Array.isArray(data.eqProfiles)) {
      const selected = data.eqProfiles.find((p) => p.isSelected) || data.eqProfiles.find((p) => p.eqId === 4) || data.eqProfiles[0];
      if (selected) {
        patch.customEq = {
          eqId: selected.eqId,
          name: selected.name || 'Custom',
          bands: selected.bands || [],
        };
      }
    }
    if (data.basswave?.level !== undefined) patch.bassWave = data.basswave.level;
    if (data.switches) {
      const sw = data.switches;
      patch.switches = {
        wearDetection: sw.wear_detection ?? sw.wearDetection,
        gameMode: sw.game_mode ?? sw.gameMode,
        multipoint: sw.multipoint,
        highToneQuality: sw.high_tone_quality ?? sw.highToneQuality,
        spatialAudio: sw.spatial_audio ?? sw.spatialAudio,
        autoVolume: sw.auto_volume ?? sw.autoVolume,
        bassWave: sw.basswave ?? sw.bassWave,
        autoOTA: sw.auto_firmware_update ?? sw.autoOTA,
      };
    }
    if (data.promptVolume !== undefined) patch.promptVolume = data.promptVolume;
    if (Array.isArray(data.multipoint)) patch.multipointDevices = data.multipoint;
    if (Array.isArray(data.gestures)) {
      patch.rawGestures = data.gestures;
      const fnNames = {
        0: 'none',
        1: 'play_pause',
        3: 'voice_assistant',
        5: 'previous',
        6: 'next',
        7: 'volume',
        8: 'anc_cycle',
        10: 'switch_song',
        17: 'game_mode',
        25: 'ai_summary',
        28: 'reject',
        29: 'answer_hangup',
      };
      const mediaActionNames = { 1: 'singleTap', 2: 'doubleTap', 3: 'tripleTap', 4: 'longPress', 5: 'slide' };
      const callActionNames = { 2: 'callDoubleTap', 3: 'callTripleTap', 6: 'callLongPress' };
      const decoded = { left: {}, right: {} };
      for (const item of data.gestures) {
        const fnName = fnNames[item.function] ?? String(item.function);
        if (item.context === 6) {
          const act = callActionNames[item.action];
          if (act) {
            if (item.side === 1 || item.side === 4) decoded.left[act] = fnName;
            if (item.side === 2 || item.side === 4) decoded.right[act] = fnName;
          }
        } else {
          const act = mediaActionNames[item.action];
          if (act) {
            if (item.side === 1) decoded.left[act] = fnName;
            else if (item.side === 2) decoded.right[act] = fnName;
          }
        }
      }
      patch.gestures = decoded;
    }
    return this.normalizeHardware(patch, prev);
  }

  normalizeHardware(payload, prev) {
    const base = prev ? { ...prev } : {
      deviceName: 'OnePlus Buds 4',
      modelId: '065414',
      firmware: null,
      codec: null,
      left: { battery: null, charging: false, wear: null },
      right: { battery: null, charging: false, wear: null },
      ancMode: null,
      eqPreset: null,
      customEq: null,
      bassWave: null,
      switches: {},
      promptVolume: null,
      gestures: null,
      multipointDevices: [],
    };

    if (payload.deviceName) base.deviceName = payload.deviceName;
    if (payload.modelId) base.modelId = payload.modelId;
    if (payload.firmware !== undefined) base.firmware = payload.firmware;
    if (payload.codec !== undefined) base.codec = payload.codec;
    if (payload.left) base.left = { ...base.left, ...payload.left };
    if (payload.right) base.right = { ...base.right, ...payload.right };
    if (payload.ancMode !== undefined) base.ancMode = payload.ancMode;
    if (payload.eqPreset !== undefined) base.eqPreset = payload.eqPreset;
    if (payload.customEq !== undefined) base.customEq = payload.customEq;
    if (payload.bassWave !== undefined) base.bassWave = payload.bassWave;
    if (payload.switches) base.switches = { ...base.switches, ...payload.switches };
    if (payload.promptVolume !== undefined) base.promptVolume = payload.promptVolume;
    if (payload.gestures) base.gestures = deepMerge(base.gestures || {}, payload.gestures);
    if (Array.isArray(payload.multipointDevices)) base.multipointDevices = payload.multipointDevices;

    return base;
  }

  buildChecklist() {
    const p = this.profile;
    const hw = this.hardware;
    const locked = p.lockedSettings || {};
    const verifiedAt = this.lastVerifiedAt;

    const evalItem = (key, label, target, actual, opts = {}) => {
      if (opts.osLimited) {
        return {
          key,
          label,
          status: 'os_limited',
          target,
          actual: actual ?? null,
          locked: Boolean(locked[key]),
          lastVerifiedAt: verifiedAt,
          mismatch: null,
          note: opts.note,
        };
      }
      if (!this.connected || !hw) {
        return {
          key,
          label,
          status: 'disconnected',
          target,
          actual: null,
          locked: Boolean(locked[key]),
          lastVerifiedAt: verifiedAt,
          mismatch: null,
          note: opts.note || null,
        };
      }
      if (this.multipointLockout?.active) {
        return {
          key,
          label,
          status: 'blocked_multipoint',
          target,
          actual: actual ?? null,
          locked: Boolean(locked[key]),
          lastVerifiedAt: verifiedAt,
          mismatch: this.multipointLockout.message,
          note: opts.note || null,
        };
      }

      const matches = opts.compare
        ? opts.compare(target, actual)
        : JSON.stringify(target) === JSON.stringify(actual);

      if (actual === null || actual === undefined) {
        if (opts.omitReadbackFallback && this.enforcedKeys.has(key)) {
          return {
            key,
            label,
            status: 'auto_enforced_mac',
            target,
            actual: target,
            locked: Boolean(locked[key]),
            lastVerifiedAt: verifiedAt,
            mismatch: null,
            note: opts.omitReadbackFallback,
          };
        }
        return {
          key,
          label,
          status: 'pending_sync',
          target,
          actual: null,
          locked: Boolean(locked[key]),
          lastVerifiedAt: verifiedAt,
          mismatch: 'Awaiting read-back from earbuds',
          note: opts.note || null,
        };
      }

      if (matches) {
        return {
          key,
          label,
          status: this.enforcedKeys.has(key) ? 'auto_enforced_mac' : 'persisted_on_bud',
          target,
          actual,
          locked: Boolean(locked[key]),
          lastVerifiedAt: verifiedAt,
          mismatch: null,
          note: opts.note || null,
        };
      }

      return {
        key,
        label,
        status: 'pending_sync',
        target,
        actual,
        locked: Boolean(locked[key]),
        lastVerifiedAt: verifiedAt,
        mismatch: `Target ${JSON.stringify(target)} differs from bud ${JSON.stringify(actual)}`,
        note: opts.note || null,
      };
    };

    const sw = hw?.switches || {};
    const pSw = p.switches || {};

    return [
      evalItem('anc', 'ANC / Noise Mode', p.ancMode, hw?.ancMode),
      evalItem('eq', 'EQ Preset', p.eqPreset, hw?.eqPreset),
      evalItem('customEq', '6-Band Custom EQ', p.customEq?.bands, hw?.customEq?.bands, {
        compare: (t, a) => Array.isArray(t) && Array.isArray(a) && t.length === a.length && t.every((b, i) => b.freq === a[i]?.freq && b.gain === a[i]?.gain),
      }),
      evalItem('bassWave', 'BassWave Level', p.bassWave, hw?.bassWave),
      evalItem('wearDetection', 'In-Ear Detection (0x05)', pSw.wearDetection, sw.wearDetection),
      evalItem('gameMode', 'Game Mode / Low Latency (0x06)', pSw.gameMode, sw.gameMode),
      evalItem('multipoint', 'Dual Connection / Multipoint (0x11)', pSw.multipoint, sw.multipoint),
      evalItem('highToneQuality', 'High Tone Quality / Hi-Res (0x18)', pSw.highToneQuality, sw.highToneQuality),
      evalItem('spatialAudio', 'Spatial Audio 3D Fixed (0x1B)', pSw.spatialAudio, sw.spatialAudio),
      evalItem('autoVolume', 'Control Auto Volume (0x1C)', pSw.autoVolume, sw.autoVolume, {
        omitReadbackFallback: 'Buds 4 firmware omits 0x1C in 0x810D batch read-back; enforced via 0x0403',
      }),
      evalItem('autoOTA', 'Auto Firmware Update (0x04)', pSw.autoOTA, sw.autoOTA),
      evalItem('promptVolume', 'Prompt Tone Volume', p.promptVolume, hw?.promptVolume),
      evalItem('gestures', 'Touch & Slide Gestures', p.gestures, hw?.gestures),
      evalItem('caseBattery', 'Charging Case Battery', null, null, {
        osLimited: true,
        note: 'Case battery is not exposed on OPOv1 0x0106 or HeyMelody SDK; only broadcast in BLE advertisement when lid opens.',
      }),
      evalItem('lhdcCodec', 'LHDC 5.0 Codec', 'LHDC', hw?.codec || 'AAC-LC', {
        osLimited: true,
        note: 'Buds 4 supports LHDC, but macOS CoreAudio lacks an LHDC encoder and caps A2DP at AAC 44.1 kHz.',
      }),
    ];
  }

  getState() {
    return {
      connected: this.connected,
      daemonReady: this.daemonReady,
      hardware: this.connected ? {
        ...this.hardware,
        multipointLockout: this.multipointLockout,
        diagnostic: this.lastDiagnostic,
      } : null,
      profile: this.profile,
      checklist: this.buildChecklist(),
      syncing: this.syncing,
      lastSyncAt: this.lastSyncAt,
      autoHealedCount: this.autoHealedCount,
      lastAutoHealAt: this.lastAutoHealAt,
    };
  }

  checkAndAutoHeal() {
    if (!this.connected || !this.hardware || this.syncing || !this.profile.autoEnforceOnConnect) {
      return;
    }
    const now = Date.now();
    const p = this.profile;
    const hw = this.hardware;
    const locked = p.lockedSettings || {};

    const tryHeal = (key, cmdObj) => {
      const last = this.autoHealCooldowns.get(key) || 0;
      if (now - last < 1500) return;
      this.autoHealCooldowns.set(key, now);
      this.enforcedKeys.add(key);
      const res = this.sendDaemonCommand(cmdObj);
      if (res.sent) {
        this.autoHealedCount += 1;
        this.lastAutoHealAt = new Date().toISOString();
      }
    };

    if (locked.wearDetection !== false && hw.switches?.wearDetection !== undefined && hw.switches.wearDetection !== p.switches.wearDetection) {
      tryHeal('wearDetection', { cmd: 'switch', featureId: 0x05, enabled: Boolean(p.switches.wearDetection) });
    }
    if (locked.anc !== false && hw.ancMode && hw.ancMode !== p.ancMode) {
      tryHeal('anc', { cmd: 'anc', mode: p.ancMode });
    }
    if (locked.eq !== false && hw.eqPreset && hw.eqPreset !== p.eqPreset) {
      tryHeal('eq', { cmd: 'eq_preset', preset: p.eqPreset });
    }
    if (locked.customEq !== false && p.eqPreset === 'custom' && Array.isArray(p.customEq?.bands) && Array.isArray(hw.customEq?.bands)) {
      const match = p.customEq.bands.length === hw.customEq.bands.length &&
        p.customEq.bands.every((b, i) => b.freq === hw.customEq.bands[i]?.freq && b.gain === hw.customEq.bands[i]?.gain);
      if (!match) {
        tryHeal('customEq', { cmd: 'custom_eq', eqId: p.customEq.eqId ?? 4, name: p.customEq.name || 'Custom', isSelected: 1, min: -6, max: 6, bands: p.customEq.bands });
      }
    }
    if (locked.bassWave !== false && hw.bassWave !== null && hw.bassWave !== undefined && hw.bassWave !== p.bassWave) {
      tryHeal('bassWave', { cmd: 'basswave', level: p.bassWave });
    }
  }

  emitUpdate() {
    this.onUpdate(this.getState());
  }

  applyOptimisticHardwarePatch(profilePatch) {
    if (!this.connected || !this.hardware || !profilePatch) return;
    if (profilePatch.ancMode !== undefined) this.hardware.ancMode = profilePatch.ancMode;
    if (profilePatch.eqPreset !== undefined) this.hardware.eqPreset = profilePatch.eqPreset;
    if (profilePatch.customEq !== undefined) this.hardware.customEq = profilePatch.customEq;
    if (profilePatch.bassWave !== undefined) this.hardware.bassWave = profilePatch.bassWave;
    if (profilePatch.switches) {
      this.hardware.switches = { ...(this.hardware.switches || {}), ...profilePatch.switches };
    }
    if (profilePatch.promptVolume !== undefined) this.hardware.promptVolume = profilePatch.promptVolume;
    if (profilePatch.gestures) {
      this.hardware.gestures = deepMerge(this.hardware.gestures || {}, profilePatch.gestures);
    }
  }

  async applySetting(key, cmdObj, profilePatch) {
    if (profilePatch) {
      this.saveProfile(profilePatch);
      this.applyOptimisticHardwarePatch(profilePatch);
    }
    this.enforcedKeys.add(key);
    const res = this.sendDaemonCommand(cmdObj);
    this.emitUpdate();
    if (this.connected && res.sent) {
      const pollKeyMap = {
        anc: 'anc',
        eq: 'eq',
        customEq: 'custom_eq',
        bassWave: 'basswave',
        wearDetection: 'switches',
        gameMode: 'switches',
        multipoint: 'switches',
        highToneQuality: 'switches',
        spatialAudio: 'switches',
        autoVolume: 'switches',
        autoOTA: 'switches',
        gestures: 'gestures',
        promptVolume: 'prompt_volume',
      };
      const pollKey = pollKeyMap[key];
      const timerKey = pollKey || 'all';
      if (this.pollKeyTimers.has(timerKey)) {
        clearTimeout(this.pollKeyTimers.get(timerKey));
      }
      const timer = setTimeout(() => {
        this.pollKeyTimers.delete(timerKey);
        if (pollKey) {
          this.sendDaemonCommand({ cmd: 'poll_key', key: pollKey });
        } else {
          this.sendDaemonCommand({ cmd: 'poll_all' });
        }
      }, 350);
      this.pollKeyTimers.set(timerKey, timer);
    }
    return {
      success: res.sent || !this.connected,
      connected: this.connected,
      savedToProfile: true,
      sentToBuds: res.sent,
      reason: res.reason || null,
      state: this.getState(),
    };
  }

  async syncAndVerifyAll(reason = 'manual') {
    if (this.syncing) {
      return { success: false, reason: 'sync_already_in_progress', state: this.getState() };
    }
    this.syncing = true;
    this.emitUpdate();

    try {
      if (!this.connected) {
        return { success: false, reason: 'disconnected', state: this.getState() };
      }

      const p = this.profile;
      const locked = p.lockedSettings || {};
      const steps = [];

      if (locked.anc !== false) {
        steps.push(['anc', { cmd: 'anc', mode: p.ancMode }]);
      }
      if (locked.eq !== false) {
        steps.push(['eq', { cmd: 'eq_preset', preset: p.eqPreset }]);
      }
      if (locked.customEq !== false && p.eqPreset === 'custom' && Array.isArray(p.customEq?.bands)) {
        steps.push(['customEq', { cmd: 'custom_eq', eqId: p.customEq.eqId ?? 4, name: p.customEq.name || 'Custom', bands: p.customEq.bands }]);
      }
      if (locked.bassWave !== false) {
        steps.push(['bassWave', { cmd: 'basswave', level: p.bassWave }]);
      }

      const switchMap = {
        wearDetection: 0x05,
        gameMode: 0x06,
        multipoint: 0x11,
        highToneQuality: 0x18,
        spatialAudio: 0x1B,
        autoVolume: 0x1C,
        bassWave: 0x1D,
        autoOTA: 0x04,
      };
      for (const [swKey, featureId] of Object.entries(switchMap)) {
        if (locked[swKey] !== false && p.switches && p.switches[swKey] !== undefined) {
          steps.push([swKey, { cmd: 'switch', feature: swKey, featureId, enabled: Boolean(p.switches[swKey]) }]);
        }
      }

      if (locked.promptVolume !== false && p.promptVolume !== undefined) {
        steps.push(['promptVolume', { cmd: 'prompt_volume', volume: p.promptVolume }]);
      }

      for (let i = 0; i < steps.length; i++) {
        const [key, cmdObj] = steps[i];
        this.enforcedKeys.add(key);
        this.sendDaemonCommand(cmdObj);
        if (i < steps.length - 1) {
          await sleep(120);
        }
      }

      // Targeted read-back verification 450ms later
      await sleep(450);
      this.sendDaemonCommand({ cmd: 'poll_all' });
      await sleep(350);

      this.lastSyncAt = new Date().toISOString();
      this.lastVerifiedAt = this.lastSyncAt;
      return { success: true, reason, appliedCount: steps.length, state: this.getState() };
    } finally {
      this.syncing = false;
      this.emitUpdate();
    }
  }

  async sendDiagnostic(command) {
    if (!this.connected) {
      return { success: false, reason: 'disconnected', data: null };
    }
    const payload = typeof command === 'string' ? command : JSON.stringify(command);
    const sent = this.sendDaemonCommand({ cmd: 'diagnostic', payload });
    if (!sent.sent) {
      return { success: false, reason: sent.reason, data: null };
    }
    const data = await new Promise((resolve) => {
      const timer = setTimeout(() => {
        const idx = this.diagnosticWaiters.indexOf(resolve);
        if (idx >= 0) this.diagnosticWaiters.splice(idx, 1);
        resolve(null);
      }, 2500);
      this.diagnosticWaiters.push((val) => {
        clearTimeout(timer);
        resolve(val);
      });
    });
    return { success: data !== null, data };
  }
}

module.exports = BudsBleController;
