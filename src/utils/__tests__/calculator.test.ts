import { describe, it, expect } from 'vitest';
import { calculateAnalysis, getRankWeight } from '../calculator';
import { TRAINEES } from '../../data/trainees';

describe('Calculator Utilities', () => {
  it('calculates correct rank weights', () => {
    expect(getRankWeight(1, 'tiered')).toBe(4.0);
    expect(getRankWeight(10, 'tiered')).toBe(2.5);
    expect(getRankWeight(20, 'tiered')).toBe(1.5);
    expect(getRankWeight(35, 'tiered')).toBe(1.0);

    expect(getRankWeight(1, 'equal')).toBe(1.0);
    expect(getRankWeight(50, 'equal')).toBe(1.0);

    expect(getRankWeight(1, 'linear')).toBe(50);
    expect(getRankWeight(50, 'linear')).toBe(1);
  });

  it('calculates empty analysis correctly', () => {
    const emptySlots = Array.from({ length: 50 }, (_, i) => ({ rank: i + 1, trainee: null }));
    const result = calculateAnalysis(emptySlots);

    expect(result.activeCount).toBe(0);
    expect(result.turfCount).toBe(0);
    expect(result.dirtCount).toBe(0);
    expect(result.archetype.badge).toContain('Stable Initializing');
  });

  it('calculates active roster analysis correctly', () => {
    const slots = Array.from({ length: 50 }, (_, i) => ({
      rank: i + 1,
      trainee: i < 2 ? TRAINEES[i] : null,
    }));
    const result = calculateAnalysis(slots, 'global', 'tiered', 'aOnly');

    expect(result.activeCount).toBe(2);
    expect(result.turfCount).toBeGreaterThan(0);
  });

  it('excludes non-playable NPC Umas from aptitude math without skewing percentages', () => {
    const playable = TRAINEES.find((t) => t.id === 'special-week')!;
    const npc = TRAINEES.find((t) => !t.isPlayable)!;
    expect(npc).toBeDefined();

    const slotsPlayableOnly = Array.from({ length: 50 }, (_, i) => ({
      rank: i + 1,
      trainee: i === 0 ? playable : null,
    }));
    const slotsWithNpc = Array.from({ length: 50 }, (_, i) => ({
      rank: i + 1,
      trainee: i === 0 ? playable : i === 1 ? npc : null,
    }));

    const baseRes = calculateAnalysis(slotsPlayableOnly, 'global', 'tiered', 'allGrades');
    const mixedRes = calculateAnalysis(slotsWithNpc, 'global', 'tiered', 'allGrades');

    expect(mixedRes.activeCount).toBe(2);
    expect(mixedRes.playableCount).toBe(1);
    expect(mixedRes.excludedNpcCount).toBe(1);
    expect(mixedRes.styleRaw).toEqual(baseRes.styleRaw);
    expect(mixedRes.distanceRaw).toEqual(baseRes.distanceRaw);
    expect(mixedRes.surfaceRaw).toEqual(baseRes.surfaceRaw);
    expect(mixedRes.stylePct).toEqual(baseRes.stylePct);
  });

  it('respects Top 10 / Top 25 / Top 50 analysis scopes', () => {
    const playableList = TRAINEES.filter((t) => t.isPlayable).slice(0, 30);
    const slots = Array.from({ length: 50 }, (_, i) => ({
      rank: i + 1,
      trainee: playableList[i] || null,
    }));

    const top10 = calculateAnalysis(slots, 'global', 'equal', 'aOnly', 10);
    const top25 = calculateAnalysis(slots, 'global', 'equal', 'aOnly', 25);
    const top50 = calculateAnalysis(slots, 'global', 'equal', 'aOnly', 50);

    expect(top10.activeCount).toBe(10);
    expect(top25.activeCount).toBe(25);
    expect(top50.activeCount).toBe(30);
    expect(top10.scope).toBe(10);
    expect(top25.scope).toBe(25);
    expect(top50.scope).toBe(50);
  });
});
