import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import traineesData from '../../data/trainees.json';
import { Trainee } from '../../types/trainee';
import { OshiSlot } from '../../utils/calculator';
import {
  DIGITAN_SECRET_BOSS_STORAGE_KEY,
  QUIZ_LEAGUES,
  QUIZ_CATEGORY_ORDER,
  QUIZ_LEAGUE_PB_STORAGE_KEY,
  QUIZ_STATS_STORAGE_KEY,
  buildLeaguePool,
  computeSpeedQuestionPoints,
  generateQuizSession,
  getLeagueVerdict,
  maskTraineeName,
} from '../../utils/quizGenerator';
import { HeroArchetype } from '../HeroArchetype';
import { SorterIntro } from '../views/sorter/SorterIntro';
import { OshiQuizModal } from '../modals/OshiQuizModal';

const allTrainees = traineesData as Trainee[];

const makeSlots = (list: Trainee[]): OshiSlot[] =>
  Array.from({ length: 50 }, (_, idx) => ({
    rank: idx + 1,
    trainee: list[idx] || null,
  }));

describe("Agnes Digital's Oshi Certification Exam", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('quizGenerator utilities', () => {
    it("masks trainee full names and distinctive tokens with '???' without leaking answers", () => {
      const oguri = allTrainees.find((t) => t.id === 'oguri-cap')!;
      const masked = maskTraineeName(
        `Oguri Cap (${oguri.nameJp}) loves eating! Oguri never stops.`,
        oguri
      );
      expect(masked).not.toMatch(/oguri/i);
      expect(masked).not.toContain(oguri.nameJp);
      expect(masked).toContain('???');
    });

    it('defines all 5 difficulty leagues with expected pools, question counts, and multipliers', () => {
      expect(QUIZ_LEAGUES.open.questionCount).toBe(3);
      expect(QUIZ_LEAGUES.open.multiplier).toBe(1.0);
      expect(QUIZ_LEAGUES.graded.questionCount).toBe(5);
      expect(QUIZ_LEAGUES.graded.multiplier).toBe(1.5);
      expect(QUIZ_LEAGUES.heroes.questionCount).toBe(10);
      expect(QUIZ_LEAGUES.heroes.multiplier).toBe(2.0);
      expect(QUIZ_LEAGUES.digitan.questionCount).toBe(15);
      expect(QUIZ_LEAGUES.digitan.multiplier).toBe(3.0);
      expect(QUIZ_LEAGUES.john_umamusume.questionCount).toBe(25);
      expect(QUIZ_LEAGUES.john_umamusume.multiplier).toBe(5.0);
    });

    it('generates questions with 4 unique options and 2 wrong pre-selected eliminatedOrder IDs', () => {
      const top15 = allTrainees.filter((t) => t.category === 'playable').slice(0, 15);
      const questions = generateQuizSession(
        top15,
        5,
        [...QUIZ_CATEGORY_ORDER],
        allTrainees,
        'global'
      );
      expect(questions).toHaveLength(5);

      for (const q of questions) {
        expect(q.options).toHaveLength(4);
        const optionIds = new Set(q.options.map((o) => o.id));
        expect(optionIds.size).toBe(4);
        expect(optionIds.has(q.target.id)).toBe(true);
        expect(q.eliminatedOrder).toHaveLength(2);
        expect(q.eliminatedOrder[0]).not.toBe(q.target.id);
        expect(q.eliminatedOrder[1]).not.toBe(q.target.id);
        expect(q.eliminatedOrder[0]).not.toBe(q.eliminatedOrder[1]);
        expect(optionIds.has(q.eliminatedOrder[0])).toBe(true);
        expect(optionIds.has(q.eliminatedOrder[1])).toBe(true);
        expect(q.revealFact.length).toBeGreaterThan(0);
      }
    });

    it('supports customPool for Free Play sessions identically to ranked rosters', () => {
      const custom = allTrainees.filter((t) => t.category === 'playable').slice(20, 32);
      const { pool } = buildLeaguePool('graded', makeSlots([]), allTrainees, custom);
      expect(pool).toHaveLength(12);
      const qs = generateQuizSession(pool, 5, ['colors', 'quote'], allTrainees);
      expect(qs).toHaveLength(5);
      const customIds = new Set(custom.map((t) => t.id));
      for (const q of qs) {
        expect(customIds.has(q.target.id)).toBe(true);
        expect(['colors', 'quote']).toContain(q.category);
      }
    });

    it('calculates decaying speed points with multiplier and streak bonus', () => {
      expect(computeSpeedQuestionPoints(30, 1.0, 0, true)).toBe(1000);
      expect(computeSpeedQuestionPoints(0, 1.0, 0, true)).toBe(100);
      expect(computeSpeedQuestionPoints(15, 2.0, 3, true)).toBe(1250);
      expect(computeSpeedQuestionPoints(28, 3.0, 4, false)).toBe(0);
    });

    it('returns calibrated league verdicts across all 5 tiers and unlocks Secret Boss at >= 4/15', () => {
      expect(getLeagueVerdict('open', 3, 3).rank).toBe('S');
      expect(getLeagueVerdict('open', 2, 3).rank).toBe('B');
      expect(getLeagueVerdict('open', 1, 3).rank).toBe('D');
      expect(getLeagueVerdict('open', 0, 3).rank).toBe('F');

      expect(getLeagueVerdict('graded', 5, 5).rank).toBe('S+');
      expect(getLeagueVerdict('graded', 4, 5).rank).toBe('A');
      expect(getLeagueVerdict('graded', 2, 5).rank).toBe('F');

      expect(getLeagueVerdict('heroes', 9, 10).rank).toBe('S+');
      expect(getLeagueVerdict('heroes', 3, 10).rank).toBe('C');

      expect(getLeagueVerdict('digitan', 10, 15).unlockedSecretBoss).toBe(true);
      expect(getLeagueVerdict('digitan', 4, 15).rank).toBe('A');
      expect(getLeagueVerdict('digitan', 4, 15).unlockedSecretBoss).toBe(true);
      expect(getLeagueVerdict('digitan', 3, 15).unlockedSecretBoss).toBeUndefined();

      expect(getLeagueVerdict('john_umamusume', 15, 25).rank).toBe('EX');
      expect(getLeagueVerdict('john_umamusume', 0, 25).rank).toBe('F');
    });
  });

  describe('Quiz Triggers (HeroArchetype & SorterIntro)', () => {
    const sampleArchetype = {
      title: 'The Pace Chaser Tactician',
      badge: '👑 TRACEN ARCHETYPE',
      description: 'Balanced speed and stamina.',
      strategy: 'Always right behind the leaders.',
      gradient: 'from-pink-600 to-rose-700',
      border: 'border-pink-400/30',
      accent: 'text-pink-200',
    };

    it('locks Dashboard Quiz button below 10 Oshis and unlocks at >= 10 Oshis', () => {
      const onOpenQuiz = vi.fn();
      const { rerender } = render(
        <HeroArchetype
          archetype={sampleArchetype}
          activeCount={7}
          totalRosterCount={7}
          onFillMore={vi.fn()}
          onOpenWrapped={vi.fn()}
          onOpenQuiz={onOpenQuiz}
        />
      );

      const lockedBtn = screen.getByRole('button', { name: /Oshi Knowledge Quiz/i });
      expect(lockedBtn).toBeDisabled();
      expect(lockedBtn).toHaveAttribute('title', expect.stringContaining('7/10'));

      rerender(
        <HeroArchetype
          archetype={sampleArchetype}
          activeCount={12}
          totalRosterCount={12}
          onFillMore={vi.fn()}
          onOpenWrapped={vi.fn()}
          onOpenQuiz={onOpenQuiz}
        />
      );

      const unlockedBtn = screen.getByRole('button', { name: /Oshi Knowledge Quiz/i });
      expect(unlockedBtn).not.toBeDisabled();
      fireEvent.click(unlockedBtn);
      expect(onOpenQuiz).toHaveBeenCalledTimes(1);
    });

    it('locks SorterIntro Quiz button below 10 Oshis and unlocks at >= 10 Oshis', () => {
      const onOpenQuiz = vi.fn();
      const { rerender } = render(
        <SorterIntro
          totalTrainees={100}
          rankedCount={4}
          hasActiveSession={false}
          activeSessionSummary=""
          onStart={vi.fn()}
          onContinue={vi.fn()}
          onStartOver={vi.fn()}
          onOpenQuiz={onOpenQuiz}
        />
      );

      const lockedBtn = screen.getByRole('button', { name: /Oshi Knowledge Quiz/i });
      expect(lockedBtn).toBeDisabled();
      expect(lockedBtn).toHaveAttribute('title', expect.stringContaining('4/10'));

      rerender(
        <SorterIntro
          totalTrainees={100}
          rankedCount={15}
          hasActiveSession={false}
          activeSessionSummary=""
          onStart={vi.fn()}
          onContinue={vi.fn()}
          onStartOver={vi.fn()}
          onOpenQuiz={onOpenQuiz}
        />
      );

      const unlockedBtn = screen.getByRole('button', { name: /Oshi Knowledge Quiz/i });
      expect(unlockedBtn).not.toBeDisabled();
      fireEvent.click(unlockedBtn);
      expect(onOpenQuiz).toHaveBeenCalledTimes(1);
    });
  });

  describe('OshiQuizModal Exam Flow', () => {
    it('supports 5-tap Digitan easter egg unlock, 10s/20s eliminations, category multi-select, and calibrated Verdict screen', () => {
      vi.useFakeTimers();
      const ranked20 = allTrainees.filter((t) => t.category === 'playable').slice(0, 20);
      const slots = makeSlots(ranked20);

      render(
        <OshiQuizModal
          isOpen
          onClose={vi.fn()}
          slots={slots}
          trainees={allTrainees}
          mode="global"
          portraitLook="casual"
        />
      );

      // Lobby rendered with locked secret boss initially
      expect(screen.getByText(/Locked Secret Boss Challenge/i)).toBeInTheDocument();

      // Tap Agnes Digital chibi 5 times to unlock John Umamusume
      const chibiBtn = screen.getByAltText('Agnes Digital Chibi').closest('button')!;
      for (let i = 0; i < 5; i++) {
        fireEvent.click(chibiBtn);
      }

      expect(localStorage.getItem(DIGITAN_SECRET_BOSS_STORAGE_KEY)).toBe('true');
      expect(screen.getByText(/Secret Boss Unlocked: John Umamusume!/i)).toBeInTheDocument();
      expect(screen.getByText(/John Umamusume — Full/i)).toBeInTheDocument();

      // Switch back to Open League (3 questions) and verify category multi-select prevents 0 selected
      fireEvent.click(screen.getByRole('button', { name: /Open League/i }));
      for (const cat of QUIZ_CATEGORY_ORDER.slice(0, 4)) {
        fireEvent.click(
          screen.getByRole('button', { name: new RegExp(cat === 'secrets' ? 'Tracen Confidential' : cat === 'colors' ? 'Chromatic Instinct' : cat === 'anatomy' ? 'Ear & Tail Tell' : 'Voice in Your Head', 'i') })
        );
      }
      // Last category ("Vital Stats & Campus") should remain locked active if clicked alone
      fireEvent.click(screen.getByRole('button', { name: /Vital Stats & Campus/i }));
      expect(screen.getByText(/Question Categories \(1\/5\)/i)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /All Categories/i }));
      expect(screen.getByText(/Question Categories \(5\/5\)/i)).toBeInTheDocument();

      // Start Open League exam
      fireEvent.click(screen.getByRole('button', { name: /Start Certification Exam/i }));
      expect(screen.getByTestId('quiz-round-progress')).toHaveTextContent('Q 1 / 3');
      expect(screen.getByTestId('quiz-timer')).toHaveTextContent('30.0s');

      // Advance 10.5s -> 1st wrong decoy automatically eliminated
      act(() => {
        vi.advanceTimersByTime(10500);
      });
      expect(screen.getByText('Eliminated • 10s')).toBeInTheDocument();

      // Advance another 10s -> 2nd wrong decoy automatically eliminated
      act(() => {
        vi.advanceTimersByTime(10000);
      });
      expect(screen.getByText('Eliminated • 20s')).toBeInTheDocument();

      // Finish all 3 questions clicking first enabled option
      for (let round = 1; round <= 3; round++) {
        const optionBtns = Array.from(
          screen.getByTestId('quiz-options-grid').querySelectorAll('button')
        ).filter((b) => !b.disabled);
        fireEvent.click(optionBtns[0]);
        const nextBtn = screen.getByRole('button', {
          name: round === 3 ? /See Verdict/i : /^Next$/i,
        });
        fireEvent.click(nextBtn);
      }

      expect(screen.getByTestId('quiz-results-screen')).toBeInTheDocument();
      expect(screen.getByTestId('quiz-final-score')).toHaveTextContent(/[0-3]\/3/);
      expect(screen.getByRole('button', { name: /Copy Exam Result/i })).toBeInTheDocument();

      const savedPBs = JSON.parse(localStorage.getItem(QUIZ_LEAGUE_PB_STORAGE_KEY) || '{}');
      expect(savedPBs.open).toBeDefined();

      const savedStats = JSON.parse(localStorage.getItem(QUIZ_STATS_STORAGE_KEY) || '{}');
      const totalRecorded = Object.values(
        savedStats as Record<string, { correct: number; total: number }>
      ).reduce((sum, entry) => sum + entry.total, 0);
      expect(totalRecorded).toBe(3);
    });
  });
});
