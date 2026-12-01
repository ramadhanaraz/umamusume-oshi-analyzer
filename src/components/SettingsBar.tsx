'use client';

import React from 'react';
import {
  WeightingMode,
  AptitudeFilterMode,
  AnalysisScope,
  DistributionBasis,
} from '../types/trainee';
import { SCOPE_TIER_LABELS } from '../utils/calculator';
import { SlidersHorizontal, Scale, Layers, CheckCircle2, Target, BarChart3 } from 'lucide-react';

interface SettingsBarProps {
  weightMode: WeightingMode;
  setWeightMode: (mode: WeightingMode) => void;
  filterMode: AptitudeFilterMode;
  setFilterMode: (mode: AptitudeFilterMode) => void;
  analysisScope?: AnalysisScope;
  setAnalysisScope?: (scope: AnalysisScope) => void;
  distributionBasis?: DistributionBasis;
  setDistributionBasis?: (basis: DistributionBasis) => void;
}

const SCOPE_OPTIONS: { scope: AnalysisScope; label: string }[] = [
  { scope: 5, label: 'Top 5' },
  { scope: 15, label: 'Top 15' },
  { scope: 30, label: 'Top 30' },
  { scope: 50, label: 'Top 50' },
];

export const SettingsBar: React.FC<SettingsBarProps> = ({
  weightMode,
  setWeightMode,
  filterMode,
  setFilterMode,
  analysisScope = 50,
  setAnalysisScope,
  distributionBasis = 'raw',
  setDistributionBasis,
}) => {
  return (
    <div className="p-5 sm:p-6 rounded-3xl bg-[#0e1424] border border-slate-800/90 shadow-xl space-y-5">
      {/* Header + Tier-Aligned Scope & Distribution Basis Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center border border-pink-500/20 shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white tracking-tight">
              Fandom Profile Diagnostics &amp; Scope
            </h3>
            <p className="text-[11px] text-slate-400">
              {SCOPE_TIER_LABELS[analysisScope]} • Compare Raw Share vs. Playable Roster-Equalized bias
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Distribution Basis Toggle: Raw Share vs. Roster-Equalized */}
          {setDistributionBasis && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 whitespace-nowrap">
                <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Basis:</span>
              </span>
              <div
                className="inline-flex items-center bg-slate-950/90 p-1 rounded-xl border border-slate-800 shadow-inner"
                role="group"
                aria-label="Distribution basis toggle"
              >
                <button
                  type="button"
                  onClick={() => setDistributionBasis('raw')}
                  title="Direct weighted share of your ranked Oshis"
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-black transition-all whitespace-nowrap ${
                    distributionBasis === 'raw'
                      ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Raw Share
                </button>
                <button
                  type="button"
                  onClick={() => setDistributionBasis('equalized')}
                  title="Adjusts for CyGames' playable roster skew (Pace/Late/Medium heavy) by normalizing against the full playable roster baseline"
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-black transition-all whitespace-nowrap ${
                    distributionBasis === 'equalized'
                      ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-sm shadow-cyan-500/25'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Roster-Equalized
                </button>
              </div>
            </div>
          )}

          {/* 4-Tier Analysis Scope Pill Toggle: Top 5 | Top 15 | Top 30 | Top 50 */}
          {setAnalysisScope && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 whitespace-nowrap">
                <Target className="w-3.5 h-3.5 text-amber-400" />
                <span>Scope:</span>
              </span>
              <div
                className="inline-flex items-center bg-slate-950/90 p-1 rounded-xl border border-slate-800 shadow-inner"
                role="group"
                aria-label="Dashboard analysis scope"
              >
                {SCOPE_OPTIONS.map(({ scope, label }) => {
                  const isActive = analysisScope === scope;
                  return (
                    <button
                      key={scope}
                      type="button"
                      title={SCOPE_TIER_LABELS[scope]}
                      onClick={() => setAnalysisScope(scope)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-black transition-all whitespace-nowrap ${
                        isActive
                          ? 'bg-gradient-to-r from-amber-500 to-pink-500 text-slate-950 shadow-sm shadow-amber-500/25'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Oshi Weighting Curve Selector */}
        <div className="space-y-2.5">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-pink-400" /> Rank Multiplier Curve
            </span>
            <span className="text-[10px] text-pink-400 font-mono font-normal">
              {weightMode === 'equal' && '1.0× flat multiplier'}
              {weightMode === 'tiered' && '1–5 (4×) • 6–15 (2.5×) • 16–30 (1.5×) • 31–50 (1×)'}
              {weightMode === 'linear' && '50× → 1× continuous drop'}
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Equal Weight */}
            <button
              type="button"
              onClick={() => setWeightMode('equal')}
              className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative group ${
                weightMode === 'equal'
                  ? 'bg-gradient-to-b from-pink-950/40 to-[#0e1424] border-pink-500/60 shadow-lg shadow-pink-500/10'
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className={`text-xs font-black ${weightMode === 'equal' ? 'text-pink-300' : 'text-slate-200'}`}>
                    Equal Weight
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">All 50 slots = 1.0×</p>
                </div>
                {weightMode === 'equal' && <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />}
              </div>

              {/* Flat Graph */}
              <div className="h-8 w-full flex items-end gap-1.5 px-1.5 bg-slate-950/80 rounded-lg p-1 border border-slate-800/60">
                <div className="flex-1 bg-pink-400/80 h-3 rounded-sm" />
                <div className="flex-1 bg-pink-400/80 h-3 rounded-sm" />
                <div className="flex-1 bg-pink-400/80 h-3 rounded-sm" />
                <div className="flex-1 bg-pink-400/80 h-3 rounded-sm" />
                <div className="flex-1 bg-pink-400/80 h-3 rounded-sm" />
              </div>
            </button>

            {/* Tiered Weight */}
            <button
              type="button"
              onClick={() => setWeightMode('tiered')}
              className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative group ${
                weightMode === 'tiered'
                  ? 'bg-gradient-to-b from-pink-950/40 to-[#0e1424] border-pink-500/60 shadow-lg shadow-pink-500/10'
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className={`text-xs font-black ${weightMode === 'tiered' ? 'text-pink-300' : 'text-slate-200'}`}>
                    Tiered Bracket
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">1–5, 6–15, 16–30, 31–50</p>
                </div>
                {weightMode === 'tiered' && <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />}
              </div>

              {/* Stepped Graph */}
              <div className="h-8 w-full flex items-end gap-1.5 px-1.5 bg-slate-950/80 rounded-lg p-1 border border-slate-800/60">
                <div className="flex-1 bg-amber-400 h-[24px] rounded-sm" title="Rank 1–5: 4.0x" />
                <div className="flex-1 bg-rose-500 h-[17px] rounded-sm" title="Rank 6–15: 2.5x" />
                <div className="flex-1 bg-purple-500 h-[11px] rounded-sm" title="Rank 16–30: 1.5x" />
                <div className="flex-1 bg-slate-600 h-[6px] rounded-sm" title="Rank 31–50: 1.0x" />
              </div>
            </button>

            {/* Linear Weight */}
            <button
              type="button"
              onClick={() => setWeightMode('linear')}
              className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative group ${
                weightMode === 'linear'
                  ? 'bg-gradient-to-b from-pink-950/40 to-[#0e1424] border-pink-500/60 shadow-lg shadow-pink-500/10'
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className={`text-xs font-black ${weightMode === 'linear' ? 'text-pink-300' : 'text-slate-200'}`}>
                    Linear Decay
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Rank #1 = 50×, #50 = 1×</p>
                </div>
                {weightMode === 'linear' && <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />}
              </div>

              {/* Smooth Slope */}
              <div className="h-8 w-full flex items-end gap-1 px-1.5 bg-slate-950/80 rounded-lg p-1 border border-slate-800/60">
                {[24, 20, 16, 12, 9, 6, 3].map((height, i) => (
                  <div
                    key={i}
                    style={{ height: `${height}px` }}
                    className="flex-1 bg-gradient-to-t from-cyan-600 to-cyan-400 rounded-sm"
                  />
                ))}
              </div>
            </button>
          </div>
        </div>

        {/* 2. Aptitude Grade Inclusion Selector */}
        <div className="space-y-2.5">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-400" /> Aptitude Scoring Matrix
            </span>
            <span className="text-[10px] text-indigo-400 font-mono font-normal">
              {filterMode === 'aOnly' && 'Only Native A Grades'}
              {filterMode === 'acViable' && 'A (10), B (5), C (2) pts'}
              {filterMode === 'allGrades' && 'A (10) down to F (0.5) pts'}
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* A Rank Only */}
            <button
              type="button"
              onClick={() => setFilterMode('aOnly')}
              className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative group ${
                filterMode === 'aOnly'
                  ? 'bg-gradient-to-b from-indigo-950/40 to-[#0e1424] border-indigo-500/60 shadow-lg shadow-indigo-500/10'
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className={`text-xs font-black ${filterMode === 'aOnly' ? 'text-indigo-300' : 'text-slate-200'}`}>
                    A-Rank Only
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Strict native specialties</p>
                </div>
                {filterMode === 'aOnly' && <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />}
              </div>

              {/* Full-width Stretched Chips */}
              <div className="h-8 w-full flex items-center gap-1.5 bg-slate-950/80 rounded-lg p-1 border border-slate-800/60">
                <span className="flex-1 text-center py-0.5 rounded bg-orange-950/80 border border-orange-500/70 text-orange-300 text-[10px] font-mono font-bold">
                  A: 10p
                </span>
                <span className="flex-1 text-center py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-600 text-[10px] font-mono line-through">
                  B–G: 0p
                </span>
              </div>
            </button>

            {/* A–C Viable */}
            <button
              type="button"
              onClick={() => setFilterMode('acViable')}
              className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative group ${
                filterMode === 'acViable'
                  ? 'bg-gradient-to-b from-indigo-950/40 to-[#0e1424] border-indigo-500/60 shadow-lg shadow-indigo-500/10'
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className={`text-xs font-black ${filterMode === 'acViable' ? 'text-indigo-300' : 'text-slate-200'}`}>
                    A–C Viable
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Moddable secondary roles</p>
                </div>
                {filterMode === 'acViable' && <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />}
              </div>

              {/* Full-width Stretched Chips */}
              <div className="h-8 w-full flex items-center gap-1 bg-slate-950/80 rounded-lg p-1 border border-slate-800/60">
                <span className="flex-1 text-center py-0.5 rounded bg-orange-950/80 border border-orange-500/60 text-orange-300 text-[10px] font-mono font-bold">
                  A: 10
                </span>
                <span className="flex-1 text-center py-0.5 rounded bg-rose-950/80 border border-rose-500/60 text-rose-300 text-[10px] font-mono font-bold">
                  B: 5
                </span>
                <span className="flex-1 text-center py-0.5 rounded bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 text-[10px] font-mono font-bold">
                  C: 2
                </span>
              </div>
            </button>

            {/* All Grades Weighted */}
            <button
              type="button"
              onClick={() => setFilterMode('allGrades')}
              className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative group ${
                filterMode === 'allGrades'
                  ? 'bg-gradient-to-b from-indigo-950/40 to-[#0e1424] border-indigo-500/60 shadow-lg shadow-indigo-500/10'
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className={`text-xs font-black ${filterMode === 'allGrades' ? 'text-indigo-300' : 'text-slate-200'}`}>
                    Full Spectrum
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">All grades A–F weighted</p>
                </div>
                {filterMode === 'allGrades' && <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />}
              </div>

              {/* Full-width Stretched Chips */}
              <div className="h-8 w-full flex items-center gap-1 bg-slate-950/80 rounded-lg p-1 border border-slate-800/60 text-[10px] font-mono font-bold">
                <span className="flex-1 text-center py-0.5 rounded bg-orange-950/80 border border-orange-500/60 text-orange-300">
                  A
                </span>
                <span className="flex-1 text-center py-0.5 rounded bg-rose-950/80 border border-rose-500/60 text-rose-300">
                  B
                </span>
                <span className="flex-1 text-center py-0.5 rounded bg-emerald-950/80 border border-emerald-500/60 text-emerald-300">
                  C
                </span>
                <span className="flex-1 text-center py-0.5 rounded bg-sky-950/80 border border-sky-500/60 text-sky-300">
                  D
                </span>
                <span className="flex-1 text-center py-0.5 rounded bg-purple-950/80 border border-purple-500/60 text-purple-300">
                  E
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};