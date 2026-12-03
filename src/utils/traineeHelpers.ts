import { Trainee, TraineeCategory, PortraitLookMode, PoolFilterMode } from '../types/trainee';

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
 * Resolves the appropriate local portrait path for a trainee given the active portrait look.
 * Automatically falls back to `raceImage` when `casualImage` is null.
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
 * Resolves a trainee's category ('playable' | 'upcoming' | 'npc' | 'human') safely.
 */
export function getTraineeCategory(
  trainee: Pick<Trainee, 'category' | 'isPlayable' | 'charaId'>
): TraineeCategory {
  if (trainee.category) return trainee.category;
  if (trainee.isPlayable) return 'playable';
  if (trainee.charaId >= 9000) return 'human';
  return trainee.charaId >= 2000 ? 'npc' : 'upcoming';
}

/**
 * Checks whether a trainee belongs to the selected server/pool filter.
 * Note: 'all' (All Umas) is scoped to Umamusume (playable + upcoming + npc), excluding Staff / Human.
 */
export function matchesPoolFilter(
  trainee: Pick<Trainee, 'category' | 'isPlayable' | 'isReleasedGlobal' | 'charaId'>,
  poolFilter: PoolFilterMode
): boolean {
  const cat = getTraineeCategory(trainee);
  switch (poolFilter) {
    case 'jpPlayable':
      return cat === 'playable';
    case 'globalOnly':
      return cat === 'playable' && trainee.isReleasedGlobal === true;
    case 'upcoming':
      return cat === 'upcoming';
    case 'npc':
      return cat === 'npc';
    case 'human':
      return cat === 'human';
    case 'all':
    default:
      return cat === 'playable' || cat === 'upcoming' || cat === 'npc';
  }
}

const MONTH_NAME_TO_INDEX: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

/**
 * Parses a formatted birthday like "May 2" into { month: 5, day: 2, dayOfYear: 502 }.
 */
export function parseBirthday(birthday?: string): {
  month: number;
  day: number;
  sortKey: number;
} | null {
  if (!birthday) return null;
  const match = birthday.trim().match(/^([A-Za-z]+)\s+(\d{1,2})$/);
  if (!match) return null;
  const month = MONTH_NAME_TO_INDEX[match[1].toLowerCase()];
  const day = parseInt(match[2], 10);
  if (!month || isNaN(day) || day < 1 || day > 31) return null;
  return { month, day, sortKey: month * 100 + day };
}

/**
 * Extracts the starting active year from a realHorse.active string (e.g. "1997-1999" -> 1997).
 */
export function parseActiveStartYear(active?: string): number | null {
  if (!active) return null;
  const match = active.match(/(\d{4})/);
  if (!match) return null;
  const year = parseInt(match[1], 10);
  return isNaN(year) ? null : year;
}

export type ActiveDecadeBucket = '1970s-80s' | '1990s' | '2000s' | '2010s+';

export function getActiveDecadeBucket(active?: string): ActiveDecadeBucket | null {
  const year = parseActiveStartYear(active);
  if (year === null) return null;
  if (year < 1990) return '1970s-80s';
  if (year < 2000) return '1990s';
  if (year < 2010) return '2000s';
  return '2010s+';
}

/**
 * Parses a race record string like "10-4-2-1" into structured podium stats.
 */
export function parseRaceRecord(record?: string): {
  first: number;
  second: number;
  third: number;
  unplaced: number;
  totalStarts: number;
} | null {
  if (!record) return null;
  const parts = record
    .trim()
    .split('-')
    .map((n) => parseInt(n.trim(), 10));
  if (parts.length < 4 || parts.some((n) => isNaN(n) || n < 0)) return null;
  const [first, second, third, unplaced] = parts;
  return {
    first,
    second,
    third,
    unplaced,
    totalStarts: first + second + third + unplaced,
  };
}

const MONTHS_SHORT_LIST = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats an ISO date string like "2026-08-24" into "Aug 24, 2026".
 */
export function formatReleaseDateShort(iso?: string | null): string {
  if (!iso || !iso.trim()) return '';
  const parts = iso.trim().split('-');
  if (parts.length !== 3) return iso.trim();
  const [y, m, d] = parts.map((p) => parseInt(p, 10));
  if (isNaN(y) || isNaN(m) || isNaN(d)) return iso.trim();
  const monthLabel = MONTHS_SHORT_LIST[m - 1];
  return monthLabel ? `${monthLabel} ${d}, ${y}` : iso.trim();
}

/**
 * Resolves a human-friendly expected release label for Upcoming Umas,
 * falling back to "Expected Release: TBA" when no date is announced.
 */
export function getExpectedReleaseLabel(
  trainee: Pick<Trainee, 'release'>
): string {
  const jp = formatReleaseDateShort(trainee.release?.jpDate);
  if (jp) return `Expected Release: ${jp}`;
  const est = formatReleaseDateShort(trainee.release?.globalEstimatedDate);
  if (est) return `Expected Release: Est. ${est}`;
  const gl = formatReleaseDateShort(trainee.release?.globalDate);
  if (gl) return `Expected Release: ${gl}`;
  return 'Expected Release: TBA';
}

/**
 * Returns full human-readable native A/S aptitude summary tags (Surface, Distance, Style)
 * shared consistently across DatabaseView cards and OshiBioModal collapsed aptitude headers.
 */
export function getNativeAAptitudeTags(
  trainee: Pick<Trainee, 'surface' | 'distance' | 'style'>,
  mode: 'global' | 'jp' = 'global'
): { label: string; grade: 'S' | 'A' }[] {
  const isJp = mode === 'jp';
  const tags: { label: string; grade: 'S' | 'A' }[] = [];

  const surfaceEntries: Array<['turf' | 'dirt', string]> = [
    ['turf', isJp ? '芝' : 'Turf'],
    ['dirt', isJp ? 'ダート' : 'Dirt'],
  ];
  for (const [key, label] of surfaceEntries) {
    const g = trainee.surface?.[key];
    if (g === 'S' || g === 'A') tags.push({ label, grade: g });
  }

  const distEntries: Array<['short' | 'mile' | 'medium' | 'long', string]> = [
    ['short', isJp ? '短距離' : 'Sprint'],
    ['mile', isJp ? 'マイル' : 'Mile'],
    ['medium', isJp ? '中距離' : 'Medium'],
    ['long', isJp ? '長距離' : 'Long'],
  ];
  for (const [key, label] of distEntries) {
    const g = trainee.distance?.[key];
    if (g === 'S' || g === 'A') tags.push({ label, grade: g });
  }

  const styleEntries: Array<['front' | 'pace' | 'late' | 'end', string]> = [
    ['front', isJp ? '逃げ' : 'Front'],
    ['pace', isJp ? '先行' : 'Pace'],
    ['late', isJp ? '差し' : 'Late'],
    ['end', isJp ? '追込' : 'End'],
  ];
  for (const [key, label] of styleEntries) {
    const g = trainee.style?.[key];
    if (g === 'S' || g === 'A') tags.push({ label, grade: g });
  }

  return tags;
}

