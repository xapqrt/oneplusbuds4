# OnePlus Buds 4 Studio (macOS)

A native macOS CoreBluetooth **OPOv1** daemon, auto-enforcing persistence engine, and web control studio for **OnePlus Buds 4** (`065414` / `E513A` / BES2600YP).

## Features

- **Direct CoreBluetooth Control (`0000079A-D102-11E1-9B23-00025B00A5A5`)**: Communicates directly with OnePlus Buds 4 over BLE GATT using OPOv1 `0xAA` LEB128 framing (`earbuds/buds_ble_daemon.swift`).
- **One-Bud-Out Continuous Mode & Instant Swift ANC Guard**: Locks In-Ear Detection (`0x05`) OFF and intercepts `0x0204` (`0x02` wear / `0x03` ANC) pushes directly inside Swift (`sendImmediate`) to prevent media pauses and minimize ANC drops when taking one earbud out.
- **Persistent Profile & Verification Checklist**: Saves your locked configuration in `earbuds/buds4_profile.json`, enforces it automatically on connect/reconnect, and verifies every setting via read-back (`Persisted on Buds`, `Auto-Enforced on Mac`, `Needs Sync`, `Blocked by Phone`, `OS/Hardware Limited`).
- **Full Audio & Gesture Tuning**:
  - **Noise Control (`0x0404`)**: Off, Transparency, Adaptive, High, Moderate, Low, Auto.
  - **6-Band EQ (`0x0418`) & BassWave (`0x041B`)**: Real hardware bands (`250 Hz, 1 kHz, 2 kHz, 4 kHz, 8 kHz, 16 kHz`, `±6 dB`), 4 presets, and Fixed 3D Spatial Audio (`0x1B`).
  - **Touch & Slide Gestures (`0x0401`)**: Left & Right Single/Double/Triple Tap, Press & Hold, Volume Slide, and Call Controls.
  - **Utilities & Diagnostics**: Find My Buds (`0x0400`), Ear-Tip Fit Test (`0x0405`), Prompt Tone Volume (`1..10`, `0x0427`), and `0x0F03` JSON Diagnostic Console.

## Quick Start (macOS)

```bash
# 1. Install dependencies
npm install

# 2. Compile the Swift CoreBluetooth daemon
swiftc -O -framework CoreBluetooth -framework Foundation earbuds/buds_ble_daemon.swift -o earbuds/buds_ble_daemon

# 3. Build the React frontend
npm run build

# 4. Start the server (default http://localhost:3456)
npm start
```

## Run Permanently in Background (`launchd`)

To keep persistence active automatically at login without keeping a terminal or browser open, create `~/Library/LaunchAgents/com.oneplusbuds4.studio.plist` pointing to `/opt/homebrew/bin/node` and `server.js`, then load it with `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.oneplusbuds4.studio.plist`.

## Protocol Documentation

- [docs/BUDS4_PROTOCOL.md](docs/BUDS4_PROTOCOL.md) — Complete OPOv1 byte-level protocol map (`0x01xx`–`0x0Fxx`).
- [docs/buds4_whitelist.json](docs/buds4_whitelist.json) — Extracted OnePlus Buds 4 (`065414`) capability profile.

## License

MIT
