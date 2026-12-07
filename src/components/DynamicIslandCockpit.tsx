import React, { useState } from 'react';
import { Sparkles, Cpu, Headphones, Shield, Zap, ChevronDown, ChevronUp, Mic, MicOff, RefreshCw, Layers } from 'lucide-react';
import { StatusLed, CyberBadge } from './UIElements';
import { sound } from '../utils/audio';

interface DynamicIslandProps {
  stats: any;
  healthScore: number;
  triggerAction: (action: string, payload: any, label: string) => void;
  loadingAction: string | null;
  onOpenSpecs: () => void;
}

export const DynamicIslandCockpit: React.FC<DynamicIslandProps> = ({
  stats,
  healthScore,
  triggerAction,
  loadingAction,
  onOpenSpecs
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const m4 = stats?.m4Telemetry || { watts: '3.8', tempC: '30.6', chipBrand: 'Apple M4' };
  const buds = stats?.onePlusBuds || null;
  const budsConnected = Boolean(buds && buds.connected !== false);
  const micMuted = !!stats?.micMuted;

  const handleToggleExpand = () => {
    sound.playClick();
    setIsExpanded(!isExpanded);
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 z-30 transition-all duration-300">
      <div
        className={`rounded-3xl border transition-all duration-300 backdrop-blur-3xl shadow-2xl relative overflow-hidden ${
          isExpanded
            ? 'bg-[#0a0d14]/95 border-white/20 p-6 sm:p-8 space-y-6'
            : 'bg-[#05070a]/90 border-white/10 hover:border-white/20 p-3 sm:px-6 sm:py-3.5 shadow-black/80'
        }`}
      >
        {/* Specular sheen highlight */}
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-96 h-16 bg-white/[0.04] blur-xl rounded-full pointer-events-none" />

        {/* Compact Bar (Always Visible) */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          
          {/* Left: Chip & Health Score Pill */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                sound.playClick();
                onOpenSpecs();
              }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-xs font-mono font-bold text-white transition-all active:scale-95"
            >
              <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#06b6d4] animate-pulse" />
              <span>{stats?.specs?.chip || 'Apple M4'}</span>
              <span className="text-[10px] text-cyan-400 px-1.5 py-0.2 rounded bg-cyan-500/10 font-normal">
                {m4.watts}W
              </span>
            </button>

            <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-slate-400">
              <span className="text-emerald-400 font-bold">{healthScore}%</span>
              <span>Health</span>
            </div>
          </div>

          {/* Center: Live Memory & OnePlus Earbud Quick Status */}
          <div className="flex items-center gap-4 text-xs font-mono">
            {/* RAM glance */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-xl bg-white/[0.02] border border-white/[0.04]">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-slate-300">{stats?.ram?.usedGb || '6.0'}GB / {stats?.ram?.totalGb || '12'}GB</span>
            </div>

            {/* OnePlus Earbuds glance */}
            <div className={`flex items-center gap-2 px-3 py-1 rounded-xl border tabular-nums ${
              budsConnected
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                : 'bg-white/[0.03] border-white/10 text-slate-400'
            }`}>
              <Headphones className="w-3.5 h-3.5" />
              <span className="font-semibold">
                {budsConnected && buds?.battery != null ? `${buds.battery}%` : '—'}
              </span>
              <span className="text-[10px] text-slate-400 hidden sm:inline">
                ({budsConnected ? (buds?.deviceName || 'Buds 4') : 'Disconnected'})
              </span>
            </div>

            {/* Mic Lockdown glance */}
            <button
              onClick={() => triggerAction('toggle-mic', {}, 'Toggle Hardware Microphone')}
              title="Click to toggle hardware mic lockdown"
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-mono border transition-all ${
                micMuted
                  ? 'bg-rose-500/15 text-rose-400 border-rose-500/30 animate-pulse'
                  : 'bg-white/[0.03] text-slate-400 hover:text-white border-white/10'
              }`}
            >
              {micMuted ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3 text-emerald-400" />}
              <span>{micMuted ? 'Muted' : 'Mic On'}</span>
            </button>
          </div>

          {/* Right: Quick Sweep & Expand Chevron */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => triggerAction('boost-quick', {}, 'Instant Mac Sweep')}
              disabled={loadingAction === 'boost-quick'}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs font-mono shadow-md shadow-cyan-950/40 active:scale-95 transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{loadingAction === 'boost-quick' ? 'Sweeping...' : 'Sweep (⌘B)'}</span>
            </button>

            <button
              onClick={handleToggleExpand}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              title={isExpanded ? 'Collapse Cockpit' : 'Expand Dynamic Telemetry'}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

        </div>

        {/* Expanded Telemetry Drawer */}
        {isExpanded && (
          <div className="pt-4 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-6 animate-in fade-in duration-200">
            
            {/* Column 1: Apple Silicon M4 Power Plane */}
            <div className="space-y-3 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
              <div className="flex justify-between items-center text-xs font-mono text-slate-400">
                <span className="text-cyan-400 font-bold flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" /> M4 SoC Power Plane
                </span>
                <span>{m4.tempC}°C Temp</span>
              </div>
              <div className="text-2xl font-black font-mono text-white">
                {m4.watts} <span className="text-xs font-normal text-slate-400">Watts Draw</span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>Bus Voltage:</span>
                  <span className="text-white">{m4.voltV || '12.7'} V</span>
                </div>
                <div className="flex justify-between">
                  <span>Battery Health:</span>
                  <span className="text-emerald-400">{m4.health || '100%'} ({m4.cycles || 121} cycles)</span>
                </div>
              </div>
            </div>

            {/* Column 2: OnePlus Buds 4 Telemetry */}
            <div className="space-y-3 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04] tabular-nums">
              <div className="flex justify-between items-center text-xs font-mono text-slate-400">
                <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <Headphones className="w-3.5 h-3.5" /> OnePlus RF Link
                </span>
                <span>{budsConnected && buds?.rssi_dbm != null ? `${buds.rssi_dbm} dBm` : '—'}</span>
              </div>
              <div className="text-2xl font-black font-mono text-white">
                {budsConnected && buds?.battery != null ? `${buds.battery}%` : '—'}{' '}
                <span className="text-xs font-normal text-slate-400">
                  {budsConnected ? 'Battery Level' : 'Disconnected'}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>Audio Codec:</span>
                  <span className="text-white">{budsConnected && buds?.codec ? buds.codec : '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Bitrate:</span>
                  <span className="text-slate-200">
                    {budsConnected && buds?.rate_kbps != null ? `${buds.rate_kbps} Kbps` : '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* Column 3: Quick Action Buttons */}
            <div className="space-y-2 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04] flex flex-col justify-between">
              <span className="text-xs font-mono font-bold text-slate-300">Quick Operations</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => triggerAction('boss-key-reap', {}, 'Focus Mode')}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-[11px] font-mono text-left text-slate-300 transition-colors"
                >
                  Boss Key Focus
                </button>
                <button
                  onClick={() => triggerAction('clean-dev-caches', {}, 'Flush Caches')}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-[11px] font-mono text-left text-cyan-400 transition-colors"
                >
                  Flush Caches
                </button>
                <button
                  onClick={() => triggerAction('shred-clipboard', {}, 'Shred Clipboard')}
                  className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-[11px] font-mono text-left text-rose-400 transition-colors"
                >
                  Shred Clip
                </button>
                <button
                  onClick={() => triggerAction('flush-dns', {}, 'Flush DNS')}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-[11px] font-mono text-left text-emerald-400 transition-colors"
                >
                  Flush DNS
                </button>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
