'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Umawife Analyzer client error:', error);
  }, [error]);

  const handleResetStorageAndReload = () => {
    try {
      localStorage.removeItem('umamusume-top50-roster');
      localStorage.removeItem('umamusume-top50-calc-settings');
      localStorage.removeItem('umamusume-top50-terminology-mode');
      localStorage.removeItem('umamusume-top50-portrait-look');
      localStorage.removeItem('umamusume-top50-analysis-scope');
      localStorage.removeItem('umamusume-top50-sorter-session');
    } catch {
      // Ignore storage errors in restricted contexts
    }
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#070b16] text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-[#0e1424] border border-rose-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white">
              Something went wrong on the client
            </h2>
            <p className="text-xs text-slate-400">
              An unexpected error occurred while rendering Umawife Analyzer.
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 font-mono text-xs text-rose-300 break-words">
          {error?.message || 'Unknown client-side exception'}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>

          <button
            type="button"
            onClick={handleResetStorageAndReload}
            className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95"
          >
            <Trash2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Reset Local Cache &amp; Reload</span>
          </button>
        </div>
      </div>
    </div>
  );
}
