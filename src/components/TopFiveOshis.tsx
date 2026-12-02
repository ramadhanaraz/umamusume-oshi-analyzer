'use client';

import React from 'react';
import { Crown, ChevronRight, MoreVertical, Plus } from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../types/trainee';
import { OshiSlot } from '../utils/calculator';
import { getGradeBadgeStyle, getRankPillStyle } from '../utils/gradeStyles';
import { getTraineeCategory } from '../utils/traineeHelpers';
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

  const getCardRing = (rank: number): string => {
    if (rank === 1) return 'ring-1 ring-inset ring-amber-400/90 shadow-lg shadow-amber-500/15';
    if (rank === 2) return 'ring-1 ring-inset ring-slate-300/80 shadow-md shadow-slate-300/10';
    if (rank === 3) return 'ring-1 ring-inset ring-amber-600/80 shadow-md shadow-amber-800/15';
    return 'ring-1 ring-inset ring-white/15 shadow-sm shadow-slate-950/40';
  };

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
    <div className="bg-[#0b101e]/90 border border-slate-800/90 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden flex flex-col space-y-5 animate-fadeIn select-none">
      {/* Unified Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-amber-400 tracking-tight">
              I WAS BORN FOR DEM OSHIS
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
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
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-slate-300 hover:text-white text-xs font-semibold transition-all flex items-center gap-1.5 active:scale-95 shadow-sm whitespace-nowrap cursor-pointer"
            >
              <span>Manage Top 50</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          )}
        </div>
      </div>

      {/* Top 5 Showcase Grid — Always-Visible Aptitudes & Direct Bio Click */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
        {top5.map((slot) => {
          const t = slot.trainee;
          const category = t ? getTraineeCategory(t) : 'playable';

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
                  ? `View ${mode === 'jp' ? t.nameJp : t.nameEn} bio and profile`
                  : isReadOnly
                  ? undefined
                  : `Assign Rank #${slot.rank} Oshi`
              }
              style={{ WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
              className={`group relative h-72 sm:h-80 rounded-2xl overflow-hidden isolate bg-[#0d1426] select-none transition-transform duration-200 ${
                !t && isReadOnly ? 'cursor-default' : 'cursor-pointer hover:scale-[1.02] active:scale-[0.99]'
              }`}
            >
              {t ? (
                <>
                  <TraineePortrait
                    trainee={t}
                    lookMode={portraitLook}
                    priority
                    themeIntensity="rich"
                    alt={mode === 'jp' ? t.nameJp : t.nameEn}
                    className="absolute inset-0 w-full h-full rounded-2xl"
                    imgClassName="w-full h-full object-cover object-top drop-shadow-[0_2px_6px_rgba(0,0,0,0.32)]"
                    emojiClassName="text-5xl"
                  />
                  {/* Subtle top & bottom contrast gradients for always-visible badges */}
                  <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-slate-950/75 via-slate-950/30 to-transparent pointer-events-none z-[1] rounded-t-2xl" />
                  <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-slate-950 via-slate-950/85 to-transparent pointer-events-none z-[1] rounded-b-2xl" />
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950/80 text-slate-500 group-hover:text-slate-300 transition-colors p-3 text-center">
                  {!isReadOnly && (
                    <div className="w-11 h-11 rounded-full border border-dashed border-slate-700 flex items-center justify-center mb-2 group-hover:border-slate-500">
                      <Plus className="w-5 h-5 text-slate-400" />
                    </div>
                  )}
                  <span className="text-xs font-bold">
                    {isReadOnly ? `Unassigned #${slot.rank}` : `Assign #${slot.rank}`}
                  </span>
                </div>
              )}

              {/* Enlarged Rank Badge */}
              <div
                className={`absolute top-2.5 left-2.5 h-7 min-w-[28px] px-2.5 py-0.5 rounded-lg flex items-center justify-center gap-1 text-xs sm:text-sm font-black tracking-tight z-20 ${getRankPillStyle(
                  slot.rank
                )}`}
              >
                <span>{slot.rank === 1 ? '★ 1' : slot.rank}</span>
              </div>

              {/* Top-Right Action Menu Only (hidden when isReadOnly) */}
              {t && !isReadOnly && (
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1 z-20">
                  <button
                    type="button"
                    aria-label="Card Actions"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenActionMenu(slot.rank);
                    }}
                    className="p-1.5 rounded-lg bg-black/70 hover:bg-black/90 text-slate-300 hover:text-white backdrop-blur-md border border-white/10 transition-all active:scale-90 shadow-md cursor-pointer"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Permanently Visible Top Surface Badges (Playable Umas only) */}
              {t && category === 'playable' && (
                <div className="absolute inset-x-2 top-11 z-10 flex items-center justify-between gap-1 pointer-events-none">
                  <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-950/80 backdrop-blur-md border border-slate-700/80 shadow-md">
                    <span className="text-slate-200 text-[9px] font-bold tracking-tight">Turf</span>
                    <span
                      className={`px-1 py-0.2 rounded border text-[9px] font-black ${getGradeBadgeStyle(
                        t.surface?.turf
                      )}`}
                    >
                      {t.surface?.turf || 'G'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-950/80 backdrop-blur-md border border-slate-700/80 shadow-md">
                    <span className="text-slate-200 text-[9px] font-bold tracking-tight">Dirt</span>
                    <span
                      className={`px-1 py-0.2 rounded border text-[9px] font-black ${getGradeBadgeStyle(
                        t.surface?.dirt
                      )}`}
                    >
                      {t.surface?.dirt || 'G'}
                    </span>
                  </div>
                </div>
              )}

              {/* Permanently Docked Bottom Name + 2×4 Aptitude Matrix */}
              {t && (
                <div className="absolute -inset-x-px -bottom-px p-2.5 pt-6 z-10 flex flex-col space-y-1.5">
                  <div className="px-0.5">
                    <h4 className="text-xs font-black text-white truncate tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                      {mode === 'jp' ? t.nameJp : t.nameEn}
                    </h4>
                  </div>

                  {category === 'human' ? (
                    <div className="w-full bg-slate-950/80 backdrop-blur-md px-2 py-1.5 rounded-xl border border-sky-500/30 shadow-xl text-center">
                      <span className="inline-block px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider bg-sky-500/15 border-sky-500/35 text-sky-300">
                        Staff / Human
                      </span>
                    </div>
                  ) : category !== 'playable' ? (
                    <div className="w-full bg-slate-950/80 backdrop-blur-md p-2 rounded-xl border border-fuchsia-500/30 shadow-xl text-center space-y-1">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider ${
                          category === 'upcoming'
                            ? 'bg-fuchsia-500/15 border-fuchsia-500/35 text-fuchsia-300'
                            : 'bg-violet-500/15 border-violet-500/35 text-violet-300'
                        }`}
                      >
                        {category === 'upcoming' ? 'Upcoming Uma' : 'Story NPC'}
                      </span>
                      {t.bio?.measurements && (
                        <p className="text-[9px] font-mono text-pink-200">{t.bio.measurements}</p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1 w-full bg-slate-950/80 backdrop-blur-md p-1 rounded-xl border border-slate-800/90 shadow-xl">
                      {/* Row 1: Running Style */}
                      <div className="grid grid-cols-4 gap-1 text-center font-mono">
                        {(['front', 'pace', 'late', 'end'] as const).map((key) => (
                          <div
                            key={key}
                            className={`py-0.5 px-0.5 rounded border text-[9px] leading-tight flex items-center justify-center gap-0.5 shadow-sm ${getGradeBadgeStyle(
                              t.style?.[key]
                            )}`}
                          >
                            <span className="opacity-70 text-[8px] font-medium">{labels[key]}:</span>
                            <strong className="font-black">{t.style?.[key] || 'G'}</strong>
                          </div>
                        ))}
                      </div>

                      {/* Row 2: Distance Range */}
                      <div className="grid grid-cols-4 gap-1 text-center font-mono">
                        {(['short', 'mile', 'medium', 'long'] as const).map((key) => (
                          <div
                            key={key}
                            className={`py-0.5 px-0.5 rounded border text-[9px] leading-tight flex items-center justify-center gap-0.5 shadow-sm ${getGradeBadgeStyle(
                              t.distance?.[key]
                            )}`}
                          >
                            <span className="opacity-70 text-[8px] font-medium">{labels[key]}:</span>
                            <strong className="font-black">{t.distance?.[key] || 'G'}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Crisp inset border ring above portrait */}
              <div
                className={`pointer-events-none absolute inset-0 rounded-2xl z-30 ${getCardRing(
                  slot.rank
                )}`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};