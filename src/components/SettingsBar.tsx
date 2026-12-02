'use client';

import React, { useState } from 'react';
import {
  WeightingMode,
  AptitudeFilterMode,
  AnalysisScope,
  DistributionBasis,
} from '../types/trainee';
import {
  SlidersHorizontal,
  Scale,
  Layers,
  CheckCircle2,
  Target,
  BarChart3,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Lock,
} from 'lucide-react';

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

const SCOPE_OPTIONS: { scope: AnalysisScope; label: string; shortTier: string }[] = [
  { scope: 5, label: 'Top 5', shortTier: 'Tier 1 • Ranks 1–5 (Born for dem Oshis)' },
  { scope: 15, label: 'Top 15', shortTier: 'Tiers 1–2 • Ranks 1–15 (Beloved Ones)' },
  { scope: 30, label: 'Top 30', shortTier: 'Tiers 1–3 • Ranks 1–30 (Oshi Picks)' },
  { scope: 50, label: 'Top 50', shortTier: 'All 4 Tiers • Full Top 50 Roster' },
];

const WEIGHT_LABELS: Record<WeightingMode, string> = {
  equal: 'Equal Weight',
  tiered: 'Tiered Bracket',
  linear: 'Linear Decay',
};

const FILTER_LABELS: Record<AptitudeFilterMode, string> = {
  aOnly: 'A-Rank Only',
  acViable: 'A–C Viable',
  allGrades: 'Full Spectrum',
};

export const SettingsBar: React.FC<SettingsBarProps> = ({
  weightMode,
  setWeightMode,
  filterMode,
  setFilterMode,
  analysisScope = 50,
  setAnalysisScope,
  distributionBasis = 'equalized',
  setDistributionBasis,
}) => {
  const [isScoringOpen, setIsScoringOpen] = useState(false);

  const isCurveDisabled = analysisScope !== 50;
  const activeScopeMeta =
    SCOPE_OPTIONS.find((opt) => opt.scope === analysisScope) || SCOPE_OPTIONS[3];

  return (
    <div className="p-4 sm:p-5 rounded-3xl bg-[#0e1424] border border-slate-800/90 shadow-xl space-y-3.5">
      {/* Top Row: Title + Single-Line Subtitle + Fixed-Height Basis & Scope Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center border border-pink-500/20 shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-black text-white tracking-tight truncate">
              Fandom Profile Scope &amp; Scoring
            </h3>
            <p
              className="text-[11px] text-slate-400 truncate whitespace-nowrap"
              title={activeScopeMeta.shortTier}
            >
              {activeScopeMeta.shortTier}
            </p>
          </div>
        </div>

        {/* Fixed-Height Basis & Scope Pill Groups (zero vertical shift) */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Distribution Basis Toggle */}
          {setDistributionBasis && (
            <div className="flex items-center gap-2">
              <div className="relative group/basis flex items-center gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 whitespace-nowrap">
                  <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Basis</span>
                </span>
                <button
                  type="button"
                  aria-label="About distribution basis"
                  className="text-slate-500 hover:text-cyan-300 transition-colors focus:outline-none cursor-help"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>

                {/* Hover Tooltip */}
                <div
                  role="tooltip"
                  className="pointer-events-none opacity-0 invisible group-hover/basis:opacity-100 group-hover/basis:visible group-focus-within/basis:opacity-100 group-focus-within/basis:visible transition-all duration-150 absolute left-0 xl:left-auto xl:right-0 top-full mt-2 w-72 p-3 rounded-2xl bg-[#0b1120]/95 backdrop-blur-xl border border-slate-700/80 shadow-2xl z-50 text-left space-y-1.5"
                >
                  <p className="text-[11px] font-black text-cyan-300">
                    Distribution Basis
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    <strong className="text-white">Roster-Equalized (Default):</strong> Divides your share by the full playable roster&apos;s natural baseline so CyGames&apos; heavy Pace/Late/Medium skew doesn&apos;t hide your true niche bias.
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    <strong className="text-slate-200">Raw Share:</strong> Direct unweighted percentage of your ranked Oshis.
                  </p>
                </div>
              </div>

              <div
                className="inline-flex items-center bg-slate-950/90 p-1 rounded-xl border border-slate-800 shadow-inner"
                role="group"
                aria-label="Distribution basis toggle"
              >
                <button
                  type="button"
                  onClick={() => setDistributionBasis('equalized')}
                  className={`h-7 px-2.5 rounded-lg text-xs font-black leading-none border transition-all whitespace-nowrap flex items-center cursor-pointer ${
                    distributionBasis === 'equalized'
                      ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 border-cyan-400/40 shadow-sm shadow-cyan-500/25'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  Roster-Equalized
                </button>
                <button
                  type="button"
                  onClick={() => setDistributionBasis('raw')}
                  className={`h-7 px-2.5 rounded-lg text-xs font-black leading-none border transition-all whitespace-nowrap flex items-center cursor-pointer ${
                    distributionBasis === 'raw'
                      ? 'bg-slate-800 text-white border-slate-700 shadow-sm'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  Raw Share
                </button>
              </div>
            </div>
          )}

          {/* 4-Tier Analysis Scope Toggle */}
          {setAnalysisScope && (
            <div className="flex items-center gap-2">
              <div className="relative group/scope flex items-center gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 whitespace-nowrap">
                  <Target className="w-3.5 h-3.5 text-amber-400" />
                  <span>Scope</span>
                </span>
                <button
                  type="button"
                  aria-label="About analysis scope"
                  className="text-slate-500 hover:text-amber-300 transition-colors focus:outline-none cursor-help"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>

                {/* Hover Tooltip */}
                <div
                  role="tooltip"
                  className="pointer-events-none opacity-0 invisible group-hover/scope:opacity-100 group-hover/scope:visible group-focus-within/scope:opacity-100 group-focus-within/scope:visible transition-all duration-150 absolute right-0 top-full mt-2 w-72 p-3 rounded-2xl bg-[#0b1120]/95 backdrop-blur-xl border border-slate-700/80 shadow-2xl z-50 text-left space-y-1.5"
                >
                  <p className="text-[11px] font-black text-amber-300">
                    Official 4-Tier Analysis Scope
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Slice your profile breakdown by Oshi tier: <strong className="text-white">Top 5</strong> (Tier 1), <strong className="text-white">Top 15</strong> (Tiers 1–2), <strong className="text-white">Top 30</strong> (Tiers 1–3), or <strong className="text-white">Top 50</strong> (Full Roster).
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Rank Multiplier Curve weighting applies exclusively on <strong className="text-slate-200">Top 50</strong>.
                  </p>
                </div>
              </div>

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
                      onClick={() => setAnalysisScope(scope)}
                      className={`h-7 px-2.5 rounded-lg text-xs font-black leading-none border transition-all whitespace-nowrap flex items-center cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-amber-500 to-pink-500 text-slate-950 border-amber-400/40 shadow-sm shadow-amber-500/25'
                          : 'border-transparent text-slate-400 hover:text-white'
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

      {/* Collapsible Dropdown Trigger for Rank Multiplier Curve & Aptitude Scoring Matrix */}
      <div className="pt-2.5 border-t border-slate-800/80">
        <button
          type="button"
          onClick={() => setIsScoringOpen((prev) => !prev)}
          aria-expanded={isScoringOpen}
          className="w-full flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-slate-950/75 hover:bg-slate-900/80 border border-slate-800/80 hover:border-slate-700/80 transition-all text-left cursor-pointer"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span>Scoring Engine &amp; Curve</span>
            </span>

            <span className="px-2 py-0.5 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[10px] font-bold">
              Matrix: {FILTER_LABELS[filterMode]}
            </span>

            {isCurveDisabled ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-400 text-[10px] font-semibold">
                <Lock className="w-2.5 h-2.5" />
                <span>Curve: Equal (Top 50 only)</span>
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-lg bg-pink-500/15 border border-pink-500/30 text-pink-300 text-[10px] font-bold">
                Curve: {WEIGHT_LABELS[weightMode]}
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400">
            <span>{isScoringOpen ? 'Hide' : 'Configure'}</span>
            {isScoringOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-300" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-300" />
            )}
          </span>
        </button>

        {/* Collapsible Dropdown Body (Left: Matrix, Right: Curve — matches trigger pills) */}
        {isScoringOpen && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-4 animate-fadeIn">
            {/* 1. Aptitude Grade Inclusion Selector */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" /> Aptitude Scoring Matrix
                </span>
                <span className="text-[10px] text-indigo-400 font-mono font-normal">
                  {filterMode === 'aOnly' && 'Only Native A Grades'}
                  {filterMode === 'acViable' && 'A (10), B (5), C (2) pts'}
                  {filterMode === 'allGrades' && 'A (10) down to F (0.5) pts'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* A Rank Only */}
                <button
                  type="button"
                  onClick={() => setFilterMode('aOnly')}
                  className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative cursor-pointer ${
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
                  className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative cursor-pointer ${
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
                  className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative cursor-pointer ${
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

            {/* 2. Oshi Weighting Curve Selector (Disabled unless Top 50 is selected) */}
            <div className={`space-y-2.5 ${isCurveDisabled ? 'opacity-50' : ''}`}>
              <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-pink-400" /> Rank Multiplier Curve
                </span>
                {isCurveDisabled ? (
                  <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 font-mono font-semibold normal-case">
                    <Lock className="w-3 h-3" /> Select Top 50 to enable
                  </span>
                ) : (
                  <span className="text-[10px] text-pink-400 font-mono font-normal">
                    {weightMode === 'equal' && '1.0× flat multiplier'}
                    {weightMode === 'tiered' && '1–5 (4×) • 6–15 (2.5×) • 16–30 (1.5×) • 31–50 (1×)'}
                    {weightMode === 'linear' && '50× → 1× continuous drop'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* Equal Weight */}
                <button
                  type="button"
                  disabled={isCurveDisabled}
                  onClick={() => !isCurveDisabled && setWeightMode('equal')}
                  className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative ${
                    isCurveDisabled
                      ? 'cursor-not-allowed bg-slate-950/40 border-slate-800/60'
                      : weightMode === 'equal'
                      ? 'cursor-pointer bg-gradient-to-b from-pink-950/40 to-[#0e1424] border-pink-500/60 shadow-lg shadow-pink-500/10'
                      : 'cursor-pointer bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className={`text-xs font-black ${!isCurveDisabled && weightMode === 'equal' ? 'text-pink-300' : 'text-slate-200'}`}>
                        Equal Weight
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">All 50 slots = 1.0×</p>
                    </div>
                    {!isCurveDisabled && weightMode === 'equal' && (
                      <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />
                    )}
                  </div>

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
                  disabled={isCurveDisabled}
                  onClick={() => !isCurveDisabled && setWeightMode('tiered')}
                  className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative ${
                    isCurveDisabled
                      ? 'cursor-not-allowed bg-slate-950/40 border-slate-800/60'
                      : weightMode === 'tiered'
                      ? 'cursor-pointer bg-gradient-to-b from-pink-950/40 to-[#0e1424] border-pink-500/60 shadow-lg shadow-pink-500/10'
                      : 'cursor-pointer bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className={`text-xs font-black ${!isCurveDisabled && weightMode === 'tiered' ? 'text-pink-300' : 'text-slate-200'}`}>
                        Tiered Bracket
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">1–5, 6–15, 16–30, 31–50</p>
                    </div>
                    {!isCurveDisabled && weightMode === 'tiered' && (
                      <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />
                    )}
                  </div>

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
                  disabled={isCurveDisabled}
                  onClick={() => !isCurveDisabled && setWeightMode('linear')}
                  className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative ${
                    isCurveDisabled
                      ? 'cursor-not-allowed bg-slate-950/40 border-slate-800/60'
                      : weightMode === 'linear'
                      ? 'cursor-pointer bg-gradient-to-b from-pink-950/40 to-[#0e1424] border-pink-500/60 shadow-lg shadow-pink-500/10'
                      : 'cursor-pointer bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className={`text-xs font-black ${!isCurveDisabled && weightMode === 'linear' ? 'text-pink-300' : 'text-slate-200'}`}>
                        Linear Decay
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Rank #1 = 50×, #50 = 1×</p>
                    </div>
                    {!isCurveDisabled && weightMode === 'linear' && (
                      <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />
                    )}
                  </div>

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
          </div>
        )}
      </div>
    </div>
  );
};