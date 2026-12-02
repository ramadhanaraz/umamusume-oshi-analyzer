'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import {
  X,
  Download,
  HeartHandshake,
  Crown,
  Gavel,
  Swords,
  Sparkles,
  Check,
  GitCompareArrows,
  Filter,
} from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../types/trainee';
import { OshiSlot } from '../../utils/calculator';
import {
  compareRosters,
  buildSideBySideDiff,
  DIFF_TIERS,
  SideBySideDiffRow,
  SideBySideEntryBadge,
} from '../../utils/rosterComparison';
import { TraineePortrait } from '../common/TraineePortrait';
import { AppLogo } from '../AppLogo';
import { ModalShell } from './ModalShell';

interface CompatibilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  mySlots: OshiSlot[];
  friendSlots: OshiSlot[];
  trainees: Trainee[];
  mode?: TerminologyMode;
  portraitLook?: PortraitLookMode;
  youLabel?: string;
  friendLabel?: string;
}

type ModalMode = 'verdict' | 'diff';
type DiffFilterMode = 'all' | 'shared' | 'only-you' | 'only-friend' | 'biggest-gaps';

function getBadgeStyle(badge: SideBySideEntryBadge): string {
  switch (badge.kind) {
    case 'exact':
      return 'bg-emerald-500/20 light:bg-emerald-100 text-emerald-200 light:text-emerald-800 border-emerald-400/50 light:border-emerald-300';
    case 'higher':
      return 'bg-sky-500/20 light:bg-sky-100 text-sky-200 light:text-sky-800 border-sky-400/45 light:border-sky-300';
    case 'lower':
      return 'bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 border-amber-400/45 light:border-amber-300';
    case 'only-you':
      return 'bg-pink-500/20 light:bg-pink-100 text-pink-200 light:text-pink-800 border-pink-400/45 light:border-pink-300';
    case 'only-friend':
      return 'bg-cyan-500/20 light:bg-cyan-100 text-cyan-200 light:text-cyan-800 border-cyan-400/45 light:border-cyan-300';
    default:
      return 'bg-slate-800/60 light:bg-slate-100 text-slate-400 light:text-slate-600 border-slate-700/60 light:border-slate-300';
  }
}

export const CompatibilityModal: React.FC<CompatibilityModalProps> = ({
  isOpen,
  onClose,
  mySlots,
  friendSlots,
  trainees,
  mode = 'global',
  portraitLook = 'race',
  youLabel = 'Your Roster',
  friendLabel = "Friend's Roster",
}) => {
  const exportRef = useRef<HTMLDivElement>(null);
  const [modalMode, setModalMode] = useState<ModalMode>('verdict');
  const [diffFilter, setDiffFilter] = useState<DiffFilterMode>('all');
  const [animatedScore, setAnimatedScore] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportedOnce, setExportedOnce] = useState(false);

  const result = useMemo(
    () => compareRosters(mySlots, friendSlots, trainees, mode),
    [mySlots, friendSlots, trainees, mode]
  );

  const diffData = useMemo(
    () => buildSideBySideDiff(mySlots, friendSlots, trainees),
    [mySlots, friendSlots, trainees]
  );

  // Reset mode & filter when reopened
  useEffect(() => {
    if (!isOpen) return;
    setModalMode('verdict');
    setDiffFilter('all');
    setExportedOnce(false);
  }, [isOpen]);

  // Smooth count-up animation for the weighted compatibility score
  useEffect(() => {
    if (!isOpen) return;
    const target = result.score;
    if (target === 0) {
      setAnimatedScore(0);
      return;
    }

    let rafId = 0;
    const duration = 850;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(eased * target));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, result.score]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const filteredDiffRows = useMemo(() => {
    const rows = diffData.rows;
    switch (diffFilter) {
      case 'shared':
        return rows.filter((r) => r.hasSharedTrainee);
      case 'only-you':
        return rows.filter((r) => r.hasOnlyYou);
      case 'only-friend':
        return rows.filter((r) => r.hasOnlyFriend);
      case 'biggest-gaps':
        return rows
          .filter((r) => r.maxAbsDelta > 0)
          .slice()
          .sort((a, b) => {
            if (b.maxAbsDelta !== a.maxAbsDelta) return b.maxAbsDelta - a.maxAbsDelta;
            return a.rank - b.rank;
          });
      default:
        return rows;
    }
  }, [diffData.rows, diffFilter]);

  const displayScore = isExporting ? result.score : animatedScore;
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - displayScore / 100);

  const handleDownloadPng = async () => {
    if (!exportRef.current) return;
    try {
      setIsExporting(true);
      await new Promise((r) => setTimeout(r, 60));
      const dataUrl = await toPng(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        quality: 1,
        backgroundColor: '#070b16',
      });
      const link = document.createElement('a');
      link.download = `umawife-compatibility-${result.score}pct-${new Date()
        .toISOString()
        .slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
      setExportedOnce(true);
      setTimeout(() => setExportedOnce(false), 2600);
    } catch (err) {
      console.error('Failed to export compatibility card:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const renderDiffSideCell = (
    trainee: Trainee | null,
    badge: SideBySideEntryBadge,
    side: 'you' | 'friend'
  ) => {
    const isYou = side === 'you';
    const oppPrefix = isYou ? 'Friend' : 'You';

    if (!trainee) {
      return (
        <div
          className={`flex items-center gap-2 px-2.5 py-2 rounded-xl bg-slate-950/35 light:bg-slate-50 border border-dashed border-slate-800/80 light:border-slate-300 text-[11px] text-slate-500 light:text-slate-500 italic ${
            isYou ? 'justify-start' : 'justify-end sm:justify-start'
          }`}
        >
          <span>Empty Slot</span>
        </div>
      );
    }

    const name = mode === 'jp' ? trainee.nameJp || trainee.nameEn : trainee.nameEn;

    return (
      <div
        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border transition-colors min-w-0 ${
          badge.kind === 'exact'
            ? 'bg-emerald-500/[0.08] light:bg-emerald-50 border-emerald-400/35 light:border-emerald-200'
            : badge.kind === 'only-you'
            ? 'bg-pink-500/[0.06] light:bg-pink-50/70 border-pink-400/25 light:border-pink-200'
            : badge.kind === 'only-friend'
            ? 'bg-cyan-500/[0.06] light:bg-cyan-50/70 border-cyan-400/25 light:border-cyan-200'
            : 'bg-slate-900/75 light:bg-white border-slate-800/90 light:border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/15 light:border-slate-200 shrink-0 bg-slate-950 light:bg-slate-100">
            <TraineePortrait
              trainee={trainee}
              lookMode={portraitLook}
              alt={name}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover object-top"
              emojiClassName="text-base"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black text-white light:text-slate-900 truncate" title={name}>
              {name}
            </p>
            {(badge.kind === 'higher' || badge.kind === 'lower') && badge.opposingRank && (
              <p className="text-[10px] font-mono text-slate-400 light:text-slate-500 truncate">
                {oppPrefix} #{badge.opposingRank}
              </p>
            )}
          </div>
        </div>

        {badge.label && (
          <span
            className={`px-1.5 py-0.5 rounded-md border text-[9px] font-mono font-black shrink-0 whitespace-nowrap ${getBadgeStyle(
              badge
            )}`}
          >
            {badge.label}
          </span>
        )}
      </div>
    );
  };

  const renderDiffRow = (row: SideBySideDiffRow, showTierPill = false) => {
    const tierMeta = DIFF_TIERS.find((t) => t.id === row.tierId);
    return (
      <div
        key={row.rank}
        data-testid={`diff-row-${row.rank}`}
        className={`grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-2.5 p-1.5 rounded-2xl border transition-colors ${
          row.isExactMatch
            ? 'bg-emerald-500/[0.06] light:bg-emerald-50/50 border-emerald-400/30 light:border-emerald-200'
            : 'bg-slate-950/50 light:bg-slate-50/90 border-slate-800/70 light:border-slate-200 hover:border-slate-700/90'
        }`}
      >
        {/* Left: You */}
        {renderDiffSideCell(row.myTrainee, row.myBadge, 'you')}

        {/* Center Gutter: Rank #1-#50 */}
        <div className="flex flex-col items-center justify-center shrink-0 min-w-[44px] sm:min-w-[54px] px-1">
          <span
            className={`px-2 py-1 rounded-xl font-mono text-[11px] font-black border text-center w-full ${
              row.isExactMatch
                ? 'bg-emerald-500/25 light:bg-emerald-100 border-emerald-400/50 light:border-emerald-300 text-emerald-200 light:text-emerald-800 shadow-sm'
                : row.rank <= 5
                ? 'bg-amber-500/15 light:bg-amber-100 border-amber-400/35 light:border-amber-300 text-amber-200 light:text-amber-800'
                : 'bg-slate-900 light:bg-white border-slate-700/80 light:border-slate-200 text-slate-200 light:text-slate-700'
            }`}
          >
            #{row.rank}
          </span>
          {showTierPill && tierMeta && (
            <span className="text-[8px] font-mono text-slate-400 light:text-slate-500 mt-0.5 whitespace-nowrap">
              {tierMeta.shortLabel}
            </span>
          )}
        </div>

        {/* Right: Friend */}
        {renderDiffSideCell(row.friendTrainee, row.friendBadge, 'friend')}
      </div>
    );
  };

  const filterChips: { id: DiffFilterMode; label: string; count: number }[] = [
    { id: 'all', label: 'All 50', count: 50 },
    { id: 'shared', label: 'Shared', count: diffData.sharedRowCount },
    { id: 'only-you', label: 'Only You', count: diffData.onlyYouRowCount },
    { id: 'only-friend', label: 'Only Friend', count: diffData.onlyFriendRowCount },
    { id: 'biggest-gaps', label: 'Biggest Gaps', count: diffData.biggestGapsCount },
  ];

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="compatibility-modal-title"
      backdropClassName="bg-slate-950/65 light:bg-slate-900/40 backdrop-blur-sm p-2.5 sm:p-5 select-none"
      panelClassName="relative w-full max-w-4xl bg-[#070b16]/95 light:bg-white/95 backdrop-blur-2xl border border-white/15 light:border-slate-200 rounded-3xl overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_28px_90px_rgba(0,0,0,0.8)] light:shadow-2xl flex flex-col max-h-[94vh] my-auto text-slate-100 light:text-slate-900"
    >
      {/* Top Modal Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b border-white/10 light:border-slate-200 bg-white/[0.03] light:bg-slate-50/90 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500/25 to-fuchsia-500/25 light:from-pink-100 light:to-fuchsia-100 border border-pink-400/40 light:border-pink-200 flex items-center justify-center text-pink-300 light:text-pink-600">
            <HeartHandshake className="w-4 h-4" />
          </div>
          <div>
            <h2
              id="compatibility-modal-title"
              className="text-sm sm:text-base font-black text-white light:text-slate-900 tracking-tight"
            >
              Oshi Compatibility Sync
            </h2>
            <p className="text-[11px] text-slate-400 light:text-slate-600">
              Weighted Top 50 overlap, Twin Oshis &amp; Courtroom Hot Takes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {modalMode === 'verdict' && (
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting}
              data-keep-white="true"
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-500 hover:from-pink-400 hover:to-fuchsia-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-pink-500/25 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {exportedOnce ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-200" />
                  <span>Saved PNG!</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {isExporting ? 'Rendering Card...' : 'Download Compatibility Card (PNG)'}
                  </span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close compatibility modal"
            className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] light:bg-white light:hover:bg-slate-100 border border-white/10 light:border-slate-200 text-slate-200 hover:text-white light:text-slate-600 light:hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Segmented Mode Switcher: Verdict Card vs Side-by-Side Diff (#1-#50) */}
      <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-white/[0.06] light:border-slate-200 bg-slate-950/40 light:bg-[#f4f7fb] shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Compatibility view mode"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900/90 light:bg-slate-200/75 border border-white/10 light:border-slate-200"
        >
          <button
            type="button"
            role="tab"
            aria-selected={modalMode === 'verdict'}
            onClick={() => setModalMode('verdict')}
            className={`relative px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer ${
              modalMode === 'verdict'
                ? 'text-white light:text-slate-900'
                : 'text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900'
            }`}
          >
            {modalMode === 'verdict' && (
              <motion.span
                layoutId="compatibilityModePill"
                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-lg bg-gradient-to-r from-pink-500/30 to-fuchsia-500/30 light:from-white light:to-white border border-pink-400/50 light:border-slate-200 shadow-sm"
              />
            )}
            <Sparkles className="w-3.5 h-3.5 text-pink-300 light:text-pink-600 relative z-10" />
            <span className="relative z-10">✨ Verdict Card</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modalMode === 'diff'}
            onClick={() => setModalMode('diff')}
            className={`relative px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer ${
              modalMode === 'diff'
                ? 'text-white light:text-slate-900'
                : 'text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900'
            }`}
          >
            {modalMode === 'diff' && (
              <motion.span
                layoutId="compatibilityModePill"
                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 light:from-white light:to-white border border-cyan-400/50 light:border-slate-200 shadow-sm"
              />
            )}
            <GitCompareArrows className="w-3.5 h-3.5 text-cyan-300 light:text-cyan-600 relative z-10" />
            <span className="relative z-10">🔀 Side-by-Side Diff (#1–#50)</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 light:text-slate-600">
          <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 light:bg-white border border-slate-800 light:border-slate-200 text-pink-300 light:text-pink-700 font-bold">
            {result.score}% Sync
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 light:bg-white border border-slate-800 light:border-slate-200 text-emerald-300 light:text-emerald-700 font-bold">
            {diffData.exactCount} Exact
          </span>
        </div>
      </div>

        {/* Scrollable Body */}
        <div className="p-3 sm:p-5 overflow-y-auto custom-scrollbar">
          {modalMode === 'verdict' ? (
            /* =============================================================== */
            /* MODE 1 — ✨ Verdict Card (Exportable Discord Summary PNG)       */
            /* =============================================================== */
            <div
              ref={exportRef}
              data-export-theme="dark"
              className="relative rounded-3xl bg-[#070b16] border border-slate-800/90 p-5 sm:p-6 text-white overflow-hidden space-y-5"
            >
              {/* Ambient Gradient Glow */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    'radial-gradient(ellipse 75% 45% at 50% -10%, rgba(236, 72, 153, 0.18), transparent), radial-gradient(ellipse 55% 40% at 95% 100%, rgba(56, 189, 248, 0.12), transparent)',
                }}
              />

              {/* 1. Hero Weighted Score & Relationship Tier */}
              <div className="relative z-10 flex flex-col sm:flex-row items-center gap-5 p-4 sm:p-5 rounded-2xl bg-slate-900/70 border border-slate-800/90">
                {/* Animated SVG Radial Gauge */}
                <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                  <svg className="w-32 h-32 -rotate-90" viewBox="0 0 124 124" aria-hidden="true">
                    <defs>
                      <linearGradient id="compatRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor={result.tier.ringFrom} />
                        <stop offset="100%" stopColor={result.tier.ringTo} />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="62"
                      cy="62"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(30,41,59,0.9)"
                      strokeWidth="10"
                    />
                    <circle
                      cx="62"
                      cy="62"
                      r={ringRadius}
                      fill="none"
                      stroke="url(#compatRingGrad)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      style={{ transition: isExporting ? 'none' : 'stroke-dashoffset 120ms linear' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span
                      data-testid="compatibility-score"
                      className="text-3xl font-black font-mono tracking-tight bg-gradient-to-r from-white via-pink-100 to-amber-200 bg-clip-text text-transparent"
                    >
                      {displayScore}%
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                      Sync Score
                    </span>
                  </div>
                </div>

                {/* Tier Verdict & Quick Stats */}
                <div className="flex-1 text-center sm:text-left space-y-2.5 min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black tracking-tight shadow-sm uppercase">
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-xs font-black normal-case ${result.tier.badgeClass}`}
                    >
                      {result.tier.title}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {result.tier.subtitle}
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-0.5 text-[11px] font-mono">
                    <span className="px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-200">
                      <strong className="text-pink-400">{result.sharedCount}</strong> Shared Oshis
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-200">
                      <strong className="text-amber-300">{result.mutualCrowns.length}</strong> Mutual
                      Top 10
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-400">
                      You {result.you.count}/50 • Friend {result.friend.count}/50
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Mutual Crowns ("Twin Oshis") */}
              <div className="relative z-10 p-4 rounded-2xl bg-slate-900/60 border border-amber-500/20 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
                    <Crown className="w-4 h-4 text-amber-400" />
                    <span>Mutual Crowns — &ldquo;Twin Oshis&rdquo;</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    Shared inside both Top 10s
                  </span>
                </div>

                {result.mutualCrowns.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    Not a single Top 10 collision — your carats and banner schedules are completely
                    safe from rivalry!
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                    {result.mutualCrowns.map((crown) => {
                      const name =
                        mode === 'jp'
                          ? crown.trainee.nameJp || crown.trainee.nameEn
                          : crown.trainee.nameEn;
                      return (
                        <div
                          key={crown.trainee.id}
                          className="p-2.5 rounded-2xl bg-slate-950/80 border border-amber-400/25 flex flex-col items-center text-center gap-2"
                        >
                          <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-md shrink-0">
                            <TraineePortrait
                              trainee={crown.trainee}
                              lookMode={portraitLook}
                              priority
                              alt={name}
                              emojiClassName="text-2xl"
                            />
                          </div>
                          <p className="text-[11px] font-black text-white truncate w-full">{name}</p>
                          <div className="flex items-center justify-center gap-1 text-[9px] font-mono font-bold w-full">
                            <span className="px-1.5 py-0.5 rounded-md bg-pink-500/20 border border-pink-400/35 text-pink-200">
                              You: #{crown.myRank}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/35 text-cyan-200">
                              Friend: #{crown.friendRank}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. Courtroom Hot Takes & 4. Archetype Clash Grid */}
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Courtroom Hot Takes */}
                <div className="lg:col-span-7 p-4 rounded-2xl bg-slate-900/60 border border-rose-500/20 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-rose-300">
                      <Gavel className="w-4 h-4 text-rose-400" />
                      <span>Courtroom Hot Takes</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      Biggest |Rank A − Rank B| gaps
                    </span>
                  </div>

                  {result.hotTakes.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">
                      {result.sharedCount === 0
                        ? 'No overlapping trainees to put on trial — two totally different rosters!'
                        : 'Order in the court! Every shared trainee sits at the exact same rank.'}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {result.hotTakes.map((take) => {
                        const name =
                          mode === 'jp'
                            ? take.trainee.nameJp || take.trainee.nameEn
                            : take.trainee.nameEn;
                        return (
                          <div
                            key={take.trainee.id}
                            className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 flex items-center gap-3"
                          >
                            <div className="w-11 h-11 rounded-xl overflow-hidden border border-rose-500/40 shrink-0">
                              <TraineePortrait
                                trainee={take.trainee}
                                lookMode={portraitLook}
                                priority
                                alt={name}
                                emojiClassName="text-lg"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-black text-white truncate">{name}</span>
                                <span className="px-2 py-0.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-mono font-black shrink-0">
                                  Δ {take.delta} Ranks
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                                {take.verdict}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Archetype & Style Clash */}
                <div className="lg:col-span-5 p-4 rounded-2xl bg-slate-900/60 border border-cyan-500/20 space-y-3 flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-cyan-300">
                    <Swords className="w-4 h-4 text-cyan-400" />
                    <span>Archetype &amp; Style Clash</span>
                  </div>

                  <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                    {/* You */}
                    <div className="p-3 rounded-2xl bg-gradient-to-r from-pink-950/50 to-slate-950/90 border border-pink-500/30 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-pink-300">
                          {youLabel}
                        </span>
                        {result.you.topOshi && (
                          <span className="text-[10px] font-mono text-slate-300 truncate">
                            #1 {mode === 'jp' ? result.you.topOshi.nameJp : result.you.topOshi.nameEn}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-black text-white leading-snug">
                        {result.you.archetype.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                        <span className="px-2 py-0.5 rounded-md bg-pink-500/15 border border-pink-500/30 text-pink-200">
                          Style: {result.you.dominantStyleLabel}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                          Dist: {result.you.dominantDistanceLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-950 border border-slate-700 text-[10px] font-black text-amber-300 tracking-widest">
                        VS
                      </span>
                    </div>

                    {/* Friend */}
                    <div className="p-3 rounded-2xl bg-gradient-to-r from-cyan-950/50 to-slate-950/90 border border-cyan-500/30 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                          {friendLabel}
                        </span>
                        {result.friend.topOshi && (
                          <span className="text-[10px] font-mono text-slate-300 truncate">
                            #1{' '}
                            {mode === 'jp'
                              ? result.friend.topOshi.nameJp
                              : result.friend.topOshi.nameEn}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-black text-white leading-snug">
                        {result.friend.archetype.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                        <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-200">
                          Style: {result.friend.dominantStyleLabel}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                          Dist: {result.friend.dominantDistanceLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Export Card Footer */}
              <div className="relative z-10 pt-2.5 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                <div className="flex items-center gap-2">
                  <AppLogo size="sm" />
                  <span className="font-bold text-slate-300">Umawife Analyzer</span>
                  <span>• Oshi Compatibility Sync</span>
                </div>
                <span className="inline-flex items-center gap-1 text-pink-300/80 font-medium">
                  <Sparkles className="w-3 h-3" />
                  <span>Ready for Discord Flexing</span>
                </span>
              </div>
            </div>
          ) : (
            /* =============================================================== */
            /* MODE 2 — 🔀 Side-by-Side Diff (#1–#50)                          */
            /* =============================================================== */
            <div data-testid="side-by-side-diff-view" className="space-y-4 animate-fadeIn">
              {/* Quick Filter Chips Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-900/70 border border-slate-800/90">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                    <Filter className="w-3 h-3" />
                    <span>Filter:</span>
                  </span>
                  {filterChips.map((chip) => {
                    const active = diffFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setDiffFilter(chip.id)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                          active
                            ? 'bg-pink-500/25 border-pink-400/55 text-white shadow-sm'
                            : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                        }`}
                      >
                        <span>{chip.label}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${
                            active ? 'bg-pink-400/30 text-pink-100' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {chip.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Badge Legend */}
                <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-mono">
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                    = EXACT
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200">
                    ▲ +N
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200">
                    ▼ -N
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-pink-500/20 border border-pink-400/40 text-pink-200">
                    + ONLY YOU
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/40 text-cyan-200">
                    + ONLY FRIEND
                  </span>
                </div>
              </div>

              {/* Column Header Row */}
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-2 text-[10px] font-black uppercase tracking-wider">
                <div className="text-pink-300 flex items-center justify-between">
                  <span>{youLabel}</span>
                  <span className="font-mono text-slate-400">{result.you.count}/50</span>
                </div>
                <div className="text-slate-400 text-center min-w-[44px] sm:min-w-[54px]">Rank</div>
                <div className="text-cyan-300 flex items-center justify-between">
                  <span>{friendLabel}</span>
                  <span className="font-mono text-slate-400">{result.friend.count}/50</span>
                </div>
              </div>

              {/* Rows Content */}
              {filteredDiffRows.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
                  No rank rows match this filter between both rosters.
                </div>
              ) : diffFilter === 'biggest-gaps' ? (
                <div className="space-y-2">
                  <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-rose-500/15 to-amber-500/15 border border-rose-400/30 flex items-center justify-between text-xs font-black text-rose-200">
                    <span>🔥 Biggest Rank Gaps (Sorted by Largest Δ)</span>
                    <span className="text-[10px] font-mono text-rose-100/80">
                      {filteredDiffRows.length} shifted rows
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {filteredDiffRows.map((row) => renderDiffRow(row, true))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {DIFF_TIERS.map((tier) => {
                    const tierRows = filteredDiffRows.filter((r) => r.tierId === tier.id);
                    if (tierRows.length === 0) return null;

                    return (
                      <section
                        key={tier.id}
                        aria-label={tier.label}
                        className="space-y-1.5"
                      >
                        <div
                          className={`px-3 py-2 rounded-xl bg-gradient-to-r border flex items-center justify-between ${tier.accentClass}`}
                        >
                          <span className="text-xs font-black tracking-tight">{tier.label}</span>
                          <span className="text-[10px] font-mono opacity-85">
                            {tier.shortLabel} • {tierRows.length}{' '}
                            {tierRows.length === 1 ? 'row' : 'rows'}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {tierRows.map((row) => renderDiffRow(row, false))}
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
    </ModalShell>
  );
};
