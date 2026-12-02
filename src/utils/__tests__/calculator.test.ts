import { describe, it, expect } from 'vitest';
import { calculateAnalysis, computeRosterBaseline, getRankWeight } from '../calculator';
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
    expect(result.archetype.badge).toContain('Waiting for Your Top 50');
    expect(result.archetype.title).toBe('Pick Your Oshis');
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

  it('excludes upcoming, story NPC, and human staff characters from aptitude math without skewing percentages', () => {
    const playable = TRAINEES.find((t) => t.id === 'special-week')!;
    const upcoming = TRAINEES.find((t) => t.category === 'upcoming')!;
    const npc = TRAINEES.find((t) => t.category === 'npc')!;
    const human = TRAINEES.find((t) => t.category === 'human')!;
    expect(upcoming).toBeDefined();
    expect(npc).toBeDefined();
    expect(human).toBeDefined();

    const slotsPlayableOnly = Array.from({ length: 50 }, (_, i) => ({
      rank: i + 1,
      trainee: i === 0 ? playable : null,
    }));
    const slotsWithNonPlayable = Array.from({ length: 50 }, (_, i) => ({
      rank: i + 1,
      trainee: i === 0 ? playable : i === 1 ? upcoming : i === 2 ? npc : i === 3 ? human : null,
    }));

    const baseRes = calculateAnalysis(slotsPlayableOnly, 'global', 'tiered', 'allGrades');
    const mixedRes = calculateAnalysis(slotsWithNonPlayable, 'global', 'tiered', 'allGrades');

    expect(mixedRes.activeCount).toBe(4);
    expect(mixedRes.playableCount).toBe(1);
    expect(mixedRes.excludedNpcCount).toBe(3);
    expect(mixedRes.styleRaw).toEqual(baseRes.styleRaw);
    expect(mixedRes.distanceRaw).toEqual(baseRes.distanceRaw);
    expect(mixedRes.surfaceRaw).toEqual(baseRes.surfaceRaw);
    expect(mixedRes.stylePct).toEqual(baseRes.stylePct);
  });

  it('respects official 4-tier Top 5 / Top 15 / Top 30 / Top 50 analysis scopes', () => {
    const playableList = TRAINEES.filter((t) => t.isPlayable).slice(0, 35);
    const slots = Array.from({ length: 50 }, (_, i) => ({
      rank: i + 1,
      trainee: playableList[i] || null,
    }));

    const top5 = calculateAnalysis(slots, 'global', 'equal', 'aOnly', 5);
    const top15 = calculateAnalysis(slots, 'global', 'equal', 'aOnly', 15);
    const top30 = calculateAnalysis(slots, 'global', 'equal', 'aOnly', 30);
    const top50 = calculateAnalysis(slots, 'global', 'equal', 'aOnly', 50);

    expect(top5.activeCount).toBe(5);
    expect(top15.activeCount).toBe(15);
    expect(top30.activeCount).toBe(30);
    expect(top50.activeCount).toBe(35);
    expect(top5.scope).toBe(5);
    expect(top15.scope).toBe(15);
    expect(top30.scope).toBe(30);
    expect(top50.scope).toBe(50);
  });

  it('computes dynamic Playable Roster Baseline and Roster-Equalized shares with lift/delta metrics', () => {
    const baseline = computeRosterBaseline(TRAINEES, 'aOnly');
    expect(baseline.playableCount).toBeGreaterThanOrEqual(135);
    const styleSum =
      baseline.stylePct.front +
      baseline.stylePct.pace +
      baseline.stylePct.late +
      baseline.stylePct.end;
    expect(styleSum).toBeCloseTo(100, 1);

    // Build a 100% Front-Runner / Dirt-heavy sample roster to verify equalization boosts underrepresented niches
    const frontRunners = TRAINEES.filter((t) => t.isPlayable && t.style.front === 'A').slice(0, 5);
    const slots = Array.from({ length: 50 }, (_, i) => ({
      rank: i + 1,
      trainee: frontRunners[i] || null,
    }));

    const rawRes = calculateAnalysis(slots, 'global', 'equal', 'aOnly', 5, 'raw');
    const eqRes = calculateAnalysis(slots, 'global', 'equal', 'aOnly', 5, 'equalized');

    expect(rawRes.distributionBasis).toBe('raw');
    expect(eqRes.distributionBasis).toBe('equalized');

    // Front Runners are scarcer than Pace/Late in the overall roster -> lift > 1.0
    expect(eqRes.styleLift.front).toBeGreaterThan(1.0);
    expect(eqRes.displayStylePct.front).toBeGreaterThanOrEqual(rawRes.displayStylePct.front);

    // Equalized percentages should still normalize to ~100%
    const eqSum =
      eqRes.displayStylePct.front +
      eqRes.displayStylePct.pace +
      eqRes.displayStylePct.late +
      eqRes.displayStylePct.end;
    expect(eqSum).toBeGreaterThanOrEqual(99);
    expect(eqSum).toBeLessThanOrEqual(101);
  });
});
