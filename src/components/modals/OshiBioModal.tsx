'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Calendar,
  Ruler,
  Scale,
  Home,
  Mic,
  Quote,
  Flag,
  Shirt,
  Star,
  GraduationCap,
  Trophy,
  Ear,
  Heart,
  Palette,
  Copy,
  Check,
  Globe,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Trainee, PortraitLookMode } from '../../types/trainee';
import { getTraineeCategory, parseRaceRecord } from '../../utils/traineeHelpers';
import {
  getUmaBioGlassStyle,
  hexToRgba,
  getReadableAccentTextColor,
} from '../../utils/colorHelpers';
import { TraineePortrait } from '../common/TraineePortrait';
import { ScratchSecretCard } from '../common/ScratchSecretCard';

interface OshiBioModalProps {
  trainee: Trainee | null;
  initialLook?: PortraitLookMode;
  onClose: () => void;
}

function formatReleaseDate(iso?: string | null): string {
  if (!iso || !iso.trim()) return '';
  const parts = iso.trim().split('-');
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts.map((p) => parseInt(p, 10));
  if (isNaN(y) || isNaN(m) || isNaN(d)) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = months[m - 1];
  return monthLabel ? `${monthLabel} ${d}, ${y}` : iso;
}

export const OshiBioModal: React.FC<OshiBioModalProps> = ({
  trainee,
  initialLook = 'race',
  onClose,
}) => {
  const [modalLook, setModalLook] = useState<PortraitLookMode>(initialLook);
  const [copiedHex, setCopiedHex] = useState<'primary' | 'secondary' | null>(null);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<number, boolean>>({});
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    if (!trainee) return;
    setModalLook(trainee.casualImage ? initialLook : 'race');
    setRevealedSecrets({});
    setCopiedHex(null);
    setIsScrolled(false);
  }, [trainee, initialLook]);

  useEffect(() => {
    if (!trainee) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [trainee, onClose]);

  if (!trainee) return null;

  const primary = trainee.colors?.primary || '#EC4899';
  const secondary = trainee.colors?.secondary || '#6366F1';
  const taglineColor = getReadableAccentTextColor(secondary, primary);
  const bio = trainee.bio;
  const category = getTraineeCategory(trainee);
  const isHuman = category === 'human';
  const hasCasual = Boolean(trainee.casualImage);
  const activeLook: PortraitLookMode = hasCasual ? modalLook : 'race';

  const vaDisplay =
    bio?.voiceActor?.en && bio?.voiceActor?.jp
      ? `${bio.voiceActor.en} (${bio.voiceActor.jp})`
      : bio?.voiceActor?.en || bio?.voiceActor?.jp || 'TBA';

  const jpDateFormatted = formatReleaseDate(trainee.release?.jpDate);
  const globalDateFormatted = formatReleaseDate(trainee.release?.globalDate);
  const globalEstimatedFormatted = formatReleaseDate(trainee.release?.globalEstimatedDate);

  const jpReleaseLabel =
    jpDateFormatted ||
    (category === 'upcoming'
      ? 'TBA / Upcoming'
      : category === 'npc'
      ? 'Story NPC'
      : category === 'human'
      ? 'Staff / Human'
      : 'TBA');

  const globalReleaseLabel =
    globalDateFormatted ||
    (globalEstimatedFormatted
      ? `Est. ${globalEstimatedFormatted}`
      : category === 'playable'
      ? 'JP Exclusive'
      : category === 'upcoming'
      ? 'TBA / Upcoming'
      : category === 'npc'
      ? 'Story NPC'
      : 'Staff / Human');

  const parsedRecord = parseRaceRecord(bio?.realHorse?.record);
  const hasRealHorse =
    !isHuman && Boolean(bio?.realHorse && (bio.realHorse.active || bio.realHorse.record));

  const secretsCount = bio?.secrets?.length || 0;
  const allSecretsRevealed =
    secretsCount > 0 &&
    Array.from({ length: secretsCount }, (_, i) => i).every((i) => revealedSecrets[i]);

  const handleCopyHex = async (hex: string, slot: 'primary' | 'secondary') => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(hex);
      }
      setCopiedHex(slot);
      setTimeout(() => {
        setCopiedHex((prev) => (prev === slot ? null : prev));
      }, 1800);
    } catch {
      setCopiedHex(slot);
      setTimeout(() => {
        setCopiedHex((prev) => (prev === slot ? null : prev));
      }, 1800);
    }
  };

  const handleToggleRevealAll = () => {
    if (allSecretsRevealed) {
      setRevealedSecrets({});
    } else {
      const next: Record<number, boolean> = {};
      for (let i = 0; i < secretsCount; i++) {
        next[i] = true;
      }
      setRevealedSecrets(next);
    }
  };

  const scrollMaskStyle: React.CSSProperties = isScrolled
    ? {
        maskImage: 'linear-gradient(to bottom, transparent 0%, black 34px, black 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 34px, black 100%)',
      }
    : {};

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="oshi-bio-modal-title"
    >
      {/* Full-Fledged Two-Color Frosted Glassmorphic Bio Modal (luminance-guarded) */}
      <div
        className="w-full max-w-2xl max-h-[90vh] backdrop-blur-2xl border border-white/20 rounded-3xl shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_28px_90px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col animate-scaleIn relative"
        style={getUmaBioGlassStyle(primary, secondary)}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Seamless Floating Top Bar (No Hard Split Banner) */}
        <div className="relative z-20 shrink-0 px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-2">
          {/* Left: Status Badges */}
          <div className="flex flex-wrap items-center gap-1.5">
            {category === 'playable' ? (
              <>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/45 backdrop-blur-md border border-white/20 text-[10px] font-black text-amber-300 shadow-sm">
                  <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                  <span>{trainee.baseRarity}★</span>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full bg-slate-950/45 backdrop-blur-md border text-[10px] font-black shadow-sm ${
                    trainee.isReleasedGlobal
                      ? 'border-emerald-400/45 text-emerald-300'
                      : 'border-cyan-400/45 text-cyan-300'
                  }`}
                >
                  {trainee.isReleasedGlobal ? 'Global & JP' : 'JP Playable'}
                </span>
              </>
            ) : category === 'upcoming' ? (
              <span className="px-2.5 py-1 rounded-full bg-slate-950/45 backdrop-blur-md border border-fuchsia-400/45 text-[10px] font-black text-fuchsia-300 shadow-sm">
                Upcoming Uma
              </span>
            ) : category === 'human' ? (
              <span className="px-2.5 py-1 rounded-full bg-slate-950/45 backdrop-blur-md border border-sky-400/45 text-[10px] font-black text-sky-300 shadow-sm">
                Staff / Human
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-slate-950/45 backdrop-blur-md border border-violet-400/45 text-[10px] font-black text-violet-300 shadow-sm">
                Story NPC Rival
              </span>
            )}
          </div>

          {/* Right: Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bio modal"
            className="p-2 rounded-xl bg-slate-950/40 hover:bg-white/[0.16] text-slate-200 hover:text-white backdrop-blur-md border border-white/15 transition-all active:scale-90 shadow-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content with Gradual Top Fade Mask when Scrolled */}
        <div
          onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 6)}
          style={scrollMaskStyle}
          className="overflow-y-auto custom-scrollbar px-4 sm:px-6 pt-2 pb-6 relative z-10 space-y-5"
        >
          {/* Portrait + Identity Hero Row */}
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 sm:gap-5">
            {/* Portrait Column with In-Modal Switcher */}
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden shadow-2xl border-2"
                style={{ borderColor: hexToRgba(primary, 0.7) }}
              >
                <TraineePortrait
                  trainee={trainee}
                  lookMode={activeLook}
                  themeIntensity="rich"
                  alt={trainee.nameEn}
                  className="w-full h-full rounded-[inherit]"
                  imgClassName="w-full h-full object-cover object-top drop-shadow-[0_2px_6px_rgba(0,0,0,0.3)]"
                  emojiClassName="text-5xl"
                />
              </div>

              {/* In-Modal Race Outfit | Casual Switcher */}
              {hasCasual ? (
                <div
                  className="inline-flex items-center bg-slate-950/55 backdrop-blur-md p-0.5 rounded-xl border border-white/15 shadow-inner"
                  role="group"
                  aria-label="Switch portrait look"
                >
                  <button
                    type="button"
                    onClick={() => setModalLook('race')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                      activeLook === 'race'
                        ? 'bg-pink-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Flag className="w-3 h-3" />
                    <span>Race Outfit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalLook('casual')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                      activeLook === 'casual'
                        ? 'bg-cyan-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Shirt className="w-3 h-3" />
                    <span>Casual</span>
                  </button>
                </div>
              ) : (
                <span className="text-[10px] font-mono text-slate-300/80 px-2.5 py-0.5 rounded-full bg-slate-950/40 border border-white/15">
                  {isHuman ? 'Staff Portrait' : category === 'playable' ? 'Race Portrait' : 'Profile Portrait'}
                </span>
              )}
            </div>

            {/* Name, JP Name, Tagline, VA */}
            <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5 pt-1 sm:pb-2">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span className="text-2xl select-none">{trainee.emoji}</span>
                <h2
                  id="oshi-bio-modal-title"
                  className="text-xl sm:text-2xl font-black text-white tracking-tight truncate drop-shadow-sm"
                >
                  {trainee.nameEn}
                </h2>
              </div>

              {trainee.nameJp && (
                <p className="text-xs font-semibold text-slate-300/80">{trainee.nameJp}</p>
              )}

              {bio?.tagline && (
                <p
                  className="text-xs sm:text-sm font-bold italic leading-snug pt-0.5"
                  style={{ color: taglineColor }}
                >
                  &ldquo;{bio.tagline}&rdquo;
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1 text-[11px] text-slate-200">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/40 backdrop-blur-md border border-white/15">
                  <Mic className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                  <span className="text-slate-300">CV:</span>
                  <strong className="text-white font-semibold">{vaDisplay}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* 1. Vitals & Server Release Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300/80">
                <Calendar className="w-3 h-3 text-rose-400" />
                <span>Birthday</span>
              </div>
              <p className="text-xs font-black text-white">
                {bio?.birthday || 'Unknown'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300/80">
                <Ruler className="w-3 h-3 text-cyan-400" />
                <span>Height</span>
              </div>
              <p className="text-xs font-black text-white font-mono">
                {bio?.heightCm ? `${bio.heightCm} cm` : 'Unknown'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300/80">
                <Scale className="w-3 h-3 text-amber-400" />
                <span>Weight</span>
              </div>
              <p
                className="text-xs font-black text-amber-200 leading-snug line-clamp-2"
                title={bio?.weightNote || 'Secret'}
              >
                {bio?.weightNote || 'Secret'}
              </p>
            </div>

            {!isHuman && bio?.measurements && (
              <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300/80">
                  <Heart className="w-3 h-3 text-pink-400" />
                  <span>3-Sizes</span>
                </div>
                <p className="text-xs font-black text-pink-200 font-mono">
                  {bio.measurements}
                </p>
              </div>
            )}

            <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300/80">
                <Home className="w-3 h-3 text-emerald-400" />
                <span>{isHuman ? 'Affiliation' : 'Dormitory & Division'}</span>
              </div>
              <p className="text-xs font-black text-white truncate" title={bio?.dormitory || 'Tracen Academy'}>
                {bio?.dormitory || 'Tracen Academy'}
              </p>
              {bio?.schoolDivision && (
                <p className="text-[10px] text-slate-300/80 flex items-center gap-1 truncate">
                  <GraduationCap className="w-2.5 h-2.5 shrink-0" />
                  <span>{bio.schoolDivision}</span>
                </p>
              )}
            </div>

            <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300/80">
                <Globe className="w-3 h-3 text-indigo-400" />
                <span>Server Release</span>
              </div>
              <div className="space-y-0.5 text-[11px]">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-300/80 font-semibold">JP:</span>
                  <span className="font-mono font-bold text-cyan-200 truncate">{jpReleaseLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-300/80 font-semibold">Global:</span>
                  <span
                    className={`font-mono font-bold truncate ${
                      globalDateFormatted
                        ? 'text-emerald-300'
                        : globalEstimatedFormatted
                        ? 'text-amber-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {globalReleaseLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Signature Theme Colors Card */}
          <div className="p-4 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-200">
                <Palette className="w-3.5 h-3.5 text-pink-400" />
                <span>Signature Theme Colors</span>
              </div>
              <span className="text-[10px] text-slate-300/70">Click swatch to copy hex</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Primary Swatch */}
              <button
                type="button"
                onClick={() => handleCopyHex(primary, 'primary')}
                className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.10] border border-white/12 hover:border-white/25 transition-all text-left group cursor-pointer"
                aria-label={`Copy primary color ${primary}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl border border-white/30 shadow-md shrink-0"
                    style={{ backgroundColor: primary }}
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-slate-300/80 block">
                      Primary
                    </span>
                    <span className="text-xs font-mono font-black text-white">
                      {primary.toUpperCase()}
                    </span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/60 border border-white/12 text-[10px] font-bold text-slate-200 group-hover:text-white shrink-0">
                  {copiedHex === 'primary' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-300">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-slate-300" />
                      <span>Copy</span>
                    </>
                  )}
                </span>
              </button>

              {/* Secondary Swatch */}
              <button
                type="button"
                onClick={() => handleCopyHex(secondary, 'secondary')}
                className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.10] border border-white/12 hover:border-white/25 transition-all text-left group cursor-pointer"
                aria-label={`Copy secondary color ${secondary}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl border border-white/30 shadow-md shrink-0"
                    style={{ backgroundColor: secondary }}
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-slate-300/80 block">
                      Secondary
                    </span>
                    <span className="text-xs font-mono font-black text-white">
                      {secondary.toUpperCase()}
                    </span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/60 border border-white/12 text-[10px] font-bold text-slate-200 group-hover:text-white shrink-0">
                  {copiedHex === 'secondary' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-300">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-slate-300" />
                      <span>Copy</span>
                    </>
                  )}
                </span>
              </button>
            </div>

            {/* Smooth Two-Tone Gradient Bar */}
            <div
              className="h-2.5 w-full rounded-full border border-white/20 shadow-inner"
              style={{
                background: `linear-gradient(90deg, ${primary} 0%, ${secondary} 100%)`,
              }}
            />
          </div>

          {/* 3. Real-Life Thoroughbred Heritage Panel */}
          {hasRealHorse && (
            <div className="p-4 rounded-2xl bg-amber-500/[0.06] backdrop-blur-md border border-amber-400/25 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span>Real-Life Thoroughbred Heritage</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  {bio?.realHorse?.active && (
                    <span className="px-2 py-0.5 rounded-lg bg-slate-950/50 border border-white/12 font-mono font-bold text-slate-100">
                      Active: <span className="text-amber-200">{bio.realHorse.active}</span>
                    </span>
                  )}
                  {parsedRecord && (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/35 font-mono font-bold text-amber-200">
                      {parsedRecord.totalStarts} Starts
                    </span>
                  )}
                </div>
              </div>

              {parsedRecord ? (
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-amber-400/15 border border-amber-400/35">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300 block">
                      1st Place
                    </span>
                    <span className="text-base font-mono font-black text-amber-200">
                      {parsedRecord.first}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-white/[0.08] border border-white/20">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-200 block">
                      2nd Place
                    </span>
                    <span className="text-base font-mono font-black text-white">
                      {parsedRecord.second}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-700/20 border border-amber-500/35">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300 block">
                      3rd Place
                    </span>
                    <span className="text-base font-mono font-black text-amber-200">
                      {parsedRecord.third}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-white/[0.04] border border-white/10">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-300/80 block">
                      Unplaced
                    </span>
                    <span className="text-base font-mono font-black text-slate-200">
                      {parsedRecord.unplaced}
                    </span>
                  </div>
                </div>
              ) : bio?.realHorse?.record ? (
                <p className="text-xs font-mono font-bold text-amber-200">
                  Career Record: {bio.realHorse.record}
                </p>
              ) : null}
            </div>
          )}

          {/* Intro Quote */}
          {bio?.introQuote && (
            <div
              className="p-4 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 relative overflow-hidden"
              style={{ borderLeftWidth: '4px', borderLeftColor: primary }}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300/80 mb-1.5">
                <Quote className="w-3 h-3 text-amber-400" />
                <span>Self-Introduction</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-100 leading-relaxed italic">
                &ldquo;{bio.introQuote}&rdquo;
              </p>
            </div>
          )}

          {/* Ears & Tail Quirks */}
          {!isHuman && (bio?.earsFact || bio?.tailFact) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {bio.earsFact && (
                <div className="p-3.5 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    <Ear className="w-3.5 h-3.5" />
                    <span>Ears Quirk</span>
                  </div>
                  <p className="text-xs text-slate-100 leading-relaxed">{bio.earsFact}</p>
                </div>
              )}

              {bio.tailFact && (
                <div className="p-3.5 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-pink-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Tail Quirk</span>
                  </div>
                  <p className="text-xs text-slate-100 leading-relaxed">{bio.tailFact}</p>
                </div>
              )}
            </div>
          )}

          {/* 4. Interactive Scratch-to-Reveal Tracen Secrets */}
          {bio?.secrets && bio.secrets.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black text-amber-300 uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Tracen Secrets — &ldquo;Did You Know?&rdquo;</span>
                </div>

                <button
                  type="button"
                  onClick={handleToggleRevealAll}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-amber-400/35 text-[10px] font-bold text-amber-200 hover:text-amber-100 transition-colors cursor-pointer shrink-0"
                >
                  {allSecretsRevealed ? (
                    <>
                      <EyeOff className="w-3 h-3" />
                      <span>Hide All</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3" />
                      <span>Reveal All</span>
                    </>
                  )}
                </button>
              </div>

              <ul className="space-y-2">
                {bio.secrets.map((secret, idx) => (
                  <ScratchSecretCard
                    key={`${trainee.id}-secret-${idx}`}
                    index={idx}
                    secret={secret}
                    isRevealed={Boolean(revealedSecrets[idx])}
                    onReveal={() =>
                      setRevealedSecrets((prev) => ({
                        ...prev,
                        [idx]: true,
                      }))
                    }
                    primaryColor={primary}
                    secondaryColor={secondary}
                  />
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
