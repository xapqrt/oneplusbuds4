import React, { useState } from 'react';
import {
  Skull,
  AlertTriangle,
  Flame,
  CheckCircle2,
  X,
  ShieldAlert,
  Zap,
  Radio,
  Trash2,
  Chrome
} from 'lucide-react';
import { sound } from '../utils/audio';

interface SupernovaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
}

export const SupernovaModal: React.FC<SupernovaModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  loading
}) => {
  const [confirmed, setConfirmed] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl bg-[#12080a] border border-rose-500/40 p-8 sm:p-10 space-y-6 shadow-[0_0_60px_rgba(244,63,94,0.25)] animate-in zoom-in-95 duration-150 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Crimson Glow */}
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-36 bg-rose-500/15 blur-3xl rounded-full" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-rose-500/20 pb-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.4)]">
              <Skull className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-white tracking-tight">SUPERNOVA: KILL EVERYTHING</h3>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-mono font-bold tracking-wider">
                  EMERGENCY
                </span>
              </div>
              <p className="text-xs text-rose-300/80 mt-0.5">Nuclear system termination & absolute RAM recovery</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.05] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Warning List */}
        <div className="space-y-3 relative z-10">
          <div className="p-4 rounded-2xl bg-black/50 border border-rose-500/20 space-y-2.5 text-xs">
            <div className="font-bold text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              Targeted for Immediate Termination:
            </div>
            <ul className="space-y-2 text-slate-300 pl-1 font-mono text-[11px]">
              <li className="flex items-center gap-2">
                <Chrome className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>All background Chrome tabs & non-dashboard browsers</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span>Discord, Slack, Spotify, Steam, Zoom, Notion, Obsidian, Telegram</span>
              </li>
              <li className="flex items-center gap-2">
                <Radio className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Runaway development servers & background runtimes</span>
              </li>
              <li className="flex items-center gap-2">
                <Trash2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>Zombie processes, transient buffers, Trash, & clipboard sanitized</span>
              </li>
            </ul>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed px-1">
            *This control center (<code className="text-white">localhost:3334</code>), Finder, and critical macOS kernel daemons will stay active.*
          </p>
        </div>

        {/* Safety Confirm Checkbox */}
        <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/10 cursor-pointer hover:border-white/20 transition-colors relative z-10">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => {
              sound.playClick();
              setConfirmed(e.target.checked);
            }}
            className="w-4 h-4 rounded text-rose-500 focus:ring-rose-500 accent-rose-500 cursor-pointer"
          />
          <span className="text-xs font-semibold text-slate-200">
            Arm Nuclear Purge: I confirm closing all secondary apps and tabs
          </span>
        </label>

        {/* Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-rose-500/20 relative z-10">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            Cancel
          </button>

          <button
            disabled={!confirmed || loading}
            onClick={() => {
              sound.playPurge();
              onConfirm();
            }}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold tracking-tight shadow-[0_0_25px_rgba(244,63,94,0.4)] active:scale-95 transition-all flex items-center gap-2"
          >
            <Flame className="w-4 h-4 animate-bounce" />
            <span>{loading ? 'Executing Supernova...' : 'EXECUTE SUPERNOVA PURGE'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
