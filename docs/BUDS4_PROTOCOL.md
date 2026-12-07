# OnePlus Buds 4 (`065414`) — Full Byte-Level Protocol & Capability Map

**Source**: Decompiled HeyMelody APK (`com.heytap.headset` v116.9.0, `versionCode 116009000`) under `/Users/xapqrt/.gemini/antigravity/scratch/oneplusbuds4/decompiled/`, cross-referenced with `~/oneplus-buds-web` and `~/.hermes/skills/oneplus-oppo-buds-control`.

---

## 1. Model Identity & Whitelist Profile
From `decompiled/buds4_whitelist_full.json` (extracted from `heymelody_app_whitelist_decrypted.json` `compatWhiteList`):
- **Model ID**: `"065414"` (`0x065414`)
- **Name / Brand / Type**: `"OnePlus Buds 4"`, `"OnePlus"`, `"T1"`
- **Transport**: `supportSpp: true`, `uuid: "0000079A-D102-11E1-9B23-00025B00A5A5"`, `minVersion: 15003002`
- **Distinct from**: `"OnePlus Nord Buds 4"` (`067014`) and `"OnePlus Nord Buds 4 Pro"` (`066814`).

---

## 2. Transport UUIDs & Packet Framing (OPOv1)

### 2.1 Bluetooth Services & Characteristics
| Channel | UUID | Usage / Notes | Source |
|---|---|---|---|
| **Primary Vendor Service** (BLE GATT & RFCOMM/SPP "enco link" ch 15) | `0000079A-D102-11E1-9B23-00025B00A5A5` | Primary control channel for Buds 4 | `p182o7/h.java:23`, `p206q7/a.java:163` |
| **BLE Write Char** | `0100079A-D102-11E1-9B23-00025B00A5A5` | Write without response (`type = 1`) | `p182o7/h.java:26,210` |
| **BLE Notify Char** | `0200079A-D102-11E1-9B23-00025B00A5A5` | Notifications (enable CCCD `00002902-0000-1000-8000-00805F9B34FB`) | `p182o7/h.java:27,30` |
| **Legacy / Alt Service** | `00001107-D102-11E1-9B23-00025B00A5A5` | Alternate vendor service | `p206q7/b.java:29` |
| **Legacy GATT Chars** | `db764ac8-4b08-7f25-aafe-59d03c27bae3` / `...bae4` | Older Enco/Nord models | `p206q7/b.java:27-28` |
| **Auto-Bond / Fast Pair** | `0000079c-d102-11e1-9b23-00025b00a5a5` (`0100079c-...`) & `b00d02af-0307-47dc-bbc8-7194a9638863` (`b10d...`, `b20d...`) | AutoBTBondTask / AccountKey filter (NOT case battery) | `Q7/m.java:285-300` |

### 2.2 Wire Frame Layout (`OPOv1Wrapper` / `TLVDataProcessor`)
From `p265v7/b.java:167-320`, `p072f7/a.java:28-51`, `p206q7/a.java:390-404`:
```text
Byte 0       : 0xAA (-86) SOF
Bytes 1..k   : len (LEB128 varint, 7-bit payload + 0x80 continuation bit)
               Counts every byte AFTER len itself (= 7 + payloadLen when unfragmented)
Byte k+1     : flags (0x00 = single frame; 0x01 = first frag; 0x02 = mid frag; 0x03 = last frag)
Byte k+2     : 0x00 (reserved)
[Byte k+3]   : FSN (Frame Sequence Number, present only when flags != 0)
--- Packet Header (5 bytes, `p072f7/a.java`) ---
+0..+1       : opcode u16le = cmd | (msgType << 8)
+2           : seq u8 (0..255 rolling, `PacketFactory.java`)
+3..+4       : payloadLen u16le
+5..end      : payload bytes
```
- **Checksums**: **None** on OPOv1 transport frames. `CRC32` (4 bytes) is only used inside file-transfer verification payloads (`ToneFileVertifyInformation.java:13`, `ZenModeFileVertifyInformation.java:14`, `EarTone.java:8`).
- **MTU / Fragmentation** (`p265v7/b.java:187-217`): BLE (`102`) caps single-frame payload at `500` bytes (`660` for `0x0302` OTA data); BR/EDR uses `660` bytes (or `12388` for type `3` OTA data).
- **`msgType` Values**:
  - `0x01`: Get request (`0x81` = Get reply; `payload[0]` = status `0x00` ok / `0x01` declined / `0x06` SDK timeout)
  - `0x02`: Notification / Push (`0x82` = Notification ack/reply)
  - `0x03`: OTA Upgrade (`0x83` = OTA confirm/response)
  - `0x04`: Set request (`0x84` = Set ack; `payload[0]` = `0x00` ok, `0x01` invalid/refused, `0x02` wrong mode/state, `0x0A` malformed)
  - `0x05`: Device-initiated Request/Sync (`0x85` = Phone reply)
  - `0x0F`: Debug / Diagnostic (`0x8F` = Debug reply)

---

## 3. `0x01xx` Getters & `R6/a.f4533a` Capability Bitmask

### 3.1 `0x0100` `getRemoteCapability` (`i.java:63-122`, `R6/a.java:13`)
Request: empty `[]`. Reply: `[status=0x00][bitmask bytes...]` (LSB-first across bytes, up to 67 bits). Each set bit `b` enables the opcodes in `R6/a.f4533a[b]`:
- Bit `0`: `0x0105` (FW version)
- Bit `1`: `0x0106` (Battery)
- Bit `2`: `0x0107` (Upgrade capability)
- Bit `3`: `0x0108`, `0x0401`, `0x0416` (Touch/key functions)
- Bit `4`: `0x0109` (Wear/earbuds status)
- Bit `5`: `0x0400` (Find My Buds)
- Bit `6`: `0x0402` (Free music)
- Bit `7`: `0x0403` (Set switch feature)
- Bit `8`: `0x010C`, `0x0404` (ANC mode)
- Bit `9`: `0x0405` (Fit/compactness detection)
- Bit `10`: `0x0406`, `0x010F` (EQ preset)
- Bit `11`: `0x0407`
- Bit `13`: `0x0408` (Related device info)
- Bit `14`: `0x0409`
- Bit `17`: `0x0114` (Current codec)
- Bit `19`: `0x040E`, `0x040D`, `0x0115`, `0x0116` (Hearing enhancement / Golden Sound)
- Bit `20`: `0x040F` (Camera shutter)
- Bit `21`: `0x0410`, `0x0119` (Zen Mode)
- Bit `22`: `0x0205` (Register multi-notification)
- Bit `23`: `0x0F00` (Debug switch)
- Bit `25`: `0x0118`, `0x0411` (Ear restore data)
- Bit `26`: `0x011A`, `0x0412` (Personalized noise reduction)
- Bit `27`: `0x011C`, `0x0413` (Triangle info)
- Bit `29`: `0x0112`, `0x040B` (Multi-connect info)
- Bit `30`: `0x011E`, `0x011F`, `0x0415` (EarScan data/filter/process)
- Bit `31`: `0x040D`
- Bit `33`: `0x0121`, `0x0417` (Ear tone)
- Bit `34`: `0x0122`, `0x0418` (Custom EQ)
- Bit `36`: `0x011D`, `0x0414` (Free dialog recovery time)
- Bit `37`: `0x0123`, `0x041A` (High audio codec list / set)
- Bit `38`: `0x0124`, `0x041B` (BassWave / BassEngine)
- Bit `39`: `0x0125`, `0x041C`, `0x0127`, `0x041D`, `0x041F` (AccountKey, ScreenOffDelay, BuildModel)
- Bit `40`: `0x0421`, `0x0023`, `0x0024`, `0x0022`, `0x0126`, `0x0129` (Spine health)
- Bit `41..42`: `0xEF01`, `0xEF02`
- Bit `43`: `0xEF03`, `0x041E` (Spatial audio type)
- Bit `44`: `0x0420` (Game status)
- Bit `45`: `0x001C`
- Bit `47`: `0x0422`, `0x012A` (Headset spatial type)
- Bit `48`: `0xEF04`
- Bit `49`: `0x0423`, `0x012B` (Game sound)
- Bit `51`: `0x0424` (LE Audio action)
- Bit `52`: `0xEF06`
- Bit `55`: `0x0425`, `0x012E`, `0x0426` (AI Summary)
- Bit `56`: `0x012F` (`startCollectMultiSppCmd`)
- Bit `57`: `0x0427`, `0x0130` (Volume value info)
- Bit `58`: `0x0131`, `0x0428` (AI Translation app status)
- Bit `59`: `0x0429`, `0x0132` (Multi-connect operate / priority device)
- Bit `60`: `0x0014`
- Bit `61`: `0x042D`, `0x0133` (Tap level setting)
- Bit `62`: `0x042E`
- Bit `63..65`: `0xEF07..0xEF09`
- Bit `66`: `0x0431`, `0x0134` (Head motion type)

### 3.2 Complete `0x01xx` Getter Table (`i.smali`, `c.java`)
| Opcode | Name | Request Payload | Reply Body (after `status=0x00`) |
|---|---|---|---|
| `0x0100` | `getRemoteCapability` | `[]` | Bitmask bytes (67 bits) |
| `0x0101` | `getRemoteMTU` | `[]` | MTU `u16le` |
| `0x0102` | `getRemoteVID` | `[]` | VID `u16le` |
| `0x0103` | `getRemotePID` | `[]` | PID `u16le` |
| `0x0104` | `getRemoteProtocolVersion` | `[]` | Protocol version |
| `0x0105` | `getRemoteVersion` | `[]` | ASCII firmware string (e.g. `1,2,138,2,2,138,3,1,01,3,2,105`) |
| `0x0106` | `getBatteryLevel` | `[]` | `[count]` × `[slot: 1=L,2=R,3=Case][val: bit7=charging, bits0..6=level%]` (Buds 4 only sends L & R) |
| `0x0107` | `getUpgradeCapability` | `[]` | Upgrade capability blocks |
| `0x0108` | `getKeyFunction` | `[]` | `[count]` × 4B `[side][button][action][function]` |
| `0x0109` | `getEarBudsStatus` | `[]` | `[count]` × `[slot][flags]` (`0x04`=in case, `0x05`=out, `0x07`=in ear) |
| `0x010B` | `getEarBudsColorID` | `[]` | `[colorId]` |
| `0x010C` | `getNoiseReductionMode` | `01 01` (**required**) | `[count=1][0x01][mask u16le]` (`0x0008` off, `0x0100` transp, `0x0800` adaptive, `0x0040` low, `0x0020` mod, `0x0010` high, `0x0080` auto) |
| `0x010D` | `getFeatureSwitchStatus` | `[count][ids...]` (**required**) | `[count]` × `[featureId][0|1]` |
| `0x010F` | `getCurrentEqualizerMode` | `[]` | `[preset]` (`0x00` Balanced, `0x01` Clear Vocals, `0x02` Bass, `0x04` Custom) |
| `0x0112` | `getMultiConnectInformation` | `[]` | `[count]` × `[addr6][len][state][flags][nameLen][name]` (stride `7+len`) |
| `0x0114` | `getCurrentCodecType` | `[]` | `[codecId]` (`01`=SBC, `02`=AAC, `03`=LDAC, `04`=aptX, `05`=aptX HD, `06`=aptX Adaptive, `07`/`08`=LHDC) |
| `0x0115` | `getHearingEnhancementData` | `[]` | 2 ears × 6 `[ear][idx][u8]` + `u32` unix ts + ASCII date |
| `0x0116` | `getHearingEnhancementFilterData` | `[]` | Filter blob |
| `0x0118` | `getEarRestoreData` | `[count][dataIds...]` | Restore data list |
| `0x0119` | `getEarBudsZenModeInformation` | `[]` | `ZenModeFileInformation` |
| `0x011A` | `getPersonalizedNoiseReductionResult` | `[]` | `PersonalizedNoiseReductionResultExist` |
| `0x011C` | `getTriangleInfo` | `[]` | `TriangleInfo` |
| `0x011D` | `getFreeDialogRecoveryTime` | `[]` | `[seconds u8]` |
| `0x011E` | `getEarScanData` | `[]` | `HearingEnhancementEarScanResult` (header + float32 audiogram points) |
| `0x011F` | `getEarScanFilterData` | `[]` | `HearingEnhanceFreqPacket` (11B header + 24×12B records) |
| `0x0121` | `getEarToneData` | `[]` | `EarTone` list (includes prompt language string) |
| `0x0122` | `getAllEqInfo` | `[]` | `[count]` × `[isSelected][min s8][max s8][eqId][nameLen][name][nBands][(freq u16le, gain s8)...]` |
| `0x0123` | `getHighAudioCodecList` | `[]` | Supported Hi-Res codec bitfield |
| `0x0124` | `getBassEngineVale` | `[]` | `[min s8][max s8][current s8]` |
| `0x0125` | `getAccountKey` | `[]` | `[status][flag][len][keyBytes...]` |
| `0x0126` | `getSpineHistoryData` | `[start u32le][end u32le]` | Spine posture history |
| `0x0127` | `getScreenOffBroadcastDelayTime` | `[]` | Delay time |
| `0x012A` | `getHeadsetSpatialType` | `[]` | Spatial type (unsupported on Buds 4) |
| `0x012B` | `getGameSoundInfo` | `[]` | `GameSoundInfo` |
| `0x012E` | `getAISummaryType` | `[]` | `[type]` |
| `0x012F` | `startCollectMultiSppCmd` | `[]` | Multi-SPP collection |
| `0x0130` | `getVolumeValueInfo` | `[]` | `[volume]` |
| `0x0132` | `getMultiConnectPriorityDevice` | `[]` | `HandheldDeviceInfo` |
| `0x0133` | `getTapLevelSettingValue` | `[]` | `TapLevelSettingInfo` |
| `0x0134` | `getHeadMotionType` | `[]` | `[type]` |

---

## 4. `0x02xx` Notification Protocol (`g.java`)
- **`0x0200` `CMD_GET_NOTIFICATION_CAPABILITY`**: Request `[]` -> Reply `0x8200` `[status=0][count][eventId...]`.
- **`0x0201` `CMD_REGISTER_NOTIFICATION`**: Request `[eventId]`.
- **`0x0203` Cancel Notification**: Request `[eventId]`.
- **`0x0205` `CMD_REGISTER_NOTIFICATION_MULTI`**: Request `[count][eventIds...]` -> Reply `0x8205` completes init (`setInitCmdCompleted(true)`).
- **`0x0204` Unsolicited Pushes** (`payload[0]` = `eventId`):
  - `0x01`: Battery (`c.d`)
  - `0x02`: Wear/Status (`c.e`)
  - `0x03`: Noise mode (`subType=1` CurrentNoiseModeInfo, `2` NoiseReductionInfo, `4` IntelligentNoiseModeInfo)
  - `0x04`: Compactness/Fit detection (2 ears)
  - `0x05`: Game mode (`bArr[i+1]`, or `bArr[i+3]` on PIDs `402448/403472/406544/405520`)
  - `0x06`: Multi-connect info (`c.h`)
  - `0x08`: Hearing enhancement detection status (`[type][status]`)
  - `0x09`: AI/Audio event (`p044d7/a`)
  - `0x0A`: Zen Mode switch status
  - `0x0B`: PNR result
  - `0x0D`: Triangle info
  - `0x0E`: EarScan result
  - `0x0F`: Public event (`flags u16le`: `&1` status, `&4` `HandheldDeviceInfo`, `&16` `TapLevelSettingInfo`)
  - `0x10`: Oneshot event
  - `0x11`: Tone change event
  - `0xF1` (`-15`): User interaction event
  - `0xF2` (`-14`): Connect devices history (`[count][addr6][times u16le][nameLen][name]`, acked via `0x8204`)
  - `0xF4` (`-12`): Device buried-point telemetry JSON (UTF-8 JSON, acked via `0x8204`)
  - `0xF5` (`-11`): Head motion type
  - `0xF6` (`-10`): Head motion try result

---

## 5. `0x03xx` OTA Firmware Update Protocol (`p095h7/d.java`, `UpgradeManager.java`, `n.java`)
- **Cloud Endpoints**: `SmartHomeIotCallHelper` (`com/oplus/melody/model/net/n.java`, `FirmwareInfoDO.java`) fetches `FirmwareInfoDO` (`name`, `productId`, `updateInfo`, `version`, `content[]`). No firmware binaries are bundled in the APK.
- **OPOv1 OTA State Machine (`0x0300..0x030B`)**:
  - `0x0300` `CMD_UPGRADE_SYNC_REQ` -> `0x8300` `SYNC_CFM` (`[status][type][resumePoint][needBlockCheck][maxSize u32le][blockSize u16le]`)
  - `0x0301` `CMD_UPGRADE_START_REQ`: Sends SHA-256 `hash` (32B), `softVersion` (3B), `buildTime` (24B), `name` (32B), `hashCompress` (32B) -> `0x8301`
  - `0x0302` `CMD_UPGRADE_DATA_REQ` (chunked up to `660`B BLE / `12388`B BR) -> `0x8302`
  - `0x0303` `BLOCK_VERIFY`, `0x0304` `IS_VALIDATION_DONE`, `0x0305` `TRANSFER_COMPLETE_IND`, `0x0306` `COMMIT`, `0x0307` `ABORT`, `0x0308` `ERROR_IND`, `0x030A` `SWITCH`.
- **Security**: Bootloader/firmware verifies SHA-256 hashes and version metadata; unsigned firmware or unauthorized downgrades are rejected by the earbuds.

---

## 6. `0x04xx` Setters & Exact Payloads (`HeadsetCoreService.java`)

| Opcode | Name | Exact Payload |
|---|---|---|
| `0x0400` | `setFindMode` | `[count][slots...]` (or `[0|1]` single-byte form) |
| `0x0401` | `setKeyFunction` | `[count]` × 4B `[deviceType(side:1=L,2=R)][button(context:1=media,6=call)][buttonAction(gesture:1=1tap,2=2tap,3=3tap,4=hold,5=slide)][function]` (`KeyFunctionInfo.java`) |
| `0x0403` | `setSwitchFeature` | `[featureId][0|1]` |
| `0x0404` | `setCurrentNoiseReduction` | `[0x01][0x01][mask_lo][mask_hi]` |
| `0x0405` | `switchCompactnessDetectionStatus` | Fit test control |
| `0x0406` | `setEqMode` | `[preset]` (`0x00, 0x01, 0x02, 0x04`) |
| `0x040D` | `processHearingEnhancementDetection` | Mode-dependent (`[3][a][c]`, `[4][a][u32]`, or `[mode][a]`) |
| `0x040E` | `sendProcessHearingDetectionData` | `[03][01][ear][freqIdx][dB]` |
| `0x0411` | `setEarRestoreData` | `[count][ids...]` (factory settings restore) |
| `0x0412` | `setPersonalizedNoiseReduction` | `[0|1]` |
| `0x0415` | `sendProcessEarScanData` | `[type][len u16][data][u32]` (types 1/3) or `[type]` |
| `0x0418` | `setEqInfo` | `[isSelected][min s8][max s8][eqId][nameLen][nameUTF8][nBands][(freq u16le, gain s8)...]` (`EqInfo.java`) |
| `0x041B` | `setBassEngineValue` | `[min s8][max s8][level s8]` |
| `0x041E` | `setSpatialAudioType` | `[type]` (0=off, 1=fixed; ack-only on Buds 4) |
| `0x0422` | `setHeadsetSpatialType` | `[type]` |
| `0x0424` | `setLeAudioAction` | `[type][value]` |
| `0x0427` | `setVolumeValueInfo` | `[volume]` |
| `0x0429` | `operateMultiConnectHandheldDevice` | `[operationType][addr6]` |
| `0x042D` | `setTapLevelSettingValue` | `[level]` |
| `0x0431` | `setHeadMotionType` | `[type]` |

### 6.1 Complete `setSwitchFeature` (`0x0403` / `0x010D`) Feature IDs (`i.java:257-350`)
- `0x04`: Auto Firmware Update (`autoFirmwareUpdate: 1` on Buds 4)
- `0x05`: In-Ear Detection (`wearDetection: 1`)
- `0x06`: Game Mode / Low Latency (`gameMode: 1`)
- `0x09`: Vocal Enhancement
- `0x0B`: Hearing Enhancement / Golden Sound (`hearingEnhancement: 1`)
- `0x0C`: Personalized Noise Reduction
- `0x0D`: Camera Shutter
- `0x0F`: Zen Mode Air
- `0x11`: Dual Connection / Multipoint (`multiDevicesConnect: 1`)
- `0x13`: Headset Sound Record
- `0x14`: Voice Wake
- `0x15`: Smart Call
- `0x16`: Device Lost Remind
- `0x17`: Long Power Mode
- `0x18`: High Tone Quality / Hi-Res LHDC (`highToneQuality: 1`)
- `0x19`: Voice Command
- `0x1B`: Spatial Audio 3D (`spatialTypes: [0, 1]`, `spatialHiResMutex: 1`)
- `0x1C`: Control Auto Volume (`controlAutoVolumeSupport: 1`)
- `0x1D`: BassWave Engine (`bassEngineSupport: 1`)
- `0x1E`: Collect Logs
- `0x1F`: LE Audio (`CMD_SWITCH_FEATURE_LEA`)
- `0x21`: Game EQ; `0x22..0x24`: Spine Health; `0x27..0x28`: Game Sound; `0x30`: Adaptive Volume; `0x31`: Adaptive Ear; `0x32`: Speech Perception; `0x34`: Meeting Assistant.

### 6.2 OnePlus Buds 4 Whitelist Control & CallControl Actions (`buds4_whitelist_full.json`)
- Media `control`: `action: 1` (single tap, `support: 516`), `2` (double tap, `8805`), `3` (triple tap, `8801`), `27` (`minSelectCount: 1`), `5` (slide, `3584`).
- `callControl`: `action: 29` (`support: 524800`, `defaultFunction: 524288`), `30` (`131584`), `31` (`262656`, `defaultFunction: 262144`).

---

## 7. `0x05xx` Device Requests & `0x0Fxx` Debug/Diagnostic Commands

### 7.1 `0x05xx` Device-Initiated Requests (`HeadsetCoreService.java:2960-3089`)
- `0x0500`: Time sync request -> Phone replies `0x8500` with `[0x00][unix_sec u32le]`.
- `0x0503`: Feature switch sync (`c.i`); `0x0504`: EQ mode sync; `0x0505`: Interrupt (`[type][state]`); `0x0506`: Custom EQ sync (`c.b`); `0x0507`: Multi-connect sync; `0x0508`: BassEngine sync (`c.c`); `0x0509`: Fast Pair AccountKey; `0x050A`: Bass/interaction push.

### 7.2 `0x0Fxx` Hidden Debug & Diagnostic Commands (`HeadsetCoreService.java:1804,3330,3398,3831`)
- `0x0F00` (`CMD_SWITCH_DEBUG`): Starts/stops debug log dump -> `0x8F00` `[status][totalLen u32le]`.
- `0x0F01` (Debug Data): Buds stream `[type][data...]`; host acks `0x8F01` `[0x00]` every `>= 8192` bytes.
- `0x0F02` (Debug Stop): Buds send `[0x01]`.
- `0x0F03` (`sendDiagnosticCommand`): Request UTF-8 JSON containing `"cmd":` -> `0x8F03` `[status=0][UTF-8 JSON response]`.
- `0x0F04` (`setDebugFeatureInfo`): Request `[type u8][count u8]` + `count` × `[module u8][level u8]` (`DebugModuleInfo.java`) -> `0x8F04` `[status][rspVal]`.
- `0x0F05` (Debug Feature Info Push): `[type u8][count u8]` + `count` × `[module u8][level u8]`.

---

## 8. HeyMelody SDK Glitches & Repo vs Root/Firmware Boundaries

### 8.1 HeyMelody App/SDK Glitches Observed
1. **`BatteryInfo.fixBatteries` (`BatteryInfo.java:43-86`)**: Rounds battery percentages up to `batteryRadix` (default `10%`, e.g., `81% -> 90%`) on Android; raw BLE `0x0106` returns exact `level & 0x7F` (`bit 7` = charging).
2. **`PacketTimeoutProcessor` (`p019b7/c.java:45-79`, `HeadsetCoreService.java:3900-3905`)**: Synthesizes fake `status = 0x06` timeout replies after 5000 ms, and drops timeout registration if the same `(seq << 16) | (cmd & 0x7FFF)` key is already pending.
3. **`GattDevice.k()` (`p182o7/h.java:206-226`)**: Returns `-10` without invoking the error callback if `mIsConnected` is true while neither `mGattConnection` nor `mSubGattConnection` has ready characteristic state.
4. **Multipoint Contention**: Buds 4 firmware accepts control from one host at a time; with multipoint (`0x11`) on, the phone app silently re-applies its stored profile or causes `0x84` acks to go missing on macOS.

### 8.2 Fixable in Repo/Client vs Root/Android/Firmware-Only
- **Fixable in `oneplusbuds4` repo**: Implement CoreBluetooth `retrieveConnectedPeripheralsWithServices` (`0000079A-...`), OPOv1 `0xAA` LEB128 (`7 + payloadLen`) framing, `0x0205` notification registration, 300 ms write spacing, 0.9–1.4 s read-back verification, and fix `OnePlusAudiophileStudio.tsx` (62/250/1k/4k/8k/16k ±6 dB, remove fake Nord 4 / LHDC 5.0 / 100% case battery / head-tracking) + `earbuds/` & `ProcessesTab.tsx` bugs.
- **Requires Root/Android/Firmware/OS changes**:
  - **Case battery**: Not exposed on `0x0106` or `BatteryInfo` SDK; only broadcast in case BLE advertisement when lid opens.
  - **LHDC 5.0 on macOS**: Buds support `0x18` (`highToneQuality: 1`), but macOS CoreAudio lacks an LHDC encoder (capped at AAC 44.1 kHz).
  - **Signed OTA / Downgrade**: `0x0301` enforces SHA-256 + version checks in earbud bootloader/firmware.
  - **Spatial Head Tracking**: Buds 4 hardware/whitelist only supports `spatialTypes: [0, 1]` (Off / Fixed 3D), not head-tracked `[2]`.
