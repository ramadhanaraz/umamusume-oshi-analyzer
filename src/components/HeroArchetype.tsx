'use client';

import React from 'react';
import { AnalysisScope, DistributionBasis } from '../types/trainee';
import { ArchetypeDetails } from '../utils/calculator';
import { Sparkles, Target } from 'lucide-react';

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
  const isEmptyState = totalFilled === 0;
  const canOpenWrapped = totalFilled >= 10;
  const canOpenQuiz = totalFilled >= 10;

  return (
    <div
      data-vivid-hero={!isEmptyState ? 'true' : undefined}
      className={`p-6 sm:p-8 rounded-3xl bg-gradient-to-br ${
        isEmptyState
          ? 'from-slate-900 via-[#0f172a] to-slate-950 light:from-white light:via-pink-50/70 light:to-indigo-50/80 border-slate-800 light:border-slate-200/90 text-white light:text-slate-900 shadow-2xl light:shadow-md'
          : `${archetype.gradient} ${archetype.border} text-white shadow-2xl`
      } border space-y-4 relative overflow-hidden select-none`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Left Column: Badge, Title, Description & Fandom Vibe */}
        <div className="space-y-3.5 max-w-2xl">
          {/* Pill Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest border shadow-sm ${
                isEmptyState
                  ? 'bg-black/30 light:bg-pink-100/90 text-amber-200 light:text-pink-800 border-white/10 light:border-pink-200'
                  : 'bg-black/30 text-amber-200 border-white/15'
              }`}
            >
              <span>{badgeLabel}</span>
            </div>
            <div
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                isEmptyState
                  ? 'bg-black/25 light:bg-white text-white/90 light:text-slate-700 border-white/10 light:border-slate-200'
                  : 'bg-black/25 text-white/95 border-white/15'
              }`}
            >
              <span>Top {analysisScope} Scope</span>
            </div>
            {distributionBasis === 'equalized' && (
              <div
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                  isEmptyState
                    ? 'bg-cyan-950/60 light:bg-cyan-50 text-cyan-200 light:text-cyan-800 border-cyan-400/30 light:border-cyan-200'
                    : 'bg-cyan-950/60 text-cyan-200 border-cyan-400/30'
                }`}
              >
                <span>Roster-Equalized</span>
              </div>
            )}
          </div>

          {/* Archetype Title */}
          <h2
            className={`text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight ${
              isEmptyState ? 'text-white light:text-slate-900' : 'text-white drop-shadow-sm'
            }`}
          >
            {archetype.title}
          </h2>

          {/* Narrative Description */}
          <p
            className={`text-xs sm:text-sm font-medium leading-relaxed ${
              isEmptyState ? 'text-slate-300 light:text-slate-600' : 'text-white/95 drop-shadow-sm'
            }`}
          >
            {archetype.description}
          </p>

          {/* Trainer Vibe Callout */}
          <div
            className={`flex items-start gap-2 pt-1 text-xs font-medium ${
              isEmptyState ? 'text-slate-300 light:text-slate-700' : archetype.accent
            }`}
          >
            <Sparkles
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                isEmptyState ? 'text-pink-400 light:text-pink-600' : ''
              }`}
            />
            <span className="leading-snug">
              <strong
                className={`font-black ${
                  isEmptyState ? 'text-white light:text-slate-900' : 'text-white'
                }`}
              >
                Trainer Vibe:
              </strong>{' '}
              {archetype.strategy}
            </span>
          </div>

          {/* Interactive Feature Row: My Oshi Wrapped + Oshi Knowledge Quiz (Hidden in Read-Only Mode) */}
          {!isReadOnly && (onOpenWrapped || onOpenQuiz) && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
              {onOpenWrapped && (
                <button
                  type="button"
                  disabled={!canOpenWrapped}
                  onClick={canOpenWrapped ? onOpenWrapped : undefined}
                  data-keep-white={canOpenWrapped ? 'true' : undefined}
                  title={
                    canOpenWrapped
                      ? 'Open your shareable Oshi Wrapped recap card'
                      : `Rank at least 10 Oshis to unlock Oshi Wrapped (${totalFilled}/10)`
                  }
                  className={`py-2.5 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 ${
                    canOpenWrapped
                      ? 'bg-slate-950/90 hover:bg-slate-900 text-white border border-white/25 shadow-lg shadow-slate-950/40 active:scale-95 cursor-pointer'
                      : isEmptyState
                      ? 'bg-slate-900/75 light:bg-slate-200/80 border border-white/15 light:border-slate-300 text-white/50 light:text-slate-500 cursor-not-allowed'
                      : 'bg-slate-950/55 border border-white/20 text-white/60 cursor-not-allowed'
                  }`}
                >
                  <Sparkles
                    className={`w-3.5 h-3.5 shrink-0 ${
                      canOpenWrapped
                        ? 'text-pink-400 drop-shadow-[0_0_8px_rgba(244,114,182,0.85)]'
                        : 'opacity-60'
                    }`}
                  />
                  <span>✨ My Oshi Wrapped</span>
                </button>
              )}

              {onOpenQuiz && (
                <button
                  type="button"
                  disabled={!canOpenQuiz}
                  onClick={canOpenQuiz ? onOpenQuiz : undefined}
                  data-keep-white={canOpenQuiz ? 'true' : undefined}
                  title={
                    canOpenQuiz
                      ? 'Test how well you actually know your Top 20 Oshis in a timed speedrun quiz!'
                      : `Rank at least 10 Oshis in your Top 50 to unlock the Oshi Knowledge Quiz (${totalFilled}/10)`
                  }
                  className={`py-2.5 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 ${
                    canOpenQuiz
                      ? 'bg-slate-950/90 hover:bg-slate-900 text-white border border-white/25 shadow-lg shadow-slate-950/40 active:scale-95 cursor-pointer'
                      : isEmptyState
                      ? 'bg-slate-900/75 light:bg-slate-200/80 border border-white/15 light:border-slate-300 text-white/50 light:text-slate-500 cursor-not-allowed'
                      : 'bg-slate-950/55 border border-white/20 text-white/60 cursor-not-allowed'
                  }`}
                >
                  <Target
                    className={`w-3.5 h-3.5 shrink-0 ${
                      canOpenQuiz
                        ? 'text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.85)]'
                        : 'opacity-60'
                    }`}
                  />
                  <span>🎯 Oshi Knowledge Quiz</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Counter Box */}
        <div
          className={`w-full md:w-auto shrink-0 rounded-2xl p-5 sm:p-6 border flex flex-col items-center justify-center min-w-[215px] text-center shadow-xl light:shadow-sm ${
            isEmptyState
              ? 'bg-black/25 light:bg-[#eef2f7] border-white/15 light:border-slate-200/90'
              : 'bg-black/25 border-white/20'
          }`}
        >
          <span
            className={`text-[10px] font-extrabold uppercase tracking-widest ${
              isEmptyState ? 'text-white/80 light:text-slate-500' : 'text-white/85'
            }`}
          >
            Top {analysisScope} Analyzed
          </span>
          <span
            className={`text-4xl sm:text-5xl font-black my-1.5 tracking-tight ${
              isEmptyState ? 'text-white light:text-slate-900' : 'text-white'
            }`}
          >
            {activeCount}
          </span>
          <span
            className={`text-xs font-medium ${
              isEmptyState ? 'text-white/80 light:text-slate-600' : 'text-white/85'
            }`}
          >
            out of {analysisScope} slots in scope
          </span>
          {excludedNpcCount > 0 && (
            <span className="mt-1.5 px-2 py-0.5 rounded-full bg-black/30 border border-white/15 text-[10px] text-amber-200 font-semibold">
              {excludedNpcCount} Upcoming/NPC excluded from math
            </span>
          )}

          {/* Fill More Action Button (Hidden in Read-Only Mode) */}
          {!isReadOnly && totalFilled < 50 && (
            <button
              type="button"
              onClick={onFillMore}
              data-keep-white={isEmptyState ? 'true' : undefined}
              className={`w-full mt-3.5 py-2 px-4 rounded-xl font-black text-xs transition-all shadow-md active:scale-95 cursor-pointer ${
                isEmptyState
                  ? 'bg-white hover:bg-slate-100 text-slate-900 light:bg-gradient-to-r light:from-pink-600 light:to-rose-600 light:hover:from-pink-500 light:hover:to-rose-500 light:text-white'
                  : 'bg-white hover:bg-slate-100 text-slate-900'
              }`}
            >
              + Pick More Oshis
            </button>
          )}
        </div>
      </div>
    </div>
  );
};