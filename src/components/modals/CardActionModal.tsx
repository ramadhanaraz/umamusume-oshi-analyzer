'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Trainee } from '../../types/trainee';
import {
  getUmaBioBannerStyle,
  getUmaBioLightBannerStyle,
} from '../../utils/colorHelpers';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { X, RefreshCw, ArrowRightLeft, Trash2, BookOpen } from 'lucide-react';
import { ModalShell } from './ModalShell';

interface CardActionModalProps {
  isOpen?: boolean;
  rank: number | null;
  trainee: Trainee | null;
  totalCount: number;
  onClose: () => void;
  onOpenBio?: () => void;
  onChangeTrainee: (rank: number) => void;
  onMoveToRank: (fromRank: number, toRank: number) => void;
  onRemove: (rank: number) => void;
}

export const CardActionModal: React.FC<CardActionModalProps> = ({
  isOpen,
  rank,
  trainee,
  totalCount,
  onClose,
  onOpenBio,
  onChangeTrainee,
  onMoveToRank,
  onRemove,
}) => {
  const theme = useSettingsStore((s) => s.theme);
  const isLight = theme === 'light';

  const lastSnapshotRef = useRef<{ rank: number; trainee: Trainee } | null>(
    rank !== null && trainee ? { rank, trainee } : null
  );
  if (rank !== null && trainee) {
    lastSnapshotRef.current = { rank, trainee };
  }

  const effectiveOpen = isOpen !== undefined ? isOpen && Boolean(rank !== null && trainee) : Boolean(rank !== null && trainee);
  const displayRank = rank ?? lastSnapshotRef.current?.rank ?? 1;
  const displayTrainee = trainee ?? lastSnapshotRef.current?.trainee ?? null;

  const [targetRank, setTargetRank] = useState<string>(displayRank.toString());

  useEffect(() => {
    if (rank !== null) {
      setTargetRank(rank.toString());
    }
  }, [rank, effectiveOpen]);

  useEffect(() => {
    if (!effectiveOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [effectiveOpen, onClose]);

  const parsedRank = parseInt(targetRank, 10);
  const isValid =
    !isNaN(parsedRank) &&
    parsedRank >= 1 &&
    parsedRank <= totalCount &&
    parsedRank !== displayRank;

  const handleJumpRank = (e: React.FormEvent) => {
    e.preventDefault();
    if (isValid) {
      onMoveToRank(displayRank, parsedRank);
      onClose();
    }
  };

  return (
    <ModalShell
      isOpen={effectiveOpen && Boolean(displayTrainee)}
      onClose={onClose}
      ariaLabelledBy="card-action-modal-title"
      backdropClassName="bg-slate-950/55 light:bg-slate-900/35 backdrop-blur-sm p-4"
      panelClassName="bg-slate-950/92 light:bg-white/95 backdrop-blur-2xl border border-white/20 light:border-slate-200 rounded-3xl w-full max-w-md shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_90px_rgba(0,0,0,0.75)] light:shadow-2xl overflow-hidden select-none"
    >
      {displayTrainee && (
        <>
          {/* Header with Subtle Uma Two-Color Glass Tint */}
          <div
            className="p-4 border-b border-white/10 light:border-slate-200 flex justify-between items-center"
            style={
              isLight
                ? getUmaBioLightBannerStyle(
                    displayTrainee.colors?.primary,
                    displayTrainee.colors?.secondary
                  )
                : getUmaBioBannerStyle(
                    displayTrainee.colors?.primary,
                    displayTrainee.colors?.secondary
                  )
            }
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-2xl select-none shrink-0">{displayTrainee.emoji}</span>
              <div className="min-w-0">
                <h3
                  id="card-action-modal-title"
                  className="text-sm font-bold text-white light:text-slate-900 flex items-center gap-2"
                >
                  <span className="truncate">{displayTrainee.nameEn}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-pink-500/20 light:bg-pink-100 text-pink-300 light:text-pink-700 font-bold border border-pink-400/30 light:border-pink-200 shrink-0">
                    Rank #{displayRank}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-300/80 light:text-slate-600 truncate">
                  {displayTrainee.nameJp}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close card actions"
              className="p-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] light:bg-white/80 light:hover:bg-slate-100 border border-white/10 light:border-slate-200 text-slate-200 hover:text-white light:text-slate-600 light:hover:text-slate-900 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Action Options */}
          <div className="p-4 space-y-2.5">
            {/* Option 0: View Bio & Secrets */}
            {onOpenBio && (
              <button
                type="button"
                onClick={onOpenBio}
                className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] light:bg-slate-50 border border-white/10 light:border-slate-200 hover:border-amber-400/50 light:hover:border-amber-400 hover:bg-white/[0.08] light:hover:bg-amber-50/50 transition-all text-left group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/15 light:bg-amber-100 text-amber-300 light:text-amber-700 flex items-center justify-center border border-amber-400/25 light:border-amber-200">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white light:text-slate-900 group-hover:text-amber-300 light:group-hover:text-amber-700">
                      View Bio &amp; Tracen Secrets
                    </p>
                    <p className="text-[10px] text-slate-300/80 light:text-slate-600">
                      Inspect 3-sizes, VA, quotes, quirks, and Race/Casual portraits
                    </p>
                  </div>
                </div>
              </button>
            )}

            {/* Option 1: Change Trainee */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onChangeTrainee(displayRank);
              }}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] light:bg-slate-50 border border-white/10 light:border-slate-200 hover:border-pink-400/50 light:hover:border-pink-400 hover:bg-white/[0.08] light:hover:bg-pink-50/50 transition-all text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-pink-500/15 light:bg-pink-100 text-pink-300 light:text-pink-700 flex items-center justify-center border border-pink-400/25 light:border-pink-200">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white light:text-slate-900 group-hover:text-pink-300 light:group-hover:text-pink-700">
                    Change Trainee
                  </p>
                  <p className="text-[10px] text-slate-300/80 light:text-slate-600">
                    Replace with another Uma from the database
                  </p>
                </div>
              </div>
            </button>

            {/* Option 2: Move to Specific Rank */}
            <div className="p-3.5 rounded-2xl bg-white/[0.04] light:bg-slate-50 border border-white/10 light:border-slate-200 space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/15 light:bg-cyan-100 text-cyan-300 light:text-cyan-700 flex items-center justify-center border border-cyan-400/25 light:border-cyan-200">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white light:text-slate-900">
                    Move to Specific Rank
                  </p>
                  <p className="text-[10px] text-slate-300/80 light:text-slate-600">
                    Jump directly to rank 1 to {totalCount}
                  </p>
                </div>
              </div>

              <form onSubmit={handleJumpRank} className="flex items-center gap-2 pt-1">
                <div className="flex items-center bg-slate-950/60 light:bg-white border border-white/15 light:border-slate-300 rounded-xl px-3 py-1.5 flex-1 focus-within:border-cyan-400 light:focus-within:border-cyan-500 transition-colors">
                  <span className="text-xs text-slate-400 light:text-slate-500 mr-2 font-bold">#</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder={`1 - ${totalCount}`}
                    value={targetRank}
                    onChange={(e) => setTargetRank(e.target.value.replace(/[^0-9]/g, ''))}
                    className="w-full bg-transparent text-xs font-bold text-white light:text-slate-900 focus:outline-none placeholder-slate-500 light:placeholder-slate-400"
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  disabled={!isValid}
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-35 disabled:hover:bg-cyan-500 text-slate-950 font-bold text-xs transition-all shadow-md cursor-pointer disabled:cursor-not-allowed"
                >
                  Jump
                </button>
              </form>
            </div>

            {/* Option 3: Remove Trainee */}
            <button
              type="button"
              onClick={() => {
                onRemove(displayRank);
                onClose();
              }}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-rose-500/[0.08] light:bg-rose-50 border border-rose-400/25 light:border-rose-200 hover:border-rose-400/55 light:hover:border-rose-300 hover:bg-rose-500/[0.15] light:hover:bg-rose-100/80 transition-all text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-rose-500/15 light:bg-rose-100 text-rose-300 light:text-rose-700 flex items-center justify-center border border-rose-400/25 light:border-rose-200">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-rose-200 light:text-rose-800">
                    Remove from Top 50
                  </p>
                  <p className="text-[10px] text-rose-300/75 light:text-rose-700">
                    Subsequent Oshis will automatically shift up
                  </p>
                </div>
              </div>
            </button>
          </div>
        </>
      )}
    </ModalShell>
  );
};