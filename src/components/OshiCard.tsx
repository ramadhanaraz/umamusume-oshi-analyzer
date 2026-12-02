'use client';

import React, { useState, useEffect } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Trash2, MoreVertical, Info } from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../types/trainee';
import { getRankPillStyle } from '../utils/gradeStyles';
import { getTraineeCategory, getExpectedReleaseLabel } from '../utils/traineeHelpers';
import { TraineePortrait } from './common/TraineePortrait';
import { AptitudeMatrix } from './AptitudeMatrix';

interface OshiCardProps {
  rank: number;
  trainee: Trainee;
  mode: TerminologyMode;
  portraitLook?: PortraitLookMode;
  totalCount: number;
  isCompact?: boolean;
  isOverlay?: boolean;
  isReadOnly?: boolean;
  onOpenActionMenu?: (rank: number) => void;
  onOpenBio?: (trainee: Trainee) => void;
  onRemove?: (rank: number) => void;
  onMoveToRank?: (sourceRank: number, targetRank: number) => void;
}

const OshiCardComponent: React.FC<OshiCardProps> = ({
  rank,
  trainee,
  mode,
  portraitLook = 'race',
  totalCount,
  isCompact = false,
  isOverlay = false,
  isReadOnly = false,
  onOpenActionMenu,
  onOpenBio,
  onRemove,
  onMoveToRank,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: trainee.id,
    disabled: isReadOnly || isOverlay,
    transition: {
      duration: 220,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    },
  });

  // Never attach useSortable transform/transition styles when rendering inside <DragOverlay>
  const sortableStyle: React.CSSProperties | undefined = isOverlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition: transition || 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      };

  const [isEditingRank, setIsEditingRank] = useState(false);
  const [inputRank, setInputRank] = useState<string>(rank.toString());

  useEffect(() => {
    setInputRank(rank.toString());
  }, [rank]);

  const handleRankSubmit = () => {
    setIsEditingRank(false);
    const parsed = parseInt(inputRank, 10);
    if (isNaN(parsed) || parsed < 1 || parsed === rank) {
      setInputRank(rank.toString());
      return;
    }
    const clampedRank = Math.min(Math.max(1, parsed), totalCount);
    setInputRank(clampedRank.toString());
    onMoveToRank?.(rank, clampedRank);
  };

  const displayName = mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn;
  const subName = mode === 'jp' ? trainee.nameEn : trainee.nameJp;
  const category = getTraineeCategory(trainee);
  const isNonPlayable = category !== 'playable';

  // ----------------------------------------------------
  // A. COMPACT VIEW: Ultra-Slim, Fast Reordering Row
  // ----------------------------------------------------
  if (isCompact) {
    return (
      <div
        ref={isOverlay ? undefined : setNodeRef}
        style={sortableStyle}
        {...(!isReadOnly && !isOverlay ? attributes : {})}
        {...(!isReadOnly && !isOverlay ? listeners : {})}
        className={`glass-card group flex items-center justify-between gap-3 px-3.5 py-2 rounded-2xl border transition-colors select-none ${
          isReadOnly
            ? 'cursor-default'
            : 'cursor-grab active:cursor-grabbing hover:border-slate-600/80 light:hover:border-pink-300'
        } ${isDragging && !isOverlay ? 'opacity-30' : 'opacity-100'} ${
          isOverlay
            ? 'shadow-2xl ring-2 ring-pink-500 bg-[#0d1426] light:bg-white'
            : ''
        }`}
      >
        {/* Left: Dedicated Numbering Pill + Emoji + Name */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={`h-6 min-w-[28px] px-1.5 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0 ${getRankPillStyle(
              rank
            )}`}
          >
            #{rank}
          </div>

          <span className="text-base leading-none select-none shrink-0 -translate-y-[0.5px]">
            {trainee.emoji || '🐴'}
          </span>

          <div className="flex items-center gap-2 truncate">
            <span className="text-xs font-bold text-white light:text-slate-900 truncate">
              {displayName}
            </span>
            {subName && (
              <span className="text-[10px] text-slate-400 light:text-slate-500 truncate hidden sm:inline">
                ({subName})
              </span>
            )}
            {isNonPlayable && (
              <span
                className={`px-1.5 py-0.2 rounded text-[9px] font-bold shrink-0 border ${
                  category === 'human'
                    ? 'bg-sky-500/15 light:bg-sky-100 border-sky-500/30 light:border-sky-300 text-sky-300 light:text-sky-800'
                    : category === 'npc'
                    ? 'bg-violet-500/15 light:bg-violet-100 border-violet-500/30 light:border-violet-300 text-violet-300 light:text-violet-800'
                    : 'bg-fuchsia-500/15 light:bg-fuchsia-100 border-fuchsia-500/30 light:border-fuchsia-300 text-fuchsia-300 light:text-fuchsia-800'
                }`}
              >
                {category === 'human' ? 'STAFF' : category === 'npc' ? 'NPC' : 'UPCOMING'}
              </span>
            )}
          </div>
        </div>

        {/* Right: Bio + Actions */}
        <div
          className="flex items-center gap-1 shrink-0"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {onOpenBio && (
            <button
              type="button"
              disabled={isOverlay}
              onClick={(e) => {
                e.stopPropagation();
                onOpenBio(trainee);
              }}
              aria-label={`View ${displayName} bio and secrets`}
              title="Bio & Secrets"
              className="p-1.5 rounded-lg text-amber-400/80 light:text-amber-600 hover:text-amber-300 hover:bg-amber-500/10 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          )}
          {!isReadOnly && (
            <>
              <button
                type="button"
                disabled={isOverlay}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenActionMenu?.(rank);
                }}
                aria-label="Card Actions"
                className="p-1.5 rounded-lg text-slate-400 light:text-slate-500 hover:text-white light:hover:text-slate-900 hover:bg-slate-800 light:hover:bg-slate-100 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={isOverlay}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove?.(rank);
                }}
                aria-label="Remove Trainee"
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 light:hover:text-rose-600 hover:bg-rose-500/10 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // B. EXPANDED VIEW: Rich Character Card with Standardized AptitudeMatrix
  // ----------------------------------------------------
  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={sortableStyle}
      {...(!isReadOnly && !isOverlay ? attributes : {})}
      {...(!isReadOnly && !isOverlay ? listeners : {})}
      className={`glass-card group relative flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-3xl border transition-colors select-none ${
        isReadOnly
          ? 'cursor-default'
          : 'cursor-grab active:cursor-grabbing hover:border-slate-600/80 light:hover:border-pink-300'
      } ${isDragging && !isOverlay ? 'opacity-30' : 'opacity-100'} ${
        isOverlay
          ? 'shadow-2xl ring-2 ring-pink-500 bg-[#0d1426] light:bg-white'
          : ''
      }`}
    >
      {/* Left: Rank Box + Portrait Avatar + Name */}
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        {isReadOnly ? (
          <div
            className={`h-8 min-w-[34px] px-2 rounded-xl flex items-center justify-center text-xs font-black shrink-0 shadow-md ${getRankPillStyle(
              rank
            )}`}
          >
            #{rank}
          </div>
        ) : (
          <div
            className="relative shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {isEditingRank ? (
              <input
                type="number"
                min={1}
                max={totalCount}
                value={inputRank}
                autoFocus
                onFocus={(e) => e.target.select()}
                onChange={(e) => setInputRank(e.target.value)}
                onBlur={handleRankSubmit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  } else if (e.key === 'Escape') {
                    setInputRank(rank.toString());
                    setIsEditingRank(false);
                  }
                }}
                className="h-8 w-12 rounded-xl text-center text-xs font-black bg-slate-950 light:bg-white text-amber-300 light:text-pink-700 border-2 border-pink-500 shadow-xl outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditingRank(true);
                }}
                title={`Click to jump to rank (1–${totalCount})`}
                className={`h-8 min-w-[34px] px-2 rounded-xl flex items-center justify-center text-xs font-black shadow-md transition-all hover:scale-105 active:scale-95 cursor-text hover:ring-2 hover:ring-pink-500/50 ${getRankPillStyle(
                  rank
                )}`}
              >
                #{rank}
              </button>
            )}
          </div>
        )}

        {/* Square Portrait Avatar */}
        <button
          type="button"
          disabled={isOverlay || !onOpenBio}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onOpenBio?.(trainee);
          }}
          title={onOpenBio ? `Inspect ${displayName} bio & secrets` : undefined}
          className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden bg-slate-900 light:bg-slate-100 border border-slate-700/80 light:border-slate-200 shrink-0 shadow-md ${
            onOpenBio ? 'cursor-pointer hover:ring-2 hover:ring-amber-400/60 transition-all' : ''
          }`}
        >
          <TraineePortrait
            trainee={trainee}
            lookMode={portraitLook}
            alt={displayName}
            emojiClassName="text-2xl"
          />
        </button>

        {/* Character Name & Non-Playable Badge (Upcoming shows Expected Release instead of 3-sizes) */}
        <div className="flex flex-col min-w-0 space-y-1">
          <div className="flex items-center gap-2 min-w-0">
            <h4 className="text-sm sm:text-base font-black text-white light:text-slate-900 truncate tracking-tight">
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

          {subName && (
            <span className="text-[11px] text-slate-400 light:text-slate-500 font-medium truncate">
              {subName}
            </span>
          )}

          {isNonPlayable && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span
                className={`px-2 py-0.5 rounded-md font-bold border ${
                  category === 'human'
                    ? 'bg-sky-500/15 light:bg-sky-100 border-sky-500/30 light:border-sky-300 text-sky-300 light:text-sky-800'
                    : category === 'npc'
                    ? 'bg-violet-500/15 light:bg-violet-100 border-violet-500/30 light:border-violet-300 text-violet-300 light:text-violet-800'
                    : 'bg-fuchsia-500/15 light:bg-fuchsia-100 border-fuchsia-500/30 light:border-fuchsia-300 text-fuchsia-300 light:text-fuchsia-800'
                }`}
              >
                {category === 'human' ? 'Staff / Human' : category === 'npc' ? 'Story NPC' : 'Upcoming Uma'}
              </span>
              {category === 'upcoming' && (
                <span className="font-mono text-slate-300 light:text-slate-600 font-semibold">
                  {getExpectedReleaseLabel(trainee)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Standardized In-Game 3-Row <AptitudeMatrix variant="compact" /> & Action Buttons */}
      <div className="flex items-center gap-3 self-stretch md:self-auto w-full md:w-auto justify-between md:justify-end">
        {isNonPlayable ? (
          <div className="px-3 py-1.5 rounded-xl bg-slate-950/70 light:bg-[#eef2f7] border border-slate-800/80 light:border-slate-200 text-[10px] text-slate-400 light:text-slate-600 italic">
            Excluded from aptitude math until playable debut
          </div>
        ) : (
          <div className="w-full md:w-[340px] lg:w-[370px] shrink-0">
            <AptitudeMatrix trainee={trainee} mode={mode} variant="compact" />
          </div>
        )}

        {/* Action Buttons */}
        <div
          className="flex items-center gap-1 pl-2 border-l border-slate-800 light:border-slate-200 shrink-0"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {onOpenBio && (
            <button
              type="button"
              disabled={isOverlay}
              onClick={(e) => {
                e.stopPropagation();
                onOpenBio(trainee);
              }}
              aria-label={`View ${displayName} bio and secrets`}
              title="Bio & Secrets"
              className="p-1.5 rounded-xl text-amber-400/80 light:text-amber-600 hover:text-amber-300 hover:bg-amber-500/10 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Info className="w-4 h-4" />
            </button>
          )}
          {!isReadOnly && (
            <>
              <button
                type="button"
                disabled={isOverlay}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenActionMenu?.(rank);
                }}
                aria-label="Card Actions"
                className="p-1.5 rounded-xl text-slate-400 light:text-slate-500 hover:text-white light:hover:text-slate-900 hover:bg-slate-800 light:hover:bg-slate-100 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={isOverlay}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove?.(rank);
                }}
                aria-label="Remove Trainee"
                className="p-1.5 rounded-xl text-slate-500 hover:text-rose-400 light:hover:text-rose-600 hover:bg-rose-500/10 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const OshiCard = React.memo(OshiCardComponent);