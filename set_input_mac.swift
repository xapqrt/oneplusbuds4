import Foundation
import CoreAudio

var propertyAddress = AudioObjectPropertyAddress(
    mSelector: kAudioHardwarePropertyDefaultInputDevice,
    mScope: kAudioObjectPropertyScopeGlobal,
    mElement: kAudioObjectPropertyElementMain
)

var deviceListAddress = AudioObjectPropertyAddress(
    mSelector: kAudioHardwarePropertyDevices,
    mScope: kAudioObjectPropertyScopeGlobal,
    mElement: kAudioObjectPropertyElementMain
)

var propsize: UInt32 = 0
var status = AudioObjectGetPropertyDataSize(AudioObjectID(kAudioObjectSystemObject), &deviceListAddress, 0, nil, &propsize)
let deviceCount = Int(propsize / UInt32(MemoryLayout<AudioDeviceID>.size))
var devices = [AudioDeviceID](repeating: 0, count: deviceCount)
status = AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &deviceListAddress, 0, nil, &propsize, &devices)

for device in devices {
    var nameAddress = AudioObjectPropertyAddress(
        mSelector: kAudioDevicePropertyDeviceNameCFString,
        mScope: kAudioObjectPropertyScopeGlobal,
        mElement: kAudioObjectPropertyElementMain
    )
    var nameCF: CFString = "" as CFString
    var nameSize = UInt32(MemoryLayout<CFString>.size)
    AudioObjectGetPropertyData(device, &nameAddress, 0, nil, &nameSize, &nameCF)
    let name = nameCF as String
    print("Device: \(device) - \(name)")

    if name.contains("MacBook") || name.contains("Built-in") || name.contains("Internal") {
        // Check if it has input streams
        var streamAddress = AudioObjectPropertyAddress(
            mSelector: kAudioDevicePropertyStreams,
            mScope: kAudioDevicePropertyScopeInput,
            mElement: kAudioObjectPropertyElementMain
        )
        var streamSize: UInt32 = 0
        AudioObjectGetPropertyDataSize(device, &streamAddress, 0, nil, &streamSize)
        if streamSize > 0 {
            var targetDevice = device
            let setStatus = AudioObjectSetPropertyData(
                AudioObjectID(kAudioObjectSystemObject),
                &propertyAddress,
                0,
                nil,
                UInt32(MemoryLayout<AudioDeviceID>.size),
                &targetDevice
            )
            print("Switched default input device to: \(name), status: \(setStatus)")
            break
        }
    }
}
