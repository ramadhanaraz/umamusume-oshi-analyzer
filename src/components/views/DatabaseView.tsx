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
  Sparkles,
  Globe,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Drama,
  UserCheck,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';
import {
  Trainee,
  TerminologyMode,
  PortraitLookMode,
  PoolFilterMode,
} from '../../types/trainee';
import { getGradeBadgeStyle } from '../../utils/gradeStyles';
import { getTraineeCategory } from '../../utils/traineeHelpers';
import {
  AptitudeFilterTag,
  TraineeSortKey,
  SortDirection,
  AdvancedBioFilterState,
  INITIAL_ADVANCED_FILTERS,
  TRAINEE_SORT_OPTIONS,
  countActiveAdvancedFilters,
  filterAndSortTrainees,
  getTraineeSortBadgeText,
} from '../../utils/traineeFilters';
import { TraineePortrait } from '../common/TraineePortrait';
import { CustomSortDropdown } from '../common/CustomSortDropdown';
import { AdvancedBioFiltersPanel } from '../common/AdvancedBioFiltersPanel';

export type { AptitudeFilterTag, SortDirection };
export type DatabaseSortKey = TraineeSortKey;

interface DatabaseViewProps {
  trainees: Trainee[];
  activeTraineeIds: string[];
  activeTraineeRanks?: Record<string, number>;
  onAddTrainee: (trainee: Trainee) => void;
  onRemoveTrainee?: (rank: number) => void;
  onOpenBio?: (trainee: Trainee) => void;
  mode?: TerminologyMode;
  portraitLook?: PortraitLookMode;
  maxSlots?: number;
  isReadOnly?: boolean;
}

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

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  trainees = [],
  activeTraineeIds = [],
  activeTraineeRanks = {},
  onAddTrainee,
  onRemoveTrainee,
  onOpenBio,
  mode = 'global',
  portraitLook = 'race',
  maxSlots = 50,
  isReadOnly = false,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [poolFilter, setPoolFilter] = useState<PoolFilterMode>('all');
  const [selectedFilters, setSelectedFilters] = useState<AptitudeFilterTag[]>([]);

  // Sort controls
  const [sortBy, setSortBy] = useState<TraineeSortKey>('catalog');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  // Collapsible Advanced Filters
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedBioFilterState>(
    INITIAL_ADVANCED_FILTERS
  );

  // Collapsible per-card aptitudes (collapsed by default) + global override
  const [allAptitudesExpanded, setAllAptitudesExpanded] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const advancedFilterCount = useMemo(
    () => countActiveAdvancedFilters(advancedFilters),
    [advancedFilters]
  );

  const isFiltering =
    searchQuery.trim() !== '' ||
    selectedFilters.length > 0 ||
    poolFilter !== 'all' ||
    advancedFilterCount > 0;

  const isRosterFull = activeTraineeIds.length >= maxSlots;

  const poolCounts = useMemo(
    () => ({
      all: trainees.filter((t) => getTraineeCategory(t) !== 'human').length,
      jpPlayable: trainees.filter((t) => getTraineeCategory(t) === 'playable').length,
      globalOnly: trainees.filter(
        (t) => getTraineeCategory(t) === 'playable' && t.isReleasedGlobal
      ).length,
      upcoming: trainees.filter((t) => getTraineeCategory(t) === 'upcoming').length,
      npc: trainees.filter((t) => getTraineeCategory(t) === 'npc').length,
      human: trainees.filter((t) => getTraineeCategory(t) === 'human').length,
    }),
    [trainees]
  );

  const handleToggleFilter = (tag: AptitudeFilterTag) => {
    setSelectedFilters((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleClearFilters = () => {
    setSelectedFilters([]);
    setSearchQuery('');
    setPoolFilter('all');
    setAdvancedFilters(INITIAL_ADVANCED_FILTERS);
  };

  const handleToggleAllAptitudes = () => {
    const next = !allAptitudesExpanded;
    setAllAptitudesExpanded(next);
    setExpandedCards({});
  };

  const handleToggleCardAptitudes = (traineeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedCards((prev) => {
      const current = prev[traineeId] !== undefined ? prev[traineeId] : allAptitudesExpanded;
      return { ...prev, [traineeId]: !current };
    });
  };

  const filteredAndSortedTrainees = useMemo(
    () =>
      filterAndSortTrainees(trainees, {
        poolFilter,
        searchQuery,
        selectedAptitudes: selectedFilters,
        advanced: advancedFilters,
        sortBy,
        sortDir,
        mode,
      }),
    [trainees, poolFilter, searchQuery, selectedFilters, advancedFilters, sortBy, sortDir, mode]
  );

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
              Browse {poolCounts.jpPlayable} playable JP trainees, {poolCounts.upcoming} upcoming,{' '}
              {poolCounts.npc} story NPCs &amp; {poolCounts.human} staff — click any card for bios
              &amp; secrets
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Global Expand / Collapse All Aptitudes Toggle */}
          <button
            type="button"
            onClick={handleToggleAllAptitudes}
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              allAptitudesExpanded
                ? 'bg-cyan-500/15 border-cyan-400/45 text-cyan-200 hover:bg-cyan-500/25'
                : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
            }`}
          >
            {allAptitudesExpanded ? (
              <>
                <ChevronsDownUp className="w-3.5 h-3.5" />
                <span>Collapse All Aptitudes</span>
              </>
            ) : (
              <>
                <ChevronsUpDown className="w-3.5 h-3.5" />
                <span>Expand All Aptitudes</span>
              </>
            )}
          </button>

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
                  {
                    id: 'human',
                    label: 'Staff / Human',
                    count: poolCounts.human,
                    activeClass: 'bg-sky-600 text-white shadow-md shadow-sky-600/25',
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
                    {pill.id === 'human' && <UserCheck className="w-3 h-3 shrink-0" />}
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

            {/* Custom Sort Dropdown + Direction + Advanced Filters Toggle */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
              <CustomSortDropdown<TraineeSortKey>
                value={sortBy}
                options={TRAINEE_SORT_OPTIONS}
                onChange={(next) => setSortBy(next)}
                sortDir={sortDir}
                onToggleDir={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              />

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

          {/* Collapsible Advanced Filters Panel (Unified with TraineeModal) */}
          {showAdvancedFilters && (
            <AdvancedBioFiltersPanel value={advancedFilters} onChange={setAdvancedFilters} />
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
            const sortBadge = getTraineeSortBadgeText(trainee, sortBy);
            const isCardAptitudeOpen =
              expandedCards[trainee.id] !== undefined
                ? expandedCards[trainee.id]
                : allAptitudesExpanded;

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
                className={`p-3.5 rounded-3xl bg-[#0b101e]/90 border transition-all flex flex-col justify-between space-y-3 ${
                  onOpenBio ? 'cursor-pointer' : ''
                } ${
                  isInRoster
                    ? 'border-emerald-500/40 bg-[#0c1626]/80 shadow-md ring-1 ring-emerald-500/10 hover:border-emerald-400/60'
                    : 'border-slate-800/90 hover:border-pink-500/40 hover:bg-[#0e1424]'
                }`}
              >
                {/* Card Top: Portrait, Name, Status Badge (No redundant (i) button) */}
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
                            background: `linear-gradient(90deg, ${
                              trainee.colors?.primary || '#EC4899'
                            } 50%, ${trainee.colors?.secondary || '#6366F1'} 50%)`,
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

                  <div className="flex items-center gap-1 shrink-0">
                    {category === 'upcoming' ? (
                      <span className="px-2 py-0.5 rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-300 text-[10px] font-black">
                        UPCOMING
                      </span>
                    ) : category === 'npc' ? (
                      <span className="px-2 py-0.5 rounded-lg border border-violet-500/40 bg-violet-500/15 text-violet-300 text-[10px] font-black">
                        NPC
                      </span>
                    ) : category === 'human' ? (
                      <span className="px-2 py-0.5 rounded-lg border border-sky-500/40 bg-sky-500/15 text-sky-300 text-[10px] font-black">
                        STAFF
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
                  </div>
                </div>

                {/* Card Middle: Collapsible Aptitude Drawer (Playable) OR Compact Lore Preview (Upcoming / NPC / Human) */}
                {isNonPlayable ? (
                  <div
                    className={`flex-1 flex flex-col justify-between space-y-1.5 bg-slate-950/60 p-2.5 rounded-2xl border ${
                      category === 'human'
                        ? 'border-sky-500/25'
                        : category === 'npc'
                        ? 'border-violet-500/25'
                        : 'border-fuchsia-500/25'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span
                        className={`font-bold uppercase tracking-wider ${
                          category === 'human'
                            ? 'text-sky-300'
                            : category === 'npc'
                            ? 'text-violet-300'
                            : 'text-fuchsia-300'
                        }`}
                      >
                        {category === 'human'
                          ? 'Tracen Staff / Human'
                          : category === 'npc'
                          ? 'Story NPC Rival'
                          : 'Upcoming Playable Uma'}
                      </span>
                      {category !== 'human' && trainee.bio?.measurements && (
                        <span className="font-mono text-pink-200 font-bold">
                          {trainee.bio.measurements}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300 italic line-clamp-1 leading-relaxed">
                      {trainee.bio?.tagline
                        ? `"${trainee.bio.tagline}"`
                        : category === 'human'
                        ? 'Tracen Academy staff — rankable in your Top 50!'
                        : category === 'npc'
                        ? 'Tracen story rival — rankable in your Top 50!'
                        : 'Announced Tracen Academy Uma — rankable in your Top 50!'}
                    </p>
                  </div>
                ) : (
                  <div
                    className="bg-slate-950/60 rounded-2xl border border-slate-800/80 overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={(e) => handleToggleCardAptitudes(trainee.id, e)}
                      aria-expanded={isCardAptitudeOpen}
                      aria-label={`Toggle ${displayName} aptitudes`}
                      className="w-full px-2.5 py-2 flex items-center justify-between gap-2 font-mono text-[10px] hover:bg-slate-900/70 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1 text-slate-400">
                          <span>Turf:</span>
                          <span
                            className={`px-1.5 py-0.2 rounded border font-bold text-[9px] ${getGradeBadgeStyle(
                              trainee.surface?.turf
                            )}`}
                          >
                            {trainee.surface?.turf || 'G'}
                          </span>
                        </span>
                        <span className="flex items-center gap-1 text-slate-400">
                          <span>Dirt:</span>
                          <span
                            className={`px-1.5 py-0.2 rounded border font-bold text-[9px] ${getGradeBadgeStyle(
                              trainee.surface?.dirt
                            )}`}
                          >
                            {trainee.surface?.dirt || 'G'}
                          </span>
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-[10px] font-sans font-bold text-slate-300">
                        <span>Aptitudes</span>
                        {isCardAptitudeOpen ? (
                          <ChevronUp className="w-3 h-3 text-cyan-300" />
                        ) : (
                          <ChevronDown className="w-3 h-3 text-slate-400" />
                        )}
                      </span>
                    </button>

                    {isCardAptitudeOpen && (
                      <div className="px-2.5 pb-2.5 pt-1.5 border-t border-slate-800/70 space-y-1 font-mono text-center animate-fadeIn">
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
                    )}
                  </div>
                )}

                {/* Card Bottom: In-Roster Status & Quick Remove */}
                <div onClick={(e) => e.stopPropagation()}>
                  {isInRoster ? (
                    <div className="flex items-center gap-1.5">
                      <div className="flex-1 py-2 px-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>In Top 50 {assignedRank ? `(#${assignedRank})` : ''}</span>
                      </div>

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