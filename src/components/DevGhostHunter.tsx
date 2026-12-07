import React, { useState } from 'react';
import { Terminal, Skull, RefreshCw, Radio, Zap, AlertTriangle, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { HoloCard, TactileButton, CyberBadge, StatusLed } from './UIElements';
import { DevMatrixInspector } from './DevMatrixInspector';
import { sound } from '../utils/audio';

interface DevPort {
  command: string;
  pid: string;
  user: string;
  port: number;
  address: string;
  isCurrentServer?: boolean;
}

interface DevGhostHunterProps {
  stats: any;
  triggerAction: (action: string, payload: any, label: string) => Promise<void>;
  loadingAction: string | null;
}

export const DevGhostHunter: React.FC<DevGhostHunterProps> = ({ stats, triggerAction, loadingAction }) => {
  const [filterQuery, setFilterQuery] = useState('');
  const devPorts: DevPort[] = stats?.devPorts || [];
  const devCaches = stats?.devCaches || { npm: '0 MB', brew: '0 MB', xcodeDerived: '0 MB', uv: '0 MB', totalMb: 0 };

  const filteredPorts = devPorts.filter(p => 
    p.command.toLowerCase().includes(filterQuery.toLowerCase()) ||
    p.port.toString().includes(filterQuery) ||
    p.pid.includes(filterQuery)
  );

  const handleKillPort = (port: number, pid: string, cmd: string) => {
    sound.playClick();
    triggerAction('kill-port', { port, pid }, `Kill Port :${port} (${cmd})`);
  };

  const handlePurgeZombies = () => {
    sound.playPurge();
    triggerAction('purge-dev-zombies', {}, 'Purge Orphaned Dev Zombie Trees');
  };

  const handleCleanDevCaches = () => {
    sound.playPurge();
    triggerAction('clean-dev-caches', {}, 'Flush Build Caches (NPM, Brew, Xcode)');
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      
      {/* Top Hero Card */}
      <HoloCard className="p-8 sm:p-12 space-y-8 bg-gradient-to-b from-[#0f1422]/90 to-[#0a0d17]/90 border border-white/10 rounded-3xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-1/3 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-slate-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]">
              <Terminal className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight text-white">Developer Ghost Hunter & Port Sentry</h1>
                <CyberBadge variant="slate">DEV WORKSPACE</CyberBadge>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Zero-latency scanner for stuck TCP listening sockets, rogue compilers, and orphaned background servers.
              </p>
            </div>
          </div>

          {/* Quick Hero Actions */}
          <div className="flex flex-wrap items-center gap-4">
            <TactileButton
              onClick={handlePurgeZombies}
              disabled={loadingAction === 'purge-dev-zombies'}
              variant="danger"
              className="px-6 py-3 rounded-2xl text-xs font-mono font-bold flex items-center gap-2.5 shadow-lg shadow-rose-950/40"
            >
              <Skull className="w-4 h-4" />
              <span>{loadingAction === 'purge-dev-zombies' ? 'Purging...' : 'Purge Orphaned Dev Trees'}</span>
            </TactileButton>

            <TactileButton
              onClick={handleCleanDevCaches}
              disabled={loadingAction === 'clean-dev-caches'}
              variant="secondary"
              className="px-6 py-3 rounded-2xl text-xs font-mono font-semibold flex items-center gap-2.5 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10"
            >
              <RefreshCw className="w-4 h-4 text-cyan-400" />
              <span>Flush Build Caches</span>
            </TactileButton>
          </div>
        </div>

        {/* Reclaimable Caches Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-white/[0.06]">
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="text-xs font-mono text-slate-400">NPM Cache</div>
            <div className="text-lg font-bold text-white font-mono mt-1">{devCaches.npm || '0 MB'}</div>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="text-xs font-mono text-slate-400">Homebrew Bottle Cache</div>
            <div className="text-lg font-bold text-white font-mono mt-1">{devCaches.brew || '0 MB'}</div>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="text-xs font-mono text-slate-400">Xcode DerivedData</div>
            <div className="text-lg font-bold text-white font-mono mt-1">{devCaches.xcodeDerived || '0 MB'}</div>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="text-xs font-mono text-slate-400">Active Listening Ports</div>
            <div className="text-lg font-bold text-cyan-400 font-mono mt-1">{devPorts.length} Open Sockets</div>
          </div>
        </div>
      </HoloCard>

      {/* Listening Ports Section */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Radio className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">Active TCP Listening Ports</h2>
            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              {filteredPorts.length} Active Sockets
            </span>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Filter by port or process (e.g. 3456, node)..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/50 w-72"
            />
          </div>
        </div>

        {/* Ports Table */}
        <div className="rounded-3xl bg-[#0d111d]/90 border border-white/10 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-white/[0.03] border-b border-white/[0.06] text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-4 px-6">Port</th>
                  <th className="py-4 px-6">Service / Process</th>
                  <th className="py-4 px-6">PID</th>
                  <th className="py-4 px-6">User</th>
                  <th className="py-4 px-6">Binding Address</th>
                  <th className="py-4 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {filteredPorts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No matching listening sockets found.
                    </td>
                  </tr>
                ) : (
                  filteredPorts.map((portInfo) => {
                    const isGuardian = portInfo.isCurrentServer || portInfo.port === 3456;
                    const isCommonDev = [3000, 3456, 5000, 5173, 8000, 8080, 9222, 5432, 6379].includes(portInfo.port);
                    const actionKey = `kill-port${portInfo.port}`;

                    return (
                      <tr
                        key={`${portInfo.port}-${portInfo.pid}`}
                        className="hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2.5">
                            <span className="font-bold text-sm text-white font-mono">:{portInfo.port}</span>
                            {isCommonDev && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px]">
                                DEV PORT
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2 text-white font-semibold">
                            <span>{portInfo.command}</span>
                            {isGuardian && (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] flex items-center gap-1">
                                <StatusLed color="green" size="sm" />
                                GUARDIAN CORE
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-slate-400">{portInfo.pid}</td>
                        <td className="py-4 px-6 text-slate-400">{portInfo.user}</td>
                        <td className="py-4 px-6 text-slate-500 font-mono text-[11px]">{portInfo.address}</td>
                        <td className="py-4 px-6 text-right">
                          {isGuardian ? (
                            <span className="text-slate-500 text-[11px] font-mono italic">Protected</span>
                          ) : (
                            <TactileButton
                              onClick={() => handleKillPort(portInfo.port, portInfo.pid, portInfo.command)}
                              disabled={loadingAction === actionKey}
                              variant="danger"
                              className="px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium hover:scale-105 transition-all"
                            >
                              <Skull className="w-3.5 h-3.5 mr-1" />
                              {loadingAction === actionKey ? 'Nuking...' : 'Nuke Port'}
                            </TactileButton>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 2D Orbital Socket Radar & Terminal Diagnostic Matrix */}
      <DevMatrixInspector
        stats={stats}
        triggerAction={triggerAction}
        loadingAction={loadingAction}
      />

    </div>
  );
};
