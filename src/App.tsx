import React, { useState, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, XCircle, Command } from 'lucide-react';
import { sound } from './utils/audio';
import { Navbar, TabType, ThemeMode } from './components/Navbar';
import { OverviewTab } from './components/OverviewTab';
import { StorageTab } from './components/StorageTab';
import { ProcessesTab } from './components/ProcessesTab';
import { TweaksTab } from './components/TweaksTab';
import { StartupTab } from './components/StartupTab';
import { EarbudsTab } from './components/EarbudsTab';
import { DevGhostHunter } from './components/DevGhostHunter';
import { PrivacyVaultTab } from './components/PrivacyVaultTab';
import { CommandPalette } from './components/CommandPalette';
import { AICopilotDrawer } from './components/AICopilotDrawer';
import { ActionHUD, ActionReceipt } from './components/ActionHUD';
import { SpecsModal } from './components/SpecsModal';
import { SupernovaModal } from './components/SupernovaModal';
import { DynamicIslandCockpit } from './components/DynamicIslandCockpit';
import { CosmicField } from './components/CosmicField';

export default function App() {
  const [stats, setStats] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [refreshInterval, setRefreshInterval] = useState<number>(2000);
  const [perfMode, setPerfMode] = useState<'snappy' | 'balanced' | 'default'>('snappy');
  const [theme, setTheme] = useState<ThemeMode>(() => (localStorage.getItem('mac_theme') as ThemeMode) || 'graphite');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [isReceiptsModalOpen, setIsReceiptsModalOpen] = useState(false);
  const [isSpecsOpen, setIsSpecsOpen] = useState(false);
  const [isSupernovaOpen, setIsSupernovaOpen] = useState(false);

  // Action Receipts & Execution Verification System
  const [receipts, setReceipts] = useState<ActionReceipt[]>(() => {
    try {
      const saved = localStorage.getItem('guardian_receipts');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [latestReceipt, setLatestReceipt] = useState<ActionReceipt | null>(null);

  const [cpuHistory, setCpuHistory] = useState<number[]>([12, 18, 14, 22, 19, 25, 20, 28, 24, 21]);

  const [logs, setLogs] = useState<Array<{ id: string; time: string; text: string; type: string }>>([
    { id: '1', time: new Date().toLocaleTimeString(), text: 'Apple Silicon Velocity Engine active. Sub-25ms response time.', type: 'info' }
  ]);

  const addLog = (text: string, type: 'success' | 'info' | 'error' = 'info') => {
    setLogs(prev => [
      { id: Math.random().toString(36).substring(7), time: new Date().toLocaleTimeString(), text, type },
      ...prev.slice(0, 30)
    ]);
  };

  const handleThemeChange = (newTheme: ThemeMode) => {
    sound.playClick();
    setTheme(newTheme);
    localStorage.setItem('mac_theme', newTheme);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound.enabled = next;
    if (next) sound.playClick();
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
        const currentCpuLoad = Math.min(100, Math.round(parseFloat(data.cpu.load1 || '1.0') * 15));
        setCpuHistory(prev => [...prev.slice(-19), currentCpuLoad]);
      }
    } catch (err) {
      console.error('Stats fetch error:', err);
    }
  };

  useEffect(() => {
    fetchStats();
    if (refreshInterval > 0) {
      const interval = setInterval(fetchStats, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [refreshInterval]);

  // Global Keyboard Shortcuts (⌘K, ⌘J, ?, 1-5, ⌘B)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCmdOpen(prev => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        sound.playClick();
        setIsAIOpen(prev => !prev);
      } else if (e.key === '?') {
        e.preventDefault();
        sound.playClick();
        setIsShortcutsOpen(prev => !prev);
      } else if (e.key === '1') {
        sound.playClick();
        setActiveTab('overview');
      } else if (e.key === '2') {
        sound.playClick();
        setActiveTab('earbuds');
      } else if (e.key === '3') {
        sound.playClick();
        setActiveTab('developer');
      } else if (e.key === '4') {
        sound.playClick();
        setActiveTab('privacy');
      } else if (e.key === '5') {
        sound.playClick();
        setActiveTab('storage');
      } else if (e.key === '6') {
        sound.playClick();
        setActiveTab('processes');
      } else if (e.key === '7') {
        sound.playClick();
        setActiveTab('controls');
      } else if (e.key === '8') {
        sound.playClick();
        setActiveTab('startup');
      } else if (e.key.toLowerCase() === 'b' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        triggerAction('boost-quick', {}, 'Instant Mac Sweep');
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const triggerAction = async (action: string, payload: Record<string, any> = {}, label: string) => {
    sound.playClick();
    const actionKey = action + (payload.pid || payload.port || payload.agentName || payload.tweakKey || (typeof payload.filePath === 'string' ? payload.filePath : '') || '');
    setLoadingAction(actionKey);
    addLog(`Executing: ${label}...`, 'info');
    
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const newReceipt: ActionReceipt = {
          id: Math.random().toString(36).substring(7),
          action,
          label,
          message: data.message,
          timestamp: new Date().toLocaleTimeString(),
          status: 'success',
        };

        setLatestReceipt(newReceipt);
        setReceipts(prev => {
          const updated = [newReceipt, ...prev.slice(0, 49)];
          localStorage.setItem('guardian_receipts', JSON.stringify(updated));
          return updated;
        });

        addLog(data.message, 'success');
        if (data.stats) setStats(data.stats);

        if (action === 'clean-ghost-folder' || action.includes('delete') || action.includes('purge')) {
          sound.playPurge();
        } else if (action === 'reap-chrome-tabs') {
          sound.playReap();
        } else if (action.includes('boost') || action.includes('clean') || action.includes('prune')) {
          sound.playSuccess();
          try {
            confetti({
              particleCount: 40,
              spread: 60,
              origin: { y: 0.82 },
              colors: ['#ffffff', '#38bdf8', '#34d399', '#f59e0b'],
              disableForReducedMotion: true,
            });
          } catch (e) {}
        } else {
          sound.playClick();
        }

        // Auto hide top HUD after 6.5s
        setTimeout(() => {
          setLatestReceipt(prev => (prev?.id === newReceipt.id ? null : prev));
        }, 6500);
      } else {
        throw new Error(data.error || 'Action execution failed');
      }
    } catch (err: any) {
      addLog(`Error: ${err.message}`, 'error');
      const errorReceipt: ActionReceipt = {
        id: Math.random().toString(36).substring(7),
        action,
        label,
        message: `Error: ${err.message}`,
        timestamp: new Date().toLocaleTimeString(),
        status: 'error',
      };
      setLatestReceipt(errorReceipt);
    } finally {
      setLoadingAction(null);
    }
  };

  const clearAllReceipts = () => {
    setReceipts([]);
    localStorage.removeItem('guardian_receipts');
    setLatestReceipt(null);
  };

  const healthScore = useMemo(() => {
    if (!stats) return 98;
    let score = 100;
    if (stats.ram.percent > 75) score -= 8;
    if (stats.ram.percent > 90) score -= 14;
    if (stats.ram.swapUsedMb > 1000) score -= 10;
    if (parseInt(stats.disk.capacity, 10) > 85) score -= 10;
    return Math.max(50, score);
  }, [stats]);

  return (
    <div className={`min-h-screen text-slate-100 flex flex-col font-sans theme-${theme} relative`} style={{ background: 'var(--bg-main)' }}>
      {/* Interactive Cosmic Ambient Background */}
      <CosmicField />
      {/* 1. Header Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        chipName={stats?.specs?.chip || 'Apple Silicon'}
        theme={theme}
        onThemeChange={handleThemeChange}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onOpenCmd={() => setIsCmdOpen(true)}
        onOpenAI={() => setIsAIOpen(true)}
        onOpenReceipts={() => setIsReceiptsModalOpen(true)}
        onOpenSpecs={() => setIsSpecsOpen(true)}
        onRescanAll={() => triggerAction('rescan-all', {}, 'Complete System Rescan')}
        isScanning={loadingAction === 'rescan-all' || !!stats?.isScanningStorage}
        receiptCount={receipts.length}
      />

      {/* 2. Verifiable Execution HUD (Dynamic Island Top Center) */}
      <ActionHUD
        latestReceipt={latestReceipt}
        allReceipts={receipts}
        onDismiss={() => setLatestReceipt(null)}
        onClearReceipts={clearAllReceipts}
      />

            {/* Supernova Nuclear Purge Modal */}
      <SupernovaModal
        isOpen={isSupernovaOpen}
        onClose={() => setIsSupernovaOpen(false)}
        onConfirm={() => {
          setIsSupernovaOpen(false);
          triggerAction('supernova-kill-everything', {}, 'SUPERNOVA: Nuclear Purge');
        }}
        loading={loadingAction === 'supernova-kill-everything'}
      />

      {/* Specs Modal */}
      <SpecsModal
        isOpen={isSpecsOpen}
        onClose={() => setIsSpecsOpen(false)}
        stats={stats}
      />

      {/* 3. Receipts Audit Drawer / Modal */}
      {isReceiptsModalOpen && (
        <ActionHUD
          latestReceipt={null}
          allReceipts={receipts}
          onDismiss={() => {}}
          onClearReceipts={clearAllReceipts}
        />
      )}

      {/* 4. AI Copilot Studio Drawer (⌘J) */}
      <AICopilotDrawer
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        onStatsUpdate={(newStats) => setStats(newStats)}
      />

      {/* 5. Command Palette (⌘K) */}
      <CommandPalette
        isOpen={isCmdOpen}
        onClose={() => setIsCmdOpen(false)}
        triggerAction={triggerAction}
        setActiveTab={setActiveTab}
      />

      {/* 6. Keyboard Shortcuts Modal (?) */}
      {isShortcutsOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setIsShortcutsOpen(false)}>
          <div className="w-full max-w-md rounded-3xl bg-[#0e1017] border border-white/10 p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-150" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Command className="w-4 h-4 text-slate-300" /> Keyboard Shortcuts
              </h3>
              <button onClick={() => setIsShortcutsOpen(false)} className="text-slate-400 hover:text-white">
                <XCircle className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs font-mono">
              <div className="flex justify-between py-1 border-b border-white/[0.04]">
                <span className="text-slate-300">Open Command Palette</span>
                <kbd className="px-2 py-0.5 rounded bg-white/[0.08] text-white">⌘K</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.04]">
                <span className="text-slate-300">Guardian AI Studio</span>
                <kbd className="px-2 py-0.5 rounded bg-white/[0.08] text-white">⌘J</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.04]">
                <span className="text-slate-300">Quick Mac Sweep</span>
                <kbd className="px-2 py-0.5 rounded bg-white/[0.08] text-white">⌘B</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.04]">
                <span className="text-slate-300">Switch Tabs</span>
                <kbd className="px-2 py-0.5 rounded bg-white/[0.08] text-white">1 - 5</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.04]">
                <span className="text-slate-300">Shortcuts Help</span>
                <kbd className="px-2 py-0.5 rounded bg-white/[0.08] text-white">?</kbd>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-300">Close Modals</span>
                <kbd className="px-2 py-0.5 rounded bg-white/[0.08] text-white">ESC</kbd>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Island Quick Telemetry Pill */}
      <div className="pt-6">
        <DynamicIslandCockpit
          stats={stats}
          healthScore={healthScore}
          triggerAction={triggerAction}
          loadingAction={loadingAction}
          onOpenSpecs={() => setIsSpecsOpen(true)}
        />
      </div>

      {/* 7. Massive Spacious Canvas Container (max-w-[1560px], generous padding) */}
      <main className="flex-1 px-8 sm:px-14 md:px-20 py-8 md:py-12 max-w-[1560px] w-full mx-auto space-y-12 min-w-0">
        {activeTab === 'overview' && (
          <OverviewTab
            stats={stats}
            healthScore={healthScore}
            cpuHistory={cpuHistory}
            logs={logs}
            loadingAction={loadingAction}
            triggerAction={triggerAction}
            onOpenAI={() => setIsAIOpen(true)}
            recentActionStatus={latestReceipt}
            onOpenSupernova={() => setIsSupernovaOpen(true)}
          />
        )}

        {activeTab === 'earbuds' && (
          <EarbudsTab />
        )}

        {activeTab === 'developer' && (
          <DevGhostHunter
            stats={stats}
            triggerAction={triggerAction}
            loadingAction={loadingAction}
          />
        )}

        {activeTab === 'privacy' && (
          <PrivacyVaultTab
            stats={stats}
            triggerAction={triggerAction}
            loadingAction={loadingAction}
          />
        )}

        {activeTab === 'storage' && (
          <StorageTab
            stats={stats}
            triggerAction={triggerAction}
          />
        )}

        {activeTab === 'processes' && (
          <ProcessesTab
            stats={stats}
            triggerAction={triggerAction}
          />
        )}

        {activeTab === 'controls' && (
          <TweaksTab
            stats={stats}
            perfMode={perfMode}
            setPerfMode={setPerfMode}
            triggerAction={triggerAction}
          />
        )}

        {activeTab === 'startup' && (
          <StartupTab
            stats={stats}
            triggerAction={triggerAction}
          />
        )}
      </main>

      {/* 8. Spacious Luxury Footer */}
      <footer className="border-t border-white/[0.06] bg-[#090b10] px-8 sm:px-16 py-5 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-3">
          <span>Mac Guardian Pro • {stats?.specs?.chip} ({stats?.specs?.model})</span>
          <span>•</span>
          <span className="text-emerald-400 font-mono flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Verified Kernel Telemetry Active
          </span>
        </div>
        <div className="flex items-center gap-6 text-slate-400 font-medium">
          <button
            onClick={() => setIsReceiptsModalOpen(true)}
            className="hover:text-emerald-400 transition-colors flex items-center gap-1.5"
          >
            <span>Receipts</span>
            <span className="px-1.5 py-0.2 rounded bg-white/10 text-[10px]">{receipts.length}</span>
          </button>
          <button
            onClick={() => setIsAIOpen(true)}
            className="hover:text-white transition-colors"
          >
            AI Studio (⌘J)
          </button>
          <button onClick={() => setIsShortcutsOpen(true)} className="hover:text-white transition-colors">
            Shortcuts (?)
          </button>
          <span>Press ⌘K for Command Palette</span>
        </div>
      </footer>
    </div>
  );
}
