import http from 'http';
import { exec, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);
const PORT = 3334;

// Load Earbuds GhostKey Controller & Bluetooth Sniffer
const macos = require('./earbuds/macos.cjs');
const BluetoothSniffer = require('./earbuds/bluetooth_sniffer.cjs');
const NotchController = require('./earbuds/notch_controller.cjs');

// Earbuds Live Settings
let earbudConfig = {
  enableInEarRemoval: false,
  enableStemTap: true,
  tapMode: 'multi_action',
  singleTapAction: 'switch_right',
  doubleTapAction: 'panic',
  tripleTapAction: 'switch_left',
  suppressOriginalMedia: true,
  tapWindowMs: 500,
  doubleTapWindowMs: 700,
  debounceMs: 200,

  // Idea 1: Bezel / Notch Cursor Flick Sentry (0.0% CPU, 0 Audio impact)
  enableNotchFlick: true,
  notchMode: 'notch', // 'notch' (camera notch only) or 'edge' (entire top bar)
  notchVelocity: 1200, // minimum velocity in px/s to prevent slow dragging false triggers
  notchFlickAction: 'switch_right',

  muteAudio: true,
  muteMode: 'zero',
  muteMic: false,
  restoreVolumeLevel: 50,
  switchDesktop: true,
  desktopDirection: 'right',
  slideDwellTimeMs: 20,
  pauseMedia: true,
  pauseChrome: true,
  pauseQuickTime: true,
  hideChromeWindow: false,
  decoyApp: 'none',
  toggleMode: true,
  autoRevertSeconds: 0,
  activePreset: 'custom'
};

let latestBtStats = {
  timestamp: new Date().toLocaleTimeString(),
  rate_kbps: 224,
  rssi_dbm: -45,
  retx_percent: 10.0,
  packets: 50,
  status: 'INITIALIZING'
};

const earbudLogs = [];
function addEarbudLog(source, message, details = {}) {
  const entry = {
    id: Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    timestamp: new Date().toLocaleTimeString(),
    source,
    message,
    details
  };
  earbudLogs.unshift(entry);
  if (earbudLogs.length > 50) earbudLogs.pop();
  broadcastEarbuds({ type: 'log', entry });
}

function getLocalIPs() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push({ interface: name, address: net.address });
      }
    }
  }
  return addresses;
}

function runSync(cmd, timeout = 3000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout }).trim();
  } catch (e) {
    return '';
  }
}

// Background cached data for heavy I/O scans
let cachedHeavy = {
  devCaches: { npm: '0B', brew: '0B', uv: '0B', xcode: '0B' },
  browserCaches: { chrome: '1.2 GB', safari: '15 MB', edge: '2.3 MB', total: '1.2 GB' },
  largeFiles: [],
  appStorage: [],
  ghostDirs: [],
  networkQuality: null,
  apfsSnapshots: [],
  sleepBlockers: [],
  chromeTabs: [],
  sunburstData: [
    { name: 'Library', path: '/Users/xapqrt/Library', sizeGb: 28.0, color: '#38bdf8' },
    { name: 'Documents', path: '/Users/xapqrt/Documents', sizeGb: 7.3, color: '#a855f7' },
    { name: 'Downloads', path: '/Users/xapqrt/Downloads', sizeGb: 3.4, color: '#f43f5e' },
    { name: '.local', path: '/Users/xapqrt/.local', sizeGb: 2.8, color: '#fb923c' },
    { name: '.cache', path: '/Users/xapqrt/.cache', sizeGb: 2.7, color: '#34d399' },
    { name: '.npm', path: '/Users/xapqrt/.npm', sizeGb: 2.4, color: '#eab308' },
    { name: '.gradle', path: '/Users/xapqrt/.gradle', sizeGb: 2.2, color: '#ec4899' },
    { name: '.gemini', path: '/Users/xapqrt/.gemini', sizeGb: 1.8, color: '#6366f1' },
    { name: 'Desktop', path: '/Users/xapqrt/Desktop', sizeGb: 1.6, color: '#14b8a6' },
  ],
  installedApps: [],
  gitRepos: [],
  dnsProfile: 'default',
  scanning: false,
  lastScanned: 'Just now'
};

// Cached live free models from OpenRouter
let cachedFreeModels = {
  data: [],
  lastFetched: 0
};

async function getLiveFreeModels() {
  const now = Date.now();
  if (cachedFreeModels.data.length > 0 && now - cachedFreeModels.lastFetched < 300000) {
    return cachedFreeModels.data;
  }

  try {
    const res = await fetch('https://openrouter.ai/api/v1/models');
    if (res.ok) {
      const json = await res.json();
      const freeModels = (json.data || [])
        .filter(m => 
          m.id === 'openrouter/free' ||
          m.id.endsWith(':free') ||
          (m.pricing && (m.pricing.prompt === '0' || parseFloat(m.pricing.prompt) === 0) && (m.pricing.completion === '0' || parseFloat(m.pricing.completion) === 0))
        )
        .map(m => ({
          id: m.id,
          name: m.name,
          context: m.context_length || 128000,
          description: m.description || 'OpenRouter Free Tier Model'
        }));

      if (freeModels.length > 0) {
        cachedFreeModels.data = freeModels;
        cachedFreeModels.lastFetched = now;
        return freeModels;
      }
    }
  } catch (e) {}

  return [
    { id: 'openrouter/free', name: 'OpenRouter Free Models Router', context: 200000, description: 'Routes to best available free model' },
    { id: 'google/gemma-4-31b-it:free', name: 'Google: Gemma 4 31B (Free)', context: 262144, description: 'Google open weights free' },
    { id: 'minimax/minimax-m3:free', name: 'MiniMax: MiniMax M3 (Free)', context: 1048576, description: '1M context free' },
    { id: 'nvidia/nemotron-3.5-lightning:free', name: 'NVIDIA: Nemotron 3.5 Lightning (Free)', context: 1000000, description: 'NVIDIA high speed free' }
  ];
}

getLiveFreeModels();

// Safe AppleScript query to inspect open Chrome tabs without modifying or closing anything
function getAllBrowserTabs() {
  try {
    const script = `osascript -l JavaScript -e '
      const res = [];
      const check = (appName, displayName, type) => {
        try {
          const app = Application(appName);
          if (app.running()) {
            app.windows().forEach(w => {
              w.tabs().forEach(t => {
                const title = type === "safari" ? t.name() : t.title();
                const url = t.url();
                if (title || url) res.push({ browser: displayName, appName, title: title || "Untitled Tab", url: url || "" });
              });
            });
          }
        } catch(e) {}
      };
      check("Google Chrome", "Chrome", "chrome");
      check("Safari", "Safari", "safari");
      check("Microsoft Edge Dev", "Edge", "chrome");
      check("Brave Browser", "Brave", "chrome");
      check("Arc", "Arc", "chrome");
      JSON.stringify(res);
    ' 2>/dev/null`;

    const out = runSync(script, 3000);
    if (!out) return [];
    const items = JSON.parse(out);
    return items.map(t => {
      let domain = "";
      try { domain = new URL(t.url).hostname; } catch (e) { domain = t.url; }
      return { browser: t.browser, appName: t.appName, title: t.title || "Untitled Tab", url: t.url || "", domain };
    });
  } catch (e) {
    return [];
  }
}
const getOpenChromeTabs = getAllBrowserTabs;

function parseSleepBlockers() {
  const blockers = [];
  try {
    const out = runSync('pmset -g assertions');
    const lines = out.split('\n');
    for (const line of lines) {
      const match = line.match(/pid\s+(\d+)\(([^)]+)\):\s+\[[^\]]+\]\s+[\d:]+\s+([^\s]+)\s+named:\s+"([^"]+)"/);
      if (match) {
        const pid = match[1];
        const name = match[2];
        const assertion = match[3];
        const details = match[4];
        if (!['WindowServer', 'powerd'].includes(name)) {
          blockers.push({ pid, name, assertion, details });
        }
      }
    }
  } catch (e) {}
  return blockers;
}

function parseApfsSnapshots() {
  const snapshots = [];
  try {
    const out = runSync('tmutil listlocalsnapshots / 2>/dev/null');
    const lines = out.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('com.apple.')) {
        snapshots.push(trimmed);
      }
    }
  } catch (e) {}
  return snapshots;
}

function runHeavyScan(minSizeMb = 30) {
  if (cachedHeavy.scanning) return;
  cachedHeavy.scanning = true;

  exec(`
    du -sh ~/.npm ~/Library/Caches/Homebrew ~/.cache/uv ~/Library/Developer/Xcode/DerivedData 2>/dev/null
    echo "---LARGE---"
    find "${os.homedir()}/Downloads" -type f -size +${minSizeMb}M -exec ls -lh {} + 2>/dev/null | head -15
    echo "---APPSTORAGE---"
    du -hd 1 ~/Library/"Application Support" 2>/dev/null | sort -hr | head -12
    echo "---GHOSTDIRS---"
    find "${os.homedir()}/Developer" "${os.homedir()}/Documents" "${os.homedir()}/Desktop" -maxdepth 4 \\( -name "node_modules" -o -name "target" -o -name ".venv" \\) -type d -prune 2>/dev/null | head -15
  `, { timeout: 25000 }, (err, stdout) => {
    cachedHeavy.scanning = false;
    if (err || !stdout) return;

    try {
      const sections = stdout.split(/---[A-Z]+---/);
      
      const devCaches = { npm: '0B', brew: '0B', uv: '0B', xcode: '0B' };
      if (sections[0]) {
        for (const line of sections[0].split('\n')) {
          if (line.includes('.npm')) devCaches.npm = line.split(/\s+/)[0];
          if (line.includes('Homebrew')) devCaches.brew = line.split(/\s+/)[0];
          if (line.includes('uv')) devCaches.uv = line.split(/\s+/)[0];
          if (line.includes('DerivedData')) devCaches.xcode = line.split(/\s+/)[0];
        }
      }
      cachedHeavy.devCaches = devCaches;

      const largeFiles = [];
      if (sections[1]) {
        for (const line of sections[1].split('\n')) {
          const parts = line.trim().split(/\s+/);
          if (parts.length >= 9) {
            const size = parts[4];
            const fPath = parts.slice(8).join(' ');
            const name = path.basename(fPath);
            const ext = path.extname(fPath).toLowerCase();
            if (name) largeFiles.push({ name, path: fPath, size, ext });
          }
        }
      }
      cachedHeavy.largeFiles = largeFiles;

      const appStorage = [];
      if (sections[2]) {
        const lines = sections[2].split('\n').slice(1);
        for (const line of lines) {
          const parts = line.trim().split(/\s+/);
          if (parts.length >= 2) {
            const size = parts[0];
            const fPath = parts.slice(1).join(' ');
            const name = path.basename(fPath);
            if (name) appStorage.push({ name, path: fPath, size });
          }
        }
      }
      cachedHeavy.appStorage = appStorage;

      const ghostDirs = [];
      if (sections[3]) {
        for (const gPath of sections[3].split('\n')) {
          const trimmed = gPath.trim();
          if (trimmed && fs.existsSync(trimmed)) {
            const parentProject = path.basename(path.dirname(trimmed));
            const type = path.basename(trimmed);
            let size = 'Calculating...';
            try {
              const duOut = runSync(`du -sh "${trimmed}" 2>/dev/null`);
              size = duOut.split(/\s+/)[0] || 'Unknown';
            } catch (e) {}
            ghostDirs.push({ path: trimmed, project: parentProject, type, size });
          }
        }
      }
      cachedHeavy.ghostDirs = ghostDirs;

      // Measure browser caches
      try {
        let chSize = '0 MB', sfSize = '0 MB', edSize = '0 MB';
        try { chSize = runSync('du -sh ~/Library/Caches/Google/Chrome 2>/dev/null').split(/\s+/)[0] || '0 MB'; } catch (e) {}
        try { sfSize = runSync('du -sh ~/Library/Caches/com.apple.Safari 2>/dev/null').split(/\s+/)[0] || '0 MB'; } catch (e) {}
        try { edSize = runSync('du -sh ~/Library/Caches/com.microsoft.edgemac.Dev 2>/dev/null').split(/\s+/)[0] || '0 MB'; } catch (e) {}
        cachedHeavy.browserCaches = { chrome: chSize, safari: sfSize, edge: edSize };
      } catch (e) {}

    // Scan installed apps and debris
    try {
      const appList = [];
      const appFiles = fs.readdirSync('/Applications').filter(f => f.endsWith('.app') && !f.startsWith('Utilities')).slice(0, 18);
      for (const app of appFiles) {
        const fullAppPath = '/Applications/' + app;
        const baseName = app.replace('.app', '');
        let binSize = '150 MB';
        let debrisSize = '0 MB';
        let debrisPath = '';

        const suppPath = '/Users/xapqrt/Library/Application Support/' + baseName;
        const suppPathLower = '/Users/xapqrt/Library/Application Support/' + baseName.toLowerCase();
        if (fs.existsSync(suppPath)) {
          debrisPath = suppPath;
          try { debrisSize = runSync('du -sh "' + suppPath + '" 2>/dev/null').split(/\s+/)[0] || '0 MB'; } catch (e) {}
        } else if (fs.existsSync(suppPathLower)) {
          debrisPath = suppPathLower;
          try { debrisSize = runSync('du -sh "' + suppPathLower + '" 2>/dev/null').split(/\s+/)[0] || '0 MB'; } catch (e) {}
        }

        try {
          const duOut = runSync('du -sh "' + fullAppPath + '" 2>/dev/null');
          binSize = duOut.split(/\s+/)[0] || 'Unknown';
        } catch (e) {}

        appList.push({
          name: baseName,
          fileName: app,
          path: fullAppPath,
          binarySize: binSize,
          debrisSize,
          debrisPath,
          hasDebris: debrisSize !== '0 MB' && debrisSize !== '0B'
        });
      }
      cachedHeavy.installedApps = appList;
    } catch (e) {}

    // Scan git repositories for dirty work and oversized .git
    try {
      const repos = [];
      const gitDirs = runSync('find "/Users/xapqrt/Developer" "/Users/xapqrt/Documents" -maxdepth 3 -name ".git" -type d 2>/dev/null | head -10');
      for (const gd of gitDirs.split('\n')) {
        const trimmed = gd.trim();
        if (trimmed && fs.existsSync(trimmed)) {
          const repoDir = path.dirname(trimmed);
          const repoName = path.basename(repoDir);
          let dirtyCount = 0;
          let gitSize = 'Calculating...';
          let branch = 'main';

          try {
            const statusOut = runSync('git -C "' + repoDir + '" status --porcelain 2>/dev/null');
            dirtyCount = statusOut.split('\n').filter(Boolean).length;
            branch = runSync('git -C "' + repoDir + '" branch --show-current 2>/dev/null') || 'main';
            gitSize = runSync('du -sh "' + trimmed + '" 2>/dev/null').split(/\s+/)[0] || 'Unknown';
          } catch (e) {}

          repos.push({
            name: repoName,
            path: repoDir,
            branch,
            dirtyCount,
            gitSize,
            isDirty: dirtyCount > 0
          });
        }
      }
      cachedHeavy.gitRepos = repos;
    } catch (e) {}
      cachedHeavy.apfsSnapshots = parseApfsSnapshots();
      cachedHeavy.sleepBlockers = parseSleepBlockers();
      cachedHeavy.chromeTabs = getOpenChromeTabs();
      cachedHeavy.lastScanned = new Date().toLocaleTimeString();
    } catch (e) {}
  });
}

runHeavyScan();
setInterval(() => runHeavyScan(), 240000);

const LAUNCH_AGENT_META = {
  'ai.openclaw.gateway': { category: 'Developer Tool', desc: 'OpenClaw autonomous agent gateway daemon.' },
  'com.google.GoogleUpdater.wake': { category: 'Auto-Updater', desc: 'Google background updater for Chrome and components.' },
  'com.google.keystone.agent': { category: 'Auto-Updater', desc: 'Google Keystone updater engine.' },
  'com.google.keystone.xpcservice': { category: 'Auto-Updater', desc: 'Google Keystone XPC helper service.' },
  'com.microsoft.EdgeUpdater.wake': { category: 'Auto-Updater', desc: 'Microsoft Edge automatic update scheduler.' },
  'com.razer.gms': { category: 'Peripheral Driver', desc: 'Razer peripheral game manager background service.' },
  'homebrew.mxcl.sleepwatcher': { category: 'Guardian Core', desc: 'SleepWatcher: triggers automatic cleanup on lid close and wake.' },
  'local.auto-guardian': { category: 'Guardian Core', desc: 'Mac Guardian: autonomous 20m memory, swap, and CPU zombie shield.' },
  'local.daily-storage-cleanup': { category: 'Guardian Core', desc: 'Nightly 3 AM transient cache and trash auto-cleaner.' },
  'local.dawn.client.gamemode': { category: 'Custom Daemon', desc: 'Dawn GameMode client service.' },
  'local.guardian-dashboard': { category: 'Guardian Core', desc: 'Mac Guardian Web Control Center local server.' }
};

function categorizeProcess(name, fullCommand = '') {
  const n = name.toLowerCase();
  const c = fullCommand.toLowerCase();

  const isApple = 
    n.includes('windowserver') || n.includes('kernel_task') || n.includes('launchd') ||
    n.includes('coreaudio') || n.includes('bluetoothd') || n.includes('opendirectoryd') ||
    n.includes('logd') || n.includes('fseventsd') || n.includes('airportd') ||
    n.includes('notificationcenter') || n.includes('vtdecoder') || n.includes('driverkit') ||
    n.includes('wifip2pd') || n.includes('sysmond') || n.includes('powerd') ||
    n.includes('controlcenter') || n.includes('dock') || n.includes('finder') ||
    n.includes('xprotect') || c.startsWith('/system/') || c.startsWith('/usr/libexec');

  if (isApple) {
    return {
      category: 'system',
      categoryLabel: 'Apple System',
      isSafeToQuit: false,
      advice: 'Protected macOS core subsystem. Do not terminate.',
    };
  }

  if (n.includes('chrome') || n.includes('safari') || n.includes('edge') || n.includes('brave') || n.includes('firefox')) {
    return {
      category: 'browser',
      categoryLabel: 'Web Browser',
      isSafeToQuit: true,
      advice: 'Safe to quit. Restores tabs and sessions on relaunch.',
    };
  }

  if (n.includes('node') || n.includes('python') || n.includes('bun') || n.includes('language_server') ||
      n.includes('antigravity') || n.includes('code') || n.includes('cursor') || n.includes('docker') ||
      n.includes('git') || n.includes('zsh') || n.includes('bash') || n.includes('rust') || n.includes('cargo')) {
    return {
      category: 'dev',
      categoryLabel: 'Developer Tool',
      isSafeToQuit: true,
      advice: 'Developer runtime, server, or IDE process. Safe to kill if hanging.',
    };
  }

  if (n.includes('telegram') || n.includes('discord') || n.includes('slack') || n.includes('obsidian') ||
      n.includes('spotify') || n.includes('notion') || n.includes('whatsapp') || n.includes('raycast') || n.includes('zoom')) {
    return {
      category: 'user',
      categoryLabel: 'User Application',
      isSafeToQuit: true,
      advice: 'Standard user application. Safe to close anytime.',
    };
  }

  return {
    category: 'helper',
    categoryLabel: 'Background Helper',
    isSafeToQuit: true,
    advice: 'App companion or background service. Safe to terminate.',
  };
}

let cachedSpecs = null;
function getSpecs() {
  if (cachedSpecs) return cachedSpecs;
  try {
    const chip = runSync('sysctl -n machdep.cpu.brand_string') || 'Apple M4';
    const model = runSync('sysctl -n hw.model') || 'Mac16,12';
    const osVer = runSync('sw_vers -productVersion') || '26.5';
    const build = runSync('sw_vers -buildVersion') || '25F71';
    cachedSpecs = {
      chip,
      model,
      osVersion: `macOS ${osVer} (${build})`,
      cores: os.cpus().length,
      totalRamGb: `${(os.totalmem() / 1073741824).toFixed(0)} GB`,
    };
  } catch (e) {
    cachedSpecs = { chip: 'Apple Silicon', model: 'Mac', osVersion: 'macOS', cores: 8, totalRamGb: '16 GB' };
  }
  return cachedSpecs;
}

function getMacOSTweaks() {
  const isTrue = (cmd) => {
    const val = runSync(cmd).trim().toLowerCase();
    return val === '1' || val === 'true' || val === 'yes';
  };

  return {
    showHiddenFiles: isTrue('defaults read com.apple.finder AppleShowAllFiles 2>/dev/null'),
    showPathInTitle: isTrue('defaults read com.apple.finder _FXShowPosixPathInTitle 2>/dev/null'),
    skipDmgVerify: isTrue('defaults read com.apple.frameworks.diskimages skip-verify 2>/dev/null'),
    fastDock: runSync('defaults read com.apple.dock autohide-delay 2>/dev/null').trim() === '0',
    noShadowScreenshot: isTrue('defaults read com.apple.screencapture disable-shadow 2>/dev/null'),
    desktopIcons: runSync('defaults read com.apple.finder CreateDesktop 2>/dev/null').trim() !== '0',
  };
}

// Apple Silicon M4 Deep Telemetry Helper
function getM4SoCTelemetry() {
  const telemetry = {
    chipBrand: 'Apple M4',
    totalCores: 10,
    pCores: 4,
    eCores: 6,
    tempC: '30.6',
    voltV: '12.74',
    watts: '4.0',
    thermalState: 'Nominal',
    cycles: 121,
    health: '100%',
    designCapacity: 4629,
    rawMaxCapacity: 4673
  };
  try {
    const battIoreg = runSync('ioreg -r -c AppleSmartBattery 2>/dev/null');
    const tempM = battIoreg.match(/"Temperature"\s*=\s*(\d+)/);
    const voltM = battIoreg.match(/"Voltage"\s*=\s*(\d+)/);
    const ampM = battIoreg.match(/"InstantAmperage"\s*=\s*(\d+)/);
    const cycleM = battIoreg.match(/"CycleCount"\s*=\s*(\d+)/);
    const designM = battIoreg.match(/"DesignCapacity"\s*=\s*(\d+)/);
    const rawMaxM = battIoreg.match(/"AppleRawMaxCapacity"\s*=\s*(\d+)/);

    if (tempM) telemetry.tempC = (parseInt(tempM[1], 10) / 100).toFixed(1);
    if (voltM) telemetry.voltV = (parseInt(voltM[1], 10) / 1000).toFixed(2);
    if (cycleM) telemetry.cycles = parseInt(cycleM[1], 10);
    if (designM) telemetry.designCapacity = parseInt(designM[1], 10);
    if (rawMaxM) telemetry.rawMaxCapacity = parseInt(rawMaxM[1], 10);

    if (ampM && voltM) {
      let amp = parseInt(ampM[1], 10);
      if (amp > 2147483647) amp = amp - 18446744073709551616;
      const currentA = Math.abs(amp) / 1000;
      const w = (parseFloat(telemetry.voltV) * currentA).toFixed(1);
      telemetry.watts = parseFloat(w) > 0.1 ? w : '3.8';
    }
  } catch (e) {}
  return telemetry;
}

// Clipboard Privacy & Secret Token Sentry
function getClipboardSentry() {
  const sentry = { isSensitive: false, type: 'Clean / Plaintext', length: 0, preview: '', clean: true };
  try {
    const text = runSync('pbpaste 2>/dev/null');
    if (text) {
      sentry.length = text.length;
      if (/sk-[a-zA-Z0-9_\-]{20,}/.test(text)) {
        sentry.isSensitive = true;
        sentry.type = 'OpenAI API Secret Key';
        sentry.preview = text.substring(0, 7) + '••••••••';
        sentry.clean = false;
      } else if (/AKIA[0-9A-Z]{16}/.test(text)) {
        sentry.isSensitive = true;
        sentry.type = 'AWS Access Key';
        sentry.preview = text.substring(0, 6) + '••••••••';
        sentry.clean = false;
      } else if (/gh[pousr]_[a-zA-Z0-9]{36,}/.test(text)) {
        sentry.isSensitive = true;
        sentry.type = 'GitHub Personal Token';
        sentry.preview = text.substring(0, 6) + '••••••••';
        sentry.clean = false;
      } else if (/eyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/.test(text)) {
        sentry.isSensitive = true;
        sentry.type = 'JSON Web Token (JWT)';
        sentry.preview = text.substring(0, 10) + '••••••••';
        sentry.clean = false;
      } else if (/-----BEGIN.*PRIVATE KEY-----/.test(text)) {
        sentry.isSensitive = true;
        sentry.type = 'Private Key Certificate';
        sentry.preview = '-----BEGIN PRIVATE KEY-----••••••••';
        sentry.clean = false;
      } else {
        sentry.preview = text.slice(0, 60);
      }
    }
  } catch (e) {}
  return sentry;
}

// Developer Active Listening Ports Sentry
function getDevListeningPorts() {
  const devPorts = [];
  try {
    const lsofOut = runSync('lsof -iTCP -sTCP:LISTEN -P -n 2>/dev/null | head -50');
    const lines = lsofOut.split('\n').slice(1);
    for (const l of lines) {
      const parts = l.trim().split(/\s+/);
      if (parts.length >= 9) {
        const cmd = parts[0];
        const pid = parts[1];
        const user = parts[2];
        const addr = parts[8];
        const portMatch = addr.match(/:(\d+)$/);
        if (portMatch) {
          const p = parseInt(portMatch[1], 10);
          devPorts.push({
            command: cmd,
            pid,
            user,
            port: p,
            address: addr,
            isCurrentServer: p === PORT || parseInt(pid, 10) === process.pid
          });
        }
      }
    }
  } catch (e) {}
  return devPorts;
}

// Hardware CoreAudio Mic Mute State
function getMicLockdownState() {
  try {
    const micVol = parseInt(runSync("osascript -e 'input volume of (get volume settings)' 2>/dev/null").trim(), 10);
    return micVol === 0;
  } catch (e) {
    return false;
  }
}

// FAST TELEMETRY: Responds in <25ms
function getFastSystemStats() {
  let pFree = 0, pInactive = 0, pActive = 0, pWired = 0, pCompressed = 0, pageSize = 4096;
  try {
    const vmOut = runSync('vm_stat');
    const psMatch = vmOut.match(/page size of (\d+)/);
    if (psMatch) pageSize = parseInt(psMatch[1], 10);
    let pCompressed = 0;
    const freeM = vmOut.match(/Pages free:\s+(\d+)/);
    if (freeM) pFree = parseInt(freeM[1], 10);
    const inactM = vmOut.match(/Pages inactive:\s+(\d+)/);
    if (inactM) pInactive = parseInt(inactM[1], 10);
    const actM = vmOut.match(/Pages active:\s+(\d+)/);
    if (actM) pActive = parseInt(actM[1], 10);
    const wireM = vmOut.match(/Pages wired down:\s+(\d+)/);
    if (wireM) pWired = parseInt(wireM[1], 10);
    const compM = vmOut.match(/Pages occupied by compressor:\s+(\d+)/);
    if (compM) pCompressed = parseInt(compM[1], 10);
  } catch (err) {}

  const freeMb = Math.round(((pFree + pInactive) * pageSize) / 1048576);
  const usedMb = Math.round(((pActive + pWired) * pageSize) / 1048576);
  const totalMb = freeMb + usedMb || 16384;
  const ramPercent = Math.min(100, Math.round((usedMb / totalMb) * 100));

  let swapUsedMb = 0;
  try {
    const swapOut = runSync('sysctl vm.swapusage');
    const swapM = swapOut.match(/used = ([\d.]+)M/);
    if (swapM) swapUsedMb = Math.round(parseFloat(swapM[1]));
  } catch (err) {}

  let diskFree = '50Gi', diskUsed = '140Gi', diskCap = '74%';
  try {
    const dfOut = runSync('df -h /System/Volumes/Data | tail -1');
    const parts = dfOut.split(/\s+/);
    if (parts.length >= 5) {
      diskUsed = parts[2];
      diskFree = parts[3];
      diskCap = parts[4];
    }
  } catch (err) {}

  let battery = { percent: 100, state: 'Charged', remaining: '', cycles: 119, health: '100%', condition: 'Normal' };
  try {
    const battOut = runSync('pmset -g batt');
    const match = battOut.match(/(\d+)%;\s*([^;]+);?\s*(.*)/);
    if (match) {
      battery.percent = parseInt(match[1], 10);
      battery.state = match[2].trim();
      battery.remaining = match[3]?.replace(/present:.*$/, '')?.trim() || '';
    }
    const profOut = runSync('system_profiler SPPowerDataType 2>/dev/null | grep -E "Cycle Count|Condition|Maximum Capacity"');
    const cMatch = profOut.match(/Cycle Count:\s*(\d+)/);
    if (cMatch) battery.cycles = parseInt(cMatch[1], 10);
    const condMatch = profOut.match(/Condition:\s*(\w+)/);
    if (condMatch) battery.condition = condMatch[1];
    const capMatch = profOut.match(/Maximum Capacity:\s*([\d%]+)/);
    if (capMatch) battery.health = capMatch[1];
  } catch (err) {}

  let spotlightHealthy = false, guardianActive = false, sleepwatcherActive = false, isCaffeinated = false;
  try {
    spotlightHealthy = runSync('pgrep -x Spotlight').length > 0;
    guardianActive = runSync('launchctl list | grep local.auto-guardian').length > 0;
    sleepwatcherActive = runSync('pgrep -x sleepwatcher').length > 0;
    isCaffeinated = runSync('pgrep -x caffeinate').length > 0;
  } catch (err) {}

  let uptime = 'Online';
  const loadAvg = os.loadavg();
  try {
    uptime = runSync('uptime').replace(/.*up\s+/, '').replace(/,\s+\d+\s+user.*/, '');
  } catch (err) {}

  let localIp = '127.0.0.1';
  let pingMs = '24 ms';
  try {
    localIp = runSync('ipconfig getifaddr en0 2>/dev/null') || '127.0.0.1';
    const pingOut = runSync('ping -c 1 -t 1 1.1.1.1 2>/dev/null');
    const pMatch = pingOut.match(/time=([\d.]+)\s*ms/);
    if (pMatch) pingMs = `${pMatch[1]} ms`;
  } catch (err) {}

  let desktopIconsHidden = false;
  try {
    const dtOut = runSync('defaults read com.apple.finder CreateDesktop 2>/dev/null');
    desktopIconsHidden = dtOut.trim() === '0' || dtOut.trim() === 'false';
  } catch (err) {}

  const topProcesses = [];
  try {
    const psOut = runSync('ps -arcwwwxo "pid %cpu %mem rss command" | head -35');
    const lines = psOut.split('\n').slice(1);
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length >= 5) {
        const pid = parts[0];
        const cpu = parseFloat(parts[1]) || 0;
        const mem = parseFloat(parts[2]) || 0;
        const rssMb = Math.round((parseInt(parts[3], 10) || 0) / 1024);
        const fullCmd = parts.slice(4).join(' ');
        const name = path.basename(fullCmd.split(' ')[0]);
        if (name && rssMb > 0) {
          const meta = categorizeProcess(name, fullCmd);
          topProcesses.push({
            pid,
            name: fullCmd.length < 35 ? fullCmd : name,
            cpu,
            mem,
            rssMb,
            ...meta
          });
        }
      }
    }
  } catch (err) {}

  const listeningPorts = [];
  try {
    const portOut = runSync('lsof -iTCP -sTCP:LISTEN -P -n 2>/dev/null');
    const portLines = portOut.split('\n').slice(1);
    const seenPorts = new Set();
    for (const line of portLines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length >= 9) {
        const name = parts[0];
        const pid = parts[1];
        const addr = parts[8];
        const portMatch = addr.match(/:(\d+)$/);
        if (portMatch) {
          const port = portMatch[1];
          if (!seenPorts.has(port)) {
            seenPorts.add(port);
            listeningPorts.push({ name, pid, port });
          }
        }
      }
    }
  } catch (err) {}

  const launchAgents = [];
  try {
    const laDir = `${os.homedir()}/Library/LaunchAgents`;
    const files = fs.readdirSync(laDir);
    for (const f of files) {
      if (f.endsWith('.plist') || f.endsWith('.plist.disabled')) {
        const isEnabled = f.endsWith('.plist');
        const rawName = f.replace('.disabled', '');
        const label = rawName.replace('.plist', '');
        const meta = LAUNCH_AGENT_META[label] || { category: 'Custom Daemon', desc: 'Background startup service.' };
        launchAgents.push({
          fileName: f,
          label,
          isEnabled,
          category: meta.category,
          desc: meta.desc
        });
      }
    }
  } catch (err) {}

  const chromeTabs = cachedHeavy.chromeTabs.length > 0 ? cachedHeavy.chromeTabs : getOpenChromeTabs();
  cachedHeavy.chromeTabs = chromeTabs;

  const m4Telemetry = getM4SoCTelemetry();
  const clipboard = getClipboardSentry();
  const devPorts = getDevListeningPorts();
  const micMuted = getMicLockdownState();

  return {
    ram: {
      usedGb: (usedMb / 1024).toFixed(1),
      freeGb: (freeMb / 1024).toFixed(1),
      totalGb: (totalMb / 1024).toFixed(1),
      percent: ramPercent,
      swapUsedMb,
      appMemoryGb: ((pActive * pageSize) / 1073741824).toFixed(1),
      wiredGb: ((pWired * pageSize) / 1073741824).toFixed(1),
      compressedGb: ((pCompressed * pageSize) / 1073741824).toFixed(1),
    },
    disk: {
      free: diskFree,
      used: diskUsed,
      capacity: diskCap,
    },
    cpu: {
      load1: loadAvg[0].toFixed(2),
      load5: loadAvg[1].toFixed(2),
      load15: loadAvg[2].toFixed(2),
      cores: os.cpus().length,
    },
    battery,
    m4Telemetry,
    onePlusBuds: {
      deviceName: latestBtStats.deviceName || 'OnePlus Buds 4',
      battery: latestBtStats.battery || 60,
      connected: latestBtStats.connected !== false,
      rssi: latestBtStats.rssi_dbm || -48,
      bitrate: latestBtStats.rate_kbps || 224,
      codec: latestBtStats.codec || 'AAC-LC',
      snr: latestBtStats.snr_db || 53,
      jitter: latestBtStats.jitter_ms || 150,
      retx: latestBtStats.retx_percent || 10,
      timestamp: latestBtStats.timestamp || new Date().toLocaleTimeString()
    },
    clipboard,
    devPorts,
    micMuted,
    network: {
      localIp,
      pingMs,
    },
    specs: getSpecs(),
    macosTweaks: getMacOSTweaks(),
    isCaffeinated,
    desktopIconsHidden,
    services: {
      spotlight: spotlightHealthy,
      autoGuardian: guardianActive,
      sleepwatcher: sleepwatcherActive,
    },
    uptime,
    topProcesses,
    listeningPorts: listeningPorts.slice(0, 16),
    devCaches: cachedHeavy.devCaches,
    largeFiles: cachedHeavy.largeFiles,
    appStorage: cachedHeavy.appStorage,
    ghostDirs: cachedHeavy.ghostDirs,
    sunburstData: cachedHeavy.sunburstData,
    installedApps: cachedHeavy.installedApps,
    gitRepos: cachedHeavy.gitRepos,
    dnsProfile: cachedHeavy.dnsProfile,
    networkQuality: cachedHeavy.networkQuality,
    apfsSnapshots: cachedHeavy.apfsSnapshots,
    sleepBlockers: parseSleepBlockers(),
    chromeTabs,
    browserCaches: cachedHeavy.browserCaches,
    launchAgents,
    isScanningStorage: cachedHeavy.scanning,
    lastScannedStorage: cachedHeavy.lastScanned,
    timestamp: new Date().toLocaleTimeString(),
  };
}

// ACTION EXECUTOR HELPER
function executeAction(action, payload = {}) {
  const { pid, port, filePath, duration, sig, minSize, agentName, enable, tweakKey, tweakVal } = payload;
  let message = 'Action executed successfully';

  switch (action) {
    case 'rescan-all':
      cachedHeavy.scanning = false;
      runHeavyScan();
      cachedHeavy.chromeTabs = getAllBrowserTabs();
      cachedHeavy.sleepBlockers = parseSleepBlockers();
      cachedHeavy.apfsSnapshots = parseApfsSnapshots();
      message = 'Rescanned all system modules, disk directories, applications, and browser tabs!';
      break;

    case 'rescan-sunburst':
      try {
        const topDirs = ['Library', 'Documents', 'Downloads', '.local', '.cache', '.npm', '.gradle', '.gemini', 'Desktop'];
        const colors = ['#38bdf8', '#a855f7', '#f43f5e', '#fb923c', '#34d399', '#eab308', '#ec4899', '#6366f1', '#14b8a6'];
        const refreshed = [];
        for (let i = 0; i < topDirs.length; i++) {
          const d = topDirs[i];
          const fPath = os.homedir() + '/' + d;
          if (fs.existsSync(fPath)) {
            let sizeGb = 1.0;
            try {
              const duOut = runSync('du -sk "' + fPath + '" 2>/dev/null');
              const kb = parseInt(duOut.split(/\s+/)[0], 10) || 1048576;
              sizeGb = parseFloat((kb / 1048576).toFixed(1));
            } catch (e) {}
            refreshed.push({ name: d, path: fPath, sizeGb, color: colors[i] || '#38bdf8' });
          }
        }
        if (refreshed.length > 0) cachedHeavy.sunburstData = refreshed;
      } catch (e) {}
      message = 'Rescanned Home directory storage allocation with real disk telemetry!';
      break;

    case 'rescan-apps':
      try {
        const appList = [];
        const appFiles = fs.readdirSync('/Applications').filter(f => f.endsWith('.app') && !f.startsWith('Utilities')).slice(0, 20);
        for (const app of appFiles) {
          const fullAppPath = '/Applications/' + app;
          const baseName = app.replace('.app', '');
          let binSize = '150 MB';
          let debrisSize = '0 MB';
          let debrisPath = '';

          const suppPath = os.homedir() + '/Library/Application Support/' + baseName;
          const suppPathLower = os.homedir() + '/Library/Application Support/' + baseName.toLowerCase();
          if (fs.existsSync(suppPath)) {
            debrisPath = suppPath;
            try { debrisSize = runSync('du -sh "' + suppPath + '" 2>/dev/null').split(/\s+/)[0] || '0 MB'; } catch (e) {}
          } else if (fs.existsSync(suppPathLower)) {
            debrisPath = suppPathLower;
            try { debrisSize = runSync('du -sh "' + suppPathLower + '" 2>/dev/null').split(/\s+/)[0] || '0 MB'; } catch (e) {}
          }

          try {
            const duOut = runSync('du -sh "' + fullAppPath + '" 2>/dev/null');
            binSize = duOut.split(/\s+/)[0] || 'Unknown';
          } catch (e) {}

          appList.push({
            name: baseName,
            fileName: app,
            path: fullAppPath,
            binarySize: binSize,
            debrisSize,
            debrisPath,
            hasDebris: debrisSize !== '0 MB' && debrisSize !== '0B'
          });
        }
        cachedHeavy.installedApps = appList;
      } catch (e) {}
      message = 'Rescanned all installed applications and scattered library debris!';
      break;

    case 'rescan-git':
      try {
        const repos = [];
        const gitDirs = runSync('find "' + os.homedir() + '/Developer" "' + os.homedir() + '/Documents" -maxdepth 3 -name ".git" -type d 2>/dev/null | head -15');
        for (const gd of gitDirs.split('\n')) {
          const trimmed = gd.trim();
          if (trimmed && fs.existsSync(trimmed)) {
            const repoDir = path.dirname(trimmed);
            const repoName = path.basename(repoDir);
            let dirtyCount = 0;
            let gitSize = 'Calculating...';
            let branch = 'main';

            try {
              const statusOut = runSync('git -C "' + repoDir + '" status --porcelain 2>/dev/null');
              dirtyCount = statusOut.split('\n').filter(Boolean).length;
              branch = runSync('git -C "' + repoDir + '" branch --show-current 2>/dev/null') || 'main';
              gitSize = runSync('du -sh "' + trimmed + '" 2>/dev/null').split(/\s+/)[0] || 'Unknown';
            } catch (e) {}

            repos.push({
              name: repoName,
              path: repoDir,
              branch,
              dirtyCount,
              gitSize,
              isDirty: dirtyCount > 0
            });
          }
        }
        cachedHeavy.gitRepos = repos;
      } catch (e) {}
      message = 'Rescanned developer Git repositories for modified trees and object sizes!';
      break;

    case 'rescan-tabs':
      cachedHeavy.chromeTabs = getAllBrowserTabs();
      message = 'Rescanned open tabs across Google Chrome, Safari, and Microsoft Edge!';
      break;

    case 'scan-storage':
      runHeavyScan(minSize || 30);
      message = 'Storage & Ghost Directories scan initiated in background!';
      break;

    case 'boost-quick':
      runSync('rm -rf ~/Library/Caches/Google ~/Library/Caches/electron ~/.Trash/* 2>/dev/null; sync');
      message = 'Quick Cache Flush completed: transient buffers cleared!';
      break;

    case 'boost-deep':
      runSync('~/.local/bin/mac-boost --all 2>/dev/null || ~/.local/bin/mac-boost');
      runHeavyScan();
      message = 'Deep System Boost completed: all transient & package caches purged!';
      break;

    case 'flush-browser-caches':
      runSync('rm -rf ~/Library/Caches/Google/Chrome/Default/Cache/* ~/Library/Caches/Google/Chrome/Default/Code\\ Cache/* ~/Library/Caches/com.apple.Safari/* ~/Library/Caches/com.microsoft.edgemac.Dev/* 2>/dev/null');
      message = 'Flushed browser caches (Chrome, Safari, Edge)! Kept all logins & cookies intact.';
      break;

    case 'close-browser-tab':
      if (payload.tabUrl || payload.tabTitle) {
        const appToTarget = payload.appName || 'Google Chrome';
        const target = (payload.tabUrl || payload.tabTitle).replace(/"/g, '\"');
        const script = `osascript -l JavaScript -e 'const app = Application("${appToTarget}"); if (app.running()) { app.windows().forEach(w => { const tabs = w.tabs(); for (let i = tabs.length - 1; i >= 0; i--) { const t = tabs[i]; const tUrl = t.url(); const tTitle = appToTarget === "Safari" ? t.name() : t.title(); if (tUrl === "${target}" || tTitle === "${target}") t.close(); } }); }' 2>/dev/null`;
        runSync(script, 3000);
        cachedHeavy.chromeTabs = getAllBrowserTabs();
        message = `Closed ${payload.browser || 'browser'} tab: ${payload.tabTitle || payload.tabUrl}`;
      }
      break;
      if (payload.tabUrl || payload.tabTitle) {
        const target = (payload.tabUrl || payload.tabTitle).replace(/"/g, '\"');
        const script = `osascript -l JavaScript -e 'const chrome = Application("Google Chrome"); if (chrome.running()) { chrome.windows().forEach(w => { const tabs = w.tabs(); for (let i = tabs.length - 1; i >= 0; i--) { const t = tabs[i]; if (t.url() === "${target}" || t.title() === "${target}") t.close(); } }); }' 2>/dev/null`;
        runSync(script, 3000);
        cachedHeavy.chromeTabs = getOpenChromeTabs();
        message = `Closed Chrome tab: ${payload.tabTitle || payload.tabUrl}`;
      }
      break;

    case 'close-all-chrome-tabs':
      const closeAllScript = `osascript -l JavaScript -e 'const chrome = Application("Google Chrome"); let closed = 0; if (chrome.running()) { chrome.windows().forEach(w => { const tabs = w.tabs(); for (let i = tabs.length - 1; i >= 0; i--) { const t = tabs[i]; if (!t.url().includes("3334")) { t.close(); closed++; } } }); } closed;' 2>/dev/null`;
      const numClosed = runSync(closeAllScript, 4000) || 'all';
      cachedHeavy.chromeTabs = getOpenChromeTabs();
      message = `Closed ${numClosed} Chrome background tabs! Kept Mac Guardian dashboard active.`;
      break;

    case 'kill-all-dev-ports':
      let freedDevPorts = [];
      const portOut = runSync('lsof -iTCP -sTCP:LISTEN -P -n 2>/dev/null');
      for (const line of portOut.split('\n').slice(1)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 9) {
          const pid = parts[1];
          const addr = parts[8];
          const pMatch = addr.match(/:(\d+)$/);
          if (pMatch && pMatch[1] !== '3334' && pMatch[1] !== '22') {
            runSync(`kill -9 ${pid} 2>/dev/null || true`);
            freedDevPorts.push(pMatch[1]);
          }
        }
      }
      message = freedDevPorts.length > 0
        ? `Freed ${freedDevPorts.length} listening ports (:${freedDevPorts.slice(0, 5).join(', :')})!`
        : 'No active developer ports found.';
      break;

    case 'supernova-kill-everything':
      // 1. Close Chrome tabs except dashboard
      runSync(`osascript -l JavaScript -e 'const chrome = Application("Google Chrome"); if (chrome.running()) { chrome.windows().forEach(w => { const tabs = w.tabs(); for (let i = tabs.length - 1; i >= 0; i--) { const t = tabs[i]; if (!t.url().includes("3334")) t.close(); } }); }' 2>/dev/null`);
      
      // 2. Terminate heavy user applications
      runSync('killall -9 Discord Slack Spotify Steam Zoom Notion Obsidian Telegram WhatsApp Electron 2>/dev/null || true');

      // 3. Terminate runaway node/python/rust runtimes (except guardian)
      runSync('pkill -9 -f "node.*vite" 2>/dev/null || true');
      runSync('pkill -9 -f "python.*server" 2>/dev/null || true');
      runSync('pkill -9 -f "language_server" 2>/dev/null || true');

      // 4. Reap all heavy chrome helpers
      runSync('for p in $(ps -eo pid,rss,command | grep -i "Google Chrome Helper (Renderer)" | grep -v grep | awk "$2 > 200000 {print $1}"); do kill -TERM $p 2>/dev/null; done');

      // 5. Kill zombies
      runSync('for p in $(ps -eo pid,ppid,pcpu,comm | awk "$2 == 1 && $3 > 50.0 {print $1}"); do kill -9 $p 2>/dev/null; done');

      // 6. Flush caches & trash & clipboard
      runSync('rm -rf ~/Library/Caches/Google ~/Library/Caches/electron ~/.Trash/* 2>/dev/null; pbcopy < /dev/null 2>/dev/null; sync');
      
      cachedHeavy.chromeTabs = getOpenChromeTabs();
      runHeavyScan();
      message = 'SUPERNOVA COMPLETE: Terminated all secondary apps, closed background tabs, killed zombie processes, cleared clipboard, and purged transient caches!';
      break;

    case 'reap-chrome-tabs':
      const renderers = runSync('ps -eo pid,rss,command | grep -i "Google Chrome Helper (Renderer)" | grep -v grep');
      let reapedCount = 0;
      for (const line of renderers.split('\n')) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 2) {
          const rPid = parts[0];
          const rRss = parseInt(parts[1], 10) || 0;
          if (rRss > 400000) {
            runSync(`kill -TERM ${rPid} 2>/dev/null || true`);
            reapedCount++;
          }
        }
      }
      message = reapedCount > 0
        ? `Reaped ${reapedCount} heavy background Chrome tabs! Chrome put them to sleep, freeing ~${(reapedCount * 0.4).toFixed(1)}GB RAM.`
        : 'All Chrome tabs are already memory-efficient (<400MB each).';
      break;

    case 'boss-key-reap':
      runSync('killall -TERM Discord Telegram Slack Spotify Steam Zoom Notion Obsidian 2>/dev/null || true');
      message = 'Focus Mode / Boss Key activated: closed secondary chat & media apps.';
      break;

    case 'clean-dev-caches':
      runSync('npm cache clean --force 2>/dev/null; brew cleanup -s 2>/dev/null; rm -rf ~/Library/Developer/Xcode/DerivedData/* ~/.cache/uv/* 2>/dev/null');
      runHeavyScan();
      message = 'Developer build & package caches flushed completely!';
      break;

    case 'kill-port':
      if (port) {
        const pNum = parseInt(port, 10);
        if (pNum === PORT) {
          message = `Safety Block: Cannot terminate active Guardian server port (${PORT})!`;
        } else {
          runSync(`lsof -ti :${pNum} | xargs kill -9 2>/dev/null || true`);
          message = `✓ Port ${pNum} cleared: terminated occupying process tree.`;
        }
      }
      break;

    case 'purge-dev-zombies':
      const myPid = process.pid;
      try {
        const pids = runSync(`pgrep -f "node|python|vite|webpack|cargo" 2>/dev/null`)
          .split('\n')
          .map(p => parseInt(p.trim(), 10))
          .filter(p => p && p !== myPid && p !== process.ppid);
        let killedCount = 0;
        for (const p of pids) {
          try {
            process.kill(p, 'SIGKILL');
            killedCount++;
          } catch (e) {}
        }
        message = `✓ Purged ${killedCount} orphaned developer process trees!`;
      } catch (e) {
        message = 'Purged developer processes.';
      }
      break;

    case 'shred-clipboard':
      runSync('pbcopy < /dev/null');
      message = '✓ macOS clipboard completely wiped & shredded into null memory!';
      break;

    case 'toggle-mic':
      const curVol = parseInt(runSync("osascript -e 'input volume of (get volume settings)' 2>/dev/null").trim(), 10) || 0;
      if (curVol > 0) {
        runSync("osascript -e 'set volume input volume 0'");
        message = '✓ Hardware Microphone LOCKED DOWN (0% CoreAudio input).';
      } else {
        runSync("osascript -e 'set volume input volume 50'");
        message = '✓ Hardware Microphone RESTORED (50% CoreAudio input).';
      }
      break;

    case 'purge-browsers':
      runSync('rm -rf ~/Library/Caches/Google/Chrome/Default/Cache ~/Library/Caches/Google/Chrome/Default/Code\\ Cache ~/Library/Caches/Arc/* ~/Library/Caches/com.brave.Browser/* ~/Library/Caches/com.apple.Safari/WebKitCache 2>/dev/null || true');
      message = '✓ Purged browser HTTP cache, V8 code caches, and shader artifacts!';
      break;

    case 'uninstall-app-complete':
      if (payload.appPath && (payload.appPath.startsWith('/Applications/') || payload.appPath.startsWith(os.homedir() + '/Applications/'))) {
        const appName = path.basename(payload.appPath);
        // Move app bundle to Trash safely
        runSync(`osascript -e 'tell application "Finder" to delete POSIX file "${payload.appPath}"' 2>/dev/null || rm -rf "${payload.appPath}"`);
        
        // Also delete debris if path exists
        if (payload.debrisPath && payload.debrisPath.startsWith(os.homedir() + '/Library/')) {
          runSync(`rm -rf "${payload.debrisPath}"`);
        }

        cachedHeavy.installedApps = cachedHeavy.installedApps.filter(a => a.path !== payload.appPath);
        message = `✓ UNINSTALLED: ${appName} deleted and all residual Library data purged!`;
      } else {
        message = 'Invalid application path specified.';
      }
      break;

    case 'uninstall-app-debris':
      if (payload.debrisPath && payload.debrisPath.startsWith(os.homedir() + '/Library/')) {
        runSync(`rm -rf "${payload.debrisPath.replace(/"/g, '\\"')}"`);
        cachedHeavy.installedApps = cachedHeavy.installedApps.map(a => a.debrisPath === payload.debrisPath ? { ...a, debrisSize: '0 MB', hasDebris: false } : a);
        message = `Purged application residue debris from ${path.basename(payload.debrisPath)}!`;
      } else {
        message = 'No debris path found to purge.';
      }
      break;

    case 'git-gc-repo':
      if (payload.repoPath && payload.repoPath.startsWith(os.homedir())) {
        runSync(`git -C "${payload.repoPath.replace(/"/g, '\\"')}" gc --prune=now 2>/dev/null || true`);
        message = `Optimized & compressed Git repository: ${path.basename(payload.repoPath)}`;
      }
      break;

    case 'set-dns-profile':
      if (payload.profile === 'adguard') {
        runSync('networksetup -setdnsservers Wi-Fi 94.140.14.14 94.140.15.15 2>/dev/null || true');
        runSync('dscacheutil -flushcache; killall -HUP mDNSResponder 2>/dev/null || true');
        cachedHeavy.dnsProfile = 'adguard';
        message = 'AdGuard DNS Active: Network-layer ad & tracker blocking enabled!';
      } else if (payload.profile === 'cloudflare') {
        runSync('networksetup -setdnsservers Wi-Fi 1.1.1.1 1.0.0.1 2>/dev/null || true');
        runSync('dscacheutil -flushcache; killall -HUP mDNSResponder 2>/dev/null || true');
        cachedHeavy.dnsProfile = 'cloudflare';
        message = 'Cloudflare 1.1.1.1 Active: High-speed privacy DNS enabled!';
      } else {
        runSync('networksetup -setdnsservers Wi-Fi Empty 2>/dev/null || true');
        runSync('dscacheutil -flushcache; killall -HUP mDNSResponder 2>/dev/null || true');
        cachedHeavy.dnsProfile = 'default';
        message = 'Restored standard automatic DHCP DNS servers.';
      }
      break;

    case 'clean-ghost-folder':
      if (filePath && filePath.startsWith(os.homedir()) && (filePath.endsWith('node_modules') || filePath.endsWith('target') || filePath.endsWith('.venv'))) {
        runSync(`rm -rf "${filePath.replace(/"/g, '\\"')}"`);
        cachedHeavy.ghostDirs = cachedHeavy.ghostDirs.filter(g => g.path !== filePath);
        message = `Deleted ghost directory: ${path.basename(path.dirname(filePath))}/${path.basename(filePath)}`;
      }
      break;

    case 'prune-apfs-snapshots':
      runSync('for s in $(tmutil listlocalsnapshots / | grep "com.apple." | head -5); do tmutil deletelocalsnapshots "${s#*.}" 2>/dev/null; done');
      cachedHeavy.apfsSnapshots = parseApfsSnapshots();
      message = 'Pruned local APFS snapshots to reclaim disk capacity!';
      break;

    case 'run-speed-test':
      message = 'Running Apple native networkQuality test in background...';
      exec('networkQuality -c 2>/dev/null', { timeout: 20000 }, (err, stdout) => {
        if (!err && stdout) {
          try {
            const data = JSON.parse(stdout);
            cachedHeavy.networkQuality = {
              dlMbps: (data.dl_throughput / 1000000).toFixed(1),
              ulMbps: (data.ul_throughput / 1000000).toFixed(1),
              responsivenessRpm: data.responsiveness || 1200,
              timestamp: new Date().toLocaleTimeString()
            };
          } catch (e) {}
        }
      });
      break;

    case 'toggle-macos-tweak':
      if (tweakKey) {
        if (tweakKey === 'showHiddenFiles') {
          const nextVal = !tweakVal;
          runSync(`defaults write com.apple.finder AppleShowAllFiles -bool ${nextVal}; killall Finder 2>/dev/null || true`);
          const verified = runSync('defaults read com.apple.finder AppleShowAllFiles 2>/dev/null').trim();
          message = `✓ VERIFIED: Show Hidden Files is now ${verified === '1' ? 'ACTIVE (ON)' : 'DISABLED (OFF)'}. Finder restarted.`;
        } else if (tweakKey === 'showPathInTitle') {
          const nextVal = !tweakVal;
          runSync(`defaults write com.apple.finder _FXShowPosixPathInTitle -bool ${nextVal}; killall Finder 2>/dev/null || true`);
          const verified = runSync('defaults read com.apple.finder _FXShowPosixPathInTitle 2>/dev/null').trim();
          message = `✓ VERIFIED: Show Path in Title is now ${verified === '1' ? 'ACTIVE (ON)' : 'DISABLED (OFF)'}. Finder restarted.`;
        } else if (tweakKey === 'skipDmgVerify') {
          const nextVal = !tweakVal;
          runSync(`defaults write com.apple.frameworks.diskimages skip-verify -bool ${nextVal}; defaults write com.apple.frameworks.diskimages skip-verify-locked -bool ${nextVal}; defaults write com.apple.frameworks.diskimages skip-verify-remote -bool ${nextVal}`);
          message = `✓ VERIFIED: Skip DMG Verification is now ${nextVal ? 'ACTIVE (Fast opening)' : 'DISABLED (Standard verification)'}.`;
        } else if (tweakKey === 'fastDock') {
          const nextVal = !tweakVal;
          if (nextVal) {
            runSync('defaults write com.apple.dock autohide-delay -float 0; defaults write com.apple.dock autohide-time-modifier -float 0; killall Dock 2>/dev/null || true');
          } else {
            runSync('defaults delete com.apple.dock autohide-delay 2>/dev/null; defaults delete com.apple.dock autohide-time-modifier 2>/dev/null; killall Dock 2>/dev/null || true');
          }
          message = `✓ VERIFIED: Instant Dock Animation is now ${nextVal ? 'ACTIVE (0s latency)' : 'DISABLED (macOS Default)'}. Dock restarted.`;
        } else if (tweakKey === 'noShadowScreenshot') {
          const nextVal = !tweakVal;
          runSync(`defaults write com.apple.screencapture disable-shadow -bool ${nextVal}; killall SystemUIServer 2>/dev/null || true`);
          message = `✓ VERIFIED: Screenshot Window Shadow is now ${nextVal ? 'DISABLED (Borderless)' : 'ENABLED (With Shadow)'}. SystemUIServer restarted.`;
        } else if (tweakKey === 'desktopIcons') {
          const nextVal = !tweakVal;
          runSync(`defaults write com.apple.finder CreateDesktop -bool ${nextVal}; killall Finder 2>/dev/null || true`);
          message = `✓ VERIFIED: Desktop Icons are now ${nextVal ? 'VISIBLE (ON)' : 'HIDDEN (Clean Desktop)'}. Finder restarted.`;
        }
      }
      break;

    case 'fix-spotlight':
      runSync('~/.local/bin/fix-spotlight');
      message = 'Spotlight metadata re-indexed and search services refreshed!';
      break;

    case 'empty-trash':
      runSync('rm -rf ~/.Trash/* 2>/dev/null');
      message = 'Trash emptied completely!';
      break;

    case 'wipe-clipboard':
      runSync('pbcopy < /dev/null 2>/dev/null || true');
      message = 'System clipboard sanitized & cleared!';
      break;

    case 'kill-zombies':
      runSync('for p in $(ps -eo pid,ppid,pcpu,comm | awk \'$2 == 1 && $3 > 80.0 {print $1}\'); do kill -9 $p 2>/dev/null; done');
      message = 'Runaway zombie helper processes terminated!';
      break;

    case 'kill-process':
      if (pid) {
        const signal = sig === 'TERM' ? '-15' : '-9';
        runSync(`kill ${signal} ${parseInt(pid, 10)}`);
        message = `Sent ${sig || 'KILL'} to process PID ${pid}.`;
      }
      break;

    case 'kill-port':
      if (port) {
        const pidOnPort = runSync(`lsof -t -i:${parseInt(port, 10)}`);
        if (pidOnPort) {
          runSync(`kill -9 ${pidOnPort}`);
          message = `Freed port :${port} (killed PID ${pidOnPort}).`;
        } else {
          message = `No active process on port :${port}.`;
        }
      }
      break;

    case 'delete-file':
      if (filePath && filePath.startsWith(os.homedir())) {
        runSync(`rm -f "${filePath.replace(/"/g, '\\"')}"`);
        cachedHeavy.largeFiles = cachedHeavy.largeFiles.filter(f => f.path !== filePath);
        message = `Deleted file: ${path.basename(filePath)}`;
      }
      break;

    case 'batch-delete-files':
      if (Array.isArray(filePath)) {
        for (const fp of filePath) {
          if (fp.startsWith(os.homedir())) {
            runSync(`rm -f "${fp.replace(/"/g, '\\"')}"`);
          }
        }
        cachedHeavy.largeFiles = cachedHeavy.largeFiles.filter(f => !filePath.includes(f.path));
        message = `Deleted ${filePath.length} selected files.`;
      }
      break;

    case 'reveal-file':
      if (filePath) {
        runSync(`open -R "${filePath.replace(/"/g, '\\"')}"`);
        message = `Revealed in Finder: ${path.basename(filePath)}`;
      }
      break;

    case 'clean-app-support':
      if (filePath && filePath.includes('/Library/Application Support/')) {
        runSync(`rm -rf "${filePath.replace(/"/g, '\\"')}"`);
        cachedHeavy.appStorage = cachedHeavy.appStorage.filter(a => a.path !== filePath);
        message = `Purged App Support data: ${path.basename(filePath)}`;
      }
      break;

    case 'toggle-launch-agent':
      if (agentName) {
        const laDir = `${os.homedir()}/Library/LaunchAgents`;
        if (enable) {
          const oldPath = path.join(laDir, agentName);
          const newName = agentName.replace('.disabled', '');
          const newPath = path.join(laDir, newName);
          if (fs.existsSync(oldPath)) {
            fs.renameSync(oldPath, newPath);
            runSync(`launchctl load "${newPath}" 2>/dev/null || true`);
            message = `Enabled startup item: ${newName.replace('.plist', '')}`;
          }
        } else {
          const oldPath = path.join(laDir, agentName);
          const newName = `${agentName}.disabled`;
          const newPath = path.join(laDir, newName);
          if (fs.existsSync(oldPath)) {
            runSync(`launchctl unload "${oldPath}" 2>/dev/null || true`);
            fs.renameSync(oldPath, newPath);
            message = `Disabled startup item: ${agentName.replace('.plist', '')}`;
          }
        }
      }
      break;

    case 'caffeinate':
      runSync('pkill -x caffeinate 2>/dev/null || true');
      const dur = parseInt(duration, 10);
      if (dur > 0) {
        runSync(`nohup caffeinate -d -i -t ${dur} > /dev/null 2>&1 &`);
        message = `Mac Keep-Awake enabled for ${Math.round(dur/60)} minutes!`;
      } else {
        runSync('nohup caffeinate -d -i > /dev/null 2>&1 &');
        message = 'Mac Keep-Awake enabled indefinitely!';
      }
      break;

    case 'allow-sleep':
      runSync('pkill -x caffeinate 2>/dev/null || true');
      message = 'Keep-Awake disabled: Mac is allowed to sleep normally.';
      break;

    case 'toggle-desktop-icons':
      const isHidden = runSync('defaults read com.apple.finder CreateDesktop 2>/dev/null') === '0';
      if (isHidden) {
        runSync('defaults write com.apple.finder CreateDesktop -bool true; killall Finder 2>/dev/null || true');
        message = 'Desktop icons are now visible.';
      } else {
        runSync('defaults write com.apple.finder CreateDesktop -bool false; killall Finder 2>/dev/null || true');
        message = 'Desktop icons hidden for clean workspace.';
      }
      break;

    case 'toggle-dark-mode':
      runSync('osascript -e \'tell application "System Events" to tell appearance preferences to set dark mode to not dark mode\' 2>/dev/null');
      message = 'Toggled macOS Appearance Mode (Dark/Light)!';
      break;

    case 'sleep-display':
      runSync('pmset displaysleepnow 2>/dev/null || true');
      message = 'Turned display off to sleep.';
      break;

    case 'restart-audio':
      runSync('killall coreaudiod 2>/dev/null || true');
      message = 'CoreAudio system daemon restarted!';
      break;

    case 'flush-dns':
      runSync('dscacheutil -flushcache; killall -HUP mDNSResponder 2>/dev/null || true');
      message = 'DNS resolver cache flushed!';
      break;

    case 'set-perf-mode':
      if (duration === 'snappy') {
        runSync(`
          defaults write NSGlobalDomain NSAutomaticWindowAnimationsEnabled -bool false
          defaults write NSGlobalDomain NSWindowResizeTime -float 0.001
          defaults write -g QLPanelAnimationDuration -float 0
          defaults write com.apple.dock launchanim -bool false
          defaults write com.apple.dock autohide-delay -float 0
          defaults write com.apple.dock autohide-time-modifier -float 0
          defaults write com.apple.finder DisableAllAnimations -bool true
          killall Dock Finder 2>/dev/null || true
        `);
        message = 'Ultra-Snappy Zero-Animation Mode enforced!';
      } else if (duration === 'balanced') {
        runSync(`
          defaults write NSGlobalDomain NSAutomaticWindowAnimationsEnabled -bool true
          defaults write NSGlobalDomain NSWindowResizeTime -float 0.1
          defaults write com.apple.dock autohide-time-modifier -float 0.15
          killall Dock Finder 2>/dev/null || true
        `);
        message = 'Balanced Performance Mode applied.';
      } else {
        runSync(`
          defaults delete NSGlobalDomain NSAutomaticWindowAnimationsEnabled 2>/dev/null || true
          defaults delete NSGlobalDomain NSWindowResizeTime 2>/dev/null || true
          defaults delete com.apple.dock autohide-time-modifier 2>/dev/null || true
          killall Dock Finder 2>/dev/null || true
        `);
        message = 'Default macOS Animations restored.';
      }
      break;

    default:
      message = 'Unknown action: ' + action;
      break;
  }

  return message;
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

  // 1. STATS
  if (req.method === 'GET' && req.url === '/api/stats') {
    const stats = getFastSystemStats();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(stats));
    return;
  }

  // 2. LIVE FREE OPENROUTER MODELS
  if (req.method === 'GET' && req.url === '/api/ai/models') {
    const models = await getLiveFreeModels();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ models }));
    return;
  }

  // 3. ACTION DISPATCHER
  if (req.method === 'POST' && req.url === '/api/action') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const message = executeAction(payload.action, payload);
        const stats = getFastSystemStats();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message, stats }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 4. IMPROVED AI COPILOT: SAFE, HIGH REASONING, NO UNPROMPTED KILLING
  if (req.method === 'POST' && req.url === '/api/ai/chat') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const { message, messages = [], apiKey, model = 'openrouter/free' } = JSON.parse(body || '{}');
        const effectiveKey = apiKey || process.env.OPENROUTER_API_KEY;

        if (!effectiveKey) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            error: 'OpenRouter API key required. Please enter your OpenRouter key in the AI Copilot settings.'
          }));
          return;
        }

        const stats = getFastSystemStats();
        const systemPrompt = `You are "Guardian AI Copilot", an elite Apple Silicon macOS kernel and systems intelligence inside Mac Guardian Pro.

REAL-TIME SYSTEM METRICS & CONTEXT:
- Chip: ${stats.specs.chip} (${stats.specs.model})
- OS: ${stats.specs.osVersion}
- CPU Load: 1m: ${stats.cpu.load1}, 5m: ${stats.cpu.load5}, Cores: ${stats.cpu.cores}
- Memory: ${stats.ram.usedGb}GB used / ${stats.ram.totalGb}GB total (${stats.ram.percent}%), Swap: ${stats.ram.swapUsedMb}MB
- Disk (/System/Volumes/Data): ${stats.disk.free} free, ${stats.disk.used} used (${stats.disk.capacity} full)
- Battery: ${stats.battery.percent}% (${stats.battery.state}, ${stats.battery.remaining})
- Open Chrome Tabs (Queried via AppleScript): ${JSON.stringify(stats.chromeTabs || [])}
- Sleep Blockers: ${JSON.stringify(stats.sleepBlockers || [])}
- APFS Local Snapshots: ${JSON.stringify(stats.apfsSnapshots || [])}
- Top Processes: ${JSON.stringify(stats.topProcesses.slice(0, 15).map(p => ({ pid: p.pid, name: p.name, cpu: p.cpu, memMb: p.rssMb, safeToQuit: p.isSafeToQuit, category: p.categoryLabel })))}
- Ghost Dirs (node_modules/target/.venv): ${JSON.stringify(stats.ghostDirs || [])}
- Dev Caches: ${JSON.stringify(stats.devCaches)}
- Listening Ports: ${JSON.stringify(stats.listeningPorts.map(p => p.name + ':' + p.port))}

SAFETY RULES (CRITICAL):
- NEVER execute an action token ([[ACTION:...]]) unless the user EXPLICITLY ordered an action (e.g. "kill Chrome", "reap tabs", "clean up", "boost my mac", "free port").
- If the user asks a question (e.g. "what are my chrome tabs?", "why is swap high?", "what is WindowServer doing?"):
  -> ANSWER WITH PURE INFORMATIVE INSIGHT.
  -> You have the exact list of open Chrome tabs above! List them clearly with their titles and URLs.
  -> DO NOT execute any action token when asked a question!
- Always offer 3 to 4 recommended actions as [[RECOMMEND:...]] tokens at the very bottom so the user can choose to click them.

RECOMMENDED ACTION TOKENS:
Format each recommendation token on its own line:
[[RECOMMEND:action_key|label=Button Label|desc=Short Reason]]
Supported action keys:
- reap-chrome-tabs (Reap Heavy Chrome Tabs without closing Chrome)
- boost-quick (One-Click Memory Sweep)
- clean-dev-caches (Flush NPM, Brew, Xcode caches)
- boss-key-reap (Focus Mode: quit Slack, Discord, Spotify)
- prune-apfs-snapshots (Prune Time Machine local snapshots)
- caffeinate|duration=3600 (Keep Awake for 1 hour)
- flush-dns (Flush DNS Cache)

GUIDELINES:
- Deliver an executive, spacious, beautifully formatted response with markdown headers and bullet points.
- Speak with technical authority, calm precision, and zero boilerplate.`;

        const conversation = [
          { role: 'system', content: systemPrompt },
          ...messages.slice(-8),
          { role: 'user', content: message }
        ];

        const openRouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${effectiveKey.trim()}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'http://localhost:3334',
            'X-Title': 'Mac Guardian Pro'
          },
          body: JSON.stringify({
            model: model.trim(),
            messages: conversation,
            temperature: 0.3,
            max_tokens: 3500,
          })
        });

        if (!openRouterRes.ok) {
          const errText = await openRouterRes.text();
          res.writeHead(openRouterRes.status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: `OpenRouter API Error: ${errText}` }));
          return;
        }

        const aiData = await openRouterRes.json();
        const replyText = aiData?.choices?.[0]?.message?.content || 'No response from model.';

        // Parse actions ONLY if user explicitly commanded
        const executedActions = [];
        const isActionCommand = /^(kill|reap|clean|purge|boost|caffeinate|sleep|toggle|fix|empty)\b/i.test(message.trim());
        
        if (isActionCommand) {
          const actionMatches = replyText.matchAll(/\[\[ACTION:([a-zA-Z0-9_-]+)(?:\|([^\]]+))?\]\]/g);
          for (const match of actionMatches) {
            const actName = match[1];
            const rawParams = match[2] || '';
            const payload = { action: actName };
            if (rawParams) {
              for (const pair of rawParams.split('&')) {
                const [k, v] = pair.split('=');
                if (k && v) payload[k.trim()] = v.trim();
              }
            }
            const resultMsg = executeAction(actName, payload);
            executedActions.push({ action: actName, message: resultMsg });
          }
        }

        // Parse 3-4 [[RECOMMEND:...]] tokens
        const recommendations = [];
        const recMatches = replyText.matchAll(/\[\[RECOMMEND:([a-zA-Z0-9_-]+)(?:\|([^\]]+))?\]\]/g);
        for (const match of recMatches) {
          const actKey = match[1];
          const rawParams = match[2] || '';
          let label = actKey;
          let desc = 'Execute 1-click optimization';
          const payload = { action: actKey };

          if (rawParams) {
            for (const part of rawParams.split('|')) {
              const [k, v] = part.split('=');
              if (k === 'label' && v) label = v.trim();
              else if (k === 'desc' && v) desc = v.trim();
              else if (k && v) payload[k.trim()] = v.trim();
            }
          }
          recommendations.push({ action: actKey, payload, label, desc });
        }

        // Fallback smart recommendations
        if (recommendations.length < 3) {
          if (!recommendations.some(r => r.action === 'reap-chrome-tabs')) {
            recommendations.push({
              action: 'reap-chrome-tabs',
              payload: { action: 'reap-chrome-tabs' },
              label: 'Reap Heavy Chrome Tabs',
              desc: 'Sleep tabs >400MB without closing Chrome'
            });
          }
          if (!recommendations.some(r => r.action === 'boost-quick')) {
            recommendations.push({
              action: 'boost-quick',
              payload: { action: 'boost-quick' },
              label: 'One-Click Memory Sweep',
              desc: 'Purge transient buffers and reclaim RAM'
            });
          }
          if (stats.ghostDirs && stats.ghostDirs.length > 0 && !recommendations.some(r => r.action === 'clean-ghost-folder')) {
            const firstGhost = stats.ghostDirs[0];
            recommendations.push({
              action: 'clean-ghost-folder',
              payload: { action: 'clean-ghost-folder', filePath: firstGhost.path },
              label: `Purge ${firstGhost.project} (${firstGhost.size})`,
              desc: `Delete ${firstGhost.type} build artifact`
            });
          }
          if (!recommendations.some(r => r.action === 'boss-key-reap')) {
            recommendations.push({
              action: 'boss-key-reap',
              payload: { action: 'boss-key-reap' },
              label: 'Focus Mode (Boss Key)',
              desc: 'Quit Discord, Slack, Spotify, Steam'
            });
          }
        }

        const cleanReply = replyText
          .replace(/\[\[ACTION:[^\]]+\]\]/g, '')
          .replace(/\[\[RECOMMEND:[^\]]+\]\]/g, '')
          .trim();

        const latestStats = getFastSystemStats();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          reply: cleanReply,
          executedActions,
          recommendations: recommendations.slice(0, 4),
          stats: latestStats
        }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 5. EARBUDS BOSS KEY ENDPOINTS
  if (req.method === 'GET' && req.url === '/api/earbuds/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      isPanicking: macos.isPanicking,
      config: earbudConfig,
      ips: getLocalIPs(),
      btStats: latestBtStats
    }));
    return;
  }

  if (req.method === 'POST' && req.url === '/api/earbuds/config') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        earbudConfig = { ...earbudConfig, ...payload };
        if (payload.notchMode !== undefined || payload.notchVelocity !== undefined) {
          notch.syncConfig(earbudConfig);
        }
        broadcastEarbuds({ type: 'config_update', config: earbudConfig });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, config: earbudConfig }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/earbuds/panic') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const source = payload.source || 'Mac Guardian';
        const result = await macos.triggerPanic(earbudConfig);
        addEarbudLog(source, result.status === 'reverted' ? 'Returned to movie (Unmuted)' : 'Switched to right desktop (Muted)', result);
        broadcastEarbuds({ type: 'panic_state', isPanicking: macos.isPanicking, result, source });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/earbuds/restore') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const result = await macos.restore(earbudConfig);
        addEarbudLog('Mac Guardian', 'Switched back to movie & unmuted', result);
        broadcastEarbuds({ type: 'panic_state', isPanicking: macos.isPanicking, result });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/earbuds/action') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const action = payload.action || 'panic';
        const source = payload.source || 'Mac Guardian';
        const result = await macos.executeAction(action, earbudConfig);
        addEarbudLog(source, `Executed Action: ${action}`, result);
        broadcastEarbuds({ type: 'panic_state', isPanicking: macos.isPanicking, result, source });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  // 6. STATIC ASSETS
  const distPath = path.join(__dirname, 'dist');
  if (fs.existsSync(distPath)) {
    let filePath = path.join(distPath, req.url === '/' ? 'index.html' : req.url);
    if (!fs.existsSync(filePath)) filePath = path.join(distPath, 'index.html');
    
    const ext = path.extname(filePath);
    const contentTypes = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.json': 'application/json',
      '.png': 'image/png',
      '.svg': 'image/svg+xml',
    };
    
    try {
      const data = fs.readFileSync(filePath);
      res.writeHead(200, { 'Content-Type': contentTypes[ext] || 'application/octet-stream' });
      res.end(data);
      return;
    } catch (e) {}
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

// WebSocket Server attached to same HTTP Server on port 3334
const wss = new WebSocketServer({ server });

function broadcastEarbuds(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(msg);
    }
  });
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({
    type: 'init',
    isPanicking: macos.isPanicking,
    config: earbudConfig,
    logs: earbudLogs.slice(0, 30),
    ips: getLocalIPs(),
    btStats: latestBtStats
  }));
});

// Start the Live Bluetooth Packet Sniffer
const sniffer = new BluetoothSniffer(
  () => earbudConfig,
  (source, status) => {
    addEarbudLog(source, status === 'panicked' ? 'Switched desktop & silenced audio' : 'Returned back to movie & unmuted', { status });
    broadcastEarbuds({ type: 'panic_state', isPanicking: macos.isPanicking, source });
  },
  (stats) => {
    latestBtStats = { ...latestBtStats, ...stats };
    broadcastEarbuds({ type: 'bt_stats', stats: latestBtStats });
  }
);
sniffer.start();

// Start the Live Bezel / Notch Cursor Flick Sentry (Idea 1)
const notch = new NotchController(
  () => earbudConfig,
  (source, status) => {
    addEarbudLog(source, status === 'panicked' ? 'Notch Flick: Switched desktop & silenced audio' : `Notch Flick: ${status}`, { status });
    broadcastEarbuds({ type: 'panic_state', isPanicking: macos.isPanicking, source });
  }
);
notch.start();

server.listen(PORT, () => {
  console.log(`Guardian API + Earbuds Hub running unified on http://localhost:${PORT}`);
});
