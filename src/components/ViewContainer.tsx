// components/ViewContainer.tsx
'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Trainee,
  TerminologyMode,
  WeightingMode,
  AptitudeFilterMode,
  PortraitLookMode,
  AnalysisScope,
  DistributionBasis,
} from '../types/trainee';
import { OshiSlot, AnalysisResult } from '../utils/calculator';
import { TabType } from './Header';
import { HeroArchetype } from './HeroArchetype';
import { SettingsBar } from './SettingsBar';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { TopFiveOshis } from './TopFiveOshis';
import { RosterView } from './views/RosterView';
import { DatabaseView } from './views/DatabaseView';
import { PresetsView } from './views/PresetsView';
import { SorterView } from './views/SorterView';

interface ViewContainerProps {
  // Navigation & Terminology
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  mode: TerminologyMode;
  portraitLook: PortraitLookMode;
  setPortraitLook: (look: PortraitLookMode) => void;
  analysisScope: AnalysisScope;
  setAnalysisScope: (scope: AnalysisScope) => void;
  distributionBasis: DistributionBasis;
  setDistributionBasis: (basis: DistributionBasis) => void;

  // Settings & Analysis
  weightMode: WeightingMode;
  setWeightMode: (w: WeightingMode) => void;
  filterMode: AptitudeFilterMode;
  setFilterMode: (f: AptitudeFilterMode) => void;
  analysis: AnalysisResult;
  onOpenScoringSettings?: () => void;

  // Roster & Data
  slots: OshiSlot[];
  activeTrainees: { rank: number; trainee: Trainee }[];
  activeCount: number;
  trainees: Trainee[];

  // User Actions
  onSelectSlot: (rank: number) => void;
  onOpenActionMenu: (rank: number) => void;
  onOpenModal: (rank: number) => void;
  onOpenBio: (trainee: Trainee) => void;
  onRemove: (rank: number) => void;
  onReorderList: (trainees: Trainee[]) => void;
  onApplySorterRoster?: (trainees: Trainee[]) => void;
  onApplySlots: (slots: OshiSlot[]) => void;
  onLoadPreset: (presetId: string) => void;
  onAutoFillRemaining: () => void;
  onClear: () => void;
  onAddTrainee: (trainee: Trainee) => void;
  onOpenExportCard: () => void;
  onOpenWrapped?: () => void;
  onOpenQuiz?: () => void;
  onShare: () => void;
  onExportCSV: () => void;
  copied: boolean;
  isSharedPreview?: boolean;
  onTriggerUndo?: (label: string, previousSlots: OshiSlot[]) => void;
}

export const ViewContainer: React.FC<ViewContainerProps> = ({
  activeTab,
  setActiveTab,
  mode,
  portraitLook,
  analysisScope,
  setAnalysisScope,
  distributionBasis,
  setDistributionBasis,
  weightMode,
  setWeightMode,
  filterMode,
  setFilterMode,
  analysis,
  onOpenScoringSettings,
  slots,
  activeTrainees,
  activeCount,
  trainees,
  onSelectSlot,
  onOpenActionMenu,
  onOpenModal,
  onOpenBio,
  onRemove,
  onReorderList,
  onApplySorterRoster,
  onApplySlots,
  onLoadPreset,
  onAutoFillRemaining,
  onClear,
  onAddTrainee,
  onOpenExportCard,
  onOpenWrapped,
  onOpenQuiz,
  onShare,
  onExportCSV,
  copied,
  isSharedPreview = false,
  onTriggerUndo,
}) => {
  return (
    <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
      {/* Sequential tab transitions: outgoing finishes exit before incoming mounts, resetting scroll cleanly */}
      <AnimatePresence
        initial={false}
        mode="wait"
        onExitComplete={() => {
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }
        }}
      >
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.13, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* 1. Dashboard View */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <HeroArchetype
                archetype={analysis.archetype}
                activeCount={analysis.activeCount}
                totalRosterCount={activeCount}
                analysisScope={analysisScope}
                distributionBasis={distributionBasis}
                excludedNpcCount={analysis.excludedNpcCount}
                isReadOnly={isSharedPreview}
                onFillMore={() => setActiveTab('roster')}
                onOpenWrapped={onOpenWrapped}
                onOpenQuiz={onOpenQuiz}
              />
              <TopFiveOshis
                slots={slots}
                mode={mode}
                portraitLook={portraitLook}
                isReadOnly={isSharedPreview}
                onSelectSlot={onSelectSlot}
                onOpenActionMenu={onOpenActionMenu}
                onOpenBio={onOpenBio}
                onManageTop50={() => setActiveTab('roster')}
              />
              <SettingsBar
                weightMode={weightMode}
                setWeightMode={setWeightMode}
                filterMode={filterMode}
                setFilterMode={setFilterMode}
                analysisScope={analysisScope}
                setAnalysisScope={setAnalysisScope}
                distributionBasis={distributionBasis}
                setDistributionBasis={setDistributionBasis}
                isReadOnly={isSharedPreview}
                onOpenScoringSettings={onOpenScoringSettings}
              />
              <AnalyticsDashboard mode={mode} analysis={analysis} />
            </div>
          )}

          {/* 2. Roster View */}
          {activeTab === 'roster' && (
            <RosterView
              activeTrainees={activeTrainees}
              activeCount={activeCount}
              mode={mode}
              portraitLook={portraitLook}
              isReadOnly={isSharedPreview}
              onOpenActionMenu={onOpenActionMenu}
              onOpenModal={onOpenModal}
              onOpenBio={onOpenBio}
              onRemove={onRemove}
              onReorderList={onReorderList}
              onLoadPreset={onLoadPreset}
              onAutoFillRemaining={onAutoFillRemaining}
              onClear={onClear}
              onGoToDatabase={() => setActiveTab('database')}
              onGoToSorter={() => setActiveTab('sorter')}
            />
          )}

          {/* 3. Database View */}
          {activeTab === 'database' && (
            <DatabaseView
              trainees={trainees}
              activeTraineeIds={activeTrainees.map((s) => s.trainee.id)}
              activeTraineeRanks={activeTrainees.reduce<Record<string, number>>((acc, curr) => {
                acc[curr.trainee.id] = curr.rank;
                return acc;
              }, {})}
              onAddTrainee={onAddTrainee}
              onRemoveTrainee={onRemove}
              onOpenBio={onOpenBio}
              mode={mode}
              portraitLook={portraitLook}
              isReadOnly={isSharedPreview}
              maxSlots={50}
            />
          )}

          {/* 4. Oshi Sorter Matchmaker View */}
          {activeTab === 'sorter' && (
            <SorterView
              trainees={trainees}
              mode={mode}
              portraitLook={portraitLook}
              activeCount={activeCount}
              onApplyRoster={(sorted50) => {
                if (onApplySorterRoster) {
                  onApplySorterRoster(sorted50);
                } else {
                  onReorderList(sorted50);
                }
                setActiveTab('dashboard');
              }}
              onOpenQuiz={onOpenQuiz}
            />
          )}

          {/* 5. Dedicated Starter Rosters Tab (Curated & Dynamic Preset Packs) */}
          {activeTab === 'presets' && !isSharedPreview && (
            <PresetsView
              trainees={trainees}
              slots={slots}
              mode={mode}
              portraitLook={portraitLook}
              section="presets-only"
              onApplySlots={onApplySlots}
              onLoadPreset={onLoadPreset}
              onOpenExportCard={onOpenExportCard}
              onShare={onShare}
              onExportCSV={onExportCSV}
              copied={copied}
              onTriggerUndo={onTriggerUndo}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};