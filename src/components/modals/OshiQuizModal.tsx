'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Timer,
  Flame,
  Trophy,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Sparkles,
  Palette,
  Quote,
  HelpCircle,
  Lock,
  ClipboardCopy,
  Check,
  ShieldAlert,
  Crown,
  ChevronLeft,
} from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../types/trainee';
import { OshiSlot } from '../../utils/calculator';
import {
  QuizCategory,
  QuizLeagueId,
  QuizLeagueBestMap,
  QuizQuestion,
  QUIZ_CATEGORIES,
  QUIZ_CATEGORY_ORDER,
  QUIZ_LEAGUES,
  QUIZ_LEAGUE_ORDER,
  buildLeaguePool,
  computeSpeedQuestionPoints,
  generateQuizSession,
  getLeagueVerdict,
  loadLeaguePersonalBests,
  loadSecretBossUnlocked,
  recordLeaguePersonalBest,
  saveSecretBossUnlocked,
  updateQuizCategoryStats,
} from '../../utils/quizGenerator';
import { TraineePortrait } from '../common/TraineePortrait';
import { ModalShell } from './ModalShell';

interface OshiQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  slots: OshiSlot[];
  trainees: Trainee[];
  mode?: TerminologyMode;
  portraitLook?: PortraitLookMode;
  customPool?: Trainee[];
  isFreePlay?: boolean;
  customPoolTitle?: string;
}

type ExamScreen = 'lobby' | 'active' | 'results';

interface AnswerRecord {
  questionId: string;
  target: Trainee;
  category: QuizCategory;
  correct: boolean;
  timedOut: boolean;
  selectedId: string | null;
  pointsEarned: number;
  timeRemaining: number;
}

const QUESTION_DURATION_SEC = 30;

export const OshiQuizModal: React.FC<OshiQuizModalProps> = ({
  isOpen,
  onClose,
  slots,
  trainees,
  mode = 'global',
  portraitLook = 'race',
  customPool,
  isFreePlay = false,
  customPoolTitle,
}) => {
  // 100% Unconditional Hooks at Top of Component
  const [screen, setScreen] = useState<ExamScreen>('lobby');
  const [selectedLeague, setSelectedLeague] = useState<QuizLeagueId>('graded');
  const [enabledCategories, setEnabledCategories] = useState<QuizCategory[]>([
    ...QUIZ_CATEGORY_ORDER,
  ]);
  const [secretUnlocked, setSecretUnlocked] = useState<boolean>(false);
  const [digitanTapCount, setDigitanTapCount] = useState<number>(0);
  const [unlockToast, setUnlockToast] = useState<string | null>(null);
  const [leaguePBs, setLeaguePBs] = useState<QuizLeagueBestMap>({});

  // Active exam state
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [timedOutCurrent, setTimedOutCurrent] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(QUESTION_DURATION_SEC);
  const [totalScore, setTotalScore] = useState<number>(0);
  const [lastPointsEarned, setLastPointsEarned] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [brokenStreakFrom, setBrokenStreakFrom] = useState<number>(0);

  // Results state
  const [isNewBest, setIsNewBest] = useState<boolean>(false);
  const [justUnlockedSecretBoss, setJustUnlockedSecretBoss] = useState<boolean>(false);
  const [copiedResult, setCopiedResult] = useState<boolean>(false);

  const questionStartMsRef = useRef<number>(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const streakRef = useRef<number>(0);
  streakRef.current = streak;

  const rankedTrainees = useMemo(
    () =>
      slots
        .filter((s): s is { rank: number; trainee: Trainee } => s.trainee !== null)
        .sort((a, b) => a.rank - b.rank)
        .map((s) => s.trainee),
    [slots]
  );

  const effectiveBasePool = useMemo(() => {
    if (customPool && customPool.length > 0) return customPool;
    return rankedTrainees;
  }, [customPool, rankedTrainees]);

  const poolCount = effectiveBasePool.length;
  const getName = useCallback(
    (t: Trainee) => (mode === 'jp' ? t.nameJp || t.nameEn : t.nameEn),
    [mode]
  );

  const isLeagueEligible = useCallback(
    (leagueId: QuizLeagueId): boolean => {
      const league = QUIZ_LEAGUES[leagueId];
      if (league.id === 'john_umamusume') {
        return secretUnlocked && trainees.length >= 4;
      }
      if (isFreePlay || (customPool && customPool.length > 0)) {
        // In Free Play / custom pools, allow any league whose pool size can be backed (min 4)
        return poolCount >= Math.min(league.minRankedRequired, Math.max(4, poolCount)) && poolCount >= 4;
      }
      return poolCount >= league.minRankedRequired;
    },
    [secretUnlocked, trainees.length, isFreePlay, customPool, poolCount]
  );

  const triggerUnlockToast = useCallback((message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setUnlockToast(message);
    toastTimerRef.current = setTimeout(() => {
      setUnlockToast(null);
      toastTimerRef.current = null;
    }, 4200);
  }, []);

  // Load persisted state cleanly whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setScreen('lobby');
    setSecretUnlocked(loadSecretBossUnlocked());
    setLeaguePBs(loadLeaguePersonalBests());
    setDigitanTapCount(0);
    setUnlockToast(null);
    setCopiedResult(false);
    setJustUnlockedSecretBoss(false);

    // Pick highest eligible standard league up to Graded as comfortable default
    if (poolCount >= 15 || ((isFreePlay || Boolean(customPool?.length)) && poolCount >= 4)) {
      setSelectedLeague('graded');
    } else if (poolCount >= 5) {
      setSelectedLeague('open');
    } else {
      setSelectedLeague('open');
    }
  }, [isOpen, poolCount, isFreePlay, customPool]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const currentQuestion = questions[currentIdx] || null;
  const activeLeagueMeta = QUIZ_LEAGUES[selectedLeague];
  const hasAnsweredCurrent = selectedOptionId !== null || timedOutCurrent;

  const finishExam = useCallback(
    (finalAnswers: AnswerRecord[], finalScore: number) => {
      setScreen('results');

      const correctCount = finalAnswers.filter((a) => a.correct).length;
      const totalQ = finalAnswers.length || activeLeagueMeta.questionCount;
      const verdict = getLeagueVerdict(selectedLeague, correctCount, totalQ);

      const { bestMap, isNewBest: beat } = recordLeaguePersonalBest(
        selectedLeague,
        correctCount,
        totalQ,
        finalScore
      );
      setLeaguePBs(bestMap);
      setIsNewBest(beat);

      updateQuizCategoryStats(
        finalAnswers.map((a) => ({ category: a.category, correct: a.correct }))
      );

      if (verdict.unlockedSecretBoss && !loadSecretBossUnlocked()) {
        saveSecretBossUnlocked(true);
        setSecretUnlocked(true);
        setJustUnlockedSecretBoss(true);
        triggerUnlockToast('Secret Boss Unlocked: John Umamusume!');
      } else if (verdict.unlockedSecretBoss) {
        setSecretUnlocked(true);
      }
    },
    [activeLeagueMeta.questionCount, selectedLeague, triggerUnlockToast]
  );

  // 50ms precision 30.0s countdown timer while actively answering
  useEffect(() => {
    if (!isOpen || screen !== 'active' || !currentQuestion || hasAnsweredCurrent) return;

    questionStartMsRef.current = Date.now();
    const intervalId = setInterval(() => {
      const elapsedSec = (Date.now() - questionStartMsRef.current) / 1000;
      const remaining = Math.max(0, QUESTION_DURATION_SEC - elapsedSec);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(intervalId);
        const prevStreak = streakRef.current;
        setTimedOutCurrent(true);
        setLastPointsEarned(0);
        setBrokenStreakFrom(prevStreak >= 2 ? prevStreak : 0);
        setStreak(0);
        setAnswers((prev) => {
          if (prev.some((a) => a.questionId === currentQuestion.id)) return prev;
          return [
            ...prev,
            {
              questionId: currentQuestion.id,
              target: currentQuestion.target,
              category: currentQuestion.category,
              correct: false,
              timedOut: true,
              selectedId: null,
              pointsEarned: 0,
              timeRemaining: 0,
            },
          ];
        });
      }
    }, 50);

    return () => clearInterval(intervalId);
  }, [isOpen, screen, currentQuestion, hasAnsweredCurrent]);

  const startExam = useCallback(
    (leagueOverride?: QuizLeagueId) => {
      const targetLeague = leagueOverride || selectedLeague;
      const leagueMeta = QUIZ_LEAGUES[targetLeague];
      const { pool, rankByTraineeId } = buildLeaguePool(
        targetLeague,
        slots,
        trainees,
        customPool
      );
      const generated = generateQuizSession(
        pool,
        leagueMeta.questionCount,
        enabledCategories,
        trainees,
        mode,
        rankByTraineeId
      );
      if (generated.length === 0) return;

      setSelectedLeague(targetLeague);
      setQuestions(generated);
      setCurrentIdx(0);
      setAnswers([]);
      setSelectedOptionId(null);
      setTimedOutCurrent(false);
      setTimeLeft(QUESTION_DURATION_SEC);
      setTotalScore(0);
      setLastPointsEarned(0);
      setStreak(0);
      setMaxStreak(0);
      setBrokenStreakFrom(0);
      setIsNewBest(false);
      setJustUnlockedSecretBoss(false);
      setCopiedResult(false);
      setScreen('active');
    },
    [selectedLeague, slots, trainees, customPool, enabledCategories, mode]
  );

  const handleSelectOption = useCallback(
    (option: Trainee) => {
      if (!currentQuestion || hasAnsweredCurrent) return;

      const elapsedSec = (Date.now() - questionStartMsRef.current) / 1000;
      const frozenTimeLeft = Math.max(0, Math.min(QUESTION_DURATION_SEC, QUESTION_DURATION_SEC - elapsedSec));
      setTimeLeft(frozenTimeLeft);
      setSelectedOptionId(option.id);

      const isCorrect = option.id === currentQuestion.target.id;
      const prevStreak = streakRef.current;
      const earned = computeSpeedQuestionPoints(
        frozenTimeLeft,
        activeLeagueMeta.multiplier,
        prevStreak,
        isCorrect
      );

      const nextScore = totalScore + earned;
      setLastPointsEarned(earned);
      setTotalScore(nextScore);

      if (isCorrect) {
        const nextStreak = prevStreak + 1;
        setStreak(nextStreak);
        setMaxStreak((prev) => Math.max(prev, nextStreak));
        setBrokenStreakFrom(0);
      } else {
        setBrokenStreakFrom(prevStreak >= 2 ? prevStreak : 0);
        setStreak(0);
      }

      const record: AnswerRecord = {
        questionId: currentQuestion.id,
        target: currentQuestion.target,
        category: currentQuestion.category,
        correct: isCorrect,
        timedOut: false,
        selectedId: option.id,
        pointsEarned: earned,
        timeRemaining: frozenTimeLeft,
      };
      setAnswers((prev) => [...prev, record]);
    },
    [currentQuestion, hasAnsweredCurrent, activeLeagueMeta.multiplier, totalScore]
  );

  const handleNextQuestion = useCallback(() => {
    if (!hasAnsweredCurrent) return;
    if (currentIdx + 1 >= questions.length) {
      finishExam(answers, totalScore);
      return;
    }
    setCurrentIdx((idx) => idx + 1);
    setSelectedOptionId(null);
    setTimedOutCurrent(false);
    setTimeLeft(QUESTION_DURATION_SEC);
    setLastPointsEarned(0);
    setBrokenStreakFrom(0);
  }, [hasAnsweredCurrent, currentIdx, questions.length, finishExam, answers, totalScore]);

  // Keyboard shortcuts: Escape closes, Enter / ArrowRight advances after reveal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (
        screen === 'active' &&
        hasAnsweredCurrent &&
        (e.key === 'Enter' || e.key === 'ArrowRight')
      ) {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, screen, hasAnsweredCurrent, handleNextQuestion]);

  const handleToggleCategory = (cat: QuizCategory) => {
    setEnabledCategories((prev) => {
      if (prev.includes(cat)) {
        if (prev.length <= 1) return prev; // Keep at least 1 category selected
        return prev.filter((c) => c !== cat);
      }
      return [...prev, cat];
    });
  };

  const handleSelectAllCategories = () => {
    setEnabledCategories([...QUIZ_CATEGORY_ORDER]);
  };

  const handleTapDigitanLobby = () => {
    if (secretUnlocked) {
      triggerUnlockToast('Secret Boss ready: John Umamusume awaits below!');
      return;
    }
    const nextTap = digitanTapCount + 1;
    setDigitanTapCount(nextTap);
    if (nextTap >= 5) {
      saveSecretBossUnlocked(true);
      setSecretUnlocked(true);
      setSelectedLeague('john_umamusume');
      triggerUnlockToast('Secret Boss Unlocked: John Umamusume!');
    }
  };

  // Live Agnes Digital cheer corner message & avatar
  const digitanFeedback = useMemo(() => {
    if (screen !== 'active' || !currentQuestion) {
      return {
        chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
        bubble: 'Choose wisely, Trainer-san! Speed + accuracy builds your exam multiplier!',
        toneCls:
          'border-pink-400/30 light:border-pink-200 bg-slate-900/75 light:bg-pink-50/70 text-slate-200 light:text-slate-700',
      };
    }

    if (!hasAnsweredCurrent) {
      const eliminatedNow = timeLeft <= 10 ? 2 : timeLeft <= 20 ? 1 : 0;
      if (streak >= 5) {
        return {
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          bubble: `${streak}x ULTRA STREAK!! Keep answering fast—my fanbook pen is literally on fire!!`,
          toneCls:
            'border-amber-400/50 light:border-amber-300 bg-amber-500/15 light:bg-amber-50 text-amber-100 light:text-amber-900',
        };
      }
      if (streak >= 3) {
        return {
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          bubble: `${streak}x Combo rolling!! Lock in quick for maximum speed bonus~!`,
          toneCls:
            'border-pink-400/45 light:border-pink-300 bg-pink-500/15 light:bg-pink-50 text-pink-100 light:text-pink-900',
        };
      }
      if (eliminatedNow === 2) {
        return {
          chibiSrc: '/chibis/AgnesDigitalChibi1.png',
          bubble: `20s elapsed—2 decoys eliminated! It's a 50/50 sprint now, Trainer-san!!`,
          toneCls:
            'border-rose-400/45 light:border-rose-300 bg-rose-500/15 light:bg-rose-50 text-rose-100 light:text-rose-900',
        };
      }
      if (eliminatedNow === 1) {
        return {
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          bubble: `10s check: 1 decoy eliminated! Narrowing the field for you~!`,
          toneCls:
            'border-amber-400/40 light:border-amber-300 bg-amber-500/10 light:bg-amber-50 text-amber-100 light:text-amber-900',
        };
      }
      return {
        chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
        bubble: `Quick! Answer early for up to ${Math.round(
          1000 * activeLeagueMeta.multiplier + streak * 50
        ).toLocaleString()} pts!`,
        toneCls:
          'border-cyan-400/35 light:border-cyan-200 bg-slate-900/75 light:bg-cyan-50/70 text-cyan-100 light:text-cyan-900',
      };
    }

    const latestAns = answers[answers.length - 1];
    if (latestAns?.correct) {
      if (streak >= 5) {
        return {
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          bubble: `${streak}x TRANSCENDENT STREAK!! UOOOOOHHHH!! PURE UMAMUSUME DEVOTION!! (+${lastPointsEarned} pts)`,
          toneCls:
            'border-amber-400/60 light:border-amber-300 bg-amber-500/20 light:bg-amber-50 text-amber-100 light:text-amber-900',
        };
      }
      if (streak >= 3) {
        return {
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          bubble: `${streak}x Hot Streak!! Your lore recall is glowing like a G1 spotlight! (+${lastPointsEarned} pts)`,
          toneCls:
            'border-emerald-400/50 light:border-emerald-300 bg-emerald-500/15 light:bg-emerald-50 text-emerald-100 light:text-emerald-900',
        };
      }
      if (streak === 2) {
        return {
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          bubble: `2x Combo!! Double direct hit—keep building momentum! (+${lastPointsEarned} pts)`,
          toneCls:
            'border-emerald-400/45 light:border-emerald-300 bg-emerald-500/15 light:bg-emerald-50 text-emerald-100 light:text-emerald-900',
        };
      }
      return {
        chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
        bubble: `Spot on!! +${lastPointsEarned} Exam Points locked in!`,
        toneCls:
          'border-emerald-400/45 light:border-emerald-300 bg-emerald-500/15 light:bg-emerald-50 text-emerald-100 light:text-emerald-900',
      };
    }

    if (brokenStreakFrom >= 2) {
      return {
        chibiSrc: '/chibis/AgnesDigitalChibi1.png',
        bubble: timedOutCurrent
          ? `GASP!! Time expired and shattered your ${brokenStreakFrom}x streak!! NOOOO!!`
          : `GASP!! Your ${brokenStreakFrom}x streak just exploded!! Quick, check the lore below!!`,
        toneCls:
          'border-rose-400/55 light:border-rose-300 bg-rose-500/20 light:bg-rose-50 text-rose-100 light:text-rose-900',
      };
    }

    return {
      chibiSrc: '/chibis/AgnesDigitalChibi1.png',
      bubble: timedOutCurrent
        ? `Time's up! The buzzer got us — memorize this clue for the rematch!`
        : `Oof!! Close call, Trainer-san — remember this lore note for next time!`,
      toneCls:
        'border-rose-400/45 light:border-rose-300 bg-rose-500/15 light:bg-rose-50 text-rose-100 light:text-rose-900',
    };
  }, [
    screen,
    currentQuestion,
    hasAnsweredCurrent,
    timeLeft,
    streak,
    activeLeagueMeta.multiplier,
    answers,
    lastPointsEarned,
    brokenStreakFrom,
    timedOutCurrent,
  ]);

  const correctCount = answers.filter((a) => a.correct).length;
  const totalQCount = questions.length || activeLeagueMeta.questionCount;
  const accuracyPct = totalQCount > 0 ? Math.round((correctCount / totalQCount) * 100) : 0;
  const resultsVerdict = getLeagueVerdict(selectedLeague, correctCount, totalQCount);

  const handleCopyResult = async () => {
    const scopeLine = isFreePlay
      ? customPoolTitle || 'Free Play Pool'
      : activeLeagueMeta.poolLabel;
    const summaryText = [
      `Agnes Digital's Oshi Certification Exam — ${activeLeagueMeta.name} (${scopeLine})`,
      `Verdict Rank: ${resultsVerdict.rank} — ${resultsVerdict.title}`,
      `Mastery: ${correctCount}/${totalQCount} (${accuracyPct}%) | Score: ${totalScore.toLocaleString()} pts | Max Streak: ${maxStreak}`,
      `Digitan says: "${resultsVerdict.reaction}"`,
    ].join('\n');

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
      }
      setCopiedResult(true);
      setTimeout(() => setCopiedResult(false), 2000);
    } catch {
      setCopiedResult(true);
      setTimeout(() => setCopiedResult(false), 2000);
    }
  };

  const livePotentialPoints = computeSpeedQuestionPoints(
    timeLeft,
    activeLeagueMeta.multiplier,
    streak,
    true
  );

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="oshi-quiz-modal-title"
      backdropClassName="bg-black/60 light:bg-slate-900/35 backdrop-blur-md p-2.5 sm:p-4 select-none"
      panelClassName="glass-modal relative w-full max-w-3xl h-[650px] max-h-[92vh] border rounded-3xl overflow-hidden flex flex-col my-auto text-slate-100 light:text-slate-900"
    >
      {/* Top Pinned Modal Header */}
      <div className="px-4 sm:px-5 py-3 border-b border-white/10 light:border-slate-200 bg-white/[0.03] light:bg-slate-50/90 flex items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {screen === 'lobby' ? (
            <button
              type="button"
              onClick={handleTapDigitanLobby}
              title={
                secretUnlocked
                  ? 'Secret Boss Unlocked!'
                  : digitanTapCount > 0
                    ? `Keep tapping Digitan (${digitanTapCount}/5)...`
                    : 'Agnes Digital'
              }
              className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-pink-500/25 via-rose-500/25 to-amber-500/25 light:from-pink-100 light:via-rose-100 light:to-amber-100 border border-pink-400/45 light:border-pink-300 overflow-hidden shrink-0 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
            >
              <img
                src="/chibis/AgnesDigitalChibi1-2.png"
                alt="Agnes Digital Chibi"
                className="w-full h-full object-contain"
              />
              {!secretUnlocked && digitanTapCount > 0 && digitanTapCount < 5 && (
                <span className="absolute -bottom-0.5 -right-0.5 px-1 rounded-full bg-pink-600 text-[8px] font-black text-white">
                  {digitanTapCount}
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setScreen('lobby')}
              aria-label="Back to Exam Lobby"
              title="Back to Exam Lobby"
              className="px-2.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] light:bg-white light:hover:bg-slate-100 border border-white/10 light:border-slate-200 text-xs font-bold text-slate-200 light:text-slate-700 flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Lobby</span>
            </button>
          )}

          <div className="min-w-0">
            <h2
              id="oshi-quiz-modal-title"
              className="text-sm sm:text-base font-black text-white light:text-slate-900 tracking-tight truncate"
            >
              Agnes Digital&apos;s Oshi Certification Exam
            </h2>
            <p className="text-[11px] text-slate-400 light:text-slate-600 truncate">
              {isFreePlay
                ? `Free Play • ${customPoolTitle || `${poolCount} Trainees`}`
                : `${activeLeagueMeta.name} • ${
                    screen === 'lobby'
                      ? `${poolCount} Ranked Oshis`
                      : `${activeLeagueMeta.poolLabel} (${activeLeagueMeta.badge})`
                  }`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {screen === 'active' && (
            <>
              <div className="px-2.5 py-1 rounded-xl bg-slate-900/90 light:bg-white border border-amber-400/40 light:border-amber-300 font-mono text-xs font-black text-amber-300 light:text-amber-700 tabular-nums">
                {totalScore.toLocaleString()} pts
              </div>
              {streak >= 2 && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-500/20 light:bg-amber-100 border border-amber-400/50 light:border-amber-300 text-amber-200 light:text-amber-800 text-[11px] font-black animate-pulse">
                  <Flame className="w-3.5 h-3.5" />
                  <span>{streak}x</span>
                </span>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quiz modal"
            className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] light:bg-white light:hover:bg-slate-100 border border-white/10 light:border-slate-200 text-slate-200 hover:text-white light:text-slate-600 light:hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Celebratory Secret Boss Toast */}
      {unlockToast && (
        <div
          role="status"
          className="mx-4 sm:mx-5 mt-2.5 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-500/25 via-rose-500/25 to-pink-500/25 light:from-amber-100 light:via-rose-100 light:to-pink-100 border border-amber-400/60 light:border-amber-300 text-xs font-black text-amber-200 light:text-amber-900 flex items-center gap-2 shrink-0 shadow-lg animate-fadeIn"
        >
          <Crown className="w-4 h-4 text-amber-300 light:text-amber-700 shrink-0" />
          <span>{unlockToast}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* SCREEN 1: EXAM LOBBY                                              */}
      {/* ================================================================= */}
      {screen === 'lobby' && (
        <div className="flex-1 min-h-0 p-4 sm:p-5 flex flex-col justify-between gap-3 overflow-y-auto custom-scrollbar">
          {/* 4 Main Difficulty Leagues */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-pink-300 light:text-pink-700">
                1. Select Certification League
              </span>
              <span className="text-[10px] font-mono text-slate-400 light:text-slate-600">
                30s speed decay • 10s &amp; 20s eliminations
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {QUIZ_LEAGUE_ORDER.filter((id) => id !== 'john_umamusume').map((id) => {
                const league = QUIZ_LEAGUES[id];
                const eligible = isLeagueEligible(id);
                const selected = selectedLeague === id;
                const pb = leaguePBs[id];
                const isArchTempered = id === 'digitan';

                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!eligible}
                    onClick={() => setSelectedLeague(id)}
                    className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-1.5 relative overflow-hidden ${
                      !eligible
                        ? 'opacity-45 cursor-not-allowed bg-slate-900/40 light:bg-slate-100 border-white/10 light:border-slate-200'
                        : selected
                          ? isArchTempered
                            ? 'bg-gradient-to-br from-rose-950/75 via-orange-950/55 to-slate-900 light:from-rose-50 light:via-orange-50 light:to-white border-orange-400 light:border-orange-500 ring-2 ring-orange-400/50 shadow-lg shadow-orange-500/20 cursor-pointer'
                            : 'bg-gradient-to-br from-pink-950/55 via-slate-900 to-indigo-950/55 light:from-pink-50 light:via-white light:to-indigo-50 border-pink-400 light:border-pink-500 ring-2 ring-pink-400/45 shadow-lg cursor-pointer'
                          : isArchTempered
                            ? 'bg-gradient-to-br from-rose-950/35 via-slate-900/80 to-orange-950/25 light:from-rose-50/70 light:via-white light:to-orange-50/70 border-orange-500/35 light:border-orange-300 hover:border-orange-400 cursor-pointer'
                            : 'bg-slate-900/70 light:bg-white border-white/10 light:border-slate-200 hover:border-pink-400/50 light:hover:border-pink-300 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs sm:text-sm font-black truncate ${
                          isArchTempered
                            ? 'text-orange-200 light:text-orange-800'
                            : 'text-white light:text-slate-900'
                        }`}
                      >
                        {isArchTempered ? '🔥 ' : ''}
                        {league.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono font-black shrink-0 ${
                          isArchTempered
                            ? 'bg-orange-500/20 light:bg-orange-100 border-orange-400/50 light:border-orange-300 text-orange-200 light:text-orange-800'
                            : 'bg-white/[0.08] light:bg-slate-100 border-white/15 light:border-slate-200 text-cyan-200 light:text-cyan-700'
                        }`}
                      >
                        {league.questionCount} Qs · {league.badge}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-300 light:text-slate-600 line-clamp-1">
                      {league.tagline}
                    </p>

                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="text-slate-400 light:text-slate-500">
                        {eligible
                          ? isFreePlay
                            ? `Custom Pool (${Math.min(
                                poolCount,
                                league.topLimit || poolCount
                              )} Oshis)`
                            : league.poolLabel
                          : `Requires ≥ ${league.minRankedRequired} ranked (${poolCount}/${league.minRankedRequired})`}
                      </span>
                      {pb && (
                        <span className="text-amber-300 light:text-amber-700 font-bold">
                          Best {pb.bestCorrect}/{pb.totalQuestions} • {pb.highScore.toLocaleString()}{' '}
                          pts
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 5th Secret Boss Card */}
            {(() => {
              const boss = QUIZ_LEAGUES.john_umamusume;
              const bossSelected = selectedLeague === 'john_umamusume';
              const bossPB = leaguePBs.john_umamusume;
              if (!secretUnlocked) {
                return (
                  <div className="p-3 rounded-2xl border border-dashed border-white/15 light:border-slate-300 bg-slate-950/60 light:bg-slate-100/80 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-slate-900 light:bg-white border border-white/10 light:border-slate-200 flex items-center justify-center text-slate-400 light:text-slate-500 shrink-0">
                        <Lock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-black text-slate-300 light:text-slate-700 block">
                          ??? — Locked Secret Boss Challenge
                        </span>
                        <span className="text-[10px] text-slate-400 light:text-slate-500 block truncate">
                          Score ≥ 4/15 (25%+) on Arch-Tempered Digitan... or tap Digitan&apos;s
                          hidden passion in the header!
                        </span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-slate-900 light:bg-white border border-white/10 light:border-slate-200 text-[10px] font-mono font-bold text-slate-400 light:text-slate-500 shrink-0">
                      5.0×
                    </span>
                  </div>
                );
              }

              return (
                <button
                  type="button"
                  onClick={() => setSelectedLeague('john_umamusume')}
                  className={`w-full p-3 rounded-2xl border text-left transition-all flex flex-wrap items-center justify-between gap-2.5 cursor-pointer ${
                    bossSelected
                      ? 'bg-gradient-to-r from-amber-950/80 via-rose-950/75 to-red-950/80 light:from-amber-50 light:via-rose-50 light:to-red-50 border-amber-400 light:border-amber-500 ring-2 ring-amber-400/60 shadow-lg shadow-rose-500/25'
                      : 'bg-gradient-to-r from-amber-950/45 via-rose-950/40 to-slate-900/90 light:from-amber-50/70 light:via-rose-50/70 light:to-white border-amber-500/45 light:border-amber-300 hover:border-amber-400'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-rose-600 flex items-center justify-center text-white shrink-0 shadow">
                      <Crown className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs sm:text-sm font-black text-amber-200 light:text-rose-800 block truncate">
                        ⚡ {boss.name} — Full {trainees.length}-Uma Roster
                      </span>
                      <span className="text-[11px] italic text-rose-200/90 light:text-rose-700 block truncate">
                        {boss.tagline}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-[10px] font-mono">
                    {bossPB && (
                      <span className="text-amber-300 light:text-amber-700 font-bold">
                        Best {bossPB.bestCorrect}/{bossPB.totalQuestions} •{' '}
                        {bossPB.highScore.toLocaleString()} pts
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-lg bg-amber-500/25 light:bg-amber-100 border border-amber-400/60 light:border-amber-400 font-black text-amber-200 light:text-amber-900">
                      {boss.questionCount} Qs · {boss.badge}
                    </span>
                  </div>
                </button>
              );
            })()}
          </div>

          {/* 2. Multi-Select Trivia Categories */}
          <div className="p-3 rounded-2xl bg-slate-950/55 light:bg-slate-50 border border-white/10 light:border-slate-200 space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-cyan-300 light:text-cyan-700">
                2. Question Categories ({enabledCategories.length}/{QUIZ_CATEGORY_ORDER.length})
              </span>
              <button
                type="button"
                onClick={handleSelectAllCategories}
                className={`px-2.5 py-0.5 rounded-lg border text-[10px] font-black transition-all cursor-pointer ${
                  enabledCategories.length === QUIZ_CATEGORY_ORDER.length
                    ? 'bg-cyan-500/25 light:bg-cyan-100 border-cyan-400/60 light:border-cyan-300 text-cyan-200 light:text-cyan-800'
                    : 'bg-white/[0.06] light:bg-white border-white/15 light:border-slate-200 text-slate-300 light:text-slate-700 hover:border-cyan-400/50'
                }`}
              >
                All Categories
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {QUIZ_CATEGORY_ORDER.map((catId) => {
                const meta = QUIZ_CATEGORIES[catId];
                const active = enabledCategories.includes(catId);
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => handleToggleCategory(catId)}
                    title={meta.description}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-pink-500/20 light:bg-pink-100 border-pink-400/60 light:border-pink-400 text-white light:text-pink-900 shadow-sm'
                        : 'bg-white/[0.04] light:bg-white border-white/10 light:border-slate-200 text-slate-400 light:text-slate-500 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <span>{meta.emoji}</span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Start Button Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <div className="text-xs text-slate-300 light:text-slate-700">
              Ready:{' '}
              <span className="font-black text-white light:text-slate-900">
                {activeLeagueMeta.name}
              </span>{' '}
              ({activeLeagueMeta.questionCount} Qs · {activeLeagueMeta.badge})
            </div>

            <button
              type="button"
              disabled={!isLeagueEligible(selectedLeague)}
              onClick={() => startExam(selectedLeague)}
              data-keep-white={isLeagueEligible(selectedLeague) ? 'true' : undefined}
              className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-pink-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 disabled:opacity-45 text-white text-xs sm:text-sm font-black shadow-lg shadow-pink-500/25 transition-all active:scale-95 cursor-pointer disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Start Certification Exam</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SCREEN 2: ACTIVE QUESTION VIEW                                    */}
      {/* ================================================================= */}
      {screen === 'active' && currentQuestion && (
        <div className="flex-1 min-h-0 p-4 sm:p-5 flex flex-col justify-between gap-2.5 overflow-hidden">
          {/* Top Round + 30.0s Countdown HUD */}
          <div className="space-y-1.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  data-testid="quiz-round-progress"
                  className="px-2.5 py-1 rounded-xl bg-slate-900 light:bg-slate-100 border border-white/12 light:border-slate-200 font-mono text-xs font-black text-white light:text-slate-900"
                >
                  Q {currentIdx + 1} / {questions.length}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-black ${
                    QUIZ_CATEGORIES[currentQuestion.category].badgeClass
                  }`}
                >
                  <span>{QUIZ_CATEGORIES[currentQuestion.category].emoji}</span>
                  <span>{QUIZ_CATEGORIES[currentQuestion.category].label}</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                {!hasAnsweredCurrent && (
                  <span className="px-2 py-1 rounded-xl bg-emerald-500/15 light:bg-emerald-50 border border-emerald-400/35 light:border-emerald-200 font-mono text-[11px] font-black text-emerald-300 light:text-emerald-700 tabular-nums">
                    +{livePotentialPoints} pts
                  </span>
                )}
                <div
                  data-testid="quiz-timer"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border font-mono text-xs font-black tabular-nums transition-colors ${
                    hasAnsweredCurrent
                      ? 'bg-slate-900/70 light:bg-slate-100 border-white/15 light:border-slate-200 text-slate-300 light:text-slate-600'
                      : timeLeft <= 10
                        ? 'bg-rose-500/20 light:bg-rose-100 border-rose-400/60 light:border-rose-300 text-rose-200 light:text-rose-800 animate-pulse'
                        : timeLeft <= 20
                          ? 'bg-amber-500/20 light:bg-amber-100 border-amber-400/60 light:border-amber-300 text-amber-200 light:text-amber-800'
                          : 'bg-cyan-500/15 light:bg-cyan-50 border-cyan-400/45 light:border-cyan-300 text-cyan-200 light:text-cyan-800'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>{timeLeft.toFixed(1)}s</span>
                </div>
              </div>
            </div>

            {/* Smooth Countdown Decay Bar */}
            <div className="h-1.5 w-full rounded-full bg-slate-900 light:bg-slate-200 overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  timeLeft <= 10
                    ? 'bg-rose-500'
                    : timeLeft <= 20
                      ? 'bg-amber-400'
                      : 'bg-gradient-to-r from-cyan-400 to-pink-400'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, (timeLeft / QUESTION_DURATION_SEC) * 100))}%` }}
              />
            </div>
          </div>

          {/* Prompt & Clue Card */}
          <div className="flex-1 min-h-0 p-3.5 sm:p-4 rounded-2xl bg-slate-900/80 light:bg-white border border-white/12 light:border-slate-200 flex flex-col justify-center gap-2.5 overflow-y-auto custom-scrollbar">
            <p className="text-sm sm:text-base font-black text-white light:text-slate-900 leading-snug">
              {currentQuestion.promptText}
            </p>

            {currentQuestion.subVisual.type === 'colors' &&
              currentQuestion.subVisual.primaryHex &&
              currentQuestion.subVisual.secondaryHex && (
                <div
                  data-testid="quiz-color-clue"
                  className="p-3 rounded-2xl bg-slate-950/85 light:bg-slate-50 border border-white/10 light:border-slate-200 flex flex-col items-center gap-2.5"
                >
                  <div className="flex items-center justify-center gap-6">
                    <div className="flex flex-col items-center gap-1">
                      <span
                        className="w-14 h-14 rounded-full border-2 border-white/40 light:border-slate-300 shadow-lg"
                        style={{ backgroundColor: currentQuestion.subVisual.primaryHex }}
                      />
                      <span className="px-2 py-0.5 rounded-lg bg-slate-900 light:bg-white border border-white/15 light:border-slate-200 font-mono text-[11px] font-black text-white light:text-slate-800">
                        {currentQuestion.subVisual.primaryHex}
                      </span>
                    </div>
                    <Palette className="w-5 h-5 text-slate-400 light:text-slate-500" />
                    <div className="flex flex-col items-center gap-1">
                      <span
                        className="w-14 h-14 rounded-full border-2 border-white/40 light:border-slate-300 shadow-lg"
                        style={{ backgroundColor: currentQuestion.subVisual.secondaryHex }}
                      />
                      <span className="px-2 py-0.5 rounded-lg bg-slate-900 light:bg-white border border-white/15 light:border-slate-200 font-mono text-[11px] font-black text-white light:text-slate-800">
                        {currentQuestion.subVisual.secondaryHex}
                      </span>
                    </div>
                  </div>
                </div>
              )}

            {currentQuestion.subVisual.type === 'clue' && currentQuestion.subVisual.clueText && (
              <div className="p-3.5 rounded-2xl bg-slate-950/85 light:bg-slate-50 border border-white/10 light:border-slate-200 space-y-1">
                {currentQuestion.subVisual.sublabel && (
                  <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300 light:text-amber-700">
                    {currentQuestion.category === 'quote' ? (
                      <Quote className="w-3 h-3" />
                    ) : (
                      <HelpCircle className="w-3 h-3" />
                    )}
                    <span>{currentQuestion.subVisual.sublabel}</span>
                  </div>
                )}
                <p
                  className={`text-sm text-slate-100 light:text-slate-800 leading-relaxed ${
                    currentQuestion.category === 'quote'
                      ? 'italic font-medium'
                      : currentQuestion.category === 'vitals'
                        ? 'font-mono font-black text-base text-violet-200 light:text-violet-700'
                        : 'font-semibold'
                  }`}
                >
                  {currentQuestion.subVisual.clueText}
                </p>
              </div>
            )}
          </div>

          {/* 4 Multiple-Choice Options with Automatic 10s / 20s Decoy Eliminations */}
          <div
            data-testid="quiz-options-grid"
            className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0"
          >
            {currentQuestion.options.map((option) => {
              const isSelected = selectedOptionId === option.id;
              const isTarget = option.id === currentQuestion.target.id;
              const elimAt10s =
                timeLeft <= 20 && currentQuestion.eliminatedOrder[0] === option.id;
              const elimAt20s =
                timeLeft <= 10 && currentQuestion.eliminatedOrder[1] === option.id;
              const isEliminated = !hasAnsweredCurrent && (elimAt10s || elimAt20s);
              const name = getName(option);
              const subName = mode === 'jp' ? option.nameEn : option.nameJp;

              let cardClasses =
                'bg-slate-900/75 light:bg-white border-slate-800 light:border-slate-200 hover:border-pink-400/65 light:hover:border-pink-400 hover:bg-slate-900 light:hover:bg-pink-50/40 cursor-pointer';

              if (hasAnsweredCurrent) {
                if (isTarget) {
                  cardClasses =
                    'bg-emerald-500/20 light:bg-emerald-50 border-emerald-400 light:border-emerald-500 ring-1 ring-emerald-400/50 cursor-default';
                } else if (isSelected && !isTarget) {
                  cardClasses =
                    'bg-rose-500/20 light:bg-rose-50 border-rose-400 light:border-rose-500 ring-1 ring-rose-400/50 cursor-default';
                } else {
                  cardClasses =
                    'bg-slate-950/50 light:bg-slate-100 border-slate-800/60 light:border-slate-200 opacity-45 cursor-default';
                }
              } else if (isEliminated) {
                cardClasses =
                  'bg-slate-950/45 light:bg-slate-100 border-rose-500/25 light:border-rose-200 opacity-45 cursor-not-allowed';
              }

              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={hasAnsweredCurrent || isEliminated}
                  onClick={() => handleSelectOption(option)}
                  className={`p-2.5 rounded-2xl border text-left flex items-center justify-between gap-2.5 transition-all active:scale-[0.98] ${cardClasses}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl overflow-hidden border border-white/20 light:border-slate-200 shrink-0 bg-slate-950 light:bg-slate-100 shadow-sm">
                      <TraineePortrait
                        trainee={option}
                        lookMode={portraitLook}
                        priority
                        alt={name}
                        className="w-full h-full"
                        imgClassName="w-full h-full object-cover object-top"
                        emojiClassName="text-2xl"
                      />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-xs sm:text-sm font-black truncate ${
                          isEliminated
                            ? 'line-through text-slate-400 light:text-slate-500'
                            : 'text-white light:text-slate-900'
                        }`}
                      >
                        {name}
                      </p>
                      {subName && (
                        <p className="text-[10px] text-slate-400 light:text-slate-500 truncate">
                          {subName}
                        </p>
                      )}
                    </div>
                  </div>

                  {hasAnsweredCurrent && isTarget && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-300 light:text-emerald-600 shrink-0" />
                  )}
                  {hasAnsweredCurrent && isSelected && !isTarget && (
                    <XCircle className="w-5 h-5 text-rose-300 light:text-rose-600 shrink-0" />
                  )}
                  {isEliminated && (
                    <span className="px-1.5 py-0.5 rounded-md bg-rose-500/20 light:bg-rose-100 border border-rose-400/40 light:border-rose-300 text-[9px] font-mono font-bold text-rose-200 light:text-rose-700 shrink-0">
                      {elimAt20s ? 'Eliminated • 20s' : 'Eliminated • 10s'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Live Streak Combo & Agnes Digital Reactive Cheer Corner + Reveal Fact Banner */}
          <div
            className={`p-2.5 sm:p-3 rounded-2xl border flex items-center justify-between gap-3 shrink-0 transition-colors ${digitanFeedback.toneCls}`}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <img
                src={digitanFeedback.chibiSrc}
                alt="Agnes Digital Reaction"
                className="w-11 h-11 object-contain shrink-0 drop-shadow"
              />
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-black leading-snug line-clamp-1">
                  {digitanFeedback.bubble}
                </p>
                {hasAnsweredCurrent && (
                  <p className="text-[11px] opacity-90 line-clamp-2 font-medium">
                    {currentQuestion.revealFact}
                  </p>
                )}
              </div>
            </div>

            {hasAnsweredCurrent && (
              <button
                type="button"
                onClick={handleNextQuestion}
                data-keep-white="true"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-amber-500 hover:from-pink-400 hover:to-amber-400 text-white text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer shadow-md active:scale-95 transition-all"
              >
                <span>{currentIdx + 1 >= questions.length ? 'See Verdict' : 'Next'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SCREEN 3: VERDICT RESULTS SCREEN                                  */}
      {/* ================================================================= */}
      {screen === 'results' && (
        <div
          data-testid="quiz-results-screen"
          className="flex-1 min-h-0 p-4 sm:p-5 flex flex-col justify-between gap-3 overflow-y-auto custom-scrollbar"
        >
          {/* Calibrated Verdict Hero Card */}
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-pink-950/45 via-slate-900 to-indigo-950/45 light:from-pink-50 light:via-white light:to-indigo-50 border border-pink-500/30 light:border-pink-200 flex flex-col sm:flex-row items-center gap-4 shrink-0">
            <div className="shrink-0 flex flex-col items-center gap-1.5">
              <div
                className={`px-3.5 py-1 rounded-2xl bg-gradient-to-r ${resultsVerdict.rankGradientClass} text-slate-950 font-black text-xl tracking-wider shadow-lg`}
              >
                RANK {resultsVerdict.rank}
              </div>
              <img
                src={resultsVerdict.chibiSrc}
                alt="Agnes Digital Verdict"
                className="w-24 sm:w-28 h-auto drop-shadow-[0_10px_20px_rgba(236,72,153,0.3)]"
              />
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2.5 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span
                  className={`px-3 py-1 rounded-full border text-xs font-black ${resultsVerdict.badgeClass}`}
                >
                  {resultsVerdict.title}
                </span>
                {isNewBest && (
                  <span className="px-2.5 py-1 rounded-full bg-amber-400/20 light:bg-amber-100 border border-amber-300/60 light:border-amber-300 text-amber-200 light:text-amber-800 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                    <Trophy className="w-3 h-3" />
                    <span>New Personal Best!</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-2xl bg-slate-950/65 light:bg-white border border-white/10 light:border-slate-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 light:text-slate-500 block">
                    Mastery
                  </span>
                  <span
                    data-testid="quiz-final-score"
                    className="text-lg sm:text-xl font-black font-mono text-white light:text-slate-900"
                  >
                    {correctCount}/{totalQCount}
                  </span>
                  <span className="text-[10px] font-mono text-cyan-300 light:text-cyan-700 ml-1">
                    ({accuracyPct}%)
                  </span>
                </div>

                <div className="p-2.5 rounded-2xl bg-slate-950/65 light:bg-white border border-white/10 light:border-slate-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 light:text-slate-500 block">
                    Exam Score
                  </span>
                  <span className="text-lg sm:text-xl font-black font-mono text-amber-300 light:text-amber-700">
                    {totalScore.toLocaleString()}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 light:text-slate-500 ml-1">
                    pts
                  </span>
                </div>

                <div className="p-2.5 rounded-2xl bg-slate-950/65 light:bg-white border border-white/10 light:border-slate-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 light:text-slate-500 block">
                    Max Streak
                  </span>
                  <span className="text-lg sm:text-xl font-black font-mono text-pink-300 light:text-pink-700">
                    {maxStreak}🔥
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-200 light:text-slate-700 italic leading-relaxed">
                &ldquo;{resultsVerdict.reaction}&rdquo;
              </p>

              {justUnlockedSecretBoss && (
                <div className="px-3 py-1.5 rounded-xl bg-amber-500/20 light:bg-amber-100 border border-amber-400/60 light:border-amber-300 text-[11px] font-black text-amber-200 light:text-amber-900 inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Secret Boss Unlocked: John Umamusume is now playable in Lobby!</span>
                </div>
              )}
            </div>
          </div>

          {/* Horizontal-Scrolling Question Recap Strip */}
          <div className="space-y-1.5 shrink-0">
            <div className="flex items-center justify-between text-xs">
              <span className="font-black uppercase tracking-wider text-slate-300 light:text-slate-700">
                Question Recap Strip
              </span>
              <span className="text-[10px] font-mono text-slate-400 light:text-slate-500">
                Scroll horizontally to review all {answers.length} questions
              </span>
            </div>

            <div className="flex items-stretch gap-2.5 overflow-x-auto pr-4 pb-1 custom-scrollbar">
              {answers.map((ans, idx) => {
                const catMeta = QUIZ_CATEGORIES[ans.category];
                return (
                  <div
                    key={ans.questionId}
                    className={`w-[168px] shrink-0 p-2.5 rounded-2xl border flex items-center gap-2.5 ${
                      ans.correct
                        ? 'bg-emerald-500/12 light:bg-emerald-50 border-emerald-400/35 light:border-emerald-200'
                        : 'bg-rose-500/12 light:bg-rose-50 border-rose-400/35 light:border-rose-200'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/20 light:border-slate-300 shrink-0">
                      <TraineePortrait
                        trainee={ans.target}
                        lookMode={portraitLook}
                        alt={getName(ans.target)}
                        className="w-full h-full"
                        imgClassName="w-full h-full object-cover object-top"
                        emojiClassName="text-lg"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-mono font-black text-slate-300 light:text-slate-600">
                          Q{idx + 1} {catMeta.emoji}
                        </span>
                        {ans.correct ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600 shrink-0" />
                        ) : ans.timedOut ? (
                          <Timer className="w-3.5 h-3.5 text-amber-400 light:text-amber-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400 light:text-rose-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] font-bold text-white light:text-slate-900 truncate">
                        {getName(ans.target)}
                      </p>
                      <p className="text-[10px] font-mono font-bold text-amber-300 light:text-amber-700">
                        {ans.correct ? `+${ans.pointsEarned} pts` : '0 pts'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startExam(selectedLeague)}
                data-keep-white="true"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:from-pink-400 hover:to-amber-400 text-white text-xs font-black flex items-center gap-1.5 shadow-lg shadow-pink-500/25 transition-all active:scale-95 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Play Again</span>
              </button>

              <button
                type="button"
                onClick={() => setScreen('lobby')}
                className="px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.15] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 text-slate-200 light:text-slate-800 text-xs font-bold cursor-pointer transition-colors"
              >
                Change League
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyResult}
              className="px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 light:bg-cyan-100 light:hover:bg-cyan-200 border border-cyan-400/50 light:border-cyan-300 text-cyan-200 light:text-cyan-900 text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all"
            >
              {copiedResult ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300 light:text-emerald-700" />
                  <span>Copied Exam Result!</span>
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-3.5 h-3.5" />
                  <span>📋 Copy Exam Result</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
