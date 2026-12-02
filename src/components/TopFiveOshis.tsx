'use client';

import React from 'react';
import { Crown, ChevronRight, MoreVertical, Plus } from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode, AptitudeGrade } from '../types/trainee';
import { OshiSlot } from '../utils/calculator';
import { getTraineeCategory, getExpectedReleaseLabel } from '../utils/traineeHelpers';
import { getAptitudeSquareBadgeStyle } from '../utils/gradeStyles';
import { hexToRgba } from '../utils/colorHelpers';
import { TraineePortrait } from './common/TraineePortrait';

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
  const isJp = mode === 'jp';
  const hasPlayableTop5 = top5.some(
    (s) => s.trainee && getTraineeCategory(s.trainee) === 'playable'
  );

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

  const getCompanionPodBorderClasses = (rank: number): string => {
    if (rank === 1) return 'border-amber-400/45 light:border-amber-300/90';
    if (rank === 2) return 'border-slate-300/40 light:border-slate-300/90';
    if (rank === 3) return 'border-amber-500/45 light:border-amber-300/90';
    return 'border-white/[0.08] light:border-slate-200/85';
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

  const renderPodBadge = (label: string, grade?: AptitudeGrade, fullTitle?: string) => {
    const g: AptitudeGrade = grade || 'G';
    return (
      <div
        key={label}
        title={`${fullTitle || label}: ${g}`}
        className="h-6 px-1.5 rounded-md bg-slate-950/65 light:bg-[#eef2f7] border border-white/[0.07] light:border-slate-200/90 flex items-center justify-between gap-1 min-w-0"
      >
        <span className="text-[9px] font-bold text-slate-300 light:text-slate-700 truncate leading-none">
          {label}
        </span>
        <span
          className={`w-4 h-4 rounded-[4px] border text-[8.5px] font-black flex items-center justify-center shrink-0 leading-none ${getAptitudeSquareBadgeStyle(
            g
          )}`}
        >
          {g}
        </span>
      </div>
    );
  };

  return (
    <div className="glass-section border rounded-3xl p-5 sm:p-6 relative overflow-hidden flex flex-col space-y-5 animate-fadeIn select-none">
      {/* Unified Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 light:border-slate-200/80 pb-3.5">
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
              className="px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 light:bg-white/80 light:hover:bg-slate-100 border border-slate-700/70 light:border-slate-200 text-slate-300 hover:text-white light:text-slate-700 light:hover:text-slate-900 text-xs font-semibold transition-all flex items-center gap-1.5 active:scale-95 shadow-sm whitespace-nowrap cursor-pointer"
            >
              <span>Manage Top 50</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 light:text-slate-500" />
            </button>
          )}
        </div>
      </div>

      {/* Top 5 Showcase Grid — Pure Unobstructed Portrait Holders + Docked External Companion Pods */}
      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 items-start">
        {top5.map((slot) => {
          const t = slot.trainee;
          const category = t ? getTraineeCategory(t) : 'playable';
          const primary = t?.colors?.primary || '#EC4899';
          const secondary = t?.colors?.secondary || '#6366F1';
          const displayName = t ? (isJp ? t.nameJp || t.nameEn : t.nameEn) : '';
          const subName = t ? (isJp ? t.nameEn : t.nameJp) : '';

          return (
            <div key={slot.rank} className="flex flex-col gap-2 min-w-0">
              {/* 1. Pure Beveled Portrait Card (Zero internal stat tray) */}
              <div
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
                className={`group relative h-64 sm:h-72 rounded-2xl border-[3px] isolate overflow-hidden [mask-image:radial-gradient(white,black)] flex flex-col select-none transition-all duration-200 ${getHolderFrameClasses(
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
                  <div
                    data-portrait-overlay="true"
                    className="relative w-full h-full overflow-hidden bg-[#0d1426]"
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
                ) : (
                  /* Empty Slot Card — Light Mode Friendly */
                  <div className="relative h-full w-full flex flex-col items-center justify-center bg-slate-950/75 light:bg-slate-50 text-slate-400 light:text-slate-600 group-hover:text-slate-200 light:group-hover:text-slate-800 transition-colors p-4 text-center">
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

              {/* 2. Docked External Aptitude Companion Pod (Outside portrait border, aligned beneath) */}
              {t && (
                <div
                  data-testid={`top5-companion-pod-${slot.rank}`}
                  className={`glass-card rounded-xl border p-2 transition-colors ${getCompanionPodBorderClasses(
                    slot.rank
                  )}`}
                >
                  {category === 'human' ? (
                    <div className="py-1.5 px-2 rounded-lg bg-sky-500/10 light:bg-sky-50 border border-sky-500/30 light:border-sky-200 text-center">
                      <span className="text-[9.5px] font-black uppercase tracking-wider text-sky-300 light:text-sky-800">
                        Staff / Human
                      </span>
                    </div>
                  ) : category === 'npc' ? (
                    <div className="py-1.5 px-2 rounded-lg bg-violet-500/10 light:bg-violet-50 border border-violet-500/30 light:border-violet-200 text-center">
                      <span className="text-[9.5px] font-black uppercase tracking-wider text-violet-300 light:text-violet-800">
                        Story NPC
                      </span>
                    </div>
                  ) : category === 'upcoming' ? (
                    <div className="py-1.5 px-2 rounded-lg bg-fuchsia-500/10 light:bg-fuchsia-50 border border-fuchsia-500/30 light:border-fuchsia-200 text-center space-y-0.5">
                      <span className="block text-[9.5px] font-black uppercase tracking-wider text-fuchsia-300 light:text-fuchsia-800">
                        Upcoming Uma
                      </span>
                      <span className="block text-[9px] font-mono font-semibold text-slate-300 light:text-slate-600 truncate">
                        {getExpectedReleaseLabel(t)}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {/* Band 1: Track (Turf / Dirt) */}
                      <div className="grid grid-cols-2 gap-1">
                        {renderPodBadge(isJp ? '芝' : 'Turf', t.surface?.turf, isJp ? '芝 (Turf)' : 'Turf')}
                        {renderPodBadge(isJp ? 'ダート' : 'Dirt', t.surface?.dirt, isJp ? 'ダート (Dirt)' : 'Dirt')}
                      </div>
                      {/* Band 2: Distance (SP / MI / MD / LG) */}
                      <div className="grid grid-cols-4 gap-1">
                        {renderPodBadge(isJp ? '短' : 'SP', t.distance?.short, isJp ? '短距離' : 'Sprint')}
                        {renderPodBadge(isJp ? 'マ' : 'MI', t.distance?.mile, isJp ? 'マイル' : 'Mile')}
                        {renderPodBadge(isJp ? '中' : 'MD', t.distance?.medium, isJp ? '中距離' : 'Medium')}
                        {renderPodBadge(isJp ? '長' : 'LG', t.distance?.long, isJp ? '長距離' : 'Long')}
                      </div>
                      {/* Band 3: Style (FR / PC / LS / EC) */}
                      <div className="grid grid-cols-4 gap-1">
                        {renderPodBadge(isJp ? '逃' : 'FR', t.style?.front, isJp ? '逃げ' : 'Front')}
                        {renderPodBadge(isJp ? '先' : 'PC', t.style?.pace, isJp ? '先行' : 'Pace')}
                        {renderPodBadge(isJp ? '差' : 'LS', t.style?.late, isJp ? '差し' : 'Late')}
                        {renderPodBadge(isJp ? '追' : 'EC', t.style?.end, isJp ? '追込' : 'End')}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Compact Aptitude Abbreviation Legend */}
      {hasPlayableTop5 && (
        <div
          data-testid="top5-aptitude-legend"
          className="pt-2.5 border-t border-white/[0.06] light:border-slate-200/80 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[10px] text-slate-400 light:text-slate-600"
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-black uppercase tracking-wider text-slate-300 light:text-slate-700">
              {isJp ? '距離:' : 'Distance:'}
            </span>
            {isJp ? (
              <span>
                <strong className="text-slate-200 light:text-slate-800">短</strong> 短距離 ·{' '}
                <strong className="text-slate-200 light:text-slate-800">マ</strong> マイル ·{' '}
                <strong className="text-slate-200 light:text-slate-800">中</strong> 中距離 ·{' '}
                <strong className="text-slate-200 light:text-slate-800">長</strong> 長距離
              </span>
            ) : (
              <span>
                <strong className="text-slate-200 light:text-slate-800">SP</strong> Sprint ·{' '}
                <strong className="text-slate-200 light:text-slate-800">MI</strong> Mile ·{' '}
                <strong className="text-slate-200 light:text-slate-800">MD</strong> Medium ·{' '}
                <strong className="text-slate-200 light:text-slate-800">LG</strong> Long
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-black uppercase tracking-wider text-slate-300 light:text-slate-700">
              {isJp ? '脚質:' : 'Style:'}
            </span>
            {isJp ? (
              <span>
                <strong className="text-slate-200 light:text-slate-800">逃</strong> 逃げ ·{' '}
                <strong className="text-slate-200 light:text-slate-800">先</strong> 先行 ·{' '}
                <strong className="text-slate-200 light:text-slate-800">差</strong> 差し ·{' '}
                <strong className="text-slate-200 light:text-slate-800">追</strong> 追込
              </span>
            ) : (
              <span>
                <strong className="text-slate-200 light:text-slate-800">FR</strong> Front ·{' '}
                <strong className="text-slate-200 light:text-slate-800">PC</strong> Pace ·{' '}
                <strong className="text-slate-200 light:text-slate-800">LS</strong> Late ·{' '}
                <strong className="text-slate-200 light:text-slate-800">EC</strong> End
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};