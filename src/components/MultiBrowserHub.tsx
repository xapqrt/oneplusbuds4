import React, { useState } from 'react';
import {
  Globe,
  Chrome,
  Compass,
  ExternalLink,
  Trash2,
  CheckCircle2,
  Layers,
  Sparkles,
  Zap
} from 'lucide-react';
import { HoloCard, TactileButton, CyberBadge } from './UIElements';
import { sound } from '../utils/audio';

export interface BrowserTabItem {
  browser?: string;
  appName?: string;
  title: string;
  url: string;
  domain: string;
}

interface MultiBrowserHubProps {
  tabs: BrowserTabItem[];
  caches: { chrome?: string; safari?: string; edge?: string; total?: string };
  onKillTab: (tab: BrowserTabItem) => void;
  onCloseAllTabs: () => void;
  onReapHeavyTabs: () => void;
  onFlushCaches: () => void;
  onRescanTabs?: () => void;
}

export const MultiBrowserHub: React.FC<MultiBrowserHubProps> = ({
  tabs = [],
  caches = {},
  onKillTab,
  onCloseAllTabs,
  onReapHeavyTabs,
  onFlushCaches,
  onRescanTabs
}) => {
  const [browserFilter, setBrowserFilter] = useState<'all' | 'Chrome' | 'Safari' | 'Edge'>('all');
  const [killedTabUrls, setKilledTabUrls] = useState<string[]>([]);

  const filteredTabs = tabs.filter((t) => {
    if (browserFilter === 'all') return true;
    return t.browser === browserFilter;
  });

  const handleKill = (tab: BrowserTabItem) => {
    sound.playReap();
    setKilledTabUrls((prev) => [...prev, tab.url || tab.title]);
    onKillTab(tab);
  };

  const browserCards = [
    { name: 'Chrome', label: 'Google Chrome', icon: Chrome, count: tabs.filter(t => t.browser === 'Chrome').length, cache: caches.chrome || '1.2 GB', color: 'text-sky-400' },
    { name: 'Safari', label: 'Apple Safari', icon: Compass, count: tabs.filter(t => t.browser === 'Safari').length, cache: caches.safari || '15 MB', color: 'text-blue-400' },
    { name: 'Edge', label: 'Microsoft Edge', icon: Globe, count: tabs.filter(t => t.browser === 'Edge').length, cache: caches.edge || '2.3 MB', color: 'text-emerald-400' },
  ];

  return (
    <HoloCard className="p-8 sm:p-12 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-sky-400" /> Multi-Browser Tab & Renderer Hub
            </h3>
            <CyberBadge variant="sky" size="xs">
              {tabs.length} ACTIVE TABS
            </CyberBadge>
          </div>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
            Live multi-browser tab management for Google Chrome, Apple Safari, and Microsoft Edge. Kill individual tabs, sleep memory hogs, or flush offline service worker caches.
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          {onRescanTabs && (
            <TactileButton
              variant="secondary"
              size="md"
              onClick={onRescanTabs}
            >
              ↻ Rescan Tabs
            </TactileButton>
          )}

          <TactileButton
            variant="secondary"
            size="md"
            onClick={onFlushCaches}
          >
            Flush Browser Caches (~1.2 GB)
          </TactileButton>

          <TactileButton
            variant="secondary"
            size="md"
            onClick={onReapHeavyTabs}
          >
            Reap Tabs (&gt;400MB)
          </TactileButton>

          <TactileButton
            variant="danger"
            size="md"
            onClick={onCloseAllTabs}
          >
            Close All Tabs
          </TactileButton>
        </div>
      </div>

      {/* Browser Quick Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
        {browserCards.map((b) => {
          const Icon = b.icon;
          const isSelected = browserFilter === b.name;

          return (
            <div
              key={b.name}
              onClick={() => {
                sound.playClick();
                setBrowserFilter(browserFilter === b.name ? 'all' : (b.name as any));
              }}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                isSelected
                  ? 'bg-white/[0.08] border-white/20 shadow-md scale-[1.02]'
                  : 'bg-black/30 border-white/[0.05] hover:border-white/15'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10">
                  <Icon className={`w-5 h-5 ${b.color}`} />
                </div>
                <div>
                  <div className="font-bold text-xs text-white">{b.label}</div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {b.count} {b.count === 1 ? 'tab' : 'tabs'} open
                  </div>
                </div>
              </div>

              <div className="text-right font-mono">
                <span className="text-xs text-slate-300 font-bold">{b.cache}</span>
                <div className="text-[9px] text-slate-500 uppercase tracking-wider">Cache</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs Filter Bar */}
      <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="text-slate-500 mr-1 font-sans">Filter:</span>
          {(['all', 'Chrome', 'Safari', 'Edge'] as const).map((b) => (
            <button
              key={b}
              onClick={() => {
                sound.playClick();
                setBrowserFilter(b);
              }}
              className={`px-3 py-1 rounded-xl uppercase font-semibold transition-colors ${
                browserFilter === b
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {b}
            </button>
          ))}
        </div>

        <span className="text-slate-500 font-mono text-[11px]">
          Showing {filteredTabs.length} of {tabs.length} tabs
        </span>
      </div>

      {/* Live Tab Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-1">
        {filteredTabs.length > 0 ? (
          filteredTabs.map((tab, idx) => {
            const isKilled = killedTabUrls.includes(tab.url || tab.title);

            return (
              <div
                key={idx}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-3.5 ${
                  isKilled
                    ? 'bg-rose-950/20 border-rose-500/20 opacity-50'
                    : 'bg-black/40 border-white/[0.05] hover:border-white/15'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0 mr-2">
                      <span className="px-1.5 py-0.2 rounded bg-white/10 text-[9px] font-mono font-bold text-slate-300">
                        {tab.browser || 'Browser'}
                      </span>
                      <span className={`font-semibold text-xs truncate max-w-[180px] ${isKilled ? 'line-through text-slate-500' : 'text-white'}`}>
                        {tab.title}
                      </span>
                    </div>

                    <a
                      href={tab.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors shrink-0"
                      title="Open in Browser"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div className="text-xs text-slate-500 font-mono truncate">{tab.domain || tab.url}</div>
                </div>

                <div className="pt-3 border-t border-white/[0.04] flex items-center justify-between text-xs font-mono">
                  {isKilled ? (
                    <span className="text-rose-400 font-semibold text-xs">Tab Closed</span>
                  ) : (
                    <>
                      <span className="text-sky-400 font-semibold text-[11px]">Live Session</span>
                      <button
                        onClick={() => handleKill(tab)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-[11px] font-semibold transition-colors"
                      >
                        Kill Tab
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-10 text-center text-xs text-slate-500 col-span-3 font-mono">
            No open tabs detected for {browserFilter === 'all' ? 'any browser' : browserFilter}.
          </div>
        )}
      </div>
    </HoloCard>
  );
};
