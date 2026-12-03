import { Trainee } from '../types/trainee';
import {
  TraineeLedgerEntry,
  SorterState,
  Phase3MergeState,
  SerializedLedgerEntry,
  SerializedPhase3MergeState,
  SerializedSorterSession,
  SerializedSorterState,
  SorterPhase,
} from '../types/sorter';
import { normalizeTraineeId } from './traineeHelpers';

export const P1_QUALIFIER_THRESHOLD = 60; // Target K >= 60 for clean Phase 2 trimming

/**
 * Computes a safe Phase 1 shortlist threshold for any dynamic pool size.
 */
export function getDynamicP1Threshold(poolSize: number): number {
  if (poolSize <= 0) return 0;
  return Math.min(P1_QUALIFIER_THRESHOLD, poolSize);
}

/**
 * Estimates the expected number of pairwise merge comparisons for N Phase 3 contenders.
 */
export function estimatePhase3Comparisons(contenderCount: number): number {
  if (contenderCount <= 1) return 0;
  if (contenderCount === 2) return 1;
  return Math.max(1, Math.round(contenderCount * Math.log2(contenderCount) * 0.72));
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Dynamically partitions candidates into clusters of primary and secondary sizes with 0 single leftovers.
 */
export function partitionBalanced<T>(array: T[], primarySize: number, secondarySize: number): T[][] {
  const n = array.length;
  if (n === 0) return [];
  let countPri = 0;
  let countSec = 0;
  let solved = false;

  for (let p = Math.floor(n / primarySize); p >= 0; p--) {
    const remainder = n - p * primarySize;
    if (remainder % secondarySize === 0) {
      countPri = p;
      countSec = remainder / secondarySize;
      solved = true;
      break;
    }
  }

  if (!solved) {
    countPri = Math.floor(n / primarySize);
    countSec = 0;
  }

  const groups: T[][] = [];
  let cursor = 0;
  for (let i = 0; i < countPri; i++) {
    groups.push(array.slice(cursor, cursor + primarySize));
    cursor += primarySize;
  }
  for (let i = 0; i < countSec; i++) {
    groups.push(array.slice(cursor, cursor + secondarySize));
    cursor += secondarySize;
  }
  if (cursor < n) {
    if (groups.length > 0) {
      groups[groups.length - 1].push(...array.slice(cursor));
    } else {
      groups.push(array.slice(cursor));
    }
  }
  return groups;
}

export function createInitialLedger(trainees: Trainee[]): Record<string, TraineeLedgerEntry> {
  const ledger: Record<string, TraineeLedgerEntry> = {};
  trainees.forEach((t) => {
    ledger[t.id] = {
      trainee: t,
      p1_qualified: false,
      p1_cycle: 99,
      p1_local_rank: 99,
      p2_r1: 0,
      p2_r2: 0,
      p2_r3: 0,
      p2_total: 0,
      peak: 0,
      sos1: 0,
      sos2: 0,
      opponents: [],
      status: 'Phase 1 Pool',
      finalRank: null,
    };
  });
  return ledger;
}

/**
 * Executes the 7-Layer Deterministic Cascade to rank qualifiers without interrupting the user.
 */
export function execute7LayerCascade(
  qualifiers: Trainee[],
  ledger: Record<string, TraineeLedgerEntry>
): Trainee[] {
  // Deduplicate qualifiers defensively by ID
  const uniqueQualifiers = Array.from(new Map(qualifiers.map((t) => [t.id, t])).values());

  // 1. Calculate Primary SOS (SOS₁)
  uniqueQualifiers.forEach((t) => {
    const entry = ledger[t.id];
    if (entry) {
      entry.sos1 = entry.opponents.reduce((acc, oppId) => acc + (ledger[oppId]?.p2_total || 0), 0);
    }
  });

  // 2. Calculate Extended SOS (SOS₂)
  uniqueQualifiers.forEach((t) => {
    const entry = ledger[t.id];
    if (entry) {
      entry.sos2 = entry.opponents.reduce((acc, oppId) => acc + (ledger[oppId]?.sos1 || 0), 0);
    }
  });

  // 3. Multi-tier deterministic sort
  return [...uniqueQualifiers].sort((a, b) => {
    const da = ledger[a.id];
    const db = ledger[b.id];

    if (!da || !db) return 0;

    // Layer 1: Phase 2 Total Points (0-6 pts)
    if (db.p2_total !== da.p2_total) return db.p2_total - da.p2_total;

    // Layer 2: Peak Single-Round Preference (2+0+0 beats 1+1+0)
    if (db.peak !== da.peak) return db.peak - da.peak;

    // Layer 3: Primary Strength of Schedule (SOS₁)
    if (db.sos1 !== da.sos1) return db.sos1 - da.sos1;

    // Layer 4: Extended Strength of Schedule (SOS₂)
    if (db.sos2 !== da.sos2) return db.sos2 - da.sos2;

    // Layer 5: Phase 1 Cycle Weight (Cycle 1 > Cycle 2 > Cycle 3 > Auto-fill)
    if (da.p1_cycle !== db.p1_cycle) return da.p1_cycle - db.p1_cycle;

    // Layer 6: Intra-Group Phase 1 Tap Priority
    if (da.p1_local_rank !== db.p1_local_rank) return da.p1_local_rank - db.p1_local_rank;

    // Layer 7: Canonical Database ID Fallback
    return da.trainee.id.localeCompare(db.trainee.id);
  });
}

/**
 * Initializes the disjoint Phase 3 Bottom-Up Merge Sort state for up to 15 top contenders.
 */
export function initPhase3MergeState(contenders: Trainee[]): Phase3MergeState {
  const uniqueContenders = Array.from(
    new Map(contenders.map((t) => [t.id, t])).values()
  ).slice(0, 15);

  const listQueue = uniqueContenders.map((t) => [t]);
  const left = listQueue.shift() || null;
  const right = listQueue.shift() || null;

  return {
    listQueue,
    nextLevelQueue: [],
    currentLeft: left,
    currentRight: right,
    leftIdx: 0,
    rightIdx: 0,
    mergedAccumulator: [],
    comparisonsDone: 0,
    totalComparisonsEstimate: estimatePhase3Comparisons(uniqueContenders.length),
  };
}

export interface MergeStepResult {
  nextState: Phase3MergeState;
  isFinished: boolean;
  sortedResult?: Trainee[];
}

/**
 * Step function for human-in-the-loop pairwise merge sort.
 * Guaranteed to never compare an item against itself or enter an infinite loop[cite: 1].
 */
export function processMergeChoice(
  p3: Phase3MergeState,
  choice: 'LEFT' | 'RIGHT' | 'TIE'
): MergeStepResult {
  const next: Phase3MergeState = {
    ...p3,
    listQueue: [...p3.listQueue],
    nextLevelQueue: [...p3.nextLevelQueue],
    mergedAccumulator: [...p3.mergedAccumulator],
    comparisonsDone: p3.comparisonsDone + 1,
  };

  const leftItem = next.currentLeft![next.leftIdx];
  const rightItem = next.currentRight![next.rightIdx];

  if (choice === 'LEFT') {
    next.mergedAccumulator.push(leftItem);
    next.leftIdx++;
  } else if (choice === 'RIGHT') {
    next.mergedAccumulator.push(rightItem);
    next.rightIdx++;
  } else if (choice === 'TIE') {
    next.mergedAccumulator.push(leftItem, rightItem);
    next.leftIdx++;
    next.rightIdx++;
  }

  const leftExhausted = next.leftIdx >= next.currentLeft!.length;
  const rightExhausted = next.rightIdx >= next.currentRight!.length;

  if (leftExhausted || rightExhausted) {
    // Flush remaining uncompared items from non-exhausted sublist[cite: 1]
    if (!leftExhausted) {
      next.mergedAccumulator.push(...next.currentLeft!.slice(next.leftIdx));
    }
    if (!rightExhausted) {
      next.mergedAccumulator.push(...next.currentRight!.slice(next.rightIdx));
    }

    next.nextLevelQueue.push(next.mergedAccumulator);
    next.currentLeft = null;
    next.currentRight = null;
    next.leftIdx = 0;
    next.rightIdx = 0;
    next.mergedAccumulator = [];

    // Advance queue to find the next pairwise matchup[cite: 1]
    while (next.currentLeft === null) {
      if (next.listQueue.length === 0) {
        next.listQueue = next.nextLevelQueue;
        next.nextLevelQueue = [];
      }

      // Termination Condition: exactly one unified list remaining[cite: 1]
      if (next.listQueue.length === 1 && next.nextLevelQueue.length === 0) {
        return {
          nextState: next,
          isFinished: true,
          sortedResult: next.listQueue[0],
        };
      }

      // Odd leftover carry-forward to the next level[cite: 1]
      if (next.listQueue.length === 1) {
        next.nextLevelQueue.push(next.listQueue.shift()!);
        continue;
      }

      // Pop next two disjoint sublists[cite: 1]
      next.currentLeft = next.listQueue.shift()!;
      next.currentRight = next.listQueue.shift()!;
      next.leftIdx = 0;
      next.rightIdx = 0;
      next.mergedAccumulator = [];
    }
  }

  return {
    nextState: next,
    isFinished: false,
  };
}

function serializePhase3(p3: Phase3MergeState): SerializedPhase3MergeState {
  return {
    listQueue: p3.listQueue.map((list) => list.map((t) => t.id)),
    nextLevelQueue: p3.nextLevelQueue.map((list) => list.map((t) => t.id)),
    currentLeft: p3.currentLeft ? p3.currentLeft.map((t) => t.id) : null,
    currentRight: p3.currentRight ? p3.currentRight.map((t) => t.id) : null,
    leftIdx: p3.leftIdx,
    rightIdx: p3.rightIdx,
    mergedAccumulator: p3.mergedAccumulator.map((t) => t.id),
    comparisonsDone: p3.comparisonsDone,
    totalComparisonsEstimate: p3.totalComparisonsEstimate,
  };
}

/**
 * Serializes an active Sorter session storing ONLY trainee ID strings
 * so the JSON payload stays well under 15 KB and never triggers QuotaExceededError.
 */
export function serializeSorterSession(
  state: SorterState,
  p3History: Phase3MergeState[],
  timestamp: number = Date.now()
): SerializedSorterSession {
  const serializedLedger: Record<string, SerializedLedgerEntry> = {};
  for (const [id, entry] of Object.entries(state.ledger)) {
    const compact: SerializedLedgerEntry = {};
    if (entry.p1_qualified) compact.p1_qualified = true;
    if (entry.p1_cycle !== 99) compact.p1_cycle = entry.p1_cycle;
    if (entry.p1_local_rank !== 99) compact.p1_local_rank = entry.p1_local_rank;
    if (entry.p2_r1 !== 0) compact.p2_r1 = entry.p2_r1;
    if (entry.p2_r2 !== 0) compact.p2_r2 = entry.p2_r2;
    if (entry.p2_r3 !== 0) compact.p2_r3 = entry.p2_r3;
    if (entry.p2_total !== 0) compact.p2_total = entry.p2_total;
    if (entry.peak !== 0) compact.peak = entry.peak;
    if (entry.sos1 !== 0) compact.sos1 = entry.sos1;
    if (entry.sos2 !== 0) compact.sos2 = entry.sos2;
    if (entry.opponents.length > 0) compact.opponents = [...entry.opponents];
    if (entry.status && entry.status !== 'Phase 1 Pool') compact.status = entry.status;
    if (entry.finalRank !== null) compact.finalRank = entry.finalRank;
    serializedLedger[id] = compact;
  }

  const serializedState: SerializedSorterState = {
    phase: state.phase,
    ledger: serializedLedger,
    p1_cycle: state.p1_cycle,
    p1_pool: state.phase === 1 ? state.p1_pool.map((t) => t.id) : [],
    p1_qualifiers: state.phase === 1 ? state.p1_qualifiers.map((t) => t.id) : [],
    p1_groups: state.phase === 1 ? state.p1_groups.map((grp) => grp.map((t) => t.id)) : [],
    p1_idx: state.p1_idx,
    p1_current_picks: [...state.p1_current_picks],
    p2_qualifiers: state.phase === 2 ? state.p2_qualifiers.map((t) => t.id) : [],
    p2_round: state.p2_round,
    p2_groups: state.phase === 2 ? state.p2_groups.map((grp) => grp.map((t) => t.id)) : [],
    p2_idx: state.p2_idx,
    p2_current_picks: {
      first: state.p2_current_picks.first,
      second: state.p2_current_picks.second,
    },
    p3: serializePhase3(state.p3),
    tier1: state.tier1.map((t) => t.id),
    tier2: state.tier2.map((t) => t.id),
    tier3: state.tier3.map((t) => t.id),
    tier4: state.tier4.map((t) => t.id),
  };

  return {
    version: 2,
    state: serializedState,
    p3History: p3History.map(serializePhase3),
    timestamp,
  };
}

function extractId(item: unknown): string | null {
  if (typeof item === 'string' && item.trim()) return normalizeTraineeId(item.trim());
  if (item && typeof item === 'object' && 'id' in item) {
    const rawId = (item as { id?: unknown }).id;
    if (typeof rawId === 'string' && rawId.trim()) return normalizeTraineeId(rawId.trim());
  }
  return null;
}

function hydrateTraineeList(rawList: unknown, byId: Map<string, Trainee>): Trainee[] {
  if (!Array.isArray(rawList)) return [];
  const out: Trainee[] = [];
  for (const item of rawList) {
    const id = extractId(item);
    if (!id) continue;
    const found = byId.get(id);
    if (found) out.push(found);
  }
  return out;
}

function hydrateTraineeGroups(rawGroups: unknown, byId: Map<string, Trainee>): Trainee[][] {
  if (!Array.isArray(rawGroups)) return [];
  return rawGroups
    .map((grp) => hydrateTraineeList(grp, byId))
    .filter((grp) => grp.length > 0);
}

function hydratePhase3(raw: unknown, byId: Map<string, Trainee>): Phase3MergeState {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const listQueue = hydrateTraineeGroups(src.listQueue, byId);
  const nextLevelQueue = hydrateTraineeGroups(src.nextLevelQueue, byId);
  const currentLeftRaw =
    src.currentLeft === null || src.currentLeft === undefined
      ? null
      : hydrateTraineeList(src.currentLeft, byId);
  const currentRightRaw =
    src.currentRight === null || src.currentRight === undefined
      ? null
      : hydrateTraineeList(src.currentRight, byId);

  const currentLeft = currentLeftRaw && currentLeftRaw.length > 0 ? currentLeftRaw : null;
  const currentRight = currentRightRaw && currentRightRaw.length > 0 ? currentRightRaw : null;

  const leftIdx =
    currentLeft && typeof src.leftIdx === 'number'
      ? Math.max(0, Math.min(src.leftIdx, currentLeft.length - 1))
      : 0;
  const rightIdx =
    currentRight && typeof src.rightIdx === 'number'
      ? Math.max(0, Math.min(src.rightIdx, currentRight.length - 1))
      : 0;

  return {
    listQueue,
    nextLevelQueue,
    currentLeft,
    currentRight,
    leftIdx,
    rightIdx,
    mergedAccumulator: hydrateTraineeList(src.mergedAccumulator, byId),
    comparisonsDone: typeof src.comparisonsDone === 'number' ? Math.max(0, src.comparisonsDone) : 0,
    totalComparisonsEstimate:
      typeof src.totalComparisonsEstimate === 'number'
        ? Math.max(1, src.totalComparisonsEstimate)
        : 15,
  };
}

/**
 * Re-hydrates either a v2 ID-only SerializedSorterSession or a legacy v1 payload
 * back into full Trainee objects using the loaded trainees catalog, gracefully filtering
 * any stale/removed IDs.
 */
export function hydrateSorterSession(
  raw: unknown,
  trainees: Trainee[]
): { state: SorterState; p3History: Phase3MergeState[] } | null {
  if (!raw || typeof raw !== 'object' || trainees.length === 0) return null;
  const parsed = raw as Record<string, unknown>;
  const rawState = parsed.state as Record<string, unknown> | undefined;
  if (!rawState || typeof rawState !== 'object') return null;

  const validPhases: SorterPhase[] = [1, 2, 3, 'results'];
  const phase = rawState.phase as SorterPhase;
  if (!validPhases.includes(phase)) return null;

  const byId = new Map<string, Trainee>();
  for (const t of trainees) {
    byId.set(t.id, t);
  }

  // Re-hydrate ledger keyed by canonical trainee ID
  const ledger: Record<string, TraineeLedgerEntry> = {};
  if (rawState.ledger && typeof rawState.ledger === 'object') {
    for (const [rawKey, rawEntry] of Object.entries(rawState.ledger as Record<string, unknown>)) {
      if (!rawEntry || typeof rawEntry !== 'object') continue;
      const canonicalId = normalizeTraineeId(rawKey);
      const trainee = byId.get(canonicalId);
      if (!trainee) continue;

      const e = rawEntry as Record<string, unknown>;
      const rawOpps = Array.isArray(e.opponents) ? e.opponents : [];
      const opponents = rawOpps
        .map((opp) => extractId(opp))
        .filter((id): id is string => Boolean(id && byId.has(id)));

      ledger[canonicalId] = {
        trainee,
        p1_qualified: Boolean(e.p1_qualified),
        p1_cycle: typeof e.p1_cycle === 'number' ? e.p1_cycle : 99,
        p1_local_rank: typeof e.p1_local_rank === 'number' ? e.p1_local_rank : 99,
        p2_r1: typeof e.p2_r1 === 'number' ? e.p2_r1 : 0,
        p2_r2: typeof e.p2_r2 === 'number' ? e.p2_r2 : 0,
        p2_r3: typeof e.p2_r3 === 'number' ? e.p2_r3 : 0,
        p2_total: typeof e.p2_total === 'number' ? e.p2_total : 0,
        peak: typeof e.peak === 'number' ? e.peak : 0,
        sos1: typeof e.sos1 === 'number' ? e.sos1 : 0,
        sos2: typeof e.sos2 === 'number' ? e.sos2 : 0,
        opponents,
        status: typeof e.status === 'string' ? e.status : 'Phase 1 Pool',
        finalRank: typeof e.finalRank === 'number' ? e.finalRank : null,
      };
    }
  }

  const p1_pool = hydrateTraineeList(rawState.p1_pool, byId);
  const p1_qualifiers = hydrateTraineeList(rawState.p1_qualifiers, byId);
  const p1_groups = hydrateTraineeGroups(rawState.p1_groups, byId);
  const p1_idx =
    p1_groups.length > 0 && typeof rawState.p1_idx === 'number'
      ? Math.max(0, Math.min(rawState.p1_idx, p1_groups.length - 1))
      : 0;
  const p1_current_picks = Array.isArray(rawState.p1_current_picks)
    ? rawState.p1_current_picks
        .map((id) => extractId(id))
        .filter((id): id is string => Boolean(id && byId.has(id)))
    : [];

  const p2_qualifiers = hydrateTraineeList(rawState.p2_qualifiers, byId);
  const p2_groups = hydrateTraineeGroups(rawState.p2_groups, byId);
  const p2_idx =
    p2_groups.length > 0 && typeof rawState.p2_idx === 'number'
      ? Math.max(0, Math.min(rawState.p2_idx, p2_groups.length - 1))
      : 0;

  const rawP2Picks = (rawState.p2_current_picks || {}) as Record<string, unknown>;
  const firstPick = extractId(rawP2Picks.first);
  const secondPick = extractId(rawP2Picks.second);

  const p3 = hydratePhase3(rawState.p3, byId);
  const tier1 = hydrateTraineeList(rawState.tier1, byId);
  const tier2 = hydrateTraineeList(rawState.tier2, byId);
  const tier3 = hydrateTraineeList(rawState.tier3, byId);
  const tier4 = hydrateTraineeList(rawState.tier4, byId);

  // Sanity check that the active phase actually has usable hydrated candidates
  if (phase === 1 && p1_groups.length === 0) return null;
  if (phase === 2 && p2_groups.length === 0) return null;
  if (phase === 3 && (!p3.currentLeft || !p3.currentRight)) return null;
  if (phase === 'results' && tier1.length + tier2.length + tier3.length + tier4.length === 0) {
    return null;
  }

  const p3History = Array.isArray(parsed.p3History)
    ? parsed.p3History
        .map((snap) => hydratePhase3(snap, byId))
        .filter((snap) => snap.currentLeft !== null && snap.currentRight !== null)
    : [];

  return {
    state: {
      phase,
      ledger,
      p1_cycle: typeof rawState.p1_cycle === 'number' ? rawState.p1_cycle : 1,
      p1_pool,
      p1_qualifiers,
      p1_groups,
      p1_idx,
      p1_current_picks,
      p2_qualifiers,
      p2_round: typeof rawState.p2_round === 'number' ? rawState.p2_round : 1,
      p2_groups,
      p2_idx,
      p2_current_picks: {
        first: firstPick && byId.has(firstPick) ? firstPick : null,
        second: secondPick && byId.has(secondPick) ? secondPick : null,
      },
      p3,
      tier1,
      tier2,
      tier3,
      tier4,
    },
    p3History,
  };
}