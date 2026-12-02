// app/page.tsx
'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Eye, ArrowLeft, ArrowLeftRight, Save, Check, Undo2 } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { traineeRepository } from '../repositories/traineeRepository';
import { calculateAnalysis, OshiSlot } from '../utils/calculator';
import { useRosterStore } from '../stores/useRosterStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useUIStore } from '../stores/useUIStore';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { ViewContainer } from '../components/ViewContainer';
import { ModalContainer } from '../components/ModalContainer';
import { Trainee } from '../types/trainee';
import { PresetApplyMode } from '../data/presets';

interface GlobalUndoToast {
  label: string;
  previousSlots: OshiSlot[];
  createdAt: number;
}

function HomeContent() {
  const searchParams = useSearchParams();

  const {
    slots,
    localSavedSlots,
    setSlots,
    isSharedPreview,
    copied,
    loadRosterFromStorage,
    loadRosterFromUrlParam,
    exitSharedPreview,
    confirmImportShared,
    handleShare,
    selectTraineeForSlot,
    addFirstEmpty,
    removeByRank,
    reorderSlots,
    reorderList,
    clearRoster,
    autoFillRemaining,
    loadPreset,
    exportCSV,
  } = useRosterStore();

  const {
    weightMode,
    setWeightMode,
    filterMode,
    setFilterMode,
    mode,
    setMode,
    portraitLook,
    setPortraitLook,
    theme,
    toggleTheme,
    analysisScope,
    setAnalysisScope,
    distributionBasis,
    setDistributionBasis,
    loadSavedSettings,
  } = useSettingsStore();

  const {
    activeTab,
    setActiveTab,
    activeSlotRank,
    actionMenuRank,
    openedFromActionMenu,
    bioModalTrainee,
    isSettingsOpen,
    settingsTab,
    openSettingsModal,
    closeSettingsModal,
    setSettingsTab,
    isClearModalOpen,
    isImportConfirmOpen,
    isExportOpen,
    isWrappedOpen,
    isQuizOpen,
    compatibilityFriendSlots,
    setActiveSlotRank,
    setActionMenuRank,
    setOpenedFromActionMenu,
    setBioModalTrainee,
    setIsClearModalOpen,
    setIsImportConfirmOpen,
    setIsExportOpen,
    setIsWrappedOpen,
    setIsQuizOpen,
    setCompatibilityFriendSlots,
  } = useUIStore();

  const allTrainees = traineeRepository.getAllTraineesSync();

  // Global 5-Second Timed Undo Toast for all batch roster actions
  const [undoToast, setUndoToast] = useState<GlobalUndoToast | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerGlobalUndo = useCallback((label: string, previousSlots: OshiSlot[]) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoToast({
      label,
      previousSlots: previousSlots.map((s) => ({ ...s })),
      createdAt: Date.now(),
    });
    undoTimerRef.current = setTimeout(() => {
      setUndoToast(null);
    }, 5000);
  }, []);

  const handleGlobalUndo = useCallback(() => {
    if (!undoToast) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setSlots(undoToast.previousSlots);
    setUndoToast(null);
  }, [undoToast, setSlots]);

  const prevTabRef = useRef(activeTab);

  useEffect(() => {
    if (prevTabRef.current === activeTab) return;
    prevTabRef.current = activeTab;
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  useEffect(() => {
    loadSavedSettings();
    const sharedParam =
      searchParams.get('roster') || searchParams.get('share') || searchParams.get('r');
    if (sharedParam) {
      const decodedSettings = loadRosterFromUrlParam(sharedParam);
      if (decodedSettings) {
        if (decodedSettings.weightMode) setWeightMode(decodedSettings.weightMode);
        if (decodedSettings.filterMode) setFilterMode(decodedSettings.filterMode);
        if (decodedSettings.analysisScope) setAnalysisScope(decodedSettings.analysisScope);
        if (decodedSettings.distributionBasis) setDistributionBasis(decodedSettings.distributionBasis);
      }
    } else {
      loadRosterFromStorage();
    }
  }, [
    searchParams,
    loadSavedSettings,
    loadRosterFromUrlParam,
    loadRosterFromStorage,
    setWeightMode,
    setFilterMode,
    setAnalysisScope,
    setDistributionBasis,
  ]);

  const activeTrainees = slots.filter((s): s is { rank: number; trainee: Trainee } => s.trainee !== null);
  const activeCount = activeTrainees.length;
  const localSavedCount = localSavedSlots.filter((s) => s.trainee !== null).length;
  const analysis = calculateAnalysis(
    slots,
    mode,
    weightMode,
    filterMode,
    analysisScope,
    distributionBasis,
    allTrainees
  );

  const activeTraineeRanks = activeTrainees.reduce<Record<string, number>>((acc, curr) => {
    acc[curr.trainee.id] = curr.rank;
    return acc;
  }, {});

  const activeMenuTrainee = actionMenuRank ? slots[actionMenuRank - 1]?.trainee : null;

  // Batch Roster Action Wrappers with automatic 5-second Undo snapshots
  const handleAutoFillWithUndo = useCallback(() => {
    const remaining = 50 - activeCount;
    if (remaining <= 0) return;
    const snapshot = slots.map((s) => ({ ...s }));
    autoFillRemaining();
    triggerGlobalUndo(`filled ${remaining} empty slot${remaining === 1 ? '' : 's'}`, snapshot);
  }, [activeCount, slots, autoFillRemaining, triggerGlobalUndo]);

  const handleLoadPresetWithUndo = useCallback(
    (presetId: string, applyMode?: PresetApplyMode) => {
      const snapshot = slots.map((s) => ({ ...s }));
      loadPreset(presetId, applyMode);
      const label =
        presetId === 'random'
          ? 'generated a Random 50 roster'
          : applyMode === 'fill-empty'
          ? `filled empty slots with "${presetId}"`
          : `loaded preset "${presetId}"`;
      triggerGlobalUndo(label, snapshot);
    },
    [slots, loadPreset, triggerGlobalUndo]
  );

  const handleConfirmClearWithUndo = useCallback(() => {
    const snapshot = slots.map((s) => ({ ...s }));
    clearRoster();
    setIsClearModalOpen(false);
    triggerGlobalUndo(`cleared ${activeCount} Oshi${activeCount === 1 ? '' : 's'}`, snapshot);
  }, [slots, activeCount, clearRoster, setIsClearModalOpen, triggerGlobalUndo]);

  const handleApplySorterWithUndo = useCallback(
    (sortedTrainees: Trainee[]) => {
      const snapshot = slots.map((s) => ({ ...s }));
      reorderList(sortedTrainees);
      triggerGlobalUndo(
        `applied ${sortedTrainees.length} Oshi Sorter rankings`,
        snapshot
      );
    },
    [slots, reorderList, triggerGlobalUndo]
  );

  return (
    <MotionConfig reducedMotion="user">
      {/* Fixed GPU-Composited Ambient Aurora Workspace Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 tracen-aurora-backdrop"
      />
      <main className="relative min-h-screen bg-transparent text-slate-100 light:text-slate-900 flex flex-col font-sans">
        <div className="sticky top-0 z-40 w-full flex flex-col shadow-xl light:shadow-sm bg-[#070b16]/85 light:bg-white/85 backdrop-blur-xl border-b border-slate-800/80 light:border-slate-200/90">
          {isSharedPreview && (
            <div className="w-full bg-gradient-to-r from-amber-950/90 via-slate-900 to-amber-950/90 light:from-amber-50 light:via-white light:to-amber-50 border-b border-amber-500/30 light:border-amber-200 px-4 py-2.5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs animate-fadeIn select-none">
              <div className="flex items-center gap-2.5 text-amber-300 light:text-amber-900">
                <Eye className="w-4 h-4 text-amber-400 light:text-amber-600 shrink-0" />
                <span className="font-medium">
                  You are viewing a <strong>shared roster from a link</strong>. Your personal Top 50 remains safely saved.
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
                {localSavedCount >= 5 && (
                  <button
                    type="button"
                    onClick={() => setCompatibilityFriendSlots(slots)}
                    data-keep-white="true"
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-500 hover:from-pink-400 hover:to-fuchsia-400 text-white font-black flex items-center gap-1.5 transition-all shadow-lg shadow-pink-500/30 active:scale-95 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-4 h-4 text-white shrink-0" />
                    <span>Compare With My Roster</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={exitSharedPreview}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 light:bg-white light:hover:bg-slate-100 border border-transparent light:border-slate-300 text-slate-200 light:text-slate-800 font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Restore My List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsImportConfirmOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20 active:scale-95 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save as My List</span>
                </button>
              </div>
            </div>
          )}

          <Header
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            mode={mode}
            isReadOnly={isSharedPreview}
            setMode={setMode}
            portraitLook={portraitLook}
            setPortraitLook={setPortraitLook}
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenSettings={() => openSettingsModal('scoring')}
            activeCount={activeCount}
            totalCount={allTrainees.length}
            onOpenExport={() => setIsExportOpen(true)}
          />
        </div>

        <ViewContainer
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          mode={mode}
          portraitLook={portraitLook}
          setPortraitLook={setPortraitLook}
          analysisScope={analysisScope}
          setAnalysisScope={setAnalysisScope}
          distributionBasis={distributionBasis}
          setDistributionBasis={setDistributionBasis}
          isSharedPreview={isSharedPreview}
          weightMode={weightMode}
          setWeightMode={setWeightMode}
          filterMode={filterMode}
          setFilterMode={setFilterMode}
          analysis={analysis}
          onOpenScoringSettings={() => openSettingsModal('scoring')}
          slots={slots}
          activeTrainees={activeTrainees}
          activeCount={activeCount}
          trainees={allTrainees}
          onSelectSlot={(r) => {
            setOpenedFromActionMenu(false);
            setActiveSlotRank(r);
          }}
          onOpenActionMenu={(r) => setActionMenuRank(r)}
          onOpenModal={(r) => {
            setOpenedFromActionMenu(false);
            setActiveSlotRank(r);
          }}
          onOpenBio={setBioModalTrainee}
          onRemove={removeByRank}
          onReorderList={reorderList}
          onApplySorterRoster={handleApplySorterWithUndo}
          onApplySlots={setSlots}
          onLoadPreset={handleLoadPresetWithUndo}
          onAutoFillRemaining={handleAutoFillWithUndo}
          onClear={() => activeCount > 0 && setIsClearModalOpen(true)}
          onAddTrainee={addFirstEmpty}
          onOpenExportCard={() => setIsExportOpen(true)}
          onOpenWrapped={() => setIsWrappedOpen(true)}
          onOpenQuiz={() => setIsQuizOpen(true)}
          onShare={() => handleShare(weightMode, filterMode, analysisScope, distributionBasis)}
          onExportCSV={exportCSV}
          copied={copied}
          onTriggerUndo={triggerGlobalUndo}
        />

        <Footer />

        <ModalContainer
          trainees={allTrainees}
          slots={slots}
          localSavedSlots={localSavedSlots}
          isSharedPreview={isSharedPreview}
          activeCount={activeCount}
          activeTraineeRanks={activeTraineeRanks}
          analysis={analysis}
          mode={mode}
          portraitLook={portraitLook}
          onChangePortraitLook={setPortraitLook}
          weightMode={weightMode}
          setWeightMode={setWeightMode}
          filterMode={filterMode}
          setFilterMode={setFilterMode}
          analysisScope={analysisScope}
          setAnalysisScope={setAnalysisScope}
          distributionBasis={distributionBasis}
          setDistributionBasis={setDistributionBasis}
          isSettingsOpen={isSettingsOpen}
          settingsTab={settingsTab}
          onChangeSettingsTab={setSettingsTab}
          onCloseSettings={closeSettingsModal}
          onApplySlots={setSlots}
          onLoadPreset={handleLoadPresetWithUndo}
          onShare={() => handleShare(weightMode, filterMode, analysisScope, distributionBasis)}
          onExportCSV={exportCSV}
          copied={copied}
          onTriggerUndo={triggerGlobalUndo}
          isExportOpen={isExportOpen}
          onOpenExport={() => setIsExportOpen(true)}
          onCloseExport={() => setIsExportOpen(false)}
          isWrappedOpen={isWrappedOpen}
          onCloseWrapped={() => setIsWrappedOpen(false)}
          isQuizOpen={isQuizOpen}
          onCloseQuiz={() => setIsQuizOpen(false)}
          compatibilityFriendSlots={compatibilityFriendSlots}
          onOpenCompatibility={setCompatibilityFriendSlots}
          onCloseCompatibility={() => setCompatibilityFriendSlots(null)}
          bioModalTrainee={bioModalTrainee}
          onCloseBioModal={() => setBioModalTrainee(null)}
          onOpenBioModal={setBioModalTrainee}
          activeSlotRank={activeSlotRank}
          openedFromActionMenu={openedFromActionMenu}
          onSelectTrainee={(t) => {
            if (activeSlotRank) {
              selectTraineeForSlot(activeSlotRank, t);
              setActiveSlotRank(null);
              setActionMenuRank(null);
              setOpenedFromActionMenu(false);
            }
          }}
          onCloseTraineeModal={() => {
            setActiveSlotRank(null);
            setOpenedFromActionMenu(false);
          }}
          onBackToActionMenu={() => {
            setActionMenuRank(activeSlotRank);
            setActiveSlotRank(null);
            setOpenedFromActionMenu(false);
          }}
          actionMenuRank={actionMenuRank}
          activeMenuTrainee={activeMenuTrainee}
          onCloseActionMenu={() => setActionMenuRank(null)}
          onChangeTraineeFromAction={(r) => {
            setActionMenuRank(null);
            setActiveSlotRank(r);
            setOpenedFromActionMenu(true);
          }}
          onMoveToRank={reorderSlots}
          onRemoveTrainee={removeByRank}
          isClearModalOpen={isClearModalOpen}
          onCloseClearModal={() => setIsClearModalOpen(false)}
          onConfirmClear={handleConfirmClearWithUndo}
          isImportConfirmOpen={isImportConfirmOpen}
          onCloseImportConfirm={() => setIsImportConfirmOpen(false)}
          onConfirmImportShared={() => {
            confirmImportShared();
            setIsImportConfirmOpen(false);
          }}
        />

        {/* Global 5-Second Timed Undo Toast centered in a full-width flex rail above modals */}
        <div className="fixed inset-x-0 bottom-5 z-[110] flex justify-center px-4 pointer-events-none">
          <AnimatePresence>
            {undoToast && (
              <motion.div
                key={undoToast.createdAt}
                role="status"
                aria-live="polite"
                data-testid="global-undo-toast"
                data-export-theme="dark"
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { type: 'spring', stiffness: 460, damping: 32 },
                }}
                exit={{
                  opacity: 0,
                  y: 16,
                  scale: 0.96,
                  transition: { duration: 0.16, ease: 'easeIn' },
                }}
                className="pointer-events-auto w-full max-w-lg rounded-2xl bg-[#0b1224]/95 backdrop-blur-xl border border-emerald-400/45 shadow-[0_20px_60px_rgba(0,0,0,0.65)] overflow-hidden text-slate-100 select-none"
              >
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                      <Check className="w-4 h-4" />
                    </div>
                    <p className="text-xs text-slate-100 font-semibold truncate">
                      Roster updated — {undoToast.label}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGlobalUndo}
                    className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 transition-all active:scale-95 shrink-0 cursor-pointer shadow-sm"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Undo</span>
                  </button>
                </div>
                {/* 5-second shrinking countdown progress bar */}
                <div className="h-1 w-full bg-slate-800 overflow-hidden">
                  <div
                    key={undoToast.createdAt}
                    className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-400 origin-left"
                    style={{ animation: 'undoCountdown 5s linear forwards' }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </MotionConfig>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#060913] light:bg-[#f3f6fc]" />}>
      <HomeContent />
    </Suspense>
  );
}
