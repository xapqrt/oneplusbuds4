import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

const PORT = Number(process.env.PORT) || 3456;
const BudsBleController = require('./earbuds/buds_ble_controller.cjs');

const EQ_FREQS = [250, 1000, 2000, 4000, 8000, 16000];
const VALID_ANC_MODES = ['off', 'transparency', 'adaptive', 'low', 'moderate', 'high', 'auto'];
const VALID_EQ_PRESETS = ['balanced', 'clear_vocals', 'bass', 'custom'];
const SWITCH_FEATURE_MAP = {
  wearDetection: 0x05,
  gameMode: 0x06,
  multipoint: 0x11,
  highToneQuality: 0x18,
  spatialAudio: 0x1B,
  autoVolume: 0x1C,
  bassWave: 0x1D,
  autoOTA: 0x04,
};

const ACTION_MAP = {
  singleTap: 1,
  doubleTap: 2,
  tripleTap: 3,
  longPress: 4,
  slide: 5,
  callDoubleTap: 2,
  callTripleTap: 3,
  callLongPress: 6,
};

const FN_MAP = {
  none: 0,
  play_pause: 1,
  voice_assistant: 3,
  previous: 5,
  next: 6,
  volume: 7,
  anc_cycle: 8,
  switch_song: 10,
  game_mode: 17,
  ai_summary: 25,
  reject: 28,
  answer_hangup: 29,
};

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

let wss = null;
function broadcastEarbuds(data) {
  if (!wss) return;
  const msg = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(msg);
    }
  });
}

const budsBle = new BudsBleController((hwState) => {
  broadcastEarbuds({ type: 'buds_hardware', ...hwState });
});

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (err) {
        reject(err);
      }
    });
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && reqPath === '/api/earbuds/hardware') {
    sendJson(res, 200, budsBle.getState());
    return;
  }

  if (req.method === 'GET' && reqPath === '/api/earbuds/status') {
    const state = budsBle.getState();
    sendJson(res, 200, {
      connected: state.connected,
      budsHardware: state,
    });
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/profile') {
    try {
      const payload = await readJson(req);
      const { applyNow, ...patch } = payload;
      const profile = budsBle.saveProfile(patch);
      let syncResult = null;
      if (applyNow) {
        syncResult = await budsBle.syncAndVerifyAll('profile_update');
      } else {
        budsBle.emitUpdate();
      }
      sendJson(res, 200, { success: true, profile, syncResult, state: budsBle.getState() });
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/anc') {
    try {
      const { mode } = await readJson(req);
      if (!VALID_ANC_MODES.includes(mode)) {
        return sendJson(res, 400, { error: `Invalid ANC mode: ${mode}` });
      }
      const out = await budsBle.applySetting('anc', { cmd: 'anc', mode }, { ancMode: mode });
      sendJson(res, 200, out);
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/eq') {
    try {
      const { preset } = await readJson(req);
      if (!VALID_EQ_PRESETS.includes(preset)) {
        return sendJson(res, 400, { error: `Invalid EQ preset: ${preset}` });
      }
      const out = await budsBle.applySetting('eq', { cmd: 'eq_preset', preset }, { eqPreset: preset });
      sendJson(res, 200, out);
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/custom-eq') {
    try {
      const { bands } = await readJson(req);
      if (!Array.isArray(bands) || bands.length !== 6) {
        return sendJson(res, 400, { error: 'bands must be an array of 6 {freq, gain} items' });
      }
      const normalized = EQ_FREQS.map((freq, idx) => {
        const raw = bands[idx]?.gain ?? 0;
        const clamped = Math.max(-6, Math.min(6, Math.round(Number(raw) || 0)));
        return { freq, gain: clamped };
      });
      const customEq = { eqId: 4, name: 'Custom', bands: normalized };
      const out = await budsBle.applySetting(
        'customEq',
        { cmd: 'custom_eq', eqId: 4, name: 'Custom', isSelected: 1, min: -6, max: 6, bands: normalized },
        { eqPreset: 'custom', customEq }
      );
      sendJson(res, 200, out);
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/basswave') {
    try {
      const { level } = await readJson(req);
      const clamped = Math.max(-6, Math.min(6, Math.round(Number(level) || 0)));
      const out = await budsBle.applySetting('bassWave', { cmd: 'basswave', level: clamped }, { bassWave: clamped });
      sendJson(res, 200, out);
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/switch') {
    try {
      const { feature, enabled } = await readJson(req);
      const featureId = SWITCH_FEATURE_MAP[feature];
      if (featureId === undefined) {
        return sendJson(res, 400, { error: `Unknown feature: ${feature}` });
      }
      const val = Boolean(enabled);
      const out = await budsBle.applySetting(
        feature,
        { cmd: 'switch', featureId, enabled: val },
        { switches: { [feature]: val } }
      );
      sendJson(res, 200, out);
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/gesture') {
    try {
      const { side, action, function: fn, items } = await readJson(req);
      const isCall = Boolean(action && action.startsWith('call'));
      const sideNum = isCall ? 4 : (side === 'right' ? 2 : 1);
      const ctxNum = isCall ? 6 : 1;
      const resolvedItems = Array.isArray(items) ? items : [{
        side: sideNum,
        context: ctxNum,
        action: ACTION_MAP[action] || 1,
        function: typeof fn === 'number' ? fn : (FN_MAP[fn] ?? 0),
      }];
      const patch = side && action ? { gestures: { [side]: { [action]: fn } } } : null;
      const out = await budsBle.applySetting('gestures', { cmd: 'gesture', items: resolvedItems }, patch);
      sendJson(res, 200, out);
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/prompt-volume') {
    try {
      const { volume } = await readJson(req);
      const clamped = Math.max(1, Math.min(10, Math.round(Number(volume) || 6)));
      const out = await budsBle.applySetting('promptVolume', { cmd: 'prompt_volume', volume: clamped }, { promptVolume: clamped });
      sendJson(res, 200, out);
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/find') {
    try {
      const { side, active } = await readJson(req);
      const slots = side === 'left' ? [1] : side === 'right' ? [2] : [1, 2];
      const enabled = active !== false && side !== 'stop';
      const out = budsBle.sendDaemonCommand({ cmd: 'find', slots, enabled });
      sendJson(res, 200, { success: out.sent || !budsBle.connected, connected: budsBle.connected, ...out });
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/fit-test') {
    try {
      const { action } = await readJson(req);
      const enabled = action !== 'stop';
      const out = budsBle.sendDaemonCommand({ cmd: 'fit_test', enabled });
      sendJson(res, 200, { success: out.sent || !budsBle.connected, connected: budsBle.connected, ...out });
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/multipoint') {
    try {
      const { operation, address } = await readJson(req);
      const out = budsBle.sendDaemonCommand({ cmd: 'multipoint_op', op: Number(operation) || 0, addr: String(address || '') });
      sendJson(res, 200, { success: out.sent || !budsBle.connected, connected: budsBle.connected, ...out });
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/sync-verify') {
    try {
      await readJson(req);
      const out = await budsBle.syncAndVerifyAll('manual');
      sendJson(res, 200, out);
    } catch (e) {
      sendJson(res, 500, { error: e.message });
    }
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/earbuds/diagnostic') {
    try {
      const payload = await readJson(req);
      const out = await budsBle.sendDiagnostic(payload.command ?? payload);
      sendJson(res, 200, out);
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  // Static assets from dist/
  const distPath = path.join(__dirname, 'dist');
  if (fs.existsSync(distPath)) {
    let filePath = path.join(distPath, reqPath === '/' ? 'index.html' : reqPath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(distPath, 'index.html');
    }
    const ext = path.extname(filePath);
    try {
      const data = fs.readFileSync(filePath);
      res.writeHead(200, { 'Content-Type': CONTENT_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
      return;
    } catch (e) {}
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

wss = new WebSocketServer({ server });
wss.on('connection', (ws) => {
  ws.send(JSON.stringify({
    type: 'init',
    budsHardware: budsBle.getState(),
  }));
});

budsBle.start();

server.listen(PORT, () => {
  console.log(`OnePlus Buds 4 Studio server running on http://localhost:${PORT}`);
});
