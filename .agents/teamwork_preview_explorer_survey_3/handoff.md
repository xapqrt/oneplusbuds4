# Telemetry, Micro-Interactions, Audio & Infrastructure Audit
**Survey Explorer 3 Handoff Report**

---

## 1. Observation

### 1.1 Architecture & Runtime Environment
- **Project Location**: `/Users/xapqrt/Documents/antigravity/epic-pasteur`
- **Node & Package Management**:
  - `package.json` (`lines 6-11`):
    ```json
    "scripts": {
      "dev": "vite",
      "build": "vite build",
      "server": "node server.js",
      "start": "node server.js"
    }
    ```
  - Production Dependencies: `@types/three` (`^0.185.4`), `canvas-confetti` (`^1.9.4`), `clsx` (`^2.1.1`), `lucide-react` (`^0.475.0`), `react` (`^18.3.1`), `react-dom` (`^18.3.1`), `react-markdown` (`^10.1.0`), `remark-gfm` (`^4.0.1`), `tailwind-merge` (`^2.6.0`), `three` (`^0.185.1`), `ws` (`^8.21.3`).
  - Dev Dependencies: `@types/canvas-confetti` (`^1.9.0`), `@types/react` (`^18.3.18`), `@types/react-dom` (`^18.3.5`), `@vitejs/plugin-react` (`^4.3.4`), `autoprefixer` (`^10.4.20`), `postcss` (`^8.5.2`), `tailwindcss` (`^3.4.17`), `typescript` (`^5.7.3`), `vite` (`^6.1.0`).
- **Server Execution (`server.js`)**:
  - Listening port: `const PORT = 3334;` (`server.js:13`).
  - Active server process verified running on macOS:
    ```
    COMMAND   PID   USER   FD   TYPE DEVICE SIZE/OFF NODE NAME
    node    38900 xapqrt  27u   IPv6 0xdbe6ace1f069c39b 0t0 TCP *:directv-web (LISTEN)
    ```
    (`/opt/homebrew/bin/node /Users/xapqrt/Documents/antigravity/epic-pasteur/server.js`, PID `38900`).
  - Static Asset Serving (`server.js:1834-1856`): Directly serves the built `dist/` bundle on `http://localhost:3334/` (fallback to `dist/index.html` for SPA navigation).
  - WebSocket Server (`server.js:1862-1883`): `wss = new WebSocketServer({ server })` attaches directly to the HTTP server on port 3334.
- **Vite Configuration (`vite.config.ts:4-12`)**:
  - Vite dev server runs on port 3333 and proxies `/api` to `http://localhost:3334`:
    ```ts
    export default defineConfig({
      plugins: [react()],
      server: {
        port: 3333,
        proxy: {
          '/api': 'http://localhost:3334',
        },
      },
    });
    ```
- **Build Output**:
  - Executing `npm run build` ran `vite build` and succeeded in `1.41s`:
    ```
    dist/index.html                 0.81 kB │ gzip:   0.50 kB
    dist/assets/index-Du9WsCEq.css 74.85 kB │ gzip:  11.39 kB
    dist/assets/index-DsfSZGuq.js 1,135.01 kB │ gzip: 294.85 kB
    ```
- **TypeScript Diagnostic (`npx tsc --noEmit`)**:
  - Command exited with code `2`:
    ```
    src/components/ProcessesTab.tsx(77,35): error TS2322: Type '{ stats: any; }' is not assignable to type 'IntrinsicAttributes & MemoryCompressorProps'.
      Property 'stats' does not exist on type 'IntrinsicAttributes & MemoryCompressorProps'.
    src/components/ProcessesTab.tsx(83,39): error TS2554: Expected 3 arguments, but got 2.
    ```

---

### 1.2 Live macOS Telemetry Pipeline Audit

#### Pipeline A: Apple Silicon M4 SoC Telemetry & Battery Longevity
- **Source Code Locations**:
  - `server.js:534-573` (`getM4SoCTelemetry()`)
  - `server.js:699-715` (Battery telemetry extraction in `getFastSystemStats()`)
  - `src/components/M4DieArchitectVisualizer.tsx` (`lines 6-47`)
  - `src/components/M4TelemetryCard.tsx` (`lines 5-45`)
  - `src/components/BatteryDegradationStudio.tsx` (`lines 6-40`)
  - `src/components/DynamicIslandCockpit.tsx` (`lines 23, 58-60`)
- **System Command Extraction**:
  1. `ioreg -r -c AppleSmartBattery 2>/dev/null`:
     - `"Temperature"` -> divided by `100` (`tempC`, e.g. `30.6°C`)
     - `"Voltage"` -> divided by `1000` (`voltV`, e.g. `12.52V`)
     - `"InstantAmperage"` -> 64-bit unsigned conversion: `if (amp > 2147483647) amp -= 18446744073709551616`. Current $A = |\text{amp}| / 1000$.
     - Dynamic Wattage calculation: `watts = (parseFloat(telemetry.voltV) * currentA).toFixed(1)` (fallback to `3.8` if $\le 0.1$). Live verified reading: `25.6W`.
     - `"CycleCount"` -> `cycles` (e.g. `122`)
     - `"DesignCapacity"` -> `designCapacity` (e.g. `4629 mAh`)
     - `"AppleRawMaxCapacity"` -> `rawMaxCapacity` (e.g. `4659 mAh`)
  2. `pmset -g batt`:
     - Parsed via regex `/(\d+)%;\s*([^;]+);?\s*(.*)/` -> `battery.percent` (`83%`), `battery.state` (`discharging`), `battery.remaining` (`8:46 remaining`).
  3. `system_profiler SPPowerDataType 2>/dev/null`:
     - Extracts `Cycle Count`, `Condition` (`Normal`), `Maximum Capacity` (`100%`).
  4. `sysctl -n machdep.cpu.brand_string` & `sysctl -n hw.model`:
     - Extracts `Apple M4` and `Mac16,12`.
- **Live Response Inspection (`GET /api/stats`)**:
  ```json
  "m4Telemetry": {
    "chipBrand": "Apple M4",
    "totalCores": 10,
    "pCores": 4,
    "eCores": 6,
    "tempC": "30.6",
    "voltV": "12.52",
    "watts": "25.6",
    "thermalState": "Nominal",
    "cycles": 122,
    "health": "100%",
    "designCapacity": 4629,
    "rawMaxCapacity": 4659
  },
  "battery": {
    "percent": 83,
    "state": "discharging",
    "remaining": "8:46 remaining",
    "cycles": 122,
    "health": "100%",
    "condition": "Normal"
  }
  ```

---

#### Pipeline B: OnePlus Buds Nord 4 Bluetooth Daemon Live Telemetry
- **Source Code Locations**:
  - `server.js:15-19, 56-62, 850-861, 1743-1832, 1885-1907`
  - `earbuds/bluetooth_sniffer.cjs:1-324`
  - `earbuds/macos.cjs:1-375`
  - `earbuds/notch_controller.cjs:1-96`
  - `earbuds/daemon_switch.swift:1-90` (compiled arm64 binary: `earbuds/daemon_switch`)
  - `earbuds/notch_sentry.swift:1-135` (compiled arm64 binary: `earbuds/notch_sentry`)
  - `src/components/EarbudsTab.tsx:1-1202`
  - `src/components/OnePlusAudiophileStudio.tsx:1-317`
- **System Sniffer Mechanism (`earbuds/bluetooth_sniffer.cjs`)**:
  - Spawns `/usr/bin/log` with stream predicate:
    ```bash
    /usr/bin/log stream --predicate 'process == "bluetoothd" && (composedMessage contains "AVRCP" || composedMessage contains "A2DP" || composedMessage contains "playback state" || composedMessage contains "nowPlayingApplicationPlaybackStateDidChange" || composedMessage contains "CBPowerSource" || composedMessage contains "AuLQ" || composedMessage contains "Device Disconnected")'
    ```
  - Real-time battery & device extraction from `CBPowerSource`: matches `Battery -?(\d+)%` and `Nm '([^']+)'`.
  - RF & Link metrics from `AuLQ`: matches `RSSI -?(\d+)`, `BtRt (\d+) Kbps`, `Codc ([^,]+)`, `RtmR ([\d\.]+)%`, `JtBf (\d+) ms`, `SNR (\d+)`.
  - A2DP LinkQualityReport: matches `rate = (\d+) kbps`, `RSSI = (-?\d+)`, `ReTx = ([\d\.]+)%`, `2EDR pkts = (\d+)`.
  - Hardware Stem Touch Taps: matches `Received AVRCP`, applies configurable debounce/windowing (`tapWindowMs: 500ms`, `doubleTapWindowMs: 700ms`), dispatches actions (`singleTapAction`, `doubleTapAction`, `tripleTapAction`).
- **Live Telemetry Output (`GET /api/earbuds/status`)**:
  ```json
  "btStats": {
    "timestamp": "11:02:25 PM",
    "rate_kbps": 224,
    "rssi_dbm": -48,
    "retx_percent": 0,
    "packets": 43,
    "status": "STREAMING_ACTIVE",
    "connected": true,
    "deviceName": "OnePlus Buds 4",
    "codec": "AAC-LC",
    "jitter_ms": 150,
    "snr_db": 53,
    "battery": 50
  }
  ```
- **WebSocket Protocol (`ws://localhost:3334`)**:
  - Client connects via `new WebSocket('${protocol}//${host}')` (`EarbudsTab.tsx:164`).
  - Messages sent by server:
    1. `{ type: 'init', isPanicking, config, logs, ips, btStats }` on connect (`server.js:1875-1882`).
    2. `{ type: 'panic_state', isPanicking, source, result }` on trigger (`server.js:1890`).
    3. `{ type: 'bt_stats', stats: latestBtStats }` on RF/packet update (`server.js:1894`).

---

#### Pipeline C: Active TCP Listening Sockets Radar
- **Source Code Locations**:
  - `server.js:616-644` (`getDevListeningPorts()`)
  - `server.js:774-795` (`listeningPorts` in `getFastSystemStats()`)
  - `server.js:1143-1153` (`case 'kill-port'`)
  - `server.js:1067-1085` (`case 'kill-all-dev-ports'`)
  - `server.js:1155-1173` (`case 'purge-dev-zombies'`)
  - `src/components/DevMatrixInspector.tsx:21-120` (Radar canvas visualizer)
  - `src/components/DevGhostHunter.tsx:22-100` (Dev port sentry & filter)
- **Extraction Command**:
  - `lsof -iTCP -sTCP:LISTEN -P -n 2>/dev/null | head -50`
  - Parses `command`, `pid`, `user`, and extracts port from address `:(\d+)$`.
  - Flags `isCurrentServer: p === PORT || parseInt(pid, 10) === process.pid`.
- **Live Socket Data (`GET /api/stats`)**:
  - Live socket count: 13 active listening sockets.
  - Sockets include `rapportd` (`port: 62176`), `node` (`port: 3334`, `isCurrentServer: true`).
- **Canvas Radar Visualizer (`DevMatrixInspector.tsx:30-100`)**:
  - Concentric orbit geometry:
    - Inner ring ($0.35 r_{\max}$): localhost/loopback sockets (`127.0.0.1`).
    - Mid & Outer rings ($0.65 r_{\max}$ & $0.95 r_{\max}$): wildcard/external listening sockets (`*`).
  - Radar sweep line rotating with $\Delta\theta$, glowing core representing Apple Silicon M4.
  - Node color logic: current server `port === 3334` highlighted in `#10b981` (emerald), selected socket in `#38bdf8`, background sockets in `#818cf8`.

---

#### Pipeline D: Privacy Clipboard Shredder & Hardware Mic Lockdown
- **Source Code Locations**:
  - `server.js:576-613` (`getClipboardSentry()`)
  - `server.js:647-654` (`getMicLockdownState()`)
  - `server.js:1175-1178` (`case 'shred-clipboard'`)
  - `server.js:1180-1190` (`case 'toggle-mic'`)
  - `src/components/PrivacyVaultTab.tsx:13-176`
- **System Extraction & Execution**:
  - Reads clipboard: `pbpaste 2>/dev/null`.
  - Leak Pattern Matching:
    - OpenAI Secret: `/sk-[a-zA-Z0-9_\-]{20,}/` -> masks to `sk-••••••••`
    - AWS Access Key: `/AKIA[0-9A-Z]{16}/` -> masks to `AKIA••••••••`
    - GitHub Token: `/gh[pousr]_[a-zA-Z0-9]{36,}/` -> masks to `ghp_••••••••`
    - JWT: `/eyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/`
    - Private Key: `/-----BEGIN.*PRIVATE KEY-----/`
  - Shredding Execution:
    - `runSync('pbcopy < /dev/null')` flushes pasteboard to zero bytes.
  - Hardware Mic Lockdown:
    - Reads volume: `osascript -e 'input volume of (get volume settings)'`. Returns `true` if `input volume == 0`.
    - Toggles mute: `osascript -e 'set volume input volume 0'` (mute) or `set volume input volume 50` (unmute).
- **Live Output (`GET /api/stats`)**:
  ```json
  "clipboard": {
    "isSensitive": false,
    "type": "Clean / Plaintext",
    "length": 0,
    "preview": "",
    "clean": true
  },
  "micMuted": false
  ```

---

### 1.3 Web Audio Soundboard Feedback Engine Audit

- **Core Audio Module**: `src/utils/audio.ts` (`SoundManager` singleton exported as `sound`).
- **Engine Characteristics**:
  - 100% procedural Web Audio synthesis via `AudioContext`.
  - Zero external `.mp3`, `.wav`, or audio asset file dependencies (0 HTTP requests, sub-1ms activation).
  - Auto-unlocking context resumption (`this.ctx.state === 'suspended'` -> `this.ctx.resume()`).
  - Master mute guard: `public enabled: boolean = true`.

#### Synthesizer Parameter & Waveform Specification Matrix

| Method | Waveform Type | Frequency Trajectory | Gain Envelope | Total Duration | Acoustic Purpose |
|---|---|---|---|---|---|
| `playClick()` | Sine (`'sine'`) | $900\text{ Hz} \xrightarrow{\text{exp}} 320\text{ Hz}$ | $0.08 \xrightarrow{\text{exp}} 0.001$ | $35\text{ ms}$ | Tactile micro-switch click for buttons/toggles |
| `playSuccess()` | 3x Sine Chords | $C_5 (523.25\text{ Hz}) \xrightarrow{\text{exp}} 0.001$<br>$E_5 (659.25\text{ Hz}) \xrightarrow{\text{exp}} 0.001$<br>$G_5 (783.99\text{ Hz}) \xrightarrow{\text{exp}} 0.001$ | $0.06 \xrightarrow{\text{exp}} 0.001$ (at $t=0\text{ms}$)<br>$0.06 \xrightarrow{\text{exp}} 0.001$ (at $t=50\text{ms}$)<br>$0.07 \xrightarrow{\text{exp}} 0.001$ (at $t=100\text{ms}$) | $450\text{ ms}$ | Positive triad validation on clean/boost actions |
| `playPurge()` | Triangle (`'triangle'`) | $220\text{ Hz} \xrightarrow{\text{exp}} 55\text{ Hz}$ | $0.12 \xrightarrow{\text{exp}} 0.001$ | $300\text{ ms}$ | Low-frequency drop on delete/purge/shred actions |
| `playReap()` | Sine (`'sine'`) | $1200\text{ Hz} \xrightarrow{\text{exp}} 400\text{ Hz}$ | $0.08 \xrightarrow{\text{exp}} 0.001$ | $200\text{ ms}$ | Dual-frequency chime on Chrome tab reaping |
| `playLaser()` | Sawtooth (`'sawtooth'`) | $2400\text{ Hz} \xrightarrow{\text{exp}} 120\text{ Hz}$ | $0.06 \xrightarrow{\text{exp}} 0.001$ | $150\text{ ms}$ | High-speed chirp for radar locks / precision tools |
| `playSubBass()` | Sine (`'sine'`) | $80\text{ Hz} \xrightarrow{\text{exp}} 30\text{ Hz}$ | $0.15 \xrightarrow{\text{exp}} 0.001$ | $400\text{ ms}$ | Deep seismic 30Hz boom for heavy operations |
| `playHapticRelay()` | Square (`'square'`) | $1400\text{ Hz} \to 800\text{ Hz}$ (at $15\text{ms}$) | $0.04 \xrightarrow{\text{exp}} 0.001$ | $30\text{ ms}$ | Hardware relay bistable latch snap |
| `playBeacon()` | Sine (`'sine'`) | $1800\text{ Hz} \xrightarrow{\text{exp}} 1200\text{ Hz}$ | $0.05 \xrightarrow{\text{exp}} 0.001$ | $80\text{ ms}$ | High-register Bluetooth RF beacon ping |

#### UI Soundboard Integration
- `src/components/AudioSoundboardStudio.tsx`:
  - Renders 8 interactive pads mapping 1:1 to the 8 procedural synthesizers.
  - Features acoustic theme selection (`cyber`, `retro`, `braun`, `lcars`).
  - Placed inside `PrivacyVaultTab.tsx` (`line 227`).
- Primitives Integration (`src/components/UIElements.tsx`):
  - `TactileSwitch` (`lines 28-31`): Triggers `sound.playClick()` on every toggle.
  - `TactileButton` (`lines 105-108`): Triggers `sound.playClick()` on every press.
- Action HUD Integration (`src/App.tsx:180-197`):
  - Automatically triggers `sound.playPurge()` for actions containing `'purge'`, `'delete'`, `'clean-ghost-folder'`.
  - Triggers `sound.playReap()` for `'reap-chrome-tabs'`.
  - Triggers `sound.playSuccess()` for `'boost'`, `'clean'`, `'prune'`.

---

## 2. Logic Chain

1. **Premise 1 (Server & Proxy Architecture)**: `server.js` listens on port 3334 and hosts the REST API, the WebSocket server, and serves the static production build from `dist/`. `vite.config.ts` configures Vite on port 3333 with a proxy forwarding `/api` to `http://localhost:3334`.
   - *Inference*: The production dashboard URL required by `ORIGINAL_REQUEST.md` (`http://localhost:3334/`) relies on running `npm run build` so that `dist/` is populated with the compiled assets, which `server.js` immediately serves without requiring a server restart.
2. **Premise 2 (Telemetry Data Flow Integrity)**: The live telemetry pipelines (`m4Telemetry`, `battery`, `onePlusBuds`, `clipboard`, `devPorts`, `micMuted`) are generated by low-level macOS child processes (`ioreg`, `pmset`, `system_profiler`, `lsof`, `pbpaste`, `osascript`, `log stream`) and delivered via `/api/stats` and WebSocket.
   - *Inference*: Any UI overhaul (such as creating the new `APFS Physical Container Grid`, `Precision Oscilloscope Thread Monitor`, or expanding `M4DieArchitectVisualizer`, `DevMatrixInspector`, and `OnePlusAudiophileStudio`) MUST consume the exact properties from `stats.m4Telemetry`, `stats.battery`, `stats.onePlusBuds`, `stats.devPorts`, and `stats.clipboard`. Renaming or discarding these bindings will break live telemetry.
3. **Premise 3 (Design Language Revamp Requirements)**: `index.css` contains arbitrary neon classes (`.neon-glow-cyan`, `.neon-glow-rose`, `.neon-glow-purple`), and `UIElements.tsx` defines rainbow badge variants (`cyan`, `purple`, `rose`, `indigo`, `sky`, `amber`).
   - *Inference*: Meeting R1 requires purging all glowing rainbow classes from `index.css` and component files, standardizing on OLED black `#05070a` / `#0a0d14`, brushed titanium borders `rgba(255, 255, 255, 0.08)` to `0.14`, and monochromatic laser-etched badges with strictly functional accents (muted emerald for normal/live, muted amber for alert/power).
4. **Premise 4 (Compilation Quality)**: `npx tsc --noEmit` fails with 2 errors in `src/components/ProcessesTab.tsx` due to `MemoryCompressorVisualizer` prop mismatches and `handleKillProcess` parameter count.
   - *Inference*: While Vite's esbuild bundler succeeds during `npm run build`, full acceptance criteria ("zero TypeScript or CSS compilation errors") requires fixing these two type signatures in `ProcessesTab.tsx` and `MemoryCompressorVisualizer.tsx`.

---

## 3. Caveats

1. **Bluetooth Daemon Permissions**: The live Bluetooth packet sniffer in `earbuds/bluetooth_sniffer.cjs` uses `/usr/bin/log stream`. While active and reporting live data in the current session (`OnePlus Buds 4 @ 50% battery, AAC-LC, -48 dBm`), in fresh terminal environments without unified log stream permissions, it falls back to the initial `latestBtStats` cache without crashing.
2. **Audio Autoplay Policy**: Web Audio API requires a user interaction gesture (click/key press) before the browser allows `AudioContext` to output sound. `SoundManager` correctly handles this via `this.ctx.resume()`, but automated headless testing without simulated user gestures will not generate audible sound.
3. **No Existing Unit Test Suite**: The repository currently lacks automated unit tests (`vitest` or `jest` are not installed in `package.json`). Verification relies on `npx tsc --noEmit`, `npm run build`, curl tests against the running API on port 3334, and dashboard inspection.

---

## 4. Conclusion

Mac Guardian Pro has an extraordinarily robust, low-level macOS telemetry backend:
1. **Live Kernel Telemetry**: M4 wattage is dynamically computed from live battery amperage and voltage (`ioreg`), reporting `25.6W` live with `12.52V` and `30.6°C`.
2. **Earbuds & RF Sentry**: OnePlus Buds Nord 4 bluetooth daemon live telemetry parses raw `bluetoothd` system logs for battery, AuLQ RF metrics (RSSI, bitrate, jitter, SNR), AVRCP stem taps, and streams them via WebSocket.
3. **TCP Radar**: Active TCP sockets are inspected via `lsof` and fed into `DevMatrixInspector`'s concentric orbit radar canvas.
4. **Privacy Shield**: Clipboard content is actively scanned for API tokens (OpenAI, AWS, GitHub, JWT) and sanitized via `pbcopy < /dev/null`.
5. **Procedural Web Audio Engine**: Zero-asset procedural synthesis (`utils/audio.ts`) provides 8 distinct acoustic feedback waveforms triggered by hardware switches, tactile buttons, and action completions.

The UI revamp must preserve all existing prop structures and API routes, eliminate the rainbow neon classes, fix the 2 TypeScript errors in `ProcessesTab.tsx`, and expand the component architecture with 1,000+ lines of titanium/monochrome visualizers.

---

## 5. Verification Method

### 5.1 Build & TypeScript Verification
```bash
# 1. Verify TypeScript compilation has 0 errors
npx tsc --noEmit

# 2. Verify production bundle builds cleanly
npm run build
```

### 5.2 Live Telemetry Verification (Port 3334)
```bash
# 1. Verify server is listening on port 3334
lsof -i :3334

# 2. Verify live M4 SoC wattage, battery, and clipboard telemetry
curl -s http://localhost:3334/api/stats | node -e '
  const fs = require("fs");
  const data = JSON.parse(fs.readFileSync(0, "utf-8"));
  console.log("Chip:", data.m4Telemetry.chipBrand);
  console.log("Watts:", data.m4Telemetry.watts + "W");
  console.log("Battery:", data.battery.percent + "% (" + data.battery.state + ")");
  console.log("Clipboard clean:", data.clipboard.clean);
  console.log("Active Dev Ports:", data.devPorts.length);
'

# 3. Verify live OnePlus Buds Nord 4 Bluetooth daemon telemetry
curl -s http://localhost:3334/api/earbuds/status | node -e '
  const fs = require("fs");
  const data = JSON.parse(fs.readFileSync(0, "utf-8"));
  console.log("Earbuds Device:", data.btStats.deviceName);
  console.log("Earbuds Battery:", data.btStats.battery + "%");
  console.log("Earbuds RSSI:", data.btStats.rssi_dbm + " dBm");
  console.log("Earbuds Codec:", data.btStats.codec);
'
```

### 5.3 WebSocket Verification
```bash
node -e '
  const WebSocket = require("ws");
  const ws = new WebSocket("ws://localhost:3334");
  ws.on("open", () => console.log("Connected to Mac Guardian WebSocket"));
  ws.on("message", (msg) => {
    const data = JSON.parse(msg.toString());
    console.log("Received WS Type:", data.type);
    ws.close();
  });
'
```

### 5.4 Invalidation Conditions
- If `npm run build` fails or fails to write to `dist/`.
- If `stats.m4Telemetry.watts` returns `NaN`, `undefined`, or drops below zero.
- If WebSocket fails to connect or does not broadcast `bt_stats`.
- If `triggerAction('shred-clipboard')` does not clear `pbpaste`.
- If `sound.playClick()` or other audio methods throw an uncaught error.

---

## 6. Complete Data Contracts & Interfaces Reference

### 6.1 `SystemStats` Interface Contract (`/api/stats`)
```ts
export interface SystemStats {
  ram: {
    usedGb: string;
    freeGb: string;
    totalGb: string;
    percent: number;
    swapUsedMb: number;
    appMemoryGb: string;
    wiredGb: string;
    compressedGb: string;
  };
  disk: {
    free: string;
    used: string;
    capacity: string;
  };
  cpu: {
    load1: string;
    load5: string;
    load15: string;
    cores: number;
  };
  battery: {
    percent: number;
    state: string;
    remaining: string;
    cycles: number;
    health: string;
    condition: string;
  };
  m4Telemetry: {
    chipBrand: string;
    totalCores: number;
    pCores: number;
    eCores: number;
    tempC: string;
    voltV: string;
    watts: string;
    thermalState: string;
    cycles: number;
    health: string;
    designCapacity?: number;
    rawMaxCapacity?: number;
  };
  onePlusBuds: {
    deviceName: string;
    battery: number;
    connected: boolean;
    rssi: number;
    bitrate: number;
    codec: string;
    snr: number;
    jitter: number;
    retx: number;
    timestamp: string;
  };
  clipboard: {
    isSensitive: boolean;
    type: string;
    length: number;
    preview: string;
    clean: boolean;
  };
  devPorts: Array<{
    command: string;
    pid: string;
    user: string;
    port: number;
    address: string;
    isCurrentServer: boolean;
  }>;
  micMuted: boolean;
  network: {
    localIp: string;
    pingMs: string;
  };
  specs: {
    chip: string;
    model: string;
    osVersion: string;
    cores: number;
    totalRamGb: string;
  };
  macosTweaks: Record<string, boolean>;
  isCaffeinated: boolean;
  desktopIconsHidden: boolean;
  services: {
    spotlight: boolean;
    autoGuardian: boolean;
    sleepwatcher: boolean;
  };
  uptime: string;
  topProcesses: Array<{
    pid: string;
    name: string;
    cpu: number;
    mem: number;
    rssMb: number;
    category?: string;
    isSafeToKill?: boolean;
    isApple?: boolean;
  }>;
  listeningPorts: Array<{
    name: string;
    pid: string;
    port: string;
  }>;
  devCaches: {
    npm: string;
    brew: string;
    xcodeDerived: string;
    uv: string;
    totalMb: number;
  };
  largeFiles: Array<{
    name: string;
    path: string;
    size: string;
    sizeBytes: number;
  }>;
  appStorage: Array<{
    name: string;
    path: string;
    size: string;
    sizeBytes: number;
  }>;
  ghostDirs: Array<{
    path: string;
    project: string;
    type: string;
    size: string;
  }>;
  sunburstData: any;
  installedApps: Array<any>;
  gitRepos: Array<any>;
  dnsProfile: string;
  networkQuality: any;
  apfsSnapshots: string[];
  sleepBlockers: string[];
  chromeTabs: Array<{ id: number; title: string; url: string }>;
  browserCaches: { chrome: string; safari: string; edge: string };
  launchAgents: Array<{
    fileName: string;
    label: string;
    isEnabled: boolean;
    category: string;
    desc: string;
  }>;
  isScanningStorage: boolean;
  lastScannedStorage: string | null;
  timestamp: string;
}
```

### 6.2 Action Dispatcher Contract (`POST /api/action`)
```ts
export interface ActionRequest {
  action: string;
  pid?: string | number;
  port?: string | number;
  filePath?: string | string[];
  duration?: number;
  sig?: 'TERM' | 'KILL';
  minSize?: string;
  agentName?: string;
  enable?: boolean;
  tweakKey?: string;
  tweakVal?: boolean;
}

export interface ActionResponse {
  success: boolean;
  message: string;
  stats?: SystemStats;
  error?: string;
}
```

### 6.3 Earbuds WebSocket & REST Contract (`/api/earbuds/*`)
```ts
export interface EarbudConfig {
  enableInEarRemoval: boolean;
  enableStemTap: boolean;
  tapMode: 'single' | 'double' | 'multi_action';
  singleTapAction: string;
  doubleTapAction: string;
  tripleTapAction: string;
  suppressOriginalMedia: boolean;
  tapWindowMs: number;
  doubleTapWindowMs: number;
  debounceMs: number;
  enableNotchFlick?: boolean;
  notchMode?: 'notch' | 'edge';
  notchVelocity?: number;
  notchFlickAction?: string;
  muteAudio: boolean;
  muteMode: 'zero' | 'lower_to_10';
  muteMic: boolean;
  restoreVolumeLevel: number;
  switchDesktop: boolean;
  desktopDirection: 'right' | 'left' | 'smart';
  slideDwellTimeMs: number;
  pauseMedia: boolean;
  pauseChrome: boolean;
  pauseQuickTime: boolean;
  hideChromeWindow: boolean;
  decoyApp: string;
  toggleMode: boolean;
  autoRevertSeconds: number;
  activePreset: string;
}

export interface EarbudsStatusResponse {
  isPanicking: boolean;
  config: EarbudConfig;
  ips: Array<{ interface: string; address: string }>;
  btStats: {
    timestamp: string;
    rate_kbps: number;
    rssi_dbm: number;
    retx_percent: number;
    packets: number;
    status: string;
    connected: boolean;
    deviceName: string;
    codec: string;
    jitter_ms: number;
    snr_db: number;
    battery: number;
  };
}
```
