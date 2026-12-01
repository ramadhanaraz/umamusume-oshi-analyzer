import {
  Trainee,
  AptitudeGrade,
  TerminologyMode,
  WeightingMode,
  AptitudeFilterMode,
  AnalysisScope,
  DistributionBasis,
  TERMINOLOGY,
} from '../types/trainee';
import { TRAINEES } from '../data/trainees';

export const APTITUDE_MATRICES: Record<AptitudeFilterMode, Record<AptitudeGrade, number>> = {
  aOnly: {
    S: 10,
    A: 10,
    B: 0,
    C: 0,
    D: 0,
    E: 0,
    F: 0,
    G: 0,
  },
  acViable: {
    S: 10,
    A: 10,
    B: 5,
    C: 2,
    D: 0,
    E: 0,
    F: 0,
    G: 0,
  },
  allGrades: {
    S: 10,
    A: 10,
    B: 7,
    C: 4,
    D: 2,
    E: 1,
    F: 0.5,
    G: 0,
  },
};

export const SCOPE_TIER_LABELS: Record<AnalysisScope, string> = {
  5: 'Tier 1 • I was born for dem Oshis (1–5)',
  15: 'Tiers 1–2 • Beloved Ones (1–15)',
  30: 'Tiers 1–3 • Oshi Pick (1–30)',
  50: 'All 4 Tiers • Full Top 50 (1–50)',
};

export function getRankWeight(rank: number, mode: WeightingMode): number {
  if (mode === 'equal') return 1.0;
  if (mode === 'tiered') {
    if (rank <= 5) return 4.0;
    if (rank <= 15) return 2.5;
    if (rank <= 30) return 1.5;
    return 1.0;
  }
  return Math.max(1, 51 - rank);
}

export interface OshiSlot {
  rank: number;
  trainee: Trainee | null;
}

export interface ArchetypeDetails {
  badge: string;
  title: string;
  description: string;
  strategy: string;
  gradient: string;
  border: string;
  accent: string;
}

export interface RosterBaseline {
  playableCount: number;
  stylePct: { front: number; pace: number; late: number; end: number };
  distPct: { short: number; mile: number; medium: number; long: number };
  surfPct: { turf: number; dirt: number };
}

function normalizeRecordTo100<T extends string>(raw: Record<T, number>): Record<T, number> {
  const keys = Object.keys(raw) as T[];
  const total = keys.reduce((acc, k) => acc + (raw[k] || 0), 0);
  const out = {} as Record<T, number>;
  keys.forEach((k) => {
    out[k] = total > 0 ? Math.round((raw[k] / total) * 100) : 0;
  });
  return out;
}

function normalizeExactShares<T extends string>(raw: Record<T, number>): Record<T, number> {
  const keys = Object.keys(raw) as T[];
  const total = keys.reduce((acc, k) => acc + (raw[k] || 0), 0);
  const out = {} as Record<T, number>;
  keys.forEach((k) => {
    out[k] = total > 0 ? (raw[k] / total) * 100 : 0;
  });
  return out;
}

function computeEqualizedGroup<T extends string>(
  rawExact: Record<T, number>,
  baselineExact: Record<T, number>,
  hasData: boolean
): {
  equalizedPct: Record<T, number>;
  lift: Record<T, number>;
  deltaPct: Record<T, number>;
} {
  const keys = Object.keys(rawExact) as T[];
  const lift = {} as Record<T, number>;
  const deltaPct = {} as Record<T, number>;

  keys.forEach((k) => {
    const base = baselineExact[k] || 0;
    const val = rawExact[k] || 0;
    lift[k] = hasData && base > 0 ? Number((val / base).toFixed(2)) : 0;
    deltaPct[k] = hasData ? Math.round(val - base) : 0;
  });

  const equalizedPct = hasData ? normalizeRecordTo100(lift) : ({} as Record<T, number>);
  if (!hasData) {
    keys.forEach((k) => {
      equalizedPct[k] = 0;
    });
  }

  return { equalizedPct, lift, deltaPct };
}

/**
 * Computes the dynamic Playable Roster Baseline across all playable trainees
 * for a given Aptitude Scoring Matrix (`filterMode`).
 */
export function computeRosterBaseline(
  rosterPool: Trainee[] = TRAINEES,
  filterMode: AptitudeFilterMode = 'aOnly'
): RosterBaseline {
  const gradeMatrix = APTITUDE_MATRICES[filterMode] || APTITUDE_MATRICES.aOnly;
  const playable = rosterPool.filter(
    (t) =>
      t.isPlayable !== false &&
      t.category !== 'upcoming' &&
      t.category !== 'npc' &&
      t.category !== 'human'
  );

  const styleRaw = { front: 0, pace: 0, late: 0, end: 0 };
  const distanceRaw = { short: 0, mile: 0, medium: 0, long: 0 };
  const surfaceRaw = { turf: 0, dirt: 0 };

  playable.forEach((trainee) => {
    styleRaw.front += gradeMatrix[trainee.style.front] || 0;
    styleRaw.pace += gradeMatrix[trainee.style.pace] || 0;
    styleRaw.late += gradeMatrix[trainee.style.late] || 0;
    styleRaw.end += gradeMatrix[trainee.style.end] || 0;

    distanceRaw.short += gradeMatrix[trainee.distance.short] || 0;
    distanceRaw.mile += gradeMatrix[trainee.distance.mile] || 0;
    distanceRaw.medium += gradeMatrix[trainee.distance.medium] || 0;
    distanceRaw.long += gradeMatrix[trainee.distance.long] || 0;

    surfaceRaw.turf += gradeMatrix[trainee.surface.turf] || 0;
    surfaceRaw.dirt += gradeMatrix[trainee.surface.dirt] || 0;
  });

  return {
    playableCount: playable.length,
    stylePct: normalizeExactShares(styleRaw),
    distPct: normalizeExactShares(distanceRaw),
    surfPct: normalizeExactShares(surfaceRaw),
  };
}

export function calculateAnalysis(
  slots: OshiSlot[],
  mode: TerminologyMode = 'global',
  weightMode: WeightingMode = 'tiered',
  filterMode: AptitudeFilterMode = 'aOnly',
  scope: AnalysisScope = 50,
  distributionBasis: DistributionBasis = 'equalized',
  baselinePool: Trainee[] = TRAINEES
) {
  const safeScope: AnalysisScope =
    scope === 5 || scope === 15 || scope === 30 || scope === 50 ? scope : 50;
  const safeBasis: DistributionBasis =
    distributionBasis === 'raw' ? 'raw' : 'equalized';
  // Rank multiplier curve only applies to the full Top 50 scope; narrower scopes weight equally
  const effectiveWeightMode: WeightingMode = safeScope === 50 ? weightMode : 'equal';

  const scopedSlots = slots.filter((s) => s.rank <= safeScope);
  const active = scopedSlots.filter(
    (s): s is { rank: number; trainee: Trainee } => s.trainee !== null
  );
  // Exclude 'upcoming', 'npc', and 'human' (isPlayable !== true) from aptitude math
  const playableActive = active.filter(
    ({ trainee }) =>
      trainee.isPlayable !== false &&
      trainee.category !== 'upcoming' &&
      trainee.category !== 'npc' &&
      trainee.category !== 'human'
  );
  const excludedNpcCount = active.length - playableActive.length;

  const gradeMatrix = APTITUDE_MATRICES[filterMode] || APTITUDE_MATRICES.aOnly;
  const dict = TERMINOLOGY[mode] || TERMINOLOGY.global;

  const styleRaw = { front: 0, pace: 0, late: 0, end: 0 };
  const distanceRaw = { short: 0, mile: 0, medium: 0, long: 0 };
  const surfaceRaw = { turf: 0, dirt: 0 };

  let turfCount = 0;
  let dirtCount = 0;

  playableActive.forEach(({ rank, trainee }) => {
    const weight = getRankWeight(rank, effectiveWeightMode);

    styleRaw.front += (gradeMatrix[trainee.style.front] || 0) * weight;
    styleRaw.pace += (gradeMatrix[trainee.style.pace] || 0) * weight;
    styleRaw.late += (gradeMatrix[trainee.style.late] || 0) * weight;
    styleRaw.end += (gradeMatrix[trainee.style.end] || 0) * weight;

    distanceRaw.short += (gradeMatrix[trainee.distance.short] || 0) * weight;
    distanceRaw.mile += (gradeMatrix[trainee.distance.mile] || 0) * weight;
    distanceRaw.medium += (gradeMatrix[trainee.distance.medium] || 0) * weight;
    distanceRaw.long += (gradeMatrix[trainee.distance.long] || 0) * weight;

    surfaceRaw.turf += (gradeMatrix[trainee.surface.turf] || 0) * weight;
    surfaceRaw.dirt += (gradeMatrix[trainee.surface.dirt] || 0) * weight;

    if (['S', 'A'].includes(trainee.surface.turf)) turfCount++;
    if (['S', 'A', 'B'].includes(trainee.surface.dirt)) dirtCount++;
  });

  const totalStyle = Object.values(styleRaw).reduce((a, b) => a + b, 0);
  const totalDist = Object.values(distanceRaw).reduce((a, b) => a + b, 0);
  const totalSurf = Object.values(surfaceRaw).reduce((a, b) => a + b, 0);

  const styleExact = normalizeExactShares(styleRaw);
  const distExact = normalizeExactShares(distanceRaw);
  const surfExact = normalizeExactShares(surfaceRaw);

  const stylePct = normalizeRecordTo100(styleRaw);
  const distPct = normalizeRecordTo100(distanceRaw);
  const surfPct = normalizeRecordTo100(surfaceRaw);

  // Dynamic Playable Roster Baseline & Equalized Shares
  const baseline = computeRosterBaseline(baselinePool, filterMode);

  const styleEq = computeEqualizedGroup(styleExact, baseline.stylePct, playableActive.length > 0 && totalStyle > 0);
  const distEq = computeEqualizedGroup(distExact, baseline.distPct, playableActive.length > 0 && totalDist > 0);
  const surfEq = computeEqualizedGroup(surfExact, baseline.surfPct, playableActive.length > 0 && totalSurf > 0);

  const displayStylePct = safeBasis === 'equalized' ? styleEq.equalizedPct : stylePct;
  const displayDistPct = safeBasis === 'equalized' ? distEq.equalizedPct : distPct;
  const displaySurfPct = safeBasis === 'equalized' ? surfEq.equalizedPct : surfPct;

  const maxStyleKey =
    playableActive.length > 0 && totalStyle > 0
      ? (Object.keys(displayStylePct) as Array<keyof typeof displayStylePct>).reduce((a, b) =>
          (safeBasis === 'equalized' ? styleEq.lift[a] : styleRaw[a]) >
          (safeBasis === 'equalized' ? styleEq.lift[b] : styleRaw[b])
            ? a
            : b
        )
      : null;

  const maxDistKey =
    playableActive.length > 0 && totalDist > 0
      ? (Object.keys(displayDistPct) as Array<keyof typeof displayDistPct>).reduce((a, b) =>
          (safeBasis === 'equalized' ? distEq.lift[a] : distanceRaw[a]) >
          (safeBasis === 'equalized' ? distEq.lift[b] : distanceRaw[b])
            ? a
            : b
        )
      : null;

  let archetype: ArchetypeDetails;

  if (active.length === 0) {
    archetype = {
      badge: '🏇 Stable Initializing',
      title: 'Awaiting Trainer Roster',
      description:
        'Select your favorite Uma Musume trainees to uncover your running style affinity, distance taste profile, and personalized trainer archetype.',
      strategy: 'Use the Oshi Sorter or Uma Database to rank your Top 50 favorites and unlock your fandom profile.',
      gradient: 'from-slate-850 via-slate-900 to-[#0e1424]',
      border: 'border-slate-800',
      accent: 'text-slate-400',
    };
  } else if (playableActive.length === 0) {
    archetype = {
      badge: '🔭 Future Scout',
      title: 'The Ahead-of-the-Curve Visionary',
      description:
        'Every Oshi in your current scope is an upcoming or story NPC character! Non-playable Umas are excluded from aptitude math until their official debut.',
      strategy: 'Add playable JP or Global trainees to reveal your Running Style and Distance taste gauges.',
      gradient: 'from-violet-800 via-purple-700 to-fuchsia-600',
      border: 'border-fuchsia-400/30',
      accent: 'text-fuchsia-200',
    };
  } else if (maxStyleKey && displayStylePct[maxStyleKey] >= 30) {
    switch (maxStyleKey) {
      case 'front':
        archetype = {
          badge: mode === 'global' ? '👑 Unstoppable Spearhead' : '👑 逃げ切りスペシャリスト',
          title: mode === 'global' ? 'The Front Runner Trailblazer' : 'The Runner (逃げ) Specialist',
          description: `Your Top Oshis embody ${dict.style.front} energy—seizing the lead from the gate, setting the tempo, and stealing the spotlight wire to wire.`,
          strategy: 'You gravitate toward bold pacesetters who shine brightest out in front of the pack.',
          gradient: 'from-blue-700 via-sky-600 to-cyan-500',
          border: 'border-cyan-400/30',
          accent: 'text-cyan-200',
        };
        break;
      case 'pace':
        archetype = {
          badge: mode === 'global' ? '👑 Consistent Dominator' : '👑 先行マエストロ',
          title: mode === 'global' ? 'The Pace Chaser Tactician' : 'The Leader (先行) Tactician',
          description: `Your Top Oshis embody ${dict.style.pace} poise—balanced, composed, and always right on the leaders' heels waiting for the perfect moment.`,
          strategy: 'You love dependable, classic contenders who blend elegance with clutch finishing kicks.',
          gradient: 'from-emerald-700 via-emerald-600 to-teal-500',
          border: 'border-emerald-400/30',
          accent: 'text-emerald-200',
        };
        break;
      case 'late':
        archetype = {
          badge: mode === 'global' ? '👑 Midfield Infiltrator' : '👑 疾風怒濤の差し',
          title: mode === 'global' ? 'The Late Surger Infiltrator' : 'The Betweener (差し) Infiltrator',
          description: `Your Top Oshis embody ${dict.style.late} drama—biding time in the pack, threading the needle, and erupting down the homestretch.`,
          strategy: 'You live for dramatic final-corner surges and underdog comeback stories.',
          gradient: 'from-[#ea580c] via-[#f97316] to-[#f43f5e]',
          border: 'border-orange-400/30',
          accent: 'text-amber-200',
        };
        break;
      case 'end':
        archetype = {
          badge: mode === 'global' ? '👑 Backfield Assassin' : '👑 一撃必殺の追込',
          title: mode === 'global' ? 'The End Closer Sniper' : 'The Chaser (追込) Sniper',
          description: `Your Top Oshis embody ${dict.style.end} flair—conserving energy in the rear before unleashing a thunderous late-race sprint.`,
          strategy: 'You adore wildcards and showstoppers who save their biggest fireworks for the final 200 meters.',
          gradient: 'from-rose-800 via-red-600 to-pink-600',
          border: 'border-rose-400/30',
          accent: 'text-rose-200',
        };
        break;
    }
  } else {
    archetype = {
      badge: mode === 'global' ? '👑 Eclectic Connoisseur' : '👑 オールラウンダー',
      title: mode === 'global' ? 'The Versatile All-Rounder' : 'The All-Rounder (オールラウンダー)',
      description:
        'Your Top Oshis span a balanced variety of racing styles and distances, reflecting wide-ranging taste across all of Tracen Academy.',
      strategy: 'From sprinters to stayers and front runners to closers, you appreciate every archetype equally.',
      gradient: 'from-indigo-700 via-purple-600 to-pink-600',
      border: 'border-purple-400/30',
      accent: 'text-purple-200',
    };
  }

  return {
    activeCount: active.length,
    playableCount: playableActive.length,
    excludedNpcCount,
    scope: safeScope,
    distributionBasis: safeBasis,
    styleRaw,
    stylePct,
    equalizedStylePct: styleEq.equalizedPct,
    displayStylePct,
    styleLift: styleEq.lift,
    styleDeltaPct: styleEq.deltaPct,
    distanceRaw,
    distPct,
    equalizedDistPct: distEq.equalizedPct,
    displayDistPct,
    distLift: distEq.lift,
    distDeltaPct: distEq.deltaPct,
    surfaceRaw,
    surfPct,
    equalizedSurfPct: surfEq.equalizedPct,
    displaySurfPct,
    surfLift: surfEq.lift,
    surfDeltaPct: surfEq.deltaPct,
    baseline,
    turfCount,
    dirtCount,
    dominantStyleKey: maxStyleKey,
    dominantDistName: maxDistKey ? dict.distance[maxDistKey] : null,
    archetype,
  };
}

export type AnalysisResult = ReturnType<typeof calculateAnalysis>;