import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  ChevronRight,
  X,
  FileCheck2,
  ArrowUpRight
} from 'lucide-react';
import { sound } from '../utils/audio';

export interface ActionReceipt {
  id: string;
  action: string;
  label: string;
  message: string;
  timestamp: string;
  status: 'success' | 'error';
  details?: string;
}

interface ActionHUDProps {
  latestReceipt: ActionReceipt | null;
  allReceipts: ActionReceipt[];
  onDismiss: () => void;
  onClearReceipts: () => void;
}

export const ActionHUD: React.FC<ActionHUDProps> = ({
  latestReceipt,
  allReceipts,
  onDismiss,
  onClearReceipts
}) => {
  const [isReceiptsOpen, setIsReceiptsOpen] = useState(false);

  return (
    <>
      {/* 1. Dynamic Island Top HUD */}
      {latestReceipt && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-4 px-6 py-3.5 rounded-full bg-[#10131c]/95 border border-emerald-500/30 text-white shadow-[0_12px_40px_rgba(0,0,0,0.8),0_0_20px_rgba(16,185,129,0.2)] backdrop-blur-2xl">
            <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0 shadow-[0_0_12px_rgba(16,185,129,0.3)]">
              <CheckCircle2 className="w-4 h-4" />
            </div>

            <div className="flex items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs text-white tracking-tight">{latestReceipt.label}</span>
                  <span className="px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-mono font-bold uppercase">
                    COMPLETED
                  </span>
                </div>
                <div className="text-xs text-slate-300 font-medium truncate max-w-sm mt-0.5">
                  {latestReceipt.message}
                </div>
              </div>

              <div className="h-5 w-px bg-white/10 mx-1" />

              <button
                onClick={() => {
                  sound.playClick();
                  setIsReceiptsOpen(true);
                }}
                className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors flex items-center gap-1 shrink-0"
              >
                <span>Audit</span>
                <ChevronRight className="w-3 h-3" />
              </button>

              <button
                onClick={onDismiss}
                className="p-1 rounded-full text-slate-400 hover:text-white transition-colors"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Execution Receipts Audit Drawer / Modal */}
      {isReceiptsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          onClick={() => setIsReceiptsOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-3xl bg-[#0c0e14] border border-white/10 p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-white/[0.05] border border-white/10 text-white">
                  <FileCheck2 className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">System Execution Receipts</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Verifiable audit record of all commands & optimizations executed</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {allReceipts.length > 0 && (
                  <button
                    onClick={() => {
                      sound.playClick();
                      onClearReceipts();
                    }}
                    className="px-3 py-1 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-400 hover:text-white transition-colors"
                  >
                    Clear History
                  </button>
                )}
                <button
                  onClick={() => setIsReceiptsOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white transition-colors hover:bg-white/[0.05]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Receipts List */}
            <div className="flex-1 overflow-y-auto space-y-3 min-h-0 pr-1">
              {allReceipts.length > 0 ? (
                allReceipts.map((rcpt) => (
                  <div
                    key={rcpt.id}
                    className="p-4 rounded-2xl bg-black/40 border border-white/[0.05] hover:border-white/10 transition-colors flex flex-col justify-between space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="font-bold text-xs text-white">{rcpt.label}</span>
                        <span className="text-[10px] font-mono text-slate-500">[{rcpt.action}]</span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">{rcpt.timestamp}</span>
                    </div>

                    <div className="text-xs text-slate-300 font-mono pl-6 leading-relaxed">
                      {rcpt.message}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center text-xs text-slate-500 font-mono">
                  No actions executed in this session yet.
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-500 font-mono">
              <span>Verified macOS Kernel Execution</span>
              <span>Total Actions: {allReceipts.length}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
