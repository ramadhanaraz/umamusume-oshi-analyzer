'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import {
  X,
  Download,
  Sparkles,
  Check,
  Crown,
  Ruler,
  Heart,
  Footprints,
  Scale,
  Home,
  History,
  Award,
  Monitor,
  Smartphone,
  Copy,
} from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../types/trainee';
import { OshiSlot, AnalysisResult } from '../../utils/calculator';
import { buildOshiWrapped } from '../../utils/wrappedAnalyzer';
import { TraineePortrait } from '../common/TraineePortrait';
import { AppLogo } from '../AppLogo';
import { ModalShell } from './ModalShell';

interface OshiWrappedModalProps {
  isOpen: boolean;
  onClose: () => void;
  slots: OshiSlot[];
  analysis: AnalysisResult;
  mode?: TerminologyMode;
  portraitLook?: PortraitLookMode;
}

type WrappedFormat = 'landscape' | 'story';

export const OshiWrappedModal: React.FC<OshiWrappedModalProps> = ({
  isOpen,
  onClose,
  slots,
  analysis,
  mode = 'global',
  portraitLook = 'race',
}) => {
  const exportRef = useRef<HTMLDivElement>(null);
  const [format, setFormat] = useState<WrappedFormat>('landscape');
  const [isExporting, setIsExporting] = useState(false);
  const [exportedOnce, setExportedOnce] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const wrapped = useMemo(
    () => buildOshiWrapped(slots, analysis, mode),
    [slots, analysis, mode]
  );

  useEffect(() => {
    if (!isOpen) return;
    setExportedOnce(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const getName = (t: Trainee) => (mode === 'jp' ? t.nameJp || t.nameEn : t.nameEn);
  const crowned = wrapped.crownedOshi;
  const crownedPrimary = crowned?.colors?.primary || '#EC4899';
  const crownedSecondary = crowned?.colors?.secondary || '#6366F1';

  const handleCopyHex = async (hex: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(hex);
      }
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex((prev) => (prev === hex ? null : prev)), 1600);
    } catch {
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex((prev) => (prev === hex ? null : prev)), 1600);
    }
  };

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
      link.download = `umawife-oshi-wrapped-${format}-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
      setExportedOnce(true);
      setTimeout(() => setExportedOnce(false), 2600);
    } catch (err) {
      console.error('Failed to export Oshi Wrapped PNG:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const isStory = format === 'story';

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="oshi-wrapped-modal-title"
      backdropClassName="bg-slate-950/70 light:bg-slate-900/40 backdrop-blur-sm p-2.5 sm:p-4 select-none"
      panelClassName="relative w-full max-w-5xl bg-[#070b16]/95 light:bg-white/95 backdrop-blur-2xl border border-white/15 light:border-slate-200 rounded-3xl overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_28px_90px_rgba(0,0,0,0.85)] light:shadow-2xl flex flex-col max-h-[95vh] my-auto text-slate-100 light:text-slate-900"
    >
      {/* Top Modal Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 border-b border-white/10 light:border-slate-200 bg-white/[0.03] light:bg-slate-50/90 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500/25 via-pink-500/25 to-cyan-500/25 light:from-amber-100 light:via-pink-100 light:to-cyan-100 border border-pink-400/40 light:border-pink-200 flex items-center justify-center text-amber-300 light:text-pink-600">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2
              id="oshi-wrapped-modal-title"
              className="text-sm sm:text-base font-black text-white light:text-slate-900 tracking-tight"
            >
              My Oshi Wrapped
            </h2>
            <p className="text-[11px] text-slate-400 light:text-slate-600">
              Your Top {wrapped.rankedCount} aura, extremes, era affinity &amp; collector stamp
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Landscape (900x540) vs Vertical Story (540x900) Toggle */}
          <div
            className="inline-flex items-center bg-slate-900 light:bg-slate-100 p-1 rounded-xl border border-white/10 light:border-slate-200 text-[11px]"
            role="group"
            aria-label="Wrapped card layout format"
          >
            <button
              type="button"
              onClick={() => setFormat('landscape')}
              data-keep-white={format === 'landscape' ? 'true' : undefined}
              className={`relative px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                format === 'landscape'
                  ? 'text-white'
                  : 'text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900'
              }`}
            >
              {format === 'landscape' && (
                <motion.span
                  layoutId="wrappedFormatPill"
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-pink-600 shadow-sm"
                />
              )}
              <Monitor className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">Discord (900×540)</span>
            </button>
            <button
              type="button"
              onClick={() => setFormat('story')}
              data-keep-white={format === 'story' ? 'true' : undefined}
              className={`relative px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                format === 'story'
                  ? 'text-white'
                  : 'text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900'
              }`}
            >
              {format === 'story' && (
                <motion.span
                  layoutId="wrappedFormatPill"
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-cyan-600 shadow-sm"
                />
              )}
              <Smartphone className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">Story (540×900)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isExporting}
            data-keep-white="true"
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-pink-500 to-fuchsia-500 hover:from-amber-400 hover:to-fuchsia-400 text-white text-xs font-black flex items-center gap-1.5 shadow-lg shadow-pink-500/25 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {exportedOnce ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-200" />
                <span>Saved PNG!</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>{isExporting ? 'Rendering...' : 'Download Wrapped PNG'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Oshi Wrapped modal"
            className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] light:bg-white light:hover:bg-slate-100 border border-white/10 light:border-slate-200 text-slate-200 hover:text-white light:text-slate-600 light:hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Preview Canvas */}
      <div className="p-4 sm:p-5 overflow-auto custom-scrollbar flex justify-center items-start bg-[#040711] light:bg-[#eef2f7]">
          <div
            ref={exportRef}
            data-export-theme="dark"
            data-testid="oshi-wrapped-canvas"
            data-format={format}
            style={{
              width: isStory ? '540px' : '900px',
              minHeight: isStory ? '900px' : '540px',
            }}
            className="relative shrink-0 rounded-3xl bg-[#070b16] border border-white/15 p-5 text-white overflow-hidden flex flex-col justify-between gap-3.5 shadow-2xl"
          >
            {/* Multi-Stop Ambient Aura Backdrop */}
            <div
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{ background: wrapped.auraPalette.gradientCss }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(7,11,22,0.15), rgba(7,11,22,0.88) 72%, rgba(7,11,22,0.97) 100%)',
              }}
            />

            {/* Header Row: Title + Signature Aura Palette Strip */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <AppLogo size="sm" />
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 block leading-none">
                    ✨ Tracen Fandom Recap • Top {wrapped.rankedCount}
                  </span>
                  <h3 className="text-lg font-black tracking-tight text-white leading-tight">
                    {wrapped.auraPalette.paletteTitle}
                  </h3>
                </div>
              </div>

              {/* 5 Dual-Color Aura Swatches */}
              <div className="flex items-center gap-1.5">
                {wrapped.auraPalette.swatches.map((sw) => (
                  <button
                    key={`${sw.rank}-${sw.traineeId}`}
                    type="button"
                    onClick={() => handleCopyHex(sw.primary)}
                    title={`#${sw.rank} ${sw.name}: ${sw.primary} / ${sw.secondary} (click to copy)`}
                    className="flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-xl bg-slate-950/75 border border-white/15 hover:border-white/40 transition-all cursor-pointer"
                  >
                    <span
                      className="w-7 h-3 rounded-full border border-white/30"
                      style={{
                        background: `linear-gradient(90deg, ${sw.primary} 50%, ${sw.secondary} 50%)`,
                      }}
                    />
                    <span className="text-[8px] font-mono font-bold text-slate-200 flex items-center gap-0.5">
                      {copiedHex === sw.primary ? (
                        <span className="text-emerald-300">Copied</span>
                      ) : (
                        <>
                          <span>{sw.primary}</span>
                          <Copy className="w-2 h-2 opacity-60" />
                        </>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Main Bento Body — Adapts Cleanly Between Landscape (900x540) and Story (540x900) */}
            <div
              className={`relative z-10 grid gap-3 flex-1 ${
                isStory ? 'grid-cols-1' : 'grid-cols-12'
              }`}
            >
              {/* COLUMN A: #1 Crowned Oshi Spotlight + Trainer Stamp */}
              <div className={`${isStory ? '' : 'col-span-5'} flex flex-col gap-3`}>
                {/* #1 Crowned Oshi Spotlight */}
                {crowned && (
                  <div
                    className="p-3.5 rounded-2xl bg-slate-950/75 backdrop-blur-md relative overflow-hidden flex-1 flex flex-col justify-between gap-2.5"
                    style={{
                      border: `2px solid ${crownedPrimary}`,
                      boxShadow: `0 0 28px -8px ${crownedPrimary}99, inset 0 0 20px -10px ${crownedSecondary}88`,
                    }}
                  >
                    <div
                      className="absolute -top-10 -right-10 w-36 h-36 rounded-full blur-2xl opacity-35 pointer-events-none"
                      style={{
                        background: `radial-gradient(circle, ${crownedPrimary}, ${crownedSecondary})`,
                      }}
                    />
                    <div className="relative z-10 flex items-center gap-3">
                      <div
                        className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 border-2 shadow-xl"
                        style={{ borderColor: crownedSecondary }}
                      >
                        <TraineePortrait
                          trainee={crowned}
                          lookMode={portraitLook}
                          priority
                          themeIntensity="rich"
                          alt={getName(crowned)}
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover object-top"
                          emojiClassName="text-4xl"
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 text-[9px] font-black uppercase tracking-wider">
                          <Crown className="w-2.5 h-2.5" />
                          <span>#1 Crowned Oshi</span>
                        </span>
                        <h4 className="text-base font-black text-white truncate">
                          {getName(crowned)}
                        </h4>
                        <p className="text-[10px] font-mono text-slate-300">
                          {crownedPrimary} · {crownedSecondary}
                        </p>
                      </div>
                    </div>

                    {crowned.bio?.introQuote && (
                      <p className="relative z-10 text-[11px] text-slate-200/95 italic leading-snug line-clamp-3 pl-2.5 border-l-2 border-white/30">
                        &ldquo;{crowned.bio.introQuote}&rdquo;
                      </p>
                    )}
                  </div>
                )}

                {/* Trainer Fandom Stamp */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900/90 via-slate-950/90 to-pink-950/40 border border-pink-400/35 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-pink-500/20 border border-pink-400/40 text-pink-200 text-[9px] font-black tracking-wider">
                      <Award className="w-3 h-3" />
                      <span>{wrapped.trainerStamp.badge}</span>
                    </span>
                    <span className="text-[9px] font-mono text-slate-400">
                      3★:{wrapped.trainerStamp.rarityBreakdown.star3} · 1-2★:
                      {wrapped.trainerStamp.rarityBreakdown.star1 +
                        wrapped.trainerStamp.rarityBreakdown.star2}
                    </span>
                  </div>
                  <p className="text-sm font-black text-white leading-tight">
                    {wrapped.trainerStamp.title}
                  </p>
                  <p className="text-[10px] text-slate-300 leading-snug">
                    {wrapped.trainerStamp.subtitle}
                  </p>
                </div>
              </div>

              {/* COLUMN B: Physical & Profile Extremes Bento + Era & Dormitory Tug-of-War */}
              <div className={`${isStory ? '' : 'col-span-7'} flex flex-col gap-3`}>
                {/* Physical & Profile Extremes 2x2 Bento */}
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Height Extremes */}
                  <div className="p-3 rounded-2xl bg-slate-950/75 border border-white/12 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-300">
                      <Ruler className="w-3 h-3" />
                      <span>Height Extremes</span>
                    </div>
                    <div className="space-y-1 text-[11px]">
                      {wrapped.extremes.shortest && (
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-slate-300 truncate">
                            Smol: <strong className="text-white">{getName(wrapped.extremes.shortest.trainee)}</strong>
                          </span>
                          <span className="font-mono font-black text-cyan-200 shrink-0">
                            {wrapped.extremes.shortest.heightCm}cm
                          </span>
                        </div>
                      )}
                      {wrapped.extremes.tallest && (
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-slate-300 truncate">
                            Tall: <strong className="text-white">{getName(wrapped.extremes.tallest.trainee)}</strong>
                          </span>
                          <span className="font-mono font-black text-amber-200 shrink-0">
                            {wrapped.extremes.tallest.heightCm}cm
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3-Sizes Extremes */}
                  <div className="p-3 rounded-2xl bg-slate-950/75 border border-white/12 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-pink-300">
                      <Heart className="w-3 h-3" />
                      <span>3-Sizes Span</span>
                    </div>
                    <div className="space-y-1 text-[10px]">
                      {wrapped.extremes.smallest3Sizes ? (
                        <>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-slate-200 font-bold truncate">
                              {getName(wrapped.extremes.smallest3Sizes.trainee)}
                            </span>
                            <span className="font-mono text-pink-200 shrink-0">
                              {wrapped.extremes.smallest3Sizes.measurements}
                            </span>
                          </div>
                          {wrapped.extremes.largest3Sizes && (
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-slate-200 font-bold truncate">
                                {getName(wrapped.extremes.largest3Sizes.trainee)}
                              </span>
                              <span className="font-mono text-rose-200 shrink-0">
                                {wrapped.extremes.largest3Sizes.measurements}
                              </span>
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-slate-400 italic">No 3-sizes data in roster</p>
                      )}
                    </div>
                  </div>

                  {/* Tracen Shoe Cabinet */}
                  <div className="p-3 rounded-2xl bg-slate-950/75 border border-white/12 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-violet-300">
                        <Footprints className="w-3 h-3" />
                        <span>Tracen Shoe Cabinet</span>
                      </span>
                      {wrapped.extremes.shoeCabinet.asymmetricalCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-md bg-violet-500/25 border border-violet-400/45 text-violet-200 text-[8px] font-mono font-black shrink-0">
                          L ≠ R ×{wrapped.extremes.shoeCabinet.asymmetricalCount}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 text-[10px]">
                      {wrapped.extremes.shoeCabinet.smallest && (
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-slate-300 truncate">
                            {getName(wrapped.extremes.shoeCabinet.smallest.trainee)}
                          </span>
                          <span className="font-mono font-bold text-violet-200 shrink-0">
                            {wrapped.extremes.shoeCabinet.smallest.parsed.displayLabel}
                          </span>
                        </div>
                      )}
                      {wrapped.extremes.shoeCabinet.largest && (
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-slate-300 truncate">
                            {getName(wrapped.extremes.shoeCabinet.largest.trainee)}
                          </span>
                          <span className="font-mono font-bold text-amber-200 shrink-0">
                            {wrapped.extremes.shoeCabinet.largest.parsed.displayLabel}
                          </span>
                        </div>
                      )}
                      {wrapped.extremes.shoeCabinet.asymmetricalSamples.length > 0 && (
                        <p className="text-[9px] text-violet-200/85 truncate pt-0.5">
                          Asymmetrical fit:{' '}
                          {wrapped.extremes.shoeCabinet.asymmetricalSamples
                            .map((t) => getName(t))
                            .join(', ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Funniest Weight Note (Top 15) */}
                  <div className="p-3 rounded-2xl bg-slate-950/75 border border-white/12 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                      <Scale className="w-3 h-3" />
                      <span>Top 15 Weight Lore</span>
                    </div>
                    {wrapped.extremes.funniestWeightNote ? (
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-white truncate">
                          #{wrapped.extremes.funniestWeightNote.rank}{' '}
                          {getName(wrapped.extremes.funniestWeightNote.trainee)}
                        </p>
                        <p className="text-[10px] text-amber-200/95 italic leading-snug line-clamp-2">
                          &ldquo;{wrapped.extremes.funniestWeightNote.weightNote}&rdquo;
                        </p>
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-400 italic">Top secret scales</p>
                    )}
                  </div>
                </div>

                {/* Racing Era & Dormitory Tug-of-War */}
                <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-white/12 space-y-3 flex-1 flex flex-col justify-center">
                  {/* Racing Era Affinity */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="flex items-center gap-1 font-black uppercase tracking-wider text-amber-300">
                        <History className="w-3 h-3" />
                        <span>Racing Era Affinity</span>
                      </span>
                      <span className="font-bold text-slate-200">
                        {wrapped.eraAffinity.dominantEraLabel}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-900 border border-white/10">
                      <div
                        style={{ width: `${wrapped.eraAffinity.golden90s.pct}%` }}
                        className="bg-amber-400 h-full"
                        title={`80s–90s Golden Gen: ${wrapped.eraAffinity.golden90s.pct}%`}
                      />
                      <div
                        style={{ width: `${wrapped.eraAffinity.heisei2000s.pct}%` }}
                        className="bg-indigo-400 h-full"
                        title={`2000s Heisei Legends: ${wrapped.eraAffinity.heisei2000s.pct}%`}
                      />
                      <div
                        style={{ width: `${wrapped.eraAffinity.reiwa2010s.pct}%` }}
                        className="bg-fuchsia-400 h-full"
                        title={`2010s+ Reiwa Aces: ${wrapped.eraAffinity.reiwa2010s.pct}%`}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] font-mono text-slate-300">
                      <span className="text-amber-200">
                        80s–90s Golden: {wrapped.eraAffinity.golden90s.pct}% ({wrapped.eraAffinity.golden90s.count})
                      </span>
                      <span className="text-indigo-200">
                        2000s Heisei: {wrapped.eraAffinity.heisei2000s.pct}% ({wrapped.eraAffinity.heisei2000s.count})
                      </span>
                      <span className="text-fuchsia-200">
                        2010s+ Reiwa: {wrapped.eraAffinity.reiwa2010s.pct}% ({wrapped.eraAffinity.reiwa2010s.count})
                      </span>
                    </div>
                  </div>

                  {/* Dormitory Tug-of-War */}
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="flex items-center gap-1 font-black uppercase tracking-wider text-emerald-300">
                        <Home className="w-3 h-3" />
                        <span>Dormitory Tug-of-War</span>
                      </span>
                      <span className="font-bold text-slate-200">
                        {wrapped.dormitoryShare.dominantDormLabel}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-900 border border-white/10">
                      <div
                        style={{ width: `${wrapped.dormitoryShare.ritto.pct}%` }}
                        className="bg-emerald-400 h-full"
                        title={`Ritto Dormitory: ${wrapped.dormitoryShare.ritto.pct}%`}
                      />
                      <div
                        style={{ width: `${wrapped.dormitoryShare.miho.pct}%` }}
                        className="bg-cyan-400 h-full"
                        title={`Miho Dormitory: ${wrapped.dormitoryShare.miho.pct}%`}
                      />
                      <div
                        style={{ width: `${wrapped.dormitoryShare.offCampus.pct}%` }}
                        className="bg-rose-400 h-full"
                        title={`Off-Campus: ${wrapped.dormitoryShare.offCampus.pct}%`}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] font-mono text-slate-300">
                      <span className="text-emerald-200">
                        Ritto: {wrapped.dormitoryShare.ritto.pct}% ({wrapped.dormitoryShare.ritto.count})
                      </span>
                      <span className="text-cyan-200">
                        Miho: {wrapped.dormitoryShare.miho.pct}% ({wrapped.dormitoryShare.miho.count})
                      </span>
                      <span className="text-rose-200">
                        Off-Campus: {wrapped.dormitoryShare.offCampus.pct}% ({wrapped.dormitoryShare.offCampus.count})
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="relative z-10 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[10px] text-slate-400">
              <span className="font-bold text-slate-200">
                Umawife Analyzer • Oshi Wrapped ({format === 'story' ? '540×900 Story' : '900×540 Discord'})
              </span>
              <span className="font-mono text-pink-300">
                Top {wrapped.rankedCount} Oshis • {analysis.archetype.title}
              </span>
            </div>
          </div>
        </div>
    </ModalShell>
  );
};
