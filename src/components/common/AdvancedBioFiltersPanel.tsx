'use client';

import React from 'react';
import {
  AdvancedBioFilterState,
  DECADE_OPTIONS,
  INITIAL_ADVANCED_FILTERS,
  ShoeSizeFilter,
  HeightBracketFilter,
  RlStatusFilter,
  countActiveAdvancedFilters,
} from '../../utils/traineeFilters';
import { ActiveDecadeBucket } from '../../utils/traineeHelpers';
import { BirthdayRangeCalendar } from './BirthdayRangeCalendar';

interface AdvancedBioFiltersPanelProps {
  value: AdvancedBioFilterState;
  onChange: (next: AdvancedBioFilterState) => void;
  compact?: boolean;
}

export const AdvancedBioFiltersPanel: React.FC<AdvancedBioFiltersPanelProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  const activeCount = countActiveAdvancedFilters(value);

  const toggleDecade = (decade: ActiveDecadeBucket) => {
    const next = value.selectedDecades.includes(decade)
      ? value.selectedDecades.filter((d) => d !== decade)
      : [...value.selectedDecades, decade];
    onChange({ ...value, selectedDecades: next });
  };

  const toggleRarity = (rarity: 1 | 2 | 3) => {
    const next = value.selectedRarities.includes(rarity)
      ? value.selectedRarities.filter((r) => r !== rarity)
      : [...value.selectedRarities, rarity];
    onChange({ ...value, selectedRarities: next });
  };

  return (
    <div
      className={`${
        compact ? 'p-2.5 sm:p-3 max-h-64 overflow-y-auto custom-scrollbar' : 'p-3 sm:p-4'
      } rounded-2xl bg-slate-950/90 border border-slate-800/90 space-y-3 animate-fadeIn`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">
          Advanced Bio &amp; Profile Filters
        </span>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => onChange(INITIAL_ADVANCED_FILTERS)}
            className="text-[11px] font-bold text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
          >
            Clear Advanced Filters
          </button>
        )}
      </div>

      <div
        className={`grid grid-cols-1 ${
          compact ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
        } gap-2.5 text-xs`}
      >
        {/* Interactive Birthday Calendar Range Picker */}
        <div
          className={`p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5 ${
            compact ? 'md:col-span-2' : 'lg:col-span-2'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300 block">
            Birthday Calendar Date Range
          </span>
          <BirthdayRangeCalendar
            value={value.birthdayRange}
            onChange={(birthdayRange) => onChange({ ...value, birthdayRange })}
          />
        </div>

        {/* Base Rarity */}
        <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
            Base Rarity
          </span>
          <div className="flex items-center gap-1.5">
            {([1, 2, 3] as const).map((r) => {
              const active = value.selectedRarities.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggleRarity(r)}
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

        {/* Height Bracket (bio.heightCm) */}
        <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300 block">
            Height Bracket
          </span>
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'all', label: 'Any' },
                { id: 'smol', label: 'Smol (< 150 cm)' },
                { id: 'average', label: 'Average (150–162 cm)' },
                { id: 'tall', label: 'Tall (163+ cm)' },
              ] as { id: HeightBracketFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...value, heightBracketFilter: opt.id })}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                  value.heightBracketFilter === opt.id
                    ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Shoe Size (bio.shoes) */}
        <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-violet-300 block">
            Shoe Size
          </span>
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'all', label: 'Any' },
                { id: 'petite', label: 'Petite (< 22 cm)' },
                { id: 'standard', label: 'Standard (22–24 cm)' },
                { id: 'large', label: 'Large (> 24 cm)' },
                { id: 'asymmetrical', label: 'Asymmetrical (L ≠ R)' },
              ] as { id: ShoeSizeFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...value, shoeSizeFilter: opt.id })}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                  value.shoeSizeFilter === opt.id
                    ? 'bg-violet-600/25 border-violet-400 text-violet-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* RL Counterpart Status */}
        <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block">
            RL Counterpart Status
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Any' },
                { id: 'alive', label: 'Alive IRL' },
                { id: 'passed', label: 'Passed Away' },
              ] as { id: RlStatusFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...value, rlStatusFilter: opt.id })}
                className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-bold border transition-all whitespace-nowrap cursor-pointer ${
                  value.rlStatusFilter === opt.id
                    ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* IRL Active Decade */}
        <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
            IRL Active Decade
          </span>
          <div className="flex flex-wrap gap-1.5">
            {DECADE_OPTIONS.map((opt) => {
              const active = value.selectedDecades.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleDecade(opt.id)}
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
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Any' },
                { id: 'ritto', label: 'Ritto' },
                { id: 'miho', label: 'Miho' },
                { id: 'offcampus', label: 'Off-Campus / Other' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...value, dormFilter: opt.id })}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                  value.dormFilter === opt.id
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
                onClick={() => onChange({ ...value, divisionFilter: opt.id })}
                className={`flex-1 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  value.divisionFilter === opt.id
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
  );
};
