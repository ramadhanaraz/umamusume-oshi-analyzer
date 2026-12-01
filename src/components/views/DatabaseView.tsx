'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  X,
  Plus,
  Check,
  Star,
  Users,
  Trash2,
  Info,
  Sparkles,
  Globe,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Drama,
} from 'lucide-react';
import {
  Trainee,
  TerminologyMode,
  PortraitLookMode,
  PoolFilterMode,
} from '../../types/trainee';
import { getGradeBadgeStyle } from '../../utils/gradeStyles';
import {
  matchesPoolFilter,
  getTraineeCategory,
  parseBirthday,
  parseActiveStartYear,
  getActiveDecadeBucket,
  ActiveDecadeBucket,
} from '../../utils/traineeHelpers';
import { TraineePortrait } from '../common/TraineePortrait';
import { PortraitLookToggle } from '../common/PortraitLookToggle';

export type AptitudeFilterTag =
  | 'turf'
  | 'dirt'
  | 'front'
  | 'pace'
  | 'late'
  | 'end'
  | 'short'
  | 'mile'
  | 'medium'
  | 'long';

export type DatabaseSortKey =
  | 'catalog'
  | 'name'
  | 'height'
  | 'bust'
  | 'waist'
  | 'hip'
  | 'birthday'
  | 'jpRelease'
  | 'globalRelease'
  | 'irlEra';

export type SortDirection = 'asc' | 'desc';

interface DatabaseViewProps {
  trainees: Trainee[];
  activeTraineeIds: string[];
  activeTraineeRanks?: Record<string, number>;
  onAddTrainee: (trainee: Trainee) => void;
  onRemoveTrainee?: (rank: number) => void;
  onOpenBio?: (trainee: Trainee) => void;
  mode?: TerminologyMode;
  portraitLook?: PortraitLookMode;
  onChangePortraitLook?: (look: PortraitLookMode) => void;
  maxSlots?: number;
  isReadOnly?: boolean;
}

const MONTHS = [
  { value: 1, label: 'Jan' },
  { value: 2, label: 'Feb' },
  { value: 3, label: 'Mar' },
  { value: 4, label: 'Apr' },
  { value: 5, label: 'May' },
  { value: 6, label: 'Jun' },
  { value: 7, label: 'Jul' },
  { value: 8, label: 'Aug' },
  { value: 9, label: 'Sep' },
  { value: 10, label: 'Oct' },
  { value: 11, label: 'Nov' },
  { value: 12, label: 'Dec' },
] as const;

const DECADE_OPTIONS: { id: ActiveDecadeBucket; label: string }[] = [
  { id: '1970s-80s', label: '1970s–80s' },
  { id: '1990s', label: '1990s' },
  { id: '2000s', label: '2000s' },
  { id: '2010s+', label: '2010s+' },
];

const SORT_OPTIONS: { id: DatabaseSortKey; label: string }[] = [
  { id: 'catalog', label: 'Catalog Order' },
  { id: 'name', label: 'Name (A–Z)' },
  { id: 'height', label: 'Height (cm)' },
  { id: 'bust', label: 'Bust (B)' },
  { id: 'waist', label: 'Waist (W)' },
  { id: 'hip', label: 'Hip (H)' },
  { id: 'birthday', label: 'Birthday (Jan–Dec)' },
  { id: 'jpRelease', label: 'JP Release Date' },
  { id: 'globalRelease', label: 'Global Release Date' },
  { id: 'irlEra', label: 'IRL Active Era' },
];

// 1★ Bronze, 2★ Silver, 3★ Gold Theme Resolver
const getRarityTheme = (rarity: 1 | 2 | 3 = 3) => {
  if (rarity === 1) {
    return {
      badge: 'bg-amber-950/40 border-amber-700/60 text-amber-500',
      star: 'fill-amber-500 text-amber-500',
      label: '1★',
    };
  }
  if (rarity === 2) {
    return {
      badge: 'bg-slate-400/15 border-slate-400/40 text-slate-200',
      star: 'fill-slate-300 text-slate-300',
      label: '2★',
    };
  }
  return {
    badge: 'bg-amber-400/10 border-amber-400/40 text-amber-300',
    star: 'fill-amber-300 text-amber-300',
    label: '3★',
  };
};

function parseIsoTimestamp(dateStr?: string | null): number | null {
  if (!dateStr || !dateStr.trim()) return null;
  const ts = Date.parse(dateStr.trim());
  return isNaN(ts) ? null : ts;
}

function getSortMetric(trainee: Trainee, sortBy: DatabaseSortKey, mode: TerminologyMode): number | string | null {
  switch (sortBy) {
    case 'catalog':
      return trainee.charaId ?? 999999;
    case 'name':
      return (mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn).toLowerCase();
    case 'height':
      return trainee.bio?.heightCm && trainee.bio.heightCm > 0 ? trainee.bio.heightCm : null;
    case 'bust':
      return trainee.bio?.threeSizes?.bust && trainee.bio.threeSizes.bust > 0
        ? trainee.bio.threeSizes.bust
        : null;
    case 'waist':
      return trainee.bio?.threeSizes?.waist && trainee.bio.threeSizes.waist > 0
        ? trainee.bio.threeSizes.waist
        : null;
    case 'hip':
      return trainee.bio?.threeSizes?.hip && trainee.bio.threeSizes.hip > 0
        ? trainee.bio.threeSizes.hip
        : null;
    case 'birthday': {
      const b = parseBirthday(trainee.bio?.birthday);
      return b ? b.sortKey : null;
    }
    case 'jpRelease':
      return parseIsoTimestamp(trainee.release?.jpDate);
    case 'globalRelease':
      return parseIsoTimestamp(trainee.release?.globalDate);
    case 'irlEra':
      return parseActiveStartYear(trainee.bio?.realHorse?.active);
    default:
      return trainee.charaId ?? 999999;
  }
}

function getSortBadgeText(trainee: Trainee, sortBy: DatabaseSortKey): string | null {
  switch (sortBy) {
    case 'height':
      return trainee.bio?.heightCm ? `${trainee.bio.heightCm} cm` : null;
    case 'bust':
      return trainee.bio?.threeSizes?.bust ? `B${trainee.bio.threeSizes.bust}` : null;
    case 'waist':
      return trainee.bio?.threeSizes?.waist ? `W${trainee.bio.threeSizes.waist}` : null;
    case 'hip':
      return trainee.bio?.threeSizes?.hip ? `H${trainee.bio.threeSizes.hip}` : null;
    case 'birthday':
      return trainee.bio?.birthday || null;
    case 'jpRelease':
      return trainee.release?.jpDate ? `JP ${trainee.release.jpDate}` : null;
    case 'globalRelease':
      return trainee.release?.globalDate ? `GL ${trainee.release.globalDate}` : null;
    case 'irlEra':
      return trainee.bio?.realHorse?.active || null;
    default:
      return null;
  }
}

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  trainees = [],
  activeTraineeIds = [],
  activeTraineeRanks = {},
  onAddTrainee,
  onRemoveTrainee,
  onOpenBio,
  mode = 'global',
  portraitLook = 'race',
  onChangePortraitLook,
  maxSlots = 50,
  isReadOnly = false,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [poolFilter, setPoolFilter] = useState<PoolFilterMode>('all');
  const [selectedFilters, setSelectedFilters] = useState<AptitudeFilterTag[]>([]);

  // Sort controls
  const [sortBy, setSortBy] = useState<DatabaseSortKey>('catalog');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  // Collapsible Advanced Filters
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [bdayFromMonth, setBdayFromMonth] = useState<number>(0); // 0 = Any
  const [bdayFromDay, setBdayFromDay] = useState<number>(1);
  const [bdayToMonth, setBdayToMonth] = useState<number>(0); // 0 = Same as From Month (single-month filter)
  const [bdayToDay, setBdayToDay] = useState<number>(31);
  const [selectedDecades, setSelectedDecades] = useState<ActiveDecadeBucket[]>([]);
  const [dormFilter, setDormFilter] = useState<'all' | 'ritto' | 'miho'>('all');
  const [divisionFilter, setDivisionFilter] = useState<'all' | 'junior' | 'senior'>('all');
  const [selectedRarities, setSelectedRarities] = useState<(1 | 2 | 3)[]>([]);

  const advancedFilterCount = useMemo(() => {
    let count = 0;
    if (bdayFromMonth > 0) count += 1;
    if (selectedDecades.length > 0) count += 1;
    if (dormFilter !== 'all') count += 1;
    if (divisionFilter !== 'all') count += 1;
    if (selectedRarities.length > 0) count += 1;
    return count;
  }, [bdayFromMonth, selectedDecades, dormFilter, divisionFilter, selectedRarities]);

  const isFiltering =
    searchQuery.trim() !== '' ||
    selectedFilters.length > 0 ||
    poolFilter !== 'all' ||
    advancedFilterCount > 0;

  const isRosterFull = activeTraineeIds.length >= maxSlots;

  const poolCounts = useMemo(
    () => ({
      all: trainees.length,
      jpPlayable: trainees.filter((t) => getTraineeCategory(t) === 'playable').length,
      globalOnly: trainees.filter(
        (t) => getTraineeCategory(t) === 'playable' && t.isReleasedGlobal
      ).length,
      upcoming: trainees.filter((t) => getTraineeCategory(t) === 'upcoming').length,
      npc: trainees.filter((t) => getTraineeCategory(t) === 'npc').length,
    }),
    [trainees]
  );

  const isAptitudeViable = (tag: AptitudeFilterTag, trainee: Trainee): boolean => {
    if (!trainee.isPlayable) return false;
    switch (tag) {
      case 'turf':
        return ['S', 'A'].includes(trainee.surface.turf);
      case 'dirt':
        return ['S', 'A', 'B'].includes(trainee.surface.dirt);
      case 'front':
        return ['S', 'A'].includes(trainee.style.front);
      case 'pace':
        return ['S', 'A'].includes(trainee.style.pace);
      case 'late':
        return ['S', 'A'].includes(trainee.style.late);
      case 'end':
        return ['S', 'A'].includes(trainee.style.end);
      case 'short':
        return ['S', 'A'].includes(trainee.distance.short);
      case 'mile':
        return ['S', 'A'].includes(trainee.distance.mile);
      case 'medium':
        return ['S', 'A'].includes(trainee.distance.medium);
      case 'long':
        return ['S', 'A'].includes(trainee.distance.long);
      default:
        return true;
    }
  };

  const handleToggleFilter = (tag: AptitudeFilterTag) => {
    setSelectedFilters((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleToggleDecade = (decade: ActiveDecadeBucket) => {
    setSelectedDecades((prev) =>
      prev.includes(decade) ? prev.filter((d) => d !== decade) : [...prev, decade]
    );
  };

  const handleToggleRarity = (rarity: 1 | 2 | 3) => {
    setSelectedRarities((prev) =>
      prev.includes(rarity) ? prev.filter((r) => r !== rarity) : [...prev, rarity]
    );
  };

  const handleClearAdvancedFilters = () => {
    setBdayFromMonth(0);
    setBdayFromDay(1);
    setBdayToMonth(0);
    setBdayToDay(31);
    setSelectedDecades([]);
    setDormFilter('all');
    setDivisionFilter('all');
    setSelectedRarities([]);
  };

  const handleClearFilters = () => {
    setSelectedFilters([]);
    setSearchQuery('');
    setPoolFilter('all');
    handleClearAdvancedFilters();
  };

  const filteredAndSortedTrainees = useMemo(() => {
    const filtered = trainees.filter((trainee) => {
      if (!matchesPoolFilter(trainee, poolFilter)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchEn = trainee.nameEn?.toLowerCase().includes(q);
        const matchJp = trainee.nameJp?.includes(q);
        const matchDorm = trainee.bio?.dormitory?.toLowerCase().includes(q);
        if (!matchEn && !matchJp && !matchDorm) return false;
      }

      // Aptitude chips
      if (selectedFilters.length > 0) {
        const surfaceFilters = selectedFilters.filter((f) => ['turf', 'dirt'].includes(f));
        const styleFilters = selectedFilters.filter((f) => ['front', 'pace', 'late', 'end'].includes(f));
        const distanceFilters = selectedFilters.filter((f) => ['short', 'mile', 'medium', 'long'].includes(f));

        if (surfaceFilters.length > 0) {
          if (!surfaceFilters.some((tag) => isAptitudeViable(tag, trainee))) return false;
        }
        if (styleFilters.length > 0) {
          if (!styleFilters.some((tag) => isAptitudeViable(tag, trainee))) return false;
        }
        if (distanceFilters.length > 0) {
          if (!distanceFilters.some((tag) => isAptitudeViable(tag, trainee))) return false;
        }
      }

      // Advanced Filter 1: Birthday Month / Calendar Date Range
      if (bdayFromMonth > 0) {
        const bday = parseBirthday(trainee.bio?.birthday);
        if (!bday) return false;

        if (bdayToMonth === 0) {
          // Single-month filter (with optional day lower/upper bounds)
          if (bday.month !== bdayFromMonth) return false;
          if (bday.day < bdayFromDay || bday.day > bdayToDay) return false;
        } else {
          const startKey = bdayFromMonth * 100 + Math.max(1, Math.min(31, bdayFromDay));
          const endKey = bdayToMonth * 100 + Math.max(1, Math.min(31, bdayToDay));
          if (startKey <= endKey) {
            if (bday.sortKey < startKey || bday.sortKey > endKey) return false;
          } else {
            // Wrap-around calendar range (e.g., Dec 15 -> Jan 15)
            if (bday.sortKey < startKey && bday.sortKey > endKey) return false;
          }
        }
      }

      // Advanced Filter 2: IRL Active Decade
      if (selectedDecades.length > 0) {
        const bucket = getActiveDecadeBucket(trainee.bio?.realHorse?.active);
        if (!bucket || !selectedDecades.includes(bucket)) return false;
      }

      // Advanced Filter 3: Dormitory
      if (dormFilter !== 'all') {
        const dorm = (trainee.bio?.dormitory || '').toLowerCase();
        if (!dorm.includes(dormFilter)) return false;
      }

      // Advanced Filter 4: Division
      if (divisionFilter !== 'all') {
        const div = (trainee.bio?.schoolDivision || '').toLowerCase();
        if (!div.includes(divisionFilter)) return false;
      }

      // Advanced Filter 5: Base Rarity (Playable Umas only)
      if (selectedRarities.length > 0) {
        if (!trainee.isPlayable || !selectedRarities.includes(trainee.baseRarity)) {
          return false;
        }
      }

      return true;
    });

    // Deterministic sort with missing values always pushed to bottom
    return [...filtered].sort((a, b) => {
      const valA = getSortMetric(a, sortBy, mode);
      const valB = getSortMetric(b, sortBy, mode);

      const missingA = valA === null || valA === undefined || valA === '';
      const missingB = valB === null || valB === undefined || valB === '';
      if (missingA && missingB) return (a.charaId ?? 0) - (b.charaId ?? 0);
      if (missingA) return 1;
      if (missingB) return -1;

      let cmp = 0;
      if (typeof valA === 'string' && typeof valB === 'string') {
        cmp = valA.localeCompare(valB);
      } else {
        cmp = Number(valA) - Number(valB);
      }

      if (cmp === 0) {
        return (a.charaId ?? 0) - (b.charaId ?? 0);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [
    trainees,
    poolFilter,
    searchQuery,
    selectedFilters,
    bdayFromMonth,
    bdayFromDay,
    bdayToMonth,
    bdayToDay,
    selectedDecades,
    dormFilter,
    divisionFilter,
    selectedRarities,
    sortBy,
    sortDir,
    mode,
  ]);

  const labels = {
    front: mode === 'jp' ? '逃' : 'FR',
    pace: mode === 'jp' ? '先' : 'PC',
    late: mode === 'jp' ? '差' : 'LS',
    end: mode === 'jp' ? '追' : 'EC',
    short: mode === 'jp' ? '短' : 'SP',
    mile: mode === 'jp' ? 'マ' : 'MI',
    medium: mode === 'jp' ? '中' : 'MD',
    long: mode === 'jp' ? '長' : 'LG',
  };

  return (
    <div className="space-y-4 w-full animate-fadeIn select-none">
      {/* 1. Header Toolbar */}
      <div className="flex flex-wrap justify-between items-center gap-3 bg-[#0e1424] p-4 sm:p-5 rounded-3xl border border-slate-800/90 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-pink-500/15 border border-pink-500/30 flex items-center justify-center text-pink-400 shadow-inner shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
              Umamusume Character Database
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Browse {poolCounts.jpPlayable} playable JP trainees, {poolCounts.upcoming} upcoming &amp; {poolCounts.npc} story NPCs — click any card for bios &amp; secrets
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onChangePortraitLook && (
            <PortraitLookToggle lookMode={portraitLook} onChange={onChangePortraitLook} />
          )}

          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs">
            <span className="text-slate-400 font-medium">Top 50:</span>
            <span className="font-mono font-black text-pink-400">
              {activeTraineeIds.length} / {maxSlots}
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Database Filter Header */}
      <div className="sticky top-[185px] sm:top-[116px] md:top-[120px] z-30 py-1.5 sm:py-3 pb-2 sm:pb-5 bg-[#070b16]/95 backdrop-blur-md shadow-[0_12px_24px_-10px_rgba(7,11,22,0.95)] transition-all">
        <div className="p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl bg-[#0e1424] border border-slate-800/90 shadow-xl space-y-2.5 sm:space-y-3">
          {/* Server & Pool Filter Pills Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-0.5 touch-pan-x"
              role="group"
              aria-label="Server and pool filter"
            >
              {(
                [
                  {
                    id: 'all',
                    label: 'All Umas',
                    count: poolCounts.all,
                    activeClass:
                      'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-md shadow-pink-600/25',
                  },
                  {
                    id: 'jpPlayable',
                    label: 'JP Playable',
                    count: poolCounts.jpPlayable,
                    activeClass: 'bg-cyan-600 text-white shadow-md shadow-cyan-600/25',
                  },
                  {
                    id: 'globalOnly',
                    label: 'Global Server',
                    count: poolCounts.globalOnly,
                    activeClass: 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25',
                  },
                  {
                    id: 'upcoming',
                    label: 'Upcoming',
                    count: poolCounts.upcoming,
                    activeClass: 'bg-fuchsia-600 text-white shadow-md shadow-fuchsia-600/25',
                  },
                  {
                    id: 'npc',
                    label: 'Story NPC',
                    count: poolCounts.npc,
                    activeClass: 'bg-violet-600 text-white shadow-md shadow-violet-600/25',
                  },
                ] as const
              ).map((pill) => {
                const isSelected = poolFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setPoolFilter(pill.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      isSelected
                        ? pill.activeClass
                        : 'bg-slate-950/80 text-slate-400 border border-slate-800 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    {pill.id === 'globalOnly' && <Globe className="w-3 h-3 shrink-0" />}
                    {pill.id === 'upcoming' && <Sparkles className="w-3 h-3 shrink-0" />}
                    {pill.id === 'npc' && <Drama className="w-3 h-3 shrink-0" />}
                    <span>{pill.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                        isSelected ? 'bg-black/25 text-white' : 'bg-slate-900 text-slate-500'
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="text-[10px] sm:text-[11px] font-mono font-semibold px-1 sm:px-2 shrink-0 text-right text-slate-400">
              <strong className={isFiltering ? 'text-pink-400 font-bold' : 'text-white'}>
                {filteredAndSortedTrainees.length}
              </strong>
              <span className="text-slate-500">/{trainees.length}</span>
            </div>
          </div>

          {/* Search + Sort Selector + Advanced Filters Toggle Row */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 sm:w-4 h-3.5 sm:h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search by English name, Japanese name, or dormitory..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 sm:pl-9 pr-7 sm:pr-8 py-1.5 sm:py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-2 sm:top-2.5 text-slate-500 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Sort By + Direction + Advanced Filters Toggle */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
              <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-xl px-2 py-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <label htmlFor="database-sort-select" className="sr-only">
                  Sort trainees by
                </label>
                <select
                  id="database-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as DatabaseSortKey)}
                  className="bg-transparent text-xs font-bold text-slate-200 focus:outline-none cursor-pointer pr-1"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-slate-950 text-slate-100">
                      Sort: {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                  aria-label={`Sort direction: ${sortDir === 'asc' ? 'Ascending' : 'Descending'}`}
                  title={sortDir === 'asc' ? 'Ascending (click to reverse)' : 'Descending (click to reverse)'}
                  className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-cyan-300 transition-colors cursor-pointer"
                >
                  {sortDir === 'asc' ? (
                    <ArrowUp className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowAdvancedFilters((prev) => !prev)}
                aria-expanded={showAdvancedFilters}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all whitespace-nowrap cursor-pointer ${
                  showAdvancedFilters || advancedFilterCount > 0
                    ? 'bg-pink-600/20 border-pink-500/50 text-pink-200'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Advanced Filters</span>
                {advancedFilterCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-md bg-pink-500 text-white text-[10px] font-mono font-black">
                    {advancedFilterCount}
                  </span>
                )}
                {showAdvancedFilters ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Collapsible Advanced Filters Panel */}
          {showAdvancedFilters && (
            <div className="p-3 sm:p-4 rounded-2xl bg-slate-950/90 border border-slate-800/90 space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">
                  Advanced Bio &amp; Profile Filters
                </span>
                {advancedFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAdvancedFilters}
                    className="text-[11px] font-bold text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                  >
                    Clear Advanced Filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {/* Birthday Month / Calendar Date Range */}
                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5 lg:col-span-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300 block">
                    Birthday Month / Calendar Date Range
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-400">From:</span>
                      <select
                        aria-label="Birthday from month"
                        value={bdayFromMonth}
                        onChange={(e) => {
                          const m = Number(e.target.value);
                          setBdayFromMonth(m);
                          if (m === 0) {
                            setBdayFromDay(1);
                            setBdayToMonth(0);
                            setBdayToDay(31);
                          }
                        }}
                        className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] font-bold text-white focus:outline-none focus:border-pink-500"
                      >
                        <option value={0}>Any Month</option>
                        {MONTHS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        aria-label="Birthday from day"
                        min={1}
                        max={31}
                        disabled={bdayFromMonth === 0}
                        value={bdayFromDay}
                        onChange={(e) =>
                          setBdayFromDay(Math.max(1, Math.min(31, Number(e.target.value) || 1)))
                        }
                        className="w-12 bg-slate-950 border border-slate-800 rounded-lg px-1.5 py-1 text-[11px] font-mono text-center text-white disabled:opacity-40 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <span className="text-slate-500 text-xs">→</span>

                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-400">To:</span>
                      <select
                        aria-label="Birthday to month"
                        disabled={bdayFromMonth === 0}
                        value={bdayToMonth}
                        onChange={(e) => setBdayToMonth(Number(e.target.value))}
                        className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] font-bold text-white disabled:opacity-40 focus:outline-none focus:border-pink-500"
                      >
                        <option value={0}>Same Month</option>
                        {MONTHS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        aria-label="Birthday to day"
                        min={1}
                        max={31}
                        disabled={bdayFromMonth === 0}
                        value={bdayToDay}
                        onChange={(e) =>
                          setBdayToDay(Math.max(1, Math.min(31, Number(e.target.value) || 31)))
                        }
                        className="w-12 bg-slate-950 border border-slate-800 rounded-lg px-1.5 py-1 text-[11px] font-mono text-center text-white disabled:opacity-40 focus:outline-none focus:border-pink-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Base Rarity */}
                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                    Base Rarity
                  </span>
                  <div className="flex items-center gap-1.5">
                    {([1, 2, 3] as const).map((r) => {
                      const active = selectedRarities.includes(r);
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => handleToggleRarity(r)}
                          className={`flex-1 py-1 rounded-lg text-[11px] font-black border transition-all cursor-pointer ${
                            active
                              ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-sm'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {r}★
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* IRL Active Decade */}
                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                    IRL Active Decade
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {DECADE_OPTIONS.map((opt) => {
                      const active = selectedDecades.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleToggleDecade(opt.id)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                            active
                              ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dormitory */}
                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block">
                    Dormitory
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'Any' },
                        { id: 'ritto', label: 'Ritto' },
                        { id: 'miho', label: 'Miho' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDormFilter(opt.id)}
                        className={`flex-1 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          dormFilter === opt.id
                            ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Division */}
                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 block">
                    Division
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'Any' },
                        { id: 'junior', label: 'Junior' },
                        { id: 'senior', label: 'Senior' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDivisionFilter(opt.id)}
                        className={`flex-1 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          divisionFilter === opt.id
                            ? 'bg-cyan-600/25 border-cyan-400 text-cyan-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Horizontally Scrollable Aptitude Filter Chips */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto custom-scrollbar pb-1 pt-0.5 text-[10px] sm:text-[11px] touch-pan-x">
            <button
              type="button"
              onClick={() => setSelectedFilters([])}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                selectedFilters.length === 0
                  ? 'bg-pink-600 text-white shadow-md shadow-pink-600/25'
                  : 'bg-slate-950/80 text-slate-400 border border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              Any Aptitude
            </button>

            <div className="h-4 sm:h-5 w-px bg-slate-800 shrink-0" />

            {/* Surface */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 bg-slate-950/50 p-0.5 sm:p-1 rounded-xl sm:rounded-2xl border border-slate-800/60">
              <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-wider px-1.5 sm:px-2">
                Surface:
              </span>
              {(
                [
                  { id: 'turf', label: 'Turf', emoji: '🌿' },
                  { id: 'dirt', label: 'Dirt', emoji: '🏜️' },
                ] as const
              ).map((chip) => {
                const isSelected = selectedFilters.includes(chip.id);
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleToggleFilter(chip.id)}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1 cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <span>{chip.emoji}</span>
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="h-4 sm:h-5 w-px bg-slate-800 shrink-0" />

            {/* Style */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 bg-slate-950/50 p-0.5 sm:p-1 rounded-xl sm:rounded-2xl border border-slate-800/60">
              <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-wider px-1.5 sm:px-2">
                Style:
              </span>
              {(
                [
                  { id: 'front', label: mode === 'jp' ? '逃げ (FR)' : 'Front' },
                  { id: 'pace', label: mode === 'jp' ? '先行 (PC)' : 'Pace' },
                  { id: 'late', label: mode === 'jp' ? '差し (LS)' : 'Late' },
                  { id: 'end', label: mode === 'jp' ? '追込 (EC)' : 'End' },
                ] as const
              ).map((chip) => {
                const isSelected = selectedFilters.includes(chip.id);
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleToggleFilter(chip.id)}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-600 text-white shadow-sm'
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="h-4 sm:h-5 w-px bg-slate-800 shrink-0" />

            {/* Distance */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 bg-slate-950/50 p-0.5 sm:p-1 rounded-xl sm:rounded-2xl border border-slate-800/60">
              <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-wider px-1.5 sm:px-2">
                Dist:
              </span>
              {(
                [
                  { id: 'short', label: mode === 'jp' ? '短距離 (SP)' : 'Sprint' },
                  { id: 'mile', label: mode === 'jp' ? 'マイル (MI)' : 'Mile' },
                  { id: 'medium', label: mode === 'jp' ? '中距離 (MD)' : 'Medium' },
                  { id: 'long', label: mode === 'jp' ? '長距離 (LG)' : 'Long' },
                ] as const
              ).map((chip) => {
                const isSelected = selectedFilters.includes(chip.id);
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleToggleFilter(chip.id)}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Database Grid Showcase */}
      {filteredAndSortedTrainees.length === 0 ? (
        <div className="p-12 sm:p-16 rounded-3xl bg-[#0e1424] border border-slate-800/90 shadow-xl flex flex-col items-center justify-center text-center space-y-3">
          <div className="text-4xl select-none">🔍</div>
          <h3 className="text-base font-black text-white">No Trainees Found</h3>
          <p className="text-xs text-slate-400 max-w-sm">
            No characters match your current search query or active filter criteria.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs transition-all cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {filteredAndSortedTrainees.map((trainee) => {
            const isInRoster = activeTraineeIds.includes(trainee.id);
            const assignedRank = activeTraineeRanks[trainee.id];
            const displayName = mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn;
            const subName = mode === 'jp' ? trainee.nameEn : trainee.nameJp;
            const category = getTraineeCategory(trainee);
            const isNonPlayable = category !== 'playable';
            const sortBadge = getSortBadgeText(trainee, sortBy);

            const rarityTheme = getRarityTheme(trainee.baseRarity);

            return (
              <div
                key={trainee.id}
                onClick={() => onOpenBio?.(trainee)}
                role={onOpenBio ? 'button' : undefined}
                tabIndex={onOpenBio ? 0 : undefined}
                onKeyDown={(e) => {
                  if (onOpenBio && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onOpenBio(trainee);
                  }
                }}
                aria-label={onOpenBio ? `Open ${displayName} profile and bio` : undefined}
                className={`p-4 rounded-3xl bg-[#0b101e]/90 border transition-all flex flex-col justify-between space-y-3.5 ${
                  onOpenBio ? 'cursor-pointer' : ''
                } ${
                  isInRoster
                    ? 'border-emerald-500/40 bg-[#0c1626]/80 shadow-md ring-1 ring-emerald-500/10 hover:border-emerald-400/60'
                    : 'border-slate-800/90 hover:border-pink-500/40 hover:bg-[#0e1424]'
                }`}
              >
                {/* Card Top: Portrait, Name, Status & Bio Button */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-slate-900 border border-slate-700/80 shrink-0 shadow-md">
                      <TraineePortrait
                        trainee={trainee}
                        lookMode={portraitLook}
                        alt={displayName}
                        emojiClassName="text-xl"
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-sm font-black text-white truncate tracking-tight">
                          {displayName}
                        </h4>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                          style={{
                            background: `linear-gradient(90deg, ${trainee.colors?.primary || '#EC4899'} 50%, ${trainee.colors?.secondary || '#6366F1'} 50%)`,
                          }}
                          title="Signature colors"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 min-w-0">
                        {subName && (
                          <p className="text-[11px] text-slate-400 font-medium truncate">
                            {subName}
                          </p>
                        )}
                        {sortBadge && (
                          <span className="px-1.5 py-0.2 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 font-mono text-[9px] font-bold shrink-0">
                            {sortBadge}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {category === 'upcoming' ? (
                      <span className="px-2 py-0.5 rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-300 text-[10px] font-black">
                        UPCOMING
                      </span>
                    ) : category === 'npc' ? (
                      <span className="px-2 py-0.5 rounded-lg border border-violet-500/40 bg-violet-500/15 text-violet-300 text-[10px] font-black">
                        NPC
                      </span>
                    ) : (
                      <div className="flex items-center gap-1">
                        {trainee.isReleasedGlobal && (
                          <span
                            title="Available on Global server"
                            className="px-1.5 py-0.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 text-[9px] font-black"
                          >
                            GL
                          </span>
                        )}
                        <div
                          className={`flex items-center gap-0.5 px-2 py-0.5 rounded-lg border text-[10px] font-black ${rarityTheme.badge}`}
                        >
                          <Star className={`w-3 h-3 ${rarityTheme.star}`} />
                          <span>{rarityTheme.label}</span>
                        </div>
                      </div>
                    )}

                    {onOpenBio && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenBio(trainee);
                        }}
                        aria-label={`View ${displayName} bio and secrets`}
                        title="Bio & Secrets"
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-amber-500/20 border border-slate-800 hover:border-amber-500/40 text-amber-400 transition-all active:scale-90 cursor-pointer"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Card Middle: Aptitude Matrix (Playable) OR Lore Preview (Upcoming / NPC) */}
                {isNonPlayable ? (
                  <div
                    className={`flex-1 flex flex-col justify-between space-y-2 bg-slate-950/60 p-3 rounded-2xl border ${
                      category === 'npc' ? 'border-violet-500/25' : 'border-fuchsia-500/25'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span
                          className={`font-bold uppercase tracking-wider ${
                            category === 'npc' ? 'text-violet-300' : 'text-fuchsia-300'
                          }`}
                        >
                          {category === 'npc' ? 'Story NPC Rival' : 'Upcoming Playable Uma'}
                        </span>
                        {trainee.bio?.measurements && (
                          <span className="font-mono text-pink-200 font-bold">
                            {trainee.bio.measurements}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-300 italic line-clamp-2 leading-relaxed">
                        {trainee.bio?.tagline
                          ? `"${trainee.bio.tagline}"`
                          : category === 'npc'
                          ? 'Tracen story rival — rankable in your Top 50!'
                          : 'Announced Tracen Academy Uma — rankable in your Top 50!'}
                      </p>
                    </div>
                    <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-800/60">
                      Rankable in Top 50 • Excluded from Dashboard aptitude math
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 bg-slate-950/60 p-2.5 rounded-2xl border border-slate-800/80">
                    <div className="flex items-center justify-between font-mono text-[10px] pb-1 border-b border-slate-800/60">
                      <div className="flex items-center gap-1 text-slate-400">
                        <span>Turf:</span>
                        <span
                          className={`px-1.5 py-0.2 rounded border font-bold text-[9px] ${getGradeBadgeStyle(
                            trainee.surface?.turf
                          )}`}
                        >
                          {trainee.surface?.turf || 'G'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-slate-400">
                        <span>Dirt:</span>
                        <span
                          className={`px-1.5 py-0.2 rounded border font-bold text-[9px] ${getGradeBadgeStyle(
                            trainee.surface?.dirt
                          )}`}
                        >
                          {trainee.surface?.dirt || 'G'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1 font-mono text-center">
                      {/* Row 1: Running Styles */}
                      <div className="grid grid-cols-4 gap-1">
                        {(['front', 'pace', 'late', 'end'] as const).map((key) => {
                          const grade = trainee.style?.[key] || 'G';
                          return (
                            <div
                              key={key}
                              className={`py-0.5 rounded border text-[9px] font-bold flex items-center justify-center gap-0.5 ${getGradeBadgeStyle(
                                grade
                              )}`}
                            >
                              <span className="opacity-70 text-[8px]">{labels[key]}:</span>
                              <span>{grade}</span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Row 2: Distances */}
                      <div className="grid grid-cols-4 gap-1">
                        {(['short', 'mile', 'medium', 'long'] as const).map((key) => {
                          const grade = trainee.distance?.[key] || 'G';
                          return (
                            <div
                              key={key}
                              className={`py-0.5 rounded border text-[9px] font-bold flex items-center justify-center gap-0.5 ${getGradeBadgeStyle(
                                grade
                              )}`}
                            >
                              <span className="opacity-70 text-[8px]">{labels[key]}:</span>
                              <span>{grade}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Card Bottom: In-Roster Status & Quick Remove (stopPropagation prevents bio modal trigger) */}
                <div onClick={(e) => e.stopPropagation()}>
                  {isInRoster ? (
                    <div className="flex items-center gap-1.5">
                      <div className="flex-1 py-2 px-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>In Top 50 {assignedRank ? `(#${assignedRank})` : ''}</span>
                      </div>

                      {/* Quick Trash Button (Hidden in Read-Only Mode) */}
                      {!isReadOnly && assignedRank && onRemoveTrainee && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveTrainee(assignedRank);
                          }}
                          title={`Remove ${displayName} (#${assignedRank}) from Top 50`}
                          aria-label={`Remove ${displayName} from Top 50`}
                          className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 hover:text-rose-300 transition-all active:scale-90 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isRosterFull || isReadOnly}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isReadOnly) onAddTrainee(trainee);
                      }}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md ${
                        isReadOnly
                          ? 'bg-slate-900/60 border border-slate-800 text-slate-500 cursor-not-allowed'
                          : isRosterFull
                          ? 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shadow-pink-500/25 active:scale-95 cursor-pointer'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {isReadOnly
                          ? 'Read Only (Shared Roster)'
                          : isRosterFull
                          ? 'Top 50 Full'
                          : 'Add to Top 50'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};