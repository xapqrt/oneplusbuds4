import {
  Activity,
  HardDrive,
  Layers,
  Sliders,
  Power,
  Search,
  Volume2,
  VolumeX,
  Bot,
  FileCheck2,
  Headphones,
  Terminal,
  Shield
} from 'lucide-react';
import { StatusLed } from './UIElements';
import { sound } from '../utils/audio';

export type TabType = 'overview' | 'earbuds' | 'developer' | 'privacy' | 'storage' | 'processes' | 'controls' | 'startup';
export type ThemeMode = 'graphite' | 'midnight' | 'emerald' | 'ember';

interface NavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  chipName: string;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenCmd: () => void;
  onOpenAI: () => void;
  onOpenReceipts: () => void;
  onOpenSpecs: () => void;
  onRescanAll: () => void;
  isScanning?: boolean;
  receiptCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  chipName,
  theme,
  onThemeChange,
  soundEnabled,
  onToggleSound,
  onOpenCmd,
  onOpenAI,
  onOpenReceipts,
  receiptCount,
  onOpenSpecs,
  onRescanAll,
  isScanning = false
}) => {
  const tabs = [
    { id: 'overview', label: 'Overview & M4', icon: Activity },
    { id: 'earbuds', label: 'OnePlus Buds 4 & Panic', icon: Headphones },
    { id: 'developer', label: 'Dev Ghost Hunter', icon: Terminal },
    { id: 'privacy', label: 'Privacy Vault', icon: Shield },
    { id: 'storage', label: 'Storage', icon: HardDrive },
    { id: 'processes', label: 'Activity Monitor', icon: Layers },
    { id: 'controls', label: 'Tweaks & Defaults', icon: Sliders },
    { id: 'startup', label: 'Startup Items', icon: Power }
  ];

  const themes = [
    { id: 'graphite', title: 'Graphite Pro', color: 'bg-slate-300' },
    { id: 'midnight', title: 'Midnight OLED', color: 'bg-sky-400' },
    { id: 'emerald', title: 'Cyber Emerald', color: 'bg-emerald-400' },
    { id: 'ember', title: 'Solar Ember', color: 'bg-amber-400' }
  ];

  return (
    <header className="border-b border-white/[0.06] bg-[#090b10]/95 backdrop-blur-2xl sticky top-0 z-40 px-6 sm:px-12 py-4 flex flex-wrap items-center justify-between gap-5 shadow-2xl shadow-black/50">
      {/* Left: Window Traffic Lights & Chip Identifier */}
      <div className="flex items-center gap-5 min-w-0">
        <div className="flex items-center gap-2.5">
          <span className="w-3.5 h-3.5 rounded-full bg-[#ff5f56] shadow-[0_0_8px_rgba(255,95,86,0.5)] border border-black/20" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#ffbd2e] shadow-[0_0_8px_rgba(255,189,46,0.5)] border border-black/20" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#27c93f] shadow-[0_0_8px_rgba(39,201,63,0.5)] border border-black/20" />
        </div>

        <div className="h-5 w-px bg-white/10 mx-1" />

        <div className="flex items-center gap-3 min-w-0">
          <span className="text-base font-bold text-white tracking-tight">Mac Guardian</span>
          <button
            onClick={() => {
              sound.playClick();
              onOpenSpecs();
            }}
            title="Inspect Apple Silicon hardware specifications"
            className="text-xs font-mono text-slate-400 hover:text-white flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] transition-all cursor-pointer active:scale-95"
          >
            <StatusLed color="green" size="sm" />
            {chipName || 'Apple Silicon'}
          </button>
        </div>
      </div>

      {/* Center: Segmented Navigation Bar */}
      <nav className="flex items-center p-1.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-xs font-medium overflow-x-auto max-w-full shadow-[inset_0_1px_3px_rgba(0,0,0,0.4)]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                sound.playClick();
                setActiveTab(tab.id as TabType);
              }}
              className={`px-4 py-2 rounded-xl transition-all duration-150 flex items-center gap-2 shrink-0 ${
                isActive
                  ? 'bg-white text-slate-950 font-bold shadow-md shadow-white/15 scale-[1.02]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right Tools: Receipts, AI Copilot, Search Palette, Sound, Themes */}
      <div className="flex items-center gap-3 text-xs font-mono">
        <button
          onClick={() => {
            sound.playClick();
            onOpenReceipts();
          }}
          title="View verified action execution receipts"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] active:scale-[0.98] border border-white/[0.08] text-slate-300 transition-colors shadow-sm"
        >
          <FileCheck2 className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-sans text-xs">Receipts</span>
          {receiptCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
              {receiptCount}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            sound.playClick();
            onOpenAI();
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 active:scale-[0.98] border border-white/15 text-white font-semibold shadow-md transition-all"
        >
          <Bot className="w-4 h-4" />
          <span className="font-sans text-xs">AI Studio</span>
          <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] text-slate-300">⌘J</kbd>
        </button>

        <button
          onClick={() => {
            sound.playClick();
            onRescanAll();
          }}
          title="Force-rescan all system modules, disk directories, apps, and tabs"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] active:scale-[0.98] border border-white/[0.08] text-slate-300 hover:text-white transition-colors shadow-sm"
        >
          <span className={`text-xs ${isScanning ? "animate-spin" : ""}`}>↻</span>
          <span className="font-sans text-xs hidden sm:inline">Rescan</span>
        </button>

        <button
          onClick={onOpenCmd}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] active:scale-[0.98] border border-white/[0.08] text-slate-300 transition-colors shadow-sm"
        >
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden sm:inline font-sans text-xs">Search</span>
          <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[10px] text-slate-400 border border-white/[0.06]">⌘K</kbd>
        </button>

        <button
          onClick={onToggleSound}
          title={soundEnabled ? 'Mute sound effects' : 'Enable acoustic clicks'}
          className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 hover:text-white transition-colors border border-white/[0.06]"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <div className="flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
          {themes.map((t) => (
            <button
              key={t.id}
              onClick={() => onThemeChange(t.id as ThemeMode)}
              title={t.title}
              className={`w-3.5 h-3.5 rounded-full m-0.5 transition-transform ${t.color} ${
                theme === t.id ? 'scale-125 ring-2 ring-white/60 shadow-sm' : 'opacity-40 hover:opacity-100'
              }`}
            />
          ))}
        </div>
      </div>
    </header>
  );
};
