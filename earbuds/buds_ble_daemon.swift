import Foundation
import CoreBluetooth

// OnePlus Buds 4 (065414) CoreBluetooth OPOv1 Daemon
// Stdin/Stdout JSON-lines bridge for server.js

let SERVICE_UUID = CBUUID(string: "0000079A-D102-11E1-9B23-00025B00A5A5")
let WRITE_CHAR_UUID = CBUUID(string: "0100079A-D102-11E1-9B23-00025B00A5A5")
let NOTIFY_CHAR_UUID = CBUUID(string: "0200079A-D102-11E1-9B23-00025B00A5A5")

let REGISTER_EVENT_IDS: [UInt8] = [
    0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x08, 0x09,
    0x0A, 0x0B, 0x0D, 0x0E, 0x0F, 0x10, 0x11,
    0xF1, 0xF2, 0xF4, 0xF5, 0xF6
]

let POLL_SWITCH_IDS: [UInt8] = [
    0x04, 0x05, 0x06, 0x09, 0x0B, 0x0C, 0x0D, 0x0F,
    0x11, 0x18, 0x1B, 0x1C, 0x1D, 0x1F, 0x21, 0x30
]

let ANC_MODES: [String: UInt16] = [
    "off": 0x0008,
    "transparency": 0x0100,
    "adaptive": 0x0800,
    "low": 0x0040,
    "moderate": 0x0020,
    "high": 0x0010,
    "auto": 0x0080
]

let EQ_PRESETS: [String: UInt8] = [
    "balanced": 0x00,
    "clear_vocals": 0x01,
    "bass": 0x02,
    "custom": 0x04
]

let FEATURE_NAMES: [String: UInt8] = [
    "auto_firmware_update": 0x04,
    "wear_detection": 0x05,
    "game_mode": 0x06,
    "vocal_enhancement": 0x09,
    "hearing_enhancement": 0x0B,
    "personalized_nr": 0x0C,
    "camera_shutter": 0x0D,
    "zen_mode_air": 0x0F,
    "multipoint": 0x11,
    "sound_record": 0x13,
    "voice_wake": 0x14,
    "smart_call": 0x15,
    "device_lost_remind": 0x16,
    "long_power_mode": 0x17,
    "high_tone_quality": 0x18,
    "voice_command": 0x19,
    "spatial_audio": 0x1B,
    "auto_volume": 0x1C,
    "basswave": 0x1D,
    "collect_logs": 0x1E,
    "le_audio": 0x1F,
    "game_eq": 0x21,
    "adaptive_volume": 0x30
]

let CODEC_NAMES: [UInt8: String] = [
    0x01: "SBC",
    0x02: "AAC",
    0x03: "LDAC",
    0x04: "aptX",
    0x05: "aptX HD",
    0x06: "aptX Adaptive",
    0x07: "LHDC",
    0x08: "LHDC"
]

func hexString(_ data: Data) -> String {
    return data.map { String(format: "%02x", $0) }.joined()
}

func dataFromHex(_ hex: String) -> Data? {
    let clean = hex.replacingOccurrences(of: " ", with: "").replacingOccurrences(of: "0x", with: "")
    guard clean.count % 2 == 0 else { return nil }
    var data = Data(capacity: clean.count / 2)
    var idx = clean.startIndex
    while idx < clean.endIndex {
        let nextIdx = clean.index(idx, offsetBy: 2)
        guard let byte = UInt8(clean[idx..<nextIdx], radix: 16) else { return nil }
        data.append(byte)
        idx = nextIdx
    }
    return data
}

func emitJSON(_ dict: [String: Any]) {
    var out = dict
    out["ts"] = Int64(Date().timeIntervalSince1970 * 1000)
    guard JSONSerialization.isValidJSONObject(out),
          let data = try? JSONSerialization.data(withJSONObject: out, options: []),
          let str = String(data: data, encoding: .utf8) else {
        return
    }
    print(str)
    fflush(stdout)
}

func encodeLEB128(_ value: Int) -> Data {
    var v = value
    var out = Data()
    repeat {
        var byte = UInt8(v & 0x7F)
        v >>= 7
        if v != 0 {
            byte |= 0x80
        }
        out.append(byte)
    } while v != 0
    return out
}

func decodeLEB128(_ data: Data, offset: Int) -> (value: Int, nextOffset: Int)? {
    var result = 0
    var shift = 0
    var idx = offset
    while idx < data.count {
        let byte = data[idx]
        result |= Int(byte & 0x7F) << shift
        idx += 1
        if (byte & 0x80) == 0 {
            return (result, idx)
        }
        shift += 7
        if shift > 28 { return nil }
    }
    return nil
}

struct QueuedWrite {
    let opcode: UInt16
    let payload: Data
    let seqOverride: UInt8?
    let commandName: String
}

struct PendingSetter {
    let opcode: UInt16
    let seq: UInt8
    let commandName: String
    let sentAt: Date
}

class BudsBLEDaemon: NSObject, CBCentralManagerDelegate, CBPeripheralDelegate {
    private var central: CBCentralManager!
    private var peripheral: CBPeripheral?
    private var writeChar: CBCharacteristic?
    private var notifyChar: CBCharacteristic?

    private var seqCounter: UInt8 = 0
    private var fsnCounter: UInt8 = 0
    private var isScanning = false
    private var isConnectedReady = false
    private var multipointLockout = false

    private var writeQueue: [QueuedWrite] = []
    private var lastWriteTime: Date = .distantPast
    private var writeTimer: DispatchSourceTimer?
    private let writeSpacing: TimeInterval = 0.12

    private var pendingSetters: [UInt8: PendingSetter] = [:]
    private var lockoutTimer: DispatchSourceTimer?

    private var rxBuffer = Data()
    private var fragBuffer = Data()
    private var inFragment = false
    private var debugDumpBytes = 0
    private var lockedAncMode: String? = nil
    private var lastAncGuardTime: Date = .distantPast

    override init() {
        super.init()
        central = CBCentralManager(delegate: self, queue: nil)
        startWriteLoop()
        startLockoutWatchdog()
    }

    // MARK: - BLE State & Discovery

    private func bleStateName(_ state: CBManagerState) -> String {
        switch state {
        case .unknown: return "unknown"
        case .resetting: return "resetting"
        case .unsupported: return "unsupported"
        case .unauthorized: return "unauthorized"
        case .poweredOff: return "poweredOff"
        case .poweredOn: return "poweredOn"
        @unknown default: return "unknown"
        }
    }

    func centralManagerDidUpdateState(_ central: CBCentralManager) {
        let stateStr = bleStateName(central.state)
        if central.state == .poweredOn {
            emitJSON(["type": "ready", "bleState": stateStr])
            connectOrScan()
        } else {
            isConnectedReady = false
            peripheral = nil
            writeChar = nil
            notifyChar = nil
            writeQueue.removeAll()
            pendingSetters.removeAll()
            emitJSON(["type": "disconnected", "bleState": stateStr, "reason": "bluetooth_\(stateStr)"])
        }
    }

    func connectOrScan() {
        guard central.state == .poweredOn else {
            emitJSON(["type": "disconnected", "bleState": bleStateName(central.state), "reason": "bluetooth_not_powered_on"])
            return
        }

        let connected = central.retrieveConnectedPeripherals(withServices: [SERVICE_UUID])
        if let target = selectBestPeripheral(connected) {
            attachAndConnect(target)
            return
        }

        // Fallback: scan briefly for Buds 4 if not returned by retrieveConnectedPeripherals
        if !isScanning {
            isScanning = true
            central.scanForPeripherals(withServices: [SERVICE_UUID], options: [CBCentralManagerScanOptionAllowDuplicatesKey: false])
            DispatchQueue.main.asyncAfter(deadline: .now() + 6.0) { [weak self] in
                guard let self = self else { return }
                if self.isScanning {
                    self.central.stopScan()
                    self.isScanning = false
                    if !self.isConnectedReady && self.peripheral == nil {
                        emitJSON(["type": "disconnected", "bleState": self.bleStateName(self.central.state), "reason": "no_buds4_connected"])
                    }
                }
            }
        }
    }

    private func selectBestPeripheral(_ list: [CBPeripheral]) -> CBPeripheral? {
        if list.isEmpty { return nil }
        if let exact = list.first(where: { ($0.name ?? "").localizedCaseInsensitiveContains("Buds 4") }) {
            return exact
        }
        if let oneplus = list.first(where: { ($0.name ?? "").localizedCaseInsensitiveContains("OnePlus") }) {
            return oneplus
        }
        return list.first
    }

    private func attachAndConnect(_ p: CBPeripheral) {
        if isScanning {
            central.stopScan()
            isScanning = false
        }
        peripheral = p
        p.delegate = self
        central.connect(p, options: nil)
    }

    func centralManager(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral, advertisementData: [String: Any], rssi RSSI: NSNumber) {
        let name = peripheral.name ?? (advertisementData[CBAdvertisementDataLocalNameKey] as? String) ?? ""
        if name.isEmpty || name.localizedCaseInsensitiveContains("OnePlus") || name.localizedCaseInsensitiveContains("Buds") {
            attachAndConnect(peripheral)
        }
    }

    func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
        rxBuffer.removeAll()
        fragBuffer.removeAll()
        inFragment = false
        peripheral.discoverServices([SERVICE_UUID])
    }

    func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) {
        isConnectedReady = false
        self.peripheral = nil
        writeChar = nil
        notifyChar = nil
        emitJSON([
            "type": "disconnected",
            "bleState": bleStateName(central.state),
            "reason": "connect_failed",
            "error": error?.localizedDescription ?? "unknown"
        ])
    }

    func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) {
        isConnectedReady = false
        self.peripheral = nil
        writeChar = nil
        notifyChar = nil
        writeQueue.removeAll()
        pendingSetters.removeAll()
        emitJSON([
            "type": "disconnected",
            "bleState": bleStateName(central.state),
            "reason": error?.localizedDescription ?? "peripheral_disconnected"
        ])
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
        if let error = error {
            emitJSON(["type": "error", "message": "Service discovery failed: \(error.localizedDescription)"])
            return
        }
        guard let svc = peripheral.services?.first(where: { $0.uuid == SERVICE_UUID }) else {
            emitJSON(["type": "disconnected", "reason": "service_079A_not_found"])
            return
        }
        peripheral.discoverCharacteristics([WRITE_CHAR_UUID, NOTIFY_CHAR_UUID], for: svc)
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
        if let error = error {
            emitJSON(["type": "error", "message": "Characteristic discovery failed: \(error.localizedDescription)"])
            return
        }
        for c in service.characteristics ?? [] {
            if c.uuid == WRITE_CHAR_UUID {
                writeChar = c
            } else if c.uuid == NOTIFY_CHAR_UUID {
                notifyChar = c
            }
        }
        if let nChar = notifyChar {
            peripheral.setNotifyValue(true, for: nChar)
        } else {
            emitJSON(["type": "error", "message": "Notify characteristic 0200079A not found"])
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateNotificationStateFor characteristic: CBCharacteristic, error: Error?) {
        if let error = error {
            emitJSON(["type": "error", "message": "Notify enable failed: \(error.localizedDescription)"])
            return
        }
        if characteristic.uuid == NOTIFY_CHAR_UUID && characteristic.isNotifying {
            isConnectedReady = true
            emitJSON([
                "type": "connected",
                "name": peripheral.name ?? "OnePlus Buds 4",
                "uuid": peripheral.identifier.uuidString,
                "bleState": bleStateName(central.state)
            ])
            registerNotifications()
            pollAll()
        }
    }

    // MARK: - OPOv1 Framing & Write Queue

    private func nextSeq() -> UInt8 {
        seqCounter = seqCounter &+ 1
        return seqCounter
    }

    private func nextFSN() -> UInt8 {
        fsnCounter = fsnCounter &+ 1
        return fsnCounter
    }

    private func buildPacket(opcode: UInt16, seq: UInt8, payload: Data) -> Data {
        var pkt = Data()
        pkt.append(UInt8(opcode & 0xFF))
        pkt.append(UInt8((opcode >> 8) & 0xFF))
        pkt.append(seq)
        let len = UInt16(payload.count)
        pkt.append(UInt8(len & 0xFF))
        pkt.append(UInt8((len >> 8) & 0xFF))
        pkt.append(payload)
        return pkt
    }

    private func wrapFrames(packet: Data) -> [Data] {
        // BLE single-frame cap is 500 bytes of packet payload + 5B header = 505B; keep chunk <= 490B
        let maxSingle = 500
        if packet.count <= maxSingle {
            var inner = Data([0x00, 0x00])
            inner.append(packet)
            var frame = Data([0xAA])
            frame.append(encodeLEB128(inner.count))
            frame.append(inner)
            return [frame]
        }

        var frames: [Data] = []
        let chunkSize = 480
        var offset = 0
        while offset < packet.count {
            let end = min(offset + chunkSize, packet.count)
            let chunk = packet.subdata(in: offset..<end)
            let flag: UInt8
            if offset == 0 {
                flag = 0x01
            } else if end == packet.count {
                flag = 0x03
            } else {
                flag = 0x02
            }
            var inner = Data([flag, 0x00, nextFSN()])
            inner.append(chunk)
            var frame = Data([0xAA])
            frame.append(encodeLEB128(inner.count))
            frame.append(inner)
            frames.append(frame)
            offset = end
        }
        return frames
    }

    func enqueue(opcode: UInt16, payload: Data = Data(), seqOverride: UInt8? = nil, commandName: String = "raw") {
        guard isConnectedReady, peripheral != nil, writeChar != nil else {
            emitJSON(["type": "error", "command": commandName, "message": "Not connected to OnePlus Buds 4"])
            return
        }
        writeQueue.append(QueuedWrite(opcode: opcode, payload: payload, seqOverride: seqOverride, commandName: commandName))
        drainWriteQueue()
    }

    private func startWriteLoop() {
        let timer = DispatchSource.makeTimerSource(queue: DispatchQueue.main)
        timer.schedule(deadline: .now() + 0.025, repeating: .milliseconds(25))
        timer.setEventHandler { [weak self] in
            self?.drainWriteQueue()
        }
        timer.resume()
        writeTimer = timer
    }

    private func drainWriteQueue() {
        guard isConnectedReady, let p = peripheral, let wChar = writeChar else { return }
        guard !writeQueue.isEmpty else { return }
        let now = Date()
        if now.timeIntervalSince(lastWriteTime) < writeSpacing {
            return
        }

        let item = writeQueue.removeFirst()
        let seq = item.seqOverride ?? nextSeq()
        let pkt = buildPacket(opcode: item.opcode, seq: seq, payload: item.payload)
        let frames = wrapFrames(packet: pkt)

        for frame in frames {
            p.writeValue(frame, for: wChar, type: .withoutResponse)
        }
        lastWriteTime = now

        // Track 0x04xx setters for multipoint lockout detection
        let msgType = UInt8((item.opcode >> 8) & 0xFF)
        if msgType == 0x04 {
            pendingSetters[seq] = PendingSetter(opcode: item.opcode, seq: seq, commandName: item.commandName, sentAt: now)
        }
    }

    private func sendImmediate(opcode: UInt16, payload: Data, commandName: String) {
        guard isConnectedReady, let p = peripheral, let wChar = writeChar else { return }
        let now = Date()
        let seq = nextSeq()
        let pkt = buildPacket(opcode: opcode, seq: seq, payload: payload)
        let frames = wrapFrames(packet: pkt)
        for frame in frames {
            p.writeValue(frame, for: wChar, type: .withoutResponse)
        }
        lastWriteTime = now
        let msgType = UInt8((opcode >> 8) & 0xFF)
        if msgType == 0x04 {
            pendingSetters[seq] = PendingSetter(opcode: opcode, seq: seq, commandName: commandName, sentAt: now)
        }
    }

    private func triggerAncGuardIfNeeded(reason: String) {
        guard let targetMode = lockedAncMode, targetMode != "off",
              let mask = ANC_MODES[targetMode] else { return }
        let now = Date()
        guard now.timeIntervalSince(lastAncGuardTime) >= 0.25 else { return }
        lastAncGuardTime = now
        sendImmediate(
            opcode: 0x0404,
            payload: Data([0x01, 0x01, UInt8(mask & 0xFF), UInt8((mask >> 8) & 0xFF)]),
            commandName: "anc_guard_\(reason)"
        )
    }

    private func startLockoutWatchdog() {
        let timer = DispatchSource.makeTimerSource(queue: DispatchQueue.main)
        timer.schedule(deadline: .now() + 0.5, repeating: .milliseconds(500))
        timer.setEventHandler { [weak self] in
            guard let self = self else { return }
            let now = Date()
            var expired: [UInt8] = []
            for (seq, pending) in self.pendingSetters {
                if now.timeIntervalSince(pending.sentAt) >= 2.5 {
                    expired.append(seq)
                    self.multipointLockout = true
                    emitJSON([
                        "type": "multipoint_lockout",
                        "opcode": String(format: "0x%04X", pending.opcode),
                        "seq": Int(pending.seq),
                        "command": pending.commandName,
                        "reason": "No 0x84xx ack received within 2.5s; phone app may hold control session"
                    ])
                }
            }
            for seq in expired {
                self.pendingSetters.removeValue(forKey: seq)
            }
        }
        timer.resume()
        lockoutTimer = timer
    }

    // MARK: - Incoming Data & Multi-frame Reassembly

    func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
        if let error = error {
            emitJSON(["type": "error", "message": "Notify read error: \(error.localizedDescription)"])
            return
        }
        guard characteristic.uuid == NOTIFY_CHAR_UUID, let data = characteristic.value, !data.isEmpty else { return }
        rxBuffer.append(data)
        processRxBuffer()
    }

    private func processRxBuffer() {
        while !rxBuffer.isEmpty {
            guard let sofIdx = rxBuffer.firstIndex(of: 0xAA) else {
                rxBuffer.removeAll()
                return
            }
            if sofIdx > 0 {
                rxBuffer.removeSubrange(0..<sofIdx)
            }
            guard let (bodyLen, bodyStart) = decodeLEB128(rxBuffer, offset: 1) else {
                return // wait for more bytes
            }
            let frameEnd = bodyStart + bodyLen
            if rxBuffer.count < frameEnd {
                return // wait for full frame
            }

            let body = rxBuffer.subdata(in: bodyStart..<frameEnd)
            rxBuffer.removeSubrange(0..<frameEnd)

            guard body.count >= 2 else { continue }
            let flags = body[0]
            // body[1] is reserved 0x00

            if flags == 0x00 {
                let pkt = body.subdata(in: 2..<body.count)
                handleCompletePacket(pkt)
            } else if flags == 0x01 {
                guard body.count >= 3 else { continue }
                fragBuffer = Data(body.subdata(in: 3..<body.count))
                inFragment = true
            } else if flags == 0x02 {
                guard inFragment, body.count >= 3 else { continue }
                fragBuffer.append(body.subdata(in: 3..<body.count))
            } else if flags == 0x03 {
                guard inFragment, body.count >= 3 else { continue }
                fragBuffer.append(body.subdata(in: 3..<body.count))
                let fullPkt = fragBuffer
                fragBuffer.removeAll()
                inFragment = false
                handleCompletePacket(fullPkt)
            }
        }
    }

    private func handleCompletePacket(_ pkt: Data) {
        guard pkt.count >= 5 else { return }
        let opcode = UInt16(pkt[0]) | (UInt16(pkt[1]) << 8)
        let seq = pkt[2]
        let payloadLen = Int(UInt16(pkt[3]) | (UInt16(pkt[4]) << 8))
        let actualEnd = min(pkt.count, 5 + payloadLen)
        let payload = pkt.subdata(in: 5..<actualEnd)

        let msgType = UInt8((opcode >> 8) & 0xFF)
        let opcodeHex = String(format: "0x%04X", opcode)

        switch msgType {
        case 0x81:
            handleGetterReply(opcode: opcode, opcodeHex: opcodeHex, seq: seq, payload: payload)
        case 0x84, 0x82, 0x8F:
            if msgType == 0x84 {
                pendingSetters.removeValue(forKey: seq)
                multipointLockout = false
            }
            let status = payload.first ?? 0xFF
            var out: [String: Any] = [
                "type": "ack",
                "opcode": opcodeHex,
                "seq": Int(seq),
                "status": Int(status),
                "ok": status == 0x00,
                "rawHex": hexString(payload)
            ]
            if opcode == 0x8F03, payload.count > 1 {
                let jsonSlice = payload.subdata(in: 1..<payload.count)
                if let text = String(data: jsonSlice, encoding: .utf8) {
                    out["json"] = text
                }
            } else if opcode == 0x8F00, payload.count >= 5 {
                let totalLen = UInt32(payload[1]) | (UInt32(payload[2]) << 8) | (UInt32(payload[3]) << 16) | (UInt32(payload[4]) << 24)
                out["totalLen"] = Int(totalLen)
            }
            emitJSON(out)
        case 0x02:
            handlePushNotification(opcode: opcode, opcodeHex: opcodeHex, seq: seq, payload: payload)
        case 0x05:
            handleDeviceRequest(opcode: opcode, opcodeHex: opcodeHex, seq: seq, payload: payload)
        case 0x0F:
            handleDebugStream(opcode: opcode, opcodeHex: opcodeHex, seq: seq, payload: payload)
        default:
            emitJSON([
                "type": "push",
                "opcode": opcodeHex,
                "seq": Int(seq),
                "rawHex": hexString(payload)
            ])
        }
    }

    // MARK: - Protocol Decoders

    private func handleGetterReply(opcode: UInt16, opcodeHex: String, seq: UInt8, payload: Data) {
        guard !payload.isEmpty else {
            emitJSON(["type": "telemetry", "opcode": opcodeHex, "seq": Int(seq), "status": -1, "rawHex": ""])
            return
        }
        let status = payload[0]
        let body = payload.subdata(in: 1..<payload.count)
        var decoded: [String: Any] = [:]

        if status == 0x00 {
            switch opcode {
            case 0x8105:
                if let fw = String(data: body, encoding: .ascii) {
                    decoded["fwVersion"] = fw.trimmingCharacters(in: .controlCharacters)
                }
            case 0x8106:
                decoded["battery"] = decodeBattery(body)
            case 0x8108:
                decoded["gestures"] = decodeGestures(body)
            case 0x8109:
                decoded["wear"] = decodeWear(body)
            case 0x810C:
                decoded["anc"] = decodeANC(body)
            case 0x810D:
                decoded["switches"] = decodeSwitches(body)
            case 0x810F:
                if let p = body.first {
                    let name = EQ_PRESETS.first(where: { $0.value == p })?.key ?? "unknown"
                    decoded["eqPreset"] = ["id": Int(p), "name": name]
                }
            case 0x8112:
                decoded["multipoint"] = decodeMultipoint(body)
            case 0x8114:
                if let c = body.first {
                    decoded["codec"] = ["id": Int(c), "name": CODEC_NAMES[c] ?? "unknown"]
                }
            case 0x8122:
                decoded["eqProfiles"] = decodeAllEQ(body)
            case 0x8124:
                if body.count >= 3 {
                    decoded["basswave"] = [
                        "min": Int(Int8(bitPattern: body[0])),
                        "max": Int(Int8(bitPattern: body[1])),
                        "level": Int(Int8(bitPattern: body[2]))
                    ]
                }
            case 0x8130:
                if let vol = body.first {
                    decoded["promptVolume"] = Int(vol)
                }
            case 0x8133:
                if let lvl = body.first {
                    decoded["tapLevel"] = Int(lvl)
                }
            default:
                break
            }
        }

        emitJSON([
            "type": "telemetry",
            "opcode": opcodeHex,
            "seq": Int(seq),
            "status": Int(status),
            "data": decoded,
            "rawHex": hexString(body)
        ])
    }

    private func handlePushNotification(opcode: UInt16, opcodeHex: String, seq: UInt8, payload: Data) {
        guard !payload.isEmpty else { return }
        let eventId = payload[0]
        let body = payload.subdata(in: 1..<payload.count)
        var decoded: [String: Any] = [:]

        switch eventId {
        case 0x01:
            decoded["battery"] = decodeBattery(body)
        case 0x02:
            let wear = decodeWear(body)
            decoded["wear"] = wear
            if let l = wear["left"] as? [String: Any], let r = wear["right"] as? [String: Any],
               let ls = l["state"] as? String, let rs = r["state"] as? String {
                if (ls == "out" && rs == "in_ear") || (rs == "out" && ls == "in_ear") {
                    triggerAncGuardIfNeeded(reason: "one_bud_out")
                }
            }
        case 0x03:
            if body.count >= 2 && body[0] == 0x01 {
                let ancDecoded = decodeANC(Data([1, 1]) + body.subdata(in: 1..<body.count))
                decoded["anc"] = ancDecoded
                if let targetMode = lockedAncMode, let pushedMode = ancDecoded["mode"] as? String, pushedMode != targetMode {
                    triggerAncGuardIfNeeded(reason: "anc_drift")
                }
            } else if lockedAncMode != nil {
                triggerAncGuardIfNeeded(reason: "anc_push")
            }
        case 0x04:
            if body.count >= 2 {
                decoded["fitTest"] = ["left": Int(body[0]), "right": Int(body[1])]
            }
        case 0x05:
            if let v = body.first {
                decoded["gameMode"] = (v != 0)
            }
        case 0x06:
            decoded["multipoint"] = decodeMultipoint(body)
        case 0xF2, 0xF4:
            // Ack buried-point telemetry / device history
            enqueue(opcode: 0x8204, payload: Data([0x00]), seqOverride: seq, commandName: "ack_0204")
            if eventId == 0xF4, let jsonStr = String(data: body, encoding: .utf8) {
                decoded["buriedTelemetry"] = jsonStr
            }
        default:
            break
        }

        emitJSON([
            "type": "push",
            "opcode": opcodeHex,
            "eventId": Int(eventId),
            "seq": Int(seq),
            "data": decoded,
            "rawHex": hexString(body)
        ])
    }

    private func handleDeviceRequest(opcode: UInt16, opcodeHex: String, seq: UInt8, payload: Data) {
        if opcode == 0x0500 {
            let nowSec = UInt32(Date().timeIntervalSince1970)
            var reply = Data([0x00])
            reply.append(UInt8(nowSec & 0xFF))
            reply.append(UInt8((nowSec >> 8) & 0xFF))
            reply.append(UInt8((nowSec >> 16) & 0xFF))
            reply.append(UInt8((nowSec >> 24) & 0xFF))
            enqueue(opcode: 0x8500, payload: reply, seqOverride: seq, commandName: "time_sync_reply")
        }
        emitJSON([
            "type": "push",
            "opcode": opcodeHex,
            "seq": Int(seq),
            "rawHex": hexString(payload)
        ])
    }

    private func handleDebugStream(opcode: UInt16, opcodeHex: String, seq: UInt8, payload: Data) {
        if opcode == 0x0F01 {
            debugDumpBytes += payload.count
            if debugDumpBytes >= 8192 {
                debugDumpBytes = 0
                enqueue(opcode: 0x8F01, payload: Data([0x00]), seqOverride: seq, commandName: "ack_0F01")
            }
        } else if opcode == 0x0F02 {
            debugDumpBytes = 0
        }
        emitJSON([
            "type": "push",
            "opcode": opcodeHex,
            "seq": Int(seq),
            "rawHex": hexString(payload)
        ])
    }

    private func decodeBattery(_ body: Data) -> [String: Any] {
        guard !body.isEmpty else { return [:] }
        let count = Int(body[0])
        var res: [String: Any] = [:]
        var idx = 1
        for _ in 0..<count {
            guard idx + 1 < body.count else { break }
            let slot = body[idx]
            let val = body[idx + 1]
            idx += 2
            let level = Int(val & 0x7F)
            let charging = (val & 0x80) != 0
            let info: [String: Any] = ["level": level, "charging": charging]
            switch slot {
            case 1: res["left"] = info
            case 2: res["right"] = info
            case 3: res["case"] = info
            default: break
            }
        }
        return res
    }

    private func decodeWear(_ body: Data) -> [String: Any] {
        guard !body.isEmpty else { return [:] }
        let count = Int(body[0])
        var res: [String: Any] = [:]
        var idx = 1
        func stateName(_ s: UInt8) -> String {
            switch s {
            case 0x04: return "in_case"
            case 0x05: return "out"
            case 0x07: return "in_ear"
            default: return "unknown"
            }
        }
        for _ in 0..<count {
            guard idx + 1 < body.count else { break }
            let slot = body[idx]
            let flags = body[idx + 1]
            idx += 2
            let info: [String: Any] = ["raw": Int(flags), "state": stateName(flags)]
            if slot == 1 { res["left"] = info }
            else if slot == 2 { res["right"] = info }
        }
        return res
    }

    private func decodeANC(_ body: Data) -> [String: Any] {
        // [count=1][0x01][mask u16le]
        guard body.count >= 4 else { return [:] }
        let mask = UInt16(body[2]) | (UInt16(body[3]) << 8)
        let baseMask = mask & 0xFFFE
        let mode = ANC_MODES.first(where: { $0.value == mask || $0.value == baseMask })?.key ?? String(format: "0x%04X", mask)
        return ["mask": Int(mask), "mode": mode]
    }

    private func decodeSwitches(_ body: Data) -> [String: Any] {
        guard !body.isEmpty else { return [:] }
        let count = Int(body[0])
        var res: [String: Bool] = [:]
        var idx = 1
        for _ in 0..<count {
            guard idx + 1 < body.count else { break }
            let fid = body[idx]
            let val = body[idx + 1] != 0
            idx += 2
            let key = FEATURE_NAMES.first(where: { $0.value == fid })?.key ?? String(format: "0x%02X", fid)
            res[key] = val
        }
        return res
    }

    private func decodeGestures(_ body: Data) -> [[String: Int]] {
        guard !body.isEmpty else { return [] }
        let count = Int(body[0])
        var list: [[String: Int]] = []
        var idx = 1
        for _ in 0..<count {
            guard idx + 3 < body.count else { break }
            list.append([
                "side": Int(body[idx]),
                "context": Int(body[idx + 1]),
                "action": Int(body[idx + 2]),
                "function": Int(body[idx + 3])
            ])
            idx += 4
        }
        return list
    }

    private func decodeMultipoint(_ body: Data) -> [[String: Any]] {
        guard !body.isEmpty else { return [] }
        let count = Int(body[0])
        var list: [[String: Any]] = []
        var idx = 1
        for _ in 0..<count {
            guard idx + 7 <= body.count else { break }
            let addrBytes = body.subdata(in: idx..<(idx + 6))
            let addr = addrBytes.map { String(format: "%02X", $0) }.joined(separator: ":")
            let entryLen = Int(body[idx + 6])
            let entryStart = idx + 7
            let entryEnd = entryStart + entryLen
            guard entryEnd <= body.count, entryLen >= 3 else { break }
            let state = Int(body[entryStart])
            let flags = Int(body[entryStart + 1])
            let nameLen = Int(body[entryStart + 2])
            let nameStart = entryStart + 3
            let nameEnd = min(entryEnd, nameStart + nameLen)
            let name = String(data: body.subdata(in: nameStart..<nameEnd), encoding: .utf8) ?? ""
            list.append(["addr": addr, "state": state, "flags": flags, "name": name])
            idx = entryEnd
        }
        return list
    }

    private func decodeAllEQ(_ body: Data) -> [[String: Any]] {
        guard !body.isEmpty else { return [] }
        let count = Int(body[0])
        var list: [[String: Any]] = []
        var idx = 1
        for _ in 0..<count {
            guard idx + 5 <= body.count else { break }
            let isSelected = body[idx] != 0
            let minVal = Int(Int8(bitPattern: body[idx + 1]))
            let maxVal = Int(Int8(bitPattern: body[idx + 2]))
            let eqId = Int(body[idx + 3])
            let nameLen = Int(body[idx + 4])
            idx += 5
            guard idx + nameLen + 1 <= body.count else { break }
            let name = String(data: body.subdata(in: idx..<(idx + nameLen)), encoding: .utf8) ?? ""
            idx += nameLen
            let nBands = Int(body[idx])
            idx += 1
            var bands: [[String: Int]] = []
            for _ in 0..<nBands {
                guard idx + 3 <= body.count else { break }
                let freq = Int(UInt16(body[idx]) | (UInt16(body[idx + 1]) << 8))
                let gain = Int(Int8(bitPattern: body[idx + 2]))
                bands.append(["freq": freq, "gain": gain])
                idx += 3
            }
            list.append([
                "isSelected": isSelected,
                "min": minVal,
                "max": maxVal,
                "eqId": eqId,
                "name": name,
                "bands": bands
            ])
        }
        return list
    }

    // MARK: - High-level Commands

    func registerNotifications() {
        var payload = Data([UInt8(REGISTER_EVENT_IDS.count)])
        payload.append(contentsOf: REGISTER_EVENT_IDS)
        enqueue(opcode: 0x0205, payload: payload, commandName: "register_notifications")
    }

    func pollAll() {
        enqueue(opcode: 0x0105, commandName: "poll_fw")
        enqueue(opcode: 0x0106, commandName: "poll_battery")
        enqueue(opcode: 0x0108, commandName: "poll_gestures")
        enqueue(opcode: 0x0109, commandName: "poll_wear")
        enqueue(opcode: 0x010C, payload: Data([0x01, 0x01]), commandName: "poll_anc")

        var swPayload = Data([UInt8(POLL_SWITCH_IDS.count)])
        swPayload.append(contentsOf: POLL_SWITCH_IDS)
        enqueue(opcode: 0x010D, payload: swPayload, commandName: "poll_switches")

        enqueue(opcode: 0x010F, commandName: "poll_eq_preset")
        enqueue(opcode: 0x0112, commandName: "poll_multipoint")
        enqueue(opcode: 0x0114, commandName: "poll_codec")
        enqueue(opcode: 0x0122, commandName: "poll_all_eq")
        enqueue(opcode: 0x0124, commandName: "poll_basswave")
        enqueue(opcode: 0x0130, commandName: "poll_prompt_volume")
        enqueue(opcode: 0x0133, commandName: "poll_tap_level")
    }

    func pollKey(_ key: String) {
        switch key.lowercased() {
        case "anc":
            enqueue(opcode: 0x010C, payload: Data([0x01, 0x01]), commandName: "poll_anc")
        case "eq":
            enqueue(opcode: 0x010F, commandName: "poll_eq_preset")
        case "custom_eq":
            enqueue(opcode: 0x0122, commandName: "poll_all_eq")
        case "basswave":
            enqueue(opcode: 0x0124, commandName: "poll_basswave")
        case "switches":
            var swPayload = Data([UInt8(POLL_SWITCH_IDS.count)])
            swPayload.append(contentsOf: POLL_SWITCH_IDS)
            enqueue(opcode: 0x010D, payload: swPayload, commandName: "poll_switches")
        case "gestures":
            enqueue(opcode: 0x0108, commandName: "poll_gestures")
        case "prompt_volume":
            enqueue(opcode: 0x0130, commandName: "poll_prompt_volume")
        case "battery":
            enqueue(opcode: 0x0106, commandName: "poll_battery")
        case "wear":
            enqueue(opcode: 0x0109, commandName: "poll_wear")
        case "fw":
            enqueue(opcode: 0x0105, commandName: "poll_fw")
        case "codec":
            enqueue(opcode: 0x0114, commandName: "poll_codec")
        case "multipoint":
            enqueue(opcode: 0x0112, commandName: "poll_multipoint")
        case "tap_level":
            enqueue(opcode: 0x0133, commandName: "poll_tap_level")
        default:
            emitJSON(["type": "error", "command": "poll_key", "message": "Unknown poll key: \(key)"])
        }
    }

    func handleCommand(_ json: [String: Any]) {
        guard let cmd = json["cmd"] as? String else {
            emitJSON(["type": "error", "message": "Missing cmd field"])
            return
        }

        switch cmd {
        case "status":
            emitJSON([
                "type": "status",
                "connected": isConnectedReady,
                "bleState": bleStateName(central.state),
                "peripheralName": peripheral?.name as Any,
                "peripheralId": peripheral?.identifier.uuidString as Any,
                "multipointLockout": multipointLockout
            ])
        case "reconnect", "scan":
            connectOrScan()
        case "poll_all":
            pollAll()
        case "poll_key":
            guard let key = json["key"] as? String, !key.isEmpty else {
                emitJSON(["type": "error", "command": "poll_key", "message": "Missing key field"])
                return
            }
            pollKey(key)
        case "anc":
            var mask: UInt16?
            if let mode = json["mode"] as? String {
                mask = ANC_MODES[mode.lowercased()]
            } else if let m = json["mask"] as? Int {
                mask = UInt16(clamping: m)
            }
            guard let finalMask = mask else {
                emitJSON(["type": "error", "command": "anc", "message": "Invalid ANC mode"])
                return
            }
            enqueue(opcode: 0x0404, payload: Data([0x01, 0x01, UInt8(finalMask & 0xFF), UInt8((finalMask >> 8) & 0xFF)]), commandName: "anc")
        case "set_anc_guard":
            if let mode = json["mode"] as? String, !mode.isEmpty, ANC_MODES[mode.lowercased()] != nil {
                lockedAncMode = mode.lowercased()
            } else {
                lockedAncMode = nil
            }
            emitJSON(["type": "anc_guard", "mode": lockedAncMode as Any])
        case "eq_preset":
            var preset: UInt8?
            if let name = json["preset"] as? String {
                preset = EQ_PRESETS[name.lowercased()]
            } else if let p = json["preset"] as? Int {
                preset = UInt8(clamping: p)
            }
            guard let finalPreset = preset else {
                emitJSON(["type": "error", "command": "eq_preset", "message": "Invalid EQ preset"])
                return
            }
            enqueue(opcode: 0x0406, payload: Data([finalPreset]), commandName: "eq_preset")
        case "custom_eq":
            let isSelected = UInt8((json["isSelected"] as? Int) ?? 1)
            let minGain = Int8(clamping: (json["min"] as? Int) ?? -6)
            let maxGain = Int8(clamping: (json["max"] as? Int) ?? 6)
            let eqId = UInt8((json["eqId"] as? Int) ?? 4)
            let name = (json["name"] as? String) ?? "Custom"
            let nameData = Data(name.utf8)

            var bandPairs: [(UInt16, Int8)] = []
            if let bands = json["bands"] as? [[String: Any]] {
                for b in bands {
                    if let f = b["freq"] as? Int, let g = b["gain"] as? Int {
                        bandPairs.append((UInt16(clamping: f), Int8(clamping: max(-6, min(6, g)))))
                    }
                }
            } else if let gains = json["gains"] as? [Int] {
                let defaultFreqs: [UInt16] = [62, 250, 1000, 4000, 8000, 16000]
                for (i, g) in gains.prefix(defaultFreqs.count).enumerated() {
                    bandPairs.append((defaultFreqs[i], Int8(clamping: max(-6, min(6, g)))))
                }
            }

            var payload = Data([isSelected, UInt8(bitPattern: minGain), UInt8(bitPattern: maxGain), eqId, UInt8(nameData.count)])
            payload.append(nameData)
            payload.append(UInt8(bandPairs.count))
            for (freq, gain) in bandPairs {
                payload.append(UInt8(freq & 0xFF))
                payload.append(UInt8((freq >> 8) & 0xFF))
                payload.append(UInt8(bitPattern: gain))
            }
            enqueue(opcode: 0x0418, payload: payload, commandName: "custom_eq")
        case "basswave":
            let minVal = Int8(clamping: (json["min"] as? Int) ?? -5)
            let maxVal = Int8(clamping: (json["max"] as? Int) ?? 5)
            let level = Int8(clamping: (json["level"] as? Int) ?? 0)
            enqueue(opcode: 0x041B, payload: Data([UInt8(bitPattern: minVal), UInt8(bitPattern: maxVal), UInt8(bitPattern: level)]), commandName: "basswave")
        case "switch":
            var fid: UInt8?
            if let idNum = json["featureId"] as? Int {
                fid = UInt8(clamping: idNum)
            } else if let name = json["featureId"] as? String {
                fid = FEATURE_NAMES[name.lowercased()]
            } else if let name = json["feature"] as? String {
                fid = FEATURE_NAMES[name.lowercased()]
            }
            guard let finalFid = fid, let enabled = json["enabled"] as? Bool else {
                emitJSON(["type": "error", "command": "switch", "message": "Missing featureId or enabled"])
                return
            }
            enqueue(opcode: 0x0403, payload: Data([finalFid, enabled ? 1 : 0]), commandName: "switch")
        case "gesture":
            var items: [[String: Any]] = []
            if let arr = json["items"] as? [[String: Any]] {
                items = arr
            } else {
                items = [json]
            }
            var payload = Data([UInt8(items.count)])
            for it in items {
                let side = UInt8((it["side"] as? Int) ?? 1)
                let ctx = UInt8((it["context"] as? Int) ?? (it["button"] as? Int) ?? 1)
                let act = UInt8((it["action"] as? Int) ?? (it["gesture"] as? Int) ?? 1)
                let fn = UInt8((it["function"] as? Int) ?? 0)
                payload.append(contentsOf: [side, ctx, act, fn])
            }
            enqueue(opcode: 0x0401, payload: payload, commandName: "gesture")
        case "prompt_volume":
            let vol = UInt8(clamping: (json["volume"] as? Int) ?? 50)
            enqueue(opcode: 0x0427, payload: Data([vol]), commandName: "prompt_volume")
        case "find":
            if let slots = json["slots"] as? [Int] {
                var payload = Data([UInt8(slots.count)])
                payload.append(contentsOf: slots.map { UInt8(clamping: $0) })
                enqueue(opcode: 0x0400, payload: payload, commandName: "find")
            } else {
                let enabled = (json["enabled"] as? Bool) ?? true
                enqueue(opcode: 0x0400, payload: Data([enabled ? 1 : 0]), commandName: "find")
            }
        case "fit_test":
            let action = UInt8((json["action"] as? Int) ?? (((json["enabled"] as? Bool) ?? true) ? 1 : 0))
            enqueue(opcode: 0x0405, payload: Data([action]), commandName: "fit_test")
        case "multipoint_op":
            let op = UInt8((json["op"] as? Int) ?? 0)
            var addrBytes = Data()
            if let addrStr = json["addr"] as? String {
                let clean = addrStr.replacingOccurrences(of: ":", with: "").replacingOccurrences(of: "-", with: "")
                if let d = dataFromHex(clean), d.count == 6 {
                    addrBytes = d
                }
            } else if let arr = json["addr"] as? [Int], arr.count == 6 {
                addrBytes = Data(arr.map { UInt8(clamping: $0) })
            }
            guard addrBytes.count == 6 else {
                emitJSON(["type": "error", "command": "multipoint_op", "message": "Invalid 6-byte addr"])
                return
            }
            var payload = Data([op])
            payload.append(addrBytes)
            enqueue(opcode: 0x0429, payload: payload, commandName: "multipoint_op")
        case "diagnostic":
            var payloadData: Data?
            if let rawStr = json["json"] as? String {
                payloadData = Data(rawStr.utf8)
            } else if let obj = json["payload"], JSONSerialization.isValidJSONObject(obj),
                      let d = try? JSONSerialization.data(withJSONObject: obj, options: []) {
                payloadData = d
            }
            guard let finalData = payloadData else {
                emitJSON(["type": "error", "command": "diagnostic", "message": "Missing json or payload"])
                return
            }
            enqueue(opcode: 0x0F03, payload: finalData, commandName: "diagnostic")
        case "debug_dump":
            let enabled = (json["enabled"] as? Bool) ?? true
            enqueue(opcode: 0x0F00, payload: Data([enabled ? 1 : 0]), commandName: "debug_dump")
        case "raw":
            var opcodeOpt: UInt16?
            if let opInt = json["opcode"] as? Int {
                opcodeOpt = UInt16(clamping: opInt)
            } else if let opStr = json["opcode"] as? String {
                let clean = opStr.replacingOccurrences(of: "0x", with: "")
                if let val = UInt16(clean, radix: 16) {
                    opcodeOpt = val
                }
            }
            guard let opcode = opcodeOpt else {
                emitJSON(["type": "error", "command": "raw", "message": "Invalid opcode"])
                return
            }
            var payload = Data()
            if let hex = json["payloadHex"] as? String, let d = dataFromHex(hex) {
                payload = d
            } else if let arr = json["payload"] as? [Int] {
                payload = Data(arr.map { UInt8(clamping: $0) })
            }
            enqueue(opcode: opcode, payload: payload, commandName: "raw")
        default:
            emitJSON(["type": "error", "command": cmd, "message": "Unknown command"])
        }
    }
}

let daemon = BudsBLEDaemon()

DispatchQueue.global(qos: .userInitiated).async {
    while let line = readLine() {
        let trimmed = line.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty { continue }
        guard let data = trimmed.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data, options: []) as? [String: Any] else {
            emitJSON(["type": "error", "message": "Invalid JSON line"])
            continue
        }
        DispatchQueue.main.async {
            daemon.handleCommand(obj)
        }
    }
    DispatchQueue.main.async {
        exit(0)
    }
}

RunLoop.main.run()
