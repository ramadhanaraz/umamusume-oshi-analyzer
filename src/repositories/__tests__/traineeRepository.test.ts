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

  it('resolves legacy V1 Matikane slugs via repository lookup', async () => {
    const mambo = await repo.getTraineeById('matikane-tannhauser');
    const fuku = await repo.getTraineeById('matikane-fukukitaru');
    expect(mambo?.id).toBe('matikanetannhauser');
    expect(mambo?.raceImage).toBe('/trainees/062_106201_Matikane_Tannhauser.png');
    expect(fuku?.id).toBe('matikanefukukitaru');
    expect(fuku?.raceImage).toBe('/trainees/056_105601_Matikane_Fukukitaru.png');
  });

  it('includes playable JP Umas, Global flags, NPC Umas, dual portraits, colors, and bios', async () => {
    const all = await repo.getAllTrainees();
    const playable = all.filter((t) => t.isPlayable);
    const global = all.filter((t) => t.isReleasedGlobal);
    const npcs = all.filter((t) => !t.isPlayable);
    const localPortraits = all.filter((t) => t.raceImage.startsWith('/trainees/'));

    expect(playable.length).toBeGreaterThanOrEqual(135);
    expect(global.length).toBeGreaterThan(50);
    expect(npcs.length).toBeGreaterThan(0);
    expect(localPortraits.length).toBe(133);

    const specialWeek = await repo.getTraineeById('special-week');
    expect(specialWeek?.colors.primary).toMatch(/^#[0-9A-F]{6}$/);
    expect(specialWeek?.casualImage).toContain('1001_000001.png');
    expect(specialWeek?.bio.measurements).toContain('B');
    expect(specialWeek?.bio.secrets.length).toBeGreaterThan(0);

    const foreverYoung = await repo.getTraineeById('forever-young');
    expect(foreverYoung?.isPlayable).toBe(false);
    expect(foreverYoung?.casualImage).toBeNull();
    expect(foreverYoung?.raceImage).toContain('1138_000001.png');
  });
});
