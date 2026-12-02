import { Trainee, TerminologyMode } from '../types/trainee';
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

export interface OshiWrappedSummary {
  rankedCount: number;
  top5: { rank: number; trainee: Trainee }[];
  crownedOshi: Trainee | null;
  auraPalette: {
    swatches: AuraSwatch[];
    gradientCss: string;
    paletteTitle: string;
  };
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

  // Circular mean hue + spread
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

function parseYearFromDob(dob?: string): number | null {
  if (!dob) return null;
  const match = dob.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? parseInt(match[1], 10) : null;
}

function normalizeThreeWayPct(a: number, b: number, c: number): [number, number, number] {
  const total = a + b + c;
  if (total <= 0) return [0, 0, 0];
  const pA = Math.round((a / total) * 100);
  const pB = Math.round((b / total) * 100);
  const pC = Math.max(0, 100 - pA - pB);
  return [pA, pB, pC];
}

export function buildOshiWrapped(
  slots: OshiSlot[],
  analysis: AnalysisResult,
  mode: TerminologyMode = 'global'
): OshiWrappedSummary {
  const ranked = slots
    .filter((s): s is { rank: number; trainee: Trainee } => s.trainee !== null)
    .sort((a, b) => a.rank - b.rank);

  const top5 = ranked.slice(0, 5);
  const top15 = ranked.slice(0, 15);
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

  // 2. Physical & Profile Extremes
  const withHeight = ranked
    .map((r) => r.trainee)
    .filter((t) => typeof t.bio?.heightCm === 'number' && t.bio.heightCm > 0);
  const sortedByHeight = [...withHeight].sort((a, b) => a.bio.heightCm - b.bio.heightCm);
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

  const with3Sizes = ranked
    .map((r) => r.trainee)
    .filter(
      (t) =>
        getTraineeCategory(t) !== 'human' &&
        t.bio?.threeSizes &&
        t.bio.threeSizes.bust > 0 &&
        Boolean(t.bio.measurements)
    );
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

  // Shoe Cabinet
  const withShoes: { trainee: Trainee; parsed: ParsedShoeSize }[] = [];
  for (const { trainee } of ranked) {
    const parsed = parseShoeSizes(trainee.bio?.shoes);
    if (parsed) {
      withShoes.push({ trainee, parsed });
    }
  }
  const sortedByShoe = [...withShoes].sort((a, b) => a.parsed.avg - b.parsed.avg);
  const asymmetricalItems = withShoes.filter((x) => x.parsed.isAsymmetrical);
  const shoeCabinet = {
    smallest: sortedByShoe[0] || null,
    largest: sortedByShoe.length > 0 ? sortedByShoe[sortedByShoe.length - 1] : null,
    asymmetricalCount: asymmetricalItems.length,
    asymmetricalSamples: asymmetricalItems.slice(0, 3).map((x) => x.trainee),
  };

  // Funniest weight note from Top 15
  let funniestWeightNote: { trainee: Trainee; rank: number; weightNote: string } | null = null;
  let bestWeightScore = -1;
  for (const { rank, trainee } of top15) {
    const note = trainee.bio?.weightNote?.trim();
    if (!note) continue;
    const sc = scoreWeightNoteHumor(note);
    if (sc > bestWeightScore) {
      bestWeightScore = sc;
      funniestWeightNote = { trainee, rank, weightNote: note };
    }
  }

  // 3. Racing Era Affinity (80s-90s Golden Gen, 2000s Heisei Legends, 2010s+ Reiwa Aces)
  let goldenCount = 0;
  let heiseiCount = 0;
  let reiwaCount = 0;
  for (const { trainee } of ranked) {
    const activeYear = parseActiveStartYear(trainee.bio?.realHorse?.active);
    const dobYear = parseYearFromDob(trainee.bio?.realHorse?.dob);
    const yr = activeYear ?? (dobYear ? dobYear + 3 : null);
    if (!yr) continue;
    if (yr < 2000) goldenCount++;
    else if (yr < 2010) heiseiCount++;
    else reiwaCount++;
  }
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

  // 4. Dormitory Tug-of-War (Ritto vs Miho vs Off-Campus)
  let rittoCount = 0;
  let mihoCount = 0;
  let offCampusCount = 0;
  for (const { trainee } of ranked) {
    const dorm = (trainee.bio?.dormitory || '').toLowerCase();
    if (dorm.includes('ritto')) rittoCount++;
    else if (dorm.includes('miho')) mihoCount++;
    else offCampusCount++;
  }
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
    auraPalette: {
      swatches,
      gradientCss,
      paletteTitle,
    },
    extremes: {
      shortest,
      tallest,
      smallest3Sizes,
      largest3Sizes,
      shoeCabinet,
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
