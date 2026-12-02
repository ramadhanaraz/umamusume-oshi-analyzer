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
  Send,
  Sparkles,
  Award,
  Swords,
  Palette,
  Quote,
  HelpCircle,
} from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../types/trainee';
import { OshiSlot } from '../../utils/calculator';
import {
  QuizCategory,
  QuizQuestion,
  QuizPersonalBest,
  QuizCategoryStats,
  QUIZ_CATEGORIES,
  generateOshiQuiz,
  formatStopwatchMs,
  isNewPersonalBest,
  loadQuizPersonalBest,
  saveQuizPersonalBest,
  loadQuizCategoryStats,
  updateQuizCategoryStats,
  getOrCreateVoterId,
  getQuizVerdict,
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
}

interface AnswerRecord {
  questionId: string;
  category: QuizCategory;
  correct: boolean;
  selectedId: string;
  correctId: string;
}

type SubmitState = 'idle' | 'submitting' | 'submitted' | 'unavailable';

export const OshiQuizModal: React.FC<OshiQuizModalProps> = ({
  isOpen,
  onClose,
  slots,
  trainees,
  mode = 'global',
  portraitLook = 'race',
}) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  // Precision stopwatch state (pauses during right/wrong feedback highlight)
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  const accumulatedMsRef = useRef(0);
  const segmentStartRef = useRef<number | null>(null);
  const autoAdvanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Personal Best & Per-Category Accuracy Stats
  const [personalBest, setPersonalBest] = useState<QuizPersonalBest | null>(null);
  const [isNewPB, setIsNewPB] = useState(false);
  const [categoryStats, setCategoryStats] = useState<QuizCategoryStats>({});

  // Hall of Fame submission state
  const [trainerName, setTrainerName] = useState('');
  const [defaultTag] = useState(() => `Trainer #${Math.floor(1000 + Math.random() * 9000)}`);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [submitMessage, setSubmitMessage] = useState('');

  const topOshi = useMemo(
    () => slots.find((s) => s.trainee !== null)?.trainee || null,
    [slots]
  );

  const getName = (t: Trainee) => (mode === 'jp' ? t.nameJp || t.nameEn : t.nameEn);

  const startFreshRun = useCallback(() => {
    if (autoAdvanceRef.current) {
      clearTimeout(autoAdvanceRef.current);
      autoAdvanceRef.current = null;
    }
    const generated = generateOshiQuiz(slots, trainees, mode, 5);
    setQuestions(generated);
    setCurrentIdx(0);
    setAnswers([]);
    setSelectedOptionId(null);
    setStreak(0);
    setBestStreak(0);
    setIsFinished(false);
    setIsNewPB(false);
    setSubmitState('idle');
    setSubmitMessage('');
    accumulatedMsRef.current = 0;
    segmentStartRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
    setElapsedMs(0);
    setIsTimerPaused(false);
    setPersonalBest(loadQuizPersonalBest());
    setCategoryStats(loadQuizCategoryStats());
  }, [slots, trainees, mode]);

  useEffect(() => {
    if (!isOpen) {
      if (autoAdvanceRef.current) {
        clearTimeout(autoAdvanceRef.current);
        autoAdvanceRef.current = null;
      }
      return;
    }
    startFreshRun();
  }, [isOpen, startFreshRun]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  // Live precision millisecond ticker while active & unpaused
  useEffect(() => {
    if (!isOpen || isFinished || isTimerPaused || questions.length === 0) return;

    const nowFn = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (segmentStartRef.current === null) {
      segmentStartRef.current = nowFn();
    }

    let rafId = 0;
    const tick = () => {
      if (segmentStartRef.current !== null) {
        setElapsedMs(accumulatedMsRef.current + (nowFn() - segmentStartRef.current));
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, isFinished, isTimerPaused, questions.length]);

  const finishRun = useCallback(
    (finalAnswers: AnswerRecord[], finalElapsedMs: number) => {
      setIsFinished(true);
      setIsTimerPaused(true);
      setElapsedMs(finalElapsedMs);

      const correctCount = finalAnswers.filter((a) => a.correct).length;
      const prevPB = loadQuizPersonalBest();
      const beatPB = isNewPersonalBest({ correctCount, elapsedMs: finalElapsedMs }, prevPB);
      if (beatPB) {
        const nextPB: QuizPersonalBest = {
          correctCount,
          elapsedMs: Math.round(finalElapsedMs),
          updatedAt: new Date().toISOString(),
        };
        saveQuizPersonalBest(nextPB);
        setPersonalBest(nextPB);
        setIsNewPB(true);
      } else {
        setPersonalBest(prevPB);
        setIsNewPB(false);
      }

      const nextStats = updateQuizCategoryStats(
        finalAnswers.map((a) => ({ category: a.category, correct: a.correct }))
      );
      setCategoryStats(nextStats);
    },
    []
  );

  const advanceToNext = useCallback(
    (nextAnswers: AnswerRecord[], frozenMs: number) => {
      if (autoAdvanceRef.current) {
        clearTimeout(autoAdvanceRef.current);
        autoAdvanceRef.current = null;
      }

      if (currentIdx + 1 >= questions.length) {
        finishRun(nextAnswers, frozenMs);
      } else {
        setCurrentIdx((idx) => idx + 1);
        setSelectedOptionId(null);
        segmentStartRef.current =
          typeof performance !== 'undefined' ? performance.now() : Date.now();
        setIsTimerPaused(false);
      }
    },
    [currentIdx, questions.length, finishRun]
  );

  const handleSelectOption = (option: Trainee) => {
    const q = questions[currentIdx];
    if (!q || selectedOptionId !== null || isFinished) return;

    // Pause stopwatch immediately so feedback reading is never penalized
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (segmentStartRef.current !== null) {
      accumulatedMsRef.current += Math.max(0, now - segmentStartRef.current);
      segmentStartRef.current = null;
    }
    const frozenMs = Math.round(accumulatedMsRef.current);
    setElapsedMs(frozenMs);
    setIsTimerPaused(true);
    setSelectedOptionId(option.id);

    const isCorrect = option.id === q.correctTrainee.id;
    const nextStreak = isCorrect ? streak + 1 : 0;
    setStreak(nextStreak);
    setBestStreak((prev) => Math.max(prev, nextStreak));

    const record: AnswerRecord = {
      questionId: q.id,
      category: q.category,
      correct: isCorrect,
      selectedId: option.id,
      correctId: q.correctTrainee.id,
    };
    const nextAnswers = [...answers, record];
    setAnswers(nextAnswers);

    autoAdvanceRef.current = setTimeout(() => {
      advanceToNext(nextAnswers, frozenMs);
    }, 1050);
  };

  const handleSubmitLeaderboard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitState === 'submitting' || submitState === 'submitted') return;

    const cleanName = trainerName.trim() || defaultTag;
    const correctCount = answers.filter((a) => a.correct).length;
    const categoryResults = answers.reduce<Record<string, { correct: number; total: number }>>(
      (acc, a) => {
        const prev = acc[a.category] || { correct: 0, total: 0 };
        acc[a.category] = {
          correct: prev.correct + (a.correct ? 1 : 0),
          total: prev.total + 1,
        };
        return acc;
      },
      {}
    );

    setSubmitState('submitting');
    try {
      const res = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_quiz',
          voterId: getOrCreateVoterId(),
          trainerName: cleanName,
          topOshiId: topOshi?.id || null,
          correctCount,
          elapsedMs: Math.round(elapsedMs),
          categoryResults,
        }),
      });

      if (res.ok) {
        setSubmitState('submitted');
        setSubmitMessage(
          `Posted as ${cleanName} (${correctCount}/${questions.length} in ${formatStopwatchMs(
            elapsedMs
          )})!`
        );
      } else {
        setSubmitState('unavailable');
        setSubmitMessage(
          'Global Quiz Hall of Fame is launching soon — your Personal Best is safely saved locally!'
        );
      }
    } catch {
      setSubmitState('unavailable');
      setSubmitMessage(
        'Global Quiz Hall of Fame is launching soon — your Personal Best is safely saved locally!'
      );
    }
  };

  const currentQuestion = questions[currentIdx];
  const correctCount = answers.filter((a) => a.correct).length;
  const verdict = getQuizVerdict(correctCount, questions.length || 5);

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="oshi-quiz-modal-title"
      backdropClassName="bg-slate-950/70 light:bg-slate-900/40 backdrop-blur-sm p-2.5 sm:p-4 select-none"
      panelClassName="relative w-full max-w-2xl bg-[#070b16]/95 light:bg-white/95 backdrop-blur-2xl border border-white/15 light:border-slate-200 rounded-3xl overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_28px_90px_rgba(0,0,0,0.85)] light:shadow-2xl flex flex-col max-h-[94vh] my-auto text-slate-100 light:text-slate-900"
    >
      {/* Top Modal Header + Precision Stopwatch HUD */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 light:border-slate-200 bg-white/[0.03] light:bg-slate-50/90 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500/25 via-rose-500/25 to-amber-500/25 light:from-pink-100 light:via-rose-100 light:to-amber-100 border border-pink-400/45 light:border-pink-200 flex items-center justify-center text-pink-200 light:text-pink-700 text-base">
            🎯
          </div>
          <div>
            <h2
              id="oshi-quiz-modal-title"
              className="text-sm sm:text-base font-black text-white light:text-slate-900 tracking-tight"
            >
              Oshi Knowledge Quiz
            </h2>
            <p className="text-[11px] text-slate-400 light:text-slate-600">
              Hosted by Agnes Digital • Drawn from your Top 20 Oshis
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Live Precision Millisecond Stopwatch */}
          {questions.length > 0 && (
            <div
              data-testid="quiz-stopwatch"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border font-mono text-xs font-black transition-colors ${
                isTimerPaused
                  ? 'bg-amber-500/15 light:bg-amber-100 border-amber-400/45 light:border-amber-300 text-amber-200 light:text-amber-800'
                  : 'bg-slate-900 light:bg-cyan-50 border-cyan-400/40 light:border-cyan-300 text-cyan-200 light:text-cyan-800'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              <span>{formatStopwatchMs(elapsedMs)}</span>
            </div>
          )}

          {/* Live Streak Badge */}
          {!isFinished && streak >= 2 && (
            <span
              data-testid="quiz-streak-badge"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-500/20 light:bg-amber-100 border border-amber-400/50 light:border-amber-300 text-amber-200 light:text-amber-800 text-[11px] font-black animate-pulse"
            >
              <Flame className="w-3.5 h-3.5 text-amber-300 light:text-amber-600" />
              <span>{streak} Streak</span>
            </span>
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

      {/* Scrollable Modal Body */}
      <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar space-y-5">
        {questions.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <img
              src="/chibis/AgnesDigitalChibi1.png"
              alt="Agnes Digital"
              className="w-28 h-auto mx-auto drop-shadow-lg"
            />
            <h3 className="text-base font-black text-white light:text-slate-900">
              Not Enough Ranked Oshis Yet!
            </h3>
            <p className="text-xs text-slate-400 light:text-slate-600 max-w-sm mx-auto">
              Add at least 10 Oshis with bio details to your Top 50 roster so Agnes Digital can
              build a personalized trivia speedrun for you.
            </p>
          </div>
        ) : !isFinished && currentQuestion ? (
            /* =============================================================== */
            /* ACTIVE QUESTION VIEW                                            */
            /* =============================================================== */
            <div className="space-y-4 animate-fadeIn">
              {/* Progress Bar & Round Indicators */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    data-testid="quiz-round-progress"
                    className="px-2.5 py-1 rounded-xl bg-slate-900 border border-white/12 font-mono text-xs font-black text-white"
                  >
                    Round {currentIdx + 1} / {questions.length}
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

                {/* 5-Dot Live Answer Trail */}
                <div className="flex items-center gap-1.5">
                  {questions.map((q, idx) => {
                    const ans = answers[idx];
                    const isCurrent = idx === currentIdx;
                    return (
                      <span
                        key={q.id}
                        className={`w-6 h-2 rounded-full transition-all ${
                          ans
                            ? ans.correct
                              ? 'bg-emerald-400'
                              : 'bg-rose-400'
                            : isCurrent
                            ? 'bg-pink-400 animate-pulse'
                            : 'bg-slate-800'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Prompt & Clue Card */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-white/12 space-y-3.5 relative overflow-hidden">
                <div
                  className="absolute inset-0 pointer-events-none opacity-45"
                  style={{
                    backgroundImage:
                      'radial-gradient(ellipse 70% 50% at 90% 0%, rgba(236,72,153,0.16), transparent)',
                  }}
                />

                <div className="relative z-10 space-y-2.5">
                  <p className="text-sm sm:text-base font-black text-white leading-snug">
                    {currentQuestion.prompt}
                  </p>

                  {/* Color Palette Visual Clue */}
                  {currentQuestion.colorSwatch && (
                    <div
                      data-testid="quiz-color-clue"
                      className="p-4 rounded-2xl bg-slate-950/85 border border-white/12 flex flex-col items-center gap-3"
                    >
                      <div className="flex items-center justify-center gap-6">
                        <div className="flex flex-col items-center gap-1.5">
                          <span
                            className="w-16 h-16 rounded-full border-2 border-white/40 shadow-xl"
                            style={{ backgroundColor: currentQuestion.colorSwatch.primary }}
                          />
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-white/15 font-mono text-[11px] font-black text-white">
                            {currentQuestion.colorSwatch.primary}
                          </span>
                        </div>
                        <Palette className="w-5 h-5 text-slate-500" />
                        <div className="flex flex-col items-center gap-1.5">
                          <span
                            className="w-16 h-16 rounded-full border-2 border-white/40 shadow-xl"
                            style={{ backgroundColor: currentQuestion.colorSwatch.secondary }}
                          />
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-white/15 font-mono text-[11px] font-black text-white">
                            {currentQuestion.colorSwatch.secondary}
                          </span>
                        </div>
                      </div>
                      <div
                        className="h-2.5 w-full max-w-xs rounded-full border border-white/20"
                        style={{
                          background: `linear-gradient(90deg, ${currentQuestion.colorSwatch.primary} 0%, ${currentQuestion.colorSwatch.secondary} 100%)`,
                        }}
                      />
                    </div>
                  )}

                  {/* Career Rival Visual Clue */}
                  {currentQuestion.rivalSpotlight && (
                    <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-rose-400/30 flex items-center gap-3.5">
                      <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-rose-400/50 shrink-0 shadow-md">
                        <TraineePortrait
                          trainee={currentQuestion.rivalSpotlight.trainee}
                          lookMode={portraitLook}
                          priority
                          alt={getName(currentQuestion.rivalSpotlight.trainee)}
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover object-top"
                          emojiClassName="text-2xl"
                        />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-300">
                          <Swords className="w-3.5 h-3.5" />
                          <span>{currentQuestion.clueSublabel || 'Career Rival Matchup'}</span>
                        </div>
                        <p className="text-sm font-black text-white truncate">
                          Rival: {getName(currentQuestion.rivalSpotlight.trainee)}
                        </p>
                        <p className="text-xs text-slate-300 font-semibold">
                          Race: {currentQuestion.rivalSpotlight.raceName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Text / Quote / Profile Clue */}
                  {currentQuestion.clueText && (
                    <div className="p-4 rounded-2xl bg-slate-950/85 border border-white/12 space-y-1.5">
                      {currentQuestion.clueSublabel && (
                        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                          {currentQuestion.category === 'quote' ? (
                            <Quote className="w-3 h-3" />
                          ) : (
                            <HelpCircle className="w-3 h-3" />
                          )}
                          <span>{currentQuestion.clueSublabel}</span>
                        </div>
                      )}
                      <p
                        className={`text-sm text-slate-100 leading-relaxed ${
                          currentQuestion.category === 'quote'
                            ? 'italic font-medium'
                            : currentQuestion.category === 'profile'
                            ? 'font-mono font-black text-base text-violet-200'
                            : 'font-semibold'
                        }`}
                      >
                        {currentQuestion.clueText}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* 4 Multiple-Choice Options */}
              <div
                data-testid="quiz-options-grid"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                {currentQuestion.options.map((option) => {
                  const isSelected = selectedOptionId === option.id;
                  const isCorrectOption = option.id === currentQuestion.correctTrainee.id;
                  const hasAnswered = selectedOptionId !== null;
                  const name = getName(option);
                  const subName = mode === 'jp' ? option.nameEn : option.nameJp;

                  let cardClasses =
                    'bg-slate-900/75 border-slate-800 hover:border-pink-400/60 hover:bg-slate-900 cursor-pointer';
                  if (hasAnswered) {
                    if (isCorrectOption) {
                      cardClasses =
                        'bg-emerald-500/20 border-emerald-400 ring-1 ring-emerald-400/50 cursor-default';
                    } else if (isSelected && !isCorrectOption) {
                      cardClasses =
                        'bg-rose-500/20 border-rose-400 ring-1 ring-rose-400/50 cursor-default';
                    } else {
                      cardClasses = 'bg-slate-950/50 border-slate-800/60 opacity-45 cursor-default';
                    }
                  }

                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={hasAnswered}
                      onClick={() => handleSelectOption(option)}
                      className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all active:scale-[0.98] ${cardClasses}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden border border-white/20 shrink-0 bg-slate-950 shadow-sm">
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
                          <p className="text-xs sm:text-sm font-black text-white truncate">
                            {name}
                          </p>
                          {subName && (
                            <p className="text-[10px] text-slate-400 truncate">{subName}</p>
                          )}
                        </div>
                      </div>

                      {hasAnswered && isCorrectOption && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                      )}
                      {hasAnswered && isSelected && !isCorrectOption && (
                        <XCircle className="w-5 h-5 text-rose-300 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Feedback Banner + Skip Wait Button */}
              {selectedOptionId !== null && (
                <div
                  className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs animate-fadeIn ${
                    selectedOptionId === currentQuestion.correctTrainee.id
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                  }`}
                >
                  <span className="font-bold">
                    {selectedOptionId === currentQuestion.correctTrainee.id
                      ? `✨ Spot on! ${currentQuestion.explanation}`
                      : `💀 Missed! ${currentQuestion.explanation}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => advanceToNext(answers, elapsedMs)}
                    className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-black text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <span>{currentIdx + 1 >= questions.length ? 'See Results' : 'Next'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* =============================================================== */
            /* RESULTS SCREEN & AGNES DIGITAL VERDICT                          */
            /* =============================================================== */
            <div data-testid="quiz-results-screen" className="space-y-5 animate-fadeIn">
              {/* Hero Verdict Banner with Agnes Digital Chibi */}
              <div className="p-5 rounded-3xl bg-gradient-to-br from-pink-950/45 via-slate-900 to-indigo-950/45 light:from-pink-50 light:via-white light:to-indigo-50 border border-pink-500/30 light:border-pink-200 flex flex-col sm:flex-row items-center gap-5 relative overflow-hidden">
                <div className="shrink-0 flex flex-col items-center">
                  <img
                    src={verdict.chibiSrc}
                    alt="Agnes Digital Quiz Verdict"
                    className="w-28 sm:w-32 h-auto drop-shadow-[0_10px_22px_rgba(236,72,153,0.35)]"
                  />
                </div>

                <div className="flex-1 text-center sm:text-left space-y-2.5 min-w-0">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span
                      className={`px-3 py-1 rounded-full border text-xs font-black ${verdict.badgeClass}`}
                    >
                      {verdict.title}
                    </span>
                    {isNewPB && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-400/20 light:bg-amber-100 border border-amber-300/60 light:border-amber-300 text-amber-200 light:text-amber-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                        <Trophy className="w-3 h-3" />
                        <span>New Personal Best!</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-baseline justify-center sm:justify-start gap-4">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 light:text-slate-500 block">
                        Final Score
                      </span>
                      <span
                        data-testid="quiz-final-score"
                        className="text-3xl font-black font-mono text-white light:text-slate-900"
                      >
                        {correctCount} / {questions.length}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 light:text-slate-500 block">
                        Speedrun Time
                      </span>
                      <span
                        data-testid="quiz-final-time"
                        className="text-3xl font-black font-mono text-cyan-300 light:text-cyan-700"
                      >
                        {formatStopwatchMs(elapsedMs)}
                      </span>
                    </div>
                    {personalBest && (
                      <div>
                        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 light:text-slate-500 block">
                          Personal Best
                        </span>
                        <span className="text-sm font-black font-mono text-amber-200 light:text-amber-700">
                          {personalBest.correctCount}/{questions.length} ·{' '}
                          {formatStopwatchMs(personalBest.elapsedMs)}
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-slate-200 light:text-slate-700 italic leading-relaxed">
                    {verdict.subtitle}
                  </p>
                </div>
              </div>

              {/* Run & Lifetime Category Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-900/75 light:bg-slate-50 border border-slate-800 light:border-slate-200 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black uppercase tracking-wider text-slate-300 light:text-slate-700 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-400 light:text-amber-600" />
                    <span>Category Breakdown</span>
                  </span>
                  {bestStreak >= 2 && (
                    <span className="text-[11px] font-mono font-bold text-amber-300 light:text-amber-700">
                      Best Streak: {bestStreak} 🔥
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {answers.map((ans, idx) => {
                    const meta = QUIZ_CATEGORIES[ans.category];
                    const life = categoryStats[ans.category];
                    const lifePct =
                      life && life.total > 0 ? Math.round((life.correct / life.total) * 100) : null;
                    return (
                      <div
                        key={ans.questionId}
                        className="px-3 py-2 rounded-xl bg-slate-950/75 light:bg-white border border-white/10 light:border-slate-200 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {ans.correct ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 light:text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-400 light:text-rose-600 shrink-0" />
                          )}
                          <span className="font-bold text-slate-200 light:text-slate-800 truncate">
                            Q{idx + 1}: {meta.emoji} {meta.shortLabel}
                          </span>
                        </div>
                        {lifePct !== null && (
                          <span className="text-[10px] font-mono text-slate-400 light:text-slate-500 shrink-0">
                            All-time {lifePct}%
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Inline Post to Global Quiz Hall of Fame Card */}
              <form
                onSubmit={handleSubmitLeaderboard}
                className="p-4 rounded-2xl bg-slate-900/75 light:bg-cyan-50/50 border border-cyan-500/30 light:border-cyan-200 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-cyan-300 light:text-cyan-800">
                    <Trophy className="w-4 h-4 text-amber-400 light:text-amber-600" />
                    <span>Post to Global Quiz Hall of Fame</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 light:text-slate-600">
                    Ranked by Score → Fastest Time
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  {/* Automatic #1 Oshi Portrait Badge */}
                  {topOshi && (
                    <div
                      title={`#1 Oshi Badge: ${getName(topOshi)}`}
                      className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950 light:bg-white border border-amber-400/35 light:border-amber-300 shrink-0"
                    >
                      <div className="w-7 h-7 rounded-full overflow-hidden border border-amber-300/70 shrink-0">
                        <TraineePortrait
                          trainee={topOshi}
                          lookMode={portraitLook}
                          alt={getName(topOshi)}
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover object-top"
                          emojiClassName="text-sm"
                        />
                      </div>
                      <span className="text-[11px] font-bold text-amber-200 light:text-amber-800 truncate max-w-[110px]">
                        #1 {getName(topOshi)}
                      </span>
                    </div>
                  )}

                  <input
                    type="text"
                    maxLength={24}
                    value={trainerName}
                    onChange={(e) => setTrainerName(e.target.value)}
                    aria-label="Trainer Name for Quiz Hall of Fame"
                    placeholder={defaultTag}
                    disabled={submitState === 'submitting' || submitState === 'submitted'}
                    className="flex-1 min-w-0 bg-slate-950 light:bg-white border border-slate-700 light:border-slate-300 focus:border-cyan-400 focus:outline-none rounded-xl px-3 py-2 text-xs text-white light:text-slate-900 placeholder-slate-500 light:placeholder-slate-400"
                  />

                  <button
                    type="submit"
                    disabled={submitState === 'submitting' || submitState === 'submitted'}
                    data-keep-white="true"
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-55 text-white text-xs font-black flex items-center justify-center gap-1.5 transition-all active:scale-95 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {submitState === 'submitting'
                        ? 'Posting...'
                        : submitState === 'submitted'
                        ? 'Posted!'
                        : 'Post Score'}
                    </span>
                  </button>
                </div>

                {submitMessage && (
                  <p
                    role="status"
                    className={`text-[11px] font-semibold px-3 py-2 rounded-xl border ${
                      submitState === 'submitted'
                        ? 'bg-emerald-500/15 light:bg-emerald-100 border-emerald-400/40 light:border-emerald-300 text-emerald-200 light:text-emerald-800'
                        : 'bg-amber-500/15 light:bg-amber-100 border-amber-400/35 light:border-amber-300 text-amber-200 light:text-amber-800'
                    }`}
                  >
                    {submitMessage}
                  </p>
                )}
              </form>

              {/* Footer Actions: Play Again + Close */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={startFreshRun}
                  data-keep-white="true"
                  className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:from-pink-400 hover:to-amber-400 text-white text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-pink-500/25 transition-all active:scale-95 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Play Again</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 text-slate-200 hover:text-white light:text-slate-700 light:hover:text-slate-900 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-pink-300 light:text-pink-600" />
                  <span>Done</span>
                </button>
              </div>
            </div>
          )}
        </div>
    </ModalShell>
  );
};
