import { Trainee, TerminologyMode, TERMINOLOGY } from '../types/trainee';
import { OshiSlot, calculateAnalysis, ArchetypeDetails } from './calculator';
import { normalizeTraineeId } from './traineeHelpers';
import { decodeRosterFromUrl } from './urlSerializer';

export interface MutualCrown {
  trainee: Trainee;
  myRank: number;
  friendRank: number;
}

export interface HotTake {
  trainee: Trainee;
  myRank: number;
  friendRank: number;
  delta: number;
  higherBy: 'you' | 'friend';
  verdict: string;
}

export interface RelationshipTier {
  title: string;
  subtitle: string;
  badgeClass: string;
  ringFrom: string;
  ringTo: string;
}

export interface TrainerProfileSummary {
  count: number;
  topOshi: Trainee | null;
  archetype: ArchetypeDetails;
  dominantStyleLabel: string;
  dominantDistanceLabel: string;
}

export interface RosterComparisonResult {
  score: number; // 0-100 weighted compatibility score
  tier: RelationshipTier;
  sharedCount: number;
  mutualCrowns: MutualCrown[];
  hotTakes: HotTake[];
  you: TrainerProfileSummary;
  friend: TrainerProfileSummary;
}

/**
 * Weights Top 10 overlaps highest, Ranks 11-25 medium, and Ranks 26-50 light.
 */
export function getCompatibilityTierWeight(rank: number): number {
  if (rank <= 10) return 3.0;
  if (rank <= 25) return 1.8;
  return 1.0;
}

export function getRelationshipTier(score: number): RelationshipTier {
  if (score >= 85) {
    return {
      title: 'Soulbound Co-Trainers 💍',
      subtitle:
        'Practically sharing the same Tracen braincell — expect fierce banner solidarity (and simultaneous carat bankruptcy).',
      badgeClass: 'bg-pink-500/20 text-pink-200 border-pink-400/50',
      ringFrom: '#ec4899',
      ringTo: '#f59e0b',
    };
  }
  if (score >= 60) {
    return {
      title: 'Ritto Dormitory Roommates 🏠',
      subtitle:
        'Strong taste synergy with just enough spicy rank disagreements to keep late-night dorm debates lively.',
      badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
      ringFrom: '#10b981',
      ringTo: '#06b6d4',
    };
  }
  if (score >= 35) {
    return {
      title: 'Friendly Turf Rivals 🏇',
      subtitle:
        'You cross paths down the homestretch on a few favorites, then branch into wildly different stables.',
      badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
      ringFrom: '#f59e0b',
      ringTo: '#f43f5e',
    };
  }
  return {
    title: 'Zero Banner Competition — Safe to Share a Discord 💎',
    subtitle:
      'Polar-opposite stables! Zero salt over gacha pulls and endless fresh Oshi propaganda to trade.',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
    ringFrom: '#38bdf8',
    ringTo: '#818cf8',
  };
}

function buildHotTakeVerdict(myRank: number, friendRank: number, delta: number): string {
  if (myRank < friendRank) {
    if (delta >= 25) return `You crowned her #${myRank}, while your friend buried her at #${friendRank}!`;
    return `You rate her ${delta} ranks higher (#${myRank} vs #${friendRank}).`;
  }
  if (delta >= 25) return `Your friend swears by her at #${friendRank}, while you parked her at #${myRank}!`;
  return `Your friend rates her ${delta} ranks higher (#${friendRank} vs #${myRank}).`;
}

/**
 * Extracts a compressed roster payload from either a full shared URL (?roster= / ?share= / ?r=)
 * or a raw compressed LZString token, and decodes it into 50 normalized OshiSlots.
 */
export function decodeFriendLinkToSlots(
  input: string,
  allTrainees: Trainee[]
): { slots: OshiSlot[]; count: number } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let param = trimmed;
  try {
    if (trimmed.includes('://') || trimmed.includes('?')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://example.com/${trimmed.replace(/^\?/, '?')}`);
      const extracted =
        url.searchParams.get('roster') ||
        url.searchParams.get('share') ||
        url.searchParams.get('r');
      if (extracted) {
        param = extracted;
      }
    } else if (trimmed.includes('roster=') || trimmed.includes('share=')) {
      const match = trimmed.match(/(?:roster|share|r)=([^&\s]+)/);
      if (match?.[1]) {
        param = decodeURIComponent(match[1]);
      }
    }
  } catch {
    // Fall back to treating input as raw compressed token
  }

  const decoded = decodeRosterFromUrl(param, allTrainees);
  const validTrainees = decoded.trainees.filter((t): t is Trainee => t !== null);
  if (validTrainees.length === 0) return null;

  const slots: OshiSlot[] = Array.from({ length: 50 }, (_, i) => ({
    rank: i + 1,
    trainee: decoded.trainees[i] || null,
  }));

  return { slots, count: validTrainees.length };
}

/**
 * Normalizes a roster's slots (resolving legacy matikane-* IDs) and builds a rank map.
 */
function buildNormalizedRankMap(
  slots: OshiSlot[],
  traineeMap: Map<string, Trainee>
): { rankMap: Map<string, { rank: number; trainee: Trainee }>; normalizedSlots: OshiSlot[] } {
  const rankMap = new Map<string, { rank: number; trainee: Trainee }>();
  const normalizedSlots: OshiSlot[] = Array.from({ length: 50 }, (_, i) => {
    const slot = slots[i];
    if (!slot?.trainee) {
      return { rank: i + 1, trainee: null };
    }
    const canonicalId = normalizeTraineeId(slot.trainee.id);
    const resolved = traineeMap.get(canonicalId) || slot.trainee;
    if (!rankMap.has(canonicalId)) {
      rankMap.set(canonicalId, { rank: i + 1, trainee: resolved });
    }
    return { rank: i + 1, trainee: resolved };
  });

  return { rankMap, normalizedSlots };
}

/**
 * Compares two Top 50 Oshi rosters and computes weighted compatibility, Mutual Crowns,
 * Courtroom Hot Takes, and Archetype & Style Clash.
 */
export function compareRosters(
  mySlots: OshiSlot[],
  friendSlots: OshiSlot[],
  allTrainees: Trainee[],
  mode: TerminologyMode = 'global'
): RosterComparisonResult {
  const traineeMap = new Map(allTrainees.map((t) => [t.id, t]));
  const myData = buildNormalizedRankMap(mySlots, traineeMap);
  const friendData = buildNormalizedRankMap(friendSlots, traineeMap);

  const allIds = new Set<string>([
    ...Array.from(myData.rankMap.keys()),
    ...Array.from(friendData.rankMap.keys()),
  ]);

  let earnedWeight = 0;
  let maxPossibleWeight = 0;

  const mutualCrowns: MutualCrown[] = [];
  const sharedEntries: { trainee: Trainee; myRank: number; friendRank: number; delta: number }[] = [];

  for (const id of Array.from(allIds)) {
    const myEntry = myData.rankMap.get(id);
    const friendEntry = friendData.rankMap.get(id);

    const wA = myEntry ? getCompatibilityTierWeight(myEntry.rank) : 0;
    const wB = friendEntry ? getCompatibilityTierWeight(friendEntry.rank) : 0;
    const avgPairWeight = (wA + wB) / 2;
    maxPossibleWeight += avgPairWeight;

    if (myEntry && friendEntry) {
      const delta = Math.abs(myEntry.rank - friendEntry.rank);
      const proximity = 0.4 + 0.6 * Math.max(0, 1 - delta / 49);
      earnedWeight += avgPairWeight * proximity;

      sharedEntries.push({
        trainee: myEntry.trainee,
        myRank: myEntry.rank,
        friendRank: friendEntry.rank,
        delta,
      });

      if (myEntry.rank <= 10 && friendEntry.rank <= 10) {
        mutualCrowns.push({
          trainee: myEntry.trainee,
          myRank: myEntry.rank,
          friendRank: friendEntry.rank,
        });
      }
    }
  }

  const rawScore =
    maxPossibleWeight > 0 ? Math.round((earnedWeight / maxPossibleWeight) * 100) : 0;
  const score = Math.max(0, Math.min(100, rawScore));

  mutualCrowns.sort((a, b) => a.myRank + a.friendRank - (b.myRank + b.friendRank));

  const hotTakes: HotTake[] = sharedEntries
    .filter((e) => e.delta > 0)
    .sort((a, b) => {
      if (b.delta !== a.delta) return b.delta - a.delta;
      return Math.min(a.myRank, a.friendRank) - Math.min(b.myRank, b.friendRank);
    })
    .slice(0, 3)
    .map((e) => ({
      trainee: e.trainee,
      myRank: e.myRank,
      friendRank: e.friendRank,
      delta: e.delta,
      higherBy: e.myRank < e.friendRank ? 'you' : 'friend',
      verdict: buildHotTakeVerdict(e.myRank, e.friendRank, e.delta),
    }));

  const dict = TERMINOLOGY[mode] || TERMINOLOGY.global;
  const myAnalysis = calculateAnalysis(
    myData.normalizedSlots,
    mode,
    'tiered',
    'aOnly',
    50,
    'equalized',
    allTrainees
  );
  const friendAnalysis = calculateAnalysis(
    friendData.normalizedSlots,
    mode,
    'tiered',
    'aOnly',
    50,
    'equalized',
    allTrainees
  );

  const you: TrainerProfileSummary = {
    count: myData.rankMap.size,
    topOshi: myData.normalizedSlots.find((s) => s.trainee !== null)?.trainee || null,
    archetype: myAnalysis.archetype,
    dominantStyleLabel: myAnalysis.dominantStyleKey
      ? dict.style[myAnalysis.dominantStyleKey]
      : 'Balanced',
    dominantDistanceLabel: myAnalysis.dominantDistName || 'All Distances',
  };

  const friend: TrainerProfileSummary = {
    count: friendData.rankMap.size,
    topOshi: friendData.normalizedSlots.find((s) => s.trainee !== null)?.trainee || null,
    archetype: friendAnalysis.archetype,
    dominantStyleLabel: friendAnalysis.dominantStyleKey
      ? dict.style[friendAnalysis.dominantStyleKey]
      : 'Balanced',
    dominantDistanceLabel: friendAnalysis.dominantDistName || 'All Distances',
  };

  return {
    score,
    tier: getRelationshipTier(score),
    sharedCount: sharedEntries.length,
    mutualCrowns,
    hotTakes,
    you,
    friend,
  };
}
