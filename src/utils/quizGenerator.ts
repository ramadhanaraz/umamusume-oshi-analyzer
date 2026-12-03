import { Trainee, TerminologyMode } from '../types/trainee';
import { OshiSlot } from './calculator';
import { getTraineeCategory } from './traineeHelpers';
import { parseShoeSizes } from './traineeFilters';

export type QuizLeagueId = 'open' | 'graded' | 'heroes' | 'digitan' | 'john_umamusume';

export type QuizCategory = 'secrets' | 'colors' | 'anatomy' | 'quote' | 'vitals';

export interface QuizLeagueMeta {
  id: QuizLeagueId;
  name: string;
  tagline: string;
  poolLabel: string;
  topLimit: number | null; // null = entire allTrainees database
  questionCount: number;
  multiplier: number;
  minRankedRequired: number;
  isSecretBoss?: boolean;
  badge: string;
}

export const QUIZ_LEAGUES: Record<QuizLeagueId, QuizLeagueMeta> = {
  open: {
    id: 'open',
    name: 'Open League',
    tagline: 'Pure Top 5 devotion sprint',
    poolLabel: 'Top 5 Pool',
    topLimit: 5,
    questionCount: 3,
    multiplier: 1.0,
    minRankedRequired: 5,
    badge: '1.0×',
  },
  graded: {
    id: 'graded',
    name: 'Graded League',
    tagline: 'Essential lore across your inner circle',
    poolLabel: 'Top 15 Pool',
    topLimit: 15,
    questionCount: 5,
    multiplier: 1.5,
    minRankedRequired: 15,
    badge: '1.5×',
  },
  heroes: {
    id: 'heroes',
    name: 'Perfect Heroes',
    tagline: 'Deep roster memory endurance run',
    poolLabel: 'Top 30 Pool',
    topLimit: 30,
    questionCount: 10,
    multiplier: 2.0,
    minRankedRequired: 30,
    badge: '2.0×',
  },
  digitan: {
    id: 'digitan',
    name: 'Arch-Tempered Digitan',
    tagline: 'Score ≥ 4/15 to unlock the Secret Boss',
    poolLabel: 'Top 50 Pool',
    topLimit: 50,
    questionCount: 15,
    multiplier: 3.0,
    minRankedRequired: 50,
    badge: '3.0×',
  },
  john_umamusume: {
    id: 'john_umamusume',
    name: 'John Umamusume',
    tagline:
      '"I\'m the John Umamusume, Simp of Digitan. And I have never known defeat."',
    poolLabel: 'Full Academy Archive',
    topLimit: null,
    questionCount: 25,
    multiplier: 5.0,
    minRankedRequired: 0,
    isSecretBoss: true,
    badge: '5.0× BOSS',
  },
};

export const QUIZ_LEAGUE_ORDER: QuizLeagueId[] = [
  'open',
  'graded',
  'heroes',
  'digitan',
  'john_umamusume',
];

export interface QuizCategoryMeta {
  id: QuizCategory;
  label: string;
  shortLabel: string;
  description: string;
  emoji: string;
  badgeClass: string;
}

export const QUIZ_CATEGORIES: Record<QuizCategory, QuizCategoryMeta> = {
  secrets: {
    id: 'secrets',
    label: 'Tracen Confidential',
    shortLabel: 'Secrets',
    description: 'Masked "Did you know?" trainee trivia',
    emoji: '🤫',
    badgeClass:
      'bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 border-amber-400/45 light:border-amber-300',
  },
  colors: {
    id: 'colors',
    label: 'Chromatic Instinct',
    shortLabel: 'Colors',
    description: 'Signature dual hex color swatches',
    emoji: '🎨',
    badgeClass:
      'bg-pink-500/20 light:bg-pink-100 text-pink-200 light:text-pink-800 border-pink-400/45 light:border-pink-300',
  },
  anatomy: {
    id: 'anatomy',
    label: 'Ear & Tail Tell',
    shortLabel: 'Anatomy',
    description: 'Characteristic ear & tail lore clues',
    emoji: '🥕',
    badgeClass:
      'bg-fuchsia-500/20 light:bg-fuchsia-100 text-fuchsia-200 light:text-fuchsia-800 border-fuchsia-400/45 light:border-fuchsia-300',
  },
  quote: {
    id: 'quote',
    label: 'Voice in Your Head',
    shortLabel: 'Quotes',
    description: 'Masked signature self-introduction lines',
    emoji: '💬',
    badgeClass:
      'bg-cyan-500/20 light:bg-cyan-100 text-cyan-200 light:text-cyan-800 border-cyan-400/45 light:border-cyan-300',
  },
  vitals: {
    id: 'vitals',
    label: 'Vital Stats & Campus',
    shortLabel: 'Vitals',
    description: 'Dorm, birthday, height, 3-sizes & L/R shoes',
    emoji: '👟',
    badgeClass:
      'bg-violet-500/20 light:bg-violet-100 text-violet-200 light:text-violet-800 border-violet-400/45 light:border-violet-300',
  },
};

export const QUIZ_CATEGORY_ORDER: QuizCategory[] = [
  'secrets',
  'colors',
  'anatomy',
  'quote',
  'vitals',
];

export interface QuizQuestionSubVisual {
  type: 'colors' | 'clue';
  primaryHex?: string;
  secondaryHex?: string;
  sublabel?: string;
  clueText?: string;
}

export interface QuizQuestion {
  id: string;
  target: Trainee;
  targetRank?: number;
  category: QuizCategory;
  promptText: string;
  subVisual: QuizQuestionSubVisual;
  options: Trainee[]; // 4 shuffled trainees (1 target + 3 unambiguous decoys)
  eliminatedOrder: [string, string]; // 2 wrong trainee IDs eliminated at 10s & 20s elapsed
  revealFact: string;
}

export interface QuizLeagueBest {
  bestCorrect: number;
  totalQuestions: number;
  highScore: number;
  updatedAt: string;
}

export type QuizLeagueBestMap = Partial<Record<QuizLeagueId, QuizLeagueBest>>;

export type QuizCategoryStats = Partial<
  Record<QuizCategory, { correct: number; total: number }>
>;

export const DIGITAN_SECRET_BOSS_STORAGE_KEY = 'digitan_secret_boss_unlocked';
export const QUIZ_LEAGUE_PB_STORAGE_KEY = 'digitan_exam_league_pbs_v1';
export const QUIZ_STATS_STORAGE_KEY = 'digitan_exam_category_stats_v1';

export type VerdictRank = 'EX' | 'S+' | 'S' | 'A' | 'B' | 'C' | 'D' | 'F';

export interface LeagueVerdict {
  rank: VerdictRank;
  title: string;
  reaction: string;
  chibiSrc: string;
  badgeClass: string;
  rankGradientClass: string;
  unlockedSecretBoss?: boolean;
}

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
 * with '???' so bio clues never leak the answer.
 */
export function maskTraineeName(text: string, trainee: Trainee): string {
  if (!text) return '';
  let masked = text;

  const fullNames = [trainee.nameEn, trainee.nameJp]
    .map((n) => (n || '').trim())
    .filter(Boolean);

  for (const name of fullNames) {
    masked = masked.replace(new RegExp(escapeRegExp(name), 'gi'), '???');
  }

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
    masked = masked.replace(new RegExp(`\\b${escapeRegExp(token)}\\b`, 'gi'), '???');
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
  primaryPool: Trainee[],
  fallbackPool: Trainee[],
  predicate: (candidate: Trainee) => boolean
): Trainee[] | null {
  const seen = new Set<string>([target.id]);
  const chosen: Trainee[] = [];

  for (const c of shuffleCopy(primaryPool)) {
    if (chosen.length >= 3) break;
    if (!seen.has(c.id) && predicate(c)) {
      seen.add(c.id);
      chosen.push(c);
    }
  }

  if (chosen.length < 3) {
    for (const c of shuffleCopy(fallbackPool)) {
      if (chosen.length >= 3) break;
      if (!seen.has(c.id) && predicate(c)) {
        seen.add(c.id);
        chosen.push(c);
      }
    }
  }

  return chosen.length === 3 ? chosen : null;
}

function makeEliminatedOrder(target: Trainee, decoys: Trainee[]): [string, string] {
  const wrongIds = shuffleCopy(decoys.filter((d) => d.id !== target.id).map((d) => d.id));
  return [wrongIds[0] || '', wrongIds[1] || wrongIds[0] || ''];
}

function buildQuestionFromTarget(
  category: QuizCategory,
  target: Trainee,
  primaryPool: Trainee[],
  fallbackPool: Trainee[],
  mode: TerminologyMode,
  questionIdx: number,
  rankByTraineeId?: Record<string, number>
): QuizQuestion | null {
  const targetRank = rankByTraineeId?.[target.id];
  const rankTag = typeof targetRank === 'number' ? `#${targetRank} ` : '';
  const targetName = `${rankTag}${getDisplayName(target, mode)}`;

  switch (category) {
    case 'secrets': {
      const secrets = (target.bio?.secrets || []).filter((s) => s.trim().length > 8);
      if (secrets.length === 0) return null;
      const chosenSecret = secrets[Math.floor(Math.random() * secrets.length)];
      const decoys = pickDecoys(
        target,
        primaryPool,
        fallbackPool,
        (c) => !(c.bio?.secrets || []).includes(chosenSecret)
      );
      if (!decoys) return null;

      return {
        id: `q-${questionIdx}-secrets-${target.id}`,
        target,
        targetRank,
        category: 'secrets',
        promptText: 'Which Umamusume does this Tracen Confidential secret belong to?',
        subVisual: {
          type: 'clue',
          sublabel: 'Tracen Confidential • Did You Know?',
          clueText: truncateClue(maskTraineeName(chosenSecret, target), 185),
        },
        options: shuffleCopy([target, ...decoys]),
        eliminatedOrder: makeEliminatedOrder(target, decoys),
        revealFact: `${targetName}: “${truncateClue(chosenSecret, 145)}”`,
      };
    }

    case 'colors': {
      const primary = (target.colors?.primary || '').trim().toUpperCase();
      const secondary = (target.colors?.secondary || '').trim().toUpperCase();
      if (!primary || !secondary) return null;

      const decoys = pickDecoys(
        target,
        primaryPool,
        fallbackPool,
        (c) =>
          Boolean(c.colors?.primary) &&
          Boolean(c.colors?.secondary) &&
          !(
            c.colors.primary.toUpperCase() === primary &&
            c.colors.secondary.toUpperCase() === secondary
          )
      );
      if (!decoys) return null;

      return {
        id: `q-${questionIdx}-colors-${target.id}`,
        target,
        targetRank,
        category: 'colors',
        promptText: 'Whose signature palette is this?',
        subVisual: {
          type: 'colors',
          primaryHex: primary,
          secondaryHex: secondary,
          sublabel: 'Signature Colors',
        },
        options: shuffleCopy([target, ...decoys]),
        eliminatedOrder: makeEliminatedOrder(target, decoys),
        revealFact: `${targetName}'s official colors are ${primary} & ${secondary}.`,
      };
    }

    case 'anatomy': {
      const traits: { label: string; text: string }[] = [];
      if (target.bio?.earsFact?.trim()) {
        traits.push({ label: 'Ear Lore Clue', text: target.bio.earsFact.trim() });
      }
      if (target.bio?.tailFact?.trim()) {
        traits.push({ label: 'Tail Lore Clue', text: target.bio.tailFact.trim() });
      }
      if (traits.length === 0) return null;

      const pick = traits[Math.floor(Math.random() * traits.length)];
      const decoys = pickDecoys(
        target,
        primaryPool,
        fallbackPool,
        (c) => c.bio?.earsFact?.trim() !== pick.text && c.bio?.tailFact?.trim() !== pick.text
      );
      if (!decoys) return null;

      return {
        id: `q-${questionIdx}-anatomy-${target.id}`,
        target,
        targetRank,
        category: 'anatomy',
        promptText: `Whose ${pick.label === 'Ear Lore Clue' ? 'ears' : 'tail'} behave like this?`,
        subVisual: {
          type: 'clue',
          sublabel: pick.label,
          clueText: truncateClue(maskTraineeName(pick.text, target), 180),
        },
        options: shuffleCopy([target, ...decoys]),
        eliminatedOrder: makeEliminatedOrder(target, decoys),
        revealFact: `${targetName} — ${pick.label}: “${truncateClue(pick.text, 130)}”`,
      };
    }

    case 'quote': {
      const quote = target.bio?.introQuote?.trim();
      if (!quote || quote.length < 10) return null;

      const decoys = pickDecoys(
        target,
        primaryPool,
        fallbackPool,
        (c) => (c.bio?.introQuote?.trim() || '') !== quote
      );
      if (!decoys) return null;

      return {
        id: `q-${questionIdx}-quote-${target.id}`,
        target,
        targetRank,
        category: 'quote',
        promptText: 'Which trainee introduces herself with this line?',
        subVisual: {
          type: 'clue',
          sublabel: 'Voice in Your Head',
          clueText: `“${truncateClue(maskTraineeName(quote, target), 170)}”`,
        },
        options: shuffleCopy([target, ...decoys]),
        eliminatedOrder: makeEliminatedOrder(target, decoys),
        revealFact: `${targetName}: “${truncateClue(quote, 135)}”`,
      };
    }

    case 'vitals': {
      const subOrder = shuffleCopy<'shoes' | 'measurements' | 'height' | 'dorm' | 'birthday'>([
        'shoes',
        'measurements',
        'height',
        'dorm',
        'birthday',
      ]);

      for (const sub of subOrder) {
        if (sub === 'shoes') {
          const parsed = parseShoeSizes(target.bio?.shoes);
          if (!parsed || !target.bio?.shoes) continue;
          const decoys = pickDecoys(target, primaryPool, fallbackPool, (c) => {
            const cp = parseShoeSizes(c.bio?.shoes);
            if (!cp) return false;
            return cp.left !== parsed.left || cp.right !== parsed.right;
          });
          if (!decoys) continue;

          return {
            id: `q-${questionIdx}-vitals-shoes-${target.id}`,
            target,
            targetRank,
            category: 'vitals',
            promptText: parsed.isAsymmetrical
              ? 'Which trainee has this asymmetrical Left / Right shoe fit?'
              : 'Which of these 4 trainees wears this exact Tracen shoe size?',
            subVisual: {
              type: 'clue',
              sublabel: parsed.isAsymmetrical
                ? 'Asymmetrical Shoe Fit (L ≠ R)'
                : 'Tracen Shoe Size',
              clueText: target.bio.shoes,
            },
            options: shuffleCopy([target, ...decoys]),
            eliminatedOrder: makeEliminatedOrder(target, decoys),
            revealFact: `${targetName} wears ${target.bio.shoes}.`,
          };
        }

        if (sub === 'measurements') {
          if (getTraineeCategory(target) === 'human' || !target.bio?.measurements?.trim()) {
            continue;
          }
          const meas = target.bio.measurements.trim();
          const decoys = pickDecoys(
            target,
            primaryPool,
            fallbackPool,
            (c) =>
              getTraineeCategory(c) !== 'human' &&
              Boolean(c.bio?.measurements) &&
              c.bio.measurements!.trim() !== meas
          );
          if (!decoys) continue;

          return {
            id: `q-${questionIdx}-vitals-3sizes-${target.id}`,
            target,
            targetRank,
            category: 'vitals',
            promptText: 'Whose Tailor Studio 3-Sizes match these exact measurements?',
            subVisual: {
              type: 'clue',
              sublabel: 'Official 3-Sizes (B · W · H)',
              clueText: meas,
            },
            options: shuffleCopy([target, ...decoys]),
            eliminatedOrder: makeEliminatedOrder(target, decoys),
            revealFact: `${targetName} measures ${meas}.`,
          };
        }

        if (sub === 'height') {
          const hCm = target.bio?.heightCm;
          if (!hCm || hCm <= 0) continue;
          const decoys = pickDecoys(
            target,
            primaryPool,
            fallbackPool,
            (c) => Boolean(c.bio?.heightCm) && c.bio.heightCm !== hCm
          );
          if (!decoys) continue;

          return {
            id: `q-${questionIdx}-vitals-height-${target.id}`,
            target,
            targetRank,
            category: 'vitals',
            promptText: 'Which of these 4 trainees stands at this exact height?',
            subVisual: {
              type: 'clue',
              sublabel: 'Infirmary Height Reading',
              clueText: `${hCm} cm`,
            },
            options: shuffleCopy([target, ...decoys]),
            eliminatedOrder: makeEliminatedOrder(target, decoys),
            revealFact: `${targetName} is ${hCm} cm tall.`,
          };
        }

        if (sub === 'birthday') {
          const bday = target.bio?.birthday?.trim();
          if (!bday || bday === 'Unknown' || bday === '-') continue;
          const decoys = pickDecoys(
            target,
            primaryPool,
            fallbackPool,
            (c) => Boolean(c.bio?.birthday?.trim()) && c.bio.birthday.trim() !== bday
          );
          if (!decoys) continue;

          return {
            id: `q-${questionIdx}-vitals-birthday-${target.id}`,
            target,
            targetRank,
            category: 'vitals',
            promptText: 'Which of these 4 trainees celebrates her birthday on this date?',
            subVisual: {
              type: 'clue',
              sublabel: 'Academy Birthday Calendar',
              clueText: bday,
            },
            options: shuffleCopy([target, ...decoys]),
            eliminatedOrder: makeEliminatedOrder(target, decoys),
            revealFact: `${targetName}'s birthday is ${bday}.`,
          };
        }

        if (sub === 'dorm') {
          const dorm = target.bio?.dormitory?.trim();
          if (!dorm) continue;
          const decoys = pickDecoys(
            target,
            primaryPool,
            fallbackPool,
            (c) => Boolean(c.bio?.dormitory?.trim()) && c.bio.dormitory.trim() !== dorm
          );
          if (!decoys) continue;

          return {
            id: `q-${questionIdx}-vitals-dorm-${target.id}`,
            target,
            targetRank,
            category: 'vitals',
            promptText: `Which of these 4 trainees resides in ${dorm}?`,
            subVisual: {
              type: 'clue',
              sublabel: 'Tracen Campus Housing',
              clueText: dorm,
            },
            options: shuffleCopy([target, ...decoys]),
            eliminatedOrder: makeEliminatedOrder(target, decoys),
            revealFact: `${targetName} lives in ${dorm}.`,
          };
        }
      }

      return null;
    }

    default:
      return null;
  }
}

/**
 * Generates an Agnes Digital Oshi Certification Exam session from any candidate pool
 * (ranked Top N slice, full roster, or Free Play customPool) with multi-select categories
 * and pre-selected 10s/20s decoy eliminations.
 */
export function generateQuizSession(
  pool: Trainee[],
  questionCount: number,
  enabledCategories: QuizCategory[],
  allTrainees: Trainee[],
  mode: TerminologyMode = 'global',
  rankByTraineeId?: Record<string, number>
): QuizQuestion[] {
  const uniquePool: Trainee[] = [];
  const seenPoolIds = new Set<string>();
  for (const t of pool) {
    if (t && !seenPoolIds.has(t.id)) {
      seenPoolIds.add(t.id);
      uniquePool.push(t);
    }
  }

  const fallbackPool: Trainee[] = allTrainees.length >= 4 ? allTrainees : uniquePool;
  if (uniquePool.length === 0 || fallbackPool.length < 4) return [];

  const activeCategories: QuizCategory[] =
    enabledCategories.length > 0 ? enabledCategories : [...QUIZ_CATEGORY_ORDER];

  const questions: QuizQuestion[] = [];
  const usedTargetIds = new Set<string>();
  const usedTargetCategoryPairs = new Set<string>();

  // Pass 1: prioritize unique trainees across shuffled categories
  let pass = 0;
  while (questions.length < questionCount && pass < 24) {
    const allowReuseTargets = pass >= activeCategories.length;
    const catCycle = shuffleCopy(activeCategories);
    let addedInPass = false;

    for (const cat of catCycle) {
      if (questions.length >= questionCount) break;

      const candidateTargets = shuffleCopy(uniquePool).filter((t) => {
        if (!allowReuseTargets && usedTargetIds.has(t.id)) return false;
        if (usedTargetCategoryPairs.has(`${cat}:${t.id}`)) return false;
        return true;
      });

      // On late fallback passes if pool is tiny (e.g. Top 5 across 5+ questions), allow same pair
      const fallbackTargets =
        candidateTargets.length > 0 || !allowReuseTargets ? candidateTargets : shuffleCopy(uniquePool);

      for (const target of fallbackTargets) {
        const q = buildQuestionFromTarget(
          cat,
          target,
          uniquePool,
          fallbackPool,
          mode,
          questions.length + 1,
          rankByTraineeId
        );
        if (q) {
          usedTargetIds.add(target.id);
          usedTargetCategoryPairs.add(`${cat}:${target.id}`);
          questions.push(q);
          addedInPass = true;
          break;
        }
      }
    }

    if (!addedInPass && allowReuseTargets) break;
    pass += 1;
  }

  return questions;
}

/**
 * Convenience helper for building a League pool from either ranked slots or a custom Free Play pool.
 */
export function buildLeaguePool(
  leagueId: QuizLeagueId,
  slots: OshiSlot[],
  allTrainees: Trainee[],
  customPool?: Trainee[]
): { pool: Trainee[]; rankByTraineeId: Record<string, number> } {
  const rankByTraineeId: Record<string, number> = {};
  for (const s of slots) {
    if (s.trainee) {
      rankByTraineeId[s.trainee.id] = s.rank;
    }
  }

  const league = QUIZ_LEAGUES[leagueId];
  if (league.id === 'john_umamusume') {
    return { pool: allTrainees, rankByTraineeId };
  }

  if (customPool && customPool.length > 0) {
    const pool = league.topLimit ? customPool.slice(0, league.topLimit) : customPool;
    return { pool, rankByTraineeId };
  }

  const ranked = slots
    .filter((s): s is { rank: number; trainee: Trainee } => s.trainee !== null)
    .sort((a, b) => a.rank - b.rank)
    .map((s) => s.trainee);

  const pool = league.topLimit ? ranked.slice(0, league.topLimit) : ranked;
  return { pool, rankByTraineeId };
}

/**
 * Computes speed-decay points for a correct answer:
 * Math.round((100 + 900 * (timeLeft / 30)) * league.multiplier) + (streak * 50)
 */
export function computeSpeedQuestionPoints(
  timeLeftSeconds: number,
  multiplier: number,
  currentStreakBeforeAnswer: number,
  isCorrect: boolean
): number {
  if (!isCorrect) return 0;
  const clampedTime = Math.max(0, Math.min(30, timeLeftSeconds));
  const baseDecay = Math.round((100 + 900 * (clampedTime / 30)) * multiplier);
  return baseDecay + currentStreakBeforeAnswer * 50;
}

/**
 * Question-count-calibrated verdict engine for Agnes Digital's Oshi Certification Exam.
 */
export function getLeagueVerdict(
  league: QuizLeagueId,
  correctCount: number,
  totalQuestions: number
): LeagueVerdict {
  const safeTotal = Math.max(1, totalQuestions);
  const pct = (correctCount / safeTotal) * 100;

  switch (league) {
    case 'open': {
      if (correctCount >= safeTotal) {
        return {
          rank: 'S',
          title: 'Certified Top 5 Devotee 🌸',
          reaction: 'Flawless 3/3! Pure, unfiltered Oshi devotion radiating from your soul~!',
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          badgeClass:
            'bg-pink-500/20 light:bg-pink-100 text-pink-200 light:text-pink-800 border-pink-400/50 light:border-pink-300',
          rankGradientClass: 'from-pink-400 via-rose-400 to-amber-300',
        };
      }
      if (correctCount === 2 || pct >= 60) {
        return {
          rank: 'B',
          title: 'Almost Loyal — Review Your #4 & #5! 👀',
          reaction: '2/3?! Excuse me, who in your Top 5 just got neglected?!',
          chibiSrc: '/chibis/AgnesDigitalChibi1.png',
          badgeClass:
            'bg-cyan-500/20 light:bg-cyan-100 text-cyan-200 light:text-cyan-800 border-cyan-400/50 light:border-cyan-300',
          rankGradientClass: 'from-cyan-400 to-blue-400',
        };
      }
      if (correctCount === 1 || pct > 0) {
        return {
          rank: 'D',
          title: 'FAKE FAN EXPOSED 💀',
          reaction: '1/3 on your OWN Top 5?! Report to Tracen Remedial Study immediately!!',
          chibiSrc: '/chibis/AgnesDigitalChibi1.png',
          badgeClass:
            'bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 border-amber-400/50 light:border-amber-300',
          rankGradientClass: 'from-amber-400 to-orange-500',
        };
      }
      return {
        rank: 'F',
        title: 'FRAUD ALERT — Did You Click Random 50?! 🚨',
        reaction:
          'ZERO OUT OF THREE?! Digitan is literally fainting from secondhand embarrassment!!',
        chibiSrc: '/chibis/AgnesDigitalChibi1.png',
        badgeClass:
          'bg-rose-500/20 light:bg-rose-100 text-rose-200 light:text-rose-800 border-rose-400/50 light:border-rose-300',
        rankGradientClass: 'from-rose-500 to-red-600',
      };
    }

    case 'graded': {
      if (correctCount >= safeTotal) {
        return {
          rank: 'S+',
          title: 'Graded League Champion ✨',
          reaction: '5/5 sweep across your Top 15! Truly a Trainer of culture and refinement!',
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          badgeClass:
            'bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 border-amber-400/50 light:border-amber-300',
          rankGradientClass: 'from-amber-300 via-pink-400 to-fuchsia-400',
        };
      }
      if (correctCount === 4 || pct >= 75) {
        return {
          rank: 'A',
          title: 'Devoted Tracen Trainer 💖',
          reaction: '4/5! Just one tiny slip—your Top 15 bond is rock solid!',
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          badgeClass:
            'bg-emerald-500/20 light:bg-emerald-100 text-emerald-200 light:text-emerald-800 border-emerald-400/50 light:border-emerald-300',
          rankGradientClass: 'from-emerald-300 to-cyan-400',
        };
      }
      if (correctCount === 3 || pct >= 55) {
        return {
          rank: 'B',
          title: 'Solid Roster Admirer 📖',
          reaction: '3/5—you definitely know your favorites, though #11–#15 need more study!',
          chibiSrc: '/chibis/AgnesDigitalChibi1.png',
          badgeClass:
            'bg-cyan-500/20 light:bg-cyan-100 text-cyan-200 light:text-cyan-800 border-cyan-400/50 light:border-cyan-300',
          rankGradientClass: 'from-cyan-400 to-indigo-400',
        };
      }
      return {
        rank: 'F',
        title: 'Casual Tourist Detected 💀',
        reaction: `Only ${correctCount}/${safeTotal}?! You really only memorize your Top 5, don't you?!`,
        chibiSrc: '/chibis/AgnesDigitalChibi1.png',
        badgeClass:
          'bg-rose-500/20 light:bg-rose-100 text-rose-200 light:text-rose-800 border-rose-400/50 light:border-rose-300',
        rankGradientClass: 'from-rose-500 to-red-600',
      };
    }

    case 'heroes': {
      if (pct >= 90) {
        return {
          rank: 'S+',
          title: 'Platinum Hero of Tracen 🏆',
          reaction: '90%+ across 30 Oshis?! Your brain is practically an encyclopedic fanbook!!',
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          badgeClass:
            'bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 border-amber-400/50 light:border-amber-300',
          rankGradientClass: 'from-amber-300 via-yellow-400 to-pink-400',
        };
      }
      if (pct >= 70) {
        return {
          rank: 'A',
          title: 'Hero of Tracen Academy ✨',
          reaction: '70%+! Remembering trivia this deep into your Top 30 is serious dedication!',
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          badgeClass:
            'bg-emerald-500/20 light:bg-emerald-100 text-emerald-200 light:text-emerald-800 border-emerald-400/50 light:border-emerald-300',
          rankGradientClass: 'from-emerald-300 to-cyan-400',
        };
      }
      if (pct >= 40) {
        return {
          rank: 'B',
          title: 'True Multi-Oshi Enthusiast 🔥',
          reaction: 'Respectable mid-bracket survival—you held your ground across 30 trainees!',
          chibiSrc: '/chibis/AgnesDigitalChibi1.png',
          badgeClass:
            'bg-cyan-500/20 light:bg-cyan-100 text-cyan-200 light:text-cyan-800 border-cyan-400/50 light:border-cyan-300',
          rankGradientClass: 'from-cyan-400 to-blue-400',
        };
      }
      return {
        rank: 'C',
        title: 'Overwhelmed by the Roster 📖',
        reaction: 'The 30-Uma depth got you this time—re-read those bio secrets and run it back!',
        chibiSrc: '/chibis/AgnesDigitalChibi1.png',
        badgeClass:
          'bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 border-amber-400/50 light:border-amber-300',
        rankGradientClass: 'from-amber-400 to-orange-500',
      };
    }

    case 'digitan': {
      const clearThreshold = Math.max(4, Math.ceil(safeTotal * 0.25));
      if (correctCount >= 10 || pct >= 66) {
        return {
          rank: 'S+',
          title: 'ASCENDED DIGITAN INCARNATE 🌸⚡',
          reaction:
            'IMPOSSIBLE!! Over two-thirds right on Arch-Tempered?! You ARE Digitan herself!!',
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          badgeClass:
            'bg-orange-500/25 light:bg-orange-100 text-orange-200 light:text-orange-800 border-orange-400/60 light:border-orange-300',
          rankGradientClass: 'from-amber-300 via-orange-400 to-rose-500',
          unlockedSecretBoss: true,
        };
      }
      if (correctCount >= clearThreshold) {
        return {
          rank: 'A',
          title: 'Arch-Tempered Survivor 🔥',
          reaction: 'YOU SURVIVED ARCH-TEMPERED DIGITAN!! Genuinely terrifying Oshi memory!!',
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          badgeClass:
            'bg-emerald-500/20 light:bg-emerald-100 text-emerald-200 light:text-emerald-800 border-emerald-400/50 light:border-emerald-300',
          rankGradientClass: 'from-emerald-300 via-amber-400 to-orange-400',
          unlockedSecretBoss: true,
        };
      }
      if (correctCount >= 1) {
        return {
          rank: 'C',
          title: 'Valiant Attempt — The Top 50 Abyss Bites Back!',
          reaction: 'So close to the 25% clear threshold! Ranks #35–#50 claimed another hunter!',
          chibiSrc: '/chibis/AgnesDigitalChibi1.png',
          badgeClass:
            'bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 border-amber-400/50 light:border-amber-300',
          rankGradientClass: 'from-amber-400 to-orange-500',
        };
      }
      return {
        rank: 'F',
        title: 'Carted Back to Camp 💀',
        reaction: '0/15?! One-shotted by Arch-Tempered Digitan—upgrade your lore armor first!',
        chibiSrc: '/chibis/AgnesDigitalChibi1.png',
        badgeClass:
          'bg-rose-500/20 light:bg-rose-100 text-rose-200 light:text-rose-800 border-rose-400/50 light:border-rose-300',
        rankGradientClass: 'from-rose-500 to-red-700',
      };
    }

    case 'john_umamusume': {
      if (correctCount >= 15 || pct >= 60) {
        return {
          rank: 'EX',
          title: 'UNDISPUTED JOHN UMAMUSUME 👑⚡',
          reaction:
            'KNEEL BEFORE ROYALTY!! You conquered the entire 175-Uma archive without defeat!!',
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          badgeClass:
            'bg-amber-500/25 light:bg-amber-100 text-amber-200 light:text-amber-800 border-amber-400/70 light:border-amber-400',
          rankGradientClass: 'from-yellow-300 via-amber-400 to-rose-500',
        };
      }
      if (correctCount >= 6 || pct >= 24) {
        return {
          rank: 'S',
          title: 'Demigod of Tracen Lore 🔥',
          reaction:
            'Unbelievable recall across the whole academy—even Digitan is taking notes!!',
          chibiSrc: '/chibis/AgnesDigitalChibi1-2.png',
          badgeClass:
            'bg-pink-500/20 light:bg-pink-100 text-pink-200 light:text-pink-800 border-pink-400/50 light:border-pink-300',
          rankGradientClass: 'from-pink-400 via-rose-400 to-amber-400',
        };
      }
      if (correctCount >= 1) {
        return {
          rank: 'B',
          title: 'Felled by the 175-Uma Gauntlet ⚔️',
          reaction:
            "You landed hits on the Secret Boss! Most trainers don't even survive one round!",
          chibiSrc: '/chibis/AgnesDigitalChibi1.png',
          badgeClass:
            'bg-cyan-500/20 light:bg-cyan-100 text-cyan-200 light:text-cyan-800 border-cyan-400/50 light:border-cyan-300',
          rankGradientClass: 'from-cyan-400 to-indigo-500',
        };
      }
      return {
        rank: 'F',
        title: 'YOU DIED — Digitan Claims Another Victim 💀',
        reaction:
          'The full 175-character roster showed zero mercy. Rest at the Site of Grace!',
        chibiSrc: '/chibis/AgnesDigitalChibi1.png',
        badgeClass:
          'bg-rose-500/20 light:bg-rose-100 text-rose-200 light:text-rose-800 border-rose-400/50 light:border-rose-300',
        rankGradientClass: 'from-rose-600 to-red-800',
      };
    }
  }
}

export function loadSecretBossUnlocked(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(DIGITAN_SECRET_BOSS_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveSecretBossUnlocked(unlocked = true): void {
  if (typeof window === 'undefined') return;
  try {
    if (unlocked) {
      localStorage.setItem(DIGITAN_SECRET_BOSS_STORAGE_KEY, 'true');
    } else {
      localStorage.removeItem(DIGITAN_SECRET_BOSS_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadLeaguePersonalBests(): QuizLeagueBestMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(QUIZ_LEAGUE_PB_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as QuizLeagueBestMap) : {};
  } catch {
    return {};
  }
}

export function recordLeaguePersonalBest(
  leagueId: QuizLeagueId,
  correctCount: number,
  totalQuestions: number,
  totalScore: number
): { bestMap: QuizLeagueBestMap; isNewBest: boolean } {
  const bestMap = loadLeaguePersonalBests();
  const prev = bestMap[leagueId];

  const isBetter =
    !prev ||
    correctCount > prev.bestCorrect ||
    (correctCount === prev.bestCorrect && totalScore > prev.highScore);

  if (isBetter || totalScore > (prev?.highScore || 0)) {
    bestMap[leagueId] = {
      bestCorrect: Math.max(prev?.bestCorrect || 0, correctCount),
      totalQuestions,
      highScore: Math.max(prev?.highScore || 0, totalScore),
      updatedAt: new Date().toISOString(),
    };
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(QUIZ_LEAGUE_PB_STORAGE_KEY, JSON.stringify(bestMap));
      } catch {
        // ignore storage errors
      }
    }
  }

  return { bestMap, isNewBest: isBetter };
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
