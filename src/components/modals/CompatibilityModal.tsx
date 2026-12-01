'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
} from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../types/trainee';
import { OshiSlot } from '../../utils/calculator';
import { compareRosters } from '../../utils/rosterComparison';
import { TraineePortrait } from '../common/TraineePortrait';
import { AppLogo } from '../AppLogo';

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

export const CompatibilityModal: React.FC<CompatibilityModalProps> = ({
  isOpen,
  onClose,
  mySlots,
  friendSlots,
  trainees,
  mode = 'global',
  portraitLook = 'race',
  youLabel = 'Your Stable',
  friendLabel = "Friend's Stable",
}) => {
  const exportRef = useRef<HTMLDivElement>(null);
  const [animatedScore, setAnimatedScore] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportedOnce, setExportedOnce] = useState(false);

  const result = useMemo(
    () => compareRosters(mySlots, friendSlots, trainees, mode),
    [mySlots, friendSlots, trainees, mode]
  );

  // Smooth count-up animation for the weighted compatibility score
  useEffect(() => {
    if (!isOpen) return;
    setExportedOnce(false);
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

  if (!isOpen) return null;

  const displayScore = isExporting ? result.score : animatedScore;
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - displayScore / 100);

  const handleDownloadPng = async () => {
    if (!exportRef.current) return;
    try {
      setIsExporting(true);
      // Wait a tick so the card settles at exact final score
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

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5 animate-fadeIn overflow-y-auto select-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="compatibility-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-[#070b16]/95 backdrop-blur-2xl border border-white/15 rounded-3xl overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_28px_90px_rgba(0,0,0,0.8)] flex flex-col max-h-[94vh] my-auto animate-scaleIn"
      >
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-white/[0.03] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500/25 to-fuchsia-500/25 border border-pink-400/40 flex items-center justify-center text-pink-300">
              <HeartHandshake className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="compatibility-modal-title"
                className="text-sm sm:text-base font-black text-white tracking-tight"
              >
                Oshi Compatibility Sync
              </h2>
              <p className="text-[11px] text-slate-400">
                Weighted Top 50 overlap, Twin Oshis &amp; Courtroom Hot Takes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting}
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

            <button
              type="button"
              onClick={onClose}
              aria-label="Close compatibility modal"
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body Containing the Exportable Discord Card */}
        <div className="p-3 sm:p-5 overflow-y-auto custom-scrollbar">
          <div
            ref={exportRef}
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
                      ? 'No overlapping trainees to put on trial — two totally different stables!'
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
        </div>
      </div>
    </div>
  );
};
