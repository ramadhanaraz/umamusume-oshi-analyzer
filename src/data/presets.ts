import { Trainee } from '../types/trainee';
import { OshiSlot } from '../utils/calculator';
import { getTraineeCategory, parseActiveStartYear } from '../utils/traineeHelpers';

export type PresetCategory =
  | 'anime-manga'
  | 'rl-eras'
  | 'server-academy'
  | 'smart-shuffles';

export type PresetApplyMode = 'replace' | 'fill-empty';

export interface PresetCategoryMeta {
  id: PresetCategory;
  label: string;
  subtitle: string;
  badgeClass: string;
}

export const PRESET_CATEGORIES: PresetCategoryMeta[] = [
  {
    id: 'anime-manga',
    label: 'Anime & Manga Factions',
    subtitle: 'Iconic teams, lineages & story arcs from the anime and manga',
    badgeClass: 'bg-pink-500/15 text-pink-300 border-pink-500/35',
  },
  {
    id: 'rl-eras',
    label: 'RL Racing Eras',
    subtitle: 'Auto-filtered from real-life active racing years',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  },
  {
    id: 'server-academy',
    label: 'Server & Academy Packs',
    subtitle: 'Dynamic packs pulled straight from live server & Tracen Academy data',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  },
  {
    id: 'smart-shuffles',
    label: 'Smart Shuffles',
    subtitle: 'Instant 50-slot rolls — pure chaos, Global-only, or color-aura matched',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
  },
];

export interface PresetResolution {
  trainees: Trainee[];
  metaLabel?: string;
}

export interface PresetDefinition {
  id: string;
  category: PresetCategory;
  title: string;
  tag: string;
  description: string;
  accentGradient: string;
  borderHover: string;
  tagClass: string;
  isDynamicShuffle?: boolean;
  /** Deterministic preview slugs (fallback to first 5 resolved if omitted) */
  previewIds?: string[];
  resolve: (allTrainees: Trainee[]) => PresetResolution;
}

const TOTAL_SLOTS = 50;

export interface QuickAuraColor {
  name: string;
  hex: string;
}

export const QUICK_AURA_COLORS: QuickAuraColor[] = [
  { name: 'Sakura Pink', hex: '#EC4899' },
  { name: 'Crimson Red', hex: '#EF4444' },
  { name: 'Golden Amber', hex: '#F59E0B' },
  { name: 'Emerald Mint', hex: '#10B981' },
  { name: 'Sky Cyan', hex: '#0EA5E9' },
  { name: 'Royal Blue', hex: '#3B82F6' },
  { name: 'Amethyst Violet', hex: '#8B5CF6' },
  { name: 'Midnight Navy', hex: '#334155' },
];

function shuffleCopy<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickByOrderedIds(ids: string[], allTrainees: Trainee[]): Trainee[] {
  const byId = new Map(allTrainees.map((t) => [t.id, t]));
  const result: Trainee[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const found = byId.get(id);
    if (found && !seen.has(found.id)) {
      seen.add(found.id);
      result.push(found);
    }
  }
  return result;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || '#EC4899').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 236, g: 72, b: 153 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

/**
 * Redmean perceptual RGB color distance (approximates human chromatic perception).
 */
export function perceptualColorDistance(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const rMean = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
  );
}

/**
 * Ranks non-human Umamusume by perceptual color distance against colors.primary & colors.secondary.
 */
export function rankTraineesByColorHex(
  targetHex: string,
  allTrainees: Trainee[],
  limit: number = TOTAL_SLOTS
): Trainee[] {
  const umas = allTrainees.filter((t) => getTraineeCategory(t) !== 'human');
  return [...umas]
    .sort((a, b) => {
      const primA = perceptualColorDistance(targetHex, a.colors?.primary || '#EC4899');
      const secA = perceptualColorDistance(targetHex, a.colors?.secondary || '#6366F1');
      const scoreA = Math.min(primA, primA * 0.72 + secA * 0.28, secA * 1.15);

      const primB = perceptualColorDistance(targetHex, b.colors?.primary || '#EC4899');
      const secB = perceptualColorDistance(targetHex, b.colors?.secondary || '#6366F1');
      const scoreB = Math.min(primB, primB * 0.72 + secB * 0.28, secB * 1.15);

      if (Math.abs(scoreA - scoreB) < 0.001) return a.charaId - b.charaId;
      return scoreA - scoreB;
    })
    .slice(0, limit);
}

export const CURATED_PRESETS: PresetDefinition[] = [
  // =========================================================================
  // 1. ANIME & MANGA FACTIONS (5)
  // =========================================================================
  {
    id: 'team-spica',
    category: 'anime-manga',
    title: 'Team Spica & Classics',
    tag: 'Pretty Derby S1–S3',
    description:
      'Team Spica, Team Rigil, Team Canopus, and the classic Tracen icons that started the fandom.',
    accentGradient: 'from-rose-500/20 via-pink-500/10 to-transparent',
    borderHover: 'hover:border-rose-500/60',
    tagClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    resolve: (all) => ({
      trainees: pickByOrderedIds(
        [
          'special-week',
          'silence-suzuka',
          'tokai-teio',
          'mejiro-mcqueen',
          'gold-ship',
          'vodka',
          'daiwa-scarlet',
          'kitasan-black',
          'satono-diamond',
          'rice-shower',
          'mihono-bourbon',
          'nice-nature',
          'twin-turbo',
          'matikanetannhauser',
          'ikuno-dictus',
          'grass-wonder',
          'el-condor-pasa',
          'seiun-sky',
          'king-halo',
          'symboli-rudolf',
          'air-groove',
          'taiki-shuttle',
          'narita-brian',
          'biwa-hayahide',
          'winning-ticket',
          'narita-taishin',
          'mejiro-palmer',
          'daitaku-helios',
          'satono-crown',
          'cheval-grand',
          'duramente',
          'sounds-of-earth',
          'haru-urara',
          'sakura-bakushin-o',
          'mayano-top-gun',
        ],
        all
      ),
    }),
  },
  {
    id: 'cinderella-gray',
    category: 'anime-manga',
    title: 'Cinderella Gray & Star Blossom',
    tag: 'Manga Legends',
    description:
      'The Kasamatsu Beast Oguri Cap, Tamamo Cross, Sakura Laurel, and the fierce manga rivals.',
    accentGradient: 'from-slate-400/20 via-sky-500/10 to-transparent',
    borderHover: 'hover:border-sky-400/60',
    tagClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    resolve: (all) => ({
      trainees: pickByOrderedIds(
        [
          'oguri-cap',
          'tamamo-cross',
          'super-creek',
          'inari-one',
          'sakura-laurel',
          'narita-brian',
          'mayano-top-gun',
          'yaeno-muteki',
          'sakura-chiyono-o',
          'mejiro-ardan',
          'bamboo-memory',
          'gold-city',
          'symboli-rudolf',
          'maruzensky',
          'mr-cb',
          'sirius-symboli',
          'yamanin-zephyr',
          'hishi-amazon',
          'biwa-hayahide',
          'marvelous-sunday',
          'matikanefukukitaru',
          'fuji-kiseki',
          'sakura-chitose-o',
          'samson-big',
          'mejiro-ryan',
          'ines-fujin',
          'katsuragi-ace',
          'north-flight',
          'air-groove',
          'biko-pegasus',
        ],
        all
      ),
    }),
  },
  {
    id: 'rttt-new-era',
    category: 'anime-manga',
    title: 'Road to the Top & New Era',
    tag: 'OVA & Movie Aces',
    description:
      'Narita Top Road, Admire Vega, T.M. Opera O, Jungle Pocket, Agnes Tachyon, and the Beginning of a New Era cast.',
    accentGradient: 'from-amber-500/20 via-orange-500/10 to-transparent',
    borderHover: 'hover:border-amber-400/60',
    tagClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    resolve: (all) => ({
      trainees: pickByOrderedIds(
        [
          'narita-top-road',
          'admire-vega',
          'tm-opera-o',
          'jungle-pocket',
          'agnes-tachyon',
          'manhattan-cafe',
          'dantsu-flame',
          'fuji-kiseki',
          'meisho-doto',
          'curren-chan',
          'rice-shower',
          'haru-urara',
          'agnes-digital',
          'kurofune',
          'tanino-gimlet',
          'symboli-kris-s',
          'neo-universe',
          'hishi-miracle',
          'tap-dance-city',
          'cesario',
          'rhein-kraft',
          'air-messiah',
          'daring-heart',
          'still-in-love',
          'epiphaneia',
          'almond-eye',
          'gentildonna',
          'buena-vista',
          'loves-only-you',
          'chrono-genesis',
          'curren-bouquetdor',
          'daring-tact',
          'forever-young',
        ],
        all
      ),
    }),
  },
  {
    id: 'stay-gold-clan',
    category: 'anime-manga',
    title: 'The Stay Gold Clan',
    tag: 'Chaos Bloodline',
    description:
      'Stay Gold and her legendary chaotic descendants — Orfevre, Gold Ship, Dream Journey, Nakayama Festa, Fenomeno & rivals.',
    accentGradient: 'from-yellow-500/20 via-rose-500/10 to-transparent',
    borderHover: 'hover:border-yellow-400/60',
    tagClass: 'bg-yellow-500/15 text-yellow-200 border-yellow-500/35',
    resolve: (all) => ({
      trainees: pickByOrderedIds(
        [
          'stay-gold',
          'orfevre',
          'gold-ship',
          'dream-journey',
          'nakayama-festa',
          'fenomeno',
          'win-variation',
          'gentildonna',
          'mejiro-mcqueen',
          'buena-vista',
          'red-desire',
          'victoire-pisa',
          'rose-kingdom',
          'rulership',
          'eishin-flash',
          'tosen-jordan',
          'verxina',
          'vivlos',
          'cheval-grand',
          'lucky-lilac',
          'kiseki',
          'epiphaneia',
          'still-in-love',
          'admire-groove',
          'fusaichi-pandora',
          'win-marilyn',
          'titleholder',
          'efforia',
        ],
        all
      ),
    }),
  },
  {
    id: 'mejiro-council',
    category: 'anime-manga',
    title: 'Mejiro Bloodline & Council',
    tag: 'Tracen Royalty',
    description:
      'The prestigious Mejiro Estate paired with the Tracen Student Council & aristocratic Tracen royalty.',
    accentGradient: 'from-emerald-500/20 via-teal-500/10 to-transparent',
    borderHover: 'hover:border-emerald-400/60',
    tagClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    resolve: (all) => ({
      trainees: pickByOrderedIds(
        [
          'mejiro-mcqueen',
          'mejiro-ramonu',
          'mejiro-ardan',
          'mejiro-ryan',
          'mejiro-dober',
          'mejiro-bright',
          'mejiro-palmer',
          'symboli-rudolf',
          'air-groove',
          'narita-brian',
          'sirius-symboli',
          'symboli-kris-s',
          'fine-motion',
          'daiichi-ruby',
          'ksmiracle',
          'satono-diamond',
          'satono-crown',
          'gentildonna',
          'orfevre',
          'verxina',
          'vivlos',
          'cheval-grand',
          'daitaku-helios',
          'tokai-teio',
          'gold-ship',
          'tm-opera-o',
          'almond-eye',
          'buena-vista',
          'cesario',
          'daring-tact',
        ],
        all
      ),
    }),
  },

  // =========================================================================
  // 2. RL RACING ERAS (3 — auto-filtered from bio.realHorse.active)
  // =========================================================================
  {
    id: 'era-90s',
    category: 'rl-eras',
    title: '90s Golden Generation',
    tag: '1990–1999 Active',
    description:
      'Auto-filtered from real-life racing careers active across the iconic 1990s Golden Era.',
    accentGradient: 'from-amber-500/20 via-yellow-500/10 to-transparent',
    borderHover: 'hover:border-amber-400/60',
    tagClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    resolve: (all) => {
      const list = all.filter((t) => {
        const y = parseActiveStartYear(t.bio?.realHorse?.active);
        return y !== null && y >= 1990 && y < 2000;
      });
      return { trainees: list.slice(0, TOTAL_SLOTS), metaLabel: `${list.length} Umas` };
    },
  },
  {
    id: 'era-2000s',
    category: 'rl-eras',
    title: '2000s Heisei Legends',
    tag: '2000–2009 Active',
    description:
      'Auto-filtered from real-life racing careers debuting throughout the 2000s Heisei decade.',
    accentGradient: 'from-indigo-500/20 via-violet-500/10 to-transparent',
    borderHover: 'hover:border-indigo-400/60',
    tagClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
    resolve: (all) => {
      const list = all.filter((t) => {
        const y = parseActiveStartYear(t.bio?.realHorse?.active);
        return y !== null && y >= 2000 && y < 2010;
      });
      return { trainees: list.slice(0, TOTAL_SLOTS), metaLabel: `${list.length} Umas` };
    },
  },
  {
    id: 'era-2010s',
    category: 'rl-eras',
    title: '2010s+ Reiwa Aces',
    tag: '2010+ Active',
    description:
      'Auto-filtered modern racing legends active from 2010 into the Reiwa era.',
    accentGradient: 'from-fuchsia-500/20 via-pink-500/10 to-transparent',
    borderHover: 'hover:border-fuchsia-400/60',
    tagClass: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/35',
    resolve: (all) => {
      const list = all.filter((t) => {
        const y = parseActiveStartYear(t.bio?.realHorse?.active);
        return y !== null && y >= 2010;
      });
      return { trainees: list.slice(0, TOTAL_SLOTS), metaLabel: `${list.length} Umas` };
    },
  },

  // =========================================================================
  // 3. SERVER & ACADEMY PACKS (7 — auto-filtered from trainees.json)
  // =========================================================================
  {
    id: 'global-starter',
    category: 'server-academy',
    title: 'Global Server Starter 50',
    tag: 'Global Released',
    description:
      'The first 50 playable trainees currently released on the Global server, sorted by release order.',
    accentGradient: 'from-emerald-500/20 via-cyan-500/10 to-transparent',
    borderHover: 'hover:border-emerald-400/60',
    tagClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    resolve: (all) => {
      const list = all
        .filter((t) => getTraineeCategory(t) === 'playable' && t.isReleasedGlobal)
        .sort((a, b) => {
          const da = a.release?.globalDate || '9999-99-99';
          const db = b.release?.globalDate || '9999-99-99';
          if (da !== db) return da.localeCompare(db);
          return a.charaId - b.charaId;
        });
      return { trainees: list.slice(0, TOTAL_SLOTS), metaLabel: `${Math.min(50, list.length)} Global` };
    },
  },
  {
    id: 'future-wishlist',
    category: 'server-academy',
    title: 'Future Banner Wishlist',
    tag: 'JP-Only & Upcoming',
    description:
      'JP-exclusive playable Umas (ordered by upcoming Global forecast) plus announced Upcoming Umas.',
    accentGradient: 'from-violet-500/20 via-fuchsia-500/10 to-transparent',
    borderHover: 'hover:border-violet-400/60',
    tagClass: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    resolve: (all) => {
      const jpOnly = all
        .filter((t) => getTraineeCategory(t) === 'playable' && !t.isReleasedGlobal)
        .sort((a, b) => {
          const ea = a.release?.globalEstimatedDate || '9999-99-99';
          const eb = b.release?.globalEstimatedDate || '9999-99-99';
          if (ea !== eb) return ea.localeCompare(eb);
          return a.charaId - b.charaId;
        });
      const upcoming = all.filter((t) => getTraineeCategory(t) === 'upcoming');
      const combined = [...upcoming, ...jpOnly];
      return { trainees: combined.slice(0, TOTAL_SLOTS), metaLabel: `${combined.length} Future` };
    },
  },
  {
    id: 'underground-gems',
    category: 'server-academy',
    title: '1★ & 2★ Underground Gems',
    tag: 'Budget Royalty',
    description:
      'Every beloved 1★ and 2★ base-rarity playable Uma who carries hearts without needing 3★ luck.',
    accentGradient: 'from-amber-600/20 via-slate-500/10 to-transparent',
    borderHover: 'hover:border-amber-400/60',
    tagClass: 'bg-amber-500/15 text-amber-200 border-amber-500/35',
    resolve: (all) => {
      const list = all.filter(
        (t) => getTraineeCategory(t) === 'playable' && (t.baseRarity === 1 || t.baseRarity === 2)
      );
      return { trainees: list.slice(0, TOTAL_SLOTS), metaLabel: `${list.length} Gems` };
    },
  },
  {
    id: 'ritto-dorm',
    category: 'server-academy',
    title: 'Ritto Dormitory Lineup',
    tag: 'Ritto Dorm',
    description:
      'A curated 50-Uma showcase drawn exclusively from Tracen Academy’s bustling Ritto Dormitory.',
    accentGradient: 'from-emerald-500/20 via-lime-500/10 to-transparent',
    borderHover: 'hover:border-emerald-400/60',
    tagClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    resolve: (all) => {
      const list = all.filter(
        (t) =>
          getTraineeCategory(t) !== 'human' &&
          (t.bio?.dormitory || '').toLowerCase().includes('ritto')
      );
      return { trainees: list.slice(0, TOTAL_SLOTS), metaLabel: `${list.length} Ritto` };
    },
  },
  {
    id: 'miho-dorm',
    category: 'server-academy',
    title: 'Miho Dormitory Lineup',
    tag: 'Miho Dorm',
    description:
      'Every single resident of Tracen Academy’s Miho Dormitory assembled in one unified roster.',
    accentGradient: 'from-cyan-500/20 via-blue-500/10 to-transparent',
    borderHover: 'hover:border-cyan-400/60',
    tagClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    resolve: (all) => {
      const list = all.filter(
        (t) =>
          getTraineeCategory(t) !== 'human' &&
          (t.bio?.dormitory || '').toLowerCase().includes('miho')
      );
      return { trainees: list.slice(0, TOTAL_SLOTS), metaLabel: `${list.length} Miho` };
    },
  },
  {
    id: 'off-campus',
    category: 'server-academy',
    title: 'Off-Campus & Independent Aces',
    tag: 'Off-Campus / Solo',
    description:
      'Independent Umas living off-campus (like Maruzensky & Mr. C.B.) alongside unattached Tracen figures.',
    accentGradient: 'from-rose-500/20 via-amber-500/10 to-transparent',
    borderHover: 'hover:border-rose-400/60',
    tagClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    resolve: (all) => {
      const solo = all.filter((t) => t.bio?.dormitory === 'Lives Alone (Off-Campus)');
      const noneUmas = all.filter(
        (t) =>
          getTraineeCategory(t) !== 'human' &&
          t.bio?.dormitory === 'Off-Campus / None'
      );
      const staff = all.filter(
        (t) =>
          getTraineeCategory(t) === 'human' &&
          t.bio?.dormitory === 'Off-Campus / None'
      );
      const list = [...solo, ...noneUmas, ...staff];
      return { trainees: list.slice(0, TOTAL_SLOTS), metaLabel: `${list.length} Independent` };
    },
  },
  {
    id: 'dirt-sprinters',
    category: 'server-academy',
    title: 'Dirt Queens & Sprinters',
    tag: 'Dirt & Sprint A+',
    description:
      'Playable speedsters and sand specialists boasting S/A Sprint or S/A/B Dirt aptitudes.',
    accentGradient: 'from-orange-500/20 via-amber-500/10 to-transparent',
    borderHover: 'hover:border-orange-400/60',
    tagClass: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
    resolve: (all) => {
      const list = all.filter(
        (t) =>
          getTraineeCategory(t) === 'playable' &&
          (['S', 'A', 'B'].includes(t.surface.dirt) || ['S', 'A'].includes(t.distance.short))
      );
      return { trainees: list.slice(0, TOTAL_SLOTS), metaLabel: `${list.length} Specialists` };
    },
  },

  // =========================================================================
  // 4. SMART SHUFFLES (3)
  // =========================================================================
  {
    id: 'pure-chaos',
    category: 'smart-shuffles',
    title: 'Pure Chaos 50',
    tag: 'Full Random',
    description:
      'Spin the Tracen wheel! 50 completely randomized Umamusume from across the entire roster.',
    accentGradient: 'from-pink-500/20 via-purple-500/15 to-cyan-500/10',
    borderHover: 'hover:border-pink-400/60',
    tagClass: 'bg-pink-500/15 text-pink-300 border-pink-500/35',
    isDynamicShuffle: true,
    previewIds: ['gold-ship', 'twin-turbo', 'agnes-digital', 'haru-urara', 'marvelous-sunday'],
    resolve: (all) => {
      const umas = all.filter((t) => getTraineeCategory(t) !== 'human');
      return { trainees: shuffleCopy(umas).slice(0, TOTAL_SLOTS), metaLabel: 'Pure Chaos' };
    },
  },
  {
    id: 'global-random',
    category: 'smart-shuffles',
    title: 'Global-Only Random 50',
    tag: 'Global Shuffle',
    description:
      '50 randomized trainees strictly from the Global server playable roster — zero JP spoilers.',
    accentGradient: 'from-emerald-500/20 via-teal-500/15 to-cyan-500/10',
    borderHover: 'hover:border-emerald-400/60',
    tagClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    isDynamicShuffle: true,
    previewIds: ['special-week', 'silence-suzuka', 'tokai-teio', 'oguri-cap', 'maruzensky'],
    resolve: (all) => {
      const globalUmas = all.filter(
        (t) => getTraineeCategory(t) === 'playable' && t.isReleasedGlobal
      );
      return {
        trainees: shuffleCopy(globalUmas).slice(0, TOTAL_SLOTS),
        metaLabel: 'Global Random',
      };
    },
  },
  {
    id: 'color-aura',
    category: 'smart-shuffles',
    title: 'Color-Aura Matched 50',
    tag: 'Palette Sync',
    description:
      'Pick any signature color below (or roll the dice) to rank 50 trainees by closest matching primary & secondary aura!',
    accentGradient: 'from-violet-500/20 via-pink-500/15 to-amber-500/15',
    borderHover: 'hover:border-violet-400/60',
    tagClass: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    isDynamicShuffle: true,
    previewIds: ['curren-chan', 'mihono-bourbon', 'agnes-tachyon', 'rice-shower', 'fine-motion'],
    resolve: (all) => {
      const swatch = QUICK_AURA_COLORS[Math.floor(Math.random() * QUICK_AURA_COLORS.length)];
      return {
        trainees: rankTraineesByColorHex(swatch.hex, all, TOTAL_SLOTS),
        metaLabel: `${swatch.name} (${swatch.hex})`,
      };
    },
  },
];

const LEGACY_PRESET_ALIASES: Record<string, string> = {
  spica: 'team-spica',
  newEra: 'rttt-new-era',
  'new-era': 'rttt-new-era',
  random: 'pure-chaos',
};

export function findPresetById(presetId: string): PresetDefinition | undefined {
  const canonical = LEGACY_PRESET_ALIASES[presetId] ?? presetId;
  return CURATED_PRESETS.find((p) => p.id === canonical);
}

export function resolvePresetTrainees(
  presetId: string,
  allTrainees: Trainee[],
  customColorHex?: string
): { preset: PresetDefinition | null; trainees: Trainee[]; metaLabel?: string } {
  const preset = findPresetById(presetId);
  if (!preset) {
    return {
      preset: null,
      trainees: shuffleCopy(allTrainees.filter((t) => getTraineeCategory(t) !== 'human')).slice(
        0,
        TOTAL_SLOTS
      ),
    };
  }
  if (preset.id === 'color-aura' && customColorHex) {
    return {
      preset,
      trainees: rankTraineesByColorHex(customColorHex, allTrainees, TOTAL_SLOTS),
      metaLabel: customColorHex.toUpperCase(),
    };
  }
  const res = preset.resolve(allTrainees);
  return { preset, trainees: res.trainees, metaLabel: res.metaLabel };
}

export function getPresetPreviewTrainees(
  preset: PresetDefinition,
  allTrainees: Trainee[]
): Trainee[] {
  if (preset.previewIds && preset.previewIds.length > 0) {
    return pickByOrderedIds(preset.previewIds, allTrainees).slice(0, 5);
  }
  return preset.resolve(allTrainees).trainees.slice(0, 5);
}

/**
 * Applies a list of resolved trainees to the 50-slot roster using either:
 * - 'replace': overwrites all 50 slots with the incoming list
 * - 'fill-empty': keeps all existing picks in their current ranks and fills only remaining empty slots
 */
export function applyTraineesToSlots(
  currentSlots: OshiSlot[],
  incoming: Trainee[],
  mode: PresetApplyMode = 'replace'
): OshiSlot[] {
  if (mode === 'replace') {
    const deduped: Trainee[] = [];
    const seen = new Set<string>();
    for (const t of incoming) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        deduped.push(t);
      }
      if (deduped.length >= TOTAL_SLOTS) break;
    }
    return Array.from({ length: TOTAL_SLOTS }, (_, i) => ({
      rank: i + 1,
      trainee: deduped[i] || null,
    }));
  }

  // 'fill-empty': preserve existing non-null slots in exact order and fill gaps
  const existing = currentSlots
    .filter((s) => s.trainee !== null)
    .map((s) => s.trainee!);
  const existingIds = new Set(existing.map((t) => t.id));
  const combined = [...existing];

  for (const t of incoming) {
    if (combined.length >= TOTAL_SLOTS) break;
    if (!existingIds.has(t.id)) {
      existingIds.add(t.id);
      combined.push(t);
    }
  }

  return Array.from({ length: TOTAL_SLOTS }, (_, i) => ({
    rank: i + 1,
    trainee: combined[i] || null,
  }));
}
