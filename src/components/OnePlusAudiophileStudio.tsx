import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import * as Switch from '@radix-ui/react-switch';
import * as Slider from '@radix-ui/react-slider';
import * as Select from '@radix-ui/react-select';
import * as Tooltip from '@radix-ui/react-tooltip';
import * as Checkbox from '@radix-ui/react-checkbox';
import { toast } from 'sonner';
import {
  Headphones,
  Sliders,
  Volume2,
  Radio,
  Shield,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Battery,
  BatteryCharging,
  Bluetooth,
  BluetoothOff,
  Check,
  Terminal,
  BellRing,
  Ear,
  ChevronDown,
  Lock,
  Info,
  HelpCircle,
  Wrench,
  Hand
} from 'lucide-react';
import { sound } from '../utils/audio';

export type PersistenceStatus =
  | 'persisted_on_bud'
  | 'auto_enforced_mac'
  | 'pending_sync'
  | 'blocked_multipoint'
  | 'os_limited'
  | 'disconnected';

export interface ChecklistItem {
  key: string;
  label: string;
  status: PersistenceStatus;
  target: unknown;
  actual: unknown;
  locked: boolean;
  lastVerifiedAt: string | null;
  mismatch?: string | null;
  note?: string | null;
}

function formatChecklistValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'On' : 'Off';
  if (typeof val === 'number' || typeof val === 'string') return String(val);
  if (Array.isArray(val)) {
    if (val.length > 0 && typeof val[0] === 'object' && val[0] !== null && 'gain' in val[0]) {
      return (val as Array<{ freq?: number; gain: number }>)
        .map((b) => `${b.gain >= 0 ? '+' : ''}${b.gain}dB`)
        .join(' / ');
    }
    return val.map((v) => formatChecklistValue(v)).join(', ');
  }
  if (typeof val === 'object') {
    const obj = val as Record<string, any>;
    if (Array.isArray(obj.bands)) {
      return formatChecklistValue(obj.bands);
    }
    if (obj.left && obj.right) {
      return `L:${obj.left.singleTap || '—'}/${obj.left.doubleTap || '—'} · R:${obj.right.singleTap || '—'}/${obj.right.doubleTap || '—'}`;
    }
    const str = JSON.stringify(obj);
    return str.length > 48 ? `${str.slice(0, 45)}...` : str;
  }
  return String(val);
}

export interface EqBand {
  freq: number;
  gain: number;
}

export interface HardwareResponse {
  connected: boolean;
  daemonReady?: boolean;
  syncing?: boolean;
  lastSyncAt?: string | null;
  autoHealedCount?: number;
  lastAutoHealAt?: string | null;
  hardware: {
    deviceName?: string;
    modelId?: string;
    firmware?: string | null;
    codec?: string | null;
    left?: { battery: number | null; charging: boolean; wear: string | null };
    right?: { battery: number | null; charging: boolean; wear: string | null };
    ancMode?: string | null;
    eqPreset?: string | null;
    customEq?: { bands: EqBand[] } | null;
    bassWave?: number | null;
    switches?: Record<string, boolean>;
    promptVolume?: number | null;
    gestures?: Record<string, Record<string, string>>;
    multipointDevices?: Array<{ name: string; address?: string; active?: boolean }>;
    multipointLockout?: boolean;
    fitTestResult?: string | null;
    diagnostic?: any;
  } | null;
  profile?: {
    autoEnforceOnConnect?: boolean;
    lockedSettings?: Record<string, boolean>;
    ancMode?: string;
    eqPreset?: string;
    customEq?: { bands: EqBand[] };
    bassWave?: number;
    switches?: Record<string, boolean>;
    promptVolume?: number;
    gestures?: Record<string, Record<string, string>>;
  };
  checklist?: ChecklistItem[];
}

interface AudiophileStudioProps {
  btStats?: {
    battery?: number | null;
    deviceName?: string | null;
    connected?: boolean;
    rate_kbps?: number | null;
    rssi_dbm?: number | null;
    codec?: string | null;
    snr_db?: number | null;
    jitter_ms?: number | null;
    retx_percent?: number | null;
  };
  hardwareData?: HardwareResponse | null;
  onHardwareUpdated?: (data: HardwareResponse) => void;
}

const ANC_MODES = [
  { id: 'off', label: 'Off', desc: 'Passive seal only' },
  { id: 'transparency', label: 'Transparency', desc: 'Hear surroundings naturally' },
  { id: 'adaptive', label: 'Adaptive', desc: 'Dynamic real-time ANC' },
  { id: 'high', label: 'High', desc: 'Maximum noise cancellation' },
  { id: 'moderate', label: 'Moderate', desc: 'Balanced daily isolation' },
  { id: 'low', label: 'Low', desc: 'Light indoor attenuation' },
  { id: 'auto', label: 'Auto', desc: 'Smart environment switching' }
];

const EQ_PRESETS = [
  { id: 'balanced', label: 'Balanced', desc: 'Default OnePlus Buds 4 signature tuning' },
  { id: 'clear_vocals', label: 'Clear Vocals', desc: 'Elevated midrange clarity for speech & vocals' },
  { id: 'bass', label: 'Bass', desc: 'Enhanced low-end punch on 12.4mm + 6mm drivers' },
  { id: 'custom', label: 'Custom', desc: 'User 6-band parametric curve (±6 dB)' }
];

const DEFAULT_BANDS: EqBand[] = [
  { freq: 250, gain: 0 },
  { freq: 1000, gain: 0 },
  { freq: 2000, gain: 0 },
  { freq: 4000, gain: 0 },
  { freq: 8000, gain: 0 },
  { freq: 16000, gain: 0 }
];

const GESTURE_ACTIONS = [
  { id: 'singleTap', label: 'Single Tap' },
  { id: 'doubleTap', label: 'Double Tap' },
  { id: 'tripleTap', label: 'Triple Tap' },
  { id: 'longPress', label: 'Press & Hold' },
  { id: 'slide', label: 'Volume Slide' },
  { id: 'callDoubleTap', label: 'Call: Double Tap' },
  { id: 'callTripleTap', label: 'Call: Triple Tap' },
  { id: 'callLongPress', label: 'Call: Press & Hold' }
];

const GESTURE_FUNCTIONS: Record<string, Array<{ id: string; label: string }>> = {
  singleTap: [
    { id: 'none', label: 'None' },
    { id: 'play_pause', label: 'Play / Pause' }
  ],
  doubleTap: [
    { id: 'none', label: 'None' },
    { id: 'play_pause', label: 'Play / Pause' },
    { id: 'next', label: 'Next Track' },
    { id: 'previous', label: 'Previous Track' },
    { id: 'voice_assistant', label: 'Voice Assistant' },
    { id: 'game_mode', label: 'Toggle Game Mode' }
  ],
  tripleTap: [
    { id: 'none', label: 'None' },
    { id: 'previous', label: 'Previous Track' },
    { id: 'next', label: 'Next Track' },
    { id: 'voice_assistant', label: 'Voice Assistant' },
    { id: 'game_mode', label: 'Toggle Game Mode' }
  ],
  longPress: [
    { id: 'anc_cycle', label: 'Cycle Noise Control' },
    { id: 'none', label: 'None' }
  ],
  slide: [
    { id: 'none', label: 'Disabled' },
    { id: 'volume', label: 'Adjust Volume' },
    { id: 'switch_song', label: 'Switch Song' }
  ],
  callDoubleTap: [
    { id: 'answer_hangup', label: 'Answer / Hang Up Call' },
    { id: 'none', label: 'None' }
  ],
  callTripleTap: [
    { id: 'ai_summary', label: 'AI Call Summary' },
    { id: 'none', label: 'None' }
  ],
  callLongPress: [
    { id: 'reject', label: 'Reject Call' },
    { id: 'none', label: 'None' }
  ]
};

const FEATURE_SWITCHES = [
  {
    key: 'wearDetection',
    label: 'In-Ear Detection',
    opcode: '0x05',
    desc: 'Auto pause/resume on ear removal',
    tooltip: 'Reads optical/capacitive wear sensors via 0x0109 and pauses media when either bud is removed.'
  },
  {
    key: 'gameMode',
    label: 'Game Mode (Low Latency)',
    opcode: '0x06',
    desc: 'Reduces RF audio latency',
    tooltip: 'Switches buds into low-latency RF scheduling (~47ms) at the cost of slightly higher battery draw.'
  },
  {
    key: 'multipoint',
    label: 'Dual Connection (Multipoint)',
    opcode: '0x11',
    desc: 'Connect 2 hosts simultaneously',
    tooltip: 'Allows simultaneous Mac + Phone pairing. Note: Phone HeyMelody may override Mac writes if active.'
  },
  {
    key: 'autoVolume',
    label: 'Control Auto Volume',
    opcode: '0x1C',
    desc: 'Adaptive stem slide volume',
    tooltip: 'Enables automatic volume step scaling when sliding along the earbud stem.'
  },
  {
    key: 'autoOTA',
    label: 'Auto-OTA Firmware',
    opcode: '0x04',
    desc: 'Allow automatic firmware updates',
    tooltip: 'Permits official signed firmware updates when buds are docked in the charging case.'
  },
  {
    key: 'highToneQuality',
    label: 'Hi-Res / LHDC Flag',
    opcode: '0x18',
    desc: 'macOS still outputs AAC-LC',
    tooltip: 'Sets the on-bud Hi-Res capability flag (mutually exclusive with Spatial 3D). macOS CoreAudio remains capped at AAC-LC.'
  }
];

const DEFAULT_CHECKLIST_KEYS: Array<{ key: string; label: string; defaultNote?: string }> = [
  { key: 'ancMode', label: 'ANC Mode', defaultNote: 'Noise cancellation mask persisted via 0x0404' },
  { key: 'customEq', label: '6-Band EQ', defaultNote: '250 Hz – 16 kHz (±6 dB) parametric curve via 0x0418' },
  { key: 'bassWave', label: 'BassWave', defaultNote: 'Dynamic bass enhancement via 0x041B' },
  { key: 'gestures', label: 'Touch & Slide Gestures', defaultNote: 'Left/Right stem tap & slide map via 0x0401' },
  { key: 'wearDetection', label: 'Wear Detection', defaultNote: 'In-ear auto-pause switch (0x05)' },
  { key: 'gameMode', label: 'Game Mode', defaultNote: 'Low-latency RF switch (0x06)' },
  { key: 'multipoint', label: 'Multipoint', defaultNote: 'Dual-host connection switch (0x11)' },
  { key: 'spatialAudio', label: 'Spatial 3D', defaultNote: 'Fixed 3D audio switch (0x1B)' },
  { key: 'autoVolume', label: 'Auto-Volume', defaultNote: 'Stem slide auto-volume switch (0x1C)' },
  { key: 'promptVolume', label: 'Prompt Volume', defaultNote: 'Voice & chime level via 0x0427' },
  { key: 'caseBattery', label: 'Case Battery', defaultNote: 'Hardware limit: only broadcast over BLE adv when lid opens' },
  { key: 'lhdcCodec', label: 'LHDC Codec', defaultNote: 'OS limit: macOS CoreAudio has no LHDC 5.0 encoder (AAC-LC)' }
];

function formatFreq(freq: number): string {
  return freq >= 1000 ? `${freq / 1000} kHz` : `${freq} Hz`;
}

function formatWear(wear: string | null | undefined): string {
  if (!wear) return '—';
  const normalized = wear.toLowerCase();
  if (normalized.includes('in_ear') || normalized === 'inear') return 'In Ear';
  if (normalized.includes('case')) return 'In Case';
  if (normalized.includes('out')) return 'Out of Ear';
  return wear;
}

function getStatusBadge(status: PersistenceStatus): { label: string; className: string; hint: string } {
  switch (status) {
    case 'persisted_on_bud':
      return {
        label: 'Persisted on Buds',
        className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        hint: 'Verified on earbuds EEPROM/RAM via read-back'
      };
    case 'auto_enforced_mac':
      return {
        label: 'Auto-Enforced on Mac',
        className: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
        hint: 'Automatically re-applied by Mac Studio on every connect'
      };
    case 'pending_sync':
      return {
        label: 'Needs Sync',
        className: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        hint: 'Saved Mac target differs from earbud read-back; click Sync & Verify All'
      };
    case 'blocked_multipoint':
      return {
        label: 'Blocked by Phone',
        className: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        hint: 'Phone HeyMelody session is currently overriding Mac writes'
      };
    case 'os_limited':
      return {
        label: 'Hardware/OS Limit',
        className: 'bg-zinc-800/80 text-zinc-300 border-zinc-700',
        hint: 'Constrained by macOS CoreAudio or Buds 4 BLE GATT spec'
      };
    default:
      return {
        label: 'Disconnected',
        className: 'bg-zinc-900 text-zinc-400 border-zinc-800',
        hint: 'Connect OnePlus Buds 4 to verify live hardware state'
      };
  }
}

const RadixSwitch: React.FC<{
  checked: boolean;
  onCheckedChange: (val: boolean) => void;
  ariaLabel: string;
}> = ({ checked, onCheckedChange, ariaLabel }) => (
  <Switch.Root
    checked={checked}
    onCheckedChange={onCheckedChange}
    aria-label={ariaLabel}
    className={`w-10 h-5.5 rounded-full relative transition-colors border cursor-pointer shrink-0 ${
      checked ? 'bg-red-500 border-red-400' : 'bg-zinc-800 border-zinc-700'
    }`}
  >
    <Switch.Thumb
      className={`block w-4 h-4 rounded-full transition-transform duration-150 ${
        checked ? 'translate-x-[20px] bg-white' : 'translate-x-[2px] bg-zinc-300'
      }`}
    />
  </Switch.Root>
);

const EqResponseCurve: React.FC<{ bands: EqBand[] }> = ({ bands }) => {
  const width = 560;
  const height = 140;
  const padX = 36;
  const padY = 18;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const points = useMemo(() => {
    return bands.map((b, i) => {
      const x = padX + (i / Math.max(1, bands.length - 1)) * usableW;
      const clamped = Math.max(-6, Math.min(6, b.gain));
      const y = padY + ((6 - clamped) / 12) * usableH;
      return { x, y, ...b };
    });
  }, [bands, usableW, usableH]);

  const pathD = useMemo(() => {
    if (points.length === 0) return '';
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  }, [points]);

  const areaD = useMemo(() => {
    if (!pathD || points.length === 0) return '';
    const baselineY = padY + usableH / 2;
    return `${pathD} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`;
  }, [pathD, points, usableH]);

  return (
    <div className="rounded-xl bg-[#18181b] border border-zinc-800 p-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-32 block"
        role="img"
        aria-label="6-Band EQ Frequency Response Curve"
      >
        {[6, 0, -6].map((db) => {
          const y = padY + ((6 - db) / 12) * usableH;
          return (
            <g key={db}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke={db === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)'}
                strokeDasharray={db === 0 ? undefined : '4 4'}
              />
              <text
                x={6}
                y={y + 3}
                fill="rgba(161,161,170,0.8)"
                fontSize="9"
                fontFamily="SF Mono, ui-monospace, monospace"
              >
                {db > 0 ? `+${db}` : db}
              </text>
            </g>
          );
        })}

        {areaD && <path d={areaD} fill="rgba(239,68,68,0.14)" />}
        {pathD && <path d={pathD} fill="none" stroke="#ef4444" strokeWidth="2.25" strokeLinecap="round" />}

        {points.map((pt) => (
          <g key={pt.freq}>
            <circle cx={pt.x} cy={pt.y} r="4.5" fill="#111114" stroke="#ef4444" strokeWidth="2" />
            <text
              x={pt.x}
              y={height - 3}
              textAnchor="middle"
              fill="rgba(161,161,170,0.85)"
              fontSize="9"
              fontFamily="SF Mono, ui-monospace, monospace"
            >
              {formatFreq(pt.freq)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const OnePlusAudiophileStudio: React.FC<AudiophileStudioProps> = ({
  btStats,
  hardwareData,
  onHardwareUpdated
}) => {
  const [state, setState] = useState<HardwareResponse | null>(hardwareData || null);
  const [syncing, setSyncing] = useState(false);
  const [diagRunning, setDiagRunning] = useState(false);
  const [diagCommand, setDiagCommand] = useState('{"cmd":"get_status"}');
  const [diagOutput, setDiagOutput] = useState<string | null>(null);
  const [ringingSide, setRingingSide] = useState<'left' | 'right' | null>(null);
  const [fitTesting, setFitTesting] = useState(false);

  const [bands, setBands] = useState<EqBand[]>(DEFAULT_BANDS);
  const [bassWave, setBassWave] = useState<number>(0);
  const [promptVolume, setPromptVolume] = useState<number>(6);
  const lastOptimisticAtRef = useRef<number>(0);

  const applyServerState = useCallback(
    (data: HardwareResponse, fromPoll = false) => {
      // Avoid overwriting very recent optimistic interactions with stale pre-write WS frames
      if (fromPoll && Date.now() - lastOptimisticAtRef.current < 250) {
        return;
      }
      setState(data);
      if (onHardwareUpdated) onHardwareUpdated(data);
      const activeBands = data.hardware?.customEq?.bands || data.profile?.customEq?.bands;
      if (Array.isArray(activeBands) && activeBands.length === 6) {
        setBands(activeBands);
      }
      const bw = data.hardware?.bassWave ?? data.profile?.bassWave;
      if (typeof bw === 'number') setBassWave(bw);
      const pv = data.hardware?.promptVolume ?? data.profile?.promptVolume;
      if (typeof pv === 'number') {
        const normalized = pv > 10 ? Math.max(1, Math.min(10, Math.round(pv / 10))) : Math.max(1, Math.min(10, pv));
        setPromptVolume(normalized);
      }
    },
    [onHardwareUpdated]
  );

  const fetchHardware = useCallback(async () => {
    try {
      const res = await fetch('/api/earbuds/hardware');
      if (!res.ok) return;
      const data: HardwareResponse = await res.json();
      applyServerState(data, true);
    } catch {
      // Backend might be restarting
    }
  }, [applyServerState]);

  useEffect(() => {
    if (hardwareData) applyServerState(hardwareData);
  }, [hardwareData, applyServerState]);

  useEffect(() => {
    fetchHardware();
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host || 'localhost:3456';
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      ws = new WebSocket(`${protocol}//${host}`);
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'buds_hardware') {
            applyServerState(msg, true);
          }
        } catch {
          // Ignore malformed WS frames
        }
      };
      ws.onclose = () => {
        reconnectTimer = setTimeout(connect, 2500);
      };
    };

    connect();
    return () => {
      if (ws) ws.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [fetchHardware, applyServerState]);

  const applyOptimistic = useCallback((endpoint: string, body: Record<string, any>) => {
    lastOptimisticAtRef.current = Date.now();
    setState((prev) => {
      if (!prev) return prev;
      const nextHw = prev.hardware ? { ...prev.hardware } : null;
      const nextProfile = prev.profile ? { ...prev.profile } : {};
      let nextChecklist = prev.checklist ? [...prev.checklist] : undefined;

      const patchChecklist = (key: string, targetStr: string) => {
        if (!nextChecklist) return;
        nextChecklist = nextChecklist.map((item) =>
          item.key === key
            ? {
                ...item,
                target: targetStr,
                actual: targetStr,
                status: prev.connected ? 'persisted_on_bud' : 'disconnected',
                mismatch: null
              }
            : item
        );
      };

      if (endpoint === '/api/earbuds/anc' && body.mode) {
        if (nextHw) nextHw.ancMode = body.mode;
        nextProfile.ancMode = body.mode;
        patchChecklist('ancMode', String(body.mode));
      } else if (endpoint === '/api/earbuds/eq' && body.preset) {
        if (nextHw) nextHw.eqPreset = body.preset;
        nextProfile.eqPreset = body.preset;
      } else if (endpoint === '/api/earbuds/custom-eq' && Array.isArray(body.bands)) {
        if (nextHw) {
          nextHw.customEq = { bands: body.bands };
          nextHw.eqPreset = 'custom';
        }
        nextProfile.customEq = { bands: body.bands };
        nextProfile.eqPreset = 'custom';
        patchChecklist(
          'customEq',
          body.bands.map((b: EqBand) => `${b.gain > 0 ? `+${b.gain}` : b.gain}`).join(', ')
        );
      } else if (endpoint === '/api/earbuds/basswave' && typeof body.level === 'number') {
        if (nextHw) nextHw.bassWave = body.level;
        nextProfile.bassWave = body.level;
        patchChecklist('bassWave', String(body.level));
      } else if (endpoint === '/api/earbuds/switch' && body.feature) {
        const nextSw = { ...(nextHw?.switches || {}), [body.feature]: Boolean(body.enabled) };
        if (nextHw) nextHw.switches = nextSw;
        nextProfile.switches = { ...(nextProfile.switches || {}), [body.feature]: Boolean(body.enabled) };
        patchChecklist(body.feature, body.enabled ? 'On' : 'Off');
      } else if (endpoint === '/api/earbuds/prompt-volume' && typeof body.volume === 'number') {
        if (nextHw) nextHw.promptVolume = body.volume;
        nextProfile.promptVolume = body.volume;
        patchChecklist('promptVolume', `${body.volume * 10}%`);
      } else if (endpoint === '/api/earbuds/gesture' && body.side && body.action) {
        const sideKey = body.side === 'left' ? 'left' : 'right';
        const nextGestures = {
          ...(nextHw?.gestures || {}),
          [sideKey]: { ...(nextHw?.gestures?.[sideKey] || {}), [body.action]: body.function }
        };
        if (nextHw) nextHw.gestures = nextGestures;
        nextProfile.gestures = {
          ...(nextProfile.gestures || {}),
          [sideKey]: { ...(nextProfile.gestures?.[sideKey] || {}), [body.action]: body.function }
        };
      } else if (endpoint === '/api/earbuds/profile') {
        if (typeof body.autoEnforceOnConnect === 'boolean') {
          nextProfile.autoEnforceOnConnect = body.autoEnforceOnConnect;
        }
        if (body.lockedSettings) {
          nextProfile.lockedSettings = { ...(nextProfile.lockedSettings || {}), ...body.lockedSettings };
          if (nextChecklist) {
            nextChecklist = nextChecklist.map((item) =>
              item.key in body.lockedSettings ? { ...item, locked: Boolean(body.lockedSettings[item.key]) } : item
            );
          }
        }
        if (body.switches) {
          nextProfile.switches = { ...(nextProfile.switches || {}), ...body.switches };
          if (nextHw) nextHw.switches = { ...(nextHw.switches || {}), ...body.switches };
        }
      }

      return { ...prev, hardware: nextHw, profile: nextProfile, checklist: nextChecklist };
    });
  }, []);

  const postEndpoint = async (endpoint: string, body: Record<string, any>, label: string) => {
    sound.playClick();
    applyOptimistic(endpoint, body);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        toast.error(`${label}: ${data.error || 'Command failed'}`);
        fetchHardware();
      } else {
        toast.success(`${label} applied`);
      }
      return data;
    } catch (err: any) {
      toast.error(`${label}: ${err?.message || 'Network error'}`);
      fetchHardware();
      return null;
    }
  };

  const handleSyncVerifyAll = async () => {
    sound.playClick();
    setSyncing(true);
    const toastId = toast.loading('Syncing Mac profile and running read-back verification...');
    try {
      const res = await fetch('/api/earbuds/sync-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (data.success) {
        toast.success('All locked settings synced and verified on Buds 4', { id: toastId });
      } else {
        toast.warning(data.error || 'Verification finished with mismatches', { id: toastId });
      }
      await fetchHardware();
    } catch (err: any) {
      toast.error(`Sync failed: ${err?.message || 'Network error'}`, { id: toastId });
    } finally {
      setSyncing(false);
    }
  };

  const connected = Boolean(state?.connected && state?.hardware);
  const hw = state?.hardware;
  const profile = state?.profile;
  const autoEnforce = profile?.autoEnforceOnConnect ?? true;
  const switches = hw?.switches || profile?.switches || {};
  const ancMode = hw?.ancMode || profile?.ancMode || 'off';
  const eqPreset = hw?.eqPreset || profile?.eqPreset || 'balanced';
  const gestures = hw?.gestures || profile?.gestures || {};
  const spatialEnabled = Boolean(switches.spatialAudio);
  const hiResEnabled = Boolean(switches.highToneQuality);

  const checklist: ChecklistItem[] =
    state?.checklist && state.checklist.length > 0
      ? state.checklist
      : DEFAULT_CHECKLIST_KEYS.map((item) => ({
          key: item.key,
          label: item.label,
          status:
            item.key === 'caseBattery' || item.key === 'lhdcCodec'
              ? 'os_limited'
              : connected
                ? 'pending_sync'
                : 'disconnected',
          target: '—',
          actual: '—',
          locked: Boolean(profile?.lockedSettings?.[item.key] ?? true),
          lastVerifiedAt: null,
          note: item.defaultNote || null
        }));

  const handleToggleLock = async (key: string, nextLocked: boolean) => {
    const nextMap = { ...(profile?.lockedSettings || {}), [key]: nextLocked };
    await postEndpoint('/api/earbuds/profile', { lockedSettings: nextMap }, `${key} sync lock`);
  };

  const handleDiagnosticRun = async () => {
    sound.playClick();
    setDiagRunning(true);
    try {
      let parsed: any = diagCommand;
      try {
        parsed = JSON.parse(diagCommand);
      } catch {
        // Send raw string if plain text
      }
      const res = await fetch('/api/earbuds/diagnostic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: parsed })
      });
      const data = await res.json();
      setDiagOutput(JSON.stringify(data, null, 2));
      if (res.ok && !data.error) {
        toast.success('0x0F03 diagnostic command executed');
      } else {
        toast.error(data.error || 'Diagnostic command failed');
      }
    } catch (err: any) {
      const msg = err?.message || 'Request failed';
      setDiagOutput(JSON.stringify({ error: msg }, null, 2));
      toast.error(msg);
    } finally {
      setDiagRunning(false);
    }
  };

  return (
    <Tooltip.Provider delayDuration={200}>
      <div className="space-y-6 font-sans text-zinc-100">
        {/* TOP HARDWARE HEADER */}
        <section className="p-6 sm:p-7 space-y-6 bg-[#111114] border border-zinc-800 rounded-2xl">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div className="flex items-center gap-4">
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${
                  connected
                    ? 'bg-red-500/10 border-red-500/30 text-red-400'
                    : 'bg-[#18181b] border-zinc-800 text-zinc-400'
                }`}
              >
                {connected ? <Headphones className="w-6 h-6" /> : <BluetoothOff className="w-6 h-6" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold tracking-tight text-zinc-50">
                    {hw?.deviceName || 'OnePlus Buds 4'}
                  </h1>
                  <span className="px-2 py-0.5 rounded-md bg-[#18181b] border border-zinc-800 text-[11px] font-mono tabular-nums text-zinc-400">
                    065414
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                      connected
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-zinc-500'}`} />
                    {connected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  Firmware{' '}
                  <span className="font-mono tabular-nums text-zinc-300">
                    {connected && hw?.firmware ? hw.firmware : '—'}
                  </span>{' '}
                  • Codec{' '}
                  <span className="font-mono tabular-nums text-zinc-300">
                    {connected && hw?.codec ? hw.codec : '—'}
                  </span>{' '}
                  (macOS CoreAudio outputs AAC-LC)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#18181b] border border-zinc-800">
                <span className="text-xs font-medium text-zinc-200">Auto-Enforce on Connect</span>
                <RadixSwitch
                  checked={autoEnforce}
                  ariaLabel="Auto-Enforce on Connect"
                  onCheckedChange={(val) =>
                    postEndpoint('/api/earbuds/profile', { autoEnforceOnConnect: val }, 'Auto-Enforce on Connect')
                  }
                />
              </div>

              <button
                type="button"
                onClick={handleSyncVerifyAll}
                disabled={syncing || !connected}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Syncing...' : 'Sync & Verify All'}</span>
              </button>
            </div>
          </div>

          {hw?.multipointLockout && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-amber-300">Multipoint Lockout Detected:</span> A paired phone
                (HeyMelody) is holding the active control session and overriding Mac writes. Disconnect the phone or
                disable Dual Connection in Touch & Features.
              </div>
            </div>
          )}

          {/* L/R Battery Bars, Wear, RF & Multipoint */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {(['left', 'right'] as const).map((side) => {
              const bud = side === 'left' ? hw?.left : hw?.right;
              const pct = connected && bud?.battery != null ? bud.battery : null;
              return (
                <div key={side} className="p-4 rounded-xl bg-[#18181b] border border-zinc-800/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-medium">{side === 'left' ? 'Left Earbud' : 'Right Earbud'}</span>
                    {bud?.charging ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <BatteryCharging className="w-3.5 h-3.5" /> Charging
                      </span>
                    ) : (
                      <Battery className="w-3.5 h-3.5 text-zinc-500" />
                    )}
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold font-mono tabular-nums text-zinc-50">
                      {pct != null ? `${pct}%` : '—'}
                    </span>
                    <span className="text-xs text-zinc-400">{connected ? formatWear(bud?.wear) : '—'}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${pct != null ? Math.max(0, Math.min(100, pct)) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="p-4 rounded-xl bg-[#18181b] border border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-medium">RF Link</span>
                <Radio className="w-3.5 h-3.5 text-zinc-500" />
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-zinc-50">
                {connected && btStats?.rssi_dbm != null ? `${btStats.rssi_dbm} dBm` : '—'}
              </div>
              <div className="text-xs text-zinc-400">
                Bitrate:{' '}
                <span className="font-mono tabular-nums text-zinc-200">
                  {connected && btStats?.rate_kbps != null ? `${btStats.rate_kbps} Kbps` : '—'}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#18181b] border border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-medium">Multipoint Hosts</span>
                <Bluetooth className="w-3.5 h-3.5 text-zinc-500" />
              </div>
              <div className="text-sm font-semibold text-zinc-100 truncate">
                {connected && hw?.multipointDevices && hw.multipointDevices.length > 0
                  ? hw.multipointDevices.map((d) => d.name).join(', ')
                  : connected
                    ? 'Mac Only'
                    : '—'}
              </div>
              <div className="text-xs text-zinc-400">
                Last Sync:{' '}
                <span className="font-mono tabular-nums text-zinc-200">
                  {state?.lastSyncAt ? new Date(state.lastSyncAt).toLocaleTimeString() : '—'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* RADIX TABBED STUDIO */}
        <Tabs.Root defaultValue="persistence" className="space-y-6">
          <Tabs.List
            aria-label="OnePlus Buds 4 Studio Sections"
            className="grid grid-cols-2 lg:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-[#111114] border border-zinc-800"
          >
            {[
              { value: 'persistence', label: 'Persistence & Controls', icon: Shield },
              { value: 'sound', label: 'Sound & EQ', icon: Sliders },
              { value: 'touch', label: 'Touch & Features', icon: Hand },
              { value: 'diagnostics', label: 'Diagnostics & Utilities', icon: Wrench }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <Tabs.Trigger
                  key={tab.value}
                  value={tab.value}
                  onClick={() => sound.playClick()}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 transition-all data-[state=active]:bg-red-500/15 data-[state=active]:text-white data-[state=active]:border data-[state=active]:border-red-500/50 hover:text-zinc-200 cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </Tabs.Trigger>
              );
            })}
          </Tabs.List>

          {/* TAB 1: PERSISTENCE & QUICK CONTROLS */}
          <Tabs.Content value="persistence" className="space-y-6 focus:outline-none">
            {/* One-Bud-Out Continuous Mode Banner */}
            <section className="p-5 sm:p-6 bg-[#111114] border border-zinc-800 rounded-2xl">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-base font-bold text-zinc-50 flex items-center gap-2">
                      <Headphones className="w-4 h-4 text-emerald-400" />
                      One-Bud-Out Continuous Mode
                    </h2>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        !switches.wearDetection && profile?.lockedSettings?.wearDetection !== false
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      }`}
                    >
                      {!switches.wearDetection && profile?.lockedSettings?.wearDetection !== false
                        ? 'In-Ear Detection OFF (Locked)'
                        : switches.wearDetection
                          ? 'In-Ear Detection ON (Drops Audio on Removal)'
                          : 'Unlocked'}
                    </span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[#18181b] text-zinc-300 border-zinc-800">
                      ANC Auto-Heal: {profile?.lockedSettings?.ancMode !== false ? 'Active' : 'Off'}
                      {typeof state?.autoHealedCount === 'number' && state.autoHealedCount > 0 ? (
                        <span className="font-mono tabular-nums ml-1">({state.autoHealedCount} healed)</span>
                      ) : null}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Keeps In-Ear Detection (<span className="font-mono">0x05</span>) disabled and auto-heals
                    ANC/EQ/BassWave if removing or reinserting one earbud (or phone multipoint) causes firmware drift.
                  </p>
                </div>

                {(Boolean(switches.wearDetection) ||
                  profile?.lockedSettings?.wearDetection === false ||
                  profile?.lockedSettings?.ancMode === false) && (
                  <button
                    type="button"
                    onClick={() => {
                      postEndpoint(
                        '/api/earbuds/switch',
                        { feature: 'wearDetection', enabled: false },
                        'Disable In-Ear Detection'
                      );
                      postEndpoint(
                        '/api/earbuds/profile',
                        {
                          autoEnforceOnConnect: true,
                          switches: { ...(profile?.switches || {}), wearDetection: false },
                          lockedSettings: { ...(profile?.lockedSettings || {}), wearDetection: true, ancMode: true }
                        },
                        'Enable & Lock One-Bud-Out Mode'
                      );
                    }}
                    className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Enable & Lock One-Bud-Out Mode
                  </button>
                )}
              </div>
            </section>

            {/* Noise Control Segmented Cards */}
            <section className="p-6 space-y-4 bg-[#111114] border border-zinc-800 rounded-2xl">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <div>
                  <h2 className="text-base font-bold text-zinc-50 flex items-center gap-2">
                    <Ear className="w-4 h-4 text-red-400" />
                    Noise Control (<span className="font-mono text-sm">0x0404</span>)
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Select an active listening mode; verified against <span className="font-mono">0x010C</span> read-back.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#18181b] border border-zinc-800 text-xs font-semibold uppercase text-zinc-200">
                  {ancMode}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {ANC_MODES.map((m) => {
                  const active = ancMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => postEndpoint('/api/earbuds/anc', { mode: m.id }, `ANC: ${m.label}`)}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-red-500/15 border-red-500 text-white'
                          : 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-semibold">{m.label}</span>
                        {active && <CheckCircle2 className="w-3.5 h-3.5 text-red-400 shrink-0" />}
                      </div>
                      <span className="text-[11px] text-zinc-400 leading-tight">{m.desc}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Persistence Checklist */}
            <section className="p-6 sm:p-7 space-y-5 bg-[#111114] border border-zinc-800 rounded-2xl">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <h2 className="text-lg font-bold text-zinc-50 flex items-center gap-2.5">
                    <Shield className="w-5 h-5 text-emerald-400" />
                    Persistence & Verification Checklist
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Check "Keep Synced" to lock any setting into your persistent Mac profile.
                  </p>
                </div>
                <div className="text-xs font-mono tabular-nums text-zinc-300">
                  {checklist.filter((c) => c.status === 'persisted_on_bud' || c.status === 'auto_enforced_mac').length}{' '}
                  / {checklist.length} Verified
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      <th className="py-2.5 pr-3">Keep Synced</th>
                      <th className="py-2.5 px-3">Setting</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Target</th>
                      <th className="py-2.5 px-3">Actual Read-Back</th>
                      <th className="py-2.5 pl-3 text-right">Last Verified</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-xs">
                    {checklist.map((item) => {
                      const badge = getStatusBadge(item.status);
                      return (
                        <tr key={item.key} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 pr-3">
                            <Checkbox.Root
                              checked={item.locked}
                              onCheckedChange={(checked) => handleToggleLock(item.key, Boolean(checked))}
                              aria-label={`Keep ${item.label} synced`}
                              className="w-5 h-5 rounded border border-zinc-700 bg-[#18181b] flex items-center justify-center data-[state=checked]:bg-red-500/20 data-[state=checked]:border-red-500 cursor-pointer"
                            >
                              <Checkbox.Indicator>
                                <Check className="w-3.5 h-3.5 text-red-400" />
                              </Checkbox.Indicator>
                            </Checkbox.Root>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-zinc-100">{item.label}</div>
                            {item.note && <div className="text-[11px] text-zinc-400 mt-0.5">{item.note}</div>}
                            {item.mismatch && <div className="text-[11px] text-amber-400 mt-0.5">{item.mismatch}</div>}
                          </td>
                          <td className="py-3 px-3">
                            <Tooltip.Root>
                              <Tooltip.Trigger asChild>
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-help ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                              </Tooltip.Trigger>
                              <Tooltip.Portal>
                                <Tooltip.Content
                                  sideOffset={6}
                                  className="z-50 max-w-xs rounded-xl bg-[#18181b] border border-zinc-700 px-3 py-2 text-xs text-zinc-200 shadow-xl"
                                >
                                  {badge.hint}
                                </Tooltip.Content>
                              </Tooltip.Portal>
                            </Tooltip.Root>
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums text-zinc-300">{formatChecklistValue(item.target)}</td>
                          <td className="py-3 px-3 font-mono tabular-nums text-zinc-100">{formatChecklistValue(item.actual)}</td>
                          <td className="py-3 pl-3 text-right font-mono tabular-nums text-zinc-400">
                            {item.lastVerifiedAt ? new Date(item.lastVerifiedAt).toLocaleTimeString() : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </Tabs.Content>

          {/* TAB 2: SOUND & EQ */}
          <Tabs.Content value="sound" className="space-y-6 focus:outline-none">
            <section className="p-6 sm:p-7 space-y-6 bg-[#111114] border border-zinc-800 rounded-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
                <div>
                  <h2 className="text-lg font-bold text-zinc-50 flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-red-400" />
                    6-Band Parametric Equalizer & BassWave
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    OnePlus Buds 4 native bands:{' '}
                    <span className="font-mono tabular-nums text-zinc-300">
                      250 Hz, 1 kHz, 2 kHz, 4 kHz, 8 kHz, 16 kHz (±6 dB)
                    </span>
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#18181b] border border-zinc-800 text-xs font-semibold uppercase text-zinc-200">
                  {eqPreset.replace('_', ' ')}
                </span>
              </div>

              {/* Presets */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {EQ_PRESETS.map((p) => {
                  const active = eqPreset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => postEndpoint('/api/earbuds/eq', { preset: p.id }, `EQ Preset: ${p.label}`)}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-red-500/15 border-red-500 text-white'
                          : 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700'
                      }`}
                    >
                      <div className="text-xs font-semibold">{p.label}</div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">{p.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* Live SVG Frequency Response Curve */}
              <EqResponseCurve bands={bands} />

              {/* 6-Band Radix Sliders */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {bands.map((b, idx) => (
                  <div
                    key={b.freq}
                    className="flex flex-col items-center justify-between p-4 rounded-xl bg-[#18181b] border border-zinc-800/80 space-y-3"
                  >
                    <span className="text-xs font-mono tabular-nums font-bold text-red-400">
                      {b.gain > 0 ? `+${b.gain}` : b.gain} dB
                    </span>
                    <Slider.Root
                      orientation="vertical"
                      min={-6}
                      max={6}
                      step={1}
                      value={[b.gain]}
                      aria-label={`${formatFreq(b.freq)} gain`}
                      onValueChange={([val]) => {
                        setBands((prev) => prev.map((band, i) => (i === idx ? { ...band, gain: val } : band)));
                      }}
                      onValueCommit={(vals) => {
                        const nextBands = bands.map((band, i) => (i === idx ? { ...band, gain: vals[0] } : band));
                        postEndpoint('/api/earbuds/custom-eq', { bands: nextBands }, 'Custom 6-Band EQ');
                      }}
                      className="relative flex flex-col items-center select-none touch-none w-5 h-28 cursor-pointer"
                    >
                      <Slider.Track className="bg-zinc-700 relative grow rounded-full w-1.5">
                        <Slider.Range className="absolute bg-red-500 rounded-full w-full" />
                      </Slider.Track>
                      <Slider.Thumb className="block w-4 h-4 bg-white border-2 border-red-500 rounded-full focus:outline-none" />
                    </Slider.Root>
                    <span className="text-[11px] font-mono tabular-nums text-zinc-400">{formatFreq(b.freq)}</span>
                  </div>
                ))}
              </div>

              {/* BassWave + Spatial Audio */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/[0.08]">
                <div className="p-4 rounded-xl bg-[#18181b] border border-zinc-800/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-100">
                      BassWave Dynamic Bass (<span className="font-mono">0x041B</span>)
                    </span>
                    <span className="text-xs font-mono tabular-nums text-red-400 font-semibold">
                      {bassWave > 0 ? `+${bassWave}` : bassWave}
                    </span>
                  </div>
                  <Slider.Root
                    min={-5}
                    max={5}
                    step={1}
                    value={[bassWave]}
                    aria-label="BassWave level"
                    onValueChange={([val]) => setBassWave(val)}
                    onValueCommit={([val]) => postEndpoint('/api/earbuds/basswave', { level: val }, `BassWave ${val}`)}
                    className="relative flex items-center select-none touch-none w-full h-5 cursor-pointer"
                  >
                    <Slider.Track className="bg-zinc-700 relative grow rounded-full h-1.5">
                      <Slider.Range className="absolute bg-red-500 rounded-full h-full" />
                    </Slider.Track>
                    <Slider.Thumb className="block w-4 h-4 bg-white border-2 border-red-500 rounded-full focus:outline-none" />
                  </Slider.Root>
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-zinc-400">
                    <span>-5</span>
                    <span>0</span>
                    <span>+5</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#18181b] border border-zinc-800/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-zinc-100">Spatial Audio (Fixed 3D)</div>
                      <div className="text-[11px] text-zinc-400">
                        Off / Fixed 3D only (Buds 4 has no head-tracking IMU)
                      </div>
                    </div>
                    <RadixSwitch
                      checked={spatialEnabled}
                      ariaLabel="Spatial Audio Fixed 3D"
                      onCheckedChange={(val) =>
                        postEndpoint(
                          '/api/earbuds/switch',
                          { feature: 'spatialAudio', enabled: val },
                          `Spatial 3D ${val ? 'On' : 'Off'}`
                        )
                      }
                    />
                  </div>
                  {hiResEnabled && (
                    <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-center gap-2">
                      <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Hi-Res (0x18) is mutually exclusive with Spatial 3D on Buds 4 firmware.</span>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </Tabs.Content>

          {/* TAB 3: TOUCH & FEATURES */}
          <Tabs.Content value="touch" className="space-y-6 focus:outline-none">
            <section className="p-6 space-y-5 bg-[#111114] border border-zinc-800 rounded-2xl">
              <div className="border-b border-white/[0.08] pb-3">
                <h2 className="text-base font-bold text-zinc-50">
                  Touch & Slide Gesture Remapper (<span className="font-mono text-sm">0x0401</span>)
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Remap Left and Right bud stem tap, press-and-hold, volume slide, and call controls.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(['left', 'right'] as const).map((side) => (
                  <div key={side} className="p-4 rounded-xl bg-[#18181b] border border-zinc-800/80 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-red-400" />
                      {side === 'left' ? 'Left Earbud' : 'Right Earbud'}
                    </div>
                    {GESTURE_ACTIONS.map((g) => {
                      const currentVal = gestures?.[side]?.[g.id] || GESTURE_FUNCTIONS[g.id][0].id;
                      return (
                        <div key={g.id} className="flex items-center justify-between gap-3">
                          <span className="text-xs text-zinc-300">{g.label}</span>
                          <Select.Root
                            value={currentVal}
                            onValueChange={(val) =>
                              postEndpoint(
                                '/api/earbuds/gesture',
                                { side, action: g.id, function: val },
                                `${side === 'left' ? 'Left' : 'Right'} ${g.label}`
                              )
                            }
                          >
                            <Select.Trigger
                              aria-label={`${side} ${g.label}`}
                              className="inline-flex items-center justify-between gap-2 bg-[#111114] border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 min-w-[180px] hover:border-zinc-500 focus:outline-none cursor-pointer"
                            >
                              <Select.Value />
                              <Select.Icon>
                                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                              </Select.Icon>
                            </Select.Trigger>
                            <Select.Portal>
                              <Select.Content className="z-50 overflow-hidden rounded-xl bg-[#18181b] border border-zinc-700 shadow-2xl">
                                <Select.Viewport className="p-1">
                                  {GESTURE_FUNCTIONS[g.id].map((fn) => (
                                    <Select.Item
                                      key={fn.id}
                                      value={fn.id}
                                      className="relative flex items-center justify-between px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-red-500/15 focus:bg-red-500/15 focus:outline-none cursor-pointer"
                                    >
                                      <Select.ItemText>{fn.label}</Select.ItemText>
                                      <Select.ItemIndicator>
                                        <Check className="w-3.5 h-3.5 text-red-400 ml-2" />
                                      </Select.ItemIndicator>
                                    </Select.Item>
                                  ))}
                                </Select.Viewport>
                              </Select.Content>
                            </Select.Portal>
                          </Select.Root>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </section>

            {/* Feature Switches + Prompt Volume */}
            <section className="p-6 space-y-5 bg-[#111114] border border-zinc-800 rounded-2xl">
              <div className="border-b border-white/[0.08] pb-3">
                <h2 className="text-base font-bold text-zinc-50 flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-red-400" />
                  Hardware Feature Switches (<span className="font-mono text-sm">0x0403</span>) & Prompt Volume
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {FEATURE_SWITCHES.map((sw) => (
                  <div
                    key={sw.key}
                    className="p-4 rounded-xl bg-[#18181b] border border-zinc-800/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-zinc-100 truncate">{sw.label}</span>
                        <span className="text-[10px] font-mono text-zinc-500">{sw.opcode}</span>
                        <Tooltip.Root>
                          <Tooltip.Trigger asChild>
                            <button type="button" className="text-zinc-400 hover:text-zinc-200 shrink-0 cursor-help">
                              <HelpCircle className="w-3.5 h-3.5" />
                            </button>
                          </Tooltip.Trigger>
                          <Tooltip.Portal>
                            <Tooltip.Content
                              sideOffset={6}
                              className="z-50 max-w-xs rounded-xl bg-[#18181b] border border-zinc-700 px-3 py-2 text-xs text-zinc-200 shadow-xl"
                            >
                              {sw.tooltip}
                            </Tooltip.Content>
                          </Tooltip.Portal>
                        </Tooltip.Root>
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">{sw.desc}</div>
                    </div>
                    <RadixSwitch
                      checked={Boolean(switches[sw.key])}
                      ariaLabel={sw.label}
                      onCheckedChange={(val) =>
                        postEndpoint('/api/earbuds/switch', { feature: sw.key, enabled: val }, sw.label)
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-zinc-100">
                    Voice Prompt & Tone Volume (<span className="font-mono">0x0427</span>)
                  </div>
                  <div className="text-xs text-zinc-400">
                    Current Target:{' '}
                    <span className="font-mono tabular-nums text-zinc-200">
                      {promptVolume * 10}% (Step {promptVolume}/10)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-1 max-w-sm">
                  <span className="text-xs font-mono tabular-nums text-zinc-400">10%</span>
                  <Slider.Root
                    min={1}
                    max={10}
                    step={1}
                    value={[promptVolume]}
                    aria-label="Prompt volume"
                    onValueChange={([val]) => setPromptVolume(val)}
                    onValueCommit={([val]) =>
                      postEndpoint('/api/earbuds/prompt-volume', { volume: val }, `Prompt Volume ${val * 10}%`)
                    }
                    className="relative flex items-center select-none touch-none w-full h-5 cursor-pointer"
                  >
                    <Slider.Track className="bg-zinc-700 relative grow rounded-full h-1.5">
                      <Slider.Range className="absolute bg-red-500 rounded-full h-full" />
                    </Slider.Track>
                    <Slider.Thumb className="block w-4 h-4 bg-white border-2 border-red-500 rounded-full focus:outline-none" />
                  </Slider.Root>
                  <span className="text-xs font-mono tabular-nums text-zinc-400">100%</span>
                </div>
              </div>
            </section>
          </Tabs.Content>

          {/* TAB 4: DIAGNOSTICS & UTILITIES */}
          <Tabs.Content value="diagnostics" className="space-y-6 focus:outline-none">
            <section className="p-6 space-y-5 bg-[#111114] border border-zinc-800 rounded-2xl">
              <div className="border-b border-white/[0.08] pb-3">
                <h2 className="text-base font-bold text-zinc-50">Utilities & Diagnostics</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#18181b] border border-zinc-800/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-zinc-100 flex items-center gap-2">
                      <BellRing className="w-4 h-4 text-amber-400" />
                      Find My Buds (<span className="font-mono">0x0400</span>)
                    </div>
                    {ringingSide && <span className="text-xs text-amber-400">Ringing {ringingSide}</span>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = ringingSide === 'left' ? null : 'left';
                        setRingingSide(next);
                        postEndpoint('/api/earbuds/find', { side: 'left', active: next === 'left' }, 'Ring Left Bud');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        ringingSide === 'left'
                          ? 'bg-red-500 text-white border-red-500'
                          : 'bg-[#111114] text-zinc-200 border-zinc-700 hover:border-zinc-500'
                      }`}
                    >
                      {ringingSide === 'left' ? 'Stop Left' : 'Ring Left'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = ringingSide === 'right' ? null : 'right';
                        setRingingSide(next);
                        postEndpoint('/api/earbuds/find', { side: 'right', active: next === 'right' }, 'Ring Right Bud');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        ringingSide === 'right'
                          ? 'bg-red-500 text-white border-red-500'
                          : 'bg-[#111114] text-zinc-200 border-zinc-700 hover:border-zinc-500'
                      }`}
                    >
                      {ringingSide === 'right' ? 'Stop Right' : 'Ring Right'}
                    </button>
                    {ringingSide && (
                      <button
                        type="button"
                        onClick={() => {
                          setRingingSide(null);
                          postEndpoint('/api/earbuds/find', { side: 'stop', active: false }, 'Stop Ringing');
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-300 hover:text-white cursor-pointer"
                      >
                        Stop All
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#18181b] border border-zinc-800/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-zinc-100">
                      Ear-Tip Fit Test (<span className="font-mono">0x0405</span>)
                    </div>
                    <span className="text-xs text-zinc-400">
                      {hw?.fitTestResult || (fitTesting ? 'Testing seal...' : 'Ready')}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !fitTesting;
                        setFitTesting(next);
                        postEndpoint('/api/earbuds/fit-test', { action: next ? 'start' : 'stop' }, 'Ear-Tip Fit Test');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        fitTesting
                          ? 'bg-red-500 text-white border-red-500'
                          : 'bg-[#111114] text-zinc-200 border-zinc-700 hover:border-zinc-500'
                      }`}
                    >
                      {fitTesting ? 'Stop Fit Test' : 'Start Fit Test'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#18181b] border border-zinc-800/80 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                  <Terminal className="w-4 h-4 text-zinc-400" />
                  <span>
                    Hidden Diagnostic Console (Opcode <span className="font-mono">0x0F03</span> JSON Runner)
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={diagCommand}
                    onChange={(e) => setDiagCommand(e.target.value)}
                    placeholder='{"cmd":"get_status"}'
                    className="flex-1 bg-[#111114] border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100 focus:outline-none focus:border-red-500"
                  />
                  <button
                    type="button"
                    disabled={diagRunning}
                    onClick={handleDiagnosticRun}
                    className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {diagRunning ? 'Running...' : 'Run 0x0F03'}
                  </button>
                </div>
                {diagOutput && (
                  <pre className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-emerald-400 overflow-x-auto max-h-56">
                    {diagOutput}
                  </pre>
                )}
              </div>
            </section>
          </Tabs.Content>
        </Tabs.Root>
      </div>
    </Tooltip.Provider>
  );
};
