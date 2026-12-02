import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import traineesData from '../../data/trainees.json';
import { Trainee } from '../../types/trainee';
import { OshiSlot } from '../../utils/calculator';
import {
  QUIZ_PB_STORAGE_KEY,
  QUIZ_STATS_STORAGE_KEY,
  formatStopwatchMs,
  generateOshiQuiz,
  getQuizVerdict,
  isNewPersonalBest,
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

describe('Feature C: Oshi Knowledge Quiz', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  describe('quizGenerator utilities', () => {
    it('masks trainee full names and distinctive tokens without leaking answers', () => {
      const oguri = allTrainees.find((t) => t.id === 'oguri-cap')!;
      const masked = maskTraineeName(
        `Oguri Cap (${oguri.nameJp}) loves eating! Oguri never stops.`,
        oguri
      );
      expect(masked).not.toMatch(/oguri/i);
      expect(masked).not.toContain(oguri.nameJp);
      expect(masked).toContain('[???]');
    });

    it('formats stopwatch milliseconds cleanly as 00.00s', () => {
      expect(formatStopwatchMs(0)).toBe('00.00s');
      expect(formatStopwatchMs(4325)).toBe('04.32s');
      expect(formatStopwatchMs(61290)).toBe('61.29s');
    });

    it('evaluates Personal Best by higher score first, then faster elapsedMs tie-breaker', () => {
      expect(isNewPersonalBest({ correctCount: 3, elapsedMs: 12000 }, null)).toBe(true);
      const prev = { correctCount: 4, elapsedMs: 9500, updatedAt: '2026-01-01T00:00:00Z' };
      expect(isNewPersonalBest({ correctCount: 5, elapsedMs: 25000 }, prev)).toBe(true);
      expect(isNewPersonalBest({ correctCount: 3, elapsedMs: 2000 }, prev)).toBe(false);
      expect(isNewPersonalBest({ correctCount: 4, elapsedMs: 8200 }, prev)).toBe(true);
      expect(isNewPersonalBest({ correctCount: 4, elapsedMs: 9500 }, prev)).toBe(false);
    });

    it('returns Agnes Digital dynamic verdicts and matching chibi assets', () => {
      const v5 = getQuizVerdict(5, 5);
      expect(v5.title).toBe('Certified Oshi Connoisseur 🌸');
      expect(v5.chibiSrc).toBe('/chibis/AgnesDigitalChibi1-2.png');

      const v4 = getQuizVerdict(4, 5);
      expect(v4.title).toBe('Dedicated Trainer ✨');
      expect(v4.chibiSrc).toBe('/chibis/AgnesDigitalChibi1.png');

      const v1 = getQuizVerdict(1, 5);
      expect(v1.title).toBe('Fake Fan Exposed 💀');
      expect(v1.chibiSrc).toBe('/chibis/AgnesDigitalChibi1.png');
    });

    it('draws 5 questions strictly from the Top 20 Oshis with 4 unique options each', () => {
      const ranked30 = allTrainees.filter((t) => t.category === 'playable').slice(0, 30);
      const top20Ids = new Set(ranked30.slice(0, 20).map((t) => t.id));
      const allRankedIds = new Set(ranked30.map((t) => t.id));

      const questions = generateOshiQuiz(makeSlots(ranked30), allTrainees, 'global', 5);
      expect(questions).toHaveLength(5);

      for (const q of questions) {
        expect(top20Ids.has(q.correctTrainee.id)).toBe(true);
        expect(q.options).toHaveLength(4);
        const optionIds = new Set(q.options.map((o) => o.id));
        expect(optionIds.size).toBe(4);
        expect(optionIds.has(q.correctTrainee.id)).toBe(true);
        q.options.forEach((opt) => {
          expect(allRankedIds.has(opt.id)).toBe(true);
        });
      }
    });

    it('automatically skips categories where fewer than 4 ranked trainees have valid data', () => {
      const base = allTrainees.filter((t) => t.category === 'playable').slice(0, 12);
      // Strip careerRivals and secrets so fewer than 4 have valid data for those categories
      const stripped: Trainee[] = base.map((t, idx) => ({
        ...t,
        bio: {
          ...t.bio,
          secrets: idx < 2 ? t.bio.secrets : [],
          careerRivals: idx < 2 ? t.bio.careerRivals : [],
        },
      }));

      const questions = generateOshiQuiz(makeSlots(stripped), stripped, 'global', 5);
      expect(questions).toHaveLength(5);
      expect(questions.some((q) => q.category === 'secret')).toBe(false);
      expect(questions.some((q) => q.category === 'rivals')).toBe(false);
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

  describe('OshiQuizModal end-to-end flow', () => {
    it('plays 5 rounds, saves PB & category stats, renders Agnes Digital verdict, and submits gracefully to /api/leaderboard', async () => {
      const ranked20 = allTrainees.filter((t) => t.category === 'playable').slice(0, 20);
      const slots = makeSlots(ranked20);

      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
      });
      global.fetch = fetchMock as unknown as typeof fetch;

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

      expect(screen.getByTestId('quiz-round-progress')).toHaveTextContent('Round 1 / 5');
      expect(screen.getByTestId('quiz-stopwatch')).toHaveTextContent(/\d{2}\.\d{2}s/);

      // Play through all 5 rounds
      for (let round = 1; round <= 5; round++) {
        expect(screen.getByTestId('quiz-round-progress')).toHaveTextContent(`Round ${round} / 5`);
        const optionsGrid = screen.getByTestId('quiz-options-grid');
        const optionButtons = optionsGrid.querySelectorAll('button');
        expect(optionButtons).toHaveLength(4);

        fireEvent.click(optionButtons[0]);

        const nextBtn = screen.getByRole('button', {
          name: round === 5 ? /See Results/i : /^Next$/i,
        });
        fireEvent.click(nextBtn);
      }

      // Verify results screen + localStorage persistence
      expect(screen.getByTestId('quiz-results-screen')).toBeInTheDocument();
      expect(screen.getByTestId('quiz-final-score')).toHaveTextContent(/[0-5] \/ 5/);
      expect(screen.getByText(/New Personal Best!/i)).toBeInTheDocument();
      expect(screen.getByAltText('Agnes Digital Quiz Verdict')).toBeInTheDocument();

      const savedPB = JSON.parse(localStorage.getItem(QUIZ_PB_STORAGE_KEY) || 'null');
      expect(savedPB).not.toBeNull();
      expect(typeof savedPB.correctCount).toBe('number');
      expect(typeof savedPB.elapsedMs).toBe('number');

      const savedStats = JSON.parse(localStorage.getItem(QUIZ_STATS_STORAGE_KEY) || '{}');
      const totalRecorded = Object.values(
        savedStats as Record<string, { correct: number; total: number }>
      ).reduce((sum, entry) => sum + entry.total, 0);
      expect(totalRecorded).toBe(5);

      // Submit to Hall of Fame -> graceful fallback on 404
      const nameInput = screen.getByLabelText('Trainer Name for Quiz Hall of Fame');
      fireEvent.change(nameInput, { target: { value: 'Spica Ace' } });
      fireEvent.click(screen.getByRole('button', { name: /Post Score/i }));

      await waitFor(() => {
        expect(screen.getByRole('status')).toHaveTextContent(/launching soon/i);
      });

      expect(fetchMock).toHaveBeenCalledWith(
        '/api/leaderboard',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
      );
      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body).toEqual(
        expect.objectContaining({
          action: 'submit_quiz',
          trainerName: 'Spica Ace',
          topOshiId: ranked20[0].id,
          correctCount: savedPB.correctCount,
        })
      );
      expect(typeof body.voterId).toBe('string');
      expect(typeof body.elapsedMs).toBe('number');
      expect(body.categoryResults).toBeDefined();

      // Play Again resets to Round 1 / 5
      fireEvent.click(screen.getByRole('button', { name: /Play Again/i }));
      expect(screen.getByTestId('quiz-round-progress')).toHaveTextContent('Round 1 / 5');
    });

    it('shows confirmed status when POST /api/leaderboard responds 200 OK', async () => {
      const ranked20 = allTrainees.filter((t) => t.category === 'playable').slice(0, 20);
      const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
      global.fetch = fetchMock as unknown as typeof fetch;

      render(
        <OshiQuizModal
          isOpen
          onClose={vi.fn()}
          slots={makeSlots(ranked20)}
          trainees={allTrainees}
        />
      );

      for (let round = 1; round <= 5; round++) {
        const optionButtons = screen.getByTestId('quiz-options-grid').querySelectorAll('button');
        fireEvent.click(optionButtons[0]);
        fireEvent.click(
          screen.getByRole('button', { name: round === 5 ? /See Results/i : /^Next$/i })
        );
      }

      fireEvent.change(screen.getByLabelText('Trainer Name for Quiz Hall of Fame'), {
        target: { value: 'Digital Fan' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Post Score/i }));

      await waitFor(() => {
        expect(screen.getByRole('status')).toHaveTextContent(/Posted as Digital Fan/i);
      });
    });
  });
});
