'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Calendar,
  Ruler,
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
} from 'lucide-react';
import { Trainee, PortraitLookMode } from '../../types/trainee';
import { TraineePortrait } from '../common/TraineePortrait';

interface OshiBioModalProps {
  trainee: Trainee | null;
  initialLook?: PortraitLookMode;
  onClose: () => void;
}

export const OshiBioModal: React.FC<OshiBioModalProps> = ({
  trainee,
  initialLook = 'race',
  onClose,
}) => {
  const [modalLook, setModalLook] = useState<PortraitLookMode>(initialLook);

  useEffect(() => {
    if (!trainee) return;
    setModalLook(trainee.casualImage ? initialLook : 'race');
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
  const bio = trainee.bio;
  const hasCasual = Boolean(trainee.casualImage);
  const activeLook: PortraitLookMode = hasCasual ? modalLook : 'race';

  const vaDisplay =
    bio?.voiceActor?.en && bio?.voiceActor?.jp
      ? `${bio.voiceActor.en} (${bio.voiceActor.jp})`
      : bio?.voiceActor?.en || bio?.voiceActor?.jp || 'TBA';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="oshi-bio-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] bg-[#0b101e] border border-slate-800/90 rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Two-Color Signature Gradient Header */}
        <div
          className="relative h-24 sm:h-28 shrink-0 px-4 sm:px-6 pt-3.5 flex items-start justify-between"
          style={{
            background: `linear-gradient(90deg, ${primary} 50%, ${secondary} 50%)`,
          }}
        >
          {/* Subtle bottom fade into modal body */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-[#0b101e]/95 pointer-events-none" />

          {/* Left: Status & Color Swatches */}
          <div className="relative z-10 flex flex-wrap items-center gap-1.5">
            {trainee.isPlayable ? (
              <>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/15 text-[10px] font-black text-amber-300 shadow-md">
                  <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                  <span>{trainee.baseRarity}★</span>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border text-[10px] font-black shadow-md ${
                    trainee.isReleasedGlobal
                      ? 'border-emerald-400/40 text-emerald-300'
                      : 'border-cyan-400/40 text-cyan-300'
                  }`}
                >
                  {trainee.isReleasedGlobal ? 'Global & JP' : 'JP Playable'}
                </span>
              </>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-slate-950/85 backdrop-blur-md border border-fuchsia-400/40 text-[10px] font-black text-fuchsia-300 shadow-md">
                Upcoming / NPC
              </span>
            )}

            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/15 text-[10px] font-mono text-slate-200 shadow-md">
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                style={{ backgroundColor: primary }}
              />
              <span>{primary}</span>
              <span className="text-slate-500">/</span>
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                style={{ backgroundColor: secondary }}
              />
              <span>{secondary}</span>
            </div>
          </div>

          {/* Right: Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bio modal"
            className="relative z-10 p-2 rounded-xl bg-slate-950/80 hover:bg-slate-900 text-slate-200 hover:text-white backdrop-blur-md border border-white/15 transition-all active:scale-90 shadow-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto custom-scrollbar px-4 sm:px-6 pb-6 -mt-12 relative z-10 space-y-5">
          {/* Portrait + Identity Hero Row */}
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 sm:gap-5">
            {/* Portrait Column with In-Modal Switcher */}
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden bg-slate-900 border-2 shadow-2xl"
                style={{ borderColor: primary }}
              >
                <TraineePortrait
                  trainee={trainee}
                  lookMode={activeLook}
                  alt={trainee.nameEn}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover object-top"
                  auraClassName="absolute inset-0 w-full h-full object-cover blur-md opacity-55 scale-125 pointer-events-none"
                  emojiClassName="text-5xl"
                />
              </div>

              {/* In-Modal Race Outfit | Casual Switcher */}
              {hasCasual ? (
                <div
                  className="inline-flex items-center bg-slate-950/90 p-0.5 rounded-xl border border-slate-800 shadow-inner"
                  role="group"
                  aria-label="Switch portrait look"
                >
                  <button
                    type="button"
                    onClick={() => setModalLook('race')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                      activeLook === 'race'
                        ? 'bg-pink-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Flag className="w-3 h-3" />
                    <span>Race Outfit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalLook('casual')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                      activeLook === 'casual'
                        ? 'bg-cyan-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Shirt className="w-3 h-3" />
                    <span>Casual</span>
                  </button>
                </div>
              ) : (
                <span className="text-[10px] font-mono text-slate-500 px-2.5 py-0.5 rounded-full bg-slate-950/80 border border-slate-800">
                  Profile Portrait
                </span>
              )}
            </div>

            {/* Name, JP Name, Tagline, VA */}
            <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5 pt-1 sm:pb-2">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span className="text-2xl select-none">{trainee.emoji}</span>
                <h2
                  id="oshi-bio-modal-title"
                  className="text-xl sm:text-2xl font-black text-white tracking-tight truncate"
                >
                  {trainee.nameEn}
                </h2>
              </div>

              {trainee.nameJp && (
                <p className="text-xs font-semibold text-slate-400">{trainee.nameJp}</p>
              )}

              {bio?.tagline && (
                <p
                  className="text-xs sm:text-sm font-bold italic leading-snug pt-0.5"
                  style={{ color: secondary === '#FFFFFF' ? '#f9a8d4' : secondary }}
                >
                  &ldquo;{bio.tagline}&rdquo;
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/90 border border-slate-800">
                  <Mic className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                  <span className="text-slate-400">CV:</span>
                  <strong className="text-white font-semibold">{vaDisplay}</strong>
                </span>

                {bio?.realHorse && (bio.realHorse.active || bio.realHorse.record) && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/90 border border-slate-800">
                    <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-slate-400">RL:</span>
                    <strong className="text-amber-200 font-mono text-[10px]">
                      {[bio.realHorse.active, bio.realHorse.record].filter(Boolean).join(' • ')}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Compact Profile Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Calendar className="w-3 h-3 text-rose-400" />
                <span>Birthday</span>
              </div>
              <p className="text-xs font-black text-white">
                {bio?.birthday || 'Unknown'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Ruler className="w-3 h-3 text-cyan-400" />
                <span>Height</span>
              </div>
              <p className="text-xs font-black text-white font-mono">
                {bio?.heightCm ? `${bio.heightCm} cm` : 'Unknown'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Heart className="w-3 h-3 text-pink-400" />
                <span>3-Sizes</span>
              </div>
              <p className="text-xs font-black text-pink-200 font-mono">
                {bio?.measurements || 'Secret'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Home className="w-3 h-3 text-emerald-400" />
                <span>Dormitory</span>
              </div>
              <p className="text-xs font-black text-white truncate" title={bio?.dormitory || 'Tracen Academy'}>
                {bio?.dormitory || 'Tracen Academy'}
              </p>
              {bio?.schoolDivision && (
                <p className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                  <GraduationCap className="w-2.5 h-2.5 shrink-0" />
                  <span>{bio.schoolDivision}</span>
                </p>
              )}
            </div>
          </div>

          {/* Intro Quote */}
          {bio?.introQuote && (
            <div
              className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 relative overflow-hidden"
              style={{ borderLeftWidth: '4px', borderLeftColor: primary }}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                <Quote className="w-3 h-3 text-amber-400" />
                <span>Self-Introduction</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed italic">
                &ldquo;{bio.introQuote}&rdquo;
              </p>
            </div>
          )}

          {/* Ears & Tail Quirks */}
          {(bio?.earsFact || bio?.tailFact) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {bio.earsFact && (
                <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    <Ear className="w-3.5 h-3.5" />
                    <span>Ears Quirk</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{bio.earsFact}</p>
                </div>
              )}

              {bio.tailFact && (
                <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-pink-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Tail Quirk</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{bio.tailFact}</p>
                </div>
              )}
            </div>
          )}

          {/* "Did You Know?" Tracen Secrets */}
          {bio?.secrets && bio.secrets.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-black text-amber-300 uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Tracen Secrets — &ldquo;Did You Know?&rdquo;</span>
              </div>
              <ul className="space-y-2">
                {bio.secrets.map((secret, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-2xl bg-gradient-to-r from-amber-500/5 via-slate-900/80 to-slate-950/80 border border-amber-500/20 text-xs text-slate-200 leading-relaxed flex items-start gap-2.5"
                  >
                    <span className="w-5 h-5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{secret}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
