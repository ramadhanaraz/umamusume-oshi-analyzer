'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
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
import {
  getTraineeCategory,
  getExpectedReleaseLabel,
  getNativeAAptitudeTags,
} from '../../utils/traineeHelpers';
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
import { AptitudeMatrix } from '../AptitudeMatrix';
import { CollapsibleDrawer } from '../common/CollapsibleDrawer';

export type { AptitudeFilterTag, SortDirection };
export type DatabaseSortKey = TraineeSortKey;

const INITIAL_VISIBLE_CARDS = 24;
const LOAD_MORE_BATCH = 24;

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
      badge: 'bg-amber-950/40 border-amber-700/60 text-amber-500 light:bg-amber-50 light:border-amber-300 light:text-amber-800',
      star: 'fill-amber-500 text-amber-500 light:fill-amber-600 light:text-amber-600',
      label: '1★',
    };
  }
  if (rarity === 2) {
    return {
      badge: 'bg-slate-400/15 border-slate-400/40 text-slate-200 light:bg-slate-100 light:border-slate-300 light:text-slate-700',
      star: 'fill-slate-300 text-slate-300 light:fill-slate-500 light:text-slate-500',
      label: '2★',
    };
  }
  return {
    badge: 'bg-amber-400/10 border-amber-400/40 text-amber-300 light:bg-amber-100 light:border-amber-300 light:text-amber-800',
    star: 'fill-amber-300 text-amber-300 light:fill-amber-500 light:text-amber-500',
    label: '3★',
  };
};

interface DatabaseTraineeCardProps {
  trainee: Trainee;
  mode: TerminologyMode;
  portraitLook: PortraitLookMode;
  sortBy: TraineeSortKey;
  isInRoster: boolean;
  assignedRank?: number;
  isRosterFull: boolean;
  isReadOnly: boolean;
  isCardAptitudeOpen: boolean;
  onToggleCardAptitudes: (traineeId: string, e: React.MouseEvent) => void;
  onAddTrainee: (trainee: Trainee) => void;
  onRemoveTrainee?: (rank: number) => void;
  onOpenBio?: (trainee: Trainee) => void;
}

const DatabaseTraineeCard = React.memo<DatabaseTraineeCardProps>(function DatabaseTraineeCard({
  trainee,
  mode,
  portraitLook,
  sortBy,
  isInRoster,
  assignedRank,
  isRosterFull,
  isReadOnly,
  isCardAptitudeOpen,
  onToggleCardAptitudes,
  onAddTrainee,
  onRemoveTrainee,
  onOpenBio,
}) {
  const displayName = mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn;
  const subName = mode === 'jp' ? trainee.nameEn : trainee.nameJp;
  const category = getTraineeCategory(trainee);
  const isNonPlayable = category !== 'playable';
  const sortBadge = getTraineeSortBadgeText(trainee, sortBy);
  const rarityTheme = getRarityTheme(trainee.baseRarity);
  const aAptitudeTags = useMemo(
    () => (isNonPlayable ? [] : getNativeAAptitudeTags(trainee, mode)),
    [isNonPlayable, trainee, mode]
  );

  return (
    <div
      data-testid={`db-card-${trainee.id}`}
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
      className={`db-card-optimize glass-card p-3.5 rounded-3xl border transition-all flex flex-col justify-between space-y-3 ${
        onOpenBio ? 'cursor-pointer' : ''
      } ${
        isInRoster
          ? 'border-emerald-500/45 light:border-emerald-300 ring-1 ring-emerald-500/15 light:ring-emerald-200/70 hover:border-emerald-400/70'
          : 'border-white/[0.08] light:border-slate-200/85 hover:border-pink-500/45 light:hover:border-pink-300'
      }`}
    >
      {/* Card Top: Portrait, Name, Status Badge */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-slate-900 light:bg-slate-100 border border-slate-700/80 light:border-slate-200 shrink-0 shadow-md">
            <TraineePortrait
              trainee={trainee}
              lookMode={portraitLook}
              alt={displayName}
              emojiClassName="text-xl"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h4 className="text-sm font-black text-white light:text-slate-900 truncate tracking-tight">
                {displayName}
              </h4>
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25 light:border-slate-300"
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
                <p className="text-[11px] text-slate-400 light:text-slate-500 font-medium truncate">
                  {subName}
                </p>
              )}
              {sortBadge && (
                <span className="px-1.5 py-0.2 rounded bg-cyan-500/15 light:bg-cyan-100 border border-cyan-500/30 light:border-cyan-300 text-cyan-200 light:text-cyan-800 font-mono text-[9px] font-bold shrink-0">
                  {sortBadge}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {category === 'upcoming' ? (
            <span className="px-2 py-0.5 rounded-lg border border-fuchsia-500/40 light:border-fuchsia-300 bg-fuchsia-500/15 light:bg-fuchsia-100 text-fuchsia-300 light:text-fuchsia-800 text-[10px] font-black">
              UPCOMING
            </span>
          ) : category === 'npc' ? (
            <span className="px-2 py-0.5 rounded-lg border border-violet-500/40 light:border-violet-300 bg-violet-500/15 light:bg-violet-100 text-violet-300 light:text-violet-800 text-[10px] font-black">
              NPC
            </span>
          ) : category === 'human' ? (
            <span className="px-2 py-0.5 rounded-lg border border-sky-500/40 light:border-sky-300 bg-sky-500/15 light:bg-sky-100 text-sky-300 light:text-sky-800 text-[10px] font-black">
              STAFF
            </span>
          ) : (
            <div className="flex items-center gap-1">
              {trainee.isReleasedGlobal && (
                <span
                  title="Available on Global server"
                  className="px-1.5 py-0.5 rounded-lg border border-emerald-500/35 light:border-emerald-300 bg-emerald-500/10 light:bg-emerald-100 text-emerald-300 light:text-emerald-800 text-[9px] font-black"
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

      {/* Card Middle: A-Aptitude Summary Header + Lazy AptitudeMatrix (Playable) OR Compact Status Preview */}
      {isNonPlayable ? (
        <div
          className={`flex-1 flex flex-col justify-between space-y-1.5 bg-slate-950/60 light:bg-[#eef2f7] p-2.5 rounded-2xl border ${
            category === 'human'
              ? 'border-sky-500/25 light:border-sky-200'
              : category === 'npc'
              ? 'border-violet-500/25 light:border-violet-200'
              : 'border-fuchsia-500/25 light:border-fuchsia-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
            <span
              className={`font-bold uppercase tracking-wider ${
                category === 'human'
                  ? 'text-sky-300 light:text-sky-700'
                  : category === 'npc'
                  ? 'text-violet-300 light:text-violet-700'
                  : 'text-fuchsia-300 light:text-fuchsia-700'
              }`}
            >
              {category === 'human'
                ? 'Tracen Staff / Human'
                : category === 'npc'
                ? 'Story NPC Rival'
                : 'Upcoming Playable Uma'}
            </span>
            {category === 'upcoming' && (
              <span className="font-mono text-[10px] font-bold text-fuchsia-200 light:text-fuchsia-700">
                {getExpectedReleaseLabel(trainee)}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-300 light:text-slate-600 italic line-clamp-1 leading-relaxed">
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
          className="bg-slate-950/60 light:bg-[#eef2f7] rounded-2xl border border-slate-800/80 light:border-slate-200 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => onToggleCardAptitudes(trainee.id, e)}
            aria-expanded={isCardAptitudeOpen}
            aria-label={`Toggle ${displayName} aptitudes`}
            className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-[10px] hover:bg-slate-900/70 light:hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <div className="flex flex-wrap items-center gap-1 min-w-0">
              {aAptitudeTags.length > 0 ? (
                aAptitudeTags.map((tag) => (
                  <span
                    key={tag.label}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-orange-500/20 light:bg-orange-100 border border-orange-400/40 light:border-orange-300 text-orange-200 light:text-orange-800 text-[9.5px] font-black leading-none whitespace-nowrap"
                  >
                    <span>{tag.label}</span>
                    <span className="text-[8.5px] font-mono opacity-85">{tag.grade}</span>
                  </span>
                ))
              ) : (
                <span className="text-[10px] text-slate-400 light:text-slate-600 font-medium">
                  View Aptitudes
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1 text-[10px] font-sans font-bold text-slate-300 light:text-slate-700 shrink-0">
              <span>{isCardAptitudeOpen ? 'Hide' : 'Full'}</span>
              {isCardAptitudeOpen ? (
                <ChevronUp className="w-3 h-3 text-cyan-300 light:text-cyan-700" />
              ) : (
                <ChevronDown className="w-3 h-3 text-slate-400 light:text-slate-500" />
              )}
            </span>
          </button>

          <CollapsibleDrawer isOpen={isCardAptitudeOpen}>
            <div className="px-2.5 pb-2.5 pt-2 border-t border-slate-800/70 light:border-slate-200/90">
              <AptitudeMatrix trainee={trainee} mode={mode} variant="compact" />
            </div>
          </CollapsibleDrawer>
        </div>
      )}

      {/* Card Bottom: In-Roster Status & Quick Remove */}
      <div onClick={(e) => e.stopPropagation()}>
        {isInRoster ? (
          <div className="flex items-center gap-1.5">
            <div className="flex-1 py-2 px-3 rounded-xl bg-emerald-950/40 light:bg-emerald-100 border border-emerald-500/30 light:border-emerald-300 text-emerald-300 light:text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm">
              <Check className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-700" />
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
                className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 light:bg-rose-50 light:hover:bg-rose-100 border border-rose-500/30 light:border-rose-200 text-rose-400 hover:text-rose-300 light:text-rose-600 transition-all active:scale-90 shrink-0 cursor-pointer"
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
            data-keep-white={!isReadOnly && !isRosterFull ? 'true' : undefined}
            className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md ${
              isReadOnly
                ? 'bg-slate-900/60 light:bg-slate-100 border border-slate-800 light:border-slate-200 text-slate-500 cursor-not-allowed'
                : isRosterFull
                ? 'bg-slate-900 light:bg-slate-100 border border-slate-800 light:border-slate-200 text-slate-500 cursor-not-allowed'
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
});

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

  // Progressive rendering state (initial 24 cards + +24 on scroll)
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE_CARDS);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const activeIdSet = useMemo(() => new Set(activeTraineeIds), [activeTraineeIds]);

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

  const handleToggleCardAptitudes = useCallback(
    (traineeId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setExpandedCards((prev) => {
        const current = prev[traineeId] !== undefined ? prev[traineeId] : allAptitudesExpanded;
        return { ...prev, [traineeId]: !current };
      });
    },
    [allAptitudesExpanded]
  );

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

  // Reset progressive batch window whenever filter/search/sort criteria change
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_CARDS);
  }, [poolFilter, searchQuery, selectedFilters, advancedFilters, sortBy, sortDir, mode]);

  const hasMore = visibleCount < filteredAndSortedTrainees.length;

  useEffect(() => {
    if (!hasMore || typeof IntersectionObserver === 'undefined') return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) =>
            Math.min(prev + LOAD_MORE_BATCH, filteredAndSortedTrainees.length)
          );
        }
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, filteredAndSortedTrainees.length, visibleCount]);

  const visibleTrainees = useMemo(
    () => filteredAndSortedTrainees.slice(0, visibleCount),
    [filteredAndSortedTrainees, visibleCount]
  );

  return (
    <div className="space-y-4 w-full animate-fadeIn select-none">
      {/* 1. Header Toolbar */}
      <div className="glass-section flex flex-wrap justify-between items-center gap-3 p-4 sm:p-5 rounded-3xl border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-pink-500/15 light:bg-pink-100 border border-pink-500/30 light:border-pink-200 flex items-center justify-center text-pink-400 light:text-pink-600 shadow-inner shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white light:text-slate-900 tracking-tight">
              Umamusume Character Database
            </h2>
            <p className="text-xs text-slate-400 light:text-slate-600 mt-0.5">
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
                ? 'bg-cyan-500/15 light:bg-cyan-100 border-cyan-400/45 light:border-cyan-300 text-cyan-200 light:text-cyan-800 hover:bg-cyan-500/25 light:hover:bg-cyan-200/70'
                : 'bg-slate-950/75 light:bg-slate-100 border-slate-800 light:border-slate-200 text-slate-300 light:text-slate-700 hover:text-white light:hover:text-slate-900 hover:border-slate-700 light:hover:border-slate-300'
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

          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/75 light:bg-slate-100 border border-slate-800 light:border-slate-200 text-xs">
            <span className="text-slate-400 light:text-slate-600 font-medium">Top 50:</span>
            <span className="font-mono font-black text-pink-400 light:text-pink-600">
              {activeTraineeIds.length} / {maxSlots}
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Database Filter Header */}
      <div className="sticky top-[185px] sm:top-[116px] md:top-[120px] z-30 py-1 sm:py-2 transition-all">
        <div className="glass-section p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl border space-y-2.5 sm:space-y-3">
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
                    data-keep-white={isSelected ? 'true' : undefined}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      isSelected
                        ? pill.activeClass
                        : 'bg-slate-950/75 light:bg-white/90 text-slate-400 light:text-slate-700 border border-slate-800 light:border-slate-200 hover:text-white light:hover:text-slate-900 hover:border-slate-700 light:hover:border-slate-300'
                    }`}
                  >
                    {pill.id === 'globalOnly' && <Globe className="w-3 h-3 shrink-0" />}
                    {pill.id === 'upcoming' && <Sparkles className="w-3 h-3 shrink-0" />}
                    {pill.id === 'npc' && <Drama className="w-3 h-3 shrink-0" />}
                    {pill.id === 'human' && <UserCheck className="w-3 h-3 shrink-0" />}
                    <span>{pill.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                        isSelected
                          ? 'bg-black/25 text-white'
                          : 'bg-slate-900 light:bg-slate-100 text-slate-500 light:text-slate-600'
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="text-[10px] sm:text-[11px] font-mono font-semibold px-1 sm:px-2 shrink-0 text-right text-slate-400 light:text-slate-600">
              <strong
                className={
                  isFiltering
                    ? 'text-pink-400 light:text-pink-600 font-bold'
                    : 'text-white light:text-slate-900'
                }
              >
                {filteredAndSortedTrainees.length}
              </strong>
              <span className="text-slate-500">/{trainees.length}</span>
            </div>
          </div>

          {/* Search + Sort Selector + Advanced Filters Toggle Row */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 sm:w-4 h-3.5 sm:h-4 absolute left-3 top-2.5 text-slate-500 light:text-slate-400" />
              <input
                type="text"
                placeholder="Search by English name, Japanese name, or dormitory..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950/85 light:bg-white border border-slate-800 light:border-slate-200 rounded-xl pl-8 sm:pl-9 pr-7 sm:pr-8 py-1.5 sm:py-2 text-xs text-white light:text-slate-900 placeholder-slate-500 light:placeholder-slate-400 focus:outline-none focus:border-pink-500 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-2 sm:top-2.5 text-slate-500 hover:text-white light:hover:text-slate-900 cursor-pointer"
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
                    ? 'bg-pink-600/20 light:bg-pink-100 border-pink-500/50 light:border-pink-300 text-pink-200 light:text-pink-800'
                    : 'bg-slate-950/85 light:bg-white border-slate-800 light:border-slate-200 text-slate-300 light:text-slate-700 hover:text-white light:hover:text-slate-900 hover:border-slate-700 light:hover:border-slate-300'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Advanced Filters</span>
                {advancedFilterCount > 0 && (
                  <span
                    data-keep-white="true"
                    className="px-1.5 py-0.2 rounded-md bg-pink-500 text-white text-[10px] font-mono font-black"
                  >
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
              data-keep-white={selectedFilters.length === 0 ? 'true' : undefined}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                selectedFilters.length === 0
                  ? 'bg-pink-600 text-white shadow-md shadow-pink-600/25'
                  : 'bg-slate-950/75 light:bg-white text-slate-400 light:text-slate-600 border border-slate-800 light:border-slate-200 hover:text-slate-200 light:hover:text-slate-900 hover:border-slate-700'
              }`}
            >
              Any Aptitude
            </button>

            <div className="h-4 sm:h-5 w-px bg-slate-800 light:bg-slate-200 shrink-0" />

            {/* Surface */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 bg-slate-950/50 light:bg-slate-100 p-0.5 sm:p-1 rounded-xl sm:rounded-2xl border border-slate-800/60 light:border-slate-200">
              <span className="text-[9px] sm:text-[10px] text-slate-400 light:text-slate-600 font-bold uppercase tracking-wider px-1.5 sm:px-2">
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
                    data-keep-white={isSelected ? 'true' : undefined}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1 cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-900 light:bg-white text-slate-300 light:text-slate-700 border border-slate-800 light:border-slate-200 hover:text-white light:hover:text-slate-900 hover:border-slate-700'
                    }`}
                  >
                    <span>{chip.emoji}</span>
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="h-4 sm:h-5 w-px bg-slate-800 light:bg-slate-200 shrink-0" />

            {/* Style */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 bg-slate-950/50 light:bg-slate-100 p-0.5 sm:p-1 rounded-xl sm:rounded-2xl border border-slate-800/60 light:border-slate-200">
              <span className="text-[9px] sm:text-[10px] text-slate-400 light:text-slate-600 font-bold uppercase tracking-wider px-1.5 sm:px-2">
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
                    data-keep-white={isSelected ? 'true' : undefined}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-600 text-white shadow-sm'
                        : 'bg-slate-900 light:bg-white text-slate-300 light:text-slate-700 border border-slate-800 light:border-slate-200 hover:text-white light:hover:text-slate-900 hover:border-slate-700'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="h-4 sm:h-5 w-px bg-slate-800 light:bg-slate-200 shrink-0" />

            {/* Distance */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 bg-slate-950/50 light:bg-slate-100 p-0.5 sm:p-1 rounded-xl sm:rounded-2xl border border-slate-800/60 light:border-slate-200">
              <span className="text-[9px] sm:text-[10px] text-slate-400 light:text-slate-600 font-bold uppercase tracking-wider px-1.5 sm:px-2">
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
                    data-keep-white={isSelected ? 'true' : undefined}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'bg-slate-900 light:bg-white text-slate-300 light:text-slate-700 border border-slate-800 light:border-slate-200 hover:text-white light:hover:text-slate-900 hover:border-slate-700'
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
        <div className="glass-section p-12 sm:p-16 rounded-3xl border flex flex-col items-center justify-center text-center space-y-3">
          <div className="text-4xl select-none">🔍</div>
          <h3 className="text-base font-black text-white light:text-slate-900">
            No Trainees Found
          </h3>
          <p className="text-xs text-slate-400 light:text-slate-600 max-w-sm">
            No characters match your current search query or active filter criteria.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            data-keep-white="true"
            className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs transition-all cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 items-start gap-3.5 sm:gap-4">
            {visibleTrainees.map((trainee) => {
              const isCardAptitudeOpen =
                expandedCards[trainee.id] !== undefined
                  ? expandedCards[trainee.id]
                  : allAptitudesExpanded;

              return (
                <DatabaseTraineeCard
                  key={trainee.id}
                  trainee={trainee}
                  mode={mode}
                  portraitLook={portraitLook}
                  sortBy={sortBy}
                  isInRoster={activeIdSet.has(trainee.id)}
                  assignedRank={activeTraineeRanks[trainee.id]}
                  isRosterFull={isRosterFull}
                  isReadOnly={isReadOnly}
                  isCardAptitudeOpen={isCardAptitudeOpen}
                  onToggleCardAptitudes={handleToggleCardAptitudes}
                  onAddTrainee={onAddTrainee}
                  onRemoveTrainee={onRemoveTrainee}
                  onOpenBio={onOpenBio}
                />
              );
            })}
          </div>

          {hasMore && (
            <div ref={sentinelRef} className="pt-2 pb-4 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) =>
                    Math.min(prev + LOAD_MORE_BATCH, filteredAndSortedTrainees.length)
                  )
                }
                className="px-5 py-2.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800 light:bg-white light:hover:bg-slate-50 border border-slate-700/80 light:border-slate-200 text-xs font-bold text-slate-200 light:text-slate-700 transition-all shadow-sm cursor-pointer"
              >
                Load More Trainees ({filteredAndSortedTrainees.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};