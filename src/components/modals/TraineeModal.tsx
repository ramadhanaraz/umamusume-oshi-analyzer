'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Trainee,
  PortraitLookMode,
  PoolFilterMode,
  TerminologyMode,
} from '../../types/trainee';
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
import {
  Search,
  X,
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Globe,
  Sparkles,
  Drama,
  Star,
  UserCheck,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { TraineePortrait } from '../common/TraineePortrait';
import { CustomSortDropdown } from '../common/CustomSortDropdown';
import { AdvancedBioFiltersPanel } from '../common/AdvancedBioFiltersPanel';

interface TraineeModalProps {
  rank: number;
  trainees: Trainee[];
  activeTraineeRanks: Record<string, number>;
  mode?: TerminologyMode;
  portraitLook?: PortraitLookMode;
  onSelect: (trainee: Trainee) => void;
  onClose: () => void;
  onBack?: () => void;
}

export const TraineeModal: React.FC<TraineeModalProps> = ({
  rank,
  trainees,
  activeTraineeRanks,
  mode = 'global',
  portraitLook = 'race',
  onSelect,
  onClose,
  onBack,
}) => {
  const [query, setQuery] = useState('');
  const [poolFilter, setPoolFilter] = useState<PoolFilterMode>('all');
  const [selectedFilters, setSelectedFilters] = useState<AptitudeFilterTag[]>([]);
  const [sortBy, setSortBy] = useState<TraineeSortKey>('catalog');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedBioFilterState>(
    INITIAL_ADVANCED_FILTERS
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const advancedFilterCount = useMemo(
    () => countActiveAdvancedFilters(advancedFilters),
    [advancedFilters]
  );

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

  const toggleAptitude = (tag: AptitudeFilterTag) => {
    setSelectedFilters((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const filteredAndSorted = useMemo(
    () =>
      filterAndSortTrainees(trainees, {
        poolFilter,
        searchQuery: query,
        selectedAptitudes: selectedFilters,
        advanced: advancedFilters,
        sortBy,
        sortDir,
        mode,
      }),
    [trainees, poolFilter, query, selectedFilters, advancedFilters, sortBy, sortDir, mode]
  );

  return (
    <div
      className="fixed inset-0 bg-slate-950/50 light:bg-slate-900/35 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-slate-950/95 light:bg-white backdrop-blur-2xl border border-white/20 light:border-slate-200 rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_90px_rgba(0,0,0,0.75)] light:shadow-2xl overflow-hidden animate-scaleIn text-slate-100 light:text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Back & Close */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex justify-between items-center bg-white/[0.03] shrink-0">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="p-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
                title="Back to action options"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h3 className="text-sm sm:text-base font-black text-white tracking-tight">
                Select Rank #{rank} Oshi
              </h3>
              <p className="text-[11px] text-slate-300/80">
                Filter, sort, and pick an Uma — or select an existing ranked Oshi to swap
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close select modal"
            className="p-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
            title="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Classification Pills + Search + Unified Sort & Advanced Filters + Aptitude Filters */}
        <div className="p-3 sm:p-4 border-b border-white/10 bg-white/[0.02] space-y-2.5 shrink-0">
          {/* Pool Classification Pills */}
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-0.5 touch-pan-x"
              role="group"
              aria-label="Select Oshi pool filter"
            >
              {(
                [
                  {
                    id: 'all',
                    label: 'All',
                    count: poolCounts.all,
                    activeClass: 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-sm',
                  },
                  {
                    id: 'jpPlayable',
                    label: 'JP Playable',
                    count: poolCounts.jpPlayable,
                    activeClass: 'bg-cyan-600 text-white shadow-sm',
                  },
                  {
                    id: 'globalOnly',
                    label: 'Global',
                    count: poolCounts.globalOnly,
                    activeClass: 'bg-emerald-600 text-white shadow-sm',
                  },
                  {
                    id: 'upcoming',
                    label: 'Upcoming',
                    count: poolCounts.upcoming,
                    activeClass: 'bg-fuchsia-600 text-white shadow-sm',
                  },
                  {
                    id: 'npc',
                    label: 'Story NPC',
                    count: poolCounts.npc,
                    activeClass: 'bg-violet-600 text-white shadow-sm',
                  },
                  {
                    id: 'human',
                    label: 'Staff / Human',
                    count: poolCounts.human,
                    activeClass: 'bg-sky-600 text-white shadow-sm',
                  },
                ] as const
              ).map((pill) => {
                const isSelected = poolFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setPoolFilter(pill.id)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1 shrink-0 cursor-pointer ${
                      isSelected
                        ? pill.activeClass
                        : 'bg-white/[0.05] text-slate-300 border border-white/10 hover:text-white hover:bg-white/[0.10]'
                    }`}
                  >
                    {pill.id === 'globalOnly' && <Globe className="w-3 h-3 shrink-0" />}
                    {pill.id === 'upcoming' && <Sparkles className="w-3 h-3 shrink-0" />}
                    {pill.id === 'npc' && <Drama className="w-3 h-3 shrink-0" />}
                    {pill.id === 'human' && <UserCheck className="w-3 h-3 shrink-0" />}
                    <span>{pill.label}</span>
                    <span
                      className={`px-1 rounded text-[10px] font-mono ${
                        isSelected ? 'bg-black/25 text-white' : 'bg-black/30 text-slate-400'
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <span className="text-[11px] font-mono text-slate-400 shrink-0">
              <strong className="text-pink-300">{filteredAndSorted.length}</strong>/{trainees.length}
            </span>
          </div>

          {/* Search + Custom Sort Dropdown + Advanced Filters Toggle */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by English name, Japanese name, or dormitory..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-slate-950/60 border border-white/15 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-400"
                autoFocus
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear modal search"
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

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
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all whitespace-nowrap cursor-pointer ${
                  showAdvancedFilters || advancedFilterCount > 0
                    ? 'bg-pink-600/25 border-pink-400/50 text-pink-200'
                    : 'bg-slate-950/70 border-white/15 text-slate-200 hover:text-white hover:border-white/30'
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

          {/* Collapsible Advanced Bio & Profile Filters Panel */}
          {showAdvancedFilters && (
            <AdvancedBioFiltersPanel
              value={advancedFilters}
              onChange={setAdvancedFilters}
              compact
            />
          )}

          {/* Compact Aptitude Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-0.5 text-[10px] touch-pan-x">
            <button
              type="button"
              onClick={() => setSelectedFilters([])}
              className={`px-2 py-1 rounded-lg font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                selectedFilters.length === 0
                  ? 'bg-pink-600 text-white shadow-sm'
                  : 'bg-white/[0.05] text-slate-300 border border-white/10 hover:text-white'
              }`}
            >
              Any
            </button>

            {(
              [
                { id: 'turf', label: '🌿 Turf', active: 'bg-emerald-600 text-white' },
                { id: 'dirt', label: '🏜️ Dirt', active: 'bg-emerald-600 text-white' },
                { id: 'front', label: 'Front', active: 'bg-cyan-600 text-white' },
                { id: 'pace', label: 'Pace', active: 'bg-cyan-600 text-white' },
                { id: 'late', label: 'Late', active: 'bg-cyan-600 text-white' },
                { id: 'end', label: 'End', active: 'bg-cyan-600 text-white' },
                { id: 'short', label: 'Sprint', active: 'bg-rose-600 text-white' },
                { id: 'mile', label: 'Mile', active: 'bg-rose-600 text-white' },
                { id: 'medium', label: 'Medium', active: 'bg-rose-600 text-white' },
                { id: 'long', label: 'Long', active: 'bg-rose-600 text-white' },
              ] as const
            ).map((chip) => {
              const active = selectedFilters.includes(chip.id);
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => toggleAptitude(chip.id)}
                  className={`px-2 py-1 rounded-lg font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                    active
                      ? chip.active
                      : 'bg-white/[0.05] text-slate-300 border border-white/10 hover:text-white hover:bg-white/[0.10]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Trainees Grid List */}
        <div className="p-3 sm:p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 custom-scrollbar">
          {filteredAndSorted.length === 0 ? (
            <div className="col-span-full py-12 text-center space-y-2">
              <p className="text-xs font-bold text-slate-200">No matching Umas found</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setPoolFilter('all');
                  setSelectedFilters([]);
                  setAdvancedFilters(INITIAL_ADVANCED_FILTERS);
                }}
                className="px-3 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredAndSorted.map((trainee) => {
              const existingRank = activeTraineeRanks[trainee.id];
              const isCurrentSlot = existingRank === rank;
              const isAlreadyInList = existingRank !== undefined && !isCurrentSlot;
              const category = getTraineeCategory(trainee);
              const sortBadge = getTraineeSortBadgeText(trainee, sortBy);

              return (
                <button
                  key={trainee.id}
                  type="button"
                  onClick={() => onSelect(trainee)}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-2xl border transition-all text-left group cursor-pointer ${
                    isCurrentSlot
                      ? 'bg-pink-500/15 border-pink-400/55 hover:bg-pink-500/20'
                      : isAlreadyInList
                      ? 'bg-white/[0.04] border-white/12 hover:border-cyan-400/60 hover:bg-cyan-500/10'
                      : 'bg-white/[0.04] border-white/10 hover:border-pink-400/60 hover:bg-white/[0.09]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/20 shrink-0 shadow-sm">
                      <TraineePortrait
                        trainee={trainee}
                        lookMode={portraitLook}
                        emojiClassName="text-lg"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-white group-hover:text-pink-200 truncate">
                          {mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn}
                        </p>
                        {category === 'playable' ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.2 rounded bg-amber-400/15 border border-amber-400/35 text-amber-200 font-black shrink-0">
                            <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                            {trainee.baseRarity}
                          </span>
                        ) : (
                          <span
                            className={`text-[9px] px-1.5 py-0.2 rounded font-bold shrink-0 border ${
                              category === 'human'
                                ? 'bg-sky-500/20 light:bg-sky-100 border-sky-400/40 light:border-sky-300 text-sky-200 light:text-sky-800'
                                : category === 'npc'
                                ? 'bg-violet-500/20 light:bg-violet-100 border-violet-400/40 light:border-violet-300 text-violet-200 light:text-violet-800'
                                : 'bg-fuchsia-500/20 light:bg-fuchsia-100 border-fuchsia-400/40 light:border-fuchsia-300 text-fuchsia-200 light:text-fuchsia-800'
                            }`}
                          >
                            {category === 'human' ? 'STAFF' : category === 'npc' ? 'NPC' : 'UPCOMING'}
                          </span>
                        )}
                        {category === 'playable' && trainee.isReleasedGlobal && (
                          <span className="text-[8px] px-1 py-0.2 rounded bg-emerald-500/15 light:bg-emerald-100 border border-emerald-400/35 light:border-emerald-300 text-emerald-200 light:text-emerald-800 font-black shrink-0">
                            GL
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-[10px] text-slate-300/75 truncate">
                          {mode === 'jp' ? trainee.nameEn : trainee.nameJp}
                        </p>
                        {sortBadge && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-mono font-bold shrink-0">
                            {sortBadge}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isCurrentSlot && (
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-pink-500/25 text-pink-200 font-semibold shrink-0 flex items-center gap-1 border border-pink-400/40">
                      <Check className="w-3 h-3" /> Current
                    </span>
                  )}

                  {isAlreadyInList && (
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-200 font-semibold shrink-0 flex items-center gap-1 border border-cyan-400/35 group-hover:bg-cyan-500 group-hover:text-slate-950 transition-colors">
                      <ArrowLeftRight className="w-3 h-3" /> Swap #{existingRank}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};