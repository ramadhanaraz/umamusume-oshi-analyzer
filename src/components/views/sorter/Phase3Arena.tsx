// components/views/sorter/Phase3Arena.tsx
'use client';

import React, { useEffect } from 'react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../../types/trainee';
import { Crown, Heart, Sparkles, RotateCcw } from 'lucide-react';
import { TraineePortrait } from '../../common/TraineePortrait';
import { hexToRgba } from '../../../utils/colorHelpers';

interface Phase3ArenaProps {
  left: Trainee;
  right: Trainee;
  comparisonsDone: number;
  totalEstimate: number;
  mode: TerminologyMode;
  portraitLook?: PortraitLookMode;
  onChoose: (choice: 'LEFT' | 'RIGHT' | 'TIE') => void;
  onUndo?: () => void;
  canUndo?: boolean;
}

export const Phase3Arena: React.FC<Phase3ArenaProps> = ({
  left,
  right,
  comparisonsDone,
  totalEstimate,
  mode,
  portraitLook = 'race',
  onChoose,
  onUndo,
  canUndo = false,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        onChoose('LEFT');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        onChoose('RIGHT');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        onChoose('TIE');
      } else if ((e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') && canUndo && onUndo) {
        onUndo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onChoose, onUndo, canUndo]);

  const leftPrimary = left.colors?.primary || '#EC4899';
  const leftSecondary = left.colors?.secondary || '#F43F5E';
  const rightPrimary = right.colors?.primary || '#06B6D4';
  const rightSecondary = right.colors?.secondary || '#6366F1';

  return (
    <div className="space-y-3 sm:space-y-6 select-none">
      {/* Header */}
      <div className="text-center space-y-1 sm:space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-pink-500/20 via-rose-500/20 to-amber-500/20 light:from-pink-100 light:via-rose-100 light:to-amber-100 border border-pink-500/30 light:border-pink-200 text-pink-300 light:text-pink-700 text-[10px] sm:text-xs font-black uppercase tracking-widest shadow-md light:shadow-sm">
          <Crown className="w-3.5 h-3.5 text-amber-400 light:text-amber-600" />
          <span>Championship Duel</span>
          <Sparkles className="w-3 h-3 text-amber-300 light:text-amber-500" />
        </div>

        <h2 className="text-lg sm:text-2xl font-black text-white light:text-slate-900 tracking-tight">
          Crown Your Ultimate #1 Oshi
        </h2>

        <p className="text-[11px] sm:text-sm text-slate-400 light:text-slate-600">
          Duel <strong className="text-pink-400 light:text-pink-600 font-mono">{comparisonsDone + 1}</strong> of ~{totalEstimate} • Tap your favorite!
        </p>
      </div>

      {/* Side-by-Side 1v1 Split Screen (Beveled SSR Holders + Corner-Clip Guard) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
        {/* Left Candidate */}
        <button
          type="button"
          onClick={() => onChoose('LEFT')}
          data-portrait-overlay="true"
          style={{
            WebkitMaskImage: '-webkit-radial-gradient(white, black)',
            borderColor: hexToRgba(leftPrimary, 0.72),
          }}
          className="group relative rounded-2xl isolate overflow-hidden [mask-image:radial-gradient(white,black)] border-[3px] bg-[#0a0f1d] transition-all duration-200 p-2.5 sm:p-6 flex flex-col justify-between aspect-[3/4] sm:aspect-square text-left shadow-xl hover:scale-[1.015] active:scale-[0.97] cursor-pointer"
        >
          <div className="absolute inset-0 z-0 overflow-hidden">
            <TraineePortrait
              trainee={left}
              lookMode={portraitLook}
              alt={left.nameEn}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover object-top scale-[1.03] drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-[1.07]"
              auraClassName="absolute inset-0 w-full h-full object-cover blur-3xl opacity-45 scale-125 saturate-150 brightness-110 pointer-events-none group-hover:opacity-65 transition-opacity"
              emojiClassName="text-5xl sm:text-6xl"
            />
            <div className="absolute inset-x-0 bottom-0 h-20 sm:h-32 bg-gradient-to-t from-[#0a0f1d] via-[#0a0f1d]/75 to-transparent pointer-events-none z-20" />
          </div>

          <div
            className="pointer-events-none absolute inset-0 z-[5] opacity-0 group-hover:opacity-80 transition-opacity duration-200"
            style={{
              background: `linear-gradient(135deg, ${hexToRgba(leftPrimary, 0.22)} 0%, transparent 48%, ${hexToRgba(leftSecondary, 0.2)} 100%)`,
            }}
          />
          <div className="pointer-events-none absolute inset-0 rounded-[13px] ring-1 ring-inset ring-white/25 z-30" />

          <div className="relative z-20 flex justify-between items-center">
            <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded-lg sm:rounded-xl bg-pink-600 text-white font-black text-[9px] sm:text-xs uppercase tracking-wider shadow-lg flex items-center gap-1">
              <Heart className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-white" />
              <span>A</span>
            </span>
            <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-200 hidden sm:inline-block bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/15">
              ← or A
            </span>
          </div>

          <div className="relative z-20">
            <h3 className="text-sm sm:text-3xl font-black text-white leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] truncate">
              {mode === 'jp' ? left.nameJp || left.nameEn : left.nameEn}
            </h3>
            {mode !== 'jp' && left.nameJp && (
              <p className="text-[10px] sm:text-sm text-pink-200 font-semibold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] mt-0.5 truncate">
                {left.nameJp}
              </p>
            )}
          </div>
        </button>

        {/* Right Candidate */}
        <button
          type="button"
          onClick={() => onChoose('RIGHT')}
          data-portrait-overlay="true"
          style={{
            WebkitMaskImage: '-webkit-radial-gradient(white, black)',
            borderColor: hexToRgba(rightPrimary, 0.72),
          }}
          className="group relative rounded-2xl isolate overflow-hidden [mask-image:radial-gradient(white,black)] border-[3px] bg-[#0a0f1d] transition-all duration-200 p-2.5 sm:p-6 flex flex-col justify-between aspect-[3/4] sm:aspect-square text-left shadow-xl hover:scale-[1.015] active:scale-[0.97] cursor-pointer"
        >
          <div className="absolute inset-0 z-0 overflow-hidden">
            <TraineePortrait
              trainee={right}
              lookMode={portraitLook}
              alt={right.nameEn}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover object-top scale-[1.03] drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-[1.07]"
              auraClassName="absolute inset-0 w-full h-full object-cover blur-3xl opacity-45 scale-125 saturate-150 brightness-110 pointer-events-none group-hover:opacity-65 transition-opacity"
              emojiClassName="text-5xl sm:text-6xl"
            />
            <div className="absolute inset-x-0 bottom-0 h-20 sm:h-32 bg-gradient-to-t from-[#0a0f1d] via-[#0a0f1d]/75 to-transparent pointer-events-none z-20" />
          </div>

          <div
            className="pointer-events-none absolute inset-0 z-[5] opacity-0 group-hover:opacity-80 transition-opacity duration-200"
            style={{
              background: `linear-gradient(135deg, ${hexToRgba(rightPrimary, 0.22)} 0%, transparent 48%, ${hexToRgba(rightSecondary, 0.2)} 100%)`,
            }}
          />
          <div className="pointer-events-none absolute inset-0 rounded-[13px] ring-1 ring-inset ring-white/25 z-30" />

          <div className="relative z-20 flex justify-between items-center">
            <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded-lg sm:rounded-xl bg-cyan-600 text-white font-black text-[9px] sm:text-xs uppercase tracking-wider shadow-lg flex items-center gap-1">
              <Heart className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-white" />
              <span>B</span>
            </span>
            <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-200 hidden sm:inline-block bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/15">
              → or D
            </span>
          </div>

          <div className="relative z-20">
            <h3 className="text-sm sm:text-3xl font-black text-white leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] truncate">
              {mode === 'jp' ? right.nameJp || right.nameEn : right.nameEn}
            </h3>
            {mode !== 'jp' && right.nameJp && (
              <p className="text-[10px] sm:text-sm text-cyan-200 font-semibold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] mt-0.5 truncate">
                {right.nameJp}
              </p>
            )}
          </div>
        </button>
      </div>

      {/* Tie & Undo Action Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => onChoose('TIE')}
          className="flex-1 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-slate-800/90 hover:bg-slate-700 light:bg-white light:hover:bg-pink-50 border border-slate-700 hover:border-pink-500/40 light:border-slate-300 light:hover:border-pink-300 text-slate-200 light:text-slate-800 font-black text-[11px] sm:text-xs transition-all shadow-md light:shadow-sm active:scale-[0.98] text-center flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>💕 Both Are Absolute Faves!</span>
          <span className="text-slate-400 light:text-slate-500 font-mono text-[10px] hidden md:inline">[↓ / S]</span>
        </button>

        {canUndo && onUndo && (
          <button
            type="button"
            onClick={onUndo}
            className="px-3 sm:px-4 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-slate-900 hover:bg-slate-800 light:bg-white light:hover:bg-slate-100 border border-slate-800 hover:border-slate-700 light:border-slate-300 text-slate-300 hover:text-white light:text-slate-700 light:hover:text-slate-900 font-bold text-[11px] sm:text-xs transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-sm shrink-0"
            title="Undo previous duel"
          >
            <RotateCcw className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
            <span className="hidden xs:inline">Undo</span>
          </button>
        )}
      </div>
    </div>
  );
};