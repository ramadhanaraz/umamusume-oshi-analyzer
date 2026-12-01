import {
  Trainee,
  AptitudeGrade,
  TerminologyMode,
  WeightingMode,
  AptitudeFilterMode,
  AnalysisScope,
  TERMINOLOGY,
} from '../types/trainee';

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

export function calculateAnalysis(
  slots: OshiSlot[],
  mode: TerminologyMode = 'global',
  weightMode: WeightingMode = 'tiered',
  filterMode: AptitudeFilterMode = 'aOnly',
  scope: AnalysisScope = 50
) {
  const safeScope: AnalysisScope = scope === 10 || scope === 25 || scope === 50 ? scope : 50;
  const scopedSlots = slots.filter((s) => s.rank <= safeScope);
  const active = scopedSlots.filter(
    (s): s is { rank: number; trainee: Trainee } => s.trainee !== null
  );
  // Exclude unreleased / NPC Umas (isPlayable === false) from aptitude math
  const playableActive = active.filter(({ trainee }) => trainee.isPlayable !== false);
  const excludedNpcCount = active.length - playableActive.length;

  const gradeMatrix = APTITUDE_MATRICES[filterMode] || APTITUDE_MATRICES.aOnly;
  const dict = TERMINOLOGY[mode] || TERMINOLOGY.global;

  const styleRaw = { front: 0, pace: 0, late: 0, end: 0 };
  const distanceRaw = { short: 0, mile: 0, medium: 0, long: 0 };
  const surfaceRaw = { turf: 0, dirt: 0 };

  let turfCount = 0;
  let dirtCount = 0;

  playableActive.forEach(({ rank, trainee }) => {
    const weight = getRankWeight(rank, weightMode);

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

  const stylePct = {
    front: totalStyle > 0 ? Math.round((styleRaw.front / totalStyle) * 100) : 0,
    pace: totalStyle > 0 ? Math.round((styleRaw.pace / totalStyle) * 100) : 0,
    late: totalStyle > 0 ? Math.round((styleRaw.late / totalStyle) * 100) : 0,
    end: totalStyle > 0 ? Math.round((styleRaw.end / totalStyle) * 100) : 0,
  };

  const distPct = {
    short: totalDist > 0 ? Math.round((distanceRaw.short / totalDist) * 100) : 0,
    mile: totalDist > 0 ? Math.round((distanceRaw.mile / totalDist) * 100) : 0,
    medium: totalDist > 0 ? Math.round((distanceRaw.medium / totalDist) * 100) : 0,
    long: totalDist > 0 ? Math.round((distanceRaw.long / totalDist) * 100) : 0,
  };

  const surfPct = {
    turf: totalSurf > 0 ? Math.round((surfaceRaw.turf / totalSurf) * 100) : 0,
    dirt: totalSurf > 0 ? Math.round((surfaceRaw.dirt / totalSurf) * 100) : 0,
  };

  const maxStyleKey =
    playableActive.length > 0 && totalStyle > 0
      ? (Object.keys(styleRaw) as Array<keyof typeof styleRaw>).reduce((a, b) =>
          styleRaw[a] > styleRaw[b] ? a : b
        )
      : null;

  const maxDistKey =
    playableActive.length > 0 && totalDist > 0
      ? (Object.keys(distanceRaw) as Array<keyof typeof distanceRaw>).reduce((a, b) =>
          distanceRaw[a] > distanceRaw[b] ? a : b
        )
      : null;

  let archetype: ArchetypeDetails;

  if (active.length === 0) {
    archetype = {
      badge: '🏇 Stable Initializing',
      title: 'Awaiting Trainer Roster',
      description:
        'Select your favorite Uma Musume trainees to uncover your running style affinity, distance taste profile, and personalized trainer archetype.',
      strategy: 'Use the Oshi Sorter or Trainee Database to rank your Top 50 favorites and unlock your fandom profile.',
      gradient: 'from-slate-850 via-slate-900 to-[#0e1424]',
      border: 'border-slate-800',
      accent: 'text-slate-400',
    };
  } else if (playableActive.length === 0) {
    archetype = {
      badge: '🔭 Future Scout',
      title: 'The Ahead-of-the-Curve Visionary',
      description:
        'Every Oshi in your current scope is an upcoming or NPC character! Unreleased Umas are excluded from aptitude math until their official playable debut.',
      strategy: 'Add playable JP or Global trainees to reveal your Running Style and Distance taste gauges.',
      gradient: 'from-violet-800 via-purple-700 to-fuchsia-600',
      border: 'border-fuchsia-400/30',
      accent: 'text-fuchsia-200',
    };
  } else if (maxStyleKey && stylePct[maxStyleKey] >= 30) {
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
    styleRaw,
    stylePct,
    distanceRaw,
    distPct,
    surfaceRaw,
    surfPct,
    turfCount,
    dirtCount,
    dominantStyleKey: maxStyleKey,
    dominantDistName: maxDistKey ? dict.distance[maxDistKey] : null,
    archetype,
  };
}

export type AnalysisResult = ReturnType<typeof calculateAnalysis>;