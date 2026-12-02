// components/views/sorter/Phase1Triage.tsx
'use client';

import React from 'react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../../types/trainee';
import { Check, ArrowRight, Heart } from 'lucide-react';
import { TraineePortrait } from '../../common/TraineePortrait';
import { hexToRgba } from '../../../utils/colorHelpers';

interface Phase1TriageProps {
  group: Trainee[];
  currentPicks: string[];
  cycle: number;
  groupIdx: number;
  totalGroups: number;
  totalQualified: number;
  targetThreshold?: number;
  mode: TerminologyMode;
  portraitLook?: PortraitLookMode;
  onTogglePick: (id: string) => void;
  onConfirmGroup: () => void;
}

export const Phase1Triage: React.FC<Phase1TriageProps> = ({
  group,
  currentPicks,
  cycle,
  groupIdx,
  totalGroups,
  totalQualified,
  targetThreshold = 60,
  mode,
  portraitLook = 'race',
  onTogglePick,
  onConfirmGroup,
}) => {
  const maxPicks = group.length >= 5 ? 3 : Math.max(1, Math.min(2, group.length));
  const gridLayoutClass =
    group.length <= 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-3 sm:grid-cols-3 lg:grid-cols-5';

  return (
    <div className="space-y-3 sm:space-y-6 select-none">
      {/* Group Subheader (Compact on Mobile) */}
      <div className="flex flex-row items-center justify-between gap-2 bg-slate-950/60 light:bg-white p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-800 light:border-slate-200/90 light:shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-pink-500/20 light:bg-pink-100 text-pink-300 light:text-pink-700 uppercase tracking-wider border border-pink-500/30 light:border-pink-200 flex items-center gap-1">
              <Heart className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-pink-400 text-pink-400 light:fill-pink-600 light:text-pink-600" />
              <span>
                Pass {cycle}/3 • Grp {groupIdx + 1}/{totalGroups}
              </span>
            </span>
            <span className="text-[11px] sm:text-xs text-slate-300 light:text-slate-700">
              Pick up to <strong className="text-pink-400 light:text-pink-600 font-bold">{maxPicks}</strong>
            </span>
          </div>
          <p className="text-[10px] sm:text-xs text-slate-400 light:text-slate-500 mt-0.5 hidden xs:block">
            Tap the trainees that catch your eye, or skip freely.
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="text-[9px] sm:text-[10px] text-slate-400 light:text-slate-500 uppercase tracking-widest block font-bold">
            Shortlisted
          </span>
          <span className="text-xs sm:text-sm font-mono font-black text-amber-400 light:text-amber-600">
            {totalQualified} <span className="text-slate-500 text-[10px] sm:text-xs">/ {targetThreshold}</span>
          </span>
        </div>
      </div>

      {/* Compact Beveled Card Holders Grid */}
      <div className={`grid ${gridLayoutClass} gap-2 sm:gap-3.5`}>
        {group.map((trainee) => {
          const pickIndex = currentPicks.indexOf(trainee.id);
          const isSelected = pickIndex !== -1;
          const primary = trainee.colors?.primary || '#EC4899';
          const secondary = trainee.colors?.secondary || '#6366F1';

          return (
            <button
              key={trainee.id}
              type="button"
              onClick={() => onTogglePick(trainee.id)}
              data-portrait-overlay="true"
              style={{
                WebkitMaskImage: '-webkit-radial-gradient(white, black)',
                borderColor: isSelected ? primary : undefined,
                boxShadow: isSelected
                  ? `0 12px 28px -8px ${hexToRgba(primary, 0.45)}, 0 0 0 1px ${hexToRgba(secondary, 0.45)}`
                  : undefined,
              }}
              className={`group relative rounded-2xl isolate overflow-hidden [mask-image:radial-gradient(white,black)] border-[3px] text-left transition-all duration-200 flex flex-col justify-between aspect-[4/5] sm:aspect-[3/4] p-2 sm:p-3.5 cursor-pointer bg-[#0a0f1d] active:scale-[0.97] ${
                isSelected
                  ? 'scale-[1.02] shadow-xl'
                  : 'border-slate-700/90 light:border-slate-300/95 hover:border-pink-400/80 hover:shadow-xl'
              }`}
            >
              {/* Character Artwork with Corner-Clip Guard */}
              <div className="absolute inset-0 z-0 overflow-hidden">
                <TraineePortrait
                  trainee={trainee}
                  lookMode={portraitLook}
                  alt={trainee.nameEn}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover object-top scale-[1.03] drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:scale-[1.07]"
                  auraClassName="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-125 saturate-150 brightness-110 pointer-events-none group-hover:opacity-60 transition-opacity"
                  emojiClassName="text-4xl sm:text-5xl"
                />
                <div className="absolute inset-x-0 bottom-0 h-16 sm:h-24 bg-gradient-to-t from-[#0a0f1d] via-[#0a0f1d]/75 to-transparent pointer-events-none z-20" />
              </div>

              {/* Character Two-Color Hover/Selection Accent Sheen */}
              <div
                className={`pointer-events-none absolute inset-0 z-[5] transition-opacity duration-200 ${
                  isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-70'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${hexToRgba(primary, 0.24)} 0%, transparent 45%, ${hexToRgba(secondary, 0.22)} 100%)`,
                }}
              />

              {/* Inner Specular Bevel */}
              <div className="pointer-events-none absolute inset-0 rounded-[13px] ring-1 ring-inset ring-white/25 z-30" />

              {/* Selection Status Badge */}
              <div className="relative z-20 flex justify-end">
                {isSelected ? (
                  <span
                    className="h-5 sm:h-6 px-1.5 sm:px-2.5 rounded-md sm:rounded-lg text-white font-black text-[9px] sm:text-[11px] flex items-center gap-1 shadow-md"
                    style={{
                      background: `linear-gradient(135deg, ${primary}, #ec4899)`,
                    }}
                  >
                    <Check className="w-3 h-3 stroke-[3]" /> #{pickIndex + 1}
                  </span>
                ) : (
                  <span className="h-5 sm:h-6 px-1.5 sm:px-2.5 rounded-md sm:rounded-lg bg-black/60 backdrop-blur-md text-slate-200 font-bold text-[9px] sm:text-[10px] border border-white/15 flex items-center">
                    Pick
                  </span>
                )}
              </div>

              {/* Trainee Name */}
              <div className="relative z-20">
                <p className="text-xs sm:text-base font-black text-white leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] truncate">
                  {mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn}
                </p>
                {mode !== 'jp' && trainee.nameJp && (
                  <p className="text-[9px] sm:text-[11px] text-pink-200 font-semibold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] mt-0.5 truncate">
                    {trainee.nameJp}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Advance Action Button */}
      <button
        type="button"
        onClick={onConfirmGroup}
        data-keep-white="true"
        className="w-full py-3 sm:py-4 px-4 sm:px-6 rounded-xl sm:rounded-2xl bg-gradient-to-r from-pink-600 via-rose-600 to-pink-500 hover:from-pink-500 hover:to-rose-500 text-white font-black text-xs sm:text-sm transition-all shadow-xl shadow-pink-600/20 flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
      >
        <span>
          {currentPicks.length === 0
            ? 'Skip Group & Continue'
            : `Confirm (${currentPicks.length}) & Next`}
        </span>
        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
      </button>
    </div>
  );
};