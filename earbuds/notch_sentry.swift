import Foundation
import CoreGraphics
import AppKit

// Trackpad Bezel/Notch Flick & Throw Sentry
// Zero Audio Tampering | 0.0% CPU (Interrupt-driven CGEventTap) | Passive Event Loop

class NotchSentry {
    private var lastY: CGFloat = 500.0
    private var lastTime: TimeInterval = 0
    private var cooldown: TimeInterval = 0.8
    private var lastTriggerTime: TimeInterval = 0
    private var minVelocity: CGFloat = 1200.0 // Points per second upward velocity
    private var triggerMode: String = "notch" // "notch" (center notch only) or "edge" (entire top bar)
    
    init() {
        self.lastTime = Date().timeIntervalSince1970
    }

    private func activeDisplayBounds(for point: CGPoint) -> CGRect {
        var displayID: CGDirectDisplayID = 0
        var count: UInt32 = 0
        if CGGetDisplaysWithPoint(point, 1, &displayID, &count) == .success, count > 0 {
            return CGDisplayBounds(displayID)
        }
        // Fallback to primary display bounds in Quartz coordinates, or NSScreen.main
        let mainID = CGMainDisplayID()
        let mainBounds = CGDisplayBounds(mainID)
        if mainBounds.width > 0 && mainBounds.height > 0 {
            return mainBounds
        }
        return NSScreen.main?.frame ?? CGRect(x: 0, y: 0, width: 1710, height: 1112)
    }
    
    func setMode(_ mode: String) {
        self.triggerMode = mode
        print("[OK] Notch mode set to: \(mode)")
        fflush(stdout)
    }

    func setVelocity(_ vel: CGFloat) {
        self.minVelocity = max(400.0, vel)
        print("[OK] Velocity threshold set to: \(self.minVelocity)")
        fflush(stdout)
    }
    
    func handleEvent(loc: CGPoint) {
        let now = Date().timeIntervalSince1970
        let dt = now - self.lastTime
        
        // Calculate upward velocity: dy = (lastY - loc.y) / dt
        // In macOS CG coordinates, y = 0 is top of primary screen
        var upwardVelocity: CGFloat = 0.0
        if dt > 0 && dt < 0.25 {
            let dy = self.lastY - loc.y // positive when moving upwards
            if dy > 0 {
                upwardVelocity = dy / CGFloat(dt)
            }
        }
        
        self.lastY = loc.y
        self.lastTime = now

        let bounds = activeDisplayBounds(for: loc)
        
        // Top boundary reached (within top 4 pixels of active display)
        if loc.y <= bounds.minY + 4.0 {
            if now - self.lastTriggerTime < self.cooldown {
                return
            }
            
            // Check notch X bounds: center 260 points (default MacBook notch)
            let notchWidth: CGFloat = 260.0
            let notchLeft = bounds.minX + (bounds.width - notchWidth) / 2.0
            let notchRight = notchLeft + notchWidth
            let inNotch = (loc.x >= notchLeft && loc.x <= notchRight)
            
            let qualifiesByZone = (self.triggerMode == "edge") || inNotch
            let qualifiesByVelocity = upwardVelocity >= self.minVelocity
            
            if qualifiesByZone && qualifiesByVelocity {
                self.lastTriggerTime = now
                print("[NOTCH_TRIGGER] x=\(Int(loc.x)) y=\(Int(loc.y)) vel=\(Int(upwardVelocity)) mode=\(self.triggerMode)")
                fflush(stdout)
            }
        }
    }
}

let sentry = NotchSentry()

// Listen for stdin configuration commands
DispatchQueue.global(qos: .userInitiated).async {
    let handle = FileHandle.standardInput
    while true {
        let data = handle.availableData
        if data.isEmpty { break }
        if let line = String(data: data, encoding: .utf8) {
            for sub in line.split(separator: "\n") {
                let trimmed = sub.trimmingCharacters(in: .whitespacesAndNewlines)
                if trimmed.starts(with: "mode ") {
                    let parts = trimmed.split(separator: " ")
                    if parts.count >= 2 {
                        sentry.setMode(String(parts[1]))
                    }
                } else if trimmed.starts(with: "velocity ") {
                    let parts = trimmed.split(separator: " ")
                    if parts.count >= 2, let v = Double(parts[1]) {
                        sentry.setVelocity(CGFloat(v))
                    }
                } else if trimmed == "ping" {
                    print("[PONG]")
                    fflush(stdout)
                }
            }
        }
    }
}

let eventMask = (1 << CGEventType.mouseMoved.rawValue) | (1 << CGEventType.leftMouseDragged.rawValue)

guard let eventTap = CGEvent.tapCreate(
    tap: .cghidEventTap,
    place: .headInsertEventTap,
    options: .listenOnly,
    eventsOfInterest: CGEventMask(eventMask),
    callback: { (proxy, type, event, refcon) -> Unmanaged<CGEvent>? in
        let loc = event.location
        sentry.handleEvent(loc: loc)
        return Unmanaged.passUnretained(event)
    },
    userInfo: nil
) else {
    print("[ERR] Failed to create CGEventTap")
    fflush(stdout)
    exit(1)
}

let runLoopSource = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, eventTap, 0)
CFRunLoopAddSource(CFRunLoopGetCurrent(), runLoopSource, .commonModes)
CGEvent.tapEnable(tap: eventTap, enable: true)

print("[NOTCH_SENTRY_ARMED]")
fflush(stdout)
CFRunLoopRun()
