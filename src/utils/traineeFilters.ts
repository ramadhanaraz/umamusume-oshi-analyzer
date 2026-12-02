import { Trainee, TerminologyMode, PoolFilterMode } from '../types/trainee';
import {
  matchesPoolFilter,
  parseBirthday,
  parseActiveStartYear,
  getActiveDecadeBucket,
  ActiveDecadeBucket,
} from './traineeHelpers';
import { BirthdayRange, isBirthdayInRange } from '../components/common/BirthdayRangeCalendar';

export type AptitudeFilterTag =
  | 'turf'
  | 'dirt'
  | 'front'
  | 'pace'
  | 'late'
  | 'end'
  | 'short'
  | 'mile'
  | 'medium'
  | 'long';

export type TraineeSortKey =
  | 'catalog'
  | 'name'
  | 'height'
  | 'bust'
  | 'waist'
  | 'hip'
  | 'shoes'
  | 'birthday'
  | 'jpRelease'
  | 'globalRelease'
  | 'irlEra'
  | 'rlEarnings'
  | 'rlWins';

export type SortDirection = 'asc' | 'desc';

export type ShoeSizeFilter = 'all' | 'petite' | 'standard' | 'large' | 'asymmetrical';
export type HeightBracketFilter = 'all' | 'smol' | 'average' | 'tall';
export type RlStatusFilter = 'all' | 'alive' | 'passed';
export type DormFilter = 'all' | 'ritto' | 'miho' | 'offcampus';
export type DivisionFilter = 'all' | 'junior' | 'senior';

export interface AdvancedBioFilterState {
  birthdayRange: BirthdayRange;
  selectedDecades: ActiveDecadeBucket[];
  dormFilter: DormFilter;
  divisionFilter: DivisionFilter;
  selectedRarities: (1 | 2 | 3)[];
  shoeSizeFilter: ShoeSizeFilter;
  heightBracketFilter: HeightBracketFilter;
  rlStatusFilter: RlStatusFilter;
}

export const INITIAL_ADVANCED_FILTERS: AdvancedBioFilterState = {
  birthdayRange: { start: null, end: null },
  selectedDecades: [],
  dormFilter: 'all',
  divisionFilter: 'all',
  selectedRarities: [],
  shoeSizeFilter: 'all',
  heightBracketFilter: 'all',
  rlStatusFilter: 'all',
};

export const DECADE_OPTIONS: { id: ActiveDecadeBucket; label: string }[] = [
  { id: '1970s-80s', label: '1970s–80s' },
  { id: '1990s', label: '1990s' },
  { id: '2000s', label: '2000s' },
  { id: '2010s+', label: '2010s+' },
];

export const TRAINEE_SORT_OPTIONS: { id: TraineeSortKey; label: string }[] = [
  { id: 'catalog', label: 'Catalog Order' },
  { id: 'name', label: 'Name (A–Z)' },
  { id: 'height', label: 'Height (cm)' },
  { id: 'shoes', label: 'Shoe Size (cm)' },
  { id: 'bust', label: 'Bust (B)' },
  { id: 'waist', label: 'Waist (W)' },
  { id: 'hip', label: 'Hip (H)' },
  { id: 'birthday', label: 'Birthday (Jan–Dec)' },
  { id: 'jpRelease', label: 'JP Release Date' },
  { id: 'globalRelease', label: 'Global Release Date' },
  { id: 'irlEra', label: 'IRL Active Era' },
  { id: 'rlEarnings', label: 'RL Earnings (JPY)' },
  { id: 'rlWins', label: 'RL Wins' },
];

export interface ParsedShoeSize {
  left: number;
  right: number;
  avg: number;
  max: number;
  min: number;
  isAsymmetrical: boolean;
  displayLabel: string;
}

/**
 * Parses bio.shoes strings like:
 * - "Left: 23.5cm Right: 23.0cm" -> left 23.5, right 23.0, asymmetrical
 * - "Left and right: 26.5cm" -> left 26.5, right 26.5, symmetrical
 */
export function parseShoeSizes(raw?: string | null): ParsedShoeSize | null {
  if (!raw || !raw.trim()) return null;
  const nums = Array.from(raw.matchAll(/(\d+(?:\.\d+)?)\s*cm/gi))
    .map((m) => parseFloat(m[1]))
    .filter((n) => !isNaN(n) && n > 10 && n < 45);

  if (nums.length === 0) return null;

  if (nums.length >= 2) {
    const left = nums[0];
    const right = nums[1];
    const avg = (left + right) / 2;
    const isAsymmetrical = Math.abs(left - right) > 0.01;
    return {
      left,
      right,
      avg,
      max: Math.max(left, right),
      min: Math.min(left, right),
      isAsymmetrical,
      displayLabel: isAsymmetrical ? `L ${left} / R ${right} cm` : `${left} cm`,
    };
  }

  const single = nums[0];
  return {
    left: single,
    right: single,
    avg: single,
    max: single,
    min: single,
    isAsymmetrical: false,
    displayLabel: `${single} cm`,
  };
}

/**
 * Parses JPY earnings from bio.realHorse.earnings (e.g. "¥1,092,620,000").
 */
export function parseEarningsJpy(earnings?: string | null): number | null {
  if (!earnings || !earnings.trim()) return null;
  const yenMatch = earnings.match(/¥\s*([\d,]+)/);
  if (yenMatch?.[1]) {
    const val = parseInt(yenMatch[1].replace(/,/g, ''), 10);
    return isNaN(val) ? null : val;
  }
  return null;
}

export function formatShortJpy(jpy: number): string {
  if (jpy >= 1_000_000_000) {
    return `¥${(jpy / 1_000_000_000).toFixed(2)}B`;
  }
  if (jpy >= 1_000_000) {
    return `¥${Math.round(jpy / 1_000_000)}M`;
  }
  return `¥${jpy.toLocaleString()}`;
}

export function countActiveAdvancedFilters(filters: AdvancedBioFilterState): number {
  let count = 0;
  if (filters.birthdayRange.start) count += 1;
  if (filters.selectedDecades.length > 0) count += 1;
  if (filters.dormFilter !== 'all') count += 1;
  if (filters.divisionFilter !== 'all') count += 1;
  if (filters.selectedRarities.length > 0) count += 1;
  if (filters.shoeSizeFilter !== 'all') count += 1;
  if (filters.heightBracketFilter !== 'all') count += 1;
  if (filters.rlStatusFilter !== 'all') count += 1;
  return count;
}

export function isAptitudeTagViable(tag: AptitudeFilterTag, trainee: Trainee): boolean {
  if (!trainee.isPlayable) return false;
  switch (tag) {
    case 'turf':
      return ['S', 'A'].includes(trainee.surface.turf);
    case 'dirt':
      return ['S', 'A', 'B'].includes(trainee.surface.dirt);
    case 'front':
      return ['S', 'A'].includes(trainee.style.front);
    case 'pace':
      return ['S', 'A'].includes(trainee.style.pace);
    case 'late':
      return ['S', 'A'].includes(trainee.style.late);
    case 'end':
      return ['S', 'A'].includes(trainee.style.end);
    case 'short':
      return ['S', 'A'].includes(trainee.distance.short);
    case 'mile':
      return ['S', 'A'].includes(trainee.distance.mile);
    case 'medium':
      return ['S', 'A'].includes(trainee.distance.medium);
    case 'long':
      return ['S', 'A'].includes(trainee.distance.long);
    default:
      return true;
  }
}

function parseIsoTimestamp(dateStr?: string | null): number | null {
  if (!dateStr || !dateStr.trim()) return null;
  const trimmed = dateStr.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return Date.UTC(
      parseInt(isoMatch[1], 10),
      parseInt(isoMatch[2], 10) - 1,
      parseInt(isoMatch[3], 10)
    );
  }
  const ts = Date.parse(trimmed);
  return isNaN(ts) ? null : ts;
}

export function getTraineeSortMetric(
  trainee: Trainee,
  sortBy: TraineeSortKey,
  mode: TerminologyMode = 'global'
): number | string | null {
  switch (sortBy) {
    case 'catalog':
      return trainee.charaId ?? 999999;
    case 'name':
      return (mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn).toLowerCase();
    case 'height':
      return trainee.bio?.heightCm && trainee.bio.heightCm > 0 ? trainee.bio.heightCm : null;
    case 'shoes': {
      const parsed = parseShoeSizes(trainee.bio?.shoes);
      return parsed ? parsed.avg : null;
    }
    case 'bust':
      return trainee.bio?.threeSizes?.bust && trainee.bio.threeSizes.bust > 0
        ? trainee.bio.threeSizes.bust
        : null;
    case 'waist':
      return trainee.bio?.threeSizes?.waist && trainee.bio.threeSizes.waist > 0
        ? trainee.bio.threeSizes.waist
        : null;
    case 'hip':
      return trainee.bio?.threeSizes?.hip && trainee.bio.threeSizes.hip > 0
        ? trainee.bio.threeSizes.hip
        : null;
    case 'birthday': {
      const b = parseBirthday(trainee.bio?.birthday);
      return b ? b.sortKey : null;
    }
    case 'jpRelease':
      return parseIsoTimestamp(trainee.release?.jpDate);
    case 'globalRelease':
      return parseIsoTimestamp(
        trainee.release?.globalDate || trainee.release?.globalEstimatedDate
      );
    case 'irlEra':
      return parseActiveStartYear(trainee.bio?.realHorse?.active);
    case 'rlEarnings':
      return parseEarningsJpy(trainee.bio?.realHorse?.earnings);
    case 'rlWins':
      return typeof trainee.bio?.realHorse?.wins === 'number'
        ? trainee.bio.realHorse.wins
        : null;
    default:
      return trainee.charaId ?? 999999;
  }
}

export function getTraineeSortBadgeText(
  trainee: Trainee,
  sortBy: TraineeSortKey
): string | null {
  switch (sortBy) {
    case 'height':
      return trainee.bio?.heightCm ? `${trainee.bio.heightCm} cm` : null;
    case 'shoes': {
      const parsed = parseShoeSizes(trainee.bio?.shoes);
      return parsed ? parsed.displayLabel : null;
    }
    case 'bust':
      return trainee.bio?.threeSizes?.bust ? `B${trainee.bio.threeSizes.bust}` : null;
    case 'waist':
      return trainee.bio?.threeSizes?.waist ? `W${trainee.bio.threeSizes.waist}` : null;
    case 'hip':
      return trainee.bio?.threeSizes?.hip ? `H${trainee.bio.threeSizes.hip}` : null;
    case 'birthday':
      return trainee.bio?.birthday || null;
    case 'jpRelease':
      return trainee.release?.jpDate ? `JP ${trainee.release.jpDate}` : null;
    case 'globalRelease':
      if (trainee.release?.globalDate) return `GL ${trainee.release.globalDate}`;
      if (trainee.release?.globalEstimatedDate) return `Est. ${trainee.release.globalEstimatedDate}`;
      return null;
    case 'irlEra':
      return trainee.bio?.realHorse?.active || null;
    case 'rlEarnings': {
      const jpy = parseEarningsJpy(trainee.bio?.realHorse?.earnings);
      return jpy !== null ? formatShortJpy(jpy) : null;
    }
    case 'rlWins':
      return typeof trainee.bio?.realHorse?.wins === 'number'
        ? `${trainee.bio.realHorse.wins}W`
        : null;
    default:
      return null;
  }
}

export interface FilterAndSortOptions {
  poolFilter: PoolFilterMode;
  searchQuery: string;
  selectedAptitudes: AptitudeFilterTag[];
  advanced: AdvancedBioFilterState;
  sortBy: TraineeSortKey;
  sortDir: SortDirection;
  mode?: TerminologyMode;
}

export function filterAndSortTrainees(
  trainees: Trainee[],
  options: FilterAndSortOptions
): Trainee[] {
  const {
    poolFilter,
    searchQuery,
    selectedAptitudes,
    advanced,
    sortBy,
    sortDir,
    mode = 'global',
  } = options;

  const filtered = trainees.filter((trainee) => {
    if (!matchesPoolFilter(trainee, poolFilter)) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchEn = trainee.nameEn?.toLowerCase().includes(q);
      const matchJp = trainee.nameJp?.includes(q);
      const matchDorm = trainee.bio?.dormitory?.toLowerCase().includes(q);
      if (!matchEn && !matchJp && !matchDorm) return false;
    }

    // Aptitude chips
    if (selectedAptitudes.length > 0) {
      const surfaceFilters = selectedAptitudes.filter((f) => ['turf', 'dirt'].includes(f));
      const styleFilters = selectedAptitudes.filter((f) =>
        ['front', 'pace', 'late', 'end'].includes(f)
      );
      const distanceFilters = selectedAptitudes.filter((f) =>
        ['short', 'mile', 'medium', 'long'].includes(f)
      );

      if (surfaceFilters.length > 0 && !surfaceFilters.some((tag) => isAptitudeTagViable(tag, trainee))) {
        return false;
      }
      if (styleFilters.length > 0 && !styleFilters.some((tag) => isAptitudeTagViable(tag, trainee))) {
        return false;
      }
      if (distanceFilters.length > 0 && !distanceFilters.some((tag) => isAptitudeTagViable(tag, trainee))) {
        return false;
      }
    }

    // Birthday Calendar Date Range
    if (advanced.birthdayRange.start) {
      const bday = parseBirthday(trainee.bio?.birthday);
      if (!isBirthdayInRange(bday, advanced.birthdayRange)) return false;
    }

    // IRL Active Decade
    if (advanced.selectedDecades.length > 0) {
      const bucket = getActiveDecadeBucket(trainee.bio?.realHorse?.active);
      if (!bucket || !advanced.selectedDecades.includes(bucket)) return false;
    }

    // Dormitory
    if (advanced.dormFilter !== 'all') {
      const dorm = (trainee.bio?.dormitory || '').toLowerCase();
      if (advanced.dormFilter === 'offcampus') {
        if (dorm.includes('ritto') || dorm.includes('miho')) return false;
      } else if (!dorm.includes(advanced.dormFilter)) {
        return false;
      }
    }

    // Division
    if (advanced.divisionFilter !== 'all') {
      const div = (trainee.bio?.schoolDivision || '').toLowerCase();
      if (!div.includes(advanced.divisionFilter)) return false;
    }

    // Base Rarity
    if (advanced.selectedRarities.length > 0) {
      if (!trainee.isPlayable || !advanced.selectedRarities.includes(trainee.baseRarity)) {
        return false;
      }
    }

    // Shoe Size (bio.shoes)
    if (advanced.shoeSizeFilter !== 'all') {
      const parsed = parseShoeSizes(trainee.bio?.shoes);
      if (!parsed) return false;
      if (advanced.shoeSizeFilter === 'petite' && !(parsed.avg < 22)) return false;
      if (advanced.shoeSizeFilter === 'standard' && !(parsed.avg >= 22 && parsed.avg <= 24)) {
        return false;
      }
      if (advanced.shoeSizeFilter === 'large' && !(parsed.avg > 24)) return false;
      if (advanced.shoeSizeFilter === 'asymmetrical' && !parsed.isAsymmetrical) return false;
    }

    // Height Bracket (bio.heightCm)
    if (advanced.heightBracketFilter !== 'all') {
      const h = trainee.bio?.heightCm;
      if (!h || h <= 0) return false;
      if (advanced.heightBracketFilter === 'smol' && !(h < 150)) return false;
      if (advanced.heightBracketFilter === 'average' && !(h >= 150 && h <= 162)) return false;
      if (advanced.heightBracketFilter === 'tall' && !(h >= 163)) return false;
    }

    // RL Counterpart Status (bio.realHorse.dod)
    if (advanced.rlStatusFilter !== 'all') {
      const dod = trainee.bio?.realHorse?.dod;
      if (!dod) return false;
      if (advanced.rlStatusFilter === 'alive' && dod !== 'Alive') return false;
      if (advanced.rlStatusFilter === 'passed' && dod === 'Alive') return false;
    }

    return true;
  });

  // Deterministic sort with missing values always pushed to bottom
  return [...filtered].sort((a, b) => {
    const valA = getTraineeSortMetric(a, sortBy, mode);
    const valB = getTraineeSortMetric(b, sortBy, mode);

    const missingA = valA === null || valA === undefined || valA === '';
    const missingB = valB === null || valB === undefined || valB === '';
    if (missingA && missingB) return (a.charaId ?? 0) - (b.charaId ?? 0);
    if (missingA) return 1;
    if (missingB) return -1;

    let cmp = 0;
    if (typeof valA === 'string' && typeof valB === 'string') {
      cmp = valA.localeCompare(valB);
    } else {
      cmp = Number(valA) - Number(valB);
    }

    if (cmp === 0) {
      return (a.charaId ?? 0) - (b.charaId ?? 0);
    }
    return sortDir === 'asc' ? cmp : -cmp;
  });
}
