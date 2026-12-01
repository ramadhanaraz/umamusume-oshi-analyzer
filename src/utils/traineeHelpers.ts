import { Trainee, PortraitLookMode, PoolFilterMode } from '../types/trainee';

/**
 * Legacy V1 trainee slug aliases for backward-compatible LocalStorage hydration
 * and shared URL decoding.
 */
export const LEGACY_TRAINEE_ID_ALIASES: Record<string, string> = {
  'matikane-tannhauser': 'matikanetannhauser',
  'matikane-fukukitaru': 'matikanefukukitaru',
};

/**
 * Normalizes legacy V1 trainee IDs to canonical V2 slugs.
 */
export function normalizeTraineeId(id: string): string {
  if (typeof id !== 'string') return '';
  const trimmed = id.trim();
  return LEGACY_TRAINEE_ID_ALIASES[trimmed] ?? trimmed;
}

/**
 * Resolves the appropriate portrait URL for a trainee given the active portrait look.
 * Automatically falls back to `raceImage` for NPCs where `casualImage` is null.
 */
export function getTraineePortrait(
  trainee: Pick<Trainee, 'raceImage' | 'casualImage' | 'image'>,
  lookMode: PortraitLookMode = 'race'
): string {
  if (lookMode === 'casual' && trainee.casualImage) {
    return trainee.casualImage;
  }
  return trainee.raceImage || trainee.image || '';
}

/**
 * Checks whether a trainee belongs to the selected server/pool filter.
 */
export function matchesPoolFilter(
  trainee: Pick<Trainee, 'isPlayable' | 'isReleasedGlobal'>,
  poolFilter: PoolFilterMode
): boolean {
  switch (poolFilter) {
    case 'jpPlayable':
      return trainee.isPlayable === true;
    case 'globalOnly':
      return trainee.isPlayable === true && trainee.isReleasedGlobal === true;
    case 'upcoming':
      return trainee.isPlayable === false;
    case 'all':
    default:
      return true;
  }
}
