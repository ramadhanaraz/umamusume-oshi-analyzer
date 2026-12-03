'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X, ChevronDown } from 'lucide-react';

export interface MonthDay {
  month: number; // 1..12
  day: number;   // 1..31
}

export interface BirthdayRange {
  start: MonthDay | null;
  end: MonthDay | null;
}

interface BirthdayRangeCalendarProps {
  value: BirthdayRange;
  onChange: (next: BirthdayRange) => void;
}

const MONTHS = [
  { month: 1, short: 'Jan', name: 'January', days: 31 },
  { month: 2, short: 'Feb', name: 'February', days: 29 }, // Leap-year inclusive for character birthdays
  { month: 3, short: 'Mar', name: 'March', days: 31 },
  { month: 4, short: 'Apr', name: 'April', days: 30 },
  { month: 5, short: 'May', name: 'May', days: 31 },
  { month: 6, short: 'Jun', name: 'June', days: 30 },
  { month: 7, short: 'Jul', name: 'July', days: 31 },
  { month: 8, short: 'Aug', name: 'August', days: 31 },
  { month: 9, short: 'Sep', name: 'September', days: 30 },
  { month: 10, short: 'Oct', name: 'October', days: 31 },
  { month: 11, short: 'Nov', name: 'November', days: 30 },
  { month: 12, short: 'Dec', name: 'December', days: 31 },
] as const;

export function formatMonthDay(md: MonthDay): string {
  const m = MONTHS[md.month - 1];
  return m ? `${m.short} ${md.day}` : `${md.month}/${md.day}`;
}

export function isBirthdayInRange(
  bday: { month: number; day: number; sortKey: number } | null,
  range: BirthdayRange
): boolean {
  if (!range.start) return true;
  if (!bday) return false;

  const startKey = range.start.month * 100 + range.start.day;
  if (!range.end) {
    return bday.sortKey === startKey;
  }

  const endKey = range.end.month * 100 + range.end.day;
  if (startKey <= endKey) {
    return bday.sortKey >= startKey && bday.sortKey <= endKey;
  }
  // Wrap-around calendar range (e.g., Dec 15 -> Jan 15)
  return bday.sortKey >= startKey || bday.sortKey <= endKey;
}

export const BirthdayRangeCalendar: React.FC<BirthdayRangeCalendarProps> = ({
  value,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<number>(value.start?.month || 1);
  const containerRef = useRef<HTMLDivElement>(null);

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

  const monthMeta = MONTHS[viewMonth - 1] || MONTHS[0];
  const days = Array.from({ length: monthMeta.days }, (_, i) => i + 1);

  const handleDayClick = (day: number) => {
    const clicked: MonthDay = { month: viewMonth, day };

    // First click or starting a new range after a completed one
    if (!value.start || value.end) {
      onChange({ start: clicked, end: null });
      return;
    }

    // Second click completes the range (supports same-day, forward, and wrap-around)
    onChange({ start: value.start, end: clicked });
  };

  const handleSelectWholeMonth = () => {
    onChange({
      start: { month: viewMonth, day: 1 },
      end: { month: viewMonth, day: monthMeta.days },
    });
  };

  const handlePrevMonth = () => {
    setViewMonth((m) => (m === 1 ? 12 : m - 1));
  };

  const handleNextMonth = () => {
    setViewMonth((m) => (m === 12 ? 1 : m + 1));
  };

  const startKey = value.start ? value.start.month * 100 + value.start.day : null;
  const endKey = value.end ? value.end.month * 100 + value.end.day : null;

  const isEndpoint = (month: number, day: number) => {
    const k = month * 100 + day;
    return k === startKey || k === endKey;
  };

  const isWithinSelectedRange = (month: number, day: number) => {
    if (startKey === null || endKey === null) return false;
    const k = month * 100 + day;
    if (startKey <= endKey) {
      return k > startKey && k < endKey;
    }
    return k > startKey || k < endKey;
  };

  const triggerLabel = value.start
    ? value.end
      ? `${formatMonthDay(value.start)} – ${formatMonthDay(value.end)}`
      : `${formatMonthDay(value.start)} (Single Day)`
    : 'Any Birthday (Pick Range)';

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (!isOpen && value.start) setViewMonth(value.start.month);
            setIsOpen((prev) => !prev);
          }}
          aria-expanded={isOpen}
          aria-label="Open birthday calendar range picker"
          className={`flex-1 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
            value.start
              ? 'bg-rose-500/15 border-rose-400/50 text-rose-200'
              : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
          }`}
        >
          <span className="flex items-center gap-2 truncate">
            <Calendar className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span className="truncate">{triggerLabel}</span>
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
              isOpen ? 'rotate-180 text-rose-300' : ''
            }`}
          />
        </button>

        {value.start && (
          <button
            type="button"
            onClick={() => onChange({ start: null, end: null })}
            aria-label="Clear birthday range"
            title="Clear birthday range"
            className="p-1.5 rounded-xl bg-slate-950 hover:bg-rose-500/20 border border-slate-800 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Interactive Calendar Popover */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Birthday range calendar"
          className="absolute left-0 top-full mt-2 w-[310px] sm:w-[348px] p-3.5 rounded-2xl bg-[#0d1426]/95 light:bg-white backdrop-blur-2xl border border-white/15 light:border-slate-200 shadow-[0_24px_60px_rgba(0,0,0,0.8)] light:shadow-2xl z-50 space-y-3 animate-fadeIn"
        >
          {/* Month Navigator */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 light:bg-slate-100 light:hover:bg-slate-200 border border-slate-800 light:border-slate-200 text-slate-300 hover:text-white light:text-slate-700 light:hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-white light:text-slate-900 tracking-tight">
                {monthMeta.name}
              </span>
              <button
                type="button"
                onClick={handleSelectWholeMonth}
                className="px-2 py-0.5 rounded-md bg-rose-500/15 hover:bg-rose-500/25 light:bg-rose-100 light:hover:bg-rose-200/80 border border-rose-500/35 light:border-rose-300 text-[10px] font-bold text-rose-200 light:text-rose-800 transition-colors cursor-pointer"
              >
                Whole Month
              </button>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 light:bg-slate-100 light:hover:bg-slate-200 border border-slate-800 light:border-slate-200 text-slate-300 hover:text-white light:text-slate-700 light:hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 12-Month Quick Jump Pills */}
          <div className="grid grid-cols-6 gap-1">
            {MONTHS.map((m) => {
              const active = m.month === viewMonth;
              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => setViewMonth(m.month)}
                  data-keep-white={active ? 'true' : undefined}
                  className={`py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-pink-600 text-white shadow-sm'
                      : 'bg-slate-900/80 light:bg-slate-100 text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900 hover:bg-slate-800 light:hover:bg-slate-200'
                  }`}
                >
                  {m.short}
                </button>
              );
            })}
          </div>

          {/* Day Grid (1..29/30/31) */}
          <div className="grid grid-cols-7 gap-1 pt-1">
            {days.map((day) => {
              const endpoint = isEndpoint(viewMonth, day);
              const inRange = isWithinSelectedRange(viewMonth, day);

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleDayClick(day)}
                  aria-label={`${monthMeta.name} ${day}`}
                  data-keep-white={endpoint ? 'true' : undefined}
                  className={`h-8 rounded-lg text-[11px] font-mono transition-all cursor-pointer flex items-center justify-center border ${
                    endpoint
                      ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white font-black border-pink-400 shadow-md shadow-pink-500/25'
                      : inRange
                      ? 'bg-pink-500/20 light:bg-pink-100 text-pink-200 light:text-pink-800 font-bold border-pink-500/30 light:border-pink-300'
                      : 'bg-slate-950/70 light:bg-slate-50 text-slate-300 light:text-slate-700 border-slate-800/70 light:border-slate-200 hover:bg-slate-800 light:hover:bg-slate-200 hover:text-white light:hover:text-slate-900 hover:border-slate-700'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer Status & Actions */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 light:border-slate-200 text-[10px]">
            <span className="text-slate-400 light:text-slate-600 truncate">
              {!value.start
                ? 'Click a start date (cross-month supported)'
                : !value.end
                ? `Start: ${formatMonthDay(value.start)} — click end date`
                : `Range: ${formatMonthDay(value.start)} → ${formatMonthDay(value.end)}`}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {value.start && (
                <button
                  type="button"
                  onClick={() => onChange({ start: null, end: null })}
                  className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 light:bg-slate-100 light:hover:bg-slate-200 text-slate-300 light:text-slate-700 font-bold cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                data-keep-white="true"
                className="px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
