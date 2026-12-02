export type AptitudeGrade = 'S' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export type TraineeCategory = 'playable' | 'upcoming' | 'npc' | 'human';

export interface TraineeColors {
  primary: string;   // e.g. "#EE6DCB"
  secondary: string; // e.g. "#FFDEF9"
}

export interface TraineeThreeSizes {
  bust: number;
  waist: number;
  hip: number;
}

export interface TraineeRelease {
  jpDate: string;                      // e.g. "2021-02-24" or "" if unreleased
  globalDate: string | null;           // e.g. "2025-06-26" or null if unreleased on Global
  globalEstimatedDate?: string | null; // e.g. "2027-03-20" from GameTora foresight when globalDate is null
}

export type CareerYear = 'Junior' | 'Classic' | 'Senior';
export type RaceGrade = 'G1' | 'G2' | 'G3' | 'OP' | 'Pre-OP' | 'Debut';

export interface TraineeCareerObjective {
  step: number;
  raceName: string;
  condition: string;          // e.g. "Place 1st in the Oka Sho"
  year: CareerYear;
  turn: number;               // 1–72
  halfMonth: string;          // e.g. "Early Apr", "Late May"
  grade: RaceGrade;
  surface?: 'Turf' | 'Dirt';
  distance?: string;          // e.g. "1600m"
}

export interface TraineeCareerRival {
  raceName: string;
  grade: RaceGrade;
  year: CareerYear;
  turn: number;               // 1–72
  halfMonth: string;          // e.g. "Early Apr"
  isObjectiveRace: boolean;
  surface?: 'Turf' | 'Dirt';
  distance?: string;
  rivals: string[];           // Matched canonical trainee ID slugs
}

export interface TraineePedigreeNode {
  name: string;
  traineeId?: string;         // Matched trainee ID slug if in roster
}

export interface TraineePedigree {
  sire?: TraineePedigreeNode;
  dam?: TraineePedigreeNode;
  sireSire?: TraineePedigreeNode;
  sireDam?: TraineePedigreeNode;
  damSire?: TraineePedigreeNode;
  damDam?: TraineePedigreeNode;
}

export interface TraineeRealHorse {
  active?: string;            // e.g. "1997-1999" (used for Era classification)
  record?: string;            // e.g. "10-4-2-1"
  country?: string;           // e.g. "Japan"
  races?: number;
  wins?: number;
  earnings?: string;          // e.g. "¥1,092,623,000"
  dob?: string;               // e.g. "May 2, 1995"
  dod?: string;               // "Alive" or formatted death date e.g. "Apr 27, 2018"
  siblings?: number;
  offspring?: number;
  pedigree?: TraineePedigree;
}

export interface TraineeBio {
  tagline: string;
  introQuote: string;
  voiceActor: { en: string; jp: string };
  birthday: string;
  heightCm: number;
  weightNote?: string;       // Humorous weight note, e.g. "Slight decrease (pre-race nerves)"
  measurements?: string;     // e.g. "B81 · W56 · H81"
  threeSizes?: TraineeThreeSizes;
  shoes?: string;            // e.g. "Left: 23.5cm Right: 23.0cm"
  strongPoints?: string;
  weakPoints?: string;
  family?: string;
  dormitory: string;         // e.g. "Ritto Dormitory" | "Miho Dormitory" | "Lives Alone (Off-Campus)" | "Off-Campus / None"
  schoolDivision: string;    // e.g. "Junior Division" | "Senior Division"
  earsFact?: string;
  tailFact?: string;
  secrets: string[];         // "Did you know?" Tracen trivia
  objectives?: TraineeCareerObjective[];
  careerRivals?: TraineeCareerRival[];
  realHorse?: TraineeRealHorse;
}

export interface TraineeV2Fields {
  charaId: number;
  category: TraineeCategory;   // 'playable' | 'upcoming' | 'npc' | 'human'
  isPlayable: boolean;         // category === 'playable'
  isReleasedGlobal: boolean;   // true if available on Global server
  raceImage: string;           // Local /trainees/race/{id}.webp path (or "" if pending)
  casualImage: string | null;  // Local /trainees/casual/{id}.webp path (null if unavailable)
  release?: TraineeRelease;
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
export type PoolFilterMode = 'all' | 'jpPlayable' | 'globalOnly' | 'upcoming' | 'npc' | 'human';
export type AnalysisScope = 5 | 15 | 30 | 50;
export type DistributionBasis = 'raw' | 'equalized';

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