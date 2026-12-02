'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
  ChevronLeft,
  ChevronRight,
  SkipForward,
  RotateCcw,
  Dna,
  Lock,
  Palette,
  Stamp,
  Layers,
  Columns,
} from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../types/trainee';
import { OshiSlot, AnalysisResult } from '../../utils/calculator';
import {
  buildOshiWrapped,
  AptitudeSpecialtyKey,
  ShoeEntry,
} from '../../utils/wrappedAnalyzer';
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
type LockerTab = 'height' | 'threeSizes' | 'shoes' | 'weight';
type HeightBracketKey = 'short' | 'midfield' | 'tall';
type ThreeSizesBracketKey = 'petite' | 'midfield' | 'grand';
type EraFilterKey = 'all' | '80s–90s' | '2000s' | '2010s+';

const SLIDE_META = [
  { id: 'dna', shortLabel: '1. DNA', title: 'Racing & Aptitude DNA' },
  { id: 'campus', shortLabel: '2. Campus', title: 'Tracen Campus & Locker Room' },
  { id: 'timeline', shortLabel: '3. Timeline', title: 'Chronological IRL Racing Timeline' },
  { id: 'aura', shortLabel: '4. #1 Reveal', title: 'Chromatic Aura Mixer & #1 Reveal' },
  { id: 'stamp', shortLabel: '5. Stamp', title: 'Fandom Collector Stamp Press' },
] as const;

const SPECIALTY_KEYS: AptitudeSpecialtyKey[] = [
  'Front',
  'Pace',
  'Late',
  'End',
  'Sprint',
  'Mile',
  'Medium',
  'Long',
  'Turf',
  'Dirt',
];

const SPECIALTY_JP_LABELS: Record<AptitudeSpecialtyKey, string> = {
  Front: '逃げ (Front)',
  Pace: '先行 (Pace)',
  Late: '差し (Late)',
  End: '追込 (End)',
  Sprint: '短距離 (Sprint)',
  Mile: 'マイル (Mile)',
  Medium: '中距離 (Medium)',
  Long: '長距離 (Long)',
  Turf: '芝 (Turf)',
  Dirt: 'ダート (Dirt)',
};

/**
 * Computes exact parametric Umamusume SVG silhouette geometry from Bust, Waist, and Hip (cm).
 */
export function buildParametricUmaSvg(bust: number, waist: number, hip: number) {
  const cx = 70;
  const halfBust = 13.5 + Math.max(0, bust - 64) * 0.56;
  const halfWaist = 9 + Math.max(0, waist - 45) * 0.48;
  const halfHip = 14.5 + Math.max(0, hip - 65) * 0.56;
  const halfShoulder = halfBust * 0.85 + 2.2;
  const halfSkirtHem = halfHip + 6;

  const bustY = 66;
  const waistY = 90;
  const hipY = 114;
  const hemY = 136;

  // Standing figure silhouette (ears + hair + sailor blazer + pleated skirt + legs)
  const silhouettePath = [
    // Right-facing sweep from crown around shoulders, bust, waist, hip, skirt, legs, left side
    `M ${cx} 22`,
    // Right head/cheek & shoulder
    `C ${cx + 12} 22, ${cx + 14} 38, ${cx + 5} 43`,
    `L ${cx + halfShoulder} 48`,
    // Outer arm & bust contour
    `C ${cx + halfBust + 2} 55, ${cx + halfBust} 61, ${cx + halfBust} ${bustY}`,
    // Taper to waist pinch
    `C ${cx + halfBust * 0.94} 75, ${cx + halfWaist} 83, ${cx + halfWaist} ${waistY}`,
    // Flare over hips into pleated skirt
    `C ${cx + halfWaist} 98, ${cx + halfHip} 106, ${cx + halfHip} ${hipY}`,
    `L ${cx + halfSkirtHem} ${hemY}`,
    `L ${cx + 10.5} ${hemY}`,
    // Right leg & Tracen boot
    `L ${cx + 9.5} 166 L ${cx + 2.5} 166 L ${cx + 2} ${hemY}`,
    `L ${cx - 2} ${hemY}`,
    // Left leg & Tracen boot
    `L ${cx - 2.5} 166 L ${cx - 9.5} 166 L ${cx - 10.5} ${hemY}`,
    `L ${cx - halfSkirtHem} ${hemY}`,
    // Left hip, waist, bust, shoulder
    `L ${cx - halfHip} ${hipY}`,
    `C ${cx - halfHip} 106, ${cx - halfWaist} 98, ${cx - halfWaist} ${waistY}`,
    `C ${cx - halfWaist} 83, ${cx - halfBust * 0.94} 75, ${cx - halfBust} ${bustY}`,
    `C ${cx - halfBust} 61, ${cx - halfBust - 2} 55, ${cx - halfShoulder} 48`,
    `L ${cx - 5} 43`,
    `C ${cx - 14} 38, ${cx - 12} 22, ${cx} 22 Z`,
  ].join(' ');

  // Twin pointed horse ears + sweeping tail
  const earsAndTailPath = [
    // Left horse ear
    `M ${cx - 8} 25 L ${cx - 13.5} 5 L ${cx - 2.5} 21 Z`,
    // Right horse ear
    `M ${cx + 8} 25 L ${cx + 13.5} 5 L ${cx + 2.5} 21 Z`,
    // Sweeping horse tail
    `M ${cx + halfWaist * 0.7} 98 C ${cx + halfHip + 14} 104, ${cx + halfSkirtHem + 16} 126, ${cx + halfSkirtHem + 8} 148 C ${cx + halfSkirtHem + 5} 134, ${cx + halfHip + 7} 118, ${cx + halfWaist * 0.6} 106 Z`,
  ].join(' ');

  // Signature right ear-cover ribbon
  const earRibbonPath = `M ${cx + 11} 12 L ${cx + 18} 9 L ${cx + 15.5} 16 L ${cx + 19} 19 L ${cx + 11.5} 17 Z`;

  return {
    cx,
    bustY,
    waistY,
    hipY,
    hemY,
    halfBust,
    halfWaist,
    halfHip,
    silhouettePath,
    earsAndTailPath,
    earRibbonPath,
  };
}

/**
 * Full-body vector silhouette for Height Lineup (feet planted at y = 0, ear tips at y = -200).
 */
function UmaFullBodyStandingSvg({
  primaryColor,
  secondaryColor,
}: {
  primaryColor: string;
  secondaryColor: string;
}) {
  return (
    <g>
      {/* Flowing back hair */}
      <path
        d="M -14 -168 C -23 -154, -24 -128, -17 -114 L 17 -114 C 24 -128, 23 -154, 14 -168 Z"
        fill={primaryColor}
        fillOpacity={0.28}
        stroke={primaryColor}
        strokeWidth={1.5}
      />
      {/* Sweeping horse tail */}
      <path
        d="M 7 -104 C 22 -98, 29 -72, 24 -44 C 20 -58, 17 -78, 8 -92 Z"
        fill={primaryColor}
        fillOpacity={0.5}
        stroke={primaryColor}
        strokeWidth={1.6}
      />
      {/* Twin pointed horse ears */}
      <path
        d="M -9 -176 L -15 -200 L -3 -180 Z M 9 -176 L 15 -200 L 3 -180 Z"
        fill={primaryColor}
        fillOpacity={0.62}
        stroke={primaryColor}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Signature ear-cover ribbon on right ear */}
      <path
        d="M 11.5 -191 L 19 -195 L 16 -187 L 20 -183 L 11 -185 Z"
        fill={secondaryColor}
        stroke={primaryColor}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      {/* Head + Sailor Blazer + Pleated Skirt + Legs planted at y=0 */}
      <path
        d="M 0 -180
           C 11 -180, 12.5 -162, 4.5 -157
           L 17 -151
           C 21 -140, 20 -122, 14 -116
           L 11 -110
           L 22 -72
           L 10.5 -72
           L 9.5 0
           L 2.5 0
           L 1.8 -72
           L -1.8 -72
           L -2.5 0
           L -9.5 0
           L -10.5 -72
           L -22 -72
           L -11 -110
           L -14 -116
           C -20 -122, -21 -140, -17 -151
           L -4.5 -157
           C -12.5 -162, -11 -180, 0 -180 Z"
        fill={primaryColor}
        fillOpacity={0.36}
        stroke={primaryColor}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* Tracen Sailor Collar + Chest Ribbon */}
      <path
        d="M -9 -153 L 0 -139 L 9 -153 M -4 -140 L 4 -140 L 0 -132 Z"
        fill={secondaryColor}
        fillOpacity={0.85}
        stroke={primaryColor}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      {/* Pleat accents on skirt */}
      <path
        d="M -11 -102 L -15 -73 M -4 -102 L -5 -73 M 4 -102 L 5 -73 M 11 -102 L 15 -73"
        stroke={primaryColor}
        strokeOpacity={0.65}
        strokeWidth={1}
      />
    </g>
  );
}

/**
 * Vectorized Left or Right shoe sole / footprint silhouette (toe at y = -100, heel at y = 0).
 */
function UmaFootprintSvg({
  side,
  fillColor,
  strokeColor,
}: {
  side: 'left' | 'right';
  fillColor: string;
  strokeColor: string;
}) {
  const scaleX = side === 'left' ? 1 : -1;
  return (
    <g transform={`scale(${scaleX}, 1)`}>
      {/* Main sole forefoot + arch + heel */}
      <path
        d="M -2 -100
           C 11 -100, 17 -86, 15 -68
           C 13 -54, 9 -44, 10 -31
           C 11 -16, 12 -3, 0 0
           C -11 0, -13 -14, -10 -30
           C -7 -45, -13 -56, -15 -71
           C -16 -87, -11 -100, -2 -100 Z"
        fill={fillColor}
        fillOpacity={0.32}
        stroke={strokeColor}
        strokeWidth={1.8}
      />
      {/* Arch & horseshoe cleat ring accent */}
      <path
        d="M -7 -76 C -2 -82, 5 -82, 9 -75"
        fill="none"
        stroke={strokeColor}
        strokeOpacity={0.7}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <ellipse
        cx={0}
        cy={-16}
        rx={6.5}
        ry={10}
        fill={fillColor}
        fillOpacity={0.22}
        stroke={strokeColor}
        strokeOpacity={0.55}
        strokeWidth={1.1}
      />
      <text
        x={0}
        y={-52}
        textAnchor="middle"
        transform={side === 'right' ? 'scale(-1, 1)' : undefined}
        className="text-[11px] font-black"
        fill={strokeColor}
      >
        {side === 'left' ? 'L' : 'R'}
      </text>
    </g>
  );
}

export const OshiWrappedModal: React.FC<OshiWrappedModalProps> = ({
  isOpen,
  onClose,
  slots,
  analysis,
  mode = 'global',
  portraitLook = 'race',
}) => {
  // 100% Unconditional Hooks at Top of Component (never below conditional return)
  const exportRef = useRef<HTMLDivElement>(null);
  const stampTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [activeStep, setActiveStep] = useState<number>(0);
  const [format, setFormat] = useState<WrappedFormat>('landscape');
  const [isExporting, setIsExporting] = useState(false);
  const [exportedOnce, setExportedOnce] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const [selectedSpecialty, setSelectedSpecialty] = useState<AptitudeSpecialtyKey>('Front');
  const [selectedDorm, setSelectedDorm] = useState<'ritto' | 'miho' | 'offCampus'>('ritto');
  const [lockerTab, setLockerTab] = useState<LockerTab>('height');
  const [selectedHeightBracket, setSelectedHeightBracket] = useState<HeightBracketKey>('short');
  const [threeSizesMode, setThreeSizesMode] = useState<'sideBySide' | 'overlay'>('sideBySide');
  const [selectedThreeSizesBracket, setSelectedThreeSizesBracket] =
    useState<ThreeSizesBracketKey>('petite');
  const [selectedAsymTraineeId, setSelectedAsymTraineeId] = useState<string | null>(null);
  const [eraFilter, setEraFilter] = useState<EraFilterKey>('all');
  const [selectedOrbId, setSelectedOrbId] = useState<string | null>(null);
  const [revealedTopOshi, setRevealedTopOshi] = useState(false);
  const [stampPressed, setStampPressed] = useState(false);

  const wrapped = useMemo(
    () => buildOshiWrapped(slots, analysis, mode),
    [slots, analysis, mode]
  );

  // Initialize defaults cleanly whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (stampTimerRef.current) {
      clearTimeout(stampTimerRef.current);
      stampTimerRef.current = null;
    }
    setActiveStep(0);
    setExportedOnce(false);
    setRevealedTopOshi(false);
    setStampPressed(false);
    setSelectedOrbId(null);
    setEraFilter('all');

    const firstPopulatedSpecialty =
      wrapped.aptitudeDNA.dominantStyle?.label ||
      SPECIALTY_KEYS.find((k) => wrapped.aptitudeDNA.membersBySpecialty[k].length > 0) ||
      'Front';
    setSelectedSpecialty(firstPopulatedSpecialty);

    if (wrapped.dormitoryMembers.ritto.length > 0) setSelectedDorm('ritto');
    else if (wrapped.dormitoryMembers.miho.length > 0) setSelectedDorm('miho');
    else setSelectedDorm('offCampus');

    setSelectedHeightBracket('short');
    setSelectedThreeSizesBracket('petite');
    setSelectedAsymTraineeId(wrapped.shoeCabinet.asymmetricList[0]?.trainee.id || null);
  }, [isOpen, wrapped]);

  // Clean up pending stamp advance timer on unmount
  useEffect(() => {
    return () => {
      if (stampTimerRef.current) clearTimeout(stampTimerRef.current);
    };
  }, []);

  // Keyboard navigation: Escape to close, ArrowLeft / ArrowRight to step story slides
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isInput) return;

      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setActiveStep((prev) => Math.min(5, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setActiveStep((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const activeAsymEntry: ShoeEntry | null = useMemo(() => {
    const list = wrapped.shoeCabinet.asymmetricList;
    if (list.length === 0) return null;
    return list.find((e) => e.trainee.id === selectedAsymTraineeId) || list[0];
  }, [wrapped.shoeCabinet.asymmetricList, selectedAsymTraineeId]);

  const filteredTimeline = useMemo(() => {
    if (eraFilter === 'all') return wrapped.chronologicalTimeline;
    return wrapped.chronologicalTimeline.filter((item) => item.decadeLabel === eraFilter);
  }, [wrapped.chronologicalTimeline, eraFilter]);

  const activeOrbSwatch = useMemo(() => {
    if (!selectedOrbId) return null;
    return wrapped.auraPalette.swatches.find((sw) => sw.traineeId === selectedOrbId) || null;
  }, [wrapped.auraPalette.swatches, selectedOrbId]);

  const getName = (t: Trainee) => (mode === 'jp' ? t.nameJp || t.nameEn : t.nameEn);
  const crowned = wrapped.crownedOshi;
  const crownedPrimary = crowned?.colors?.primary || '#EC4899';
  const crownedSecondary = crowned?.colors?.secondary || '#6366F1';
  const isStory = format === 'story';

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
      await new Promise((r) => setTimeout(r, 80));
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

  const handleStampPress = () => {
    setStampPressed(true);
    if (stampTimerRef.current) clearTimeout(stampTimerRef.current);
    stampTimerRef.current = setTimeout(() => {
      setActiveStep(5);
    }, 950);
  };

  const handleReplayStory = () => {
    if (stampTimerRef.current) {
      clearTimeout(stampTimerRef.current);
      stampTimerRef.current = null;
    }
    setRevealedTopOshi(false);
    setStampPressed(false);
    setSelectedOrbId(null);
    setActiveStep(0);
  };

  const renderPortraitChip = (trainee: Trainee, badgeText?: string) => {
    const rank = wrapped.ranksByTraineeId[trainee.id];
    const primary = trainee.colors?.primary || '#EC4899';
    return (
      <div
        key={trainee.id}
        className="inline-flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-full bg-slate-900/70 light:bg-white border border-white/15 light:border-slate-200 shadow-sm max-w-full"
        style={{ borderColor: `${primary}55` }}
      >
        <div
          className="w-7 h-7 rounded-full overflow-hidden shrink-0 border"
          style={{ borderColor: primary }}
        >
          <TraineePortrait
            trainee={trainee}
            lookMode={portraitLook}
            themeIntensity="subtle"
            alt={getName(trainee)}
            className="w-full h-full"
            imgClassName="w-full h-full object-cover object-top"
            emojiClassName="text-sm"
          />
        </div>
        <div className="min-w-0 flex items-center gap-1.5">
          {typeof rank === 'number' && (
            <span className="text-[10px] font-mono font-black text-amber-300 light:text-amber-700 shrink-0">
              #{rank}
            </span>
          )}
          <span className="text-[11px] font-bold text-slate-100 light:text-slate-800 truncate max-w-[140px]">
            {getName(trainee)}
          </span>
          {badgeText && (
            <span className="text-[10px] font-mono text-slate-300 light:text-slate-600 shrink-0">
              {badgeText}
            </span>
          )}
        </div>
      </div>
    );
  };

  // Helper to compute calibrated Y coordinate on 130–185cm standing ruler (floor at y=224)
  const heightCmToCrownY = (cm: number) => 224 - (cm / 185) * 194;
  // Helper to compute calibrated Y coordinate on 18–29cm cobbler ruler (heel at y=156)
  const shoeCmToToeY = (cm: number) => 156 - (cm / 29) * 136;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="oshi-wrapped-modal-title"
      backdropClassName="bg-black/55 light:bg-slate-900/35 backdrop-blur-md p-2.5 sm:p-4 select-none"
      panelClassName="glass-modal relative w-full max-w-5xl border rounded-3xl overflow-hidden flex flex-col max-h-[95vh] my-auto text-slate-100 light:text-slate-900"
    >
      {/* Top Modal Control Header */}
      <div className="px-4 sm:px-6 pt-3.5 pb-3 border-b border-white/10 light:border-slate-200 bg-white/[0.03] light:bg-white/70 shrink-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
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
              <p className="text-[11px] text-slate-300/80 light:text-slate-600">
                Top {wrapped.rankedCount} Interactive Story &amp; Shareable Fandom Recap
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Landscape (900x540) vs Vertical Story (540x900) Format Toggle */}
            <div
              className="inline-flex items-center bg-slate-950/45 light:bg-slate-100 p-1 rounded-xl border border-white/10 light:border-slate-200 text-[11px]"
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
                    : 'text-slate-300 light:text-slate-600 hover:text-white light:hover:text-slate-900'
                }`}
              >
                {format === 'landscape' && (
                  <motion.span
                    layoutId="wrapped-format-pill"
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
                    : 'text-slate-300 light:text-slate-600 hover:text-white light:hover:text-slate-900'
                }`}
              >
                {format === 'story' && (
                  <motion.span
                    layoutId="wrapped-format-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-cyan-600 shadow-sm"
                  />
                )}
                <Smartphone className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Story (540×900)</span>
              </button>
            </div>

            {activeStep < 5 ? (
              <button
                type="button"
                onClick={() => setActiveStep(5)}
                className="px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 text-slate-100 light:text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5 text-amber-300 light:text-amber-600" />
                <span>Skip to Recap Card</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReplayStory}
                className="px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 text-slate-100 light:text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-pink-300 light:text-pink-600" />
                <span>Replay Story</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting || wrapped.rankedCount === 0}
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

        {/* Story Progress Rail: ← / → Step Controls + 5 Segmented Slide Bars + Recap Card Pill */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={activeStep === 0}
              onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
              aria-label="Previous slide"
              title="Previous slide (←)"
              className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 flex items-center justify-center text-slate-200 light:text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-all"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={activeStep === 5}
              onClick={() => setActiveStep((prev) => Math.min(5, prev + 1))}
              aria-label="Next slide"
              title="Next slide (→)"
              className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 flex items-center justify-center text-slate-200 light:text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-all"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 min-w-[210px] grid grid-cols-5 gap-1.5" role="tablist" aria-label="Wrapped story slides">
            {SLIDE_META.map((slide, idx) => {
              const isCompleted = idx < activeStep;
              const isCurrent = idx === activeStep;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  onClick={() => setActiveStep(idx)}
                  className="group flex flex-col gap-1 text-left cursor-pointer focus:outline-none"
                >
                  <div className="h-1.5 w-full rounded-full bg-white/10 light:bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isCurrent
                          ? 'w-full bg-gradient-to-r from-amber-400 via-pink-500 to-fuchsia-500'
                          : isCompleted
                          ? 'w-full bg-pink-500/75 light:bg-pink-500'
                          : 'w-0 group-hover:w-1/2 bg-white/30 light:bg-slate-400'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-bold truncate transition-colors ${
                      isCurrent
                        ? 'text-amber-300 light:text-pink-600'
                        : isCompleted
                        ? 'text-slate-200 light:text-slate-700'
                        : 'text-slate-400 light:text-slate-500 group-hover:text-slate-200 light:group-hover:text-slate-800'
                    }`}
                  >
                    {slide.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setActiveStep(5)}
            data-keep-white={activeStep === 5 ? 'true' : undefined}
            className={`px-3 py-1 rounded-full text-[11px] font-black border transition-all cursor-pointer ${
              activeStep === 5
                ? 'bg-gradient-to-r from-pink-600 to-amber-500 border-pink-400/50 text-white shadow-md shadow-pink-500/25'
                : 'bg-white/[0.06] hover:bg-white/[0.12] light:bg-slate-100 light:hover:bg-slate-200 border-white/15 light:border-slate-300 text-slate-200 light:text-slate-700'
            }`}
          >
            Recap Card
          </button>
        </div>
      </div>

      {/* Interactive Story Body OR Final Exportable Bento Card */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#040711]/70 light:bg-[#eef2f7]/80">
        {wrapped.rankedCount === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Sparkles className="w-10 h-10 text-pink-400 mx-auto" />
            <h3 className="text-lg font-black text-white light:text-slate-900">
              No Ranked Oshis Yet
            </h3>
            <p className="text-sm text-slate-300 light:text-slate-600 max-w-md mx-auto">
              Assign trainees to your Top 50 roster first to unlock your interactive Oshi Wrapped story, blueprint metrics, and exportable Bento Recap Card.
            </p>
          </div>
        ) : (
          <div className="p-4 sm:p-6">
            {activeStep < 5 && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStep}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-5"
                >
                  {/* SLIDE 1 — Racing & Aptitude DNA */}
                  {activeStep === 0 && (
                    <div
                      data-testid="wrapped-slide-1"
                      className="rounded-3xl p-5 sm:p-6 border border-white/15 light:border-slate-200 bg-gradient-to-br from-slate-900/75 via-indigo-950/35 to-pink-950/30 light:from-white light:via-pink-50/50 light:to-indigo-50/50 space-y-5 shadow-xl"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-2xl bg-pink-500/20 light:bg-pink-100 border border-pink-400/35 light:border-pink-200 flex items-center justify-center text-pink-300 light:text-pink-600">
                            <Dna className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-pink-300 light:text-pink-600">
                              Slide 1 of 5 • Scope: Top {analysis.scope}
                            </span>
                            <h3 className="text-lg sm:text-xl font-black text-white light:text-slate-900">
                              Racing &amp; Aptitude DNA
                            </h3>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-white/[0.08] light:bg-slate-100 border border-white/15 light:border-slate-200 text-xs font-bold text-slate-200 light:text-slate-700">
                          {analysis.archetype.title}
                        </span>
                      </div>

                      {/* Dominant Style / Distance / Surface Trio */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="p-4 rounded-2xl bg-slate-950/60 light:bg-white border border-pink-500/25 light:border-pink-200 space-y-2 shadow-sm">
                          <span className="text-[10px] font-black uppercase tracking-wider text-pink-300 light:text-pink-600">
                            Dominant Running Style
                          </span>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xl font-black text-white light:text-slate-900">
                              {wrapped.aptitudeDNA.dominantStyle?.displayLabel || 'Balanced'}
                            </span>
                            {wrapped.aptitudeDNA.dominantStyle && (
                              <span className="text-sm font-mono font-black text-pink-300 light:text-pink-600">
                                {wrapped.aptitudeDNA.dominantStyle.pct}%
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-4 gap-1 text-[10px] font-mono text-slate-300 light:text-slate-600">
                            <span>FR {wrapped.aptitudeDNA.stylePct.front}%</span>
                            <span>PC {wrapped.aptitudeDNA.stylePct.pace}%</span>
                            <span>LS {wrapped.aptitudeDNA.stylePct.late}%</span>
                            <span>EC {wrapped.aptitudeDNA.stylePct.end}%</span>
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-950/60 light:bg-white border border-indigo-500/25 light:border-indigo-200 space-y-2 shadow-sm">
                          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300 light:text-indigo-600">
                            Dominant Distance
                          </span>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xl font-black text-white light:text-slate-900">
                              {wrapped.aptitudeDNA.dominantDistance?.displayLabel || 'Versatile'}
                            </span>
                            {wrapped.aptitudeDNA.dominantDistance && (
                              <span className="text-sm font-mono font-black text-indigo-300 light:text-indigo-600">
                                {wrapped.aptitudeDNA.dominantDistance.pct}%
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-4 gap-1 text-[10px] font-mono text-slate-300 light:text-slate-600">
                            <span>SP {wrapped.aptitudeDNA.distPct.short}%</span>
                            <span>MI {wrapped.aptitudeDNA.distPct.mile}%</span>
                            <span>MD {wrapped.aptitudeDNA.distPct.medium}%</span>
                            <span>LG {wrapped.aptitudeDNA.distPct.long}%</span>
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-950/60 light:bg-white border border-emerald-500/25 light:border-emerald-200 space-y-2 shadow-sm">
                          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 light:text-emerald-700">
                            Preferred Surface
                          </span>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xl font-black text-white light:text-slate-900">
                              {wrapped.aptitudeDNA.dominantSurface?.displayLabel || 'Turf & Dirt'}
                            </span>
                            {wrapped.aptitudeDNA.dominantSurface && (
                              <span className="text-sm font-mono font-black text-emerald-300 light:text-emerald-700">
                                {wrapped.aptitudeDNA.dominantSurface.pct}%
                              </span>
                            )}
                          </div>
                          <div className="space-y-1">
                            <div className="h-2 rounded-full overflow-hidden flex bg-slate-800 light:bg-slate-200">
                              <div
                                style={{ width: `${wrapped.aptitudeDNA.surfPct.turf}%` }}
                                className="bg-emerald-400 h-full"
                              />
                              <div
                                style={{ width: `${wrapped.aptitudeDNA.surfPct.dirt}%` }}
                                className="bg-amber-400 h-full"
                              />
                            </div>
                            <div className="flex justify-between text-[10px] font-mono text-slate-300 light:text-slate-600">
                              <span>Turf {wrapped.aptitudeDNA.surfPct.turf}%</span>
                              <span>Dirt {wrapped.aptitudeDNA.surfPct.dirt}%</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Clickable Specialty Pills -> Ranked A/S Oshi Roster */}
                      <div className="p-4 rounded-2xl bg-slate-950/55 light:bg-white/90 border border-white/10 light:border-slate-200 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-black text-white light:text-slate-900">
                            Tap a Specialty to Inspect Native A / S Oshis
                          </span>
                          <span className="text-[11px] font-mono text-slate-300 light:text-slate-600">
                            {wrapped.aptitudeDNA.membersBySpecialty[selectedSpecialty].length}{' '}
                            matched in Top {wrapped.rankedCount}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {SPECIALTY_KEYS.map((spec) => {
                            const count = wrapped.aptitudeDNA.membersBySpecialty[spec].length;
                            const isSelected = selectedSpecialty === spec;
                            return (
                              <button
                                key={spec}
                                type="button"
                                onClick={() => setSelectedSpecialty(spec)}
                                data-keep-white={isSelected ? 'true' : undefined}
                                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-pink-600 border-pink-400 text-white shadow-md shadow-pink-500/25'
                                    : 'bg-white/[0.06] hover:bg-white/[0.12] light:bg-slate-100 light:hover:bg-slate-200 border-white/10 light:border-slate-200 text-slate-200 light:text-slate-700'
                                }`}
                              >
                                <span>
                                  {mode === 'jp' ? SPECIALTY_JP_LABELS[spec] : spec}
                                </span>
                                <span
                                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                                    isSelected
                                      ? 'bg-white/20 text-white'
                                      : 'bg-slate-900/70 light:bg-white text-slate-300 light:text-slate-600'
                                  }`}
                                >
                                  {count}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="pt-1 flex flex-wrap gap-2">
                          {wrapped.aptitudeDNA.membersBySpecialty[selectedSpecialty].length > 0 ? (
                            wrapped.aptitudeDNA.membersBySpecialty[selectedSpecialty].map((t) =>
                              renderPortraitChip(t)
                            )
                          ) : (
                            <p className="text-xs text-slate-400 light:text-slate-500 italic py-2">
                              No Oshis in your ranked list hold native A or S aptitude for{' '}
                              {selectedSpecialty}.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SLIDE 2 — Tracen Campus & Locker Room Explorer */}
                  {activeStep === 1 && (
                    <div
                      data-testid="wrapped-slide-2"
                      className="rounded-3xl p-5 sm:p-6 border border-white/15 light:border-slate-200 bg-gradient-to-br from-slate-900/75 via-emerald-950/20 to-cyan-950/30 light:from-white light:via-emerald-50/40 light:to-cyan-50/50 space-y-5 shadow-xl"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-2xl bg-cyan-500/20 light:bg-cyan-100 border border-cyan-400/35 light:border-cyan-200 flex items-center justify-center text-cyan-300 light:text-cyan-700">
                            <Home className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300 light:text-cyan-700">
                              Slide 2 of 5 • Interactive Academy Blueprint
                            </span>
                            <h3 className="text-lg sm:text-xl font-black text-white light:text-slate-900">
                              Tracen Campus &amp; Locker Room Explorer
                            </h3>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-emerald-500/15 light:bg-emerald-50 border border-emerald-400/35 light:border-emerald-200 text-xs font-bold text-emerald-200 light:text-emerald-800">
                          {wrapped.dormitoryShare.dominantDormLabel}
                        </span>
                      </div>

                      {/* Interactive Dormitory Tug-of-War */}
                      <div className="p-4 rounded-2xl bg-slate-950/55 light:bg-white border border-white/10 light:border-slate-200 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-black uppercase tracking-wider text-emerald-300 light:text-emerald-700">
                            Dormitory Tug-of-War — Click a Dorm to Inspect Residents
                          </span>
                          <span className="text-[11px] font-mono text-slate-300 light:text-slate-600">
                            Ritto {wrapped.dormitoryShare.ritto.pct}% · Miho{' '}
                            {wrapped.dormitoryShare.miho.pct}% · Off-Campus{' '}
                            {wrapped.dormitoryShare.offCampus.pct}%
                          </span>
                        </div>

                        <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-900 light:bg-slate-200 border border-white/10 light:border-slate-300">
                          <div
                            style={{ width: `${wrapped.dormitoryShare.ritto.pct}%` }}
                            className="bg-emerald-400 h-full transition-all"
                          />
                          <div
                            style={{ width: `${wrapped.dormitoryShare.miho.pct}%` }}
                            className="bg-cyan-400 h-full transition-all"
                          />
                          <div
                            style={{ width: `${wrapped.dormitoryShare.offCampus.pct}%` }}
                            className="bg-rose-400 h-full transition-all"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {(
                            [
                              {
                                id: 'ritto' as const,
                                label: `Ritto Dormitory (${wrapped.dormitoryMembers.ritto.length})`,
                                activeCls: 'bg-emerald-600 border-emerald-400 text-white',
                              },
                              {
                                id: 'miho' as const,
                                label: `Miho Dormitory (${wrapped.dormitoryMembers.miho.length})`,
                                activeCls: 'bg-cyan-600 border-cyan-400 text-white',
                              },
                              {
                                id: 'offCampus' as const,
                                label: `Off-Campus / Other (${wrapped.dormitoryMembers.offCampus.length})`,
                                activeCls: 'bg-rose-600 border-rose-400 text-white',
                              },
                            ] as const
                          ).map((dorm) => {
                            const active = selectedDorm === dorm.id;
                            return (
                              <button
                                key={dorm.id}
                                type="button"
                                onClick={() => setSelectedDorm(dorm.id)}
                                data-keep-white={active ? 'true' : undefined}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                  active
                                    ? `${dorm.activeCls} shadow-md`
                                    : 'bg-white/[0.06] hover:bg-white/[0.12] light:bg-slate-100 light:hover:bg-slate-200 border-white/10 light:border-slate-200 text-slate-200 light:text-slate-700'
                                }`}
                              >
                                {dorm.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1 max-h-36 overflow-y-auto custom-scrollbar">
                          {wrapped.dormitoryMembers[selectedDorm].length > 0 ? (
                            wrapped.dormitoryMembers[selectedDorm].map((t) =>
                              renderPortraitChip(t)
                            )
                          ) : (
                            <p className="text-xs text-slate-400 light:text-slate-500 italic">
                              No Oshis from your roster live here.
                            </p>
                          )}
                        </div>
                      </div>

                      {/* 4-Tab Locker Room Switcher */}
                      <div className="p-4 rounded-2xl bg-slate-950/60 light:bg-white border border-white/10 light:border-slate-200 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-black uppercase tracking-wider text-slate-200 light:text-slate-800">
                            Locker Room Measurements &amp; Quirks
                          </span>
                          <div
                            className="inline-flex flex-wrap items-center bg-slate-900/80 light:bg-slate-100 p-1 rounded-xl border border-white/10 light:border-slate-200 gap-1"
                            role="tablist"
                            aria-label="Locker room tabs"
                          >
                            {(
                              [
                                { id: 'height' as const, label: 'Height Lineup', icon: Ruler },
                                { id: 'threeSizes' as const, label: '3-Sizes Blueprint', icon: Heart },
                                { id: 'shoes' as const, label: 'Shoe Cabinet', icon: Footprints },
                                { id: 'weight' as const, label: 'Top 15 Weight Lore', icon: Scale },
                              ] as const
                            ).map((tab) => {
                              const Icon = tab.icon;
                              const active = lockerTab === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={active}
                                  onClick={() => setLockerTab(tab.id)}
                                  data-keep-white={active ? 'true' : undefined}
                                  className={`relative px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                                    active
                                      ? 'text-white'
                                      : 'text-slate-300 light:text-slate-600 hover:text-white light:hover:text-slate-900'
                                  }`}
                                >
                                  {active && (
                                    <motion.span
                                      layoutId="wrapped-locker-tab-pill"
                                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                                      className="absolute inset-0 rounded-lg bg-indigo-600 shadow-sm"
                                    />
                                  )}
                                  <Icon className="w-3.5 h-3.5 relative z-10" />
                                  <span className="relative z-10">{tab.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* LOCKER TAB 1: Height Lineup (Shortest • Midfield • Tallest) */}
                        {lockerTab === 'height' && (
                          <div className="space-y-4">
                            {wrapped.heightExtremes ? (
                              <>
                                <div className="rounded-2xl border border-cyan-500/25 light:border-cyan-200 bg-[#071124] light:bg-sky-50/70 p-3 sm:p-4 space-y-3 overflow-x-auto">
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <span className="font-bold text-cyan-200 light:text-cyan-800">
                                      130cm–185cm Calibrated Standing Blueprint
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 light:bg-cyan-100 border border-cyan-400/40 light:border-cyan-300 text-cyan-200 light:text-cyan-800 font-mono text-[11px] font-black">
                                      Span: +{wrapped.heightExtremes.deltaCm} cm
                                    </span>
                                  </div>

                                  {(() => {
                                    const lineup = [
                                      {
                                        key: 'short' as const,
                                        role: 'Shortest',
                                        trainee: wrapped.heightExtremes.shortest,
                                        cx: 120,
                                      },
                                      {
                                        key: 'midfield' as const,
                                        role: 'Midfield',
                                        trainee: wrapped.heightExtremes.midfield,
                                        cx: 235,
                                      },
                                      {
                                        key: 'tall' as const,
                                        role: 'Tallest',
                                        trainee: wrapped.heightExtremes.tallest,
                                        cx: 350,
                                      },
                                    ];
                                    const ticks = [130, 140, 150, 160, 170, 180, 185];
                                    return (
                                      <div className="min-w-[420px]">
                                        {/* Portrait Pins + cm Badges Row */}
                                        <div className="grid grid-cols-3 gap-2 mb-2 pl-12">
                                          {lineup.map((item) => {
                                            const active = selectedHeightBracket === item.key;
                                            const pCol = item.trainee.colors?.primary || '#38BDF8';
                                            return (
                                              <button
                                                key={`${item.key}-${item.trainee.id}`}
                                                type="button"
                                                onClick={() => setSelectedHeightBracket(item.key)}
                                                className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                                                  active
                                                    ? 'bg-cyan-500/20 light:bg-white border-cyan-400 shadow-sm'
                                                    : 'bg-white/[0.04] light:bg-white/70 border-white/10 light:border-slate-200 hover:border-cyan-400/60'
                                                }`}
                                              >
                                                <div
                                                  className="w-8 h-8 rounded-full overflow-hidden shrink-0 border-2"
                                                  style={{ borderColor: pCol }}
                                                >
                                                  <TraineePortrait
                                                    trainee={item.trainee}
                                                    lookMode={portraitLook}
                                                    alt={getName(item.trainee)}
                                                    className="w-full h-full"
                                                    imgClassName="w-full h-full object-cover object-top"
                                                    emojiClassName="text-sm"
                                                  />
                                                </div>
                                                <div className="min-w-0">
                                                  <span className="text-[9px] font-black uppercase tracking-wider text-cyan-300 light:text-cyan-700 block">
                                                    {item.role}
                                                  </span>
                                                  <span className="text-[11px] font-bold text-white light:text-slate-900 truncate block">
                                                    {getName(item.trainee)}
                                                  </span>
                                                  <span className="text-[10px] font-mono font-black text-amber-300 light:text-amber-700">
                                                    {item.trainee.bio.heightCm} cm
                                                  </span>
                                                </div>
                                              </button>
                                            );
                                          })}
                                        </div>

                                        {/* Calibrated 130cm–185cm SVG Ruler + 3 Standing Silhouettes */}
                                        <svg
                                          viewBox="0 0 420 242"
                                          className="w-full h-56 select-none"
                                          role="img"
                                          aria-label="Calibrated 130cm to 185cm Umamusume height lineup"
                                        >
                                          {/* Floor baseline */}
                                          <line
                                            x1="46"
                                            y1="224"
                                            x2="405"
                                            y2="224"
                                            stroke="#38BDF8"
                                            strokeOpacity={0.55}
                                            strokeWidth={1.5}
                                          />
                                          <text
                                            x="10"
                                            y="227"
                                            className="text-[9px] font-mono font-bold fill-cyan-400 light:fill-cyan-700"
                                          >
                                            FLOOR
                                          </text>

                                          {/* Ruler axis + calibrated 130cm–185cm ticks */}
                                          <line
                                            x1="46"
                                            y1="24"
                                            x2="46"
                                            y2="224"
                                            stroke="#38BDF8"
                                            strokeOpacity={0.45}
                                            strokeWidth={1.2}
                                          />
                                          {ticks.map((cm) => {
                                            const y = heightCmToCrownY(cm);
                                            return (
                                              <g key={cm}>
                                                <line
                                                  x1="41"
                                                  y1={y}
                                                  x2="405"
                                                  y2={y}
                                                  stroke="#38BDF8"
                                                  strokeOpacity={cm === 185 || cm === 130 ? 0.28 : 0.14}
                                                  strokeDasharray="3 4"
                                                  strokeWidth={0.9}
                                                />
                                                <text
                                                  x="38"
                                                  y={y + 3}
                                                  textAnchor="end"
                                                  className="text-[8.5px] font-mono fill-cyan-300 light:fill-cyan-800"
                                                >
                                                  {cm}
                                                </text>
                                              </g>
                                            );
                                          })}

                                          {/* 3 Standing Umamusume Silhouettes Scaled Proportionally */}
                                          {lineup.map((item) => {
                                            const hCm = item.trainee.bio.heightCm;
                                            const crownY = heightCmToCrownY(hCm);
                                            const heightPx = 224 - crownY;
                                            const figScale = heightPx / 200;
                                            const primary = item.trainee.colors?.primary || '#EC4899';
                                            const secondary = item.trainee.colors?.secondary || '#FDE68A';
                                            return (
                                              <g
                                                key={item.key}
                                                onClick={() => setSelectedHeightBracket(item.key)}
                                                className="cursor-pointer"
                                              >
                                                {/* Horizontal crown height callout line */}
                                                <line
                                                  x1="46"
                                                  y1={crownY}
                                                  x2={item.cx}
                                                  y2={crownY}
                                                  stroke={primary}
                                                  strokeWidth={1.3}
                                                  strokeDasharray="4 3"
                                                />
                                                <g transform={`translate(${item.cx}, 224) scale(${figScale})`}>
                                                  <UmaFullBodyStandingSvg
                                                    primaryColor={primary}
                                                    secondaryColor={secondary}
                                                  />
                                                </g>
                                                <rect
                                                  x={item.cx - 24}
                                                  y={crownY - 17}
                                                  width={48}
                                                  height={14}
                                                  rx={7}
                                                  fill={primary}
                                                />
                                                <text
                                                  x={item.cx}
                                                  y={crownY - 7}
                                                  textAnchor="middle"
                                                  className="text-[8.5px] font-mono font-black fill-white"
                                                >
                                                  {hCm} cm
                                                </text>
                                              </g>
                                            );
                                          })}
                                        </svg>
                                      </div>
                                    );
                                  })()}
                                </div>

                                {/* Clickable Height Bracket Pills + Member Chips */}
                                <div className="space-y-2.5">
                                  <div className="flex flex-wrap gap-2">
                                    {(
                                      [
                                        {
                                          id: 'short' as const,
                                          label: `Shortest (${wrapped.heightExtremes.brackets.short.length})`,
                                        },
                                        {
                                          id: 'midfield' as const,
                                          label: `Midfield (${wrapped.heightExtremes.brackets.midfield.length})`,
                                        },
                                        {
                                          id: 'tall' as const,
                                          label: `Tallest (${wrapped.heightExtremes.brackets.tall.length})`,
                                        },
                                      ] as const
                                    ).map((b) => {
                                      const active = selectedHeightBracket === b.id;
                                      return (
                                        <button
                                          key={b.id}
                                          type="button"
                                          onClick={() => setSelectedHeightBracket(b.id)}
                                          data-keep-white={active ? 'true' : undefined}
                                          className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                            active
                                              ? 'bg-cyan-600 border-cyan-400 text-white shadow-sm'
                                              : 'bg-white/[0.06] light:bg-slate-100 border-white/10 light:border-slate-200 text-slate-200 light:text-slate-700'
                                          }`}
                                        >
                                          {b.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {wrapped.heightExtremes.brackets[selectedHeightBracket].map(
                                      (t) => renderPortraitChip(t, `${t.bio.heightCm}cm`)
                                    )}
                                  </div>
                                </div>
                              </>
                            ) : (
                              <p className="text-xs text-slate-400 light:text-slate-600 italic">
                                No height measurements found in your current roster.
                              </p>
                            )}
                          </div>
                        )}

                        {/* LOCKER TAB 2: 3-Sizes Parametric Blueprint */}
                        {lockerTab === 'threeSizes' && (
                          <div className="space-y-4">
                            {wrapped.threeSizesExtremes ? (
                              <>
                                <div className="rounded-2xl border border-pink-500/25 light:border-pink-200 bg-[#12081c] light:bg-pink-50/50 p-3 sm:p-4 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <span className="text-xs font-black text-pink-200 light:text-pink-800 block">
                                        Parametric 3-Sizes Tailor Blueprint (B · W · H)
                                      </span>
                                      <span className="text-[11px] font-mono text-slate-300 light:text-slate-600">
                                        Span vs Petite: +{wrapped.threeSizesExtremes.deltaBust}cm B ·{' '}
                                        {wrapped.threeSizesExtremes.deltaWaist >= 0 ? '+' : ''}
                                        {wrapped.threeSizesExtremes.deltaWaist}cm W · +
                                        {wrapped.threeSizesExtremes.deltaHip}cm H
                                      </span>
                                    </div>

                                    {/* Side-by-Side vs Wireframe Overlay Toggle */}
                                    <div className="inline-flex items-center bg-slate-950/75 light:bg-white p-1 rounded-xl border border-white/15 light:border-slate-200 text-[11px]">
                                      <button
                                        type="button"
                                        onClick={() => setThreeSizesMode('sideBySide')}
                                        data-keep-white={threeSizesMode === 'sideBySide' ? 'true' : undefined}
                                        className={`relative px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer ${
                                          threeSizesMode === 'sideBySide'
                                            ? 'text-white'
                                            : 'text-slate-300 light:text-slate-600'
                                        }`}
                                      >
                                        {threeSizesMode === 'sideBySide' && (
                                          <motion.span
                                            layoutId="wrapped-three-sizes-mode-pill"
                                            className="absolute inset-0 rounded-lg bg-pink-600"
                                          />
                                        )}
                                        <Columns className="w-3 h-3 relative z-10" />
                                        <span className="relative z-10">Side-by-Side</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setThreeSizesMode('overlay')}
                                        data-keep-white={threeSizesMode === 'overlay' ? 'true' : undefined}
                                        className={`relative px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer ${
                                          threeSizesMode === 'overlay'
                                            ? 'text-white'
                                            : 'text-slate-300 light:text-slate-600'
                                        }`}
                                      >
                                        {threeSizesMode === 'overlay' && (
                                          <motion.span
                                            layoutId="wrapped-three-sizes-mode-pill"
                                            className="absolute inset-0 rounded-lg bg-violet-600"
                                          />
                                        )}
                                        <Layers className="w-3 h-3 relative z-10" />
                                        <span className="relative z-10">Wireframe Overlay</span>
                                      </button>
                                    </div>
                                  </div>

                                  {threeSizesMode === 'sideBySide' ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                      {(
                                        [
                                          {
                                            key: 'petite' as const,
                                            title: 'Petite',
                                            trainee: wrapped.threeSizesExtremes.petite,
                                          },
                                          {
                                            key: 'midfield' as const,
                                            title: 'Midfield',
                                            trainee: wrapped.threeSizesExtremes.midfield,
                                          },
                                          {
                                            key: 'grand' as const,
                                            title: 'Grand',
                                            trainee: wrapped.threeSizesExtremes.grand,
                                          },
                                        ] as const
                                      ).map((card) => {
                                        const ts = card.trainee.bio.threeSizes!;
                                        const petiteTs =
                                          wrapped.threeSizesExtremes!.petite.bio.threeSizes!;
                                        const geom = buildParametricUmaSvg(
                                          ts.bust,
                                          ts.waist,
                                          ts.hip
                                        );
                                        const pCol = card.trainee.colors?.primary || '#EC4899';
                                        const sCol = card.trainee.colors?.secondary || '#FDE68A';
                                        const dBust = ts.bust - petiteTs.bust;
                                        return (
                                          <div
                                            key={`${card.key}-${card.trainee.id}`}
                                            onClick={() => setSelectedThreeSizesBracket(card.key)}
                                            className={`p-3 rounded-2xl border cursor-pointer transition-all space-y-2 ${
                                              selectedThreeSizesBracket === card.key
                                                ? 'bg-pink-500/15 light:bg-white border-pink-400 shadow-sm'
                                                : 'bg-slate-950/60 light:bg-white/80 border-white/10 light:border-slate-200'
                                            }`}
                                          >
                                            <div className="flex items-center justify-between gap-2">
                                              <div className="flex items-center gap-2 min-w-0">
                                                <div
                                                  className="w-8 h-8 rounded-full overflow-hidden border-2 shrink-0"
                                                  style={{ borderColor: pCol }}
                                                >
                                                  <TraineePortrait
                                                    trainee={card.trainee}
                                                    lookMode={portraitLook}
                                                    alt={getName(card.trainee)}
                                                    className="w-full h-full"
                                                    imgClassName="w-full h-full object-cover object-top"
                                                    emojiClassName="text-sm"
                                                  />
                                                </div>
                                                <div className="min-w-0">
                                                  <span className="text-[9px] font-black uppercase tracking-wider text-pink-300 light:text-pink-600 block">
                                                    {card.title}
                                                  </span>
                                                  <span className="text-xs font-bold text-white light:text-slate-900 truncate block">
                                                    {getName(card.trainee)}
                                                  </span>
                                                </div>
                                              </div>
                                              {dBust > 0 && (
                                                <span className="px-1.5 py-0.5 rounded-md bg-pink-500/20 light:bg-pink-100 text-[9px] font-mono font-black text-pink-200 light:text-pink-700 shrink-0">
                                                  +{dBust}cm B
                                                </span>
                                              )}
                                            </div>

                                            <svg
                                              viewBox="0 0 140 175"
                                              className="w-full h-44"
                                              role="img"
                                              aria-label={`${card.title} 3-sizes silhouette`}
                                            >
                                              <path
                                                d={geom.earsAndTailPath}
                                                fill={pCol}
                                                fillOpacity={0.5}
                                                stroke={pCol}
                                                strokeWidth={1.3}
                                              />
                                              <path
                                                d={geom.earRibbonPath}
                                                fill={sCol}
                                                stroke={pCol}
                                                strokeWidth={1}
                                              />
                                              <path
                                                d={geom.silhouettePath}
                                                fill={pCol}
                                                fillOpacity={0.34}
                                                stroke={pCol}
                                                strokeWidth={1.8}
                                                strokeLinejoin="round"
                                              />
                                              {/* Horizontal Dashed Tailor Calipers */}
                                              <line
                                                x1={8}
                                                y1={geom.bustY}
                                                x2={132}
                                                y2={geom.bustY}
                                                stroke="#F472B6"
                                                strokeDasharray="3 3"
                                                strokeWidth={1}
                                              />
                                              <text
                                                x={6}
                                                y={geom.bustY - 3}
                                                className="text-[8px] font-mono font-bold fill-pink-300 light:fill-pink-700"
                                              >
                                                B{ts.bust}
                                              </text>
                                              <line
                                                x1={8}
                                                y1={geom.waistY}
                                                x2={132}
                                                y2={geom.waistY}
                                                stroke="#38BDF8"
                                                strokeDasharray="3 3"
                                                strokeWidth={1}
                                              />
                                              <text
                                                x={6}
                                                y={geom.waistY - 3}
                                                className="text-[8px] font-mono font-bold fill-cyan-300 light:fill-cyan-700"
                                              >
                                                W{ts.waist}
                                              </text>
                                              <line
                                                x1={8}
                                                y1={geom.hipY}
                                                x2={132}
                                                y2={geom.hipY}
                                                stroke="#FBBF24"
                                                strokeDasharray="3 3"
                                                strokeWidth={1}
                                              />
                                              <text
                                                x={6}
                                                y={geom.hipY - 3}
                                                className="text-[8px] font-mono font-bold fill-amber-300 light:fill-amber-700"
                                              >
                                                H{ts.hip}
                                              </text>
                                            </svg>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    /* Wireframe Overlay: Petite dashed wireframe inside Grand silhouette */
                                    (() => {
                                      const pUma = wrapped.threeSizesExtremes.petite;
                                      const gUma = wrapped.threeSizesExtremes.grand;
                                      const pTs = pUma.bio.threeSizes!;
                                      const gTs = gUma.bio.threeSizes!;
                                      const pGeom = buildParametricUmaSvg(
                                        pTs.bust,
                                        pTs.waist,
                                        pTs.hip
                                      );
                                      const gGeom = buildParametricUmaSvg(
                                        gTs.bust,
                                        gTs.waist,
                                        gTs.hip
                                      );
                                      const gPrimary = gUma.colors?.primary || '#EC4899';
                                      return (
                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                                          <div className="md:col-span-6 p-3 rounded-2xl bg-slate-950/75 light:bg-white border border-white/10 light:border-slate-200">
                                            <svg
                                              viewBox="0 0 140 175"
                                              className="w-full h-56"
                                              role="img"
                                              aria-label="Petite inside Grand wireframe overlay"
                                            >
                                              {/* Grand outer silhouette */}
                                              <path
                                                d={gGeom.earsAndTailPath}
                                                fill={gPrimary}
                                                fillOpacity={0.35}
                                                stroke={gPrimary}
                                                strokeWidth={1.3}
                                              />
                                              <path
                                                d={gGeom.silhouettePath}
                                                fill={gPrimary}
                                                fillOpacity={0.28}
                                                stroke={gPrimary}
                                                strokeWidth={1.8}
                                              />
                                              {/* Petite inner dashed wireframe */}
                                              <path
                                                d={pGeom.silhouettePath}
                                                fill="#22D3EE"
                                                fillOpacity={0.1}
                                                stroke="#22D3EE"
                                                strokeWidth={1.8}
                                                strokeDasharray="4 3"
                                              />
                                              <line
                                                x1={10}
                                                y1={gGeom.bustY}
                                                x2={130}
                                                y2={gGeom.bustY}
                                                stroke="#F472B6"
                                                strokeDasharray="2 3"
                                              />
                                              <line
                                                x1={10}
                                                y1={gGeom.waistY}
                                                x2={130}
                                                y2={gGeom.waistY}
                                                stroke="#38BDF8"
                                                strokeDasharray="2 3"
                                              />
                                              <line
                                                x1={10}
                                                y1={gGeom.hipY}
                                                x2={130}
                                                y2={gGeom.hipY}
                                                stroke="#FBBF24"
                                                strokeDasharray="2 3"
                                              />
                                            </svg>
                                          </div>
                                          <div className="md:col-span-6 space-y-3 text-xs">
                                            <div className="p-3 rounded-xl bg-slate-950/65 light:bg-white border border-pink-400/35 light:border-pink-200 flex items-center justify-between gap-2">
                                              <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-full overflow-hidden border border-pink-400">
                                                  <TraineePortrait
                                                    trainee={gUma}
                                                    lookMode={portraitLook}
                                                    alt={getName(gUma)}
                                                    className="w-full h-full"
                                                    imgClassName="w-full h-full object-cover object-top"
                                                  />
                                                </div>
                                                <div>
                                                  <span className="text-[10px] font-black uppercase text-pink-300 light:text-pink-600 block">
                                                    Outer Frame • Grand
                                                  </span>
                                                  <strong className="text-white light:text-slate-900">
                                                    {getName(gUma)}
                                                  </strong>
                                                </div>
                                              </div>
                                              <span className="font-mono font-bold text-pink-200 light:text-pink-700">
                                                {gUma.bio.measurements}
                                              </span>
                                            </div>

                                            <div className="p-3 rounded-xl bg-slate-950/65 light:bg-white border border-cyan-400/35 light:border-cyan-200 flex items-center justify-between gap-2">
                                              <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-full overflow-hidden border border-cyan-400">
                                                  <TraineePortrait
                                                    trainee={pUma}
                                                    lookMode={portraitLook}
                                                    alt={getName(pUma)}
                                                    className="w-full h-full"
                                                    imgClassName="w-full h-full object-cover object-top"
                                                  />
                                                </div>
                                                <div>
                                                  <span className="text-[10px] font-black uppercase text-cyan-300 light:text-cyan-700 block">
                                                    Dashed Wireframe • Petite
                                                  </span>
                                                  <strong className="text-white light:text-slate-900">
                                                    {getName(pUma)}
                                                  </strong>
                                                </div>
                                              </div>
                                              <span className="font-mono font-bold text-cyan-200 light:text-cyan-700">
                                                {pUma.bio.measurements}
                                              </span>
                                            </div>

                                            <div className="grid grid-cols-3 gap-2 text-center font-mono">
                                              <div className="p-2 rounded-xl bg-white/[0.06] light:bg-white border border-white/10 light:border-slate-200">
                                                <span className="text-[10px] text-slate-400 block">
                                                  Bust Δ
                                                </span>
                                                <strong className="text-pink-300 light:text-pink-700">
                                                  +{wrapped.threeSizesExtremes.deltaBust} cm
                                                </strong>
                                              </div>
                                              <div className="p-2 rounded-xl bg-white/[0.06] light:bg-white border border-white/10 light:border-slate-200">
                                                <span className="text-[10px] text-slate-400 block">
                                                  Waist Δ
                                                </span>
                                                <strong className="text-cyan-300 light:text-cyan-700">
                                                  {wrapped.threeSizesExtremes.deltaWaist >= 0
                                                    ? '+'
                                                    : ''}
                                                  {wrapped.threeSizesExtremes.deltaWaist} cm
                                                </strong>
                                              </div>
                                              <div className="p-2 rounded-xl bg-white/[0.06] light:bg-white border border-white/10 light:border-slate-200">
                                                <span className="text-[10px] text-slate-400 block">
                                                  Hip Δ
                                                </span>
                                                <strong className="text-amber-300 light:text-amber-700">
                                                  +{wrapped.threeSizesExtremes.deltaHip} cm
                                                </strong>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })()
                                  )}
                                </div>

                                {/* Petite / Midfield / Grand Bracket Pills */}
                                <div className="space-y-2.5">
                                  <div className="flex flex-wrap gap-2">
                                    {(
                                      [
                                        {
                                          id: 'petite' as const,
                                          label: `Petite (${wrapped.threeSizesExtremes.brackets.petite.length})`,
                                        },
                                        {
                                          id: 'midfield' as const,
                                          label: `Midfield (${wrapped.threeSizesExtremes.brackets.midfield.length})`,
                                        },
                                        {
                                          id: 'grand' as const,
                                          label: `Grand (${wrapped.threeSizesExtremes.brackets.grand.length})`,
                                        },
                                      ] as const
                                    ).map((b) => {
                                      const active = selectedThreeSizesBracket === b.id;
                                      return (
                                        <button
                                          key={b.id}
                                          type="button"
                                          onClick={() => setSelectedThreeSizesBracket(b.id)}
                                          data-keep-white={active ? 'true' : undefined}
                                          className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                            active
                                              ? 'bg-pink-600 border-pink-400 text-white shadow-sm'
                                              : 'bg-white/[0.06] light:bg-slate-100 border-white/10 light:border-slate-200 text-slate-200 light:text-slate-700'
                                          }`}
                                        >
                                          {b.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {wrapped.threeSizesExtremes.brackets[
                                      selectedThreeSizesBracket
                                    ].map((t) =>
                                      renderPortraitChip(
                                        t,
                                        `B${t.bio.threeSizes?.bust} W${t.bio.threeSizes?.waist} H${t.bio.threeSizes?.hip}`
                                      )
                                    )}
                                  </div>
                                </div>
                              </>
                            ) : (
                              <p className="text-xs text-slate-400 light:text-slate-600 italic">
                                No 3-sizes data found in your current roster.
                              </p>
                            )}
                          </div>
                        )}

                        {/* LOCKER TAB 3: Shoe Cabinet (18cm–29cm Footprint Blueprint & L ≠ R Quirks) */}
                        {lockerTab === 'shoes' && (
                          <div className="space-y-4">
                            {wrapped.shoeCabinet.smallest && wrapped.shoeCabinet.largest ? (
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                                {/* Smallest vs Largest on 18cm–29cm Cobbler Ruler */}
                                <div className="lg:col-span-6 p-3.5 rounded-2xl bg-[#090d1f] light:bg-violet-50/60 border border-violet-500/30 light:border-violet-200 space-y-3">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-black text-violet-200 light:text-violet-800">
                                      18cm–29cm Cobbler Sole Blueprint
                                    </span>
                                    <span className="text-[10px] font-mono text-slate-300 light:text-slate-600">
                                      Smallest vs Largest
                                    </span>
                                  </div>

                                  {(() => {
                                    const sm = wrapped.shoeCabinet.smallest!;
                                    const lg = wrapped.shoeCabinet.largest!;
                                    const ticks = [18, 20, 22, 24, 26, 28, 29];
                                    const smScale = (156 - shoeCmToToeY(sm.maxCm)) / 100;
                                    const lgScale = (156 - shoeCmToToeY(lg.maxCm)) / 100;
                                    return (
                                      <>
                                        <div className="grid grid-cols-2 gap-2">
                                          {[
                                            { tag: 'Smallest', entry: sm },
                                            { tag: 'Largest', entry: lg },
                                          ].map(({ tag, entry }) => (
                                            <div
                                              key={`${tag}-${entry.trainee.id}`}
                                              className="p-2 rounded-xl bg-white/[0.05] light:bg-white border border-white/10 light:border-slate-200 flex items-center gap-2"
                                            >
                                              <div
                                                className="w-7 h-7 rounded-full overflow-hidden border shrink-0"
                                                style={{
                                                  borderColor:
                                                    entry.trainee.colors?.primary || '#A78BFA',
                                                }}
                                              >
                                                <TraineePortrait
                                                  trainee={entry.trainee}
                                                  lookMode={portraitLook}
                                                  alt={getName(entry.trainee)}
                                                  className="w-full h-full"
                                                  imgClassName="w-full h-full object-cover object-top"
                                                />
                                              </div>
                                              <div className="min-w-0">
                                                <span className="text-[9px] font-black uppercase text-violet-300 light:text-violet-700 block">
                                                  {tag}
                                                </span>
                                                <span className="text-[11px] font-bold text-white light:text-slate-900 truncate block">
                                                  {getName(entry.trainee)}
                                                </span>
                                                <span className="text-[10px] font-mono text-amber-300 light:text-amber-700">
                                                  {entry.maxCm} cm
                                                </span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>

                                        <svg
                                          viewBox="0 0 300 174"
                                          className="w-full h-44"
                                          role="img"
                                          aria-label="18cm to 29cm scaled footprint sole comparison"
                                        >
                                          <line
                                            x1="36"
                                            y1="156"
                                            x2="286"
                                            y2="156"
                                            stroke="#A78BFA"
                                            strokeOpacity={0.55}
                                            strokeWidth={1.3}
                                          />
                                          {ticks.map((cm) => {
                                            const y = shoeCmToToeY(cm);
                                            return (
                                              <g key={cm}>
                                                <line
                                                  x1="36"
                                                  y1={y}
                                                  x2="286"
                                                  y2={y}
                                                  stroke="#A78BFA"
                                                  strokeOpacity={0.18}
                                                  strokeDasharray="3 3"
                                                />
                                                <text
                                                  x="32"
                                                  y={y + 3}
                                                  textAnchor="end"
                                                  className="text-[8px] font-mono fill-violet-300 light:fill-violet-800"
                                                >
                                                  {cm}
                                                </text>
                                              </g>
                                            );
                                          })}
                                          <g transform={`translate(105, 156) scale(${smScale})`}>
                                            <UmaFootprintSvg
                                              side="left"
                                              fillColor={sm.trainee.colors?.primary || '#A78BFA'}
                                              strokeColor={sm.trainee.colors?.primary || '#A78BFA'}
                                            />
                                          </g>
                                          <g transform={`translate(215, 156) scale(${lgScale})`}>
                                            <UmaFootprintSvg
                                              side="right"
                                              fillColor={lg.trainee.colors?.primary || '#F59E0B'}
                                              strokeColor={lg.trainee.colors?.primary || '#F59E0B'}
                                            />
                                          </g>
                                        </svg>
                                      </>
                                    );
                                  })()}
                                </div>

                                {/* L ≠ R Asymmetrical Spotlight */}
                                <div className="lg:col-span-6 p-3.5 rounded-2xl bg-[#090d1f] light:bg-amber-50/50 border border-amber-500/30 light:border-amber-200 space-y-3">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-black text-amber-200 light:text-amber-800">
                                      L ≠ R Asymmetrical Fit Spotlight
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 font-mono text-[10px] font-black">
                                      {wrapped.shoeCabinet.asymmetricList.length} Oshis
                                    </span>
                                  </div>

                                  {activeAsymEntry ? (
                                    <>
                                      <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto custom-scrollbar">
                                        {wrapped.shoeCabinet.asymmetricList.map((entry) => {
                                          const active =
                                            entry.trainee.id === activeAsymEntry.trainee.id;
                                          return (
                                            <button
                                              key={entry.trainee.id}
                                              type="button"
                                              onClick={() =>
                                                setSelectedAsymTraineeId(entry.trainee.id)
                                              }
                                              data-keep-white={active ? 'true' : undefined}
                                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                                                active
                                                  ? 'bg-amber-500 border-amber-300 text-white shadow-sm'
                                                  : 'bg-white/[0.06] light:bg-white border-white/10 light:border-slate-200 text-slate-200 light:text-slate-700'
                                              }`}
                                            >
                                              {getName(entry.trainee)}
                                            </button>
                                          );
                                        })}
                                      </div>

                                      {(() => {
                                        const diffMm = Math.round(
                                          Math.abs(
                                            activeAsymEntry.leftCm - activeAsymEntry.rightCm
                                          ) * 10
                                        );
                                        const longerSide =
                                          activeAsymEntry.leftCm > activeAsymEntry.rightCm
                                            ? 'Left'
                                            : 'Right';
                                        const leftScale =
                                          (156 - shoeCmToToeY(activeAsymEntry.leftCm)) / 100;
                                        const rightScale =
                                          (156 - shoeCmToToeY(activeAsymEntry.rightCm)) / 100;
                                        const accent =
                                          activeAsymEntry.trainee.colors?.primary || '#F59E0B';
                                        return (
                                          <div className="space-y-2">
                                            <div className="flex items-center justify-between text-xs bg-white/[0.04] light:bg-white p-2 rounded-xl border border-white/10 light:border-slate-200">
                                              <span className="font-mono text-slate-200 light:text-slate-700">
                                                L {activeAsymEntry.leftCm}cm vs R{' '}
                                                {activeAsymEntry.rightCm}cm
                                              </span>
                                              <span className="px-2 py-0.5 rounded-md bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 font-mono font-black text-[10px]">
                                                {longerSide} +{diffMm} mm
                                              </span>
                                            </div>
                                            <svg
                                              viewBox="0 0 260 174"
                                              className="w-full h-36"
                                              role="img"
                                              aria-label="Asymmetrical Left and Right sole comparison"
                                            >
                                              <line
                                                x1="34"
                                                y1="156"
                                                x2="244"
                                                y2="156"
                                                stroke="#F59E0B"
                                                strokeOpacity={0.5}
                                              />
                                              <line
                                                x1="34"
                                                y1={shoeCmToToeY(activeAsymEntry.leftCm)}
                                                x2="244"
                                                y2={shoeCmToToeY(activeAsymEntry.leftCm)}
                                                stroke="#38BDF8"
                                                strokeDasharray="3 3"
                                              />
                                              <line
                                                x1="34"
                                                y1={shoeCmToToeY(activeAsymEntry.rightCm)}
                                                x2="244"
                                                y2={shoeCmToToeY(activeAsymEntry.rightCm)}
                                                stroke="#F472B6"
                                                strokeDasharray="3 3"
                                              />
                                              <g transform={`translate(95, 156) scale(${leftScale})`}>
                                                <UmaFootprintSvg
                                                  side="left"
                                                  fillColor={accent}
                                                  strokeColor="#38BDF8"
                                                />
                                              </g>
                                              <g transform={`translate(180, 156) scale(${rightScale})`}>
                                                <UmaFootprintSvg
                                                  side="right"
                                                  fillColor={accent}
                                                  strokeColor="#F472B6"
                                                />
                                              </g>
                                            </svg>
                                          </div>
                                        );
                                      })()}
                                    </>
                                  ) : (
                                    <p className="text-xs text-slate-400 light:text-slate-600 italic py-6 text-center">
                                      No asymmetrical L ≠ R shoe sizes in your ranked roster!
                                    </p>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-slate-400 light:text-slate-600 italic">
                                No shoe size records found in your roster.
                              </p>
                            )}
                          </div>
                        )}

                        {/* LOCKER TAB 4: Top 15 Weight Lore */}
                        {lockerTab === 'weight' && (
                          <div className="space-y-3">
                            {wrapped.weightLore.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                                {wrapped.weightLore.map((item) => {
                                  const pCol = item.trainee.colors?.primary || '#F59E0B';
                                  return (
                                    <div
                                      key={item.trainee.id}
                                      className="p-3 rounded-2xl bg-slate-900/70 light:bg-slate-50 border border-white/10 light:border-slate-200 flex items-start gap-2.5"
                                    >
                                      <div
                                        className="w-9 h-9 rounded-full overflow-hidden border-2 shrink-0"
                                        style={{ borderColor: pCol }}
                                      >
                                        <TraineePortrait
                                          trainee={item.trainee}
                                          lookMode={portraitLook}
                                          alt={getName(item.trainee)}
                                          className="w-full h-full"
                                          imgClassName="w-full h-full object-cover object-top"
                                        />
                                      </div>
                                      <div className="min-w-0 space-y-1">
                                        <div className="flex items-center gap-1.5">
                                          <span className="px-1.5 py-0.2 rounded-md bg-amber-500/20 light:bg-amber-100 text-amber-300 light:text-amber-800 text-[9px] font-mono font-black shrink-0">
                                            #{item.rank}
                                          </span>
                                          <span className="text-xs font-bold text-white light:text-slate-900 truncate">
                                            {getName(item.trainee)}
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-amber-200/95 light:text-slate-700 italic leading-snug">
                                          &ldquo;{item.weightNote}&rdquo;
                                        </p>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-400 light:text-slate-600 italic">
                                Everyone in your Top 15 reported steady scale readings!
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SLIDE 3 — Chronological IRL Racing Timeline (Earliest -> Most Recent) */}
                  {activeStep === 2 && (
                    <div
                      data-testid="wrapped-slide-3"
                      className="rounded-3xl p-5 sm:p-6 border border-white/15 light:border-slate-200 bg-gradient-to-br from-slate-900/75 via-amber-950/25 to-indigo-950/35 light:from-white light:via-amber-50/40 light:to-indigo-50/40 space-y-5 shadow-xl"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-2xl bg-amber-500/20 light:bg-amber-100 border border-amber-400/35 light:border-amber-200 flex items-center justify-center text-amber-300 light:text-amber-700">
                            <History className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 light:text-amber-700">
                              Slide 3 of 5 • Real-World Turf History
                            </span>
                            <h3 className="text-lg sm:text-xl font-black text-white light:text-slate-900">
                              Chronological IRL Racing Timeline
                            </h3>
                          </div>
                        </div>

                        <span className="px-3 py-1 rounded-full bg-amber-500/15 light:bg-amber-50 border border-amber-400/35 light:border-amber-200 text-xs font-bold text-amber-200 light:text-amber-800">
                          {wrapped.eraAffinity.dominantEraLabel}
                        </span>
                      </div>

                      {/* Earliest vs Latest Bookends + Era Filter Pills */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {(
                            [
                              { id: 'all' as const, label: `All Eras (${wrapped.chronologicalTimeline.length})` },
                              { id: '80s–90s' as const, label: '80s–90s' },
                              { id: '2000s' as const, label: '2000s' },
                              { id: '2010s+' as const, label: '2010s+' },
                            ] as const
                          ).map((era) => {
                            const active = eraFilter === era.id;
                            return (
                              <button
                                key={era.id}
                                type="button"
                                onClick={() => setEraFilter(era.id)}
                                data-keep-white={active ? 'true' : undefined}
                                className={`relative px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                                  active
                                    ? 'border-amber-400 text-white'
                                    : 'bg-white/[0.06] light:bg-white border-white/10 light:border-slate-200 text-slate-200 light:text-slate-700'
                                }`}
                              >
                                {active && (
                                  <motion.span
                                    layoutId="wrapped-era-filter-pill"
                                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                                    className="absolute inset-0 rounded-xl bg-amber-600 shadow-sm"
                                  />
                                )}
                                <span className="relative z-10">{era.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {wrapped.earliestOshi && wrapped.latestOshi && (
                          <div className="text-[11px] font-mono text-slate-300 light:text-slate-700 bg-slate-950/55 light:bg-white px-3 py-1.5 rounded-xl border border-white/10 light:border-slate-200">
                            {wrapped.earliestOshi.startYear} →{' '}
                            {wrapped.latestOshi.endYear ?? wrapped.latestOshi.startYear} (
                            {(wrapped.latestOshi.endYear ?? wrapped.latestOshi.startYear) -
                              wrapped.earliestOshi.startYear}{' '}
                            yrs spanned)
                          </div>
                        )}
                      </div>

                      {/* Horizontal Stepped Timeline Rail */}
                      {filteredTimeline.length > 0 ? (
                        <div className="p-4 rounded-2xl bg-slate-950/60 light:bg-white border border-white/10 light:border-slate-200 overflow-x-auto custom-scrollbar">
                          <div className="relative inline-flex items-stretch gap-3 min-w-max py-2">
                            <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-0.5 bg-gradient-to-r from-amber-400/60 via-indigo-400/60 to-fuchsia-400/60 pointer-events-none" />
                            {filteredTimeline.map((entry, idx) => {
                              const pCol = entry.trainee.colors?.primary || '#F59E0B';
                              const isEven = idx % 2 === 0;
                              return (
                                <div
                                  key={`${entry.trainee.id}-${entry.startYear}`}
                                  className={`relative z-10 w-36 flex flex-col items-center ${
                                    isEven ? 'pt-0 pb-10' : 'pt-10 pb-0'
                                  }`}
                                >
                                  <div
                                    className="w-full p-2.5 rounded-2xl bg-slate-900/95 light:bg-slate-50 border shadow-md flex flex-col items-center text-center gap-1.5"
                                    style={{ borderColor: `${pCol}88` }}
                                  >
                                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 text-[9px] font-mono font-black">
                                      {entry.activeLabel}
                                    </span>
                                    <div
                                      className="w-11 h-11 rounded-full overflow-hidden border-2 shadow"
                                      style={{ borderColor: pCol }}
                                    >
                                      <TraineePortrait
                                        trainee={entry.trainee}
                                        lookMode={portraitLook}
                                        alt={getName(entry.trainee)}
                                        className="w-full h-full"
                                        imgClassName="w-full h-full object-cover object-top"
                                      />
                                    </div>
                                    <div className="min-w-0 w-full">
                                      <span className="text-[9px] font-mono font-bold text-slate-400 light:text-slate-500 block">
                                        #{entry.rank} • {entry.decadeLabel}
                                      </span>
                                      <span className="text-[11px] font-black text-white light:text-slate-900 truncate block">
                                        {getName(entry.trainee)}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 light:text-slate-600 italic py-6 text-center">
                          No Oshis in your roster match the selected racing era filter.
                        </p>
                      )}
                    </div>
                  )}

                  {/* SLIDE 4 — Chromatic Oshi Aura Mixer & #1 Crown Reveal */}
                  {activeStep === 3 && (
                    <div
                      data-testid="wrapped-slide-4"
                      className="relative overflow-hidden rounded-3xl p-5 sm:p-6 border border-white/15 light:border-slate-200 space-y-5 shadow-xl transition-all"
                      style={{
                        background: activeOrbSwatch
                          ? `radial-gradient(circle at 20% 20%, ${activeOrbSwatch.primary}44, transparent 58%), radial-gradient(circle at 80% 80%, ${activeOrbSwatch.secondary}44, transparent 58%), rgba(10, 15, 32, 0.84)`
                          : `${wrapped.auraPalette.gradientCss}`,
                      }}
                    >
                      <div className="absolute inset-0 bg-slate-950/70 light:bg-white/75 backdrop-blur-xl pointer-events-none" />

                      <div className="relative z-10 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-2xl bg-fuchsia-500/20 light:bg-pink-100 border border-fuchsia-400/35 light:border-pink-200 flex items-center justify-center text-fuchsia-300 light:text-pink-600">
                              <Palette className="w-5 h-5" />
                            </div>
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-widest text-fuchsia-300 light:text-pink-600">
                                Slide 4 of 5 • Chromatic Aura Mixer
                              </span>
                              <h3 className="text-lg sm:text-xl font-black text-white light:text-slate-900">
                                {wrapped.auraPalette.paletteTitle}
                              </h3>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedOrbId(null)}
                            className="px-3 py-1.5 rounded-xl bg-white/[0.1] hover:bg-white/[0.18] light:bg-white light:hover:bg-slate-100 border border-white/20 light:border-slate-200 text-xs font-bold text-white light:text-slate-800 cursor-pointer transition-all"
                          >
                            Blend Top 5
                          </button>
                        </div>

                        {/* Top 5 Dual-Color Interactive Orbs */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                          {wrapped.auraPalette.swatches.map((sw) => {
                            const active = selectedOrbId === sw.traineeId;
                            return (
                              <button
                                key={`${sw.rank}-${sw.traineeId}`}
                                type="button"
                                onClick={() => setSelectedOrbId(sw.traineeId)}
                                className={`p-3 rounded-2xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                                  active
                                    ? 'bg-white/15 light:bg-white border-white shadow-lg scale-[1.03]'
                                    : 'bg-slate-950/60 light:bg-white/80 border-white/15 light:border-slate-200 hover:border-white/40'
                                }`}
                              >
                                <span
                                  className="w-11 h-11 rounded-full border-2 border-white/40 shadow-lg"
                                  style={{
                                    background: `linear-gradient(135deg, ${sw.primary} 50%, ${sw.secondary} 50%)`,
                                    boxShadow: `0 0 20px -4px ${sw.primary}`,
                                  }}
                                />
                                <div className="text-center min-w-0 w-full">
                                  <span className="text-[9px] font-mono font-black text-amber-300 light:text-amber-700 block">
                                    #{sw.rank}
                                  </span>
                                  <span className="text-[11px] font-bold text-white light:text-slate-900 truncate block">
                                    {sw.name}
                                  </span>
                                  <span className="text-[9px] font-mono text-slate-300 light:text-slate-600 block">
                                    {sw.primary}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Mystery Teaser Card -> Spring Reveal of #1 Crowned Oshi */}
                        {crowned && wrapped.topOshiTeaser && (
                          <div className="p-5 rounded-3xl bg-slate-950/75 light:bg-white/90 border border-white/15 light:border-slate-200 shadow-2xl">
                            {!revealedTopOshi ? (
                              <div className="flex flex-col md:flex-row items-center justify-between gap-5">
                                <div className="flex items-center gap-4">
                                  <div
                                    className="w-20 h-20 rounded-2xl border-2 flex items-center justify-center shrink-0"
                                    style={{
                                      borderColor: wrapped.topOshiTeaser.primaryHex,
                                      background: `linear-gradient(135deg, ${wrapped.topOshiTeaser.primaryHex}33, ${wrapped.topOshiTeaser.secondaryHex}33)`,
                                    }}
                                  >
                                    <Lock className="w-8 h-8 text-amber-300 light:text-amber-600" />
                                  </div>
                                  <div className="space-y-1.5">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 light:bg-amber-100 text-amber-200 light:text-amber-800 text-[10px] font-black uppercase tracking-wider">
                                      <Crown className="w-3 h-3" />
                                      <span>Your #1 Crowned Oshi Clues</span>
                                    </span>
                                    <p className="text-xs sm:text-sm italic text-slate-200 light:text-slate-700 max-w-xl">
                                      &ldquo;{wrapped.topOshiTeaser.maskedQuote}&rdquo;
                                    </p>
                                    <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-300 light:text-slate-600">
                                      <span>🏠 {wrapped.topOshiTeaser.dormitory}</span>
                                      <span>• 📏 {wrapped.topOshiTeaser.heightLabel}</span>
                                      <span>• 🎂 {wrapped.topOshiTeaser.birthday}</span>
                                    </div>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setRevealedTopOshi(true)}
                                  data-keep-white="true"
                                  className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-pink-500 to-fuchsia-500 hover:from-amber-400 hover:to-fuchsia-400 text-white text-xs sm:text-sm font-black shadow-lg shadow-pink-500/30 transition-all active:scale-95 shrink-0 cursor-pointer"
                                >
                                  ✨ Reveal My #1 Crowned Oshi
                                </button>
                              </div>
                            ) : (
                              <motion.div
                                initial={{ scale: 0.84, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                                className="flex flex-col sm:flex-row items-center gap-5"
                              >
                                <div
                                  className="w-28 h-28 rounded-3xl overflow-hidden border-2 shrink-0 shadow-2xl"
                                  style={{ borderColor: crownedPrimary }}
                                >
                                  <TraineePortrait
                                    trainee={crowned}
                                    lookMode={portraitLook}
                                    priority
                                    themeIntensity="rich"
                                    alt={getName(crowned)}
                                    className="w-full h-full"
                                    imgClassName="w-full h-full object-cover object-top"
                                    emojiClassName="text-5xl"
                                  />
                                </div>
                                <div className="space-y-2 text-center sm:text-left">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 light:bg-amber-100 border border-amber-300/40 light:border-amber-300 text-amber-200 light:text-amber-800 text-[10px] font-black uppercase tracking-wider">
                                    <Crown className="w-3 h-3" />
                                    <span>Crowned #1 Oshi Revealed</span>
                                  </span>
                                  <h4 className="text-2xl font-black text-white light:text-slate-900">
                                    {getName(crowned)}
                                  </h4>
                                  {crowned.bio?.introQuote && (
                                    <p className="text-xs sm:text-sm italic text-slate-200 light:text-slate-700">
                                      &ldquo;{crowned.bio.introQuote}&rdquo;
                                    </p>
                                  )}
                                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] font-mono text-slate-300 light:text-slate-600">
                                    <span>{crownedPrimary}</span>
                                    <span>·</span>
                                    <span>{crownedSecondary}</span>
                                    <span>·</span>
                                    <span>Outfit: {portraitLook === 'casual' ? 'Casual' : 'Race'}</span>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SLIDE 5 — Fandom Collector Stamp Press */}
                  {activeStep === 4 && (
                    <div
                      data-testid="wrapped-slide-5"
                      className="rounded-3xl p-5 sm:p-6 border border-white/15 light:border-slate-200 bg-gradient-to-br from-slate-900/75 via-pink-950/30 to-amber-950/25 light:from-white light:via-pink-50/40 light:to-amber-50/40 space-y-5 shadow-xl"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-2xl bg-amber-500/20 light:bg-amber-100 border border-amber-400/35 light:border-amber-200 flex items-center justify-center text-amber-300 light:text-amber-700">
                            <Award className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 light:text-amber-700">
                              Slide 5 of 5 • Official Certification
                            </span>
                            <h3 className="text-lg sm:text-xl font-black text-white light:text-slate-900">
                              Fandom Collector Stamp Press
                            </h3>
                          </div>
                        </div>
                      </div>

                      {/* Rarity Collector Breakdown */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-4 rounded-2xl bg-slate-950/60 light:bg-white border border-amber-400/30 light:border-amber-200">
                          <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 light:text-amber-700">
                            3★ Headliners
                          </span>
                          <p className="text-2xl font-black text-white light:text-slate-900 mt-1">
                            {wrapped.trainerStamp.rarityBreakdown.star3}
                          </p>
                        </div>
                        <div className="p-4 rounded-2xl bg-slate-950/60 light:bg-white border border-cyan-400/30 light:border-cyan-200">
                          <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300 light:text-cyan-700">
                            1★ &amp; 2★ Favorites
                          </span>
                          <p className="text-2xl font-black text-white light:text-slate-900 mt-1">
                            {wrapped.trainerStamp.rarityBreakdown.star1 +
                              wrapped.trainerStamp.rarityBreakdown.star2}
                          </p>
                        </div>
                        <div className="p-4 rounded-2xl bg-slate-950/60 light:bg-white border border-fuchsia-400/30 light:border-fuchsia-200">
                          <span className="text-[10px] font-black uppercase tracking-wider text-fuchsia-300 light:text-fuchsia-700">
                            Upcoming / NPC / Staff
                          </span>
                          <p className="text-2xl font-black text-white light:text-slate-900 mt-1">
                            {wrapped.trainerStamp.rarityBreakdown.special}
                          </p>
                        </div>
                      </div>

                      {/* Interactive Trainer License Card + Slamming Foil Stamp */}
                      <div className="relative p-6 rounded-3xl bg-slate-950/80 light:bg-white border-2 border-pink-400/40 light:border-pink-300 overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-5 shadow-2xl">
                        <div className="space-y-2 max-w-xl">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-pink-500/20 light:bg-pink-100 border border-pink-400/40 light:border-pink-300 text-pink-200 light:text-pink-700 text-[10px] font-black tracking-wider">
                            <Stamp className="w-3 h-3" />
                            <span>{wrapped.trainerStamp.badge}</span>
                          </span>
                          <h4 className="text-xl sm:text-2xl font-black text-white light:text-slate-900">
                            {wrapped.trainerStamp.title}
                          </h4>
                          <p className="text-xs sm:text-sm text-slate-300 light:text-slate-600 leading-relaxed">
                            {wrapped.trainerStamp.subtitle}
                          </p>
                        </div>

                        <div className="flex flex-col items-center gap-3 shrink-0">
                          {stampPressed && (
                            <motion.div
                              initial={{ scale: 2.3, opacity: 0, rotate: -18 }}
                              animate={{ scale: 1, opacity: 1, rotate: -7 }}
                              transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                              className="px-4 py-2 rounded-2xl border-4 border-double border-amber-400 bg-gradient-to-br from-rose-600/90 to-amber-500/90 text-white font-black text-xs tracking-widest uppercase shadow-xl"
                            >
                              ✓ CERTIFIED TRACEN LICENSE
                            </motion.div>
                          )}

                          <button
                            type="button"
                            onClick={handleStampPress}
                            data-keep-white="true"
                            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-pink-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-white text-xs sm:text-sm font-black shadow-lg shadow-pink-500/30 transition-all active:scale-95 cursor-pointer"
                          >
                            🔏 Stamp My Trainer License
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}

            {/* FINAL STAGE (activeStep === 5) & ALWAYS-MOUNTED EXPORTABLE BENTO CANVAS */}
            <div
              className={
                activeStep === 5
                  ? 'flex justify-center items-start overflow-x-auto custom-scrollbar'
                  : 'fixed -left-[12000px] top-0 pointer-events-none opacity-100'
              }
            >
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
                        tabIndex={activeStep === 5 ? 0 : -1}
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
                                Smol:{' '}
                                <strong className="text-white">
                                  {getName(wrapped.extremes.shortest.trainee)}
                                </strong>
                              </span>
                              <span className="font-mono font-black text-cyan-200 shrink-0">
                                {wrapped.extremes.shortest.heightCm}cm
                              </span>
                            </div>
                          )}
                          {wrapped.extremes.tallest && (
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-slate-300 truncate">
                                Tall:{' '}
                                <strong className="text-white">
                                  {getName(wrapped.extremes.tallest.trainee)}
                                </strong>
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
                            80s–90s Golden: {wrapped.eraAffinity.golden90s.pct}% (
                            {wrapped.eraAffinity.golden90s.count})
                          </span>
                          <span className="text-indigo-200">
                            2000s Heisei: {wrapped.eraAffinity.heisei2000s.pct}% (
                            {wrapped.eraAffinity.heisei2000s.count})
                          </span>
                          <span className="text-fuchsia-200">
                            2010s+ Reiwa: {wrapped.eraAffinity.reiwa2010s.pct}% (
                            {wrapped.eraAffinity.reiwa2010s.count})
                          </span>
                        </div>
                      </div>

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
                            Ritto: {wrapped.dormitoryShare.ritto.pct}% (
                            {wrapped.dormitoryShare.ritto.count})
                          </span>
                          <span className="text-cyan-200">
                            Miho: {wrapped.dormitoryShare.miho.pct}% (
                            {wrapped.dormitoryShare.miho.count})
                          </span>
                          <span className="text-rose-200">
                            Off-Campus: {wrapped.dormitoryShare.offCampus.pct}% (
                            {wrapped.dormitoryShare.offCampus.count})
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
          </div>
        )}
      </div>

      {/* Bottom Story Footer Navigation Bar */}
      {wrapped.rankedCount > 0 && (
        <div className="px-4 sm:px-6 py-3 border-t border-white/10 light:border-slate-200 bg-white/[0.03] light:bg-white/75 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={activeStep === 0}
            onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
            className="px-3.5 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 text-xs font-bold text-slate-100 light:text-slate-800 flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <span className="text-[11px] font-mono text-slate-300 light:text-slate-600 text-center truncate">
            {activeStep < 5
              ? `${SLIDE_META[activeStep].title} (${activeStep + 1} / 5)`
              : 'Final Shareable Wrapped Recap Card'}
          </span>

          {activeStep < 5 ? (
            <button
              type="button"
              onClick={() => setActiveStep((prev) => Math.min(5, prev + 1))}
              data-keep-white="true"
              className="px-3.5 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-pink-500/20 cursor-pointer transition-all"
            >
              <span>{activeStep === 4 ? 'Recap Card' : 'Next'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReplayStory}
              className="px-3.5 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 text-xs font-bold text-slate-100 light:text-slate-800 flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay Story</span>
            </button>
          )}
        </div>
      )}
    </ModalShell>
  );
};
