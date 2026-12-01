import { describe, it, expect } from 'vitest';
import { StaticTraineeRepository } from '../traineeRepository';
import { TRAINEES } from '../../data/trainees';

describe('Trainee Repository Layer', () => {
  const repo = new StaticTraineeRepository();

  it('fetches all trainees', async () => {
    const list = await repo.getAllTrainees();
    expect(list.length).toBe(TRAINEES.length);
  });

  it('fetches trainee by ID', async () => {
    const trainee = await repo.getTraineeById('special-week');
    expect(trainee).not.toBeNull();
    expect(trainee?.nameEn).toBe('Special Week');
  });

  it('searches trainees by name/id', async () => {
    const results = await repo.searchTrainees('silence');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].id).toBe('silence-suzuka');
  });

  it('provides portrait URL fallback', () => {
    const fallback = repo.getPortraitUrl(undefined);
    expect(fallback).toBe('/images/trainees/default.jpg');
  });

  it('resolves legacy V1 Matikane slugs to unified local .webp race portraits', async () => {
    const mambo = await repo.getTraineeById('matikane-tannhauser');
    const fuku = await repo.getTraineeById('matikane-fukukitaru');
    expect(mambo?.id).toBe('matikanetannhauser');
    expect(mambo?.raceImage).toBe('/trainees/race/matikanetannhauser.webp');
    expect(fuku?.id).toBe('matikanefukukitaru');
    expect(fuku?.raceImage).toBe('/trainees/race/matikanefukukitaru.webp');
  });

  it('uses zero external media.gametora.com URLs and classifies playable, upcoming, and npc categories', async () => {
    const all = await repo.getAllTrainees();
    const playable = all.filter((t) => t.category === 'playable');
    const global = all.filter((t) => t.isReleasedGlobal);
    const upcoming = all.filter((t) => t.category === 'upcoming');
    const npcs = all.filter((t) => t.category === 'npc');

    expect(playable.length).toBeGreaterThanOrEqual(135);
    expect(global.length).toBeGreaterThan(50);
    expect(upcoming.length).toBeGreaterThan(0);
    expect(npcs.length).toBeGreaterThan(0);

    // Ensure 100% local media serving (zero external hotlinks)
    for (const t of all) {
      expect(t.raceImage).not.toContain('gametora.com');
      expect(t.casualImage || '').not.toContain('gametora.com');
      expect(t.isPlayable).toBe(t.category === 'playable');
      if (t.raceImage) {
        expect(t.raceImage).toMatch(/^\/trainees\/race\/.+\.webp$/);
      }
      if (t.casualImage) {
        expect(t.casualImage).toMatch(/^\/trainees\/casual\/.+\.webp$/);
      }
    }

    const specialWeek = await repo.getTraineeById('special-week');
    expect(specialWeek?.colors.primary).toMatch(/^#[0-9A-F]{6}$/);
    expect(specialWeek?.bio.measurements).toContain('B');
    expect(specialWeek?.bio.secrets.length).toBeGreaterThan(0);

    const foreverYoung = await repo.getTraineeById('forever-young');
    expect(foreverYoung?.isPlayable).toBe(false);
    expect(foreverYoung?.category).toBe('upcoming');

    const happyMeek = await repo.getTraineeById('happy-meek');
    expect(happyMeek?.isPlayable).toBe(false);
    expect(happyMeek?.category).toBe('npc');
  });
});
