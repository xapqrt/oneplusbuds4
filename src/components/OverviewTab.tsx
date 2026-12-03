import React, { useState } from 'react';
import {
  Sparkles,
  Cpu,
  HardDrive,
  Flame,
  Battery,
  Coffee,
  Terminal,
  Chrome,
  ShieldAlert,
  Clipboard,
  BedDouble,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Globe,
  Bot
} from 'lucide-react';
import { HoloCard, TactileButton, CyberBadge, StatusLed } from './UIElements';
import { BlackHole3D } from './BlackHole3D';
import { Tilt3DCard } from './Tilt3DCard';
import { MultiBrowserHub } from './MultiBrowserHub';
import { RadialGauge } from './RadialGauge';
import { SparklineChart } from './SparklineChart';
import { M4TelemetryCard } from './M4TelemetryCard';
import { M4DieArchitectVisualizer } from './M4DieArchitectVisualizer';
import { BatteryDegradationStudio } from './BatteryDegradationStudio';

interface SleepBlockerItem {
  pid: string;
  name: string;
  assertion: string;
  details: string;
}

interface ChromeTabItem {
  title: string;
  url: string;
  domain: string;
}

interface OverviewTabProps {
  stats: any;
  healthScore: number;
  cpuHistory: number[];
  logs: Array<{ id: string; time: string; text: string; type: string }>;
  loadingAction: string | null;
  triggerAction: (action: string, payload: Record<string, any>, label: string) => void;
  onOpenAI: () => void;
  onOpenSupernova: () => void;
  recentActionStatus?: { action: string; message: string; timestamp: string } | null;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  stats,
  healthScore,
  cpuHistory,
  logs,
  loadingAction,
  triggerAction,
  onOpenAI,
  onOpenSupernova,
  recentActionStatus
}) => {
  const [customCaffeineMin, setCustomCaffeineMin] = useState('45');

  return (
    <div className="space-y-10 animate-in fade-in duration-200">
      {/* 1. Velocity Hero Banner */}
      <HoloCard className="p-8 sm:p-12">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 relative z-10">
          <div className="space-y-3 min-w-0 flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <CyberBadge variant="emerald" size="sm">
                <StatusLed color="green" size="sm" />
                {healthScore}% VELOCITY SCORE
              </CyberBadge>
              <span className="text-xs text-slate-400 font-mono">Uptime: {stats?.uptime || 'Online'}</span>
              <span className="text-xs text-slate-500 font-mono">• {stats?.specs?.osVersion}</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
              Apple Silicon Velocity Engine
            </h2>
            <p className="text-base text-slate-400 max-w-2xl leading-relaxed">
              Real-time hardware telemetry and background memory guardian active. Direct visibility into Chrome tab memory, APFS storage volumes, and sleep wake locks.
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col items-center lg:items-end gap-4">
            {/* 3D Cosmic Black Hole Visualization */}
            <div className="w-64 h-48 sm:w-72 sm:h-52 relative flex items-center justify-center -my-4">
              <BlackHole3D
                isPurging={loadingAction !== null}
                activityLevel={Math.min(1, parseFloat(stats?.cpu?.load1 || "1.0") / 8)}
                className="w-full h-full"
              />
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <TactileButton
                variant="secondary"
                size="lg"
                icon={<Bot className="w-4 h-4" />}
                onClick={onOpenAI}
              >
                Ask AI Studio
              </TactileButton>

              <TactileButton
                variant="primary"
                size="lg"
                icon={<Sparkles className="w-4 h-4 text-slate-900" />}
                disabled={loadingAction !== null}
                onClick={() => triggerAction('boost-quick', {}, 'Instant Mac Sweep')}
              >
                One-Click Sweep
              </TactileButton>

              <button
                onClick={onOpenSupernova}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white text-sm font-bold tracking-tight shadow-[0_0_20px_rgba(244,63,94,0.35)] active:scale-95 transition-all flex items-center gap-2"
              >
                <span>⚡ Kill Everything</span>
              </button>
            </div>
          </div>
        </div>

        {/* Inline verification banner when sweep completes */}
        {recentActionStatus && recentActionStatus.action === 'boost-quick' && (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-3 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Verified Execution:</strong> {recentActionStatus.message}
            </span>
          </div>
        )}
      </HoloCard>

      {/* Apple Silicon M4 Deep Telemetry & Silicon Die Visualizer */}
      <M4TelemetryCard
        telemetry={stats?.m4Telemetry}
        loadAvg={stats?.cpu}
      />

      {/* Interactive Apple Silicon M4 Microarchitecture Floorplan & Thermal Heatmap */}
      <M4DieArchitectVisualizer
        telemetry={stats?.m4Telemetry}
        loadAvg={stats?.cpu}
      />

      {/* Apple Silicon Battery Longevity & Degradation Studio */}
      <BatteryDegradationStudio
        battery={stats?.battery}
        m4Telemetry={stats?.m4Telemetry}
      />

      {/* 2. Quick Power Action Cards (Chrome Reaper & Boss Key) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
        {/* Chrome Tab Memory Reaper */}
        <HoloCard className="p-8 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="p-4 rounded-2xl bg-white/[0.05] text-slate-200 border border-white/10 shrink-0 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]">
                <Chrome className="w-7 h-7" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-white">Chrome Tab Memory Reaper</h3>
                  <CyberBadge variant="slate" size="xs">SLEEP TABS</CyberBadge>
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">Puts inactive background tabs holding &gt;400MB to sleep. Never closes Chrome.</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
            {recentActionStatus && recentActionStatus.action === 'reap-chrome-tabs' ? (
              <span className="text-xs text-emerald-400 font-mono font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {recentActionStatus.message}
              </span>
            ) : (
              <span className="text-xs text-slate-400 font-mono">
                {stats?.chromeTabs?.length || 0} tabs currently monitored
              </span>
            )}

            <TactileButton
              variant="secondary"
              size="md"
              onClick={() => triggerAction('reap-chrome-tabs', {}, 'Reap Heavy Chrome Tabs')}
            >
              Reap Tabs
            </TactileButton>
          </div>
        </HoloCard>

        {/* Focus Mode / Boss Key */}
        <HoloCard className="p-8 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="p-4 rounded-2xl bg-white/[0.05] text-slate-200 border border-white/10 shrink-0 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-white">Focus Mode (Boss Key)</h3>
                  <CyberBadge variant="slate" size="xs">1-CLICK FOCUS</CyberBadge>
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">Terminates Discord, Slack, Spotify, Steam, and Zoom in 1 tap.</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
            {recentActionStatus && recentActionStatus.action === 'boss-key-reap' ? (
              <span className="text-xs text-emerald-400 font-mono font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {recentActionStatus.message}
              </span>
            ) : (
              <span className="text-xs text-slate-400 font-mono">Background distractors shielded</span>
            )}

            <TactileButton
              variant="secondary"
              size="md"
              onClick={() => triggerAction('boss-key-reap', {}, 'Focus Mode / Boss Key')}
            >
              Focus Now
            </TactileButton>
          </div>
        </HoloCard>
      </div>

      {/* 3. Core Metrics Grid (Spacious, Large Figures, Breathing Room) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Unified Memory */}
        <Tilt3DCard className="p-8 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-slate-300" /> Unified Memory
            </span>
            <span className="font-mono text-slate-200 font-semibold">{stats?.ram.percent ?? 0}%</span>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
                {stats?.ram.usedGb ?? '--'} <span className="text-sm font-normal text-slate-400">GB</span>
              </div>
              <div className="text-xs text-slate-400 mt-1 font-mono">
                of {stats?.ram.totalGb ?? '--'} GB Total
              </div>
            </div>
            <RadialGauge value={stats?.ram.percent ?? 0} size={88} strokeWidth={7} color="#ffffff" />
          </div>

          {/* Multi-segment Memory Distribution Bar */}
          {stats?.ram?.appMemoryGb && (
            <div className="space-y-2 pt-1">
              <div className="h-2 w-full bg-white/[0.08] rounded-full overflow-hidden flex shadow-inner">
                <div style={{ width: `${Math.round((parseFloat(stats.ram.appMemoryGb) / parseFloat(stats.ram.totalGb)) * 100)}%` }} className="bg-sky-400 h-full shadow-[0_0_8px_#38bdf8]" title="App Memory" />
                <div style={{ width: `${Math.round((parseFloat(stats.ram.wiredGb) / parseFloat(stats.ram.totalGb)) * 100)}%` }} className="bg-purple-400 h-full shadow-[0_0_8px_#c084fc]" title="Wired Memory" />
                <div style={{ width: `${Math.round((parseFloat(stats.ram.compressedGb || "0") / parseFloat(stats.ram.totalGb)) * 100)}%` }} className="bg-amber-400 h-full" title="Compressed" />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-sky-400" />App: {stats.ram.appMemoryGb}G</span>
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-purple-400" />Wired: {stats.ram.wiredGb}G</span>
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />Free: {stats.ram.freeGb}G</span>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Total: {stats?.ram.totalGb ?? '--'} GB</span>
            <span>Swap: {stats?.ram.swapUsedMb ?? 0} MB</span>
          </div>
        </Tilt3DCard>

        {/* APFS Storage */}
        <Tilt3DCard className="p-8 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-slate-300" /> Storage
            </span>
            <span className="font-mono text-slate-200 font-semibold">{stats?.disk.capacity ?? '--'}</span>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
                {stats?.disk.free ?? '--'} <span className="text-sm font-semibold text-emerald-400">FREE</span>
              </div>
              <div className="text-xs text-slate-400 mt-1 font-mono">
                Used: {stats?.disk.used ?? '--'}
              </div>
            </div>
            <RadialGauge value={parseInt(stats?.disk.capacity || '70', 10)} size={88} strokeWidth={7} color="#34d399" />
          </div>

          <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400">
            <span>APFS Encrypted</span>
            <span className="text-emerald-400 font-semibold">Optimal</span>
          </div>
        </Tilt3DCard>

        {/* CPU Load */}
        <Tilt3DCard className="p-8 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-slate-300" /> CPU Load
            </span>
            <span className="font-mono text-slate-200 font-semibold">{stats?.cpu.cores ?? 8} Cores</span>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight font-mono">
                {stats?.cpu.load1 ?? '0.00'}
              </div>
              <div className="text-xs text-slate-400 font-mono mt-1">
                5m: {stats?.cpu.load5} • 15m: {stats?.cpu.load15}
              </div>
            </div>
            <SparklineChart data={cpuHistory} color="#ffffff" height={46} width={120} />
          </div>

          <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Thermal: Normal</span>
            <span className="text-white font-semibold">Zero Lag</span>
          </div>
        </Tilt3DCard>

        {/* Power & Hardware */}
        <Tilt3DCard className="p-8 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span className="flex items-center gap-2">
              <Battery className="w-4 h-4 text-slate-300" /> Power & Hardware
            </span>
            <span className="font-mono text-slate-200 font-semibold">{stats?.battery.percent ?? 100}%</span>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
                {stats?.battery.state || 'Discharging'}
              </div>
              <div className="text-xs text-slate-400 mt-1 truncate max-w-[150px] font-mono">
                {stats?.battery.remaining || 'Calculating...'}
              </div>
            </div>
            <RadialGauge value={stats?.battery.percent ?? 100} size={88} strokeWidth={7} color="#38bdf8" />
          </div>

          <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400">
            <span className="truncate max-w-[130px]">{stats?.specs?.model}</span>
            <button
              onClick={() => triggerAction('wipe-clipboard', {}, 'Wipe Clipboard')}
              className="text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors font-medium"
            >
              <Clipboard className="w-3.5 h-3.5" /> Clear Clip
            </button>
          </div>
        </Tilt3DCard>
      </div>

      {/* 4. Multi-Browser Tab & Renderer Hub (Section B) */}
      <MultiBrowserHub
        tabs={stats?.chromeTabs || []}
        caches={stats?.browserCaches || {}}
        onKillTab={(tab) => triggerAction('close-browser-tab', { tabUrl: tab.url, tabTitle: tab.title, appName: tab.appName, browser: tab.browser }, 'Close ' + (tab.browser || 'Browser') + ' tab')}
        onCloseAllTabs={() => triggerAction('close-all-chrome-tabs', {}, 'Close All Background Tabs')}
        onReapHeavyTabs={() => triggerAction('reap-chrome-tabs', {}, 'Reap Heavy Tabs')}
        onFlushCaches={() => triggerAction('flush-browser-caches', {}, 'Flush All Browser Caches')}
        onRescanTabs={() => triggerAction('rescan-tabs', {}, 'Rescan Browser Tabs')}
      />

      {/* 5. macOS Sleep Blockers & Wake Assertion Inspector */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
              <BedDouble className="w-5 h-5 text-amber-400" /> macOS Sleep Blockers & Wake Assertion Inspector
            </h3>
            <p className="text-sm text-slate-400">
              Live apps preventing your Mac from deep sleeping when the lid is closed
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <TactileButton
              variant="secondary"
              size="sm"
              onClick={() => triggerAction('rescan-all', {}, 'Rescan Wake Assertions')}
            >
              ↻ Rescan
            </TactileButton>
            <CyberBadge variant={stats?.sleepBlockers?.length ? "amber" : "emerald"} size="sm">
              {stats?.sleepBlockers?.length || 0} ASSERTIONS ACTIVE
            </CyberBadge>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-2">
          {stats?.sleepBlockers && stats.sleepBlockers.length > 0 ? (
            stats.sleepBlockers.map((sb: SleepBlockerItem, idx: number) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-black/40 border border-white/[0.05] flex flex-col justify-between space-y-3 hover:border-white/15 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-white truncate">{sb.name}</span>
                  <span className="text-[10px] font-mono text-slate-500">PID {sb.pid}</span>
                </div>
                <div className="text-xs text-amber-300/90 font-mono truncate">{sb.assertion}</div>
                <div className="text-xs text-slate-400 truncate">{sb.details}</div>
              </div>
            ))
          ) : (
            <div className="p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 col-span-3 text-center flex items-center justify-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <span className="font-medium">No wake assertions active! Your Mac will sleep with zero background battery drain.</span>
            </div>
          )}
        </div>
      </HoloCard>

      {/* 6. Caffeinate Keep-Awake Engine */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="p-4 rounded-2xl bg-white/[0.05] border border-white/[0.08] text-slate-200 shadow-md">
              <Coffee className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-lg font-bold text-white">Caffeinate: Keep-Awake Engine</h3>
                <CyberBadge variant={stats?.isCaffeinated ? 'amber' : 'slate'} size="xs">
                  {stats?.isCaffeinated ? 'ACTIVE' : 'IDLE'}
                </CyberBadge>
              </div>
              <p className="text-sm text-slate-400 mt-1">Prevent macOS sleep during long downloads, compile tasks, or video streams</p>
            </div>
          </div>

          {stats?.isCaffeinated && (
            <TactileButton
              variant="danger"
              size="md"
              onClick={() => triggerAction('allow-sleep', {}, 'Allow Sleep')}
            >
              Allow Sleep Now
            </TactileButton>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/[0.06] text-xs font-mono">
          <span className="text-slate-400 font-sans text-xs mr-2 font-medium">Presets:</span>
          {[
            { label: '15m', sec: 900 },
            { label: '30m', sec: 1800 },
            { label: '1h', sec: 3600 },
            { label: '2h', sec: 7200 },
            { label: '4h', sec: 14400 },
            { label: 'Indefinite', sec: 0 },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => triggerAction('caffeinate', { duration: item.sec }, `Keep Awake for ${item.label}`)}
              className="px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] active:scale-[0.98] border border-white/[0.06] text-slate-300 hover:text-white transition-colors"
            >
              {item.label}
            </button>
          ))}

          <div className="flex items-center gap-2 ml-auto">
            <input
              type="number"
              value={customCaffeineMin}
              onChange={(e) => setCustomCaffeineMin(e.target.value)}
              placeholder="Mins"
              className="w-24 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-center font-mono text-slate-200 focus:outline-none focus:border-white/25"
            />
            <button
              onClick={() => triggerAction('caffeinate', { duration: parseInt(customCaffeineMin, 10) * 60 }, `Keep Awake for ${customCaffeineMin} mins`)}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
            >
              Set
            </button>
          </div>
        </div>
      </HoloCard>

      {/* 7. System Event Telemetry Log */}
      <HoloCard className="p-8 sm:p-12 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <Terminal className="w-4 h-4 text-slate-400" /> System Event Telemetry
          </h3>
          <span className="text-xs font-mono text-slate-500">Live Daemon Feed</span>
        </div>
        <div className="bg-black/40 border border-white/[0.06] rounded-2xl p-5 font-mono text-xs max-h-56 overflow-y-auto space-y-3 shadow-inner">
          {logs.map((log) => (
            <div key={log.id} className="flex items-start gap-3">
              <span className="text-slate-500 text-xs shrink-0 font-medium">[{log.time}]</span>
              <span
                className={
                  log.type === 'success'
                    ? 'text-emerald-400 font-medium'
                    : log.type === 'error'
                    ? 'text-rose-400 font-medium'
                    : 'text-slate-300'
                }
              >
                {log.text}
              </span>
            </div>
          ))}
        </div>
      </HoloCard>
    </div>
  );
};
