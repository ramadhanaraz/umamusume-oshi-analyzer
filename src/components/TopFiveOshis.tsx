'use client';

import React from 'react';
import { Crown, ChevronRight, MoreVertical, Plus } from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../types/trainee';
import { OshiSlot } from '../utils/calculator';
import { getTraineeCategory } from '../utils/traineeHelpers';
import { hexToRgba } from '../utils/colorHelpers';
import { TraineePortrait } from './common/TraineePortrait';
import { AptitudeMatrix } from './AptitudeMatrix';

interface TopFiveOshisProps {
  slots: OshiSlot[];
  mode: TerminologyMode;
  portraitLook?: PortraitLookMode;
  onSelectSlot: (rank: number) => void;
  onOpenActionMenu: (rank: number) => void;
  onOpenBio?: (trainee: Trainee) => void;
  onManageTop50: () => void;
  isReadOnly?: boolean;
}

export const TopFiveOshis: React.FC<TopFiveOshisProps> = ({
  slots,
  mode,
  portraitLook = 'race',
  onSelectSlot,
  onOpenActionMenu,
  onOpenBio,
  onManageTop50,
  isReadOnly = false,
}) => {
  const top5 = slots.slice(0, 5);

  const getHolderFrameClasses = (rank: number, hasTrainee: boolean): string => {
    if (!hasTrainee) {
      return 'border-dashed border-slate-700/80 light:border-slate-300 bg-slate-950/70 light:bg-slate-50';
    }
    if (rank === 1) {
      return 'border-amber-400 shadow-xl shadow-amber-500/20 light:shadow-amber-500/15';
    }
    if (rank === 2) {
      return 'border-slate-200 light:border-slate-300 shadow-lg shadow-slate-300/15';
    }
    if (rank === 3) {
      return 'border-amber-500 shadow-lg shadow-amber-600/20';
    }
    return 'border-slate-700/90 light:border-slate-300 hover:border-pink-400/80 shadow-md';
  };

  const getFlushRankTabClasses = (rank: number): string => {
    if (rank === 1) {
      return 'bg-gradient-to-br from-amber-300 via-amber-400 to-rose-400 text-slate-950 shadow-md shadow-amber-500/30';
    }
    if (rank === 2) {
      return 'bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300 text-slate-950 shadow-md shadow-slate-300/25';
    }
    if (rank === 3) {
      return 'bg-gradient-to-br from-amber-500 to-amber-700 text-amber-50 shadow-md shadow-amber-700/30';
    }
    return 'bg-slate-900/95 text-slate-200 border-r border-b border-white/15 backdrop-blur-md shadow-sm';
  };

  return (
    <div className="bg-[#0b101e]/90 light:bg-white border border-slate-800/90 light:border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xl light:shadow-sm relative overflow-hidden flex flex-col space-y-5 animate-fadeIn select-none">
      {/* Unified Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 light:border-slate-200 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 light:bg-amber-100 border border-amber-500/30 light:border-amber-200 flex items-center justify-center text-amber-400 light:text-amber-600 shadow-inner shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-amber-400 light:text-amber-700 tracking-tight">
              I WAS BORN FOR DEM OSHIS
            </h3>
            <p className="text-[11px] text-slate-400 light:text-slate-600 font-medium">
              Top 5 Crowned Oshis • Rank #1–#5 (Tier 1 Priority) — Click any card for Bio &amp; Secrets
            </p>
          </div>
        </div>

        {/* Right Controls: Manage Top 50 */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isReadOnly && (
            <button
              type="button"
              onClick={onManageTop50}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 light:bg-slate-100 light:hover:bg-slate-200/80 border border-slate-700/70 light:border-slate-200 text-slate-300 hover:text-white light:text-slate-700 light:hover:text-slate-900 text-xs font-semibold transition-all flex items-center gap-1.5 active:scale-95 shadow-sm whitespace-nowrap cursor-pointer"
            >
              <span>Manage Top 50</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 light:text-slate-500" />
            </button>
          )}
        </div>
      </div>

      {/* Top 5 Showcase Grid — Beveled SSR Card Holders with Split Art Frame + Lower Aptitude Tray */}
      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 items-stretch">
        {top5.map((slot) => {
          const t = slot.trainee;
          const category = t ? getTraineeCategory(t) : 'playable';
          const primary = t?.colors?.primary || '#EC4899';
          const secondary = t?.colors?.secondary || '#6366F1';
          const displayName = t ? (mode === 'jp' ? t.nameJp || t.nameEn : t.nameEn) : '';
          const subName = t ? (mode === 'jp' ? t.nameEn : t.nameJp) : '';

          return (
            <div
              key={slot.rank}
              data-top5-card="true"
              onClick={() => {
                if (!t) {
                  if (!isReadOnly) onSelectSlot(slot.rank);
                } else {
                  onOpenBio?.(t);
                }
              }}
              role={t || !isReadOnly ? 'button' : undefined}
              tabIndex={t || !isReadOnly ? 0 : undefined}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (!t) {
                    if (!isReadOnly) onSelectSlot(slot.rank);
                  } else {
                    onOpenBio?.(t);
                  }
                }
              }}
              aria-label={
                t
                  ? `View ${displayName} bio and profile`
                  : isReadOnly
                  ? undefined
                  : `Assign Rank #${slot.rank} Oshi`
              }
              style={
                t && slot.rank >= 4
                  ? ({
                      '--card-accent-primary': primary,
                      '--card-accent-secondary': secondary,
                    } as React.CSSProperties)
                  : undefined
              }
              className={`group relative rounded-2xl border-[3px] isolate overflow-hidden [mask-image:radial-gradient(white,black)] flex flex-col select-none transition-all duration-200 ${getHolderFrameClasses(
                slot.rank,
                Boolean(t)
              )} ${
                !t && isReadOnly
                  ? 'cursor-default'
                  : 'cursor-pointer hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.98]'
              }`}
            >
              {/* Inner Specular Bevel */}
              {t && (
                <div className="pointer-events-none absolute inset-0 rounded-[13px] ring-1 ring-inset ring-white/25 z-30" />
              )}

              {/* Prismatic Gold-to-Rose Sheen for #1 Crowned */}
              {t && slot.rank === 1 && (
                <div
                  className="pointer-events-none absolute inset-0 z-20 opacity-50 group-hover:opacity-75 transition-opacity"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(251,191,36,0.22) 0%, transparent 32%, transparent 68%, rgba(244,63,94,0.22) 100%)',
                  }}
                />
              )}

              {/* Character Two-Color Hover Accent for #4-#5 */}
              {t && slot.rank >= 4 && (
                <div
                  className="pointer-events-none absolute inset-0 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{
                    background: `linear-gradient(135deg, ${hexToRgba(primary, 0.18)} 0%, transparent 45%, ${hexToRgba(secondary, 0.18)} 100%)`,
                  }}
                />
              )}

              {t ? (
                <>
                  {/* ZONE 1: Upper Art Frame (h-60 sm:h-64) — 100% Unobstructed Portrait */}
                  <div
                    data-portrait-overlay="true"
                    className="relative h-60 sm:h-64 w-full overflow-hidden bg-[#0d1426] shrink-0"
                  >
                    <TraineePortrait
                      trainee={t}
                      lookMode={portraitLook}
                      priority
                      themeIntensity="rich"
                      alt={displayName}
                      className="absolute inset-0 w-full h-full"
                      imgClassName="w-full h-full object-cover object-top scale-[1.03] drop-shadow-[0_2px_6px_rgba(0,0,0,0.32)] transition-transform duration-300 group-hover:scale-[1.07]"
                      emojiClassName="text-5xl"
                    />

                    {/* Subtle Bottom Fade for Clean Name / JP Subtitle Only */}
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent pointer-events-none z-[2]" />

                    {/* Flush Top-Left Corner Rank Crest */}
                    <div
                      className={`absolute top-0 left-0 h-7 min-w-[34px] px-2.5 rounded-br-xl flex items-center justify-center gap-1 text-xs sm:text-sm font-black tracking-tight z-20 ${getFlushRankTabClasses(
                        slot.rank
                      )}`}
                    >
                      <span>{slot.rank === 1 ? '★ 1' : slot.rank}</span>
                    </div>

                    {/* Top-Right Action Menu Button (Hidden in Read-Only Mode) */}
                    {!isReadOnly && (
                      <div className="absolute top-2 right-2 flex items-center gap-1 z-20">
                        <button
                          type="button"
                          aria-label="Card Actions"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenActionMenu(slot.rank);
                          }}
                          className="p-1.5 rounded-lg bg-black/70 hover:bg-black/90 text-slate-200 hover:text-white backdrop-blur-md border border-white/15 transition-all active:scale-90 shadow-md cursor-pointer"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Clean Name & JP Subtitle Along Bottom Fade */}
                    <div className="absolute inset-x-0 bottom-0 p-2.5 z-10">
                      <h4 className="text-xs sm:text-sm font-black text-white truncate tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                        {displayName}
                      </h4>
                      {subName && (
                        <p className="text-[10px] text-slate-200/90 font-medium truncate drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                          {subName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* ZONE 2: Lower Stat Tray Separated by Crisp Frame Divider */}
                  <div className="flex-1 bg-[#0a0f1d] light:bg-white border-t border-slate-800/90 light:border-slate-200 p-2 flex flex-col justify-center">
                    {category === 'human' ? (
                      <div className="w-full bg-slate-900/80 light:bg-sky-50 px-2 py-2 rounded-xl border border-sky-500/30 light:border-sky-200 text-center">
                        <span className="inline-block px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider bg-sky-500/15 light:bg-sky-100 border-sky-500/35 light:border-sky-300 text-sky-300 light:text-sky-800">
                          Staff / Human
                        </span>
                      </div>
                    ) : category !== 'playable' ? (
                      <div className="w-full bg-slate-900/80 light:bg-[#eef2f7] p-2 rounded-xl border border-fuchsia-500/30 light:border-slate-200 text-center space-y-1">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider ${
                            category === 'upcoming'
                              ? 'bg-fuchsia-500/15 light:bg-fuchsia-100 border-fuchsia-500/35 light:border-fuchsia-300 text-fuchsia-300 light:text-fuchsia-800'
                              : 'bg-violet-500/15 light:bg-violet-100 border-violet-500/35 light:border-violet-300 text-violet-300 light:text-violet-800'
                          }`}
                        >
                          {category === 'upcoming' ? 'Upcoming Uma' : 'Story NPC'}
                        </span>
                        {t.bio?.measurements && (
                          <p className="text-[9px] font-mono text-pink-200 light:text-pink-700">
                            {t.bio.measurements}
                          </p>
                        )}
                      </div>
                    ) : (
                      <AptitudeMatrix
                        trainee={t}
                        mode={mode}
                        variant="compact"
                        layout="narrow"
                      />
                    )}
                  </div>
                </>
              ) : (
                /* Empty Slot Card — Light Mode Friendly */
                <div className="relative h-full min-h-[290px] sm:min-h-[320px] w-full flex flex-col items-center justify-center bg-slate-950/75 light:bg-slate-50 text-slate-400 light:text-slate-600 group-hover:text-slate-200 light:group-hover:text-slate-800 transition-colors p-4 text-center">
                  {/* Flush Top-Left Rank Tab */}
                  <div
                    className={`absolute top-0 left-0 h-7 min-w-[34px] px-2.5 rounded-br-xl flex items-center justify-center gap-1 text-xs sm:text-sm font-black tracking-tight z-10 ${getFlushRankTabClasses(
                      slot.rank
                    )}`}
                  >
                    <span>{slot.rank === 1 ? '★ 1' : slot.rank}</span>
                  </div>

                  {!isReadOnly && (
                    <div className="w-11 h-11 rounded-full border-2 border-dashed border-slate-700 light:border-slate-300 bg-slate-900/50 light:bg-white flex items-center justify-center mb-2.5 group-hover:border-pink-400/70 light:group-hover:border-pink-400 transition-colors">
                      <Plus className="w-5 h-5 text-slate-400 light:text-slate-500 group-hover:text-pink-400 light:group-hover:text-pink-600 transition-colors" />
                    </div>
                  )}
                  <span className="text-xs font-bold text-slate-400 light:text-slate-600">
                    {isReadOnly ? `Unassigned #${slot.rank}` : `Assign #${slot.rank}`}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};