'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Sparkles,
  Share2,
  Download,
  Image as ImageIcon,
  Zap,
  Undo2,
  ClipboardPaste,
  ClipboardCopy,
  Check,
  AlertCircle,
  Shuffle,
  Layers,
  Replace,
  HeartHandshake,
  Trash2,
} from 'lucide-react';
import { Trainee, PortraitLookMode, TerminologyMode } from '../../types/trainee';
import { OshiSlot } from '../../utils/calculator';
import {
  CURATED_PRESETS,
  PRESET_CATEGORIES,
  PresetCategory,
  PresetApplyMode,
  PresetDefinition,
  QUICK_AURA_COLORS,
  getPresetPreviewTrainees,
  resolvePresetTrainees,
  rankTraineesByColorHex,
  applyTraineesToSlots,
} from '../../data/presets';
import { parseRosterText } from '../../utils/rosterImporter';
import { TraineePortrait } from '../common/TraineePortrait';

interface PresetsViewProps {
  trainees: Trainee[];
  slots: OshiSlot[];
  mode?: TerminologyMode;
  portraitLook?: PortraitLookMode;
  onApplySlots: (nextSlots: OshiSlot[]) => void;
  onLoadPreset?: (presetId: string, mode?: PresetApplyMode) => void;
  onOpenExportCard: () => void;
  onShare: () => void;
  onExportCSV: () => void;
  copied: boolean;
  onTriggerUndo?: (label: string, previousSlots: OshiSlot[]) => void;
}

type CopyTextFormat = 'numbered' | 'tiered';

interface UndoToastState {
  label: string;
  previousSlots: OshiSlot[];
  createdAt: number;
}

const SAMPLE_IMPORT_TEXT = `1. Special Week
2. Golshi
3. Tokai Teio
4. オグリキャップ
5. Mejiro McQueen
6. Rice Shower
7. Agnes Tachyon
8. Mambo
9. Kitasan Black
10. Maruzensky`;

export function formatRosterAsText(
  slots: OshiSlot[],
  format: CopyTextFormat,
  mode: TerminologyMode = 'global'
): string {
  const filled = slots.filter((s): s is { rank: number; trainee: Trainee } => s.trainee !== null);
  if (filled.length === 0) return '';

  const getName = (t: Trainee) => (mode === 'jp' ? t.nameJp || t.nameEn : t.nameEn);

  if (format === 'numbered') {
    return filled.map((s) => `${s.rank}. ${getName(s.trainee)}`).join('\n');
  }

  const tiers = [
    { label: 'Tier 1 — Born for dem Oshis (#1–#5)', min: 1, max: 5 },
    { label: 'Tier 2 — Beloved Ones (#6–#15)', min: 6, max: 15 },
    { label: 'Tier 3 — Oshi Picks (#16–#30)', min: 16, max: 30 },
    { label: 'Tier 4 — Honorable Mentions (#31–#50)', min: 31, max: 50 },
  ];

  const blocks: string[] = [];
  for (const tier of tiers) {
    const items = filled.filter((s) => s.rank >= tier.min && s.rank <= tier.max);
    if (items.length === 0) continue;
    blocks.push(
      `${tier.label}:\n${items.map((s) => `  #${s.rank} ${getName(s.trainee)}`).join('\n')}`
    );
  }
  return blocks.join('\n\n');
}

export const PresetsView: React.FC<PresetsViewProps> = ({
  trainees,
  slots,
  mode = 'global',
  portraitLook = 'race',
  onApplySlots,
  onOpenExportCard,
  onShare,
  onExportCSV,
  copied,
  onTriggerUndo,
}) => {
  const [applyMode, setApplyMode] = useState<PresetApplyMode>('replace');
  const [activeCategory, setActiveCategory] = useState<PresetCategory | 'all'>('all');
  const [undoToast, setUndoToast] = useState<UndoToastState | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Interactive Color-Aura Picker state
  const [auraColorHex, setAuraColorHex] = useState<string>(QUICK_AURA_COLORS[0].hex);

  // Plain-text / TierMaker Importer + Copy My Roster Text state
  const [pasteText, setPasteText] = useState('');
  const [copyFormat, setCopyFormat] = useState<CopyTextFormat>('numbered');
  const [copiedRosterText, setCopiedRosterText] = useState(false);

  const filledCount = useMemo(
    () => slots.filter((s) => s.trainee !== null).length,
    [slots]
  );

  // Live 5-portrait preview for Color-Aura Matched 50 based on selected hex
  const liveColorAuraPreview = useMemo(
    () => rankTraineesByColorHex(auraColorHex, trainees, 5),
    [auraColorHex, trainees]
  );

  // Cache deterministic 5-portrait previews for every other preset card
  const presetPreviews = useMemo(() => {
    const map: Record<string, { portraits: Trainee[]; count: number }> = {};
    for (const preset of CURATED_PRESETS) {
      const resolved = preset.resolve(trainees);
      map[preset.id] = {
        portraits: getPresetPreviewTrainees(preset, trainees),
        count: resolved.trainees.length,
      };
    }
    return map;
  }, [trainees]);

  const importPreview = useMemo(
    () => parseRosterText(pasteText, trainees),
    [pasteText, trainees]
  );

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const triggerUndoToast = (label: string, previousSlots: OshiSlot[]) => {
    if (onTriggerUndo) {
      onTriggerUndo(label, previousSlots);
      return;
    }
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoToast({ label, previousSlots, createdAt: Date.now() });
    undoTimerRef.current = setTimeout(() => {
      setUndoToast(null);
    }, 5000);
  };

  const handleUndo = () => {
    if (!undoToast) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    onApplySlots(undoToast.previousSlots);
    setUndoToast(null);
  };

  const handleApplyPreset = (preset: PresetDefinition) => {
    const snapshot = slots.map((s) => ({ ...s }));
    const resolved = resolvePresetTrainees(
      preset.id,
      trainees,
      preset.id === 'color-aura' ? auraColorHex : undefined
    );
    const nextSlots = applyTraineesToSlots(slots, resolved.trainees, applyMode);
    onApplySlots(nextSlots);

    const modeTag = applyMode === 'fill-empty' ? 'filled empty slots with' : 'loaded';
    const extra = resolved.metaLabel && preset.id === 'color-aura' ? ` (${resolved.metaLabel})` : '';
    triggerUndoToast(`${modeTag} "${preset.title}"${extra}`, snapshot);
  };

  const handleRandomizeAuraColor = (e: React.MouseEvent) => {
    e.stopPropagation();
    const randomHex = `#${Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, '0')
      .toUpperCase()}`;
    setAuraColorHex(randomHex);
  };

  const handleApplyImportedText = () => {
    if (importPreview.matched.length === 0) return;
    const snapshot = slots.map((s) => ({ ...s }));
    const incoming = importPreview.matched.map((m) => m.trainee);
    const nextSlots = applyTraineesToSlots(slots, incoming, applyMode);
    onApplySlots(nextSlots);

    const modeTag = applyMode === 'fill-empty' ? 'appended' : 'imported';
    triggerUndoToast(
      `${modeTag} ${incoming.length} matched Oshi${incoming.length === 1 ? '' : 's'} from pasted list`,
      snapshot
    );
  };

  const handleCopyMyRosterText = async () => {
    const formatted = formatRosterAsText(slots, copyFormat, mode);
    if (!formatted) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formatted);
      }
      setCopiedRosterText(true);
      setTimeout(() => setCopiedRosterText(false), 2200);
    } catch {
      setCopiedRosterText(true);
      setTimeout(() => setCopiedRosterText(false), 2200);
    }
  };

  const visibleCategories =
    activeCategory === 'all'
      ? PRESET_CATEGORIES
      : PRESET_CATEGORIES.filter((c) => c.id === activeCategory);

  return (
    <div className="space-y-7 animate-fadeIn select-none relative">
      {/* 5-Second Floating Undo Toast Banner */}
      {undoToast && (
        <div
          role="status"
          aria-live="polite"
          data-export-theme="dark"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-[#0b1224]/95 backdrop-blur-xl border border-emerald-400/45 shadow-[0_20px_60px_rgba(0,0,0,0.8)] overflow-hidden animate-fadeIn text-slate-100"
        >
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <p className="text-xs text-slate-100 font-semibold truncate">
                Roster updated — {undoToast.label}.
              </p>
            </div>
            <button
              type="button"
              onClick={handleUndo}
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 transition-all active:scale-95 shrink-0 cursor-pointer shadow-sm"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
          </div>
          {/* 5-second shrinking progress bar */}
          <div className="h-1 w-full bg-slate-800 overflow-hidden">
            <div
              key={undoToast.createdAt}
              className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-400 origin-left"
              style={{ animation: 'undoCountdown 5s linear forwards' }}
            />
          </div>
          <style>{`
            @keyframes undoCountdown {
              from { transform: scaleX(1); }
              to { transform: scaleX(0); }
            }
          `}</style>
        </div>
      )}

      {/* ================================================================= */}
      {/* 1. CURATED & DYNAMIC PRESET BROWSER + SAFE APPLY CONTROLS         */}
      {/* ================================================================= */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[#0e1424]/90 border border-slate-800/90 shadow-xl space-y-5">
        {/* Header + Safe Apply Mode Segmented Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-400 font-black text-sm sm:text-base tracking-tight">
              <Zap className="w-4 h-4 fill-amber-400" />
              <span>Curated &amp; Dynamic Preset Packs</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-mono text-amber-300">
                {CURATED_PRESETS.length} Packs
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Jump-start your Top 50 with Anime factions, RL racing eras, Tracen Academy packs, or
              color-synced shuffles — every apply has a 5-second Undo safety net.
            </p>
          </div>

          {/* Safe Apply Mode Toggle */}
          <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Mode:
              </span>
              <div
                className="inline-flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800"
                role="group"
                aria-label="Preset apply mode"
              >
                <button
                  type="button"
                  onClick={() => setApplyMode('replace')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    applyMode === 'replace'
                      ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Replace className="w-3 h-3" />
                  <span>Replace Full Roster</span>
                </button>
                <button
                  type="button"
                  onClick={() => setApplyMode('fill-empty')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    applyMode === 'fill-empty'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span>Fill Empty Slots Only</span>
                </button>
              </div>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">
              {applyMode === 'fill-empty'
                ? `Keeps your current ${filledCount} Oshi${filledCount === 1 ? '' : 's'} & fills remaining ${50 - filledCount} slots`
                : `Replaces all 50 slots (currently ${filledCount}/50 assigned)`}
            </span>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1"
          role="tablist"
          aria-label="Preset categories"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              activeCategory === 'all'
                ? 'bg-pink-600 text-white shadow-sm'
                : 'bg-slate-950/80 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            All Categories ({CURATED_PRESETS.length})
          </button>
          {PRESET_CATEGORIES.map((cat) => {
            const count = CURATED_PRESETS.filter((p) => p.category === cat.id).length;
            const selected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  selected
                    ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-md shadow-pink-600/20'
                    : 'bg-slate-950/80 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Categorized Preset Grids */}
        <div className="space-y-6">
          {visibleCategories.map((category) => {
            const presets = CURATED_PRESETS.filter((p) => p.category === category.id);
            return (
              <div key={category.id} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg border text-[10px] font-black uppercase tracking-wider ${category.badgeClass}`}
                    >
                      {category.label}
                    </span>
                    <span className="text-[11px] text-slate-400">{category.subtitle}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {presets.map((preset) => {
                    const isColorAura = preset.id === 'color-aura';
                    const preview = presetPreviews[preset.id];
                    const portraits = isColorAura
                      ? liveColorAuraPreview
                      : preview?.portraits || [];

                    return (
                      <div
                        key={preset.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleApplyPreset(preset)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleApplyPreset(preset);
                          }
                        }}
                        aria-label={preset.title}
                        className={`group relative overflow-hidden p-4 rounded-2xl bg-[#090e1c] border border-slate-800/90 ${preset.borderHover} text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl flex flex-col justify-between gap-3.5 cursor-pointer`}
                      >
                        {/* Subtle ambient corner wash */}
                        <div
                          className={`absolute inset-0 bg-gradient-to-br ${preset.accentGradient} opacity-45 group-hover:opacity-80 transition-opacity pointer-events-none`}
                          style={
                            isColorAura
                              ? {
                                  background: `radial-gradient(circle at 85% 15%, ${auraColorHex}33, transparent 70%)`,
                                }
                              : undefined
                          }
                        />

                        <div className="relative z-10 space-y-2.5">
                          {/* Top Row: 5 Overlapping Circular Portraits + Subtle Tag */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center -space-x-2.5">
                              {portraits.slice(0, 5).map((t, idx) => (
                                <div
                                  key={`${preset.id}-${t.id}`}
                                  style={{ zIndex: 10 - idx }}
                                  className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-[#090e1c] bg-slate-900 shadow-md transition-transform duration-200 group-hover:scale-105"
                                  title={t.nameEn}
                                >
                                  <TraineePortrait
                                    trainee={t}
                                    lookMode={portraitLook}
                                    alt={t.nameEn}
                                    emojiClassName="text-sm"
                                  />
                                </div>
                              ))}
                            </div>

                            <span
                              className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold whitespace-nowrap ${preset.tagClass}`}
                            >
                              {isColorAura ? auraColorHex.toUpperCase() : preset.tag}
                            </span>
                          </div>

                          {/* Title & Description */}
                          <div>
                            <h4 className="text-sm font-black text-white group-hover:text-pink-200 transition-colors flex items-center gap-1.5">
                              {preset.isDynamicShuffle && (
                                <Shuffle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              )}
                              <span className="truncate">{preset.title}</span>
                            </h4>
                            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed line-clamp-2">
                              {preset.description}
                            </p>
                          </div>

                          {/* Interactive Color Picker + 8 Quick-Pick Aura Dots + Randomizer */}
                          {isColorAura && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="p-2 rounded-xl bg-slate-950/80 border border-slate-800/90 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-1.5">
                                <label
                                  title="Pick custom signature aura color"
                                  className="relative w-6 h-6 rounded-lg overflow-hidden border border-white/30 shadow-sm cursor-pointer shrink-0"
                                  style={{ backgroundColor: auraColorHex }}
                                >
                                  <input
                                    type="color"
                                    aria-label="Pick custom aura color"
                                    value={auraColorHex}
                                    onChange={(e) => setAuraColorHex(e.target.value.toUpperCase())}
                                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                                  />
                                </label>
                                <div className="flex items-center gap-1">
                                  {QUICK_AURA_COLORS.map((swatch) => {
                                    const active =
                                      auraColorHex.toUpperCase() === swatch.hex.toUpperCase();
                                    return (
                                      <button
                                        key={swatch.hex}
                                        type="button"
                                        title={swatch.name}
                                        aria-label={`Select ${swatch.name} aura`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setAuraColorHex(swatch.hex);
                                        }}
                                        style={{ backgroundColor: swatch.hex }}
                                        className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                                          active
                                            ? 'ring-2 ring-white scale-110'
                                            : 'ring-1 ring-white/25 hover:scale-110'
                                        }`}
                                      />
                                    );
                                  })}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={handleRandomizeAuraColor}
                                title="Randomize aura color"
                                aria-label="Randomize aura color"
                                className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs transition-transform active:scale-90 cursor-pointer"
                              >
                                🎲
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Footer Action Hint */}
                        <div className="relative z-10 pt-2 border-t border-slate-800/70 flex items-center justify-between text-[10px] font-mono">
                          <span className="text-slate-400">
                            {preview?.count || 0} trainees ready
                          </span>
                          <span className="font-bold text-pink-300 group-hover:text-pink-200 flex items-center gap-1">
                            <span>
                              {applyMode === 'fill-empty'
                                ? 'Fill Empty Slots →'
                                : isColorAura
                                ? 'Apply Aura 50 →'
                                : preset.isDynamicShuffle
                                ? 'Roll Shuffle →'
                                : 'Apply Pack →'}
                            </span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================================================================= */}
      {/* 2. PLAIN-TEXT / TIERMAKER LIST IMPORTER + COPY TEXT ROSTER        */}
      {/* ================================================================= */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[#0e1424]/90 border border-slate-800/90 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-cyan-300 font-black text-sm sm:text-base tracking-tight">
              <ClipboardPaste className="w-4 h-4" />
              <span>Paste Text Roster (Plain-Text / TierMaker Importer)</span>
            </div>
            <p className="text-xs text-slate-400">
              Paste a numbered list, newline roster, or TierMaker rows — supports English names,
              Japanese names (スペシャルウィーク), and fandom nicknames like{' '}
              <code className="text-cyan-300 bg-slate-950 px-1.5 py-0.5 rounded">Golshi</code> or{' '}
              <code className="text-cyan-300 bg-slate-950 px-1.5 py-0.5 rounded">Mambo</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Numbered | Tiered Format Toggle + Copy My Roster Text */}
            <div
              className="inline-flex items-center bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-[11px]"
              role="group"
              aria-label="Roster copy text format"
            >
              <button
                type="button"
                onClick={() => setCopyFormat('numbered')}
                className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  copyFormat === 'numbered'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Numbered
              </button>
              <button
                type="button"
                onClick={() => setCopyFormat('tiered')}
                className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  copyFormat === 'tiered'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Tiered
              </button>
            </div>

            <button
              type="button"
              disabled={filledCount === 0}
              onClick={handleCopyMyRosterText}
              className="px-3 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 disabled:opacity-40 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {copiedRosterText ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span className="text-emerald-200">✓ Copied!</span>
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-3.5 h-3.5" />
                  <span>📋 Copy My Roster Text</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setPasteText(SAMPLE_IMPORT_TEXT)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
            >
              Load Sample List
            </button>

            {pasteText && (
              <button
                type="button"
                onClick={() => setPasteText('')}
                className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Input Textarea */}
          <div className="lg:col-span-6 space-y-2.5">
            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              rows={8}
              aria-label="Paste trainee names list"
              placeholder={
                'Paste your Top 50 list here, e.g.:\n1. Special Week\n2. Gold Ship\n3. トウカイテイオー\nS: Oguri Cap, Tamamo Cross, Super Creek'
              }
              className="w-full rounded-2xl bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none p-3.5 text-xs font-mono text-slate-100 placeholder-slate-500 leading-relaxed resize-y custom-scrollbar"
            />
            <button
              type="button"
              disabled={importPreview.matched.length === 0}
              onClick={handleApplyImportedText}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white text-xs font-black shadow-lg shadow-cyan-600/20 transition-all flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {importPreview.matched.length > 0
                  ? applyMode === 'fill-empty'
                    ? `Fill Empty Slots with ${importPreview.matched.length} Matched Oshi${importPreview.matched.length === 1 ? '' : 's'}`
                    : `Import ${importPreview.matched.length} Matched Oshi${importPreview.matched.length === 1 ? '' : 's'} to Top 50`
                  : 'Paste Names to Preview Matches'}
              </span>
            </button>
          </div>

          {/* Live Match Preview */}
          <div className="lg:col-span-6 p-4 rounded-2xl bg-slate-950/90 border border-slate-800/90 flex flex-col justify-between space-y-3 min-h-[210px]">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-300">
                  Live Match Preview
                </span>
                <div className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold">
                    {importPreview.matched.length} Matched
                  </span>
                  {importPreview.duplicates.length > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                      {importPreview.duplicates.length} Dupes
                    </span>
                  )}
                  {importPreview.unmatched.length > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold">
                      {importPreview.unmatched.length} Unmatched
                    </span>
                  )}
                </div>
              </div>

              {importPreview.totalLines === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500 space-y-1">
                  <p className="font-semibold text-slate-400">Waiting for your roster text…</p>
                  <p className="text-[11px]">
                    Supports numbered ranks, comma-separated TierMaker rows, EN, JP &amp; aliases.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-52 overflow-y-auto custom-scrollbar pr-1">
                  {importPreview.matched.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {importPreview.matched.map((item, idx) => (
                        <div
                          key={item.trainee.id}
                          className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px]"
                        >
                          <span className="text-[9px] font-mono font-black text-pink-400 pl-1">
                            #{idx + 1}
                          </span>
                          <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 border border-white/15">
                            <TraineePortrait
                              trainee={item.trainee}
                              lookMode={portraitLook}
                              alt={item.trainee.nameEn}
                              emojiClassName="text-[10px]"
                            />
                          </div>
                          <span className="font-bold text-white truncate max-w-[130px]">
                            {item.trainee.nameEn}
                          </span>
                          {item.matchType !== 'exact' && (
                            <span className="px-1 py-0.2 rounded bg-cyan-500/15 text-cyan-300 text-[8px] font-mono uppercase">
                              {item.matchType}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {importPreview.unmatched.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Unrecognized Lines (Skipped)</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {importPreview.unmatched.map((bad, idx) => (
                          <span
                            key={`${bad}-${idx}`}
                            className="px-2 py-0.5 rounded-md bg-slate-950/80 border border-amber-500/25 text-[10px] font-mono text-amber-200"
                          >
                            {bad}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <p className="text-[10px] text-slate-500 pt-2 border-t border-slate-800/70">
              Respects active apply mode (
              {applyMode === 'fill-empty' ? 'Fill Empty Slots Only' : 'Replace Full Roster'}) • Max
              50 slots.
            </p>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 3. EXPORT, SHARE & COMPATIBILITY SUITE                            */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 1. Visual Card Export & Friend Compatibility */}
        <div className="p-6 rounded-3xl bg-slate-900/70 border border-slate-800/80 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-pink-400 font-bold text-sm">
              <ImageIcon className="w-4 h-4" />
              <span>Export Card &amp; Friend Sync</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Generate a high-res PNG showcase card of your Top 5, or paste a friend&apos;s roster
              link inside to run an Oshi Compatibility Sync!
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenExportCard}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs font-bold shadow-lg shadow-pink-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <HeartHandshake className="w-4 h-4" />
            <span>Open Export &amp; Compare</span>
          </button>
        </div>

        {/* 2. Shareable URL */}
        <div className="p-6 rounded-3xl bg-slate-900/70 border border-slate-800/80 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
              <Share2 className="w-4 h-4" />
              <span>Shareable URL</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Generate a compressed URL string encoding your entire 50-trainee roster to send to
              friends for instant comparison.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onShare()}
            className="w-full py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>{copied ? 'Copied to Clipboard!' : 'Copy Shareable Link'}</span>
          </button>
        </div>

        {/* 3. CSV Spreadsheet Backup */}
        <div className="p-6 rounded-3xl bg-slate-900/70 border border-slate-800/80 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <Download className="w-4 h-4" />
              <span>CSV Export &amp; Backup</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Download your Top 50 rankings formatted with all raw aptitude grades for spreadsheet
              archiving.
            </p>
          </div>
          <button
            type="button"
            onClick={onExportCSV}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download .CSV File</span>
          </button>
        </div>
      </div>
    </div>
  );
};