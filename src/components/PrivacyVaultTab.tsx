import React from 'react';
import { Shield, ShieldAlert, Mic, MicOff, Trash2, Key, Eye, EyeOff, Lock, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { HoloCard, TactileButton, CyberBadge, StatusLed } from './UIElements';
import { AudioSoundboardStudio } from './AudioSoundboardStudio';
import { sound } from '../utils/audio';

interface PrivacyVaultProps {
  stats: any;
  triggerAction: (action: string, payload: any, label: string) => Promise<void>;
  loadingAction: string | null;
}

export const PrivacyVaultTab: React.FC<PrivacyVaultProps> = ({ stats, triggerAction, loadingAction }) => {
  const clipboard = stats?.clipboard || { isSensitive: false, type: 'Clean / Plaintext', length: 0, preview: '', clean: true };
  const micMuted = !!stats?.micMuted;
  const browserCaches = stats?.browserCaches || { chrome: '1.6G', safari: '0 MB', edge: '0 MB' };

  const handleShredClipboard = () => {
    sound.playPurge();
    triggerAction('shred-clipboard', {}, 'Shred macOS Clipboard Memory');
  };

  const handleToggleMic = () => {
    sound.playClick();
    triggerAction('toggle-mic', {}, micMuted ? 'Unlock Hardware Microphone' : 'Lock Down Hardware Microphone');
  };

  const handlePurgeBrowsers = () => {
    sound.playPurge();
    triggerAction('purge-browsers', {}, 'Purge Multi-Browser Cache Artifacts');
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      
      {/* Top Hero Banner */}
      <HoloCard className="p-8 sm:p-12 space-y-8 bg-gradient-to-b from-[#131a26]/90 to-[#0b0f17]/90 border border-white/10 rounded-3xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-slate-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]">
              <Shield className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight text-white">Privacy Vault & Hygiene Cockpit</h1>
                <CyberBadge variant="slate">KERNEL DEFENSE</CyberBadge>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Zero-trust hygiene: sanitize memory-resident pasteboards, lock down audio input, and erase tracking traces.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-slate-300">
              <StatusLed color={micMuted ? 'red' : 'green'} size="sm" />
              <span>Mic: {micMuted ? 'HARDWARE LOCKED (0%)' : 'ONLINE (LISTENING)'}</span>
            </div>
          </div>
        </div>
      </HoloCard>

      {/* Main Grid: 2-Column Luxury Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        
        {/* Card 1: Clipboard Secret Sentry */}
        <HoloCard className="p-8 sm:p-10 space-y-6 bg-[#0c101c]/90 border border-white/10 rounded-3xl flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
              <div className="flex items-center gap-3">
                <Key className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-base text-white tracking-tight">Clipboard Privacy Sentry</h3>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-medium border ${
                clipboard.isSensitive
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/30 animate-pulse'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}>
                {clipboard.isSensitive ? '⚠️ LEAK DETECTED' : '✓ PASTEBOARD CLEAN'}
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Any installed macOS app or background helper can read your pasteboard (`pbpaste`) without requesting user permission. Lingering API keys and passwords in clipboard represent a silent security vulnerability.
            </p>

            {/* Live Clipboard Status Box */}
            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3 font-mono text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Detected Content Type:</span>
                <span className="text-white font-semibold">{clipboard.type}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Pasteboard Length:</span>
                <span className="text-white font-semibold">{clipboard.length} characters</span>
              </div>
              <div className="pt-2 border-t border-white/[0.04] flex justify-between items-center text-slate-400">
                <span>Masked Preview:</span>
                <span className="text-amber-300 font-mono text-xs max-w-[240px] truncate">
                  {clipboard.preview || '(Empty)'}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <TactileButton
              onClick={handleShredClipboard}
              disabled={loadingAction === 'shred-clipboard' || clipboard.length === 0}
              variant="danger"
              className="w-full py-3.5 rounded-2xl text-xs font-mono font-bold flex items-center justify-center gap-2 shadow-lg shadow-rose-950/30"
            >
              <Trash2 className="w-4 h-4" />
              <span>{loadingAction === 'shred-clipboard' ? 'Shredding Memory...' : 'Shred Clipboard Memory Now'}</span>
            </TactileButton>
          </div>
        </HoloCard>

        {/* Card 2: CoreAudio Hardware Mic Lockdown */}
        <HoloCard className="p-8 sm:p-10 space-y-6 bg-[#0c101c]/90 border border-white/10 rounded-3xl flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
              <div className="flex items-center gap-3">
                {micMuted ? <MicOff className="w-5 h-5 text-rose-400" /> : <Mic className="w-5 h-5 text-emerald-400" />}
                <h3 className="font-bold text-base text-white tracking-tight">CoreAudio Mic Lockdown</h3>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-medium border ${
                micMuted
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}>
                {micMuted ? 'MUTE ACTIVE (0%)' : 'INPUT ACTIVE'}
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Enforces a hardware input mute directly at the macOS CoreAudio subsystem level. When activated, all system audio input devices are locked to 0% gain, preventing third-party background software from capturing ambient room audio.
            </p>

            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-slate-400">Current Input Level</div>
                <div className="text-2xl font-bold font-mono text-white mt-1">
                  {micMuted ? '0% (Silenced)' : '50% (Normal)'}
                </div>
              </div>
              <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${
                micMuted
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              }`}>
                {micMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              </div>
            </div>
          </div>

          <div className="pt-4">
            <TactileButton
              onClick={handleToggleMic}
              disabled={loadingAction === 'toggle-mic'}
              variant={micMuted ? 'primary' : 'danger'}
              className="w-full py-3.5 rounded-2xl text-xs font-mono font-bold flex items-center justify-center gap-2 shadow-lg"
            >
              {micMuted ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              <span>
                {loadingAction === 'toggle-mic'
                  ? 'Toggling...'
                  : micMuted
                  ? 'Restore Hardware Microphone (Unmute)'
                  : 'Lock Down Hardware Mic (Set 0% Input)'}
              </span>
            </TactileButton>
          </div>
        </HoloCard>

        {/* Card 3: Multi-Browser Cache & Web Artifact Scrubber */}
        <HoloCard className="p-8 sm:p-10 space-y-6 bg-[#0c101c]/90 border border-white/10 rounded-3xl lg:col-span-2 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
            <div className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-cyan-400" />
              <div>
                <h3 className="font-bold text-base text-white tracking-tight">Multi-Browser Artifact & Cache Purge</h3>
                <p className="text-xs text-slate-400 mt-0.5">Cleans Chrome, Arc, Safari, Brave caching directories without logging out of saved accounts.</p>
              </div>
            </div>
            <TactileButton
              onClick={handlePurgeBrowsers}
              disabled={loadingAction === 'purge-browsers'}
              variant="secondary"
              className="px-5 py-2.5 rounded-xl text-xs font-mono font-semibold flex items-center gap-2 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10"
            >
              <RefreshCw className="w-4 h-4 text-cyan-400" />
              <span>Purge All Browser Caches</span>
            </TactileButton>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-slate-400">Google Chrome Cache</div>
                <div className="text-lg font-bold text-white font-mono mt-1">{browserCaches.chrome || '1.6 GB'}</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 text-[10px] font-mono">RECLAIMABLE</span>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-slate-400">Arc / Chromium Cache</div>
                <div className="text-lg font-bold text-white font-mono mt-1">~240 MB</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 text-[10px] font-mono">RECLAIMABLE</span>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-slate-400">Apple Safari WebKitCache</div>
                <div className="text-lg font-bold text-white font-mono mt-1">{browserCaches.safari || '0 MB'}</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-mono">VERIFIED</span>
            </div>
          </div>
        </HoloCard>

      </div>

      {/* Synthesized Acoustic Feedback & Soundboard Studio */}
      <AudioSoundboardStudio />

    </div>
  );
};
