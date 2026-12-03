import React, { useState } from 'react';
import {
  Sliders,
  Gauge,
  Zap,
  Sparkles,
  Activity,
  Eye,
  EyeOff,
  Moon,
  Monitor,
  Volume2,
  CheckCircle2,
  Shield
} from 'lucide-react';
import { HoloCard, TactileButton, TactileSwitch, CyberBadge } from './UIElements';

interface TweaksTabProps {
  stats: any;
  perfMode: 'snappy' | 'balanced' | 'default';
  setPerfMode: (mode: 'snappy' | 'balanced' | 'default') => void;
  triggerAction: (action: string, payload: Record<string, any>, label: string) => void;
}

export const TweaksTab: React.FC<TweaksTabProps> = ({
  stats,
  perfMode,
  setPerfMode,
  triggerAction
}) => {
  const [lastTweakKey, setLastTweakKey] = useState<string | null>(null);

  const handleToggleTweak = (key: string, val: boolean, label: string) => {
    setLastTweakKey(key);
    triggerAction('toggle-macos-tweak', { tweakKey: key, tweakVal: val }, label);
    setTimeout(() => setLastTweakKey(null), 4000);
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-200">
      {/* 1. Hidden macOS Defaults Switchboard with Uiverse Tactile Switches */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
              <Sliders className="w-5 h-5 text-cyan-400" /> Hidden macOS Defaults Switchboard
            </h3>
            <CyberBadge variant="sky" size="xs">KERNEL DEFAULTS</CyberBadge>
          </div>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
            Toggle native hidden macOS system behaviors with physical tactile switches. Automatically restarts relevant daemon processes (Finder, Dock, SystemUIServer).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
          {/* Show Hidden Files */}
          <div className="p-6 rounded-2xl bg-black/30 border border-white/[0.05] flex flex-col justify-between space-y-4 hover:border-white/15 transition-all">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-white">Show Hidden Files</h4>
                <TactileSwitch
                  checked={!!stats?.macosTweaks?.showHiddenFiles}
                  onChange={() => handleToggleTweak('showHiddenFiles', stats?.macosTweaks?.showHiddenFiles, 'Toggle Show Hidden Files')}
                />
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">Permanently reveals dotfiles (.env, .git) in Finder.</p>
            </div>
            <div className="pt-2 border-t border-white/[0.04] flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">AppleShowAllFiles</span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${stats?.macosTweaks?.showHiddenFiles ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-white/5 text-slate-500'}`}>
                {stats?.macosTweaks?.showHiddenFiles ? '✓ Verified ON' : '○ Inactive OFF'}
              </span>
            </div>
          </div>

          {/* Full Path in Title */}
          <div className="p-6 rounded-2xl bg-black/30 border border-white/[0.05] flex flex-col justify-between space-y-4 hover:border-white/15 transition-all">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-white">POSIX Path in Title Bar</h4>
                <TactileSwitch
                  checked={!!stats?.macosTweaks?.showPathInTitle}
                  onChange={() => handleToggleTweak('showPathInTitle', stats?.macosTweaks?.showPathInTitle, 'Toggle Path in Title')}
                />
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">Displays exact directory path at top of Finder windows.</p>
            </div>
            <div className="pt-2 border-t border-white/[0.04] flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">_FXShowPosixPath</span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${stats?.macosTweaks?.showPathInTitle ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-white/5 text-slate-500'}`}>
                {stats?.macosTweaks?.showPathInTitle ? '✓ Verified ON' : '○ Inactive OFF'}
              </span>
            </div>
          </div>

          {/* Skip DMG Verify */}
          <div className="p-6 rounded-2xl bg-black/30 border border-white/[0.05] flex flex-col justify-between space-y-4 hover:border-white/15 transition-all">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-white">Instant DMG Opening</h4>
                <TactileSwitch
                  checked={!!stats?.macosTweaks?.skipDmgVerify}
                  onChange={() => handleToggleTweak('skipDmgVerify', stats?.macosTweaks?.skipDmgVerify, 'Toggle Skip DMG Verify')}
                />
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">Bypasses slow disk image verification check.</p>
            </div>
            <div className="pt-2 border-t border-white/[0.04] flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">skip-verify</span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${stats?.macosTweaks?.skipDmgVerify ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-white/5 text-slate-500'}`}>
                {stats?.macosTweaks?.skipDmgVerify ? '✓ Verified ON' : '○ Inactive OFF'}
              </span>
            </div>
          </div>

          {/* Instant Dock Animation */}
          <div className="p-6 rounded-2xl bg-black/30 border border-white/[0.05] flex flex-col justify-between space-y-4 hover:border-white/15 transition-all">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-white">Zero-Delay Dock Autohide</h4>
                <TactileSwitch
                  checked={!!stats?.macosTweaks?.fastDock}
                  onChange={() => handleToggleTweak('fastDock', stats?.macosTweaks?.fastDock, 'Toggle Fast Dock')}
                />
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">Removes the 0.5s hesitation delay when hovering near Dock edge.</p>
            </div>
            <div className="pt-2 border-t border-white/[0.04] flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">autohide-delay 0</span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${stats?.macosTweaks?.fastDock ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-white/5 text-slate-500'}`}>
                {stats?.macosTweaks?.fastDock ? '✓ Verified ON' : '○ Inactive OFF'}
              </span>
            </div>
          </div>

          {/* Clean Screenshots */}
          <div className="p-6 rounded-2xl bg-black/30 border border-white/[0.05] flex flex-col justify-between space-y-4 hover:border-white/15 transition-all">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-white">Window Screenshots (No Shadow)</h4>
                <TactileSwitch
                  checked={!!stats?.macosTweaks?.noShadowScreenshot}
                  onChange={() => handleToggleTweak('noShadowScreenshot', stats?.macosTweaks?.noShadowScreenshot, 'Toggle Screenshot Shadows')}
                />
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">Removes large drop shadow on window screenshots.</p>
            </div>
            <div className="pt-2 border-t border-white/[0.04] flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">disable-shadow</span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${stats?.macosTweaks?.noShadowScreenshot ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-white/5 text-slate-500'}`}>
                {stats?.macosTweaks?.noShadowScreenshot ? '✓ Verified ON' : '○ Inactive OFF'}
              </span>
            </div>
          </div>

          {/* Desktop Icons */}
          <div className="p-6 rounded-2xl bg-black/30 border border-white/[0.05] flex flex-col justify-between space-y-4 hover:border-white/15 transition-all">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-white">Desktop Icons & Stacks</h4>
                <TactileSwitch
                  checked={!!stats?.macosTweaks?.desktopIcons}
                  onChange={() => handleToggleTweak('desktopIcons', stats?.macosTweaks?.desktopIcons, 'Toggle Desktop Icons')}
                />
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">Show or hide all icons on macOS desktop for clean screen sharing.</p>
            </div>
            <div className="pt-2 border-t border-white/[0.04] flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">CreateDesktop</span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${stats?.macosTweaks?.desktopIcons ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-white/5 text-slate-500'}`}>
                {stats?.macosTweaks?.desktopIcons ? '✓ Verified ON' : '○ Inactive OFF'}
              </span>
            </div>
          </div>
        </div>
      </HoloCard>

            {/* Encrypted DNS Shield (AdGuard / Cloudflare / Default) */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-emerald-400" /> Encrypted DNS Shield & Ad-Blocker
              </h3>
              <CyberBadge variant="emerald" size="xs">SYSTEM NETWORK LAYER</CyberBadge>
            </div>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Enforce system-wide ad, tracker, and malware blocking at the macOS network resolver level via AdGuard DNS or Cloudflare 1.1.1.1.
            </p>
          </div>

          <span className="text-xs font-mono text-emerald-400 font-semibold px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            Active: {stats?.dnsProfile === 'adguard' ? 'AdGuard (Ad-Blocking)' : stats?.dnsProfile === 'cloudflare' ? 'Cloudflare 1.1.1.1' : 'Standard DHCP'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
          {[
            { id: 'adguard', name: 'AdGuard Ad-Blocking DNS', desc: 'Blocks ads, tracking cookies, and phishing domains across all apps system-wide.' },
            { id: 'cloudflare', name: 'Cloudflare 1.1.1.1', desc: 'Fastest DNS resolution with zero IP logging for maximum browsing speed.' },
            { id: 'default', name: 'Standard Automatic DHCP', desc: 'Restores standard ISP / router provided DNS configuration.' },
          ].map((profile) => (
            <button
              key={profile.id}
              onClick={() => triggerAction('set-dns-profile', { profile: profile.id }, 'Set DNS to ' + profile.name)}
              className={`p-6 rounded-2xl border text-left transition-all duration-150 flex flex-col justify-between space-y-3 ${
                (stats?.dnsProfile || 'default') === profile.id
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-white shadow-lg'
                  : 'bg-black/30 border-white/[0.04] text-slate-400 hover:border-white/15'
              }`}
            >
              <div>
                <div className="font-bold text-sm text-white flex items-center justify-between">
                  <span>{profile.name}</span>
                  {(stats?.dnsProfile || 'default') === profile.id && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">{profile.desc}</div>
              </div>
              <span className="text-[10px] font-mono text-slate-500">1-Click Network Switch</span>
            </button>
          ))}
        </div>
      </HoloCard>

      {/* 2. Apple Native Speedometer */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
              <Gauge className="w-5 h-5 text-emerald-400" /> Apple Native Network Quality Speedometer
            </h3>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Measures download, upload, bufferbloat, and network responsiveness RPM natively via <code className="text-emerald-300">/usr/bin/networkQuality</code>
            </p>
          </div>

          <TactileButton
            variant="primary"
            size="md"
            onClick={() => triggerAction('run-speed-test', {}, 'Run Apple Speed Test')}
          >
            Run Speedometer Test
          </TactileButton>
        </div>

        {stats?.networkQuality ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
            <div className="p-6 rounded-2xl bg-black/30 border border-white/[0.05] text-center space-y-2">
              <span className="text-xs text-slate-400 font-medium">Download Bandwidth</span>
              <div className="text-3xl font-extrabold text-white font-mono">{stats.networkQuality.dlMbps} <span className="text-xs text-slate-400 font-normal">Mbps</span></div>
            </div>
            <div className="p-6 rounded-2xl bg-black/30 border border-white/[0.05] text-center space-y-2">
              <span className="text-xs text-slate-400 font-medium">Upload Bandwidth</span>
              <div className="text-3xl font-extrabold text-white font-mono">{stats.networkQuality.ulMbps} <span className="text-xs text-slate-400 font-normal">Mbps</span></div>
            </div>
            <div className="p-6 rounded-2xl bg-black/30 border border-white/[0.05] text-center space-y-2">
              <span className="text-xs text-slate-400 font-medium">Responsiveness (RPM)</span>
              <div className="text-3xl font-extrabold text-emerald-400 font-mono">{stats.networkQuality.responsivenessRpm} <span className="text-xs text-slate-400 font-normal">RPM</span></div>
            </div>
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-black/20 border border-white/[0.04] text-center text-xs text-slate-400">
            Click "Run Speedometer Test" to benchmark your current Wi-Fi throughput and bufferbloat.
          </div>
        )}
      </HoloCard>

      {/* 3. Performance Profiles */}
      <HoloCard className="p-8 sm:p-12 space-y-5">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-slate-300" /> macOS Animation & Performance Profiles
          </h3>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">Control window animations and UI responsiveness curves</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
          {[
            { id: 'snappy', name: 'Ultra-Snappy Mode', desc: '0ms delay, instant Finder, zero animation curves', icon: Zap },
            { id: 'balanced', name: 'Balanced Mode', desc: 'Subtle high-refresh animations, responsive feel', icon: Sparkles },
            { id: 'default', name: 'Default Apple Mode', desc: 'Original macOS animations and delays', icon: Activity },
          ].map((prof) => (
            <button
              key={prof.id}
              onClick={() => {
                setPerfMode(prof.id as any);
                triggerAction('set-perf-mode', { duration: prof.id }, `Apply ${prof.name}`);
              }}
              className={`p-6 rounded-2xl border text-left transition-all duration-150 flex flex-col justify-between space-y-3 ${
                perfMode === prof.id
                  ? 'bg-white/[0.08] border-white/20 text-white shadow-xl scale-[1.02]'
                  : 'bg-black/30 border-white/[0.04] text-slate-400 hover:border-white/15'
              }`}
            >
              <div>
                <prof.icon className={`w-5 h-5 mb-3 ${perfMode === prof.id ? 'text-white' : 'text-slate-500'}`} />
                <div className="font-bold text-base text-white">{prof.name}</div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">{prof.desc}</div>
              </div>
              {perfMode === prof.id && (
                <span className="text-[11px] font-mono text-emerald-400 font-semibold flex items-center gap-1 pt-2 border-t border-white/[0.08]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Enforced Active
                </span>
              )}
            </button>
          ))}
        </div>
      </HoloCard>

      {/* 4. Quick Toggle Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Desktop Icons */}
        <HoloCard className="p-7 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-2xl bg-white/[0.05] border border-white/[0.06] text-slate-300">
              {stats?.desktopIconsHidden ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </div>
            <CyberBadge variant="slate" size="xs">
              {stats?.desktopIconsHidden ? 'HIDDEN' : 'VISIBLE'}
            </CyberBadge>
          </div>
          <div>
            <h4 className="font-bold text-base text-white">Desktop Icons</h4>
            <p className="text-xs text-slate-400 mt-1">Toggle desktop file icons for clean presentations.</p>
          </div>
          <TactileButton
            variant="secondary"
            size="md"
            className="w-full"
            onClick={() => triggerAction('toggle-desktop-icons', {}, 'Toggle Desktop Icons')}
          >
            {stats?.desktopIconsHidden ? 'Show Desktop Icons' : 'Hide Desktop Icons'}
          </TactileButton>
        </HoloCard>

        {/* Dark Mode */}
        <HoloCard className="p-7 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-2xl bg-white/[0.05] border border-white/[0.06] text-slate-300">
              <Moon className="w-5 h-5" />
            </div>
            <CyberBadge variant="slate" size="xs">THEME</CyberBadge>
          </div>
          <div>
            <h4 className="font-bold text-base text-white">Appearance Mode</h4>
            <p className="text-xs text-slate-400 mt-1">Instantly toggle macOS Dark or Light mode.</p>
          </div>
          <TactileButton
            variant="secondary"
            size="md"
            className="w-full"
            onClick={() => triggerAction('toggle-dark-mode', {}, 'Toggle Appearance')}
          >
            Toggle Appearance
          </TactileButton>
        </HoloCard>

        {/* Sleep Display */}
        <HoloCard className="p-7 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-2xl bg-white/[0.05] border border-white/[0.06] text-slate-300">
              <Monitor className="w-5 h-5" />
            </div>
            <CyberBadge variant="slate" size="xs">DISPLAY</CyberBadge>
          </div>
          <div>
            <h4 className="font-bold text-base text-white">Sleep Display</h4>
            <p className="text-xs text-slate-400 mt-1">Turn off screens immediately without sleeping Mac.</p>
          </div>
          <TactileButton
            variant="secondary"
            size="md"
            className="w-full"
            onClick={() => triggerAction('sleep-display', {}, 'Turn Off Display')}
          >
            Sleep Screens Now
          </TactileButton>
        </HoloCard>

        {/* Restart Audio */}
        <HoloCard className="p-7 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-2xl bg-white/[0.05] border border-white/[0.06] text-slate-300">
              <Volume2 className="w-5 h-5" />
            </div>
            <CyberBadge variant="slate" size="xs">AUDIO</CyberBadge>
          </div>
          <div>
            <h4 className="font-bold text-base text-white">Restart CoreAudio</h4>
            <p className="text-xs text-slate-400 mt-1">Fix crackling audio or Bluetooth headphone latency.</p>
          </div>
          <TactileButton
            variant="secondary"
            size="md"
            className="w-full"
            onClick={() => triggerAction('restart-audio', {}, 'Restart CoreAudio')}
          >
            Restart Audio Engine
          </TactileButton>
        </HoloCard>
      </div>

      {/* 5. Diagnostics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <HoloCard className="p-8 sm:p-10 flex flex-col justify-between space-y-5">
          <div>
            <h4 className="font-bold text-base text-white">Spotlight Application Re-Index</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Forces macOS to re-scan `/Applications` and restarts Spotlight daemons if apps don't show up in search.
            </p>
          </div>
          <TactileButton
            variant="primary"
            size="md"
            className="w-full"
            onClick={() => triggerAction('fix-spotlight', {}, 'Spotlight Repair')}
          >
            Repair Spotlight Now
          </TactileButton>
        </HoloCard>

        <HoloCard className="p-8 sm:p-10 flex flex-col justify-between space-y-5">
          <div>
            <h4 className="font-bold text-base text-white">Flush DNS Resolver Cache</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Flushes `mDNSResponder` if websites, local domains, or staging environments fail to resolve.
            </p>
          </div>
          <TactileButton
            variant="secondary"
            size="md"
            className="w-full"
            onClick={() => triggerAction('flush-dns', {}, 'Flush DNS Cache')}
          >
            Flush DNS Resolver
          </TactileButton>
        </HoloCard>
      </div>
    </div>
  );
};
