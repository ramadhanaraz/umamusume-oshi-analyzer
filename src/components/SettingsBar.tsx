'use client';

import React from 'react';
import {
  WeightingMode,
  AptitudeFilterMode,
  AnalysisScope,
  DistributionBasis,
} from '../types/trainee';
import { Settings, SlidersHorizontal, Lock } from 'lucide-react';

interface SettingsBarProps {
  weightMode: WeightingMode;
  setWeightMode?: (mode: WeightingMode) => void;
  filterMode: AptitudeFilterMode;
  setFilterMode?: (mode: AptitudeFilterMode) => void;
  analysisScope?: AnalysisScope;
  setAnalysisScope?: (scope: AnalysisScope) => void;
  distributionBasis?: DistributionBasis;
  setDistributionBasis?: (basis: DistributionBasis) => void;
  isReadOnly?: boolean;
  onOpenScoringSettings?: () => void;
}

const SHORT_WEIGHT_LABELS: Record<WeightingMode, string> = {
  equal: 'Equal',
  tiered: 'Tiered',
  linear: 'Linear',
};

const SHORT_FILTER_LABELS: Record<AptitudeFilterMode, string> = {
  aOnly: 'A-Rank',
  acViable: 'A–C Viable',
  allGrades: 'Full Spectrum',
};

export const SettingsBar: React.FC<SettingsBarProps> = ({
  weightMode,
  filterMode,
  analysisScope = 50,
  distributionBasis = 'equalized',
  isReadOnly = false,
  onOpenScoringSettings,
}) => {
  const isCurveLocked = analysisScope !== 50;
  const effectiveCurveLabel = isCurveLocked ? 'Equal' : SHORT_WEIGHT_LABELS[weightMode];
  const filterLabel = SHORT_FILTER_LABELS[filterMode];
  const basisLabel = distributionBasis === 'equalized' ? 'Roster-Equalized' : 'Raw Share';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-2xl bg-[#0e1424]/90 light:bg-white border border-slate-800/90 light:border-slate-200/90 shadow-lg light:shadow-sm">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-7 h-7 rounded-xl bg-pink-500/15 light:bg-pink-100 text-pink-400 light:text-pink-600 flex items-center justify-center border border-pink-500/25 light:border-pink-200 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </div>
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-black text-white light:text-slate-900 tracking-tight">
            Scoring Formula
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-cyan-500/10 light:bg-cyan-50 border border-cyan-500/25 light:border-cyan-200 text-cyan-300 light:text-cyan-800 text-[10px] font-mono font-bold">
            {basisLabel}
          </span>
          {isReadOnly && (
            <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 light:bg-amber-50 border border-amber-500/25 light:border-amber-200 text-amber-300 light:text-amber-800 text-[10px] font-bold">
              Sandbox
            </span>
          )}
        </div>
      </div>

      {/* Single-Row Clickable Status Pill that opens SettingsModal -> Scoring & Formula Engine */}
      <button
        type="button"
        onClick={onOpenScoringSettings}
        aria-label="Configure Scoring and Formula Engine"
        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 light:bg-[#eef2f7] light:hover:bg-slate-200/80 border border-slate-700/80 hover:border-pink-500/50 light:border-slate-300 light:hover:border-pink-400 text-xs font-bold text-slate-200 light:text-slate-800 transition-all active:scale-95 cursor-pointer shadow-sm"
      >
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
          {isCurveLocked && <Lock className="w-3 h-3 text-slate-400 light:text-slate-500" />}
          <span className="text-pink-300 light:text-pink-700 font-black">{effectiveCurveLabel}</span>
          <span className="text-slate-500">·</span>
          <span className="text-indigo-300 light:text-indigo-700 font-black">{filterLabel}</span>
          <span className="text-slate-500">·</span>
          <span className="text-amber-300 light:text-amber-700 font-black">Top {analysisScope}</span>
        </span>
        <Settings className="w-3.5 h-3.5 text-slate-400 light:text-slate-600 shrink-0" />
      </button>
    </div>
  );
};