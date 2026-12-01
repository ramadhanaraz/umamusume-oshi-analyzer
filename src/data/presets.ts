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
    subtitle: 'Iconic teams, bloodlines & story arcs from the anime and manga',
    badgeClass: 'bg-pink-500/15 text-pink-300 border-pink-500/35',
  },
  {
    id: 'rl-eras',
    label: 'RL Racing Eras',
    subtitle: 'Auto-filtered from real-life thoroughbred active racing years',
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
    subtitle: 'Randomized instant 50s — pure chaos, Global-only, or color-aura matched',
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

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = (hex || '#EC4899').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { h: 330, s: 80, l: 60 };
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

interface AuraFamily {
  name: string;
  targetHue: number;
  monochrome?: boolean;
}

const COLOR_AURA_FAMILIES: AuraFamily[] = [
  { name: 'Crimson & Rose Aura', targetHue: 348 },
  { name: 'Sakura & Magenta Aura', targetHue: 320 },
  { name: 'Azure & Sapphire Aura', targetHue: 215 },
  { name: 'Emerald & Mint Aura', targetHue: 150 },
  { name: 'Golden & Amber Aura', targetHue: 42 },
  { name: 'Amethyst & Violet Aura', targetHue: 275 },
];

function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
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
      'The prestigious Mejiro Estate paired with the Tracen Student Council & aristocratic thoroughbred royalty.',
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
      'Auto-filtered from real-life thoroughbred records active across the iconic 1990s Golden Era.',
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
      'Auto-filtered from real-life thoroughbred careers debuting throughout the 2000s Heisei decade.',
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
      'Auto-filtered modern thoroughbred titans active from 2010 into the Reiwa era.',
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
    title: 'Ritto Dormitory Purebreds',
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
    title: 'Miho Dormitory Purebreds',
    tag: 'Miho Dorm',
    description:
      'Every single resident of Tracen Academy’s Miho Dormitory assembled in one unified stable.',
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
      'Picks a random signature color aura and fills 50 slots with trainees sharing matching primary palettes!',
    accentGradient: 'from-violet-500/20 via-pink-500/15 to-amber-500/15',
    borderHover: 'hover:border-violet-400/60',
    tagClass: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    isDynamicShuffle: true,
    previewIds: ['curren-chan', 'mihono-bourbon', 'agnes-tachyon', 'rice-shower', 'fine-motion'],
    resolve: (all) => {
      const family =
        COLOR_AURA_FAMILIES[Math.floor(Math.random() * COLOR_AURA_FAMILIES.length)];
      const umas = all.filter((t) => getTraineeCategory(t) !== 'human');
      const rankedByColor = [...umas].sort((a, b) => {
        const ha = hexToHsl(a.colors?.primary || '#EC4899');
        const hb = hexToHsl(b.colors?.primary || '#EC4899');
        const distA = hueDistance(ha.h, family.targetHue) + (ha.s < 18 ? 60 : 0);
        const distB = hueDistance(hb.h, family.targetHue) + (hb.s < 18 ? 60 : 0);
        return distA - distB;
      });
      return {
        trainees: rankedByColor.slice(0, TOTAL_SLOTS),
        metaLabel: family.name,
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
  allTrainees: Trainee[]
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
