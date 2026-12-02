import { Trainee, TerminologyMode } from '../types/trainee';
import { OshiSlot } from './calculator';
import { getTraineeCategory } from './traineeHelpers';
import { parseShoeSizes } from './traineeFilters';

export type QuizCategory =
  | 'secret'
  | 'colors'
  | 'points'
  | 'quirk'
  | 'quote'
  | 'profile'
  | 'rivals';

export interface QuizCategoryMeta {
  id: QuizCategory;
  label: string;
  shortLabel: string;
  emoji: string;
  badgeClass: string;
}

export const QUIZ_CATEGORIES: Record<QuizCategory, QuizCategoryMeta> = {
  secret: {
    id: 'secret',
    label: 'Tracen Confidential',
    shortLabel: 'Secrets',
    emoji: '🤫',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/45',
  },
  colors: {
    id: 'colors',
    label: 'Chromatic Instinct',
    shortLabel: 'Colors',
    emoji: '🎨',
    badgeClass: 'bg-pink-500/20 text-pink-200 border-pink-400/45',
  },
  points: {
    id: 'points',
    label: 'Strong & Weak Points',
    shortLabel: 'Traits',
    emoji: '⚡',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45',
  },
  quirk: {
    id: 'quirk',
    label: 'Ears, Tail & Family',
    shortLabel: 'Quirks',
    emoji: '🌸',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/45',
  },
  quote: {
    id: 'quote',
    label: 'Signature Intro Quote',
    shortLabel: 'Quotes',
    emoji: '💬',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/45',
  },
  profile: {
    id: 'profile',
    label: 'Dorm, 3-Sizes & Shoes',
    shortLabel: 'Profile',
    emoji: '👟',
    badgeClass: 'bg-violet-500/20 text-violet-200 border-violet-400/45',
  },
  rivals: {
    id: 'rivals',
    label: 'Career Rivals',
    shortLabel: 'Rivals',
    emoji: '🏁',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/45',
  },
};

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  prompt: string;
  clueText?: string;
  clueSublabel?: string;
  colorSwatch?: { primary: string; secondary: string };
  rivalSpotlight?: { trainee: Trainee; raceName: string; grade?: string };
  correctTrainee: Trainee;
  correctRank: number;
  options: Trainee[]; // 4 shuffled trainees including correctTrainee
  explanation: string;
}

export interface QuizPersonalBest {
  correctCount: number;
  elapsedMs: number;
  updatedAt: string;
}

export type QuizCategoryStats = Partial<
  Record<QuizCategory, { correct: number; total: number }>
>;

export const QUIZ_PB_STORAGE_KEY = 'uma-quiz-pb';
export const QUIZ_STATS_STORAGE_KEY = 'uma-quiz-stats';
export const VOTER_ID_STORAGE_KEY = 'uma-voter-id';
export const QUIZ_QUESTIONS_PER_RUN = 5;

function shuffleCopy<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Masks the target trainee's English or Japanese name (and distinctive name tokens >= 4 chars)
 * so clues from secrets, intro quotes, or family notes never leak the answer.
 */
export function maskTraineeName(text: string, trainee: Trainee): string {
  if (!text) return '';
  let masked = text;

  const fullNames = [trainee.nameEn, trainee.nameJp]
    .map((n) => (n || '').trim())
    .filter(Boolean);

  for (const name of fullNames) {
    masked = masked.replace(new RegExp(escapeRegExp(name), 'gi'), '[???]');
  }

  // Mask distinctive parts of English name (length >= 4, excluding common English words)
  const commonIgnore = new Set([
    'king',
    'gold',
    'city',
    'star',
    'wind',
    'ruby',
    'fine',
    'nice',
    'good',
    'best',
    'love',
    'loves',
    'only',
    'still',
    'dream',
    'light',
    'happy',
    'smart',
    'twin',
    'super',
    'speed',
    'north',
    'sweep',
    'grass',
    'wonder',
    'special',
    'week',
    'silence',
    'jungle',
    'pocket',
    'rice',
    'shower',
    'bubble',
    'fellow',
    'daring',
    'heart',
    'lucky',
    'lilac',
    'sound',
    'sounds',
    'earth',
    'forever',
    'young',
    'hello',
    'little',
  ]);

  const tokens = (trainee.nameEn || '')
    .split(/[\s.\-']+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 4 && !commonIgnore.has(t.toLowerCase()));

  for (const token of tokens) {
    masked = masked.replace(new RegExp(`\\b${escapeRegExp(token)}\\b`, 'gi'), '[???]');
  }

  return masked;
}

function getDisplayName(trainee: Trainee, mode: TerminologyMode): string {
  return mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn;
}

function truncateClue(text: string, maxLen = 175): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function pickDecoys(
  target: Trainee,
  rankedTop20: Trainee[],
  allRanked: Trainee[],
  predicate: (candidate: Trainee) => boolean
): Trainee[] | null {
  const top20Pool = shuffleCopy(
    rankedTop20.filter((c) => c.id !== target.id && predicate(c))
  );
  const chosen: Trainee[] = [];
  const seen = new Set<string>([target.id]);

  for (const c of top20Pool) {
    if (chosen.length >= 3) break;
    if (!seen.has(c.id)) {
      seen.add(c.id);
      chosen.push(c);
    }
  }

  if (chosen.length < 3) {
    const restPool = shuffleCopy(
      allRanked.filter((c) => !seen.has(c.id) && predicate(c))
    );
    for (const c of restPool) {
      if (chosen.length >= 3) break;
      seen.add(c.id);
      chosen.push(c);
    }
  }

  return chosen.length === 3 ? chosen : null;
}

interface RankedEntry {
  rank: number;
  trainee: Trainee;
}

function buildQuestionForCategory(
  category: QuizCategory,
  top20: RankedEntry[],
  allRanked: RankedEntry[],
  rosterLookup: Map<string, Trainee>,
  usedTargetIds: Set<string>,
  mode: TerminologyMode,
  questionIdx: number
): QuizQuestion | null {
  const allRankedTrainees = allRanked.map((e) => e.trainee);
  const top20Trainees = top20.map((e) => e.trainee);

  // Order candidate targets: unused Top 20 first, then remaining Top 20
  const orderedTop20 = [
    ...shuffleCopy(top20.filter((e) => !usedTargetIds.has(e.trainee.id))),
    ...shuffleCopy(top20.filter((e) => usedTargetIds.has(e.trainee.id))),
  ];

  // Category eligibility check: require at least 4 ranked trainees with valid data for the field
  switch (category) {
    case 'secret': {
      const validCount = allRankedTrainees.filter((t) => (t.bio?.secrets?.length || 0) > 0).length;
      if (validCount < 4) return null;

      for (const { rank, trainee } of orderedTop20) {
        const secrets = (trainee.bio?.secrets || []).filter((s) => s.trim().length > 8);
        if (secrets.length === 0) continue;
        const chosenSecret = secrets[Math.floor(Math.random() * secrets.length)];
        const decoys = pickDecoys(
          trainee,
          top20Trainees,
          allRankedTrainees,
          (c) => (c.bio?.secrets?.length || 0) > 0 && !c.bio.secrets.includes(chosenSecret)
        );
        if (!decoys) continue;
        return {
          id: `q-${questionIdx}-secret-${trainee.id}`,
          category: 'secret',
          prompt: 'Which of your ranked Oshis does this Tracen secret belong to?',
          clueSublabel: 'Did You Know?',
          clueText: maskTraineeName(chosenSecret, trainee),
          correctTrainee: trainee,
          correctRank: rank,
          options: shuffleCopy([trainee, ...decoys]),
          explanation: `Secret belongs to #${rank} ${getDisplayName(trainee, mode)}.`,
        };
      }
      return null;
    }

    case 'colors': {
      const validCount = allRankedTrainees.filter(
        (t) => Boolean(t.colors?.primary) && Boolean(t.colors?.secondary)
      ).length;
      if (validCount < 4) return null;

      for (const { rank, trainee } of orderedTop20) {
        const primary = (trainee.colors?.primary || '').toUpperCase();
        const secondary = (trainee.colors?.secondary || '').toUpperCase();
        if (!primary || !secondary) continue;

        const decoys = pickDecoys(
          trainee,
          top20Trainees,
          allRankedTrainees,
          (c) =>
            Boolean(c.colors?.primary) &&
            Boolean(c.colors?.secondary) &&
            !(
              c.colors.primary.toUpperCase() === primary &&
              c.colors.secondary.toUpperCase() === secondary
            )
        );
        if (!decoys) continue;

        return {
          id: `q-${questionIdx}-colors-${trainee.id}`,
          category: 'colors',
          prompt: 'Whose signature two-color Tracen palette is this?',
          colorSwatch: { primary, secondary },
          correctTrainee: trainee,
          correctRank: rank,
          options: shuffleCopy([trainee, ...decoys]),
          explanation: `${primary} / ${secondary} is #${rank} ${getDisplayName(trainee, mode)}'s palette.`,
        };
      }
      return null;
    }

    case 'points': {
      const validCount = allRankedTrainees.filter(
        (t) => Boolean(t.bio?.strongPoints?.trim()) || Boolean(t.bio?.weakPoints?.trim())
      ).length;
      if (validCount < 4) return null;

      for (const { rank, trainee } of orderedTop20) {
        const candidates: { kind: 'Strong Point' | 'Weak Point'; text: string }[] = [];
        if (trainee.bio?.strongPoints?.trim()) {
          candidates.push({ kind: 'Strong Point', text: trainee.bio.strongPoints.trim() });
        }
        if (trainee.bio?.weakPoints?.trim()) {
          candidates.push({ kind: 'Weak Point', text: trainee.bio.weakPoints.trim() });
        }
        if (candidates.length === 0) continue;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];

        const decoys = pickDecoys(trainee, top20Trainees, allRankedTrainees, (c) => {
          const val =
            pick.kind === 'Strong Point' ? c.bio?.strongPoints?.trim() : c.bio?.weakPoints?.trim();
          return Boolean(val) && val!.toLowerCase() !== pick.text.toLowerCase();
        });
        if (!decoys) continue;

        return {
          id: `q-${questionIdx}-points-${trainee.id}`,
          category: 'points',
          prompt:
            pick.kind === 'Strong Point'
              ? 'Which of your Oshis lists this as her Strong Point?'
              : 'Which of your Oshis lists this as her Weak Point?',
          clueSublabel: pick.kind,
          clueText: maskTraineeName(pick.text, trainee),
          correctTrainee: trainee,
          correctRank: rank,
          options: shuffleCopy([trainee, ...decoys]),
          explanation: `${pick.kind} of #${rank} ${getDisplayName(trainee, mode)}.`,
        };
      }
      return null;
    }

    case 'quirk': {
      const validCount = allRankedTrainees.filter(
        (t) =>
          Boolean(t.bio?.earsFact?.trim()) ||
          Boolean(t.bio?.tailFact?.trim()) ||
          Boolean(t.bio?.family?.trim())
      ).length;
      if (validCount < 4) return null;

      for (const { rank, trainee } of orderedTop20) {
        const traits: { label: string; text: string }[] = [];
        if (trainee.bio?.earsFact?.trim()) {
          traits.push({ label: 'Ears Quirk', text: trainee.bio.earsFact.trim() });
        }
        if (trainee.bio?.tailFact?.trim()) {
          traits.push({ label: 'Tail Quirk', text: trainee.bio.tailFact.trim() });
        }
        if (trainee.bio?.family?.trim()) {
          traits.push({ label: 'Family Note', text: trainee.bio.family.trim() });
        }
        if (traits.length === 0) continue;
        const pick = traits[Math.floor(Math.random() * traits.length)];

        const decoys = pickDecoys(trainee, top20Trainees, allRankedTrainees, (c) => {
          const hasAny =
            Boolean(c.bio?.earsFact?.trim()) ||
            Boolean(c.bio?.tailFact?.trim()) ||
            Boolean(c.bio?.family?.trim());
          return (
            hasAny &&
            c.bio?.earsFact?.trim() !== pick.text &&
            c.bio?.tailFact?.trim() !== pick.text &&
            c.bio?.family?.trim() !== pick.text
          );
        });
        if (!decoys) continue;

        return {
          id: `q-${questionIdx}-quirk-${trainee.id}`,
          category: 'quirk',
          prompt: `Match this ${pick.label.toLowerCase()} to the right Oshi:`,
          clueSublabel: pick.label,
          clueText: maskTraineeName(pick.text, trainee),
          correctTrainee: trainee,
          correctRank: rank,
          options: shuffleCopy([trainee, ...decoys]),
          explanation: `${pick.label} belongs to #${rank} ${getDisplayName(trainee, mode)}.`,
        };
      }
      return null;
    }

    case 'quote': {
      const validCount = allRankedTrainees.filter(
        (t) => (t.bio?.introQuote?.trim().length || 0) >= 12
      ).length;
      if (validCount < 4) return null;

      for (const { rank, trainee } of orderedTop20) {
        const quote = trainee.bio?.introQuote?.trim();
        if (!quote || quote.length < 12) continue;

        const decoys = pickDecoys(
          trainee,
          top20Trainees,
          allRankedTrainees,
          (c) => (c.bio?.introQuote?.trim().length || 0) >= 12 && c.bio.introQuote.trim() !== quote
        );
        if (!decoys) continue;

        return {
          id: `q-${questionIdx}-quote-${trainee.id}`,
          category: 'quote',
          prompt: 'Who says this signature self-introduction line?',
          clueSublabel: 'Self-Introduction',
          clueText: `“${truncateClue(maskTraineeName(quote, trainee), 165)}”`,
          correctTrainee: trainee,
          correctRank: rank,
          options: shuffleCopy([trainee, ...decoys]),
          explanation: `Spoken by #${rank} ${getDisplayName(trainee, mode)}.`,
        };
      }
      return null;
    }

    case 'profile': {
      const subTypes = shuffleCopy<'shoes' | 'measurements' | 'dorm'>([
        'shoes',
        'measurements',
        'dorm',
      ]);

      for (const sub of subTypes) {
        if (sub === 'shoes') {
          const validCount = allRankedTrainees.filter((t) => Boolean(parseShoeSizes(t.bio?.shoes))).length;
          if (validCount < 4) continue;

          // Prefer asymmetrical shoe owners first for extra fun!
          const shoeOrdered = [
            ...orderedTop20.filter((e) => parseShoeSizes(e.trainee.bio?.shoes)?.isAsymmetrical),
            ...orderedTop20.filter((e) => !parseShoeSizes(e.trainee.bio?.shoes)?.isAsymmetrical),
          ];

          for (const { rank, trainee } of shoeOrdered) {
            const parsed = parseShoeSizes(trainee.bio?.shoes);
            if (!parsed || !trainee.bio?.shoes) continue;
            const decoys = pickDecoys(trainee, top20Trainees, allRankedTrainees, (c) => {
              const cp = parseShoeSizes(c.bio?.shoes);
              if (!cp) return false;
              return cp.left !== parsed.left || cp.right !== parsed.right;
            });
            if (!decoys) continue;

            return {
              id: `q-${questionIdx}-profile-shoes-${trainee.id}`,
              category: 'profile',
              prompt: parsed.isAsymmetrical
                ? 'Which Oshi wears these asymmetrical left/right shoe sizes?'
                : 'Which of your Oshis wears this exact Tracen shoe size?',
              clueSublabel: parsed.isAsymmetrical ? 'Asymmetrical Shoe Cabinet (L ≠ R)' : 'Tracen Shoe Size',
              clueText: trainee.bio.shoes,
              correctTrainee: trainee,
              correctRank: rank,
              options: shuffleCopy([trainee, ...decoys]),
              explanation: `#${rank} ${getDisplayName(trainee, mode)} wears ${trainee.bio.shoes}.`,
            };
          }
        }

        if (sub === 'measurements') {
          const validCount = allRankedTrainees.filter(
            (t) => getTraineeCategory(t) !== 'human' && Boolean(t.bio?.measurements)
          ).length;
          if (validCount < 4) continue;

          for (const { rank, trainee } of orderedTop20) {
            if (getTraineeCategory(trainee) === 'human' || !trainee.bio?.measurements) continue;
            const meas = trainee.bio.measurements;
            const decoys = pickDecoys(
              trainee,
              top20Trainees,
              allRankedTrainees,
              (c) =>
                getTraineeCategory(c) !== 'human' &&
                Boolean(c.bio?.measurements) &&
                c.bio.measurements !== meas
            );
            if (!decoys) continue;

            return {
              id: `q-${questionIdx}-profile-3sizes-${trainee.id}`,
              category: 'profile',
              prompt: 'Which of your Oshis has these official 3-Sizes?',
              clueSublabel: 'Official 3-Sizes (B · W · H)',
              clueText: meas,
              correctTrainee: trainee,
              correctRank: rank,
              options: shuffleCopy([trainee, ...decoys]),
              explanation: `${meas} belongs to #${rank} ${getDisplayName(trainee, mode)}.`,
            };
          }
        }

        if (sub === 'dorm') {
          const validCount = allRankedTrainees.filter((t) => Boolean(t.bio?.dormitory)).length;
          if (validCount < 4) continue;

          for (const { rank, trainee } of orderedTop20) {
            const dorm = trainee.bio?.dormitory?.trim();
            if (!dorm) continue;
            const decoys = pickDecoys(
              trainee,
              top20Trainees,
              allRankedTrainees,
              (c) => Boolean(c.bio?.dormitory) && c.bio.dormitory.trim() !== dorm
            );
            if (!decoys) continue;

            return {
              id: `q-${questionIdx}-profile-dorm-${trainee.id}`,
              category: 'profile',
              prompt: `Which of these 4 Oshis is the ONLY one assigned to "${dorm}"?`,
              clueSublabel: 'Tracen Dormitory',
              clueText: dorm,
              correctTrainee: trainee,
              correctRank: rank,
              options: shuffleCopy([trainee, ...decoys]),
              explanation: `#${rank} ${getDisplayName(trainee, mode)} belongs to ${dorm}.`,
            };
          }
        }
      }
      return null;
    }

    case 'rivals': {
      const validCount = allRankedTrainees.filter(
        (t) => (t.bio?.careerRivals?.length || 0) > 0
      ).length;
      if (validCount < 4) return null;

      for (const { rank, trainee } of orderedTop20) {
        const encounters = trainee.bio?.careerRivals || [];
        if (encounters.length === 0) continue;

        // Shuffle encounters (preferring objective races) to find an unambiguous rival+race clue
        const shuffledEncounters = [
          ...shuffleCopy(encounters.filter((e) => e.isObjectiveRace)),
          ...shuffleCopy(encounters.filter((e) => !e.isObjectiveRace)),
        ];

        for (const enc of shuffledEncounters) {
          const candidateRivals = shuffleCopy(enc.rivals)
            .map((slug) => rosterLookup.get(slug))
            .filter((r): r is Trainee => Boolean(r) && r.id !== trainee.id);

          for (const rival of candidateRivals) {
            const decoys = pickDecoys(trainee, top20Trainees, allRankedTrainees, (c) => {
              if (c.id === rival.id) return false;
              const cRivals = c.bio?.careerRivals || [];
              if (cRivals.length === 0) return false;
              // Ensure decoy does not face this same rival in the same race
              return !cRivals.some(
                (cr) =>
                  cr.raceName.toLowerCase() === enc.raceName.toLowerCase() &&
                  cr.rivals.includes(rival.id)
              );
            });
            if (!decoys) continue;

            const rivalName = getDisplayName(rival, mode);
            return {
              id: `q-${questionIdx}-rivals-${trainee.id}-${rival.id}`,
              category: 'rivals',
              prompt: `Which of your Oshis clashes with ${rivalName} in the ${enc.raceName}?`,
              clueSublabel: `${enc.year} Year • ${enc.halfMonth} (${enc.grade})`,
              rivalSpotlight: { trainee: rival, raceName: enc.raceName, grade: enc.grade },
              correctTrainee: trainee,
              correctRank: rank,
              options: shuffleCopy([trainee, ...decoys]),
              explanation: `#${rank} ${getDisplayName(trainee, mode)} faces ${rivalName} in the ${enc.raceName}.`,
            };
          }
        }
      }
      return null;
    }

    default:
      return null;
  }
}

/**
 * Generates up to 5 randomized multiple-choice questions strictly from the user's
 * Top 20 ranked Oshis (with 3 decoys from their ranked roster).
 */
export function generateOshiQuiz(
  slots: OshiSlot[],
  allTrainees: Trainee[],
  mode: TerminologyMode = 'global',
  count: number = QUIZ_QUESTIONS_PER_RUN
): QuizQuestion[] {
  const allRanked: RankedEntry[] = slots
    .filter((s): s is { rank: number; trainee: Trainee } => s.trainee !== null)
    .sort((a, b) => a.rank - b.rank);

  if (allRanked.length < 4) return [];

  const top20 = allRanked.slice(0, 20);
  const rosterLookup = new Map<string, Trainee>();
  for (const t of allTrainees) {
    rosterLookup.set(t.id, t);
  }
  for (const { trainee } of allRanked) {
    rosterLookup.set(trainee.id, trainee);
  }

  const allCategoryKeys: QuizCategory[] = [
    'secret',
    'colors',
    'points',
    'quirk',
    'quote',
    'profile',
    'rivals',
  ];

  const questions: QuizQuestion[] = [];
  const usedTargetIds = new Set<string>();

  // Pass 1: try distinct randomized categories first
  for (const cat of shuffleCopy(allCategoryKeys)) {
    if (questions.length >= count) break;
    const q = buildQuestionForCategory(
      cat,
      top20,
      allRanked,
      rosterLookup,
      usedTargetIds,
      mode,
      questions.length + 1
    );
    if (q) {
      usedTargetIds.add(q.correctTrainee.id);
      questions.push(q);
    }
  }

  // Pass 2: if fewer than 5 questions generated (e.g. heavy NPC/human roster), top up from eligible categories
  let guard = 0;
  while (questions.length < count && guard < 15) {
    guard++;
    let added = false;
    for (const cat of shuffleCopy(allCategoryKeys)) {
      if (questions.length >= count) break;
      const q = buildQuestionForCategory(
        cat,
        top20,
        allRanked,
        rosterLookup,
        usedTargetIds,
        mode,
        questions.length + 1
      );
      if (q) {
        usedTargetIds.add(q.correctTrainee.id);
        questions.push(q);
        added = true;
      }
    }
    if (!added) break;
  }

  return questions;
}

export function formatStopwatchMs(ms: number): string {
  const safeMs = Math.max(0, Math.round(ms));
  const seconds = Math.floor(safeMs / 1000);
  const hundredths = Math.floor((safeMs % 1000) / 10);
  return `${String(seconds).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}s`;
}

export function isNewPersonalBest(
  candidate: { correctCount: number; elapsedMs: number },
  existing: QuizPersonalBest | null
): boolean {
  if (!existing) return true;
  if (candidate.correctCount !== existing.correctCount) {
    return candidate.correctCount > existing.correctCount;
  }
  return candidate.elapsedMs < existing.elapsedMs;
}

export function loadQuizPersonalBest(): QuizPersonalBest | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(QUIZ_PB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.correctCount === 'number' &&
      typeof parsed.elapsedMs === 'number'
    ) {
      return parsed as QuizPersonalBest;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveQuizPersonalBest(pb: QuizPersonalBest): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(QUIZ_PB_STORAGE_KEY, JSON.stringify(pb));
  } catch {
    // ignore storage errors
  }
}

export function loadQuizCategoryStats(): QuizCategoryStats {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(QUIZ_STATS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as QuizCategoryStats) : {};
  } catch {
    return {};
  }
}

export function updateQuizCategoryStats(
  results: { category: QuizCategory; correct: boolean }[]
): QuizCategoryStats {
  const stats = loadQuizCategoryStats();
  for (const r of results) {
    const prev = stats[r.category] || { correct: 0, total: 0 };
    stats[r.category] = {
      correct: prev.correct + (r.correct ? 1 : 0),
      total: prev.total + 1,
    };
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(QUIZ_STATS_STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // ignore storage errors
    }
  }
  return stats;
}

export function getOrCreateVoterId(): string {
  if (typeof window === 'undefined') return 'trainer-ssr';
  try {
    const existing = localStorage.getItem(VOTER_ID_STORAGE_KEY);
    if (existing && existing.trim()) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `trainer-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(VOTER_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return `trainer-${Date.now()}`;
  }
}

export interface QuizVerdict {
  title: string;
  subtitle: string;
  chibiSrc: string;
  badgeClass: string;
}

export function getQuizVerdict(correctCount: number, total: number = 5): QuizVerdict {
  if (correctCount >= total && total > 0) {
    return {
      title: 'Certified Oshi Connoisseur 🌸',
      subtitle:
        '“UOOOOOH!! Flawless 5/5?! Your Tracen lore mastery just sent my heart rate into orbit, Trainer-san!!”',
      chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
      badgeClass: 'bg-pink-500/20 text-pink-200 border-pink-400/50',
    };
  }
  if (correctCount >= 3) {
    return {
      title: 'Dedicated Trainer ✨',
      subtitle:
        '“Solid Tracen instincts! You clearly adore your lineup — one more sprint for that spotless 5/5!”',
      chibiSrc: '/chibis/AgnesDigitalChibi1.png',
      badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
    };
  }
  return {
    title: 'Fake Fan Exposed 💀',
    subtitle:
      '“Eeeeh?! Did you just pick your Top 50 by vibes alone?! Report to the Bio modal for immediate study hall!”',
    chibiSrc: '/chibis/AgnesDigitalChibi1.png',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
  };
}
