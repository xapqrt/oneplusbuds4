import React, { useState, useMemo } from 'react';
import {
  Layers,
  Radio,
  Search,
  ShieldCheck,
  Lock,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  Cpu
} from 'lucide-react';
import { HoloCard, TactileButton, CyberBadge } from './UIElements';
import { ProcessMemoryRing } from './ProcessMemoryRing';
import { MemoryCompressorVisualizer } from './MemoryCompressorVisualizer';

interface ProcessItem {
  pid: string;
  name: string;
  cpu: number;
  mem: number;
  rssMb: number;
  category: 'system' | 'browser' | 'dev' | 'user' | 'helper';
  categoryLabel: string;
  isSafeToQuit: boolean;
  advice: string;
}

interface ProcessesTabProps {
  stats: any;
  triggerAction: (action: string, payload: Record<string, any>, label: string) => void;
}

export const ProcessesTab: React.FC<ProcessesTabProps> = ({
  stats,
  triggerAction
}) => {
  const [procCategoryFilter, setProcCategoryFilter] = useState<'all' | 'safe' | 'browser' | 'dev' | 'user' | 'system'>('safe');
  const [procSearch, setProcSearch] = useState('');
  const [procSort, setProcSort] = useState<'mem' | 'cpu' | 'name'>('mem');
  const [terminatedPids, setTerminatedPids] = useState<string[]>([]);
  const [freedPorts, setFreedPorts] = useState<string[]>([]);

  const filteredProcesses = useMemo(() => {
    if (!stats?.topProcesses) return [];
    let list = stats.topProcesses.filter((p: ProcessItem) => {
      const matchSearch = p.name.toLowerCase().includes(procSearch.toLowerCase()) || p.pid.includes(procSearch);
      if (!matchSearch) return false;

      if (procCategoryFilter === 'safe') return p.isSafeToQuit;
      if (procCategoryFilter === 'browser') return p.category === 'browser';
      if (procCategoryFilter === 'dev') return p.category === 'dev';
      if (procCategoryFilter === 'user') return p.category === 'user';
      if (procCategoryFilter === 'system') return p.category === 'system';
      return true;
    });

    if (procSort === 'mem') list.sort((a: ProcessItem, b: ProcessItem) => b.rssMb - a.rssMb);
    if (procSort === 'cpu') list.sort((a: ProcessItem, b: ProcessItem) => b.cpu - a.cpu);
    if (procSort === 'name') list.sort((a: ProcessItem, b: ProcessItem) => a.name.localeCompare(b.name));
    return list;
  }, [stats?.topProcesses, procSearch, procSort, procCategoryFilter]);

  const handleKillProcess = (pid: string, name: string, sig: 'TERM' | 'KILL') => {
    setTerminatedPids(prev => [...prev, pid]);
    triggerAction('kill-process', { pid, sig }, `${sig === 'TERM' ? 'Quit' : 'Force Kill'} ${name}`);
  };

  const handleKillPort = (port: string) => {
    setFreedPorts(prev => [...prev, port]);
    triggerAction('kill-port', { port }, `Free Port :${port}`);
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-200">
      {/* Mach Virtual Memory Compressor & Segment Analysis */}
      <MemoryCompressorVisualizer ram={stats?.ram} triggerAction={triggerAction} loadingAction={null} />

      {/* 0. Top Process Memory Distribution Visualizer */}
      {stats?.processes && stats.processes.length > 0 && (
        <ProcessMemoryRing
          processes={stats.processes}
          onTerminate={(pid, name) => handleKillProcess(pid, name, 'TERM')}
          onSelectProcess={(name) => setProcSearch(name)}
        />
      )}
      {/* 1. Activity Monitor Header & Filters */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-slate-300" /> macOS Activity Monitor & Safety Inspector
            </h3>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Real-time process intelligence with Apple kernel protection guards. Safely terminate memory-leaking apps without touching critical system daemons.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <TactileButton
              variant="secondary"
              size="sm"
              onClick={() => triggerAction('rescan-all', {}, 'Refresh Processes & Memory')}
            >
              ↻ Refresh
            </TactileButton>
            <div className="flex items-center gap-1.5 bg-black/40 p-1.5 rounded-2xl border border-white/10 text-xs font-mono">
            {(['mem', 'cpu', 'name'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setProcSort(s)}
                className={`px-3.5 py-1.5 rounded-xl uppercase font-bold transition-colors ${
                  procSort === s ? 'bg-white text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          </div>
        </div>

        {/* Safety & Category Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={() => setProcCategoryFilter('safe')}
              className={`px-4 py-2 rounded-xl font-semibold transition-all flex items-center gap-2 ${
                procCategoryFilter === 'safe'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                  : 'bg-white/[0.04] text-slate-400 hover:text-slate-200 border border-white/[0.04]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Safe to Quit
            </button>

            <button
              onClick={() => setProcCategoryFilter('all')}
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                procCategoryFilter === 'all'
                  ? 'bg-white/15 text-white border border-white/20 font-semibold'
                  : 'bg-white/[0.04] text-slate-400 hover:text-slate-200 border border-white/[0.04]'
              }`}
            >
              All Processes
            </button>

            <button
              onClick={() => setProcCategoryFilter('browser')}
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                procCategoryFilter === 'browser'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30 font-semibold shadow-[0_0_15px_rgba(56,189,248,0.2)]'
                  : 'bg-white/[0.04] text-slate-400 hover:text-slate-200 border border-white/[0.04]'
              }`}
            >
              Browsers
            </button>

            <button
              onClick={() => setProcCategoryFilter('dev')}
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                procCategoryFilter === 'dev'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold shadow-[0_0_15px_rgba(192,132,252,0.2)]'
                  : 'bg-white/[0.04] text-slate-400 hover:text-slate-200 border border-white/[0.04]'
              }`}
            >
              Developer Tools
            </button>

            <button
              onClick={() => setProcCategoryFilter('system')}
              className={`px-4 py-2 rounded-xl font-medium transition-all flex items-center gap-1.5 ${
                procCategoryFilter === 'system'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold shadow-[0_0_15px_rgba(251,191,36,0.2)]'
                  : 'bg-white/[0.04] text-slate-400 hover:text-slate-200 border border-white/[0.04]'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-amber-400" /> Apple Protected
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
            <input
              type="text"
              placeholder="Search by name or PID..."
              value={procSearch}
              onChange={(e) => setProcSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-white/25"
            />
          </div>
        </div>

        {procCategoryFilter === 'system' && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3 text-xs text-amber-300">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400" />
            <span>
              <strong>Apple System Core:</strong> These processes (WindowServer, launchd, coreaudiod) are protected by macOS kernel integrity. Terminating them is locked to protect system stability.
            </span>
          </div>
        )}

        <div className="space-y-2.5 max-h-[560px] overflow-y-auto pt-2">
          {filteredProcesses.map((proc: ProcessItem) => {
            const isTerminated = terminatedPids.includes(proc.pid);

            return (
              <div
                key={proc.pid}
                className={`flex items-center justify-between p-4 rounded-2xl border transition-all text-xs ${
                  isTerminated
                    ? 'bg-emerald-950/20 border-emerald-500/30 opacity-70'
                    : 'bg-black/30 border-white/[0.04] hover:border-white/10'
                }`}
              >
                <div className="min-w-0 flex-1 mr-5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-slate-500 text-xs shrink-0">{proc.pid}</span>
                    <span className={`font-bold text-white truncate max-w-sm ${isTerminated ? 'line-through text-slate-400' : ''}`}>
                      {proc.name}
                    </span>
                    
                    {isTerminated ? (
                      <CyberBadge variant="emerald" size="xs">
                        <CheckCircle2 className="w-3 h-3" /> Terminated
                      </CyberBadge>
                    ) : proc.isSafeToQuit ? (
                      <CyberBadge variant="emerald" size="xs">
                        <ShieldCheck className="w-3 h-3" /> Safe to Quit
                      </CyberBadge>
                    ) : (
                      <CyberBadge variant="amber" size="xs">
                        <Lock className="w-3 h-3" /> Apple Core
                      </CyberBadge>
                    )}

                    <span className="hidden md:inline text-[11px] text-slate-500 font-mono">
                      [{proc.categoryLabel}]
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1 truncate">{proc.advice}</div>
                </div>

                <div className="flex items-center gap-4 font-mono shrink-0">
                  <span className="text-slate-400 text-xs">{proc.cpu.toFixed(1)}% CPU</span>
                  <span className="text-white font-extrabold w-20 text-right text-xs">{proc.rssMb} MB</span>
                  
                  {isTerminated ? (
                    <span className="text-xs text-emerald-400 font-semibold px-3">Closed</span>
                  ) : proc.isSafeToQuit ? (
                    <div className="flex items-center gap-2">
                      <TactileButton
                        variant="secondary"
                        size="sm"
                        onClick={() => handleKillProcess(proc.pid, proc.name, 'TERM')}
                      >
                        Quit
                      </TactileButton>
                      <TactileButton
                        variant="danger"
                        size="sm"
                        onClick={() => handleKillProcess(proc.pid, proc.name, 'KILL')}
                      >
                        Kill -9
                      </TactileButton>
                    </div>
                  ) : (
                    <span className="text-xs font-mono text-slate-600 italic px-3">Protected</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </HoloCard>

      {/* 2. Active Listening Ports */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
              <Radio className="w-5 h-5 text-slate-300" /> Active TCP Listening Ports
            </h3>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">Servers and local runtimes holding ports open</p>
          </div>
          <div className="flex items-center gap-2.5">
            <TactileButton
              variant="secondary"
              size="sm"
              onClick={() => triggerAction('rescan-all', {}, 'Rescan Ports')}
            >
              ↻ Rescan Ports
            </TactileButton>
            <TactileButton
              variant="danger"
              size="sm"
              onClick={() => triggerAction('kill-all-dev-ports', {}, 'Kill All Dev Ports')}
            >
              Kill All Dev Ports
            </TactileButton>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {stats?.listeningPorts && stats.listeningPorts.length > 0 ? (
            stats.listeningPorts.map((p: any, idx: number) => {
              const isFreed = freedPorts.includes(p.port);

              return (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-4 rounded-2xl border transition-all text-xs ${
                    isFreed
                      ? 'bg-emerald-950/20 border-emerald-500/30 opacity-70'
                      : 'bg-black/30 border-white/[0.04] hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1 mr-3">
                    <span className="px-3 py-1.5 rounded-xl bg-white/[0.08] text-white font-mono font-bold text-xs border border-white/10 shrink-0">
                      :{p.port}
                    </span>
                    <div className="min-w-0">
                      <div className={`font-semibold text-white truncate ${isFreed ? 'line-through text-slate-400' : ''}`}>
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">PID {p.pid}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`http://localhost:${p.port}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Open http://localhost:port"
                      className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    {isFreed ? (
                      <span className="text-xs text-emerald-400 font-semibold px-2">Freed</span>
                    ) : (
                      <TactileButton
                        variant="danger"
                        size="sm"
                        onClick={() => handleKillPort(p.port)}
                      >
                        Kill
                      </TactileButton>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-10 text-center text-xs text-slate-500 col-span-3">Scanning listening ports...</div>
          )}
        </div>
      </HoloCard>
    </div>
  );
};
