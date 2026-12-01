import LZString from 'lz-string';
import {
  Trainee,
  WeightingMode,
  AptitudeFilterMode,
  AnalysisScope,
  DistributionBasis,
} from '../types/trainee';
import { OshiSlot } from './calculator';
import { normalizeTraineeId } from './traineeHelpers';

const getLZ = () => {
  if (typeof LZString !== 'undefined' && LZString.compressToEncodedURIComponent) {
    return LZString;
  }
  // @ts-expect-error fallback for default export
  return LZString?.default || LZString;
};

export interface DecodedRosterPayload {
  trainees: (Trainee | null)[];
  weightMode: WeightingMode;
  filterMode: AptitudeFilterMode;
  analysisScope: AnalysisScope;
  distributionBasis: DistributionBasis;
}

/**
 * Compresses trainee IDs along with calculation settings (weightMode, filterMode,
 * analysisScope, and distributionBasis) into a URL-safe string.
 */
export function encodeRosterToUrl(
  slots: OshiSlot[],
  weightMode: WeightingMode = 'tiered',
  filterMode: AptitudeFilterMode = 'aOnly',
  analysisScope: AnalysisScope = 50,
  distributionBasis: DistributionBasis = 'equalized'
): string {
  try {
    const lz = getLZ();
    const ids = slots.map((s) => s.trainee?.id || '');

    const payload = {
      ids,
      w: weightMode,
      f: filterMode,
      s: analysisScope,
      b: distributionBasis,
    };

    return lz.compressToEncodedURIComponent(JSON.stringify(payload));
  } catch (err) {
    console.error('Failed to encode roster to URL:', err);
    return '';
  }
}

/**
 * Decompresses and extracts the roster slots along with their saved calculation modes.
 * Automatically resolves legacy V1 trainee slug aliases (e.g., matikane-tannhauser -> matikanetannhauser)
 * and remains backward-compatible with older links lacking scope/basis fields.
 */
export function decodeRosterFromUrl(
  compressed: string,
  database: Trainee[]
): DecodedRosterPayload {
  const defaultResult: DecodedRosterPayload = {
    trainees: [],
    weightMode: 'tiered',
    filterMode: 'aOnly',
    analysisScope: 50,
    distributionBasis: 'equalized',
  };

  try {
    if (!compressed) return defaultResult;
    const lz = getLZ();
    const raw = lz.decompressFromEncodedURIComponent(compressed);
    if (!raw) return defaultResult;

    const map = new Map(database.map((t) => [t.id, t]));
    const resolveTrainee = (rawId: string | undefined): Trainee | null => {
      if (!rawId || !rawId.trim()) return null;
      const normalized = normalizeTraineeId(rawId);
      return map.get(normalized) || map.get(rawId.trim()) || null;
    };

    // Format A: Modern JSON payload (Includes calculations)
    if (raw.trim().startsWith('{')) {
      const parsed = JSON.parse(raw);
      const ids: string[] = Array.isArray(parsed.ids) ? parsed.ids : [];
      const trainees = ids.map((id) => resolveTrainee(id));

      const validWeights: WeightingMode[] = ['equal', 'tiered', 'linear'];
      const validFilters: AptitudeFilterMode[] = ['aOnly', 'acViable', 'allGrades'];
      const validScopes: AnalysisScope[] = [5, 15, 30, 50];
      const validBases: DistributionBasis[] = ['raw', 'equalized'];

      const parsedScope = Number(parsed.s) as AnalysisScope;

      return {
        trainees,
        weightMode: validWeights.includes(parsed.w) ? parsed.w : 'tiered',
        filterMode: validFilters.includes(parsed.f) ? parsed.f : 'aOnly',
        analysisScope: validScopes.includes(parsedScope) ? parsedScope : 50,
        distributionBasis: validBases.includes(parsed.b) ? parsed.b : 'equalized',
      };
    }

    // Format B: Legacy CSV fallback
    const ids = raw.split(',');
    const trainees = ids.map((id) => resolveTrainee(id));
    return {
      trainees,
      weightMode: 'tiered',
      filterMode: 'aOnly',
      analysisScope: 50,
      distributionBasis: 'equalized',
    };
  } catch (err) {
    console.error('Failed to decode roster from URL:', err);
    return defaultResult;
  }
}