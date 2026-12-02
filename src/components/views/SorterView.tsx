'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../types/trainee';
import { SorterState, Phase3MergeState, TraineeLedgerEntry } from '../../types/sorter';
import { getTraineeCategory } from '../../utils/traineeHelpers';
import {
  shuffleArray,
  partitionBalanced,
  createInitialLedger,
  execute7LayerCascade,
  initPhase3MergeState,
  getDynamicP1Threshold,
  estimatePhase3Comparisons,
  serializeSorterSession,
  hydrateSorterSession,
} from '../../utils/sorterEngine';
import { useSorterStore } from '../../stores/useSorterStore';
import { ConfirmModal } from '../modals/ConfirmModal';
import { SorterIntro, SorterPoolOption } from './sorter/SorterIntro';
import { Phase1Triage } from './sorter/Phase1Triage';
import { Phase2Swiss } from './sorter/Phase2Swiss';
import { Phase3Arena } from './sorter/Phase3Arena';
import { SorterResults } from './sorter/SorterResults';

export const SORTER_STORAGE_KEY = 'umamusume-top50-sorter-session';

interface SorterViewProps {
  trainees: Trainee[];
  mode: TerminologyMode;
  portraitLook?: PortraitLookMode;
  activeCount?: number;
  onApplyRoster: (sortedTrainees: Trainee[]) => void;
  onOpenQuiz?: () => void;
}

const createDefaultState = (trainees: Trainee[]): SorterState => {
  const initialLedger = createInitialLedger(trainees);
  const shuffledPool = shuffleArray(trainees);
  const groups = partitionBalanced(shuffledPool, 5, 4);

  return {
    phase: 1,
    ledger: initialLedger,
    p1_cycle: 1,
    p1_pool: shuffledPool,
    p1_qualifiers: [],
    p1_groups: groups,
    p1_idx: 0,
    p1_current_picks: [],
    p2_qualifiers: [],
    p2_round: 1,
    p2_groups: [],
    p2_idx: 0,
    p2_current_picks: { first: null, second: null },
    p3: {
      listQueue: [],
      nextLevelQueue: [],
      currentLeft: null,
      currentRight: null,
      leftIdx: 0,
      rightIdx: 0,
      mergedAccumulator: [],
      comparisonsDone: 0,
      totalComparisonsEstimate: estimatePhase3Comparisons(Math.min(15, trainees.length)),
    },
    tier1: [],
    tier2: [],
    tier3: [],
    tier4: [],
  };
};

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  );
}

export const SorterView: React.FC<SorterViewProps> = ({
  trainees,
  mode,
  portraitLook = 'race',
  activeCount = 0,
  onApplyRoster,
  onOpenQuiz,
}) => {
  const [poolFilter, setPoolFilter] = useState<SorterPoolOption>('all');
  const [includeNpcs, setIncludeNpcs] = useState<boolean>(true);
  const [includeHumans, setIncludeHumans] = useState<boolean>(false);

  const handleChangePoolFilter = (nextPool: SorterPoolOption) => {
    setPoolFilter(nextPool);
    setIncludeNpcs(nextPool === 'all');
  };

  const poolCounts = useMemo(() => {
    const playableCount = trainees.filter((t) => getTraineeCategory(t) === 'playable').length;
    const globalCount = trainees.filter(
      (t) => getTraineeCategory(t) === 'playable' && t.isReleasedGlobal
    ).length;
    const upcomingCount = trainees.filter((t) => getTraineeCategory(t) === 'upcoming').length;
    const npcCount = trainees.filter((t) => getTraineeCategory(t) === 'npc').length;
    const humanCount = trainees.filter((t) => getTraineeCategory(t) === 'human').length;

    return {
      all: playableCount + upcomingCount + (poolFilter === 'all' ? (includeNpcs ? npcCount : 0) : npcCount),
      jpPlayable: playableCount,
      globalOnly: globalCount,
      npc: npcCount,
      human: humanCount,
    };
  }, [trainees, poolFilter, includeNpcs]);

  const poolTrainees = useMemo(
    () =>
      trainees.filter((t) => {
        const cat = getTraineeCategory(t);
        if (cat === 'human') return includeHumans;
        if (cat === 'npc') return includeNpcs;
        if (poolFilter === 'all') {
          return cat === 'playable' || cat === 'upcoming';
        }
        if (poolFilter === 'jpPlayable') {
          return cat === 'playable';
        }
        if (poolFilter === 'globalOnly') {
          return cat === 'playable' && t.isReleasedGlobal === true;
        }
        return false;
      }),
    [trainees, poolFilter, includeNpcs, includeHumans]
  );

  const [state, setState] = useState<SorterState>(() => createDefaultState(poolTrainees));
  const [p3History, setP3History] = useState<Phase3MergeState[]>([]);
  const [isViewingIntro, setIsViewingIntro] = useState(true);
  const [hasSavedSession, setHasSavedSession] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showOverwriteModal, setShowOverwriteModal] = useState(false);
  const [pendingRosterToApply, setPendingRosterToApply] = useState<Trainee[] | null>(null);
  const isHydratedRef = useRef(false);

  // ----------------------------------------------------------------
  // 1. Initial Hydration: Re-hydrate ID-Only Session from loaded trainees
  // ----------------------------------------------------------------
  useEffect(() => {
    if (isHydratedRef.current || trainees.length === 0) return;

    try {
      const saved = localStorage.getItem(SORTER_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const hydrated = hydrateSorterSession(parsed, trainees);
        if (hydrated) {
          setState(hydrated.state);
          setP3History(hydrated.p3History);
          setHasSavedSession(true);
          useSorterStore.getState().setHasActiveSession(true);

          // Automatically upgrade legacy full-object saves to compact ID-only v2 payload
          if (parsed?.version !== 2) {
            try {
              const compact = serializeSorterSession(hydrated.state, hydrated.p3History);
              localStorage.setItem(SORTER_STORAGE_KEY, JSON.stringify(compact));
            } catch {
              // Ignore migration write failure; next auto-save will retry
            }
          }
        } else {
          localStorage.removeItem(SORTER_STORAGE_KEY);
          setHasSavedSession(false);
          useSorterStore.getState().setHasActiveSession(false);
        }
      }
    } catch (e) {
      console.error('Failed to restore sorter session from LocalStorage:', e);
      try {
        localStorage.removeItem(SORTER_STORAGE_KEY);
      } catch {
        // Ignore storage cleanup error
      }
      setHasSavedSession(false);
      useSorterStore.getState().setHasActiveSession(false);
    }

    isHydratedRef.current = true;
  }, [trainees]);

  // ----------------------------------------------------------------
  // 2. Auto-Save Lightweight ID-Only Session (< 15 KB) to LocalStorage
  // ----------------------------------------------------------------
  useEffect(() => {
    if (!isHydratedRef.current || isViewingIntro) return;

    const payload = JSON.stringify(serializeSorterSession(state, p3History));

    try {
      localStorage.setItem(SORTER_STORAGE_KEY, payload);
      setHasSavedSession(true);
      useSorterStore.getState().setHasActiveSession(true);
    } catch (e) {
      if (isQuotaExceededError(e)) {
        try {
          // Purge any oversized legacy entry and retry with the compact ID-only payload
          localStorage.removeItem(SORTER_STORAGE_KEY);
          localStorage.setItem(SORTER_STORAGE_KEY, payload);
          setHasSavedSession(true);
          useSorterStore.getState().setHasActiveSession(true);
        } catch (retryErr) {
          console.error('Failed to save sorter session after quota purge:', retryErr);
        }
      } else {
        console.error('Failed to save sorter session to LocalStorage:', e);
      }
    }
  }, [state, p3History, isViewingIntro]);

  // ----------------------------------------------------------------
  // SESSION CONTROLS
  // ----------------------------------------------------------------
  const handleStartFresh = () => {
    const freshState = createDefaultState(poolTrainees);
    try {
      localStorage.removeItem(SORTER_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setState(freshState);
    setP3History([]);
    setHasSavedSession(false);
    useSorterStore.getState().setHasActiveSession(false);
    setIsViewingIntro(false);
  };

  const handleContinueSession = () => {
    setIsViewingIntro(false);
  };

  const handleRequestReset = () => {
    setShowResetModal(true);
  };

  const executeReset = () => {
    try {
      localStorage.removeItem(SORTER_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setState(createDefaultState(poolTrainees));
    setP3History([]);
    setHasSavedSession(false);
    useSorterStore.getState().setHasActiveSession(false);
    setIsViewingIntro(true);
    setShowResetModal(false);
  };

  const handleApplyRosterAttempt = (selected50: Trainee[]) => {
    if (activeCount > 0) {
      setPendingRosterToApply(selected50);
      setShowOverwriteModal(true);
    } else {
      finalizeApply(selected50);
    }
  };

  const finalizeApply = (rosterToApply: Trainee[]) => {
    try {
      localStorage.removeItem(SORTER_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setHasSavedSession(false);
    useSorterStore.getState().setHasActiveSession(false);
    onApplyRoster(rosterToApply);
    setShowOverwriteModal(false);
    setPendingRosterToApply(null);
  };

  const getSessionSummaryText = () => {
    if (state.phase === 1) {
      return `Phase 1: Quick Instinct Picks (Pass ${state.p1_cycle}/3 • Group ${state.p1_idx + 1} of ${state.p1_groups.length})`;
    }
    if (state.phase === 2) {
      return `Phase 2: Group Showdowns (Round ${state.p2_round}/3 • Cluster ${state.p2_idx + 1} of ${state.p2_groups.length})`;
    }
    if (state.phase === 3) {
      return `Phase 3: Championship Duels (Duel ${state.p3.comparisonsDone + 1} of ~${state.p3.totalComparisonsEstimate})`;
    }
    if (state.phase === 'results') {
      return 'Results Review & Finalizing';
    }
    return 'Active Matchmaker In Progress';
  };

  // ----------------------------------------------------------------
  // PHASE 1 HANDLERS
  // ----------------------------------------------------------------
  const handleP1Toggle = (id: string) => {
    setState((prev) => {
      const current = [...prev.p1_current_picks];
      const idx = current.indexOf(id);
      const group = prev.p1_groups[prev.p1_idx] || [];
      const maxPicks = group.length >= 5 ? 3 : Math.max(1, Math.min(2, group.length));

      if (idx > -1) {
        current.splice(idx, 1);
      } else {
        if (current.length >= maxPicks) return prev;
        current.push(id);
      }
      return { ...prev, p1_current_picks: current };
    });
  };

  const handleP1ConfirmGroup = () => {
    setState((prev) => {
      const updatedLedger = { ...prev.ledger };
      const newQualifiers = [...prev.p1_qualifiers];
      const poolSize = Object.keys(updatedLedger).length;
      const qualifierTarget = getDynamicP1Threshold(poolSize);

      prev.p1_current_picks.forEach((id, tapIdx) => {
        if (updatedLedger[id]) {
          updatedLedger[id].p1_qualified = true;
          updatedLedger[id].p1_cycle = prev.p1_cycle;
          updatedLedger[id].p1_local_rank = tapIdx + 1;
          updatedLedger[id].status = `P2 Qualifier (C${prev.p1_cycle})`;
          newQualifiers.push(updatedLedger[id].trainee);
        }
      });

      const nextIdx = prev.p1_idx + 1;

      if (nextIdx < prev.p1_groups.length) {
        return {
          ...prev,
          ledger: updatedLedger,
          p1_qualifiers: newQualifiers,
          p1_idx: nextIdx,
          p1_current_picks: [],
        };
      }

      const unpicked = Object.values(updatedLedger)
        .filter((entry) => !entry.p1_qualified)
        .map((entry) => entry.trainee);

      if (newQualifiers.length >= qualifierTarget || unpicked.length === 0) {
        return startPhase2(prev, newQualifiers, updatedLedger);
      }

      if (prev.p1_cycle === 1) {
        const nextPool = shuffleArray(unpicked);
        return {
          ...prev,
          ledger: updatedLedger,
          p1_cycle: 2,
          p1_pool: nextPool,
          p1_qualifiers: newQualifiers,
          p1_groups: partitionBalanced(nextPool, 5, 4),
          p1_idx: 0,
          p1_current_picks: [],
        };
      }

      if (prev.p1_cycle === 2) {
        const nextPool = shuffleArray(unpicked);
        return {
          ...prev,
          ledger: updatedLedger,
          p1_cycle: 3,
          p1_pool: nextPool,
          p1_qualifiers: newQualifiers,
          p1_groups: partitionBalanced(nextPool, 5, 4),
          p1_idx: 0,
          p1_current_picks: [],
        };
      }

      const deficit = Math.max(0, qualifierTarget - newQualifiers.length);
      const autoFills = shuffleArray(unpicked).slice(0, deficit);
      autoFills.forEach((t) => {
        updatedLedger[t.id].p1_qualified = true;
        updatedLedger[t.id].p1_cycle = 4;
        updatedLedger[t.id].p1_local_rank = 99;
        newQualifiers.push(t);
      });

      return startPhase2(prev, newQualifiers, updatedLedger);
    });
  };

  // ----------------------------------------------------------------
  // PHASE 2 HANDLERS
  // ----------------------------------------------------------------
  function startPhase2(
    prevState: SorterState,
    qualifiers: Trainee[],
    ledger: Record<string, TraineeLedgerEntry>
  ): SorterState {
    if (qualifiers.length <= 1) {
      return {
        ...prevState,
        phase: 'results',
        ledger,
        tier1: qualifiers.slice(0, 5),
        tier2: [],
        tier3: [],
        tier4: [],
      };
    }

    const shuffled = shuffleArray(qualifiers);
    const groups = partitionBalanced(shuffled, 3, 4);

    return {
      ...prevState,
      phase: 2,
      ledger,
      p2_qualifiers: qualifiers,
      p2_round: 1,
      p2_groups: groups,
      p2_idx: 0,
      p2_current_picks: { first: null, second: null },
    };
  }

  const handleP2Pick = (id: string) => {
    setState((prev) => {
      const picks = { ...prev.p2_current_picks };
      if (picks.first === id) picks.first = null;
      else if (picks.second === id) picks.second = null;
      else if (!picks.first) picks.first = id;
      else if (!picks.second) picks.second = id;
      return { ...prev, p2_current_picks: picks };
    });
  };

  const handleP2ConfirmCluster = () => {
    setState((prev) => {
      const updatedLedger = { ...prev.ledger };
      const { first, second } = prev.p2_current_picks;
      const r = prev.p2_round;
      const currentGroup = prev.p2_groups[prev.p2_idx] || [];

      currentGroup.forEach((t) => {
        const opps = currentGroup.filter((o) => o.id !== t.id).map((o) => o.id);
        updatedLedger[t.id].opponents.push(...opps);
      });

      if (first && updatedLedger[first]) {
        if (r === 1) updatedLedger[first].p2_r1 += 2;
        else if (r === 2) updatedLedger[first].p2_r2 += 2;
        else if (r === 3) updatedLedger[first].p2_r3 += 2;
      }
      if (second && updatedLedger[second]) {
        if (r === 1) updatedLedger[second].p2_r1 += 1;
        else if (r === 2) updatedLedger[second].p2_r2 += 1;
        else if (r === 3) updatedLedger[second].p2_r3 += 1;
      }

      prev.p2_qualifiers.forEach((t) => {
        const d = updatedLedger[t.id];
        d.p2_total = d.p2_r1 + d.p2_r2 + d.p2_r3;
        d.peak = Math.max(d.p2_r1, d.p2_r2, d.p2_r3);
      });

      const nextClusterIdx = prev.p2_idx + 1;

      if (nextClusterIdx < prev.p2_groups.length) {
        return {
          ...prev,
          ledger: updatedLedger,
          p2_idx: nextClusterIdx,
          p2_current_picks: { first: null, second: null },
        };
      }

      if (prev.p2_round < 3) {
        const nextShuffled = shuffleArray(prev.p2_qualifiers);
        return {
          ...prev,
          ledger: updatedLedger,
          p2_round: prev.p2_round + 1,
          p2_groups: partitionBalanced(nextShuffled, 3, 4),
          p2_idx: 0,
          p2_current_picks: { first: null, second: null },
        };
      }

      const ranked = execute7LayerCascade(prev.p2_qualifiers, updatedLedger);
      const top15 = ranked.slice(0, 15);
      const tier3 = ranked.slice(15, 30);
      const tier4 = ranked.slice(30, 50);

      if (top15.length <= 1) {
        return {
          ...prev,
          phase: 'results',
          ledger: updatedLedger,
          tier1: top15,
          tier2: [],
          tier3,
          tier4,
        };
      }

      const phase3State = initPhase3MergeState(top15);

      return {
        ...prev,
        phase: 3,
        ledger: updatedLedger,
        tier3,
        tier4,
        p3: phase3State,
      };
    });
  };

  // ----------------------------------------------------------------
  // PHASE 3 MERGE DUEL HANDLERS
  // ----------------------------------------------------------------
  const handleP3Choice = (choice: 'LEFT' | 'RIGHT' | 'TIE') => {
    setState((prev) => {
      setP3History((h) => [...h, JSON.parse(JSON.stringify(prev.p3))]);

      const p3: Phase3MergeState = {
        ...prev.p3,
        listQueue: prev.p3.listQueue.map((list) => [...list]),
        nextLevelQueue: prev.p3.nextLevelQueue.map((list) => [...list]),
        currentLeft: prev.p3.currentLeft ? [...prev.p3.currentLeft] : null,
        currentRight: prev.p3.currentRight ? [...prev.p3.currentRight] : null,
        mergedAccumulator: [...prev.p3.mergedAccumulator],
        comparisonsDone: prev.p3.comparisonsDone + 1,
      };

      if (!p3.currentLeft || !p3.currentRight) return prev;

      const leftItem = p3.currentLeft[p3.leftIdx];
      const rightItem = p3.currentRight[p3.rightIdx];

      if (choice === 'LEFT') {
        p3.mergedAccumulator.push(leftItem);
        p3.leftIdx++;
      } else if (choice === 'RIGHT') {
        p3.mergedAccumulator.push(rightItem);
        p3.rightIdx++;
      } else if (choice === 'TIE') {
        p3.mergedAccumulator.push(leftItem, rightItem);
        p3.leftIdx++;
        p3.rightIdx++;
      }

      const leftExhausted = p3.leftIdx >= p3.currentLeft.length;
      const rightExhausted = p3.rightIdx >= p3.currentRight.length;

      if (leftExhausted || rightExhausted) {
        if (!leftExhausted) {
          p3.mergedAccumulator.push(...p3.currentLeft.slice(p3.leftIdx));
        }
        if (!rightExhausted) {
          p3.mergedAccumulator.push(...p3.currentRight.slice(p3.rightIdx));
        }

        p3.nextLevelQueue.push(p3.mergedAccumulator);
        p3.currentLeft = null;
        p3.currentRight = null;
        p3.leftIdx = 0;
        p3.rightIdx = 0;
        p3.mergedAccumulator = [];

        while (p3.currentLeft === null) {
          if (p3.listQueue.length === 0) {
            p3.listQueue = p3.nextLevelQueue;
            p3.nextLevelQueue = [];
          }

          if (p3.listQueue.length === 1 && p3.nextLevelQueue.length === 0) {
            const sorted15 = p3.listQueue[0];
            return {
              ...prev,
              phase: 'results',
              tier1: sorted15.slice(0, 5),
              tier2: sorted15.slice(5, 15),
            };
          }

          if (p3.listQueue.length === 1) {
            p3.nextLevelQueue.push(p3.listQueue.shift()!);
            continue;
          }

          p3.currentLeft = p3.listQueue.shift()!;
          p3.currentRight = p3.listQueue.shift()!;
          p3.leftIdx = 0;
          p3.rightIdx = 0;
          p3.mergedAccumulator = [];
        }
      }

      return { ...prev, p3 };
    });
  };

  const handleP3Undo = () => {
    if (p3History.length === 0) return;
    const last = p3History[p3History.length - 1];
    setP3History((h) => h.slice(0, -1));
    setState((prev) => ({ ...prev, p3: last }));
  };

  return (
    <div className="max-w-6xl w-full mx-auto space-y-6">
      {/* 1. Intro View */}
      {isViewingIntro && (
        <SorterIntro
          totalTrainees={poolTrainees.length}
          poolFilter={poolFilter}
          onChangePoolFilter={handleChangePoolFilter}
          includeNpcs={includeNpcs}
          onToggleIncludeNpcs={() => setIncludeNpcs((prev) => !prev)}
          includeHumans={includeHumans}
          onToggleIncludeHumans={() => setIncludeHumans((prev) => !prev)}
          poolCounts={poolCounts}
          hasActiveSession={hasSavedSession}
          activeSessionSummary={getSessionSummaryText()}
          rankedCount={activeCount}
          onStart={handleStartFresh}
          onContinue={handleContinueSession}
          onStartOver={handleRequestReset}
          onOpenQuiz={onOpenQuiz}
        />
      )}

      {/* 2. Active Matchmaker Views */}
      {!isViewingIntro && (
        <>
          {/* Top Status & Exit Bar */}
          <div className="glass-section flex items-center justify-between p-3 rounded-2xl border text-xs">
            <div className="flex items-center gap-2 text-slate-400 light:text-slate-600">
              <span className="w-2 h-2 rounded-full bg-emerald-400 light:bg-emerald-500 animate-pulse" />
              <span>
                Session auto-saved •{' '}
                {state.phase === 1 && 'Phase 1: Quick Instinct Picks'}
                {state.phase === 2 && `Phase 2: Group Showdowns (Round ${state.p2_round}/3)`}
                {state.phase === 3 && 'Phase 3: Championship Duels'}
                {state.phase === 'results' && 'Results Review'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleRequestReset}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-rose-950/40 light:bg-slate-100 light:hover:bg-rose-50 border border-slate-800 hover:border-rose-500/40 light:border-slate-200 light:hover:border-rose-300 text-slate-400 hover:text-rose-300 light:text-slate-600 light:hover:text-rose-700 font-bold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset & Exit</span>
            </button>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {/* Phase 1 View */}
            {state.phase === 1 && (
              <motion.div
                key={`p1-${state.p1_cycle}-${state.p1_idx}`}
                initial={{ opacity: 0, x: 22, scale: 0.985 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  scale: 1,
                  transition: { duration: 0.23, ease: [0.22, 1, 0.36, 1] },
                }}
                exit={{
                  opacity: 0,
                  x: -16,
                  transition: { duration: 0.14, ease: 'easeIn' },
                }}
              >
                <Phase1Triage
                  group={state.p1_groups[state.p1_idx] || []}
                  currentPicks={state.p1_current_picks}
                  cycle={state.p1_cycle}
                  groupIdx={state.p1_idx}
                  totalGroups={state.p1_groups.length}
                  totalQualified={state.p1_qualifiers.length}
                  targetThreshold={getDynamicP1Threshold(Object.keys(state.ledger).length)}
                  mode={mode}
                  portraitLook={portraitLook}
                  onTogglePick={handleP1Toggle}
                  onConfirmGroup={handleP1ConfirmGroup}
                />
              </motion.div>
            )}

            {/* Phase 2 View */}
            {state.phase === 2 && (
              <motion.div
                key={`p2-${state.p2_round}-${state.p2_idx}`}
                initial={{ opacity: 0, x: 22, scale: 0.985 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  scale: 1,
                  transition: { duration: 0.23, ease: [0.22, 1, 0.36, 1] },
                }}
                exit={{
                  opacity: 0,
                  x: -16,
                  transition: { duration: 0.14, ease: 'easeIn' },
                }}
              >
                <Phase2Swiss
                  group={state.p2_groups[state.p2_idx] || []}
                  currentPicks={state.p2_current_picks}
                  round={state.p2_round}
                  clusterIdx={state.p2_idx}
                  totalClusters={state.p2_groups.length}
                  totalQualifiers={state.p2_qualifiers.length}
                  mode={mode}
                  portraitLook={portraitLook}
                  onPick={handleP2Pick}
                  onConfirmCluster={handleP2ConfirmCluster}
                />
              </motion.div>
            )}

            {/* Phase 3 View */}
            {state.phase === 3 && state.p3.currentLeft && state.p3.currentRight && (
              <motion.div
                key={`p3-${state.p3.comparisonsDone}`}
                initial={{ opacity: 0, x: 22, scale: 0.985 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  scale: 1,
                  transition: { duration: 0.23, ease: [0.22, 1, 0.36, 1] },
                }}
                exit={{
                  opacity: 0,
                  x: -16,
                  transition: { duration: 0.14, ease: 'easeIn' },
                }}
              >
                <Phase3Arena
                  left={state.p3.currentLeft[state.p3.leftIdx]}
                  right={state.p3.currentRight[state.p3.rightIdx]}
                  comparisonsDone={state.p3.comparisonsDone}
                  totalEstimate={state.p3.totalComparisonsEstimate}
                  mode={mode}
                  portraitLook={portraitLook}
                  onChoose={handleP3Choice}
                  onUndo={handleP3Undo}
                  canUndo={p3History.length > 0}
                />
              </motion.div>
            )}

            {/* Results View */}
            {state.phase === 'results' && (
              <motion.div
                key="sorter-results"
                initial={{ opacity: 0, y: 14, scale: 0.985 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                }}
                exit={{
                  opacity: 0,
                  transition: { duration: 0.14 },
                }}
              >
                <SorterResults
                  tier1={state.tier1}
                  tier2={state.tier2}
                  tier3={state.tier3}
                  tier4={state.tier4}
                  mode={mode}
                  onApplyToRoster={handleApplyRosterAttempt}
                  onRestart={handleRequestReset}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      {/* 1. Modal: Reset / Discard In-Progress Run or Results */}
      <ConfirmModal
        isOpen={showResetModal}
        title={
          state.phase === 'results'
            ? 'Discard Results & Run Sorter Again?'
            : 'Start Over & Discard Progress?'
        }
        description={
          state.phase === 'results'
            ? 'Are you sure you want to run the sorter again? Your Top 50 crowned oshis will be discarded and you will return to the setup screen.'
            : 'Are you sure you want to abandon the current tournament? Your active matchmaker session and all unapplied rankings will be permanently reset.'
        }
        confirmLabel={state.phase === 'results' ? 'Yes, Run Again' : 'Yes, Start Over'}
        cancelLabel={state.phase === 'results' ? 'Cancel & Keep Results' : 'Cancel & Keep Session'}
        variant="warning"
        onConfirm={executeReset}
        onClose={() => setShowResetModal(false)}
      />

      {/* 2. Modal: Overwrite Non-Empty Active Roster */}
      <ConfirmModal
        isOpen={showOverwriteModal}
        title="Overwrite Existing Top 50 Roster?"
        description={`You currently have ${activeCount} trainee${activeCount > 1 ? 's' : ''} assigned in your Top 50 list. Applying this oshi ranking will replace your existing oshi roster. Do you want to proceed?`}
        confirmLabel="Yes, Overwrite Roster"
        cancelLabel="Cancel & Review List"
        variant="warning"
        onConfirm={() => {
          if (pendingRosterToApply) {
            finalizeApply(pendingRosterToApply);
          }
        }}
        onClose={() => {
          setShowOverwriteModal(false);
          setPendingRosterToApply(null);
        }}
      />
    </div>
  );
};