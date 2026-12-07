import React, { useState, useEffect } from 'react';
import {
  Headphones,
  ShieldAlert,
  RotateCcw,
  Volume2,
  Radio,
  Smartphone,
  Check,
  CheckCircle2,
  Sliders,
  Activity,
  Trash2,
  Copy,
  ArrowRight,
  ArrowLeft,
  VolumeX,
  MousePointer,
  Battery,
  BatteryCharging,
  Wifi,
  WifiOff,
  AlertTriangle,
  Zap
} from 'lucide-react';
import { HoloCard, TactileSwitch, TactileButton, StatusLed, CyberBadge } from './UIElements';
import { LiveWaveform } from './LiveWaveform';
import { OnePlusAudiophileStudio, HardwareResponse } from './OnePlusAudiophileStudio';
import { sound } from '../utils/audio';

interface EarbudConfig {
  enableInEarRemoval: boolean;
  enableStemTap: boolean;
  tapMode: string;
  singleTapAction: string;
  doubleTapAction: string;
  tripleTapAction: string;
  suppressOriginalMedia: boolean;
  tapWindowMs: number;
  doubleTapWindowMs: number;
  debounceMs: number;

  // Idea 1: Bezel / Notch Cursor Flick Sentry
  enableNotchFlick?: boolean;
  notchMode?: string;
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

interface BtStats {
  rate_kbps?: number | null;
  rssi_dbm?: number | null;
  retx_percent?: number | null;
  packets?: number | null;
  status?: string | null;
  battery?: number | null;
  deviceName?: string | null;
  connected?: boolean;
  codec?: string | null;
  snr_db?: number | null;
  jitter_ms?: number | null;
  timestamp?: string | null;
}

export const EarbudsTab: React.FC = () => {
  const [subTab, setSubTab] = useState<'overview' | 'audiophile' | 'notch' | 'triggers' | 'actions' | 'recovery' | 'logs' | 'phone'>('overview');
  const [isPanicking, setIsPanicking] = useState(false);
  const [logs, setLogs] = useState<Array<{ id: string; timestamp: string; source: string; message: string; details?: any }>>([]);
  const [networkIps, setNetworkIps] = useState<Array<{ interface: string; address: string }>>([]);
  const [copiedIp, setCopiedIp] = useState(false);
  const [hardwareData, setHardwareData] = useState<HardwareResponse | null>(null);

  const [btStats, setBtStats] = useState<BtStats>({
    rate_kbps: null,
    rssi_dbm: null,
    retx_percent: null,
    packets: null,
    status: 'DISCONNECTED',
    battery: null,
    deviceName: 'OnePlus Buds 4',
    connected: false,
    codec: null,
    snr_db: null,
    jitter_ms: null
  });

  const [config, setConfig] = useState<EarbudConfig>({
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

    enableNotchFlick: true,
    notchMode: 'notch',
    notchVelocity: 1200,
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
  });

  useEffect(() => {
    // Initial fetch of OnePlus Buds battery and RF telemetry from Guardian API
    fetch('/api/stats')
      .then(res => res.json())
      .then(data => {
        if (data.onePlusBuds) {
          setBtStats(prev => ({
            ...prev,
            battery: data.onePlusBuds.battery ?? null,
            deviceName: data.onePlusBuds.deviceName || 'OnePlus Buds 4',
            connected: Boolean(data.onePlusBuds.connected),
            rssi_dbm: data.onePlusBuds.rssi_dbm ?? data.onePlusBuds.rssi ?? null,
            rate_kbps: data.onePlusBuds.rate_kbps ?? data.onePlusBuds.bitrate ?? null,
            codec: data.onePlusBuds.codec ?? null,
            snr_db: data.onePlusBuds.snr_db ?? data.onePlusBuds.snr ?? null,
            jitter_ms: data.onePlusBuds.jitter_ms ?? data.onePlusBuds.jitter ?? null,
            retx_percent: data.onePlusBuds.retx_percent ?? data.onePlusBuds.retx ?? null,
            timestamp: data.onePlusBuds.timestamp ?? null
          }));
        } else {
          setBtStats(prev => ({
            ...prev,
            connected: false,
            battery: null,
            rssi_dbm: null,
            rate_kbps: null,
            codec: null,
            snr_db: null,
            jitter_ms: null,
            retx_percent: null
          }));
        }
      })
      .catch(() => {});

    fetch('/api/earbuds/hardware')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data) setHardwareData(data);
      })
      .catch(() => {});

    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connectWs = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host || 'localhost:3456';
      ws = new WebSocket(`${protocol}//${host}`);

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'init') {
            setIsPanicking(data.isPanicking);
            if (data.config) setConfig(data.config);
            if (data.logs) setLogs(data.logs);
            if (data.ips) setNetworkIps(data.ips);
            if (data.btStats) setBtStats(prev => ({ ...prev, ...data.btStats }));
            if (data.budsHardware) setHardwareData(data.budsHardware);
          } else if (data.type === 'panic_state') {
            setIsPanicking(data.isPanicking);
            sound.playClick();
          } else if (data.type === 'config_update') {
            setConfig(data.config);
          } else if (data.type === 'bt_stats') {
            setBtStats(prev => ({ ...prev, ...data.stats }));
          } else if (data.type === 'buds_hardware') {
            setHardwareData(data);
          } else if (data.type === 'log') {
            setLogs((prev) => [data.entry, ...prev.slice(0, 49)]);
          }
        } catch (e) {
          console.error('WS parse error:', e);
        }
      };

      ws.onclose = () => {
        reconnectTimeout = setTimeout(connectWs, 2000);
      };
    };

    connectWs();
    return () => {
      if (ws) ws.close();
      clearTimeout(reconnectTimeout);
    };
  }, []);

  const updateConfig = async (partial: Partial<EarbudConfig>) => {
    const updated = { ...config, ...partial };
    setConfig(updated);
    try {
      await fetch('/api/earbuds/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(partial)
      });
    } catch (e) {
      console.error('Failed to sync earbud config:', e);
    }
  };

  const triggerPanic = async (source = 'Mac Guardian Dashboard') => {
    sound.playClick();
    try {
      const res = await fetch('/api/earbuds/panic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source })
      });
      const data = await res.json();
      setIsPanicking(data.isPanicking);
    } catch (e) {
      console.error('Panic failed:', e);
    }
  };

  const triggerRestore = async () => {
    sound.playClick();
    try {
      const res = await fetch('/api/earbuds/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      setIsPanicking(data.isPanicking);
    } catch (e) {
      console.error('Restore failed:', e);
    }
  };

  const executeDirectAction = async (action: string) => {
    sound.playClick();
    try {
      await fetch('/api/earbuds/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, source: 'Dashboard Quick Action' })
      });
    } catch (e) {
      console.error('Action failed:', e);
    }
  };

  const primaryIp = networkIps[0]?.address || window.location.hostname || 'localhost';
  const remoteUrl = `http://${primaryIp}:3456`;

  const copyRemoteUrl = () => {
    navigator.clipboard.writeText(remoteUrl);
    setCopiedIp(true);
    sound.playClick();
    setTimeout(() => setCopiedIp(false), 2000);
  };

  const subTabs = [
    { id: 'overview', label: 'Overview & Battery', icon: Activity },
    { id: 'audiophile', label: 'Nord 4 Acoustic Studio & EQ', icon: Radio },
    { id: 'notch', label: 'Notch / Bezel Flick', icon: MousePointer },
    { id: 'triggers', label: 'Stem Tap Actions (1x, 2x, 3x)', icon: Headphones },
    { id: 'actions', label: 'Desktop & Sound Options', icon: Sliders },
    { id: 'recovery', label: 'Return Settings', icon: RotateCcw },
    { id: 'logs', label: 'Live Packets & Logs', icon: Activity },
    { id: 'phone', label: 'Mobile Remote', icon: Smartphone }
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Top Banner with Bluetooth Live Status */}
      <HoloCard className="p-8 space-y-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-400/30 flex items-center justify-center text-sky-400">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold text-white tracking-tight">OnePlus Buds GhostKey Hub</h2>
                  <CyberBadge variant="emerald" size="xs">ARMED & ZERO-LATENCY</CyberBadge>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Live hardware stem touch capture without background media interruption or Game Mode triggers.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {isPanicking ? (
              <TactileButton
                variant="success"
                size="lg"
                className="px-8 py-3.5 text-sm"
                icon={<RotateCcw className="w-4 h-4 text-emerald-400" />}
                onClick={triggerRestore}
              >
                Return to Movie
              </TactileButton>
            ) : (
              <TactileButton
                variant="danger"
                size="lg"
                className="px-8 py-3.5 text-sm"
                icon={<ShieldAlert className="w-4 h-4 text-rose-400" />}
                onClick={() => triggerPanic('Manual Hub Button')}
              >
                Test Move Right Now
              </TactileButton>
            )}

            <TactileButton
              variant="secondary"
              size="md"
              icon={<ArrowLeft className="w-4 h-4" />}
              onClick={() => executeDirectAction('switch_left')}
            >
              Slide Left
            </TactileButton>

            <TactileButton
              variant="secondary"
              size="md"
              icon={<ArrowRight className="w-4 h-4" />}
              onClick={() => executeDirectAction('switch_right')}
            >
              Slide Right
            </TactileButton>
          </div>
        </div>

        {/* Sub Navigation Bar */}
        <div className="flex items-center p-1.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] overflow-x-auto gap-1 text-xs">
          {subTabs.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  sound.playClick();
                  setSubTab(t.id as any);
                }}
                className={`px-4 py-2 rounded-xl transition-all duration-150 flex items-center gap-2 shrink-0 ${
                  active
                    ? 'bg-white text-slate-950 font-bold shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </HoloCard>

      {/* SUBTAB 1: OVERVIEW */}
      {subTab === 'overview' && (
        <div className="space-y-8">
          {/* Low-Latency Disconnect Warning Banner */}
          {btStats.connected === false && (
            <div className="p-6 rounded-3xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex flex-wrap items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-300 shadow-xl shadow-rose-950/20">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                  <WifiOff className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <div className="font-bold text-base text-white flex items-center gap-2.5">
                    <span>{btStats.deviceName || 'OnePlus Buds'} Disconnected</span>
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  </div>
                  <p className="text-xs text-rose-300/80 font-mono mt-0.5">
                    Low-latency Bluetooth link dropped at {btStats.timestamp || 'just now'} • Background auto-reconnect listener armed.
                  </p>
                </div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-xs font-mono font-bold text-rose-300">
                RECONNECTING KERNEL DAEMON
              </div>
            </div>
          )}

          {/* OnePlus Buds 4 Live Battery & Audio Link Cockpit */}
          <HoloCard className="p-8 sm:p-10 space-y-8 bg-[#0a0d14] border border-white/10 rounded-3xl relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-slate-200">
                  <Headphones className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-bold tracking-tight text-white">
                      {hardwareData?.hardware?.deviceName || btStats.deviceName || 'OnePlus Buds 4'}
                    </h3>
                    <CyberBadge variant="slate">BLE GATT + CoreAudio</CyberBadge>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    OnePlus Buds 4 (065414) • Hardware Stem Gesture Engine • Real-time RF Metrics
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-mono ${
                  (hardwareData?.connected ?? btStats.connected)
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-white/[0.03] border-white/10 text-slate-400'
                }`}>
                  <StatusLed color={(hardwareData?.connected ?? btStats.connected) ? 'green' : 'red'} size="sm" />
                  <span>{(hardwareData?.connected ?? btStats.connected) ? 'CONNECTED & SYNCED' : 'DISCONNECTED'}</span>
                </div>
              </div>
            </div>

            {/* Main Battery + RF Telemetry Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch tabular-nums">
              
              {/* Left: Earbuds Battery Cockpit (6 cols) */}
              <div className="lg:col-span-6 bg-[#05070a] rounded-2xl border border-white/[0.08] p-6 sm:p-8 flex flex-col justify-between space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono font-bold tracking-wider text-slate-300 uppercase flex items-center gap-2">
                      <Battery className="w-4 h-4 text-emerald-400" />
                      Earbuds Battery Level
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {(hardwareData?.connected ?? btStats.connected) ? 'Live BLE Telemetry' : 'Disconnected'}
                    </span>
                  </div>

                  <div className="flex items-center gap-6 my-2">
                    <div className="relative w-24 h-24 rounded-full border-4 border-white/15 flex items-center justify-center bg-white/[0.02]">
                      <div className="text-2xl font-black font-mono text-white">
                        {(hardwareData?.connected ?? btStats.connected) && (hardwareData?.hardware?.left?.battery ?? btStats.battery) != null
                          ? `${hardwareData?.hardware?.left?.battery ?? btStats.battery}%`
                          : '—'}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-white">OnePlus Buds 4 Active Power</div>
                      <p className="text-xs text-slate-400 leading-relaxed font-mono">
                        Exact per-bud battery & wear status via OPOv1 BLE GATT (0x0106 / 0x0109).
                      </p>
                      <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-1 mt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {(hardwareData?.connected ?? btStats.connected) ? 'Exact 1% Resolution' : 'Waiting for connection'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Left & Right Independent Status */}
                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/[0.06]">
                  <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                        {hardwareData?.hardware?.left?.charging && <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />}
                        Left Bud
                      </span>
                      <span className="text-white font-bold">
                        {hardwareData?.connected && hardwareData?.hardware?.left?.battery != null
                          ? `${hardwareData.hardware.left.battery}%`
                          : '—'}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      Wear: {hardwareData?.connected && hardwareData?.hardware?.left?.wear ? hardwareData.hardware.left.wear : '—'}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                        {hardwareData?.hardware?.right?.charging && <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />}
                        Right Bud
                      </span>
                      <span className="text-white font-bold">
                        {hardwareData?.connected && hardwareData?.hardware?.right?.battery != null
                          ? `${hardwareData.hardware.right.battery}%`
                          : '—'}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      Wear: {hardwareData?.connected && hardwareData?.hardware?.right?.wear ? hardwareData.hardware.right.wear : '—'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Audio Link Quality (AuLQ) & Signal (6 cols) */}
              <div className="lg:col-span-6 bg-[#05070a] rounded-2xl border border-white/[0.08] p-6 sm:p-8 flex flex-col justify-between space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono font-bold tracking-wider text-slate-300 uppercase flex items-center gap-2">
                      <Wifi className="w-4 h-4 text-slate-300" />
                      Bluetooth 5.4 RF Link Quality (AuLQ)
                    </span>
                    <span className="text-xs font-mono text-slate-200 font-semibold">
                      {btStats.connected && btStats.rssi_dbm != null ? `${btStats.rssi_dbm} dBm` : '—'}
                    </span>
                  </div>

                  {/* 4-Item Telemetry Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                      <div className="text-xs font-mono text-slate-400">Stream Bitrate</div>
                      <div className="text-lg font-bold font-mono text-white">
                        {btStats.connected && btStats.rate_kbps != null ? btStats.rate_kbps : '—'}{' '}
                        <span className="text-xs font-normal text-slate-400">Kbps</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Codec: {btStats.connected && btStats.codec ? btStats.codec : '—'}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                      <div className="text-xs font-mono text-slate-400">Signal-to-Noise Ratio</div>
                      <div className="text-lg font-bold font-mono text-white">
                        {btStats.connected && btStats.snr_db != null ? btStats.snr_db : '—'}{' '}
                        <span className="text-xs font-normal text-slate-400">dB</span>
                      </div>
                      <div className="text-[10px] text-emerald-400 font-mono">
                        {btStats.connected ? 'Active Link' : 'Disconnected'}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                      <div className="text-xs font-mono text-slate-400">Retransmission Rate</div>
                      <div className="text-lg font-bold font-mono text-white">
                        {btStats.connected && btStats.retx_percent != null ? `${btStats.retx_percent}%` : '—'}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">Packet Retries</div>
                    </div>

                    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                      <div className="text-xs font-mono text-slate-400">Jitter Buffer</div>
                      <div className="text-lg font-bold font-mono text-white">
                        {btStats.connected && btStats.jitter_ms != null ? btStats.jitter_ms : '—'}{' '}
                        <span className="text-xs font-normal text-slate-400">ms</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">CoreAudio Stream</div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-400 font-mono">
                  <span>Transport: macOS CoreBluetooth / A2DP</span>
                  <span className="text-slate-300">Last Synced: {btStats.timestamp || '—'}</span>
                </div>
              </div>

            </div>
          </HoloCard>

          {/* OnePlus Buds 4 Control & Persistence Studio */}
          <OnePlusAudiophileStudio
            btStats={btStats}
            hardwareData={hardwareData}
            onHardwareUpdated={setHardwareData}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <HoloCard className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Single Tap (1x)</span>
                <CyberBadge variant="sky" size="xs">{config.singleTapAction}</CyberBadge>
              </div>
              <h4 className="text-lg font-bold text-white">
                {config.singleTapAction === 'switch_right' ? 'Move 1 Desktop Right' : config.singleTapAction.replace('_', ' ')}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tapping stem once executes your chosen action immediately in under 30ms.
              </p>
            </HoloCard>

            <HoloCard className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Double Tap (2x)</span>
                <CyberBadge variant="emerald" size="xs">{config.doubleTapAction}</CyberBadge>
              </div>
              <h4 className="text-lg font-bold text-white">
                {config.doubleTapAction === 'panic' ? 'Full Boss Key (Mute + Switch)' : config.doubleTapAction.replace('_', ' ')}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                2 quick stem taps triggers your primary hide sequence or desktop change.
              </p>
            </HoloCard>

            <HoloCard className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Triple Tap (3x)</span>
                <CyberBadge variant="purple" size="xs">{config.tripleTapAction}</CyberBadge>
              </div>
              <h4 className="text-lg font-bold text-white">
                {config.tripleTapAction === 'switch_left' ? 'Move 1 Desktop Left' : config.tripleTapAction.replace('_', ' ')}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                3 quick stem taps switches opposite direction without triggering macOS game mode or pause.
              </p>
            </HoloCard>
          </div>

          {/* Idea 1: Bezel / Notch Cursor Flick Banner */}
          <HoloCard className="p-6 space-y-4 border-indigo-500/30 bg-indigo-950/15">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-400">
                  <MousePointer className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold text-white">Trackpad Bezel / Notch Flick Sentry</span>
                    <CyberBadge variant="indigo" size="xs">0.0% CPU • 0 AUDIO TOUCH</CyberBadge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Fling cursor into the top camera notch with a flick of your finger to trigger instant switch.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs font-semibold text-slate-300">
                  {config.enableNotchFlick !== false ? 'ACTIVE' : 'DISABLED'}
                </span>
                <TactileSwitch
                  checked={config.enableNotchFlick !== false}
                  onChange={(checked) => updateConfig({ enableNotchFlick: checked })}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-white/[0.05]">
              <span>Mode: <strong className="text-white">{config.notchMode === 'notch' ? 'Camera Notch Center (260px)' : 'Entire Top Edge'}</strong></span>
              <span>Min Velocity: <strong className="text-indigo-400 font-mono">{config.notchVelocity || 1200} px/s</strong></span>
              <button
                onClick={() => setSubTab('notch')}
                className="text-indigo-400 hover:text-indigo-300 font-semibold underline underline-offset-4"
              >
                Customize Trigger Zone →
              </button>
            </div>
          </HoloCard>

          {/* Live Bluetooth Telemetry Waveform */}
          <HoloCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-sky-400" />
                <span className="text-sm font-semibold text-white">Live Hardware Bluetooth Stream</span>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                <span>Rate: {btStats.rate_kbps} kbps</span>
                <span>•</span>
                <span>Signal: {btStats.rssi_dbm} dBm</span>
                <span>•</span>
                <span className="text-emerald-400 flex items-center gap-1.5">
                  <StatusLed color="green" size="sm" />
                  ONLINE
                </span>
              </div>
            </div>

            <div className="h-28 rounded-2xl overflow-hidden bg-black/40 border border-white/[0.06]">
              <LiveWaveform
                isStreaming={btStats.status === 'STREAMING_ACTIVE'}
                rate={btStats.rate_kbps}
                rssi={btStats.rssi_dbm}
              />
            </div>
          </HoloCard>
        </div>
      )}

      {/* DEDICATED BUDS 4 CONTROL & PERSISTENCE STUDIO SUBTAB */}
      {subTab === 'audiophile' && (
        <OnePlusAudiophileStudio
          btStats={btStats}
          hardwareData={hardwareData}
          onHardwareUpdated={setHardwareData}
        />
      )}

      {/* DEDICATED NOTCH & BEZEL FLICK TAB */}
      {subTab === 'notch' && (
        <div className="space-y-6">
          <HoloCard className="p-6 space-y-5 border-indigo-500/30 bg-indigo-950/15">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-400">
                    <MousePointer className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Trackpad Bezel / Camera Notch Flick Sentry</h3>
                    <p className="text-xs text-slate-400">
                      Passive OS-level event tap with zero microphone access. Completely leaves audio at 320kbps HD Stereo.
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-300">
                  {config.enableNotchFlick !== false ? 'ACTIVE' : 'DISABLED'}
                </span>
                <TactileSwitch
                  checked={config.enableNotchFlick !== false}
                  onChange={(checked) => updateConfig({ enableNotchFlick: checked })}
                />
              </div>
            </div>

            {/* Trigger Zone Selection */}
            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold text-white">Target Detection Zone</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <button
                  onClick={() => updateConfig({ notchMode: 'notch' })}
                  className={`p-4 rounded-2xl text-left border transition-all flex items-start justify-between ${
                    (config.notchMode || 'notch') === 'notch'
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg'
                      : 'bg-white/[0.02] border-white/[0.06] text-slate-300 hover:text-white'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">MacBook Camera Notch Center (Recommended)</div>
                    <div className="text-[11px] opacity-80 mt-1">
                      Only triggers when the cursor flings directly into the physical center notch (260px width). Allows normal use of top left menu bar and top right control center without false alarms.
                    </div>
                  </div>
                  {(config.notchMode || 'notch') === 'notch' && <Check className="w-4 h-4 text-white shrink-0 ml-2" />}
                </button>

                <button
                  onClick={() => updateConfig({ notchMode: 'edge' })}
                  className={`p-4 rounded-2xl text-left border transition-all flex items-start justify-between ${
                    config.notchMode === 'edge'
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg'
                      : 'bg-white/[0.02] border-white/[0.06] text-slate-300 hover:text-white'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">Full Top Bezel Slam (Entire Top Edge)</div>
                    <div className="text-[11px] opacity-80 mt-1">
                      Triggers whenever the cursor slams the top edge anywhere across the 1710px display at high velocity.
                    </div>
                  </div>
                  {config.notchMode === 'edge' && <Check className="w-4 h-4 text-white shrink-0 ml-2" />}
                </button>
              </div>
            </div>

            {/* Velocity Threshold Slider */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">Upward Flick Velocity Threshold</span>
                <span className="font-mono text-indigo-400 font-bold">
                  {config.notchVelocity || 1200} px/s
                  {(config.notchVelocity || 1200) <= 800 ? ' (Light Flick)' : (config.notchVelocity || 1200) <= 1500 ? ' (Fast Swipe - Recommended)' : ' (Violent Slam)'}
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Prevents accidental triggers when casually moving the mouse to click browser tabs or menu items. Only a quick, purposeful upward throw will qualify.
              </p>
              <input
                type="range"
                min="500"
                max="2500"
                step="100"
                value={config.notchVelocity || 1200}
                onChange={(e) => updateConfig({ notchVelocity: parseInt(e.target.value, 10) })}
                className="w-full accent-indigo-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>Gentle Swipe (500 px/s)</span>
                <span>Standard Flick (1200 px/s)</span>
                <span>Fast Snap (2500 px/s)</span>
              </div>
            </div>
          </HoloCard>

          {/* Action on Notch Trigger */}
          <HoloCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-white">Action on Cursor Flick</h4>
                <p className="text-xs text-slate-400">What macOS does instantly when your cursor flings into the notch.</p>
              </div>
              <CyberBadge variant="indigo" size="xs">{config.notchFlickAction || 'switch_right'}</CyberBadge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {[
                { id: 'switch_right', label: 'Move 1 Desktop Right', desc: 'Instantly slides to right space' },
                { id: 'switch_left', label: 'Move 1 Desktop Left', desc: 'Instantly slides to left space' },
                { id: 'panic', label: 'Full Boss Key (Mute + Switch)', desc: 'Instant panic sequence' },
                { id: 'return', label: 'Return to Movie', desc: 'Restores space & audio' },
                { id: 'mute_toggle', label: 'Mute / Unmute Audio', desc: 'Silences sound immediately' },
                { id: 'pause_media', label: 'Pause Chrome / Netflix', desc: 'Halts video playback' }
              ].map((act) => {
                const isSelected = (config.notchFlickAction || 'switch_right') === act.id;
                return (
                  <button
                    key={act.id}
                    onClick={() => updateConfig({ notchFlickAction: act.id })}
                    className={`p-3.5 rounded-2xl text-left border transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-indigo-500/10 border-indigo-400/40 text-white font-semibold'
                        : 'bg-white/[0.02] border-white/[0.05] text-slate-400 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-white text-xs">{act.label}</div>
                      <div className="text-[10px] text-slate-400">{act.desc}</div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-indigo-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </HoloCard>

          {/* Stealth & Safety Specs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <HoloCard className="p-5 space-y-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                100% Guaranteed Pristine Audio
              </span>
              <p className="text-xs text-slate-400 leading-relaxed">
                Zero audio subsystems are touched. The OnePlus Buds Nord 4 stay in 320kbps A2DP stereo with zero risk of codec downgrade.
              </p>
            </HoloCard>

            <HoloCard className="p-5 space-y-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                Invisible Natural Reflex
              </span>
              <p className="text-xs text-slate-400 leading-relaxed">
                Your hand is already resting on the trackpad. A quick 1-centimeter flick of your index finger triggers the desktop switch in 15ms. To anyone watching, it looks like a normal hand reposition.
              </p>
            </HoloCard>
          </div>
        </div>
      )}

      {/* SUBTAB 2: TAP ACTIONS */}
      {subTab === 'triggers' && (
        <div className="space-y-6">
          {/* Protection Banner */}
          <HoloCard className="p-5 border-emerald-500/30 bg-emerald-950/10 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-sm font-bold text-white">Block Original Mac Events (Pause / Game Mode / Siri)</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  When enabled, system media daemon <code className="text-emerald-300 font-mono">rcd</code> is suppressed so tapping does <strong>not</strong> trigger accidental macOS pause/play or switch into Game Mode.
                </p>
              </div>
              <TactileSwitch
                checked={config.suppressOriginalMedia}
                onChange={(checked) => updateConfig({ suppressOriginalMedia: checked })}
              />
            </div>
          </HoloCard>

          {/* Matrix of Single, Double, Triple Tap */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { key: 'singleTapAction', label: 'Single Tap (1x)', badge: 'sky', color: 'sky', current: config.singleTapAction },
              { key: 'doubleTapAction', label: 'Double Tap (2x)', badge: 'emerald', color: 'emerald', current: config.doubleTapAction },
              { key: 'tripleTapAction', label: 'Triple Tap (3x)', badge: 'purple', color: 'purple', current: config.tripleTapAction }
            ].map((tap) => (
              <HoloCard key={tap.key} className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">{tap.label}</h4>
                  <CyberBadge variant={tap.badge as any} size="xs">{tap.current}</CyberBadge>
                </div>

                <div className="space-y-1.5">
                  {[
                    { id: 'switch_right', label: 'Move 1 Desktop Right', desc: 'Slide right' },
                    { id: 'switch_left', label: 'Move 1 Desktop Left', desc: 'Slide left' },
                    { id: 'panic', label: 'Full Boss Key (Mute + Switch)', desc: 'Panic sequence' },
                    { id: 'return', label: 'Return to Movie', desc: 'Restore window & sound' },
                    { id: 'mute_toggle', label: 'Mute / Unmute Sound', desc: 'Toggle audio' },
                    { id: 'pause_media', label: 'Pause Chrome / Netflix', desc: 'Pause active players' },
                    { id: 'hide_window', label: 'Hide Chrome Window', desc: 'Make invisible' },
                    { id: 'none', label: 'Do Nothing (Ignore)', desc: 'Disable' }
                  ].map((act) => (
                    <button
                      key={act.id}
                      onClick={() => updateConfig({ [tap.key]: act.id })}
                      className={`w-full p-2.5 rounded-xl text-left border transition-all flex items-center justify-between text-xs ${
                        tap.current === act.id
                          ? 'bg-white/10 text-white border-white/30 font-semibold'
                          : 'bg-white/[0.02] border-white/[0.05] text-slate-400 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <div>
                        <div className="font-medium text-white">{act.label}</div>
                        <div className="text-[10px] text-slate-400">{act.desc}</div>
                      </div>
                      {tap.current === act.id && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </button>
                  ))}
                </div>
              </HoloCard>
            ))}
          </div>

          {/* Speed Window & In-Ear Toggle */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <HoloCard className="p-6 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">Multi-Tap Speed Window</span>
                <span className="font-mono text-sky-400">{config.tapWindowMs || 500} ms</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Time allowed between taps. 500ms makes it comfortable to hit double and triple taps.
              </p>
              <input
                type="range"
                min="350"
                max="900"
                step="25"
                value={config.tapWindowMs || 500}
                onChange={(e) => updateConfig({ tapWindowMs: parseInt(e.target.value, 10) })}
                className="w-full accent-sky-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>Fast (350ms)</span>
                <span>Standard (500ms)</span>
                <span>Relaxed (900ms)</span>
              </div>
            </HoloCard>

            <HoloCard className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-bold text-white">In-Ear Removal Detection</span>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Triggers when you pull the bud out. Turned OFF so it does not trigger accidentally.
                  </p>
                </div>
                <TactileSwitch
                  checked={config.enableInEarRemoval}
                  onChange={(checked) => updateConfig({ enableInEarRemoval: checked })}
                />
              </div>
            </HoloCard>
          </div>
        </div>
      )}

      {/* SUBTAB 3: DESKTOP & SOUND */}
      {subTab === 'actions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <HoloCard className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-sm font-bold text-white">Move to Another Desktop</span>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Switches spaces automatically when triggered.
                </p>
              </div>
              <TactileSwitch
                checked={config.switchDesktop}
                onChange={(checked) => updateConfig({ switchDesktop: checked })}
              />
            </div>

            <div className="h-px bg-white/[0.06]" />

            <div className="space-y-3">
              <span className="text-xs font-bold text-white">Default Direction</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => updateConfig({ desktopDirection: 'right' })}
                  className={`p-3 rounded-2xl text-left border transition-all ${
                    config.desktopDirection === 'right'
                      ? 'bg-white text-slate-950 font-bold border-white shadow-md'
                      : 'bg-white/[0.02] border-white/[0.06] text-slate-300 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-bold">Move Once Right</div>
                  <div className="text-[10px] opacity-75">Your preference</div>
                </button>

                <button
                  onClick={() => updateConfig({ desktopDirection: 'left' })}
                  className={`p-3 rounded-2xl text-left border transition-all ${
                    config.desktopDirection === 'left'
                      ? 'bg-white text-slate-950 font-bold border-white shadow-md'
                      : 'bg-white/[0.02] border-white/[0.06] text-slate-300 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-bold">Move Once Left</div>
                  <div className="text-[10px] opacity-75">Opposite direction</div>
                </button>
              </div>
            </div>

            <div className="h-px bg-white/[0.06]" />

            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-sm font-bold text-white">Pause Video in Chrome</span>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Pauses whatever YouTube or video is playing so you don't lose your spot.
                </p>
              </div>
              <TactileSwitch
                checked={config.pauseChrome}
                onChange={(checked) => updateConfig({ pauseChrome: checked })}
              />
            </div>
          </HoloCard>

          <HoloCard className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-sm font-bold text-white">Mute Sound Immediately</span>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Silences all audio coming through headphones and speakers.
                </p>
              </div>
              <TactileSwitch
                checked={config.muteAudio}
                onChange={(checked) => updateConfig({ muteAudio: checked })}
              />
            </div>

            <div className="h-px bg-white/[0.06]" />

            <div className="space-y-3">
              <span className="text-xs font-bold text-white">Mute Mode</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => updateConfig({ muteMode: 'zero' })}
                  className={`p-3 rounded-2xl text-left border transition-all ${
                    config.muteMode === 'zero'
                      ? 'bg-white text-slate-950 font-bold border-white shadow-md'
                      : 'bg-white/[0.02] border-white/[0.06] text-slate-300 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-bold">100% Silent</div>
                  <div className="text-[10px] opacity-75">Volume 0 + Mute flag</div>
                </button>

                <button
                  onClick={() => updateConfig({ muteMode: 'lower_to_10' })}
                  className={`p-3 rounded-2xl text-left border transition-all ${
                    config.muteMode === 'lower_to_10'
                      ? 'bg-white text-slate-950 font-bold border-white shadow-md'
                      : 'bg-white/[0.02] border-white/[0.06] text-slate-300 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-bold">Whisper (10%)</div>
                  <div className="text-[10px] opacity-75">Low volume</div>
                </button>
              </div>
            </div>

            <div className="h-px bg-white/[0.06]" />

            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-sm font-bold text-white">Mute Microphone Too</span>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Prevents discord/meetings from hearing room noises.
                </p>
              </div>
              <TactileSwitch
                checked={config.muteMic}
                onChange={(checked) => updateConfig({ muteMic: checked })}
              />
            </div>
          </HoloCard>
        </div>
      )}

      {/* SUBTAB 4: RECOVERY */}
      {subTab === 'recovery' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <HoloCard className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-sm font-bold text-white">Tap Again to Return</span>
                <p className="text-xs text-slate-400 leading-relaxed">
                  When enabled, tapping in panic state slides back to your movie and restores audio.
                </p>
              </div>
              <TactileSwitch
                checked={config.toggleMode}
                onChange={(checked) => updateConfig({ toggleMode: checked })}
              />
            </div>

            <div className="h-px bg-white/[0.06]" />

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">Volume level when returning</span>
                <span className="font-mono text-sky-400">{config.restoreVolumeLevel}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={config.restoreVolumeLevel}
                onChange={(e) => updateConfig({ restoreVolumeLevel: parseInt(e.target.value, 10) })}
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>
          </HoloCard>

          <HoloCard className="p-6 space-y-4">
            <span className="text-sm font-bold text-white">Auto-Return Timer</span>
            <p className="text-xs text-slate-400 leading-relaxed">
              Optional countdown to return automatically without needing a second tap.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {[
                { sec: 0, label: 'Manual Only' },
                { sec: 10, label: 'After 10s' },
                { sec: 20, label: 'After 20s' },
                { sec: 45, label: 'After 45s' }
              ].map((item) => (
                <button
                  key={item.sec}
                  onClick={() => updateConfig({ autoRevertSeconds: item.sec })}
                  className={`p-2.5 rounded-xl text-xs font-medium border transition-all ${
                    config.autoRevertSeconds === item.sec
                      ? 'bg-white text-slate-950 font-bold border-white shadow-sm'
                      : 'bg-white/[0.03] border-white/[0.06] text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </HoloCard>
        </div>
      )}

      {/* SUBTAB 5: LOGS */}
      {subTab === 'logs' && (
        <HoloCard className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white">Live Bluetooth Event Log</h4>
            <TactileButton
              variant="secondary"
              size="sm"
              icon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={() => setLogs([])}
            >
              Clear Log
            </TactileButton>
          </div>

          <div className="font-mono text-xs space-y-2 max-h-[400px] overflow-y-auto pr-2">
            {logs.length === 0 ? (
              <div className="text-slate-500 py-8 text-center">
                Tap your earbud stem to see real-time packet triggers here!
              </div>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] flex items-start gap-3"
                >
                  <span className="text-slate-500 shrink-0">{log.timestamp}</span>
                  <CyberBadge variant="sky" size="xs">{log.source}</CyberBadge>
                  <span className="text-slate-200 flex-1">{log.message}</span>
                </div>
              ))
            )}
          </div>
        </HoloCard>
      )}

      {/* SUBTAB 6: MOBILE REMOTE */}
      {subTab === 'phone' && (
        <HoloCard className="p-8 text-center space-y-6 max-w-xl mx-auto">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">Silent Mobile Remote</h3>
            <p className="text-xs text-slate-400">
              Open this address on your phone connected to the same Wi-Fi.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] inline-flex items-center gap-3">
            <span className="font-mono text-sm text-sky-400">{remoteUrl}</span>
            <button
              onClick={copyRemoteUrl}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all"
            >
              {copiedIp ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <div className="pt-2">
            <button
              onClick={() => {
                if (isPanicking) triggerRestore();
                else triggerPanic('Phone Web Remote');
              }}
              className={`w-full py-12 rounded-3xl border text-lg font-extrabold tracking-tight transition-all duration-200 active:scale-95 shadow-2xl flex flex-col items-center justify-center gap-2 ${
                isPanicking
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-rose-600 text-white border-rose-500'
              }`}
            >
              <ShieldAlert className="w-8 h-8" />
              <span>{isPanicking ? 'RETURN TO MOVIE' : 'MOVE 1 SPACE RIGHT'}</span>
            </button>
          </div>
        </HoloCard>
      )}
    </div>
  );
};
