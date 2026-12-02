import { Trainee } from '../types/trainee';
import { normalizeTraineeId } from './traineeHelpers';

export interface ImportedMatch {
  rawLine: string;
  trainee: Trainee;
  matchType: 'exact' | 'alias' | 'jp' | 'fuzzy';
}

export interface RosterImportResult {
  matched: ImportedMatch[];
  unmatched: string[];
  duplicates: string[];
  totalLines: number;
}

/**
 * Common Umamusume community nicknames, abbreviations, and TierMaker aliases.
 */
const COMMON_ALIASES: Record<string, string> = {
  spe: 'special-week',
  'spe-chan': 'special-week',
  spechan: 'special-week',
  suzuka: 'silence-suzuka',
  teio: 'tokai-teio',
  maruzen: 'maruzensky',
  maruzenski: 'maruzensky',
  oguri: 'oguri-cap',
  golshi: 'gold-ship',
  goldship: 'gold-ship',
  dasca: 'daiwa-scarlet',
  scarlet: 'daiwa-scarlet',
  mcqueen: 'mejiro-mcqueen',
  taiki: 'taiki-shuttle',
  grass: 'grass-wonder',
  el: 'el-condor-pasa',
  condor: 'el-condor-pasa',
  opera: 'tm-opera-o',
  'opera o': 'tm-opera-o',
  't m opera o': 'tm-opera-o',
  brian: 'narita-brian',
  rudolf: 'symboli-rudolf',
  kaichou: 'symboli-rudolf',
  digitan: 'agnes-digital',
  digital: 'agnes-digital',
  sky: 'seiun-sky',
  tamamo: 'tamamo-cross',
  tama: 'tamamo-cross',
  biwa: 'biwa-hayahide',
  mayano: 'mayano-top-gun',
  cafe: 'manhattan-cafe',
  bourbon: 'mihono-bourbon',
  ryan: 'mejiro-ryan',
  rice: 'rice-shower',
  tachyon: 'agnes-tachyon',
  ayabe: 'admire-vega',
  ticket: 'winning-ticket',
  tikezo: 'winning-ticket',
  shakur: 'air-shakur',
  flash: 'eishin-flash',
  curren: 'curren-chan',
  karen: 'curren-chan',
  bakushin: 'sakura-bakushin-o',
  'bakushin o': 'sakura-bakushin-o',
  sweep: 'sweep-tosho',
  creek: 'super-creek',
  falco: 'smart-falcon',
  festa: 'nakayama-festa',
  taishin: 'narita-taishin',
  urara: 'haru-urara',
  fukukitaru: 'matikanefukukitaru',
  'matikane fukukitaru': 'matikanefukukitaru',
  'mr cb': 'mr-cb',
  cb: 'mr-cb',
  doto: 'meisho-doto',
  dober: 'mejiro-dober',
  natie: 'nice-nature',
  nature: 'nice-nature',
  halo: 'king-halo',
  mambo: 'matikanetannhauser',
  machitan: 'matikanetannhauser',
  tannhauser: 'matikanetannhauser',
  'matikane tannhauser': 'matikanetannhauser',
  ikuno: 'ikuno-dictus',
  palmer: 'mejiro-palmer',
  helios: 'daitaku-helios',
  turbo: 'twin-turbo',
  dia: 'satono-diamond',
  diamond: 'satono-diamond',
  kita: 'kitasan-black',
  kitasan: 'kitasan-black',
  chiyono: 'sakura-chiyono-o',
  sirius: 'sirius-symboli',
  ardan: 'mejiro-ardan',
  bright: 'mejiro-bright',
  laurel: 'sakura-laurel',
  ntr: 'narita-top-road',
  'top road': 'narita-top-road',
  kris: 'symboli-kris-s',
  'kris s': 'symboli-kris-s',
  gimlet: 'tanino-gimlet',
  ruby: 'daiichi-ruby',
  ramonu: 'mejiro-ramonu',
  machan: 'aston-machan',
  crown: 'satono-crown',
  cheval: 'cheval-grand',
  pokke: 'jungle-pocket',
  pocket: 'jungle-pocket',
  rickey: 'copano-rickey',
  tarumae: 'hokko-tarumae',
  neo: 'neo-universe',
  dura: 'duramente',
  buena: 'buena-vista',
  orfe: 'orfevre',
  gentil: 'gentildonna',
  almond: 'almond-eye',
  'almond eye': 'almond-eye',
  lilac: 'lucky-lilac',
  chrono: 'chrono-genesis',
  bouquetdor: 'curren-bouquetdor',
  'curren bouquet dor': 'curren-bouquetdor',
  'stay gold': 'stay-gold',
  epiph: 'epiphaneia',
  tazuna: 'tazuna-hayakawa',
  akikawa: 'yayoi-akikawa',
  director: 'yayoi-akikawa',
  riko: 'riko-kashimoto',
  aoi: 'aoi-kiryuin',
  meek: 'happy-meek',
  'ks miracle': 'ksmiracle',
  'k s miracle': 'ksmiracle',
};

function normalizeLookupKey(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`.·•\-_]/g, ' ')
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips leading rank prefixes ("1.", "#2 -", "3)", "S:", "•", "-") and
 * splits multi-item tier lines ("S: Special Week, Tokai Teio") into clean candidate tokens.
 */
function extractCandidateEntries(rawText: string): string[] {
  const entries: string[] = [];
  const lines = rawText.split(/\r?\n/);

  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) continue;

    // Strip TierMaker headers like "S Tier:", "Tier 1:", "A -", "SS:"
    const tierHeaderMatch = line.match(/^(?:tier\s*)?(?:sss|ss|s|a|b|c|d|e|f|[1-4])(?:\s*tier)?\s*[:|]\s*(.*)$/i);
    if (tierHeaderMatch) {
      line = tierHeaderMatch[1].trim();
      if (!line) continue;
    }

    // If the line contains commas or tabs (e.g. "Special Week, Tokai Teio, Oguri Cap"), split them
    const segments =
      line.includes(',') || line.includes('\t') || line.includes('、')
        ? line.split(/[,、\t]+/)
        : [line];

    for (const seg of segments) {
      // Strip leading numbering / bullets like "1.", "#12)", "3 -", "- ", "• "
      const cleaned = seg
        .trim()
        .replace(/^(?:#?\d{1,2}\s*[.):\-–—]\s*|[-*•▸►]\s+)/, '')
        .replace(/\s*\([^)]*\)\s*$/, '') // strip trailing notes like "(3★)" or "(JP)"
        .trim();
      if (cleaned) {
        entries.push(cleaned);
      }
    }
  }

  return entries;
}

/**
 * Parses a pasted numbered/newline/TierMaker list of Umamusume names into matched Trainees.
 */
export function parseRosterText(
  rawText: string,
  allTrainees: Trainee[]
): RosterImportResult {
  const candidates = extractCandidateEntries(rawText);
  if (candidates.length === 0) {
    return { matched: [], unmatched: [], duplicates: [], totalLines: 0 };
  }

  const byId = new Map<string, Trainee>();
  const byEnNorm = new Map<string, Trainee>();
  const byEnCompact = new Map<string, Trainee>();
  const byJp = new Map<string, Trainee>();

  for (const t of allTrainees) {
    byId.set(t.id, t);
    const enNorm = normalizeLookupKey(t.nameEn);
    if (enNorm) {
      byEnNorm.set(enNorm, t);
      byEnCompact.set(enNorm.replace(/\s+/g, ''), t);
    }
    if (t.nameJp) {
      byJp.set(t.nameJp.trim(), t);
    }
  }

  const matched: ImportedMatch[] = [];
  const unmatched: string[] = [];
  const duplicates: string[] = [];
  const seenIds = new Set<string>();

  for (const raw of candidates) {
    const norm = normalizeLookupKey(raw);
    const compact = norm.replace(/\s+/g, '');
    const slugAttempt = normalizeTraineeId(raw.toLowerCase().trim().replace(/\s+/g, '-'));

    let found: Trainee | undefined;
    let matchType: ImportedMatch['matchType'] = 'exact';

    // 1. Exact JP name match
    if (byJp.has(raw.trim())) {
      found = byJp.get(raw.trim());
      matchType = 'jp';
    }
    // 2. Exact canonical ID or EN name match
    else if (byId.has(slugAttempt)) {
      found = byId.get(slugAttempt);
      matchType = 'exact';
    } else if (byEnNorm.has(norm)) {
      found = byEnNorm.get(norm);
      matchType = 'exact';
    } else if (byEnCompact.has(compact)) {
      found = byEnCompact.get(compact);
      matchType = 'exact';
    }
    // 3. Common fandom aliases
    else if (COMMON_ALIASES[norm] && byId.has(COMMON_ALIASES[norm])) {
      found = byId.get(COMMON_ALIASES[norm]);
      matchType = 'alias';
    } else if (COMMON_ALIASES[compact] && byId.has(COMMON_ALIASES[compact])) {
      found = byId.get(COMMON_ALIASES[compact]);
      matchType = 'alias';
    }
    // 4. Fuzzy substring / prefix match (only for queries >= 3 chars to avoid false positives)
    else if (norm.length >= 3) {
      // Prefer startsWith, then includes on EN or JP
      found =
        allTrainees.find((t) => normalizeLookupKey(t.nameEn).startsWith(norm)) ||
        allTrainees.find((t) => normalizeLookupKey(t.nameEn).includes(norm)) ||
        allTrainees.find((t) => t.nameJp && t.nameJp.includes(raw.trim()));
      matchType = 'fuzzy';
    }

    if (!found) {
      unmatched.push(raw);
      continue;
    }

    if (seenIds.has(found.id)) {
      duplicates.push(raw);
      continue;
    }

    seenIds.add(found.id);
    if (matched.length < 50) {
      matched.push({ rawLine: raw, trainee: found, matchType });
    }
  }

  return {
    matched,
    unmatched,
    duplicates,
    totalLines: candidates.length,
  };
}
