'use client';

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  SlidersHorizontal,
  ClipboardList,
  Scale,
  Layers,
  CheckCircle2,
  Target,
  BarChart3,
  Lock,
  Eye,
} from 'lucide-react';
import {
  Trainee,
  TerminologyMode,
  PortraitLookMode,
  WeightingMode,
  AptitudeFilterMode,
  AnalysisScope,
  DistributionBasis,
} from '../../types/trainee';
import { OshiSlot } from '../../utils/calculator';
import { PresetApplyMode } from '../../data/presets';
import { SettingsTabType } from '../../stores/useUIStore';
import { PresetsView } from '../views/PresetsView';
import { ModalShell } from './ModalShell';

interface SettingsModalProps {
  isOpen: boolean;
  activeTab: SettingsTabType;
  onChangeTab: (tab: SettingsTabType) => void;
  onClose: () => void;
  isReadOnly?: boolean;

  // Scoring & Formula Engine
  weightMode: WeightingMode;
  setWeightMode: (mode: WeightingMode) => void;
  filterMode: AptitudeFilterMode;
  setFilterMode: (mode: AptitudeFilterMode) => void;
  analysisScope: AnalysisScope;
  setAnalysisScope: (scope: AnalysisScope) => void;
  distributionBasis: DistributionBasis;
  setDistributionBasis: (basis: DistributionBasis) => void;

  // Text Import & Backup
  trainees: Trainee[];
  slots: OshiSlot[];
  mode: TerminologyMode;
  portraitLook: PortraitLookMode;
  onApplySlots: (nextSlots: OshiSlot[], actionLabel?: string) => void;
  onLoadPreset?: (presetId: string, applyMode?: PresetApplyMode) => void;
  onOpenExportCard: () => void;
  onShare: () => void;
  onExportCSV: () => void;
  copied: boolean;
  onTriggerUndo?: (label: string, previousSlots: OshiSlot[]) => void;
}

const SCOPE_OPTIONS: { scope: AnalysisScope; label: string; shortTier: string }[] = [
  { scope: 5, label: 'Top 5', shortTier: 'Tier 1 • Ranks 1–5 (Born for dem Oshis)' },
  { scope: 15, label: 'Top 15', shortTier: 'Tiers 1–2 • Ranks 1–15 (Beloved Ones)' },
  { scope: 30, label: 'Top 30', shortTier: 'Tiers 1–3 • Ranks 1–30 (Oshi Picks)' },
  { scope: 50, label: 'Top 50', shortTier: 'All 4 Tiers • Full Top 50 Roster' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  activeTab,
  onChangeTab,
  onClose,
  isReadOnly = false,
  weightMode,
  setWeightMode,
  filterMode,
  setFilterMode,
  analysisScope,
  setAnalysisScope,
  distributionBasis,
  setDistributionBasis,
  trainees,
  slots,
  mode,
  portraitLook,
  onApplySlots,
  onLoadPreset,
  onOpenExportCard,
  onShare,
  onExportCSV,
  copied,
  onTriggerUndo,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const resolvedTab: SettingsTabType = isReadOnly ? 'scoring' : activeTab;
  const isCurveDisabled = analysisScope !== 50;
  const activeScopeMeta =
    SCOPE_OPTIONS.find((opt) => opt.scope === analysisScope) || SCOPE_OPTIONS[3];

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="settings-modal-title"
      backdropClassName="bg-black/55 light:bg-slate-900/35 backdrop-blur-md p-2.5 sm:p-4 select-none"
      panelClassName="glass-modal w-full max-w-5xl h-[560px] max-h-[90vh] border rounded-3xl overflow-hidden flex flex-col text-slate-100 light:text-slate-900"
    >
      {/* Modal Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-white/10 light:border-slate-200 bg-white/[0.03] light:bg-white/60 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-pink-500/15 light:bg-pink-100 border border-pink-500/30 light:border-pink-200 flex items-center justify-center text-pink-400 light:text-pink-600 shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2
              id="settings-modal-title"
              className="text-sm sm:text-base font-black text-white light:text-slate-900 tracking-tight truncate"
            >
              {isReadOnly ? 'Scoring & Formula Sandbox' : 'Settings & Roster Tools'}
            </h2>
            <p className="text-[11px] text-slate-300/80 light:text-slate-600 truncate">
              {isReadOnly
                ? 'Explore different curves & aptitude matrices on this shared roster without saving to your browser'
                : 'Tune your Fandom Profile formula, paste text lists, or export shareable backups'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings modal"
          className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] light:bg-white light:hover:bg-slate-100 border border-white/15 light:border-slate-200 text-slate-300 hover:text-white light:text-slate-600 light:hover:text-slate-900 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 2-Tab Navigation Bar with Spring-Morphing Indicator (Second tab hidden in Read-Only mode) */}
      <div className="px-4 sm:px-6 pt-3 pb-3 border-b border-white/[0.08] light:border-slate-200 bg-white/[0.02] light:bg-slate-50/70 shrink-0">
        <div
          role="tablist"
          aria-label="Settings sections"
          className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-950/45 light:bg-slate-200/75 border border-white/10 light:border-slate-200 w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={resolvedTab === 'scoring'}
            onClick={() => onChangeTab('scoring')}
            className={`relative flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              resolvedTab === 'scoring'
                ? 'text-white light:text-slate-900'
                : 'text-slate-300 light:text-slate-600 hover:text-white light:hover:text-slate-900'
            }`}
          >
            {resolvedTab === 'scoring' && (
              <motion.span
                layoutId="settings-tab-pill"
                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 light:from-white light:to-white shadow-md light:shadow-sm border border-pink-400/30 light:border-slate-200"
              />
            )}
            <SlidersHorizontal className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10">🎛️ Scoring &amp; Formula Engine</span>
          </button>

          {!isReadOnly && (
            <button
              type="button"
              role="tab"
              aria-selected={resolvedTab === 'roster-tools'}
              onClick={() => onChangeTab('roster-tools')}
              className={`relative flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                resolvedTab === 'roster-tools'
                  ? 'text-white light:text-slate-900'
                  : 'text-slate-300 light:text-slate-600 hover:text-white light:hover:text-slate-900'
              }`}
            >
              {resolvedTab === 'roster-tools' && (
                <motion.span
                  layoutId="settings-tab-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 light:from-white light:to-white shadow-md light:shadow-sm border border-pink-400/30 light:border-slate-200"
                />
              )}
              <ClipboardList className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">📋 Text Import &amp; Backup</span>
            </button>
          )}
        </div>
      </div>

        {/* Scrollable Modal Body */}
        <div className="p-4 sm:p-6 flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-6">
          {resolvedTab === 'scoring' ? (
            <div className="space-y-6 animate-fadeIn">
              {isReadOnly && (
                <div className="p-3.5 rounded-2xl bg-amber-950/35 light:bg-amber-50 border border-amber-500/35 light:border-amber-200 flex items-center gap-2.5 text-xs text-amber-200 light:text-amber-900">
                  <Eye className="w-4 h-4 text-amber-400 light:text-amber-600 shrink-0" />
                  <span>
                    <strong>Sandboxed Preview Engine:</strong> Adjust curves, grades, basis, or scope freely in memory. Clicking <strong>Restore My List</strong> will immediately restore your saved personal settings.
                  </span>
                </div>
              )}

              {/* Row 1: Distribution Basis + 4-Tier Analysis Scope */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Basis Card */}
                <div className="glass-card p-4 rounded-2xl border space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-200 light:text-slate-800 flex items-center gap-1.5">
                      <BarChart3 className="w-4 h-4 text-cyan-400 light:text-cyan-600" />
                      <span>Distribution Basis</span>
                    </span>
                    <span className="text-[10px] font-mono text-cyan-300 light:text-cyan-700 font-bold">
                      {distributionBasis === 'equalized' ? 'Baseline-Adjusted' : 'Direct Share'}
                    </span>
                  </div>

                  <div
                    className="grid grid-cols-2 gap-2"
                    role="group"
                    aria-label="Distribution basis toggle"
                  >
                    <button
                      type="button"
                      onClick={() => setDistributionBasis('equalized')}
                      className={`relative p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        distributionBasis === 'equalized'
                          ? 'border-cyan-400/70 light:border-cyan-500 shadow-sm'
                          : 'bg-slate-950/35 light:bg-white/60 border-white/10 light:border-slate-200 hover:border-white/20'
                      }`}
                    >
                      {distributionBasis === 'equalized' && (
                        <motion.span
                          layoutId="dashboard-basis-pill"
                          transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                          className="absolute inset-0 rounded-xl bg-cyan-500/15 light:bg-white"
                        />
                      )}
                      <div className="relative z-10 flex items-center justify-between">
                        <span className="text-xs font-black text-white light:text-slate-900">
                          Roster-Equalized
                        </span>
                        {distributionBasis === 'equalized' && (
                          <CheckCircle2 className="w-4 h-4 text-cyan-400 light:text-cyan-600 shrink-0" />
                        )}
                      </div>
                      <p className="relative z-10 text-[10px] text-slate-300/80 light:text-slate-600 mt-1 leading-relaxed">
                        Divides your share by the playable roster&apos;s natural baseline to expose true niche taste.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDistributionBasis('raw')}
                      className={`relative p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        distributionBasis === 'raw'
                          ? 'border-slate-400/70 light:border-slate-500 shadow-sm'
                          : 'bg-slate-950/35 light:bg-white/60 border-white/10 light:border-slate-200 hover:border-white/20'
                      }`}
                    >
                      {distributionBasis === 'raw' && (
                        <motion.span
                          layoutId="dashboard-basis-pill"
                          transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                          className="absolute inset-0 rounded-xl bg-white/[0.12] light:bg-white"
                        />
                      )}
                      <div className="relative z-10 flex items-center justify-between">
                        <span className="text-xs font-black text-white light:text-slate-900">
                          Raw Share
                        </span>
                        {distributionBasis === 'raw' && (
                          <CheckCircle2 className="w-4 h-4 text-slate-200 light:text-slate-700 shrink-0" />
                        )}
                      </div>
                      <p className="relative z-10 text-[10px] text-slate-300/80 light:text-slate-600 mt-1 leading-relaxed">
                        Direct unweighted percentage of your ranked Oshis across styles and distances.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Scope Card */}
                <div className="glass-card p-4 rounded-2xl border space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-200 light:text-slate-800 flex items-center gap-1.5">
                      <Target className="w-4 h-4 text-amber-400 light:text-amber-600" />
                      <span>Analysis Scope</span>
                    </span>
                    <span className="text-[10px] font-mono text-amber-300 light:text-amber-700 font-bold truncate">
                      {activeScopeMeta.label}
                    </span>
                  </div>

                  <div
                    className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-950/45 light:bg-white/80 border border-white/10 light:border-slate-200"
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
                          data-keep-white={isActive ? 'true' : undefined}
                          className={`relative py-2 px-2 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                            isActive
                              ? 'text-white'
                              : 'text-slate-300 light:text-slate-700 hover:text-white light:hover:text-slate-900'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="dashboard-scope-pill"
                              transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                              className="absolute inset-0 rounded-lg bg-gradient-to-r from-amber-500 to-pink-500 border border-amber-400/50 shadow-md"
                            />
                          )}
                          <span className="relative z-10">{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-slate-300/80 light:text-slate-600">
                    {activeScopeMeta.shortTier}
                  </p>
                </div>
              </div>

              {/* Row 2: Aptitude Scoring Matrix + Rank Multiplier Curve */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* 1. Aptitude Grade Inclusion Selector */}
                <div className="glass-card p-4 rounded-2xl border space-y-3">
                  <div className="text-xs font-bold text-slate-200 light:text-slate-800 uppercase tracking-wider flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-indigo-400 light:text-indigo-600" />
                      <span>Aptitude Scoring Matrix</span>
                    </span>
                    <span className="text-[10px] text-indigo-300 light:text-indigo-700 font-mono font-normal normal-case">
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
                          ? 'bg-gradient-to-b from-indigo-950/50 to-[#0e1424] light:from-indigo-50 light:to-white border-indigo-500/70 light:border-indigo-500 shadow-md'
                          : 'bg-slate-950/60 light:bg-white border-slate-800/80 light:border-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className={`text-xs font-black ${filterMode === 'aOnly' ? 'text-indigo-300 light:text-indigo-700' : 'text-slate-200 light:text-slate-800'}`}>
                            A-Rank Only
                          </h4>
                          <p className="text-[10px] text-slate-400 light:text-slate-600 mt-0.5">Strict native specialties</p>
                        </div>
                        {filterMode === 'aOnly' && <CheckCircle2 className="w-4 h-4 text-indigo-400 light:text-indigo-600 shrink-0" />}
                      </div>

                      <div className="h-8 w-full flex items-center gap-1.5 bg-slate-950/80 light:bg-slate-100 rounded-lg p-1 border border-slate-800/60 light:border-slate-200">
                        <span className="flex-1 text-center py-0.5 rounded bg-orange-950/80 light:bg-orange-100 border border-orange-500/70 light:border-orange-300 text-orange-300 light:text-orange-700 text-[10px] font-mono font-bold">
                          A: 10p
                        </span>
                        <span className="flex-1 text-center py-0.5 rounded bg-slate-900 light:bg-white border border-slate-800 light:border-slate-200 text-slate-500 text-[10px] font-mono line-through">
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
                          ? 'bg-gradient-to-b from-indigo-950/50 to-[#0e1424] light:from-indigo-50 light:to-white border-indigo-500/70 light:border-indigo-500 shadow-md'
                          : 'bg-slate-950/60 light:bg-white border-slate-800/80 light:border-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className={`text-xs font-black ${filterMode === 'acViable' ? 'text-indigo-300 light:text-indigo-700' : 'text-slate-200 light:text-slate-800'}`}>
                            A–C Viable
                          </h4>
                          <p className="text-[10px] text-slate-400 light:text-slate-600 mt-0.5">Spark-upgradable roles</p>
                        </div>
                        {filterMode === 'acViable' && <CheckCircle2 className="w-4 h-4 text-indigo-400 light:text-indigo-600 shrink-0" />}
                      </div>

                      <div className="h-8 w-full flex items-center gap-1 bg-slate-950/80 light:bg-slate-100 rounded-lg p-1 border border-slate-800/60 light:border-slate-200">
                        <span className="flex-1 text-center py-0.5 rounded bg-orange-950/80 light:bg-orange-100 border border-orange-500/60 light:border-orange-300 text-orange-300 light:text-orange-700 text-[10px] font-mono font-bold">
                          A: 10
                        </span>
                        <span className="flex-1 text-center py-0.5 rounded bg-rose-950/80 light:bg-rose-100 border border-rose-500/60 light:border-rose-300 text-rose-300 light:text-rose-700 text-[10px] font-mono font-bold">
                          B: 5
                        </span>
                        <span className="flex-1 text-center py-0.5 rounded bg-emerald-950/80 light:bg-emerald-100 border border-emerald-500/60 light:border-emerald-300 text-emerald-300 light:text-emerald-700 text-[10px] font-mono font-bold">
                          C: 2
                        </span>
                      </div>
                    </button>

                    {/* Full Spectrum */}
                    <button
                      type="button"
                      onClick={() => setFilterMode('allGrades')}
                      className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative cursor-pointer ${
                        filterMode === 'allGrades'
                          ? 'bg-gradient-to-b from-indigo-950/50 to-[#0e1424] light:from-indigo-50 light:to-white border-indigo-500/70 light:border-indigo-500 shadow-md'
                          : 'bg-slate-950/60 light:bg-white border-slate-800/80 light:border-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className={`text-xs font-black ${filterMode === 'allGrades' ? 'text-indigo-300 light:text-indigo-700' : 'text-slate-200 light:text-slate-800'}`}>
                            Full Spectrum
                          </h4>
                          <p className="text-[10px] text-slate-400 light:text-slate-600 mt-0.5">All grades A–F weighted</p>
                        </div>
                        {filterMode === 'allGrades' && <CheckCircle2 className="w-4 h-4 text-indigo-400 light:text-indigo-600 shrink-0" />}
                      </div>

                      <div className="h-8 w-full flex items-center gap-1 bg-slate-950/80 light:bg-slate-100 rounded-lg p-1 border border-slate-800/60 light:border-slate-200 text-[10px] font-mono font-bold">
                        <span className="flex-1 text-center py-0.5 rounded bg-orange-950/80 light:bg-orange-100 border border-orange-500/60 light:border-orange-300 text-orange-300 light:text-orange-700">
                          A
                        </span>
                        <span className="flex-1 text-center py-0.5 rounded bg-rose-950/80 light:bg-rose-100 border border-rose-500/60 light:border-rose-300 text-rose-300 light:text-rose-700">
                          B
                        </span>
                        <span className="flex-1 text-center py-0.5 rounded bg-emerald-950/80 light:bg-emerald-100 border border-emerald-500/60 light:border-emerald-300 text-emerald-300 light:text-emerald-700">
                          C
                        </span>
                        <span className="flex-1 text-center py-0.5 rounded bg-sky-950/80 light:bg-sky-100 border border-sky-500/60 light:border-sky-300 text-sky-300 light:text-sky-700">
                          D
                        </span>
                        <span className="flex-1 text-center py-0.5 rounded bg-purple-950/80 light:bg-purple-100 border border-purple-500/60 light:border-purple-300 text-purple-300 light:text-purple-700">
                          E
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 2. Rank Multiplier Curve Selector */}
                <div
                  className={`glass-card p-4 rounded-2xl border space-y-3 ${
                    isCurveDisabled ? 'opacity-60' : ''
                  }`}
                >
                  <div className="text-xs font-bold text-slate-200 light:text-slate-800 uppercase tracking-wider flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <Scale className="w-3.5 h-3.5 text-pink-400 light:text-pink-600 shrink-0" />
                      <span>Rank Multiplier Curve</span>
                    </span>
                    {isCurveDisabled ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 light:text-amber-700 font-mono font-semibold normal-case whitespace-nowrap shrink-0">
                        <Lock className="w-3 h-3 shrink-0" /> Select Top 50 to enable
                      </span>
                    ) : (
                      <span className="text-[10px] text-pink-300 light:text-pink-700 font-mono font-normal normal-case whitespace-nowrap shrink-0">
                        {weightMode === 'equal' && '1.0× flat multiplier'}
                        {weightMode === 'tiered' && '4× → 2.5× → 1.5× → 1×'}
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
                          ? 'cursor-not-allowed bg-slate-950/40 light:bg-white/60 border-slate-800/60 light:border-slate-200'
                          : weightMode === 'equal'
                          ? 'cursor-pointer bg-gradient-to-b from-pink-950/50 to-[#0e1424] light:from-pink-50 light:to-white border-pink-500/70 light:border-pink-500 shadow-md'
                          : 'cursor-pointer bg-slate-950/60 light:bg-white border-slate-800/80 light:border-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className={`text-xs font-black ${!isCurveDisabled && weightMode === 'equal' ? 'text-pink-300 light:text-pink-700' : 'text-slate-200 light:text-slate-800'}`}>
                            Equal Weight
                          </h4>
                          <p className="text-[10px] text-slate-400 light:text-slate-600 mt-0.5">All 50 slots = 1.0×</p>
                        </div>
                        {!isCurveDisabled && weightMode === 'equal' && (
                          <CheckCircle2 className="w-4 h-4 text-pink-400 light:text-pink-600 shrink-0" />
                        )}
                      </div>

                      <div className="h-8 w-full flex items-end gap-1.5 px-1.5 bg-slate-950/80 light:bg-slate-100 rounded-lg p-1 border border-slate-800/60 light:border-slate-200">
                        <div className="flex-1 bg-pink-500/80 h-3 rounded-sm" />
                        <div className="flex-1 bg-pink-500/80 h-3 rounded-sm" />
                        <div className="flex-1 bg-pink-500/80 h-3 rounded-sm" />
                        <div className="flex-1 bg-pink-500/80 h-3 rounded-sm" />
                        <div className="flex-1 bg-pink-500/80 h-3 rounded-sm" />
                      </div>
                    </button>

                    {/* Tiered Bracket */}
                    <button
                      type="button"
                      disabled={isCurveDisabled}
                      onClick={() => !isCurveDisabled && setWeightMode('tiered')}
                      className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative ${
                        isCurveDisabled
                          ? 'cursor-not-allowed bg-slate-950/40 light:bg-white/60 border-slate-800/60 light:border-slate-200'
                          : weightMode === 'tiered'
                          ? 'cursor-pointer bg-gradient-to-b from-pink-950/50 to-[#0e1424] light:from-pink-50 light:to-white border-pink-500/70 light:border-pink-500 shadow-md'
                          : 'cursor-pointer bg-slate-950/60 light:bg-white border-slate-800/80 light:border-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className={`text-xs font-black ${!isCurveDisabled && weightMode === 'tiered' ? 'text-pink-300 light:text-pink-700' : 'text-slate-200 light:text-slate-800'}`}>
                            Tiered Bracket
                          </h4>
                          <p className="text-[10px] text-slate-400 light:text-slate-600 mt-0.5">1–5, 6–15, 16–30, 31–50</p>
                        </div>
                        {!isCurveDisabled && weightMode === 'tiered' && (
                          <CheckCircle2 className="w-4 h-4 text-pink-400 light:text-pink-600 shrink-0" />
                        )}
                      </div>

                      <div className="h-8 w-full flex items-end gap-1.5 px-1.5 bg-slate-950/80 light:bg-slate-100 rounded-lg p-1 border border-slate-800/60 light:border-slate-200">
                        <div className="flex-1 bg-amber-400 h-[24px] rounded-sm" title="Rank 1–5: 4.0x" />
                        <div className="flex-1 bg-rose-500 h-[17px] rounded-sm" title="Rank 6–15: 2.5x" />
                        <div className="flex-1 bg-purple-500 h-[11px] rounded-sm" title="Rank 16–30: 1.5x" />
                        <div className="flex-1 bg-slate-500 h-[6px] rounded-sm" title="Rank 31–50: 1.0x" />
                      </div>
                    </button>

                    {/* Linear Decay */}
                    <button
                      type="button"
                      disabled={isCurveDisabled}
                      onClick={() => !isCurveDisabled && setWeightMode('linear')}
                      className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 relative ${
                        isCurveDisabled
                          ? 'cursor-not-allowed bg-slate-950/40 light:bg-white/60 border-slate-800/60 light:border-slate-200'
                          : weightMode === 'linear'
                          ? 'cursor-pointer bg-gradient-to-b from-pink-950/50 to-[#0e1424] light:from-pink-50 light:to-white border-pink-500/70 light:border-pink-500 shadow-md'
                          : 'cursor-pointer bg-slate-950/60 light:bg-white border-slate-800/80 light:border-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className={`text-xs font-black ${!isCurveDisabled && weightMode === 'linear' ? 'text-pink-300 light:text-pink-700' : 'text-slate-200 light:text-slate-800'}`}>
                            Linear Decay
                          </h4>
                          <p className="text-[10px] text-slate-400 light:text-slate-600 mt-0.5">Rank #1 = 50×, #50 = 1×</p>
                        </div>
                        {!isCurveDisabled && weightMode === 'linear' && (
                          <CheckCircle2 className="w-4 h-4 text-pink-400 light:text-pink-600 shrink-0" />
                        )}
                      </div>

                      <div className="h-8 w-full flex items-end gap-1 px-1.5 bg-slate-950/80 light:bg-slate-100 rounded-lg p-1 border border-slate-800/60 light:border-slate-200">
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
            </div>
          ) : (
            <div className="animate-fadeIn">
              <PresetsView
                section="import-backup-only"
                trainees={trainees}
                slots={slots}
                mode={mode}
                portraitLook={portraitLook}
                onApplySlots={(nextSlots) => onApplySlots(nextSlots)}
                onLoadPreset={onLoadPreset}
                onOpenExportCard={() => {
                  onClose();
                  onOpenExportCard();
                }}
                onShare={onShare}
                onExportCSV={onExportCSV}
                copied={copied}
                onTriggerUndo={onTriggerUndo}
              />
            </div>
          )}
        </div>
    </ModalShell>
  );
};
