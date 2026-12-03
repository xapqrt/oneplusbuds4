import React, { useState, useMemo } from 'react';
import { Power, CheckCircle2 } from 'lucide-react';
import { HoloCard, TactileButton, CyberBadge } from './UIElements';

interface LaunchAgentItem {
  fileName: string;
  label: string;
  isEnabled: boolean;
  category: string;
  desc: string;
}

interface StartupTabProps {
  stats: any;
  triggerAction: (action: string, payload: Record<string, any>, label: string) => void;
}

export const StartupTab: React.FC<StartupTabProps> = ({
  stats,
  triggerAction
}) => {
  const [startupFilter, setStartupFilter] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [toggledAgents, setToggledAgents] = useState<string[]>([]);

  const filteredAgents = useMemo(() => {
    if (!stats?.launchAgents) return [];
    return stats.launchAgents.filter((a: LaunchAgentItem) => {
      if (startupFilter === 'enabled') return a.isEnabled;
      if (startupFilter === 'disabled') return !a.isEnabled;
      return true;
    });
  }, [stats?.launchAgents, startupFilter]);

  const handleToggleAgent = (agent: LaunchAgentItem) => {
    setToggledAgents(prev => [...prev, agent.fileName]);
    triggerAction(
      'toggle-launch-agent',
      { agentName: agent.fileName, enable: !agent.isEnabled },
      `${agent.isEnabled ? 'Disable' : 'Enable'} ${agent.label}`
    );
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-200">
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
                <Power className="w-5 h-5 text-slate-300" /> Startup LaunchAgents Manager (~/Library/LaunchAgents)
              </h3>
              <CyberBadge variant="slate" size="xs">BOOT ACCELERATOR</CyberBadge>
            </div>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Stop heavy background apps and updater daemons from auto-starting on login and consuming memory before you even open them.
            </p>
          </div>

          <div className="flex items-center gap-3">
          <TactileButton
            variant="secondary"
            size="sm"
            onClick={() => triggerAction('rescan-all', {}, 'Rescan LaunchAgents')}
          >
            ↻ Rescan
          </TactileButton>
          <div className="flex items-center gap-2 text-xs font-mono">
            {(['all', 'enabled', 'disabled'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setStartupFilter(f)}
                className={`px-4 py-1.5 rounded-xl uppercase font-bold transition-colors ${
                  startupFilter === f
                    ? 'bg-white text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          </div>
        </div>

        <div className="space-y-4 pt-2">
          {filteredAgents.length > 0 ? (
            filteredAgents.map((agent: LaunchAgentItem, idx: number) => {
              const isRecentlyToggled = toggledAgents.includes(agent.fileName);

              return (
                <div
                  key={idx}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between p-5 rounded-2xl border transition-all gap-4 ${
                    agent.isEnabled
                      ? 'bg-black/30 border-white/[0.05] hover:border-white/15'
                      : 'bg-rose-950/10 border-rose-500/20 opacity-70'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-bold text-sm text-white">{agent.label}</span>
                      <CyberBadge variant="slate" size="xs">
                        {agent.category}
                      </CyberBadge>
                      {isRecentlyToggled && (
                        <span className="text-[10px] font-mono text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> State Updated
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mt-1 leading-relaxed">{agent.desc}</div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">{agent.fileName}</div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <CyberBadge variant={agent.isEnabled ? 'emerald' : 'rose'} size="xs">
                      {agent.isEnabled ? 'ENABLED ON BOOT' : 'DISABLED ON BOOT'}
                    </CyberBadge>

                    <TactileButton
                      variant={agent.isEnabled ? 'danger' : 'success'}
                      size="sm"
                      onClick={() => handleToggleAgent(agent)}
                    >
                      {agent.isEnabled ? 'Disable on Boot' : 'Enable on Boot'}
                    </TactileButton>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-xs text-slate-500 py-12 text-center">No startup items matching filter.</div>
          )}
        </div>
      </HoloCard>
    </div>
  );
};
