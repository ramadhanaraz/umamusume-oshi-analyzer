// components/AnalyticsDashboard.tsx
'use client';

import React from 'react';
import { Flame, Compass, Sparkles, Layers, Route } from 'lucide-react';
import { TerminologyMode, TERMINOLOGY } from '../types/trainee';
import { AnalysisResult } from '../utils/calculator';

interface AnalyticsDashboardProps {
  mode: TerminologyMode;
  analysis: AnalysisResult;
}

function getDeltaBadge(
  hasData: boolean,
  isEqualized: boolean,
  lift: number,
  deltaPct: number,
  baselinePct: number
): { text: string; className: string; title: string } | null {
  if (!hasData) return null;
  const baseRounded = Math.round(baselinePct);
  const title = `Playable roster baseline: ${baseRounded}% (${lift.toFixed(2)}× avg, ${deltaPct >= 0 ? '+' : ''}${deltaPct}% vs roster)`;

  if (isEqualized) {
    const isHigh = lift >= 1.15;
    const isLow = lift > 0 && lift <= 0.85;
    return {
      text: `${lift.toFixed(1)}× avg`,
      title,
      className: isHigh
        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 light:bg-emerald-100 light:border-emerald-300 light:text-emerald-800'
        : isLow
        ? 'bg-slate-800/90 border-slate-700 text-slate-400 light:bg-slate-100 light:border-slate-300 light:text-slate-600'
        : 'bg-cyan-500/10 border-cyan-500/25 text-cyan-300 light:bg-cyan-50 light:border-cyan-200 light:text-cyan-800',
    };
  }

  const sign = deltaPct > 0 ? '+' : '';
  const isPositive = deltaPct >= 4;
  const isNegative = deltaPct <= -4;
  return {
    text: `${sign}${deltaPct}% vs roster`,
    title,
    className: isPositive
      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 light:bg-emerald-100 light:border-emerald-300 light:text-emerald-800'
      : isNegative
      ? 'bg-slate-800/90 border-slate-700 text-slate-400 light:bg-slate-100 light:border-slate-300 light:text-slate-600'
      : 'bg-slate-800/60 border-slate-700/70 text-slate-300 light:bg-slate-100 light:border-slate-300 light:text-slate-700',
  };
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ mode, analysis }) => {
  const dict = TERMINOLOGY[mode] || TERMINOLOGY.global;
  const {
    activeCount,
    playableCount,
    scope,
    distributionBasis,
    displayStylePct,
    displayDistPct,
    displaySurfPct,
    styleLift,
    styleDeltaPct,
    distLift,
    distDeltaPct,
    surfLift,
    surfDeltaPct,
    baseline,
    styleRaw,
    distanceRaw,
    surfaceRaw,
    turfCount,
    dirtCount,
    dominantStyleKey,
    dominantDistName,
  } = analysis;

  const styleKeys: Array<keyof typeof dict.style> = ['front', 'pace', 'late', 'end'];
  const distanceKeys: Array<keyof typeof dict.distance> = ['short', 'mile', 'medium', 'long'];

  const hasTrainees = (playableCount ?? activeCount) > 0;
  const isEqualized = distributionBasis === 'equalized';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch animate-fadeIn">
      
      {/* 1. Running Style Distribution Card */}
      <div className="glass-section border rounded-3xl p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between">
        
        {/* Card Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 light:border-slate-200 pb-3.5 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 light:bg-cyan-100 border border-cyan-500/30 light:border-cyan-200 flex items-center justify-center text-cyan-400 light:text-cyan-700 shadow-inner shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white light:text-slate-900 tracking-tight">
                Running Style Share
              </h3>
              <p className="text-[11px] text-slate-400 light:text-slate-600 truncate">
                {isEqualized
                  ? `Roster-equalized lift across Top ${scope || 50}`
                  : `Raw weighted affinity across Top ${scope || 50}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isEqualized && (
              <span className="px-2 py-1 rounded-lg bg-teal-500/15 light:bg-teal-100 border border-teal-500/30 light:border-teal-200 text-teal-300 light:text-teal-800 text-[10px] font-mono font-bold">
                Equalized
              </span>
            )}
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 light:bg-cyan-50 border border-cyan-500/20 light:border-cyan-200 text-cyan-400 light:text-cyan-800 text-[10px] font-mono font-bold">
              Top {scope || 50}
            </span>
          </div>
        </div>

        {/* Style Gauge Rows */}
        <div className="flex-1 flex flex-col justify-between py-1 space-y-2.5 mb-4">
          {styleKeys.map((key) => {
            const pct = displayStylePct[key] || 0;
            const pts = styleRaw[key] || 0;
            const label = dict.style[key];
            const isDominant = hasTrainees && pts > 0 && (dominantStyleKey === key || pct >= 30);
            const badge = getDeltaBadge(
              hasTrainees,
              isEqualized,
              styleLift[key] || 0,
              styleDeltaPct[key] || 0,
              baseline.stylePct[key] || 0
            );

            return (
              <div
                key={key}
                className={`glass-card px-3.5 py-2.5 rounded-2xl border transition-all ${
                  isDominant
                    ? 'border-cyan-500/35 light:border-cyan-300 shadow-md light:shadow-sm ring-1 ring-cyan-500/15'
                    : 'border-white/[0.07] light:border-slate-200/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`text-xs font-semibold truncate ${
                        isDominant
                          ? 'text-cyan-300 light:text-cyan-700 font-bold'
                          : 'text-slate-300 light:text-slate-700'
                      }`}
                    >
                      {label}
                    </span>
                    {badge && (
                      <span
                        title={badge.title}
                        className={`px-1.5 py-0.2 rounded-md border text-[9px] font-mono font-bold whitespace-nowrap shrink-0 ${badge.className}`}
                      >
                        {badge.text}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 font-mono shrink-0">
                    <span className="text-xs font-black text-white light:text-slate-900">{pct}%</span>
                    <span className="text-[11px] text-slate-500">({pts.toFixed(1)} pts)</span>
                  </div>
                </div>

                {/* Progress Track */}
                <div className="w-full h-2 rounded-full bg-slate-950 light:bg-slate-200 border border-slate-800/80 light:border-slate-300/60 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      isDominant
                        ? 'bg-gradient-to-r from-cyan-500 via-sky-400 to-blue-500 shadow-sm shadow-cyan-500/25'
                        : 'bg-slate-700 light:bg-slate-400'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Style Insight */}
        <div className="min-h-[50px] bg-slate-950/60 light:bg-[#eef2f7] border border-slate-800/80 light:border-slate-200 rounded-2xl px-4 py-2.5 flex items-center gap-3 text-xs">
          <Sparkles className={`w-4 h-4 shrink-0 ${hasTrainees ? 'text-amber-400 light:text-amber-600' : 'text-slate-500'}`} />
          {hasTrainees && dominantStyleKey ? (
            <span className="text-slate-300 light:text-slate-700 text-[11px] leading-snug">
              <strong className="text-amber-300 light:text-amber-700">Insight:</strong>{' '}
              {dict.style[dominantStyleKey as keyof typeof dict.style]} leads your{' '}
              {isEqualized ? 'roster-equalized' : 'weighted'} Top {scope} profile (
              {displayStylePct[dominantStyleKey as keyof typeof displayStylePct]}% •{' '}
              {(styleLift[dominantStyleKey as keyof typeof styleLift] || 0).toFixed(1)}× roster avg).
            </span>
          ) : (
            <span className="text-slate-400 light:text-slate-600 text-[11px] leading-snug">
              <strong className="text-slate-300 light:text-slate-800">Insight:</strong>{' '}
              Assign playable trainees to your Top 50 list to calculate your running style profile.
            </span>
          )}
        </div>

      </div>

      {/* 2. Distance & Surface Distribution Card */}
      <div className="glass-section border rounded-3xl p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between">
        
        {/* Card Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 light:border-slate-200 pb-3.5 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 light:bg-rose-100 border border-rose-500/30 light:border-rose-200 flex items-center justify-center text-rose-400 light:text-rose-600 shadow-inner shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white light:text-slate-900 tracking-tight">
                Distance &amp; Track Affinity
              </h3>
              <p className="text-[11px] text-slate-400 light:text-slate-600 truncate">
                {isEqualized
                  ? `Roster-equalized track bias across Top ${scope || 50}`
                  : `Track range & surface affinity across Top ${scope || 50}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isEqualized && (
              <span className="px-2 py-1 rounded-lg bg-teal-500/15 light:bg-teal-100 border border-teal-500/30 light:border-teal-200 text-teal-300 light:text-teal-800 text-[10px] font-mono font-bold">
                Equalized
              </span>
            )}
            <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 light:bg-rose-50 border border-rose-500/20 light:border-rose-200 text-rose-400 light:text-rose-700 text-[10px] font-mono font-bold">
              Top {scope || 50}
            </span>
          </div>
        </div>

        {/* Section A & B Body */}
        <div className="flex-1 flex flex-col justify-between py-1 space-y-3 mb-4">
          
          {/* Section A: Distance Affinity */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 light:text-slate-700">
              <Route className="w-3.5 h-3.5 text-rose-400 light:text-rose-600" />
              <span>Distance Range</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {distanceKeys.map((key) => {
                const pct = displayDistPct[key] || 0;
                const pts = distanceRaw[key] || 0;
                const label = dict.distance[key];
                const isDominant = hasTrainees && pts > 0 && pct >= 30;
                const badge = getDeltaBadge(
                  hasTrainees,
                  isEqualized,
                  distLift[key] || 0,
                  distDeltaPct[key] || 0,
                  baseline.distPct[key] || 0
                );

                return (
                  <div
                    key={key}
                    className={`glass-card p-2.5 rounded-2xl border transition-all flex flex-col justify-between space-y-1.5 ${
                      isDominant
                        ? 'border-rose-500/35 light:border-rose-300 shadow-md light:shadow-sm ring-1 ring-rose-500/15'
                        : 'border-white/[0.07] light:border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs">
                      <span
                        className={`text-[11px] truncate font-semibold ${
                          isDominant
                            ? 'text-rose-300 light:text-rose-700 font-bold'
                            : 'text-slate-300 light:text-slate-700'
                        }`}
                      >
                        {label}
                      </span>
                      <span className="font-mono font-black text-xs text-white light:text-slate-900 shrink-0">{pct}%</span>
                    </div>

                    {/* Progress Track */}
                    <div className="w-full h-2 rounded-full bg-slate-950 light:bg-slate-200 border border-slate-800/80 light:border-slate-300/60 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          isDominant
                            ? 'bg-gradient-to-r from-rose-500 via-pink-500 to-rose-400 shadow-sm shadow-rose-500/25'
                            : 'bg-slate-700 light:bg-slate-400'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      {badge ? (
                        <span
                          title={badge.title}
                          className={`px-1.5 py-0.2 rounded border text-[9px] font-mono font-bold truncate ${badge.className}`}
                        >
                          {badge.text}
                        </span>
                      ) : (
                        <span />
                      )}
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        {pts.toFixed(1)} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section B: Surface Affinity */}
          <div className="space-y-1.5 pt-1.5 border-t border-slate-800/60 light:border-slate-200">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 light:text-slate-700">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600" />
                <span>Track Surface</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400 light:text-slate-600">
                Turf {turfCount} / Dirt {dirtCount} Viable
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    key: 'turf' as const,
                    emoji: '🌿',
                    label: dict.surface.turf,
                    labelColor: 'text-emerald-300 light:text-emerald-700',
                    barColor: 'from-emerald-500 to-teal-400 shadow-emerald-500/20',
                  },
                  {
                    key: 'dirt' as const,
                    emoji: '🏜️',
                    label: dict.surface.dirt,
                    labelColor: 'text-amber-300 light:text-amber-700',
                    barColor: 'from-amber-500 to-yellow-500 shadow-amber-500/20',
                  },
                ]
              ).map((surf) => {
                const pct = displaySurfPct[surf.key] || 0;
                const pts = surfaceRaw[surf.key] || 0;
                const badge = getDeltaBadge(
                  hasTrainees,
                  isEqualized,
                  surfLift[surf.key] || 0,
                  surfDeltaPct[surf.key] || 0,
                  baseline.surfPct[surf.key] || 0
                );

                return (
                  <div
                    key={surf.key}
                    className="glass-card p-2.5 rounded-2xl border flex flex-col justify-between space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className={`text-[11px] font-bold ${surf.labelColor} flex items-center gap-1`}>
                        {surf.emoji} {surf.label}
                      </span>
                      <span className="font-mono font-black text-xs text-white light:text-slate-900">{pct}%</span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-950 light:bg-slate-200 border border-slate-800/80 light:border-slate-300/60 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${surf.barColor} transition-all duration-700 shadow-sm`}
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      {badge ? (
                        <span
                          title={badge.title}
                          className={`px-1.5 py-0.2 rounded border text-[9px] font-mono font-bold truncate ${badge.className}`}
                        >
                          {badge.text}
                        </span>
                      ) : (
                        <span />
                      )}
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        {pts.toFixed(1)} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Bottom Distance & Surface Insight */}
        <div className="min-h-[50px] bg-slate-950/60 light:bg-[#eef2f7] border border-slate-800/80 light:border-slate-200 rounded-2xl px-4 py-2.5 flex items-center gap-3 text-xs">
          <Sparkles className={`w-4 h-4 shrink-0 ${hasTrainees ? 'text-rose-400 light:text-rose-600' : 'text-slate-500'}`} />
          {hasTrainees && dominantDistName ? (
            <span className="text-slate-300 light:text-slate-700 text-[11px] leading-snug">
              <strong className="text-rose-300 light:text-rose-700">Distance Specialty:</strong>{' '}
              Peak {isEqualized ? 'equalized ' : ''}focus in{' '}
              <strong className="text-white light:text-slate-900">{dominantDistName}</strong> races with{' '}
              <strong className="text-emerald-300 light:text-emerald-700">{turfCount} Turf</strong> &amp;{' '}
              <strong className="text-amber-300 light:text-amber-700">{dirtCount} Dirt</strong> runners (baseline:{' '}
              {baseline.playableCount} playable Umas).
            </span>
          ) : (
            <span className="text-slate-400 light:text-slate-600 text-[11px] leading-snug">
              <strong className="text-slate-300 light:text-slate-800">Distance Specialty:</strong>{' '}
              Assign playable trainees to analyze your roster’s distance and track surface affinity.
            </span>
          )}
        </div>

      </div>

    </div>
  );
};