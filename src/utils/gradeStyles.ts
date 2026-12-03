// utils/gradeStyles.ts

import { AptitudeGrade } from '../types/trainee';

/**
 * Returns Tailwind classes for filled pill badges (bg, border, text)
 * with dedicated Tracen Daylight (light:) contrast support.
 */
export const getGradeBadgeStyle = (grade?: AptitudeGrade): string => {
  switch (grade) {
    case 'S':
    case 'A':
      return 'bg-orange-950/70 border-orange-500/60 text-orange-300 light:bg-orange-100 light:border-orange-300 light:text-orange-700';
    case 'B':
      return 'bg-rose-950/70 border-rose-500/60 text-rose-300 light:bg-rose-100 light:border-rose-300 light:text-rose-700';
    case 'C':
      return 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300 light:bg-emerald-100 light:border-emerald-300 light:text-emerald-700';
    case 'D':
      return 'bg-sky-950/70 border-sky-500/60 text-sky-300 light:bg-sky-100 light:border-sky-300 light:text-sky-700';
    case 'E':
      return 'bg-purple-950/70 border-purple-500/60 text-purple-300 light:bg-purple-100 light:border-purple-300 light:text-purple-700';
    case 'F':
    case 'G':
    default:
      return 'bg-slate-900/80 border-slate-700/80 text-slate-400 light:bg-slate-100 light:border-slate-300 light:text-slate-500';
  }
};

/**
 * Returns Tailwind classes for the standardized in-game square-rounded letter badges
 * inside <AptitudeMatrix /> capsules (S/A Orange, B Rose/Red, C Emerald, D Sky Blue, E Purple, F/G Neutral Slate).
 */
export const getAptitudeSquareBadgeStyle = (grade?: AptitudeGrade): string => {
  switch (grade) {
    case 'S':
      return 'bg-gradient-to-br from-amber-400 to-orange-500 border-amber-300/80 text-slate-950 shadow-sm shadow-orange-500/25';
    case 'A':
      return 'bg-orange-500/25 border-orange-400/75 text-orange-300 light:bg-orange-500 light:border-orange-600 light:text-white';
    case 'B':
      return 'bg-rose-500/25 border-rose-400/75 text-rose-300 light:bg-rose-500 light:border-rose-600 light:text-white';
    case 'C':
      return 'bg-emerald-500/25 border-emerald-400/75 text-emerald-300 light:bg-emerald-500 light:border-emerald-600 light:text-white';
    case 'D':
      return 'bg-sky-500/25 border-sky-400/75 text-sky-300 light:bg-sky-500 light:border-sky-600 light:text-white';
    case 'E':
      return 'bg-purple-500/25 border-purple-400/75 text-purple-300 light:bg-purple-500 light:border-purple-600 light:text-white';
    case 'F':
    case 'G':
    default:
      return 'bg-slate-800/90 border-slate-700 text-slate-400 light:bg-slate-100 light:border-slate-300 light:text-slate-500';
  }
};

/**
 * Returns Tailwind classes for inline aptitude text coloring (e.g. Surface badges)
 */
export const getGradeTextColor = (grade?: AptitudeGrade): string => {
  switch (grade) {
    case 'S':
    case 'A':
      return 'text-orange-400 light:text-orange-600 font-bold';
    case 'B':
      return 'text-rose-400 light:text-rose-600 font-bold';
    case 'C':
      return 'text-emerald-400 light:text-emerald-600 font-bold';
    case 'D':
      return 'text-sky-400 light:text-sky-600 font-bold';
    case 'E':
      return 'text-purple-400 light:text-purple-600 font-bold';
    case 'F':
    case 'G':
    default:
      return 'text-slate-500 light:text-slate-500 font-medium';
  }
};

/**
 * Returns Tailwind classes for rank number indicators
 */
export const getRankPillStyle = (rank: number): string => {
  if (rank === 1) {
    return 'bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 text-slate-950 font-black shadow-md shadow-amber-500/25';
  }
  if (rank === 2) {
    return 'bg-gradient-to-r from-slate-100 to-slate-300 text-slate-950 font-black shadow-md shadow-slate-300/20 border border-slate-300/80';
  }
  if (rank === 3) {
    return 'bg-gradient-to-r from-amber-600 to-amber-700 text-amber-100 font-black shadow-md shadow-amber-900/30';
  }
  // Ranks 4, 5, and above use crisp frosted slate
  return 'bg-slate-900/90 text-slate-200 border border-slate-700/80 light:bg-slate-100 light:text-slate-700 light:border-slate-300 font-black backdrop-blur-sm shadow-sm';
};