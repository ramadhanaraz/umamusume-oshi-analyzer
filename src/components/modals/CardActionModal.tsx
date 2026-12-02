'use client';

import React, { useState } from 'react';
import { Trainee } from '../../types/trainee';
import {
  getUmaBioBannerStyle,
  getUmaBioLightBannerStyle,
} from '../../utils/colorHelpers';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { X, RefreshCw, ArrowRightLeft, Trash2, BookOpen } from 'lucide-react';

interface CardActionModalProps {
  rank: number;
  trainee: Trainee;
  totalCount: number;
  onClose: () => void;
  onOpenBio?: () => void;
  onChangeTrainee: (rank: number) => void;
  onMoveToRank: (fromRank: number, toRank: number) => void;
  onRemove: (rank: number) => void;
}

export const CardActionModal: React.FC<CardActionModalProps> = ({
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
  const [targetRank, setTargetRank] = useState<string>(rank.toString());

  const parsedRank = parseInt(targetRank, 10);
  const isValid = !isNaN(parsedRank) && parsedRank >= 1 && parsedRank <= totalCount && parsedRank !== rank;

  const handleJumpRank = (e: React.FormEvent) => {
    e.preventDefault();
    if (isValid) {
      onMoveToRank(rank, parsedRank);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/50 light:bg-slate-900/35 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-slate-950/90 light:bg-white backdrop-blur-2xl border border-white/20 light:border-slate-200 rounded-3xl w-full max-w-md shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_90px_rgba(0,0,0,0.75)] light:shadow-2xl overflow-hidden animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Subtle Uma Two-Color Glass Tint */}
        <div
          className="p-4 border-b border-white/10 light:border-slate-200 flex justify-between items-center"
          style={
            isLight
              ? getUmaBioLightBannerStyle(trainee.colors?.primary, trainee.colors?.secondary)
              : getUmaBioBannerStyle(trainee.colors?.primary, trainee.colors?.secondary)
          }
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl select-none">{trainee.emoji}</span>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>{trainee.nameEn}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 font-bold border border-pink-400/30">
                  Rank #{rank}
                </span>
              </h3>
              <p className="text-[11px] text-slate-300/80">{trainee.nameJp}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Options */}
        <div className="p-4 space-y-2.5">
          {/* Option 0: View Bio & Secrets */}
          {onOpenBio && (
            <button
              onClick={onOpenBio}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-amber-400/50 hover:bg-white/[0.08] transition-all text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center border border-amber-400/25">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-amber-300">
                    View Bio &amp; Tracen Secrets
                  </p>
                  <p className="text-[10px] text-slate-300/80">
                    Inspect 3-sizes, VA, quotes, quirks, and Race/Casual portraits
                  </p>
                </div>
              </div>
            </button>
          )}

          {/* Option 1: Change Trainee */}
          <button
            onClick={() => {
              onClose();
              onChangeTrainee(rank);
            }}
            className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-pink-400/50 hover:bg-white/[0.08] transition-all text-left group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-pink-500/15 text-pink-300 flex items-center justify-center border border-pink-400/25">
                <RefreshCw className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white group-hover:text-pink-300">Change Trainee</p>
                <p className="text-[10px] text-slate-300/80">Replace with another Uma from the database</p>
              </div>
            </div>
          </button>

          {/* Option 2: Move to Specific Rank */}
          <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center border border-cyan-400/25">
                <ArrowRightLeft className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Move to Specific Rank</p>
                <p className="text-[10px] text-slate-300/80">Jump directly to rank 1 to {totalCount}</p>
              </div>
            </div>

            <form onSubmit={handleJumpRank} className="flex items-center gap-2 pt-1">
              <div className="flex items-center bg-slate-950/60 border border-white/15 rounded-xl px-3 py-1.5 flex-1 focus-within:border-cyan-400 transition-colors">
                <span className="text-xs text-slate-400 mr-2 font-bold">#</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder={`1 - ${totalCount}`}
                  value={targetRank}
                  onChange={(e) => setTargetRank(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full bg-transparent text-xs font-bold text-white focus:outline-none placeholder-slate-500"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                disabled={!isValid}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-30 disabled:hover:bg-cyan-500 text-slate-950 font-bold text-xs transition-all shadow-md cursor-pointer"
              >
                Jump
              </button>
            </form>
          </div>

          {/* Option 3: Remove Trainee */}
          <button
            onClick={() => {
              onRemove(rank);
              onClose();
            }}
            className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-rose-500/[0.08] border border-rose-400/25 hover:border-rose-400/55 hover:bg-rose-500/[0.15] transition-all text-left group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-300 flex items-center justify-center border border-rose-400/25">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-rose-200">Remove from Top 50</p>
                <p className="text-[10px] text-rose-300/75">Subsequent Oshis will automatically shift up</p>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};