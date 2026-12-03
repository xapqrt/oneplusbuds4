import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Zap,
  Coffee,
  HardDrive,
  Trash2,
  Volume2,
  Globe,
  Sliders,
  Eye,
  Moon,
  Sparkles,
  Command,
  ArrowRight,
  Monitor,
  Chrome,
  ShieldAlert,
  Gauge,
  FolderOpen,
  Terminal,
  Shield
} from 'lucide-react';
import { sound } from '../utils/audio';

interface ActionItem {
  id: string;
  title: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcut?: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  triggerAction: (action: string, payload: any, label: string) => void;
  setActiveTab: (tab: any) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  triggerAction,
  setActiveTab,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const actions: ActionItem[] = [
    {
      id: 'boost',
      title: 'One-Click Mac Sweep (Quick Flush)',
      category: 'System Performance',
      icon: Sparkles,
      shortcut: '⌘B',
      action: () => triggerAction('boost-quick', {}, 'Instant Mac Sweep'),
    },
    {
      id: 'reap-chrome',
      title: 'Chrome Tab Memory Reaper (Keep Chrome Open)',
      category: 'Browser Optimization',
      icon: Chrome,
      action: () => triggerAction('reap-chrome-tabs', {}, 'Reap Heavy Chrome Tabs'),
    },
    {
      id: 'boss-key',
      title: 'Focus Mode / Boss Key (Quit Slack, Discord, Spotify)',
      category: 'Workspace Focus',
      icon: ShieldAlert,
      action: () => triggerAction('boss-key-reap', {}, 'Focus Mode / Boss Key'),
    },
    {
      id: 'speed-test',
      title: 'Run Apple Network Quality Speedometer',
      category: 'Network Diagnostic',
      icon: Gauge,
      action: () => triggerAction('run-speed-test', {}, 'Network Quality Test'),
    },
    {
      id: 'deep-boost',
      title: 'Deep System Purge (Caches + Memory)',
      category: 'System Performance',
      icon: Zap,
      action: () => triggerAction('boost-deep', {}, 'Deep System Purge'),
    },
    {
      id: 'shred-clipboard',
      title: 'Shred macOS Clipboard (Scrub Sensitive Tokens & Keys)',
      category: 'Privacy & Security',
      icon: Shield,
      action: () => triggerAction('shred-clipboard', {}, 'Shred Clipboard Memory'),
    },
    {
      id: 'purge-dev-zombies',
      title: 'Purge Orphaned Dev Zombie Trees (Node/Python/Vite)',
      category: 'Developer Tools',
      icon: Terminal,
      action: () => triggerAction('purge-dev-zombies', {}, 'Purge Dev Zombies'),
    },
    {
      id: 'toggle-mic',
      title: 'Toggle CoreAudio Hardware Mic Lockdown (0% Input)',
      category: 'Privacy & Security',
      icon: Volume2,
      action: () => triggerAction('toggle-mic', {}, 'Toggle Hardware Microphone'),
    },
    {
      id: 'nav-developer',
      title: 'Open Developer Ghost Hunter & Port Sentry',
      category: 'Navigation',
      icon: Terminal,
      shortcut: '3',
      action: () => setActiveTab('developer'),
    },
    {
      id: 'nav-privacy',
      title: 'Open Privacy Vault & Hygiene Cockpit',
      category: 'Navigation',
      icon: Shield,
      shortcut: '4',
      action: () => setActiveTab('privacy'),
    },
    {
      id: 'empty-trash',
      title: 'Empty Trash Bin',
      category: 'Storage',
      icon: Trash2,
      shortcut: '⌘T',
      action: () => triggerAction('empty-trash', {}, 'Empty Trash'),
    },
    {
      id: 'fix-spotlight',
      title: 'Fix Spotlight Search & Re-index Apps',
      category: 'System Diagnostics',
      icon: Search,
      action: () => triggerAction('fix-spotlight', {}, 'Repair Spotlight'),
    },
    {
      id: 'dev-caches',
      title: 'Flush Developer Caches (NPM, Brew, UV, Xcode)',
      category: 'Developer Tools',
      icon: HardDrive,
      action: () => triggerAction('clean-dev-caches', {}, 'Flush Developer Caches'),
    },
    {
      id: 'caffeine-30',
      title: 'Keep Mac Awake for 30 Minutes',
      category: 'Power Management',
      icon: Coffee,
      action: () => triggerAction('caffeinate', { duration: 1800 }, 'Keep Awake for 30m'),
    },
    {
      id: 'caffeine-60',
      title: 'Keep Mac Awake for 1 Hour',
      category: 'Power Management',
      icon: Coffee,
      action: () => triggerAction('caffeinate', { duration: 3600 }, 'Keep Awake for 1h'),
    },
    {
      id: 'allow-sleep',
      title: 'Allow Mac to Sleep Normally',
      category: 'Power Management',
      icon: Moon,
      action: () => triggerAction('allow-sleep', {}, 'Allow Sleep'),
    },
    {
      id: 'desktop-icons',
      title: 'Toggle Desktop Icons (Hide / Show)',
      category: 'Workspace',
      icon: Eye,
      action: () => triggerAction('toggle-desktop-icons', {}, 'Toggle Desktop Icons'),
    },
    {
      id: 'dark-mode',
      title: 'Toggle macOS Appearance (Dark / Light)',
      category: 'Workspace',
      icon: Moon,
      action: () => triggerAction('toggle-dark-mode', {}, 'Toggle Appearance'),
    },
    {
      id: 'sleep-display',
      title: 'Turn Off Displays (Screen Sleep)',
      category: 'Power Management',
      icon: Monitor,
      action: () => triggerAction('sleep-display', {}, 'Turn Off Display'),
    },
    {
      id: 'restart-audio',
      title: 'Restart CoreAudio Daemon (Fix Audio Glitches)',
      category: 'System Diagnostics',
      icon: Volume2,
      action: () => triggerAction('restart-audio', {}, 'Restart Audio'),
    },
    {
      id: 'flush-dns',
      title: 'Flush DNS Resolver Cache (mDNSResponder)',
      category: 'Network',
      icon: Globe,
      action: () => triggerAction('flush-dns', {}, 'Flush DNS'),
    },
    {
      id: 'nav-storage',
      title: 'Open Storage & Ghost Directory Hunter',
      category: 'Navigation',
      icon: HardDrive,
      action: () => setActiveTab('storage'),
    },
    {
      id: 'nav-processes',
      title: 'Open Activity Monitor & Tasks',
      category: 'Navigation',
      icon: Zap,
      action: () => setActiveTab('processes'),
    },
    {
      id: 'nav-tweaks',
      title: 'Open macOS Secret Defaults Switchboard',
      category: 'Navigation',
      icon: Sliders,
      action: () => setActiveTab('controls'),
    },
  ];

  const filtered = actions.filter((a) =>
    a.title.toLowerCase().includes(query.toLowerCase()) ||
    a.category.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
      sound.playClick();
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        sound.playClick();
        filtered[selectedIndex].action();
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-start justify-center pt-24 px-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-[#12141a]/95 border border-white/10 shadow-2xl shadow-black overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search action..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          <span className="px-2 py-0.5 rounded bg-white/[0.06] text-[10px] font-mono text-slate-400 border border-white/[0.08]">
            ESC
          </span>
        </div>

        <div ref={listRef} className="max-h-[380px] overflow-y-auto p-2 space-y-1">
          {filtered.length > 0 ? (
            filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    sound.playClick();
                    item.action();
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all ${
                    isSelected
                      ? 'bg-white/10 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-white/10 text-white' : 'bg-white/[0.04] text-slate-400'}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">{item.title}</div>
                      <div className="text-[10px] font-mono text-slate-400">{item.category}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.shortcut && (
                      <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-[10px] font-mono text-slate-400 border border-white/[0.06]">
                        {item.shortcut}
                      </span>
                    )}
                    {isSelected && <ArrowRight className="w-3.5 h-3.5 text-slate-300" />}
                  </div>
                </button>
              );
            })
          ) : (
            <div className="p-8 text-center text-xs text-slate-500">
              No matching commands found.
            </div>
          )}
        </div>

        <div className="px-4 py-2 bg-black/40 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono text-slate-500">
          <div className="flex items-center gap-3">
            <span><kbd className="px-1 py-0.5 rounded bg-white/[0.06] text-slate-400">↑↓</kbd> Navigate</span>
            <span><kbd className="px-1 py-0.5 rounded bg-white/[0.06] text-slate-400">↵</kbd> Execute</span>
            <span><kbd className="px-1 py-0.5 rounded bg-white/[0.06] text-slate-400">ESC</kbd> Close</span>
          </div>
          <span>⌘K to toggle anytime</span>
        </div>
      </div>
    </div>
  );
};
