// components/views/sorter/Phase2Swiss.tsx
'use client';

import React from 'react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../../types/trainee';
import { Crown, Star, ArrowRight, Trophy } from 'lucide-react';
import { TraineePortrait } from '../../common/TraineePortrait';
import { hexToRgba } from '../../../utils/colorHelpers';

interface Phase2SwissProps {
  group: Trainee[];
  currentPicks: { first: string | null; second: string | null };
  round: number;
  clusterIdx: number;
  totalClusters: number;
  totalQualifiers: number;
  mode: TerminologyMode;
  portraitLook?: PortraitLookMode;
  onPick: (id: string) => void;
  onConfirmCluster: () => void;
}

export const Phase2Swiss: React.FC<Phase2SwissProps> = ({
  group,
  currentPicks,
  round,
  clusterIdx,
  totalClusters,
  totalQualifiers,
  mode,
  portraitLook = 'race',
  onPick,
  onConfirmCluster,
}) => {
  const gridLayoutClass =
    group.length === 4
      ? 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-3 sm:grid-cols-3';

  return (
    <div className="space-y-3 sm:space-y-6 select-none">
      {/* Group Subheader */}
      <div className="flex flex-row items-center justify-between gap-2 bg-slate-950/60 light:bg-white p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-800 light:border-slate-200/90 light:shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 light:bg-indigo-100 text-indigo-300 light:text-indigo-700 uppercase tracking-wider border border-indigo-500/30 light:border-indigo-200 flex items-center gap-1">
              <Trophy className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-indigo-400 light:text-indigo-600" />
              <span>
                Round {round}/3 • Cluster {clusterIdx + 1}/{totalClusters}
              </span>
            </span>
            <span className="text-[11px] sm:text-xs text-slate-300 light:text-slate-700">
              Pick <strong className="text-amber-400 light:text-amber-600">1st</strong> &amp;{' '}
              <strong className="text-slate-200 light:text-slate-800">2nd</strong> Fave
            </span>
          </div>
          <p className="text-[10px] sm:text-xs text-slate-400 light:text-slate-500 mt-0.5 hidden xs:block">
            Tap your top two choices in this group.
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-[9px] sm:text-[10px] text-slate-400 light:text-slate-500 uppercase tracking-widest block font-bold">
            Active
          </span>
          <span className="text-xs sm:text-sm font-mono font-black text-indigo-400 light:text-indigo-600">
            {totalQualifiers}
          </span>
        </div>
      </div>

      {/* Showdown Row */}
      <div className={`grid ${gridLayoutClass} gap-2 sm:gap-4`}>
        {group.map((trainee) => {
          const isFirst = currentPicks.first === trainee.id;
          const isSecond = currentPicks.second === trainee.id;
          const primary = trainee.colors?.primary || '#6366F1';
          const secondary = trainee.colors?.secondary || '#EC4899';

          let borderClass =
            'border-slate-700/90 light:border-slate-300/95 hover:border-indigo-400/80 hover:shadow-xl';
          if (isFirst) {
            borderClass =
              'border-amber-400 shadow-xl shadow-amber-500/25 scale-[1.02]';
          } else if (isSecond) {
            borderClass =
              'border-slate-200 light:border-slate-400 shadow-lg shadow-slate-300/20 scale-[1.01]';
          }

          return (
            <button
              key={trainee.id}
              type="button"
              onClick={() => onPick(trainee.id)}
              data-portrait-overlay="true"
              style={{ WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
              className={`group relative rounded-2xl isolate overflow-hidden [mask-image:radial-gradient(white,black)] border-[3px] text-left transition-all duration-200 flex flex-col justify-between aspect-[4/5] sm:aspect-[3/4] p-2.5 sm:p-4 cursor-pointer bg-[#0a0f1d] active:scale-[0.97] ${borderClass}`}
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
                <div className="absolute inset-x-0 bottom-0 h-16 sm:h-28 bg-gradient-to-t from-[#0a0f1d] via-[#0a0f1d]/75 to-transparent pointer-events-none z-20" />
              </div>

              {/* Character Two-Color Accent Sheen */}
              <div
                className={`pointer-events-none absolute inset-0 z-[5] transition-opacity duration-200 ${
                  isFirst || isSecond ? 'opacity-90' : 'opacity-0 group-hover:opacity-70'
                }`}
                style={{
                  background: isFirst
                    ? 'linear-gradient(135deg, rgba(251,191,36,0.24) 0%, transparent 45%, rgba(244,63,94,0.18) 100%)'
                    : `linear-gradient(135deg, ${hexToRgba(primary, 0.2)} 0%, transparent 45%, ${hexToRgba(secondary, 0.2)} 100%)`,
                }}
              />

              {/* Inner Specular Bevel */}
              <div className="pointer-events-none absolute inset-0 rounded-[13px] ring-1 ring-inset ring-white/25 z-30" />

              {/* Status Header Badge */}
              <div className="relative z-20 flex justify-end">
                {isFirst && (
                  <span className="h-5 sm:h-6 px-1.5 sm:px-2.5 rounded-md sm:rounded-lg bg-amber-400 text-slate-950 font-black text-[9px] sm:text-xs flex items-center gap-1 shadow-md shadow-amber-500/25">
                    <Crown className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-slate-950" /> 1st
                  </span>
                )}
                {isSecond && (
                  <span className="h-5 sm:h-6 px-1.5 sm:px-2.5 rounded-md sm:rounded-lg bg-slate-200 text-slate-950 font-black text-[9px] sm:text-xs flex items-center gap-1 shadow-md shadow-slate-300/25">
                    <Star className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-slate-950" /> 2nd
                  </span>
                )}
                {!isFirst && !isSecond && (
                  <span className="h-5 sm:h-6 px-1.5 sm:px-2.5 rounded-md sm:rounded-lg bg-black/60 backdrop-blur-md text-slate-200 font-bold text-[9px] sm:text-[10px] border border-white/15 flex items-center">
                    Pick
                  </span>
                )}
              </div>

              {/* Trainee Name */}
              <div className="relative z-20">
                <p className="text-xs sm:text-lg font-black text-white leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] truncate">
                  {mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn}
                </p>
                {mode !== 'jp' && trainee.nameJp && (
                  <p className="text-[9px] sm:text-xs text-indigo-200 font-semibold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] mt-0.5 truncate">
                    {trainee.nameJp}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Confirm Button */}
      <button
        type="button"
        onClick={onConfirmCluster}
        data-keep-white="true"
        className="w-full py-3 sm:py-4 px-4 sm:px-6 rounded-xl sm:rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-500 hover:from-indigo-500 hover:to-blue-500 text-white font-black text-xs sm:text-sm transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
      >
        <span>Confirm Choices &amp; Next</span>
        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
      </button>
    </div>
  );
};