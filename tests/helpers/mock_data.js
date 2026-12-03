/**
 * Mac Guardian Pro — Mock Data & Boundary Test Fixtures
 * Authoritative schemas and boundary fixtures derived from PROJECT.md & server.js.
 */

export const mockCleanSystemStats = {
  ram: {
    usedGb: '6.5',
    freeGb: '5.5',
    totalGb: '12.0',
    percent: 54,
    swapUsedMb: 0,
    appMemoryGb: '4.2',
    wiredGb: '2.0',
    compressedGb: '0.3',
  },
  disk: {
    free: '55Gi',
    used: '135Gi',
    capacity: '71%',
  },
  cpu: {
    load1: '1.25',
    load5: '1.10',
    load15: '0.95',
    cores: 10,
  },
  battery: {
    percent: 85,
    state: 'discharging',
    remaining: '8:30 remaining',
    cycles: 122,
    health: '100%',
    condition: 'Normal',
  },
  m4Telemetry: {
    chipBrand: 'Apple M4',
    totalCores: 10,
    pCores: 4,
    eCores: 6,
    tempC: '30.6',
    voltV: '12.52',
    watts: '25.6',
    thermalState: 'Nominal',
    cycles: 122,
    health: '100%',
    designCapacity: 4629,
    rawMaxCapacity: 4659,
  },
  onePlusBuds: {
    deviceName: 'OnePlus Buds 4',
    battery: 50,
    connected: true,
    rssi: -48,
    bitrate: 224,
    codec: 'AAC-LC',
    snr: 53,
    jitter: 150,
    retx: 0,
    timestamp: '11:00:00 PM',
  },
  clipboard: {
    isSensitive: false,
    type: 'Clean / Plaintext',
    length: 14,
    preview: 'Mac Guardian Pro',
    clean: true,
  },
  devPorts: [
    {
      command: 'node',
      pid: '38900',
      user: 'xapqrt',
      port: 3334,
      address: '*:3334',
      isCurrentServer: true,
    },
    {
      command: 'rapportd',
      pid: '520',
      user: 'xapqrt',
      port: 62176,
      address: '*:62176',
      isCurrentServer: false,
    },
  ],
  micMuted: false,
  network: {
    localIp: '192.168.1.10',
    pingMs: '12',
  },
  specs: {
    chip: 'Apple M4',
    model: 'Mac16,12',
    osVersion: 'macOS 15.3',
    cores: 10,
    totalRamGb: '12',
  },
  topProcesses: [
    { pid: '1', name: 'launchd', cpu: 0.1, mem: 0.2, rssMb: 45, isApple: true },
    { pid: '38900', name: 'node', cpu: 1.5, mem: 1.2, rssMb: 120, isSafeToKill: false },
    { pid: '450', name: 'WindowServer', cpu: 4.8, mem: 2.1, rssMb: 280, isApple: true },
  ],
  listeningPorts: [
    { name: 'node', pid: '38900', port: '3334' },
    { name: 'rapportd', pid: '520', port: '62176' },
  ],
  apfsSnapshots: [
    'com.apple.TimeMachine.2026-09-04-120000.local',
    'com.apple.TimeMachine.2026-09-04-160000.local',
  ],
};

export const mockExtremeSystemStats = {
  ...mockCleanSystemStats,
  m4Telemetry: {
    ...mockCleanSystemStats.m4Telemetry,
    watts: '95.4',
    tempC: '98.5',
    thermalState: 'Critical Throttling',
  },
  battery: {
    ...mockCleanSystemStats.battery,
    percent: 2,
    state: 'critical',
    remaining: '0:04 remaining',
  },
  clipboard: {
    isSensitive: true,
    type: 'Leaked API Token',
    length: 51,
    preview: 'sk-proj-9999888877776666555544443333222211110000aaaa',
    clean: false,
  },
  devPorts: [],
  listeningPorts: [],
};

export const mock128BlockAPFSAllocation = Array.from({ length: 128 }, (_, index) => {
  if (index === 0) return { id: 0, type: 'SUPERBLOCK', label: 'Container Superblock', locked: true };
  if (index === 1 || index === 2) return { id: index, type: 'SPACEMAN', label: 'Space Manager & Free Queue', locked: true };
  if (index >= 3 && index <= 5) return { id: index, type: 'OMAP', label: 'Object Map B-Tree', locked: true };
  if (index >= 6 && index <= 15) return { id: index, type: 'SNAPSHOT', label: 'Snapshot CoW Extent', locked: false };
  if (index >= 16 && index <= 80) return { id: index, type: 'DATA', label: 'Allocated Inode Data Block', locked: false };
  return { id: index, type: 'FREE', label: 'Unallocated NAND Extent', locked: false };
});

export const mock16ZoneThermalMatrix = [
  { zone: 0, name: 'P-Core 0-1', tempC: 42.1, maxTempC: 105 },
  { zone: 1, name: 'P-Core 2-3', tempC: 44.5, maxTempC: 105 },
  { zone: 2, name: 'E-Core 0-2', tempC: 38.0, maxTempC: 105 },
  { zone: 3, name: 'E-Core 3-5', tempC: 37.8, maxTempC: 105 },
  { zone: 4, name: 'GPU Cluster 1', tempC: 41.2, maxTempC: 105 },
  { zone: 5, name: 'GPU Cluster 2', tempC: 41.8, maxTempC: 105 },
  { zone: 6, name: 'GPU Cluster 3', tempC: 42.0, maxTempC: 105 },
  { zone: 7, name: 'GPU Cluster 4', tempC: 42.6, maxTempC: 105 },
  { zone: 8, name: 'Neural Engine', tempC: 36.4, maxTempC: 105 },
  { zone: 9, name: 'DRAM Controller L', tempC: 35.1, maxTempC: 95 },
  { zone: 10, name: 'DRAM Controller R', tempC: 35.4, maxTempC: 95 },
  { zone: 11, name: 'Media Engine Pro', tempC: 36.0, maxTempC: 100 },
  { zone: 12, name: 'Secure Enclave', tempC: 34.8, maxTempC: 95 },
  { zone: 13, name: 'Thunderbolt PHY', tempC: 39.2, maxTempC: 95 },
  { zone: 14, name: 'System Fabric', tempC: 37.9, maxTempC: 100 },
  { zone: 15, name: 'Display Engine', tempC: 36.2, maxTempC: 95 },
];
