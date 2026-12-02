'use client';

import React from 'react';
import { AnalysisScope, DistributionBasis } from '../types/trainee';
import { ArchetypeDetails } from '../utils/calculator';
import { Sparkles } from 'lucide-react';

interface HeroArchetypeProps {
  archetype: ArchetypeDetails;
  activeCount: number;
  totalRosterCount?: number;
  analysisScope?: AnalysisScope;
  distributionBasis?: DistributionBasis;
  excludedNpcCount?: number;
  onFillMore: () => void;
  onOpenWrapped?: () => void;
  onOpenQuiz?: () => void;
  isReadOnly?: boolean;
}

export const HeroArchetype: React.FC<HeroArchetypeProps> = ({
  archetype,
  activeCount,
  totalRosterCount,
  analysisScope = 50,
  distributionBasis = 'equalized',
  excludedNpcCount = 0,
  onFillMore,
  onOpenWrapped,
  onOpenQuiz,
  isReadOnly = false,
}) => {
  const badgeLabel =
    archetype.badge.startsWith('👑') ||
    archetype.badge.startsWith('✨') ||
    archetype.badge.startsWith('🌸') ||
    archetype.badge.startsWith('🔭')
      ? archetype.badge
      : `👑 ${archetype.badge}`;

  const totalFilled = totalRosterCount ?? activeCount;
  const canOpenWrapped = totalFilled >= 10;
  const canOpenQuiz = totalFilled >= 10;

  return (
    <div
      data-export-theme="dark"
      className={`p-6 sm:p-8 rounded-3xl bg-gradient-to-br ${archetype.gradient} border ${archetype.border} shadow-2xl space-y-4 text-white relative overflow-hidden select-none`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Left Column: Badge, Title, Description & Fandom Vibe */}
        <div className="space-y-3.5 max-w-2xl">
          {/* Pill Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/30 text-amber-200 text-xs font-bold uppercase tracking-widest border border-white/10 shadow-sm">
              <span>{badgeLabel}</span>
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/25 text-white/90 text-[10px] font-mono font-bold uppercase tracking-wider border border-white/10">
              <span>Top {analysisScope} Scope</span>
            </div>
            {distributionBasis === 'equalized' && (
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-950/60 text-cyan-200 text-[10px] font-mono font-bold uppercase tracking-wider border border-cyan-400/30">
                <span>Roster-Equalized</span>
              </div>
            )}
          </div>

          {/* Archetype Title */}
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white drop-shadow-sm">
            {archetype.title}
          </h2>

          {/* Narrative Description */}
          <p className="text-xs sm:text-sm text-white/95 font-medium leading-relaxed drop-shadow-sm">
            {archetype.description}
          </p>

          {/* Trainer Vibe Callout */}
          <div className={`flex items-start gap-2 pt-1 text-xs ${archetype.accent} font-medium`}>
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-snug">
              <strong className="text-white font-black">Trainer Vibe:</strong>{' '}
              {archetype.strategy}
            </span>
          </div>

          {/* Interactive Feature Row: My Oshi Wrapped + Oshi Knowledge Quiz */}
          {(onOpenWrapped || onOpenQuiz) && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
              {onOpenWrapped && (
                <button
                  type="button"
                  disabled={!canOpenWrapped}
                  onClick={canOpenWrapped ? onOpenWrapped : undefined}
                  title={
                    canOpenWrapped
                      ? 'Open your shareable Oshi Wrapped recap card'
                      : `Rank at least 10 Oshis to unlock Oshi Wrapped (${totalFilled}/10)`
                  }
                  className={`py-2 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-1.5 ${
                    canOpenWrapped
                      ? 'bg-gradient-to-r from-amber-400 via-pink-500 to-fuchsia-500 hover:from-amber-300 hover:to-fuchsia-400 text-white shadow-[0_0_22px_rgba(236,72,153,0.45)] active:scale-95 cursor-pointer'
                      : 'bg-black/35 border border-white/15 text-white/50 cursor-not-allowed'
                  }`}
                >
                  <span>✨ My Oshi Wrapped</span>
                </button>
              )}

              {onOpenQuiz && (
                <button
                  type="button"
                  disabled={!canOpenQuiz}
                  onClick={canOpenQuiz ? onOpenQuiz : undefined}
                  title={
                    canOpenQuiz
                      ? 'Test how well you actually know your Top 20 Oshis in a timed speedrun quiz!'
                      : `Rank at least 10 Oshis in your Top 50 to unlock the Oshi Knowledge Quiz (${totalFilled}/10)`
                  }
                  className={`py-2 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-1.5 ${
                    canOpenQuiz
                      ? 'bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-white shadow-[0_0_22px_rgba(14,165,233,0.4)] active:scale-95 cursor-pointer'
                      : 'bg-black/35 border border-white/15 text-white/50 cursor-not-allowed'
                  }`}
                >
                  <span>🎯 Oshi Knowledge Quiz</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Counter Box */}
        <div className="w-full md:w-auto shrink-0 bg-black/25 rounded-2xl p-5 sm:p-6 border border-white/15 flex flex-col items-center justify-center min-w-[215px] text-center shadow-xl">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-white/80">
            Top {analysisScope} Analyzed
          </span>
          <span className="text-4xl sm:text-5xl font-black text-white my-1.5 tracking-tight">
            {activeCount}
          </span>
          <span className="text-xs text-white/80 font-medium">
            out of {analysisScope} slots in scope
          </span>
          {excludedNpcCount > 0 && (
            <span className="mt-1.5 px-2 py-0.5 rounded-full bg-black/30 border border-white/10 text-[10px] text-amber-200 font-semibold">
              {excludedNpcCount} Upcoming/NPC excluded from math
            </span>
          )}

          {/* Fill More Action Button (Hidden in Read-Only Mode) */}
          {!isReadOnly && totalFilled < 50 && (
            <button
              type="button"
              onClick={onFillMore}
              className="w-full mt-3.5 py-2 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-black text-xs transition-all shadow-md active:scale-95 cursor-pointer"
            >
              + Pick More Oshis
            </button>
          )}
        </div>
      </div>
    </div>
  );
};