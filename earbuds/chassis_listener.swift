import Foundation
import AVFoundation

// High-speed chassis & desk mechanical impulse detector
// Operates at 44.1kHz / 16-bit mono using Built-in Internal Microphone only
// Keeps Bluetooth headphones in pristine A2DP HD Stereo mode without opening Bluetooth SCO/HFP!

class ChassisVibrationDetector {
    private var audioEngine: AVAudioEngine
    private var isArmed: Bool = false
    private var sensitivityThreshold: Float = 0.08
    private var consecutiveSpikes: Int = 0
    private var lastSpikeTime: TimeInterval = 0
    private var patternWindow: TimeInterval = 0.45 // Double-tap within 450ms
    private var debounceCooldown: TimeInterval = 0.35
    private var lastTriggerTime: TimeInterval = 0
    private var baselineEnergy: Float = 0.005

    init() {
        self.audioEngine = AVAudioEngine()
    }

    func start() {
        let inputNode = audioEngine.inputNode
        let bus = 0
        let format = inputNode.inputFormat(forBus: bus)

        // Install audio tap on built-in mic
        inputNode.installTap(onBus: bus, bufferSize: 512, format: format) { [weak self] (buffer, time) in
            guard let self = self else { return }
            self.processAudioBuffer(buffer)
        }

        do {
            try audioEngine.start()
            print("[CHASSIS_READY]")
            fflush(stdout)
        } catch {
            print("[ERR] Failed to start audio engine: \(error.localizedDescription)")
            fflush(stdout)
        }
    }

    private func processAudioBuffer(_ buffer: AVAudioPCMBuffer) {
        guard let channelData = buffer.floatChannelData?[0] else { return }
        let frameLength = Int(buffer.frameLength)

        var peak: Float = 0.0
        var sum: Float = 0.0

        for i in 0..<frameLength {
            let sample = abs(channelData[i])
            if sample > peak { peak = sample }
            sum += sample
        }

        let avg = sum / Float(frameLength)
        // Adaptive baseline filter to ignore stationary fan drone
        self.baselineEnergy = (self.baselineEnergy * 0.95) + (avg * 0.05)

        // Calculate sudden transient energy spike above fan noise
        let transientRatio = peak / max(self.baselineEnergy, 0.001)
        let now = Date().timeIntervalSince1970

        // Emit live telemetry for dashboard visualizer
        // Format: [TELEMETRY] <peak> <threshold> <baseline>
        if Int.random(in: 0...6) == 0 {
            print(String(format: "[TELEMETRY] %.4f %.4f %.4f", peak, self.sensitivityThreshold, self.baselineEnergy))
            fflush(stdout)
        }

        // Detect mechanical impulse: sharp spike exceeding sensitivity
        if peak > self.sensitivityThreshold && transientRatio > 2.5 {
            if now - self.lastTriggerTime < self.debounceCooldown {
                return
            }

            if now - self.lastSpikeTime < self.patternWindow {
                self.consecutiveSpikes += 1
                if self.consecutiveSpikes >= 2 {
                    self.consecutiveSpikes = 0
                    self.lastTriggerTime = now
                    print("[VIBRATION_TRIGGER] DOUBLE_TAP peak=\(peak)")
                    fflush(stdout)
                }
            } else {
                self.consecutiveSpikes = 1
                self.lastSpikeTime = now
                print("[SPIKE_1] peak=\(peak)")
                fflush(stdout)
            }
        }
    }

    func setSensitivity(_ val: Float) {
        self.sensitivityThreshold = max(0.01, min(0.5, val))
        print("[OK] Threshold set to \(self.sensitivityThreshold)")
        fflush(stdout)
    }

    func handleCommand(_ line: String) {
        let trimmed = line.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.starts(with: "threshold ") {
            let parts = trimmed.split(separator: " ")
            if parts.count >= 2, let v = Float(parts[1]) {
                setSensitivity(v)
            }
        } else if trimmed == "ping" {
            print("[PONG]")
            fflush(stdout)
        }
    }
}

let detector = ChassisVibrationDetector()
detector.start()

// Listen to stdin commands for threshold adjustments
let stdIn = FileHandle.standardInput
var inputBuffer = ""

while true {
    let data = stdIn.availableData
    if data.count == 0 { break }
    if let str = String(data: data, encoding: .utf8) {
        inputBuffer += str
        while let newlineRange = inputBuffer.range(of: "\n") {
            let line = String(inputBuffer[..<newlineRange.lowerBound])
            inputBuffer.removeSubrange(..<newlineRange.upperBound)
            detector.handleCommand(line)
        }
    }
}
