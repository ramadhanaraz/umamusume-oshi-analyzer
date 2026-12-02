// components/ModalContainer.tsx
'use client';

import React from 'react';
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
import { SettingsTabType } from '../stores/useUIStore';
import { PresetApplyMode } from '../data/presets';
import { ExportCardModal } from './modals/ExportCardModal';
import { TraineeModal } from './modals/TraineeModal';
import { CardActionModal } from './modals/CardActionModal';
import { ConfirmModal } from './modals/ConfirmModal';
import { OshiBioModal } from './modals/OshiBioModal';
import { CompatibilityModal } from './modals/CompatibilityModal';
import { OshiWrappedModal } from './modals/OshiWrappedModal';
import { OshiQuizModal } from './modals/OshiQuizModal';
import { SettingsModal } from './modals/SettingsModal';

interface ModalContainerProps {
  trainees: Trainee[];
  slots: OshiSlot[];
  localSavedSlots: OshiSlot[];
  isSharedPreview?: boolean;
  activeCount: number;
  activeTraineeRanks: Record<string, number>;
  analysis: AnalysisResult;
  mode: TerminologyMode;
  portraitLook?: PortraitLookMode;
  onChangePortraitLook?: (look: PortraitLookMode) => void;
  weightMode: WeightingMode;
  setWeightMode: (mode: WeightingMode) => void;
  filterMode: AptitudeFilterMode;
  setFilterMode: (mode: AptitudeFilterMode) => void;
  analysisScope: AnalysisScope;
  setAnalysisScope: (scope: AnalysisScope) => void;
  distributionBasis: DistributionBasis;
  setDistributionBasis: (basis: DistributionBasis) => void;

  isSettingsOpen: boolean;
  settingsTab: SettingsTabType;
  onChangeSettingsTab: (tab: SettingsTabType) => void;
  onCloseSettings: () => void;
  onApplySlots: (slots: OshiSlot[]) => void;
  onLoadPreset?: (presetId: string, mode?: PresetApplyMode) => void;
  onShare: () => void;
  onExportCSV: () => void;
  copied: boolean;
  onTriggerUndo?: (label: string, previousSlots: OshiSlot[]) => void;

  isExportOpen: boolean;
  onOpenExport: () => void;
  onCloseExport: () => void;

  isWrappedOpen: boolean;
  onCloseWrapped: () => void;

  isQuizOpen: boolean;
  onCloseQuiz: () => void;

  compatibilityFriendSlots: OshiSlot[] | null;
  onOpenCompatibility: (friendSlots: OshiSlot[]) => void;
  onCloseCompatibility: () => void;

  bioModalTrainee: Trainee | null;
  onCloseBioModal: () => void;
  onOpenBioModal: (trainee: Trainee) => void;

  activeSlotRank: number | null;
  openedFromActionMenu: boolean;
  onSelectTrainee: (trainee: Trainee) => void;
  onCloseTraineeModal: () => void;
  onBackToActionMenu?: () => void;

  actionMenuRank: number | null;
  activeMenuTrainee: Trainee | null;
  onCloseActionMenu: () => void;
  onChangeTraineeFromAction: (rank: number) => void;
  onMoveToRank: (sourceRank: number, targetRank: number) => void;
  onRemoveTrainee: (rank: number) => void;

  isClearModalOpen: boolean;
  onCloseClearModal: () => void;
  onConfirmClear: () => void;

  isImportConfirmOpen: boolean;
  onCloseImportConfirm: () => void;
  onConfirmImportShared: () => void;
}

export const ModalContainer: React.FC<ModalContainerProps> = ({
  trainees,
  slots,
  localSavedSlots,
  isSharedPreview = false,
  activeCount,
  activeTraineeRanks,
  analysis,
  mode,
  portraitLook = 'race',
  onChangePortraitLook,
  weightMode,
  setWeightMode,
  filterMode,
  setFilterMode,
  analysisScope,
  setAnalysisScope,
  distributionBasis,
  setDistributionBasis,
  isSettingsOpen,
  settingsTab,
  onChangeSettingsTab,
  onCloseSettings,
  onApplySlots,
  onLoadPreset,
  onShare,
  onExportCSV,
  copied,
  onTriggerUndo,
  isExportOpen,
  onOpenExport,
  onCloseExport,
  isWrappedOpen,
  onCloseWrapped,
  isQuizOpen,
  onCloseQuiz,
  compatibilityFriendSlots,
  onOpenCompatibility,
  onCloseCompatibility,
  bioModalTrainee,
  onCloseBioModal,
  onOpenBioModal,
  activeSlotRank,
  openedFromActionMenu,
  onSelectTrainee,
  onCloseTraineeModal,
  onBackToActionMenu,
  actionMenuRank,
  activeMenuTrainee,
  onCloseActionMenu,
  onChangeTraineeFromAction,
  onMoveToRank,
  onRemoveTrainee,
  isClearModalOpen,
  onCloseClearModal,
  onConfirmClear,
  isImportConfirmOpen,
  onCloseImportConfirm,
  onConfirmImportShared,
}) => {
  return (
    <>
      <SettingsModal
        isOpen={isSettingsOpen}
        activeTab={settingsTab}
        onChangeTab={onChangeSettingsTab}
        onClose={onCloseSettings}
        isReadOnly={isSharedPreview}
        weightMode={weightMode}
        setWeightMode={setWeightMode}
        filterMode={filterMode}
        setFilterMode={setFilterMode}
        analysisScope={analysisScope}
        setAnalysisScope={setAnalysisScope}
        distributionBasis={distributionBasis}
        setDistributionBasis={setDistributionBasis}
        trainees={trainees}
        slots={slots}
        mode={mode}
        portraitLook={portraitLook}
        onApplySlots={onApplySlots}
        onLoadPreset={onLoadPreset}
        onOpenExportCard={onOpenExport}
        onShare={onShare}
        onExportCSV={onExportCSV}
        copied={copied}
        onTriggerUndo={onTriggerUndo}
      />

      <ExportCardModal
        isOpen={isExportOpen}
        onClose={onCloseExport}
        slots={slots}
        trainees={trainees}
        onCompareWithFriend={(friendSlots) => {
          onCloseExport();
          onOpenCompatibility(friendSlots);
        }}
        mode={mode}
        portraitLook={portraitLook}
        onChangePortraitLook={onChangePortraitLook}
        weightMode={weightMode}
        filterMode={filterMode}
        analysisScope={analysisScope}
        distributionBasis={distributionBasis}
        archetype={analysis?.archetype}
        stylePct={analysis?.displayStylePct || analysis?.stylePct}
        distPct={analysis?.displayDistPct || analysis?.distPct}
        strategyScores={analysis?.styleRaw}
        distanceScores={analysis?.distanceRaw}
      />

      <OshiWrappedModal
        isOpen={isWrappedOpen && !isSharedPreview}
        onClose={onCloseWrapped}
        slots={slots}
        analysis={analysis}
        mode={mode}
        portraitLook={portraitLook}
      />

      <OshiQuizModal
        isOpen={isQuizOpen && !isSharedPreview}
        onClose={onCloseQuiz}
        slots={slots}
        trainees={trainees}
        mode={mode}
        portraitLook={portraitLook}
      />

      <CompatibilityModal
        isOpen={compatibilityFriendSlots !== null}
        onClose={onCloseCompatibility}
        mySlots={isSharedPreview ? localSavedSlots : slots}
        friendSlots={compatibilityFriendSlots || []}
        trainees={trainees}
        mode={mode}
        portraitLook={portraitLook}
      />

      <OshiBioModal
        trainee={bioModalTrainee}
        allTrainees={trainees}
        mode={mode}
        initialLook={portraitLook}
        onSelectTrainee={onOpenBioModal}
        onClose={onCloseBioModal}
      />

      {activeSlotRank !== null && (
        <TraineeModal
          rank={activeSlotRank}
          trainees={trainees}
          activeTraineeRanks={activeTraineeRanks}
          mode={mode}
          portraitLook={portraitLook}
          onSelect={onSelectTrainee}
          onClose={onCloseTraineeModal}
          onBack={openedFromActionMenu ? onBackToActionMenu : undefined}
        />
      )}

      {actionMenuRank !== null && activeMenuTrainee && (
        <CardActionModal
          rank={actionMenuRank}
          trainee={activeMenuTrainee}
          totalCount={activeCount}
          onClose={onCloseActionMenu}
          onOpenBio={() => {
            onCloseActionMenu();
            onOpenBioModal(activeMenuTrainee);
          }}
          onChangeTrainee={onChangeTraineeFromAction}
          onMoveToRank={onMoveToRank}
          onRemove={onRemoveTrainee}
        />
      )}

      <ConfirmModal
        isOpen={isClearModalOpen}
        title="Clear Top 50 Roster?"
        description="Are you sure you want to remove all trainees from your Top 50 list? You will have a 5-second Undo window to restore it if needed."
        confirmLabel="Clear All Slots"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={onConfirmClear}
        onClose={onCloseClearModal}
      />

      <ConfirmModal
        isOpen={isImportConfirmOpen}
        title="Replace Your Top 50 Roster?"
        description="Saving this shared roster will overwrite your personal Top 50 list stored in this browser. Are you sure you want to proceed?"
        confirmLabel="Save & Overwrite"
        cancelLabel="Keep My List"
        variant="danger"
        onConfirm={onConfirmImportShared}
        onClose={onCloseImportConfirm}
      />
    </>
  );
};