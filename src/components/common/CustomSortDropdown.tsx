'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronDown, Check } from 'lucide-react';

export interface SortOption<T extends string> {
  id: T;
  label: string;
}

interface CustomSortDropdownProps<T extends string> {
  value: T;
  options: SortOption<T>[];
  onChange: (value: T) => void;
  sortDir: 'asc' | 'desc';
  onToggleDir: () => void;
}

export function CustomSortDropdown<T extends string>({
  value,
  options,
  onChange,
  sortDir,
  onToggleDir,
}: CustomSortDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeOption = options.find((opt) => opt.id === value) || options[0];

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-xl px-1.5 py-1">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Sort trainees by"
        className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg hover:bg-slate-900 text-xs font-bold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
      >
        <ArrowUpDown className="w-3.5 h-3.5 text-pink-400 shrink-0" />
        <span className="text-slate-400 font-semibold">Sort:</span>
        <span className="text-white">{activeOption?.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-pink-300' : ''
          }`}
        />
      </button>

      <button
        type="button"
        onClick={onToggleDir}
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

      {isOpen && (
        <ul
          role="listbox"
          aria-label="Sort options"
          className="absolute right-0 top-full mt-2 w-56 p-1.5 rounded-2xl bg-[#0d1426]/95 light:bg-white backdrop-blur-2xl border border-white/15 light:border-slate-200 shadow-[0_20px_50px_rgba(0,0,0,0.75)] light:shadow-xl z-50 space-y-0.5 animate-scaleIn"
        >
          {options.map((opt) => {
            const isSelected = opt.id === value;
            return (
              <li key={opt.id} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-pink-600/30 to-rose-600/20 light:from-pink-50 light:to-rose-50 text-pink-200 light:text-pink-700 border border-pink-500/40 light:border-pink-200'
                      : 'text-slate-300 light:text-slate-700 hover:text-white light:hover:text-slate-900 hover:bg-white/[0.06] light:hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  <span>{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-pink-400 light:text-pink-600 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
