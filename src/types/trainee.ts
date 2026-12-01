export type AptitudeGrade = 'S' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export interface TraineeColors {
  primary: string;   // e.g. "#EE6DCB"
  secondary: string; // e.g. "#FFDEF9"
}

export interface TraineeThreeSizes {
  bust: number;
  waist: number;
  hip: number;
}

export interface TraineeBio {
  tagline: string;
  introQuote: string;
  voiceActor: { en: string; jp: string };
  birthday: string;
  heightCm: number;
  measurements?: string;     // e.g. "B81 · W56 · H81"
  threeSizes?: TraineeThreeSizes;
  dormitory: string;         // e.g. "Ritto Dormitory" | "Miho Dormitory"
  schoolDivision: string;    // e.g. "Junior Division" | "Senior Division"
  earsFact?: string;
  tailFact?: string;
  secrets: string[];         // "Did you know?" Tracen trivia
  realHorse?: {
    active?: string;         // e.g. "1997-1999" (used for Era classification)
    record?: string;
  };
}

export interface TraineeV2Fields {
  charaId: number;
  isPlayable: boolean;         // false for announced/NPC Umas
  isReleasedGlobal: boolean;   // true if available on Global server
  raceImage: string;           // Original race outfit 512x512 portrait
  casualImage: string | null;  // Casual/school 512x512 portrait (null for NPCs)
  colors: TraineeColors;
  bio: TraineeBio;
}

export interface Trainee extends TraineeV2Fields {
  id: string;
  nameEn: string;
  nameJp: string;
  emoji: string;
  image?: string;
  baseRarity: 1 | 2 | 3;
  costumes: string[];
  surface: {
    turf: AptitudeGrade;
    dirt: AptitudeGrade;
  };
  distance: {
    short: AptitudeGrade;
    mile: AptitudeGrade;
    medium: AptitudeGrade;
    long: AptitudeGrade;
  };
  style: {
    front: AptitudeGrade;
    pace: AptitudeGrade;
    late: AptitudeGrade;
    end: AptitudeGrade;
  };
}

export type TerminologyMode = 'global' | 'jp';
export type WeightingMode = 'equal' | 'tiered' | 'linear';
export type AptitudeFilterMode = 'aOnly' | 'acViable' | 'allGrades';
export type PortraitLookMode = 'race' | 'casual';
export type PoolFilterMode = 'all' | 'jpPlayable' | 'globalOnly' | 'upcoming';
export type AnalysisScope = 10 | 25 | 50;

export interface TerminologyDictionary {
  surface: {
    turf: string;
    dirt: string;
  };
  style: {
    front: string;
    pace: string;
    late: string;
    end: string;
  };
  distance: {
    short: string;
    mile: string;
    medium: string;
    long: string;
  };
}

export const TERMINOLOGY: Record<TerminologyMode, TerminologyDictionary> = {
  global: {
    surface: {
      turf: 'Turf',
      dirt: 'Dirt',
    },
    style: {
      front: 'Front Runner',
      pace: 'Pace Chaser',
      late: 'Late Surger',
      end: 'End Closer',
    },
    distance: {
      short: 'Sprint',
      mile: 'Mile',
      medium: 'Medium',
      long: 'Long',
    },
  },
  jp: {
    surface: {
      turf: 'Turf (芝)',
      dirt: 'Dirt (ダート)',
    },
    style: {
      front: 'Runner (逃げ)',
      pace: 'Leader (先行)',
      late: 'Betweener (差し)',
      end: 'Chaser (追込)',
    },
    distance: {
      short: 'Short (短距離)',
      mile: 'Mile (マイル)',
      medium: 'Medium (中距離)',
      long: 'Long (長距離)',
    },
  },
};