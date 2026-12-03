import { Trainee, TerminologyMode, AptitudeGrade } from '../types/trainee';
import { OshiSlot, AnalysisResult } from './calculator';
import { getTraineeCategory, parseActiveStartYear } from './traineeHelpers';
import { parseShoeSizes, ParsedShoeSize } from './traineeFilters';

export interface AuraSwatch {
  rank: number;
  traineeId: string;
  name: string;
  primary: string;
  secondary: string;
}

export interface EraAffinity {
  golden90s: { count: number; pct: number };
  heisei2000s: { count: number; pct: number };
  reiwa2010s: { count: number; pct: number };
  totalDated: number;
  dominantEraLabel: string;
}

export interface DormitoryShare {
  ritto: { count: number; pct: number };
  miho: { count: number; pct: number };
  offCampus: { count: number; pct: number };
  total: number;
  dominantDormLabel: string;
}

export interface TrainerStamp {
  badge: string;
  title: string;
  subtitle: string;
  rarityBreakdown: {
    star1: number;
    star2: number;
    star3: number;
    special: number;
  };
}

export type AptitudeSpecialtyKey =
  | 'Front'
  | 'Pace'
  | 'Late'
  | 'End'
  | 'Sprint'
  | 'Mile'
  | 'Medium'
  | 'Long'
  | 'Turf'
  | 'Dirt';

export interface AptitudeDNA {
  dominantStyle: {
    key: 'front' | 'pace' | 'late' | 'end';
    label: AptitudeSpecialtyKey;
    displayLabel: string;
    pct: number;
  } | null;
  dominantDistance: {
    key: 'short' | 'mile' | 'medium' | 'long';
    label: AptitudeSpecialtyKey;
    displayLabel: string;
    pct: number;
  } | null;
  dominantSurface: {
    key: 'turf' | 'dirt';
    label: AptitudeSpecialtyKey;
    displayLabel: string;
    pct: number;
  } | null;
  stylePct: { front: number; pace: number; late: number; end: number };
  distPct: { short: number; mile: number; medium: number; long: number };
  surfPct: { turf: number; dirt: number };
  membersBySpecialty: Record<AptitudeSpecialtyKey, Trainee[]>;
}

export interface HeightExtremes {
  shortest: Trainee;
  midfield: Trainee;
  tallest: Trainee;
  deltaCm: number;
  brackets: {
    short: Trainee[];
    midfield: Trainee[];
    tall: Trainee[];
  };
}

export interface ThreeSizesExtremes {
  petite: Trainee;
  midfield: Trainee;
  grand: Trainee;
  deltaBust: number;
  deltaWaist: number;
  deltaHip: number;
  brackets: {
    petite: Trainee[];
    midfield: Trainee[];
    grand: Trainee[];
  };
}

export interface ShoeEntry {
  trainee: Trainee;
  leftCm: number;
  rightCm: number;
  maxCm: number;
  isAsymmetric: boolean;
  rawLabel: string;
}

export interface WrappedShoeCabinet {
  smallest: ShoeEntry | null;
  largest: ShoeEntry | null;
  asymmetricList: ShoeEntry[];
}

export interface WeightLoreEntry {
  rank: number;
  trainee: Trainee;
  weightNote: string;
}

export interface DormitoryMembers {
  ritto: Trainee[];
  miho: Trainee[];
  offCampus: Trainee[];
}

export interface ChronologicalTimelineEntry {
  trainee: Trainee;
  rank: number;
  startYear: number;
  endYear: number;
  careerYears: number;
  activeLabel: string;
  decadeLabel: '80s–90s' | '2000s' | '2010s+';
}

export interface TopOshiTeaser {
  maskedQuote: string;
  dormitory: string;
  heightLabel: string;
  birthday: string;
  primaryHex: string;
  secondaryHex: string;
}

export interface OshiWrappedSummary {
  rankedCount: number;
  top5: { rank: number; trainee: Trainee }[];
  crownedOshi: Trainee | null;
  ranksByTraineeId: Record<string, number>;
  auraPalette: {
    swatches: AuraSwatch[];
    gradientCss: string;
    paletteTitle: string;
  };
  aptitudeDNA: AptitudeDNA;
  heightExtremes: HeightExtremes | null;
  threeSizesExtremes: ThreeSizesExtremes | null;
  shoeCabinet: WrappedShoeCabinet;
  weightLore: WeightLoreEntry[];
  dormitoryMembers: DormitoryMembers;
  chronologicalTimeline: ChronologicalTimelineEntry[];
  earliestOshi: ChronologicalTimelineEntry | null;
  latestOshi: ChronologicalTimelineEntry | null;
  topOshiTeaser: TopOshiTeaser | null;
  extremes: {
    shortest: { trainee: Trainee; heightCm: number } | null;
    tallest: { trainee: Trainee; heightCm: number } | null;
    smallest3Sizes: { trainee: Trainee; measurements: string; bust: number } | null;
    largest3Sizes: { trainee: Trainee; measurements: string; bust: number } | null;
    shoeCabinet: {
      smallest: { trainee: Trainee; parsed: ParsedShoeSize } | null;
      largest: { trainee: Trainee; parsed: ParsedShoeSize } | null;
      asymmetricalCount: number;
      asymmetricalSamples: Trainee[];
    };
    funniestWeightNote: { trainee: Trainee; rank: number; weightNote: string } | null;
  };
  eraAffinity: EraAffinity;
  dormitoryShare: DormitoryShare;
  trainerStamp: TrainerStamp;
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = (hex || '#EC4899').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { h: 330, s: 75, l: 60 };
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

function generatePaletteTitle(swatches: AuraSwatch[]): string {
  if (swatches.length === 0) return 'Tracen Twilight Palette';
  const hsls = swatches.map((s) => hexToHsl(s.primary));
  const avgS = hsls.reduce((sum, c) => sum + c.s, 0) / hsls.length;
  const avgL = hsls.reduce((sum, c) => sum + c.l, 0) / hsls.length;

  let sinSum = 0;
  let cosSum = 0;
  for (const c of hsls) {
    const rad = (c.h * Math.PI) / 180;
    sinSum += Math.sin(rad);
    cosSum += Math.cos(rad);
  }
  const rLen = Math.hypot(sinSum, cosSum) / hsls.length;
  const meanHue = ((Math.atan2(sinSum, cosSum) * 180) / Math.PI + 360) % 360;

  if (avgS < 22) return 'Monochrome Velvet Nocturne';
  if (rLen < 0.32) return 'Chromatic Tracen Prism';

  if (meanHue >= 315 || meanHue < 18) {
    return avgL > 58 ? 'Sakura Ribbon Radiance' : 'Crimson Turf Finale';
  }
  if (meanHue >= 18 && meanHue < 68) {
    return 'Golden Starlight Fanfare';
  }
  if (meanHue >= 68 && meanHue < 168) {
    return 'Emerald Homestretch Breeze';
  }
  if (meanHue >= 168 && meanHue < 252) {
    return 'Azure Sky Sprint';
  }
  return 'Amethyst Encore Glow';
}

function scoreWeightNoteHumor(note: string): number {
  const trimmed = note.trim();
  if (!trimmed) return -1;
  const lower = trimmed.toLowerCase();
  if (lower === 'secret' || lower === 'unknown' || lower === 'no change' || lower === '-') {
    return 1;
  }
  let score = Math.min(25, trimmed.length * 0.45);
  const funnyKeywords = [
    'fluctuat',
    'nerve',
    'carrot',
    'snack',
    'eat',
    'appetite',
    'refus',
    'classified',
    'unmeasur',
    'mystery',
    'top secret',
    'slight',
    'muscle',
    'tail',
    'sweet',
    'ramen',
    'cake',
    'perfect',
    'ideal',
    '!',
    '?',
  ];
  for (const kw of funnyKeywords) {
    if (lower.includes(kw)) score += 12;
  }
  return score;
}

function isNotableWeightNote(note?: string): boolean {
  if (!note) return false;
  const lower = note.trim().toLowerCase();
  if (!lower) return false;
  return (
    lower !== 'no change' &&
    lower !== 'unknown' &&
    lower !== 'none' &&
    lower !== '-' &&
    lower !== 'n/a'
  );
}

function parseYearFromDob(dob?: string): number | null {
  if (!dob) return null;
  const match = dob.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? parseInt(match[1], 10) : null;
}

function parseActiveRangeYears(active?: string): {
  startYear: number;
  endYear: number;
  careerYears: number;
} | null {
  if (!active || !active.trim()) return null;
  const matches = Array.from(active.matchAll(/(19\d{2}|20\d{2})/g)).map((m) =>
    parseInt(m[1], 10)
  );
  if (matches.length === 0) return null;
  const startYear = matches[0];
  const rawEnd = matches.length >= 2 ? matches[matches.length - 1] : startYear;
  const endYear = Math.max(startYear, rawEnd);
  const careerYears = Math.max(1, endYear - startYear + 1);
  return { startYear, endYear, careerYears };
}

function normalizeThreeWayPct(a: number, b: number, c: number): [number, number, number] {
  const total = a + b + c;
  if (total <= 0) return [0, 0, 0];
  const pA = Math.round((a / total) * 100);
  const pB = Math.round((b / total) * 100);
  const pC = Math.max(0, 100 - pA - pB);
  return [pA, pB, pC];
}

function splitTertiles<T>(items: T[]): [T[], T[], T[]] {
  const n = items.length;
  if (n === 0) return [[], [], []];
  if (n === 1) return [[items[0]], [], []];
  if (n === 2) return [[items[0]], [], [items[1]]];
  const cut1 = Math.ceil(n / 3);
  const cut2 = Math.ceil((2 * n) / 3);
  return [items.slice(0, cut1), items.slice(cut1, cut2), items.slice(cut2)];
}

function isNativeAS(grade?: AptitudeGrade): boolean {
  return grade === 'S' || grade === 'A';
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskTraineeNameInQuote(quote: string | undefined, trainee: Trainee): string {
  const raw = quote?.trim();
  if (!raw) {
    return 'Waiting quietly behind the Tracen spotlight...';
  }
  let masked = raw;
  const baseNameEn = (trainee.nameEn || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const candidates = new Set<string>();
  if (trainee.nameEn?.trim()) candidates.add(trainee.nameEn.trim());
  if (baseNameEn) candidates.add(baseNameEn);
  if (trainee.nameJp?.trim()) candidates.add(trainee.nameJp.trim());
  for (const part of baseNameEn.split(/\s+/)) {
    const clean = part.replace(/[^A-Za-z0-9'-]/g, '');
    if (clean.length >= 4) candidates.add(clean);
  }
  const ordered = Array.from(candidates).sort((a, b) => b.length - a.length);
  for (const token of ordered) {
    if (!token) continue;
    const isAscii = /^[\x00-\x7F]+$/.test(token);
    const pattern = isAscii
      ? new RegExp(`\\b${escapeRegExp(token)}\\b`, 'gi')
      : new RegExp(escapeRegExp(token), 'g');
    masked = masked.replace(pattern, '???');
  }
  return masked;
}

const STYLE_LABELS: Record<'front' | 'pace' | 'late' | 'end', { global: AptitudeSpecialtyKey; jp: string }> = {
  front: { global: 'Front', jp: 'Runner (逃げ)' },
  pace: { global: 'Pace', jp: 'Leader (先行)' },
  late: { global: 'Late', jp: 'Betweener (差し)' },
  end: { global: 'End', jp: 'Chaser (追込)' },
};

const DIST_LABELS: Record<'short' | 'mile' | 'medium' | 'long', { global: AptitudeSpecialtyKey; jp: string }> = {
  short: { global: 'Sprint', jp: 'Short (短距離)' },
  mile: { global: 'Mile', jp: 'Mile (マイル)' },
  medium: { global: 'Medium', jp: 'Medium (中距離)' },
  long: { global: 'Long', jp: 'Long (長距離)' },
};

const SURF_LABELS: Record<'turf' | 'dirt', { global: AptitudeSpecialtyKey; jp: string }> = {
  turf: { global: 'Turf', jp: 'Turf (芝)' },
  dirt: { global: 'Dirt', jp: 'Dirt (ダート)' },
};

export function buildOshiWrapped(
  slots: OshiSlot[],
  analysis: AnalysisResult,
  mode: TerminologyMode = 'global'
): OshiWrappedSummary {
  const ranked = slots
    .filter((s): s is { rank: number; trainee: Trainee } => s.trainee !== null)
    .sort((a, b) => a.rank - b.rank);

  const ranksByTraineeId: Record<string, number> = {};
  for (const { rank, trainee } of ranked) {
    ranksByTraineeId[trainee.id] = rank;
  }

  const top5 = ranked.slice(0, 5);
  const top15 = ranked.filter((s) => s.rank <= 15);
  const crownedOshi = top5[0]?.trainee || null;

  // 1. Signature Aura Palette from Top 5
  const swatches: AuraSwatch[] = top5.map(({ rank, trainee }) => ({
    rank,
    traineeId: trainee.id,
    name: mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn,
    primary: (trainee.colors?.primary || '#EC4899').toUpperCase(),
    secondary: (trainee.colors?.secondary || '#6366F1').toUpperCase(),
  }));

  const gradientStops: string[] = [];
  swatches.forEach((sw, idx) => {
    const pPos = Math.round((idx / Math.max(1, swatches.length)) * 100);
    const sPos = Math.min(100, pPos + 10);
    gradientStops.push(`${sw.primary} ${pPos}%`, `${sw.secondary} ${sPos}%`);
  });
  const gradientCss =
    gradientStops.length >= 2
      ? `linear-gradient(135deg, ${gradientStops.join(', ')})`
      : 'linear-gradient(135deg, #EC4899 0%, #6366F1 50%, #06B6D4 100%)';

  const paletteTitle = generatePaletteTitle(swatches);

  // 1B. Racing & Aptitude DNA across analyzed scope + full roster specialty lookup
  const membersBySpecialty: Record<AptitudeSpecialtyKey, Trainee[]> = {
    Front: [],
    Pace: [],
    Late: [],
    End: [],
    Sprint: [],
    Mile: [],
    Medium: [],
    Long: [],
    Turf: [],
    Dirt: [],
  };

  for (const { trainee } of ranked) {
    if (getTraineeCategory(trainee) === 'human' || getTraineeCategory(trainee) === 'npc') continue;
    if (isNativeAS(trainee.style?.front)) membersBySpecialty.Front.push(trainee);
    if (isNativeAS(trainee.style?.pace)) membersBySpecialty.Pace.push(trainee);
    if (isNativeAS(trainee.style?.late)) membersBySpecialty.Late.push(trainee);
    if (isNativeAS(trainee.style?.end)) membersBySpecialty.End.push(trainee);

    if (isNativeAS(trainee.distance?.short)) membersBySpecialty.Sprint.push(trainee);
    if (isNativeAS(trainee.distance?.mile)) membersBySpecialty.Mile.push(trainee);
    if (isNativeAS(trainee.distance?.medium)) membersBySpecialty.Medium.push(trainee);
    if (isNativeAS(trainee.distance?.long)) membersBySpecialty.Long.push(trainee);

    if (isNativeAS(trainee.surface?.turf)) membersBySpecialty.Turf.push(trainee);
    if (isNativeAS(trainee.surface?.dirt)) membersBySpecialty.Dirt.push(trainee);
  }

  const stylePct = analysis.displayStylePct;
  const distPct = analysis.displayDistPct;
  const surfPct = analysis.displaySurfPct;

  const hasPlayableScoped = analysis.playableCount > 0;
  const domStyleKey = hasPlayableScoped
    ? analysis.dominantStyleKey ||
      (['front', 'pace', 'late', 'end'] as const).reduce((a, b) =>
        stylePct[a] >= stylePct[b] ? a : b
      )
    : null;
  const domDistKey = hasPlayableScoped
    ? (['short', 'mile', 'medium', 'long'] as const).reduce((a, b) =>
        distPct[a] >= distPct[b] ? a : b
      )
    : null;
  const domSurfKey: 'turf' | 'dirt' | null = hasPlayableScoped
    ? surfPct.turf >= surfPct.dirt
      ? 'turf'
      : 'dirt'
    : null;

  const aptitudeDNA: AptitudeDNA = {
    dominantStyle: domStyleKey
      ? {
          key: domStyleKey,
          label: STYLE_LABELS[domStyleKey].global,
          displayLabel: mode === 'jp' ? STYLE_LABELS[domStyleKey].jp : STYLE_LABELS[domStyleKey].global,
          pct: stylePct[domStyleKey],
        }
      : null,
    dominantDistance: domDistKey
      ? {
          key: domDistKey,
          label: DIST_LABELS[domDistKey].global,
          displayLabel: mode === 'jp' ? DIST_LABELS[domDistKey].jp : DIST_LABELS[domDistKey].global,
          pct: distPct[domDistKey],
        }
      : null,
    dominantSurface: domSurfKey
      ? {
          key: domSurfKey,
          label: SURF_LABELS[domSurfKey].global,
          displayLabel: mode === 'jp' ? SURF_LABELS[domSurfKey].jp : SURF_LABELS[domSurfKey].global,
          pct: surfPct[domSurfKey],
        }
      : null,
    stylePct,
    distPct,
    surfPct,
    membersBySpecialty,
  };

  // 2. Height Extremes & Tertile Brackets
  const withHeight = ranked
    .map((r) => r.trainee)
    .filter((t) => typeof t.bio?.heightCm === 'number' && t.bio.heightCm > 0);
  const sortedByHeight = [...withHeight].sort((a, b) => a.bio.heightCm - b.bio.heightCm);

  let heightExtremes: HeightExtremes | null = null;
  if (sortedByHeight.length > 0) {
    const shortestTrainee = sortedByHeight[0];
    const tallestTrainee = sortedByHeight[sortedByHeight.length - 1];
    const midfieldTrainee = sortedByHeight[Math.floor((sortedByHeight.length - 1) / 2)];
    const [shortBracket, midfieldBracket, tallBracket] = splitTertiles(sortedByHeight);
    heightExtremes = {
      shortest: shortestTrainee,
      midfield: midfieldTrainee,
      tallest: tallestTrainee,
      deltaCm: tallestTrainee.bio.heightCm - shortestTrainee.bio.heightCm,
      brackets: {
        short: shortBracket,
        midfield: midfieldBracket,
        tall: tallBracket,
      },
    };
  }

  const shortest = sortedByHeight[0]
    ? { trainee: sortedByHeight[0], heightCm: sortedByHeight[0].bio.heightCm }
    : null;
  const tallest =
    sortedByHeight.length > 0
      ? {
          trainee: sortedByHeight[sortedByHeight.length - 1],
          heightCm: sortedByHeight[sortedByHeight.length - 1].bio.heightCm,
        }
      : null;

  // 2B. 3-Sizes Extremes & Tertile Brackets (sorted ascending by bust + waist + hip)
  const with3Sizes = ranked
    .map((r) => r.trainee)
    .filter(
      (t) =>
        getTraineeCategory(t) !== 'human' &&
        Boolean(t.bio?.threeSizes) &&
        (t.bio.threeSizes?.bust || 0) > 0 &&
        (t.bio.threeSizes?.waist || 0) > 0 &&
        (t.bio.threeSizes?.hip || 0) > 0 &&
        Boolean(t.bio.measurements)
    );
  const sortedBy3SizesTotal = [...with3Sizes].sort((a, b) => {
    const sumA =
      (a.bio.threeSizes?.bust || 0) +
      (a.bio.threeSizes?.waist || 0) +
      (a.bio.threeSizes?.hip || 0);
    const sumB =
      (b.bio.threeSizes?.bust || 0) +
      (b.bio.threeSizes?.waist || 0) +
      (b.bio.threeSizes?.hip || 0);
    return sumA - sumB;
  });

  let threeSizesExtremes: ThreeSizesExtremes | null = null;
  if (sortedBy3SizesTotal.length > 0) {
    const petiteTrainee = sortedBy3SizesTotal[0];
    const grandTrainee = sortedBy3SizesTotal[sortedBy3SizesTotal.length - 1];
    const midfield3Trainee =
      sortedBy3SizesTotal[Math.floor((sortedBy3SizesTotal.length - 1) / 2)];
    const [petiteBracket, midfieldBracket, grandBracket] = splitTertiles(sortedBy3SizesTotal);
    threeSizesExtremes = {
      petite: petiteTrainee,
      midfield: midfield3Trainee,
      grand: grandTrainee,
      deltaBust:
        (grandTrainee.bio.threeSizes?.bust || 0) -
        (petiteTrainee.bio.threeSizes?.bust || 0),
      deltaWaist:
        (grandTrainee.bio.threeSizes?.waist || 0) -
        (petiteTrainee.bio.threeSizes?.waist || 0),
      deltaHip:
        (grandTrainee.bio.threeSizes?.hip || 0) -
        (petiteTrainee.bio.threeSizes?.hip || 0),
      brackets: {
        petite: petiteBracket,
        midfield: midfieldBracket,
        grand: grandBracket,
      },
    };
  }

  const sortedByBust = [...with3Sizes].sort(
    (a, b) => (a.bio.threeSizes?.bust || 0) - (b.bio.threeSizes?.bust || 0)
  );
  const smallest3Sizes = sortedByBust[0]
    ? {
        trainee: sortedByBust[0],
        measurements: sortedByBust[0].bio.measurements!,
        bust: sortedByBust[0].bio.threeSizes!.bust,
      }
    : null;
  const largest3Sizes =
    sortedByBust.length > 0
      ? {
          trainee: sortedByBust[sortedByBust.length - 1],
          measurements: sortedByBust[sortedByBust.length - 1].bio.measurements!,
          bust: sortedByBust[sortedByBust.length - 1].bio.threeSizes!.bust,
        }
      : null;

  // 2C. Shoe Cabinet (structured ShoeEntry + legacy extremes.shoeCabinet)
  const withShoes: { trainee: Trainee; parsed: ParsedShoeSize; rawLabel: string }[] = [];
  for (const { trainee } of ranked) {
    const rawShoes =
      trainee.bio?.shoes ||
      (trainee.bio as unknown as { shoeSize?: string })?.shoeSize ||
      '';
    const parsed = parseShoeSizes(rawShoes);
    if (parsed) {
      withShoes.push({ trainee, parsed, rawLabel: rawShoes.trim() });
    }
  }
  const sortedByShoeAvg = [...withShoes].sort((a, b) => a.parsed.avg - b.parsed.avg);
  const sortedByShoeMax = [...withShoes].sort(
    (a, b) => a.parsed.max - b.parsed.max || a.parsed.avg - b.parsed.avg
  );
  const asymmetricalItems = withShoes.filter((x) => x.parsed.isAsymmetrical);

  const toShoeEntry = (item: {
    trainee: Trainee;
    parsed: ParsedShoeSize;
    rawLabel: string;
  }): ShoeEntry => ({
    trainee: item.trainee,
    leftCm: item.parsed.left,
    rightCm: item.parsed.right,
    maxCm: item.parsed.max,
    isAsymmetric: item.parsed.isAsymmetrical,
    rawLabel: item.rawLabel,
  });

  const shoeCabinet: WrappedShoeCabinet = {
    smallest: sortedByShoeMax[0] ? toShoeEntry(sortedByShoeMax[0]) : null,
    largest:
      sortedByShoeMax.length > 0
        ? toShoeEntry(sortedByShoeMax[sortedByShoeMax.length - 1])
        : null,
    asymmetricList: asymmetricalItems.map(toShoeEntry),
  };

  const legacyShoeCabinet = {
    smallest: sortedByShoeAvg[0]
      ? { trainee: sortedByShoeAvg[0].trainee, parsed: sortedByShoeAvg[0].parsed }
      : null,
    largest:
      sortedByShoeAvg.length > 0
        ? {
            trainee: sortedByShoeAvg[sortedByShoeAvg.length - 1].trainee,
            parsed: sortedByShoeAvg[sortedByShoeAvg.length - 1].parsed,
          }
        : null,
    asymmetricalCount: asymmetricalItems.length,
    asymmetricalSamples: asymmetricalItems.slice(0, 3).map((x) => x.trainee),
  };

  // 2D. Top 15 Weight Lore (strictly Ranks #1–#15)
  const weightLore: WeightLoreEntry[] = [];
  let funniestWeightNote: { trainee: Trainee; rank: number; weightNote: string } | null = null;
  let bestWeightScore = -1;
  for (const { rank, trainee } of top15) {
    const note = trainee.bio?.weightNote?.trim();
    if (!note) continue;
    if (isNotableWeightNote(note)) {
      weightLore.push({ rank, trainee, weightNote: note });
    }
    const sc = scoreWeightNoteHumor(note);
    if (sc > bestWeightScore) {
      bestWeightScore = sc;
      funniestWeightNote = { trainee, rank, weightNote: note };
    }
  }

  // 3. Racing Era Affinity & Chronological IRL Timeline
  let goldenCount = 0;
  let heiseiCount = 0;
  let reiwaCount = 0;
  const chronologicalTimeline: ChronologicalTimelineEntry[] = [];

  for (const { rank, trainee } of ranked) {
    const activeRaw = trainee.bio?.realHorse?.active?.trim();
    const range = parseActiveRangeYears(activeRaw);
    if (range && activeRaw) {
      const decadeLabel: ChronologicalTimelineEntry['decadeLabel'] =
        range.startYear < 2000
          ? '80s–90s'
          : range.startYear < 2010
          ? '2000s'
          : '2010s+';
      chronologicalTimeline.push({
        trainee,
        rank,
        startYear: range.startYear,
        endYear: range.endYear,
        careerYears: range.careerYears,
        activeLabel: activeRaw,
        decadeLabel,
      });
    }

    const activeYear = parseActiveStartYear(trainee.bio?.realHorse?.active);
    const dobYear = parseYearFromDob(trainee.bio?.realHorse?.dob);
    const yr = activeYear ?? (dobYear ? dobYear + 3 : null);
    if (!yr) continue;
    if (yr < 2000) goldenCount++;
    else if (yr < 2010) heiseiCount++;
    else reiwaCount++;
  }

  chronologicalTimeline.sort(
    (a, b) =>
      a.startYear - b.startYear ||
      a.endYear - b.endYear ||
      a.rank - b.rank
  );
  const earliestOshi = chronologicalTimeline[0] || null;
  const latestOshi =
    chronologicalTimeline.length > 0
      ? chronologicalTimeline[chronologicalTimeline.length - 1]
      : null;

  const totalDated = goldenCount + heiseiCount + reiwaCount;
  const [goldenPct, heiseiPct, reiwaPct] = normalizeThreeWayPct(
    goldenCount,
    heiseiCount,
    reiwaCount
  );
  let dominantEraLabel = 'All-Era Historian';
  if (totalDated > 0) {
    if (goldenCount >= heiseiCount && goldenCount >= reiwaCount) {
      dominantEraLabel = '80s–90s Golden Gen Devotee';
    } else if (heiseiCount >= goldenCount && heiseiCount >= reiwaCount) {
      dominantEraLabel = '2000s Heisei Legends Stan';
    } else {
      dominantEraLabel = '2010s+ Reiwa Era Vanguard';
    }
  }

  // 4. Dormitory Tug-of-War & Ranked Dormitory Members
  const dormitoryMembers: DormitoryMembers = {
    ritto: [],
    miho: [],
    offCampus: [],
  };
  for (const { trainee } of ranked) {
    const dorm = (trainee.bio?.dormitory || '').toLowerCase();
    if (dorm.includes('ritto')) dormitoryMembers.ritto.push(trainee);
    else if (dorm.includes('miho')) dormitoryMembers.miho.push(trainee);
    else dormitoryMembers.offCampus.push(trainee);
  }
  const rittoCount = dormitoryMembers.ritto.length;
  const mihoCount = dormitoryMembers.miho.length;
  const offCampusCount = dormitoryMembers.offCampus.length;
  const dormTotal = rittoCount + mihoCount + offCampusCount;
  const [rittoPct, mihoPct, offCampusPct] = normalizeThreeWayPct(
    rittoCount,
    mihoCount,
    offCampusCount
  );
  let dominantDormLabel = 'Balanced Tracen Campus';
  if (dormTotal > 0) {
    if (rittoCount > mihoCount && rittoCount >= offCampusCount) {
      dominantDormLabel = 'Ritto Dormitory Loyalist';
    } else if (mihoCount > rittoCount && mihoCount >= offCampusCount) {
      dominantDormLabel = 'Miho Dormitory Champion';
    } else if (offCampusCount >= rittoCount && offCampusCount >= mihoCount) {
      dominantDormLabel = 'Off-Campus Free Spirit';
    } else {
      dominantDormLabel = 'Ritto × Miho Peacekeeper';
    }
  }

  // 4B. #1 Crowned Oshi Mystery Teaser
  const topOshiTeaser: TopOshiTeaser | null = crownedOshi
    ? {
        maskedQuote: maskTraineeNameInQuote(crownedOshi.bio?.introQuote, crownedOshi),
        dormitory: crownedOshi.bio?.dormitory || 'Tracen Campus',
        heightLabel: crownedOshi.bio?.heightCm ? `${crownedOshi.bio.heightCm} cm` : 'Secret',
        birthday: crownedOshi.bio?.birthday || 'Secret',
        primaryHex: (crownedOshi.colors?.primary || '#EC4899').toUpperCase(),
        secondaryHex: (crownedOshi.colors?.secondary || '#6366F1').toUpperCase(),
      }
    : null;

  // 5. Trainer Fandom Stamp (based on baseRarity, category & dominant Archetype)
  let star1 = 0;
  let star2 = 0;
  let star3 = 0;
  let special = 0;
  for (const { trainee } of ranked) {
    const cat = getTraineeCategory(trainee);
    if (cat !== 'playable') {
      special++;
    } else if (trainee.baseRarity === 1) {
      star1++;
    } else if (trainee.baseRarity === 2) {
      star2++;
    } else {
      star3++;
    }
  }

  const lowRarityShare = ranked.length > 0 ? (star1 + star2) / ranked.length : 0;
  const specialShare = ranked.length > 0 ? special / ranked.length : 0;

  let stampBadge = '🏅 CERTIFIED TRACEN TRAINER';
  let stampTitle = analysis.archetype.title;
  let stampSubtitle = `Powered by ${paletteTitle} energy and ${dominantDormLabel} pride.`;

  if (specialShare >= 0.25) {
    stampBadge = '🔭 FUTURE & LORE SCOUT';
    stampTitle = 'Deep-Cut Tracen Archivist';
    stampSubtitle = `Spots stars before their banners even drop — ${special} upcoming, NPC & staff picks in your Top ${ranked.length}.`;
  } else if (lowRarityShare >= 0.35) {
    stampBadge = '💎 UNDERGROUND GEM CURATOR';
    stampTitle = 'Heart Over Carats Specialist';
    stampSubtitle = `${star1 + star2} beloved 1★ & 2★ trainees prove your Oshi loyalty needs zero gacha hype.`;
  } else if (star3 >= Math.max(8, Math.round(ranked.length * 0.78))) {
    stampBadge = '👑 G1 SPOTLIGHT COLLECTOR';
    stampTitle = 'Grand Prix Banner Visionary';
    stampSubtitle = `Headlined by ${star3} 3★ superstars — your carat savings live permanently on the edge.`;
  }

  return {
    rankedCount: ranked.length,
    top5,
    crownedOshi,
    ranksByTraineeId,
    auraPalette: {
      swatches,
      gradientCss,
      paletteTitle,
    },
    aptitudeDNA,
    heightExtremes,
    threeSizesExtremes,
    shoeCabinet,
    weightLore,
    dormitoryMembers,
    chronologicalTimeline,
    earliestOshi,
    latestOshi,
    topOshiTeaser,
    extremes: {
      shortest,
      tallest,
      smallest3Sizes,
      largest3Sizes,
      shoeCabinet: legacyShoeCabinet,
      funniestWeightNote,
    },
    eraAffinity: {
      golden90s: { count: goldenCount, pct: goldenPct },
      heisei2000s: { count: heiseiCount, pct: heiseiPct },
      reiwa2010s: { count: reiwaCount, pct: reiwaPct },
      totalDated,
      dominantEraLabel,
    },
    dormitoryShare: {
      ritto: { count: rittoCount, pct: rittoPct },
      miho: { count: mihoCount, pct: mihoPct },
      offCampus: { count: offCampusCount, pct: offCampusPct },
      total: dormTotal,
      dominantDormLabel,
    },
    trainerStamp: {
      badge: stampBadge,
      title: stampTitle,
      subtitle: stampSubtitle,
      rarityBreakdown: { star1, star2, star3, special },
    },
  };
}
