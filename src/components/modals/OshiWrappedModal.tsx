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
} from 'lucide-react';
import {
  Trainee,
  TerminologyMode,
  PortraitLookMode,
  AptitudeGrade,
  TERMINOLOGY,
} from '../../types/trainee';
import { OshiSlot, AnalysisResult } from '../../utils/calculator';
import { getTraineePortrait, getTraineeCategory } from '../../utils/traineeHelpers';
import {
  buildOshiWrapped,
  AptitudeSpecialtyKey,
  ChronologicalTimelineEntry,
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

type WrappedFormat = 'landscape' | 'portrait';
type LockerTab = 'dormitories' | 'height' | 'threeSizes' | 'shoes' | 'weight';
type HeightBracketKey = 'short' | 'midfield' | 'tall';
type ThreeSizesBracketKey = 'petite' | 'midfield' | 'grand';
type EraFilterKey = 'all' | '80s–90s' | '2000s' | '2010s+';

const SLIDE_META = [
  { id: 'dna', shortLabel: '1. DNA', title: 'Racing & Aptitude DNA' },
  { id: 'campus', shortLabel: '2. Campus', title: 'Tracen Campus & Locker Room' },
  { id: 'timeline', shortLabel: '3. Timeline', title: 'IRL Racing Timeline' },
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

const TIMELINE_ZOOM_STEPS = [0.6, 0.8, 1, 1.35, 1.8, 2.4] as const;

function stepZoomValue(curr: number, direction: -1 | 1): number {
  let nearestIdx = 0;
  let bestDiff = Infinity;
  TIMELINE_ZOOM_STEPS.forEach((step, idx) => {
    const d = Math.abs(step - curr);
    if (d < bestDiff) {
      bestDiff = d;
      nearestIdx = idx;
    }
  });
  const nextIdx = Math.max(
    0,
    Math.min(TIMELINE_ZOOM_STEPS.length - 1, nearestIdx + direction)
  );
  return TIMELINE_ZOOM_STEPS[nextIdx];
}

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

const APTITUDE_GRADE_ORDER: Record<AptitudeGrade, number> = {
  S: 8,
  A: 7,
  B: 6,
  C: 5,
  D: 4,
  E: 3,
  F: 2,
  G: 1,
};

function getSignatureStyleLabel(trainee: Trainee, mode: TerminologyMode): string {
  const dict = TERMINOLOGY[mode];
  const styleEntries = [
    { label: dict.style.front, score: APTITUDE_GRADE_ORDER[trainee.style.front] || 0 },
    { label: dict.style.pace, score: APTITUDE_GRADE_ORDER[trainee.style.pace] || 0 },
    { label: dict.style.late, score: APTITUDE_GRADE_ORDER[trainee.style.late] || 0 },
    { label: dict.style.end, score: APTITUDE_GRADE_ORDER[trainee.style.end] || 0 },
  ].sort((a, b) => b.score - a.score);

  const turfScore = APTITUDE_GRADE_ORDER[trainee.surface.turf] || 0;
  const dirtScore = APTITUDE_GRADE_ORDER[trainee.surface.dirt] || 0;
  const bestSurface = dirtScore > turfScore ? dict.surface.dirt : dict.surface.turf;

  return `${bestSurface} · ${styleEntries[0].label}`;
}

/**
 * Shared Y coordinate helper for the Shoe Size Chart using true zero-baseline proportional scaling.
 * Scales uniformly by (cm / maxScaleCm) so both height and width preserve exact physical ratios.
 */
function shoeCmToY(cm: number, maxScaleCm: number = 28): number {
  const floorY = 156;
  const maxSolePx = 128;
  const scale = Math.max(0.15, Math.min(1.05, cm / Math.max(20, maxScaleCm)));
  return floorY - scale * maxSolePx;
}

/**
 * Computes natural anime-proportioned figure paths for Bust (Side Profile),
 * Waist (Organic Top-Down Shape), and Hip (Proportional scaleX Front Silhouette).
 */
export function buildParametricUmaSvg(bust: number, waist: number, hip: number) {
  // 1. Side Profile • Bust (B): gentle upper back curve + smooth rounded chest projection -> ribcage taper
  const spineX = 56;
  const bustScale = bust / 80;
  const chestReach = spineX + 28 * bustScale + Math.max(0, bust - 68) * 0.72;
  const sideWaistX = spineX + 18 + Math.max(0, waist - 48) * 0.45;
  const sideProfilePath = [
    `M ${spineX} 26`,
    // Graceful upper-back S-curve
    `C ${spineX - 5} 42, ${spineX - 8} 68, ${spineX - 4} 96`,
    `C ${spineX - 2} 114, ${spineX - 4} 130, ${spineX - 2} 142`,
    // Front lower ribcage & waist taper
    `L ${sideWaistX} 142`,
    `C ${sideWaistX - 1} 124, ${sideWaistX - 2} 112, ${sideWaistX} 102`,
    // Smooth rounded chest projection curve into collarbone & neck
    `C ${chestReach - 3} 94, ${chestReach + 4} 78, ${chestReach} 66`,
    `C ${chestReach - 5} 53, ${spineX + 24} 42, ${spineX + 15} 31`,
    `L ${spineX + 12} 26 Z`,
  ].join(' ');

  // 2. Waist Shape • Waist (W): natural soft rounded top-down torso contour with subtle spinal dip
  const wScale = waist / 55;
  const wRx = 34 * wScale;
  const wRy = 23 * wScale;
  const wCx = 90;
  const wCy = 84;
  const dipY = wCy - wRy * 0.82; // subtle spinal dip along back wall
  const waistShapePath = [
    `M ${wCx} ${dipY}`,
    // Right back shoulder blade -> right flank -> rounded front curve
    `C ${wCx + wRx * 0.48} ${wCy - wRy * 1.06}, ${wCx + wRx} ${wCy - wRy * 0.52}, ${wCx + wRx} ${wCy}`,
    `C ${wCx + wRx} ${wCy + wRy * 0.68}, ${wCx + wRx * 0.56} ${wCy + wRy}, ${wCx} ${wCy + wRy}`,
    // Rounded front curve -> left flank -> left back -> spinal dip
    `C ${wCx - wRx * 0.56} ${wCy + wRy}, ${wCx - wRx} ${wCy + wRy * 0.68}, ${wCx - wRx} ${wCy}`,
    `C ${wCx - wRx} ${wCy - wRy * 0.52}, ${wCx - wRx * 0.48} ${wCy - wRy * 1.06}, ${wCx} ${dipY} Z`,
  ].join(' ');

  // 3. Front Silhouette • Hip (H): true proportional scaleX = hip / 76 (~26% difference H69 vs H87)
  const frontCx = 90;
  const hipScaleX = hip / 76;
  const waistScaleX = waist / 55;
  const halfWaist = 16 * waistScaleX;
  const halfHip = 26 * hipScaleX;
  const halfThigh = Math.max(12, halfHip * 0.58);
  const hipLineY = 92;
  const frontProfilePath = [
    `M ${frontCx - halfWaist * 0.92} 36`,
    // Smooth natural waist pinch -> gentle hip curve -> tapered thigh
    `C ${frontCx - halfWaist} 48, ${frontCx - halfWaist * 0.96} 56, ${frontCx - halfWaist} 62`,
    `C ${frontCx - halfHip * 0.86} 72, ${frontCx - halfHip} 82, ${frontCx - halfHip} ${hipLineY}`,
    `C ${frontCx - halfHip} 109, ${frontCx - halfThigh * 1.08} 126, ${frontCx - halfThigh} 146`,
    `L ${frontCx - 4} 146 C ${frontCx - 3} 126, ${frontCx - 2} 112, ${frontCx} 112`,
    `C ${frontCx + 2} 112, ${frontCx + 3} 126, ${frontCx + 4} 146`,
    `L ${frontCx + halfThigh} 146`,
    `C ${frontCx + halfThigh * 1.08} 126, ${frontCx + halfHip} 109, ${frontCx + halfHip} ${hipLineY}`,
    `C ${frontCx + halfHip} 82, ${frontCx + halfHip * 0.86} 72, ${frontCx + halfWaist} 62`,
    `C ${frontCx + halfWaist * 0.96} 56, ${frontCx + halfWaist} 48, ${frontCx + halfWaist * 0.92} 36 Z`,
  ].join(' ');

  return {
    spineX,
    chestReach,
    sideWaistX,
    sideProfilePath,
    wCx,
    wCy,
    wRx,
    wRy,
    waistShapePath,
    frontCx,
    halfWaist,
    halfHip,
    hipLineY,
    frontProfilePath,
  };
}

/**
 * Pure outer-perimeter Umamusume silhouette standing flush at Ground (y = 0).
 * Gently rounded horse ears peak at y = -175 so scaling by (heightCm / 175) maps directly to heightCm.
 * Right pleated skirt closes symmetrically to the right leg, while a separate curved horse tail plume emerges behind the waist/hip.
 */
function UmaFullBodyLineArtSvg({ primaryColor }: { primaryColor: string }) {
  return (
    <g
      fill="none"
      stroke={primaryColor}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Symmetrical outer-perimeter Umamusume body + flared pleated skirt */}
      <path
        d="M -3.5 -160
           Q 0 -161.2 3.5 -160
           C 4.8 -166, 6.4 -172.2, 8.3 -174.1
           Q 9.8 -176.1, 11.1 -173.7
           C 12.6 -170.5, 12.8 -163.5, 11.8 -155.5
           C 15.8 -150, 16.5 -137.5, 11.2 -131
           Q 8.5 -128.8, 13.8 -124
           C 15 -118, 13.4 -105.5, 8.2 -95
           C 11.8 -84.5, 14.8 -72, 16.8 -59.8
           Q 12.8 -57.5, 8.5 -58
           C 8.2 -46, 7 -36, 6.4 -29
           C 6.8 -20, 5.4 -9.5, 4.9 -3.8
           L 7.2 0
           L 2.2 0
           C 2.2 -14, 2.1 -34, 1.4 -54.5
           Q 0 -57.2, -1.4 -54.5
           C -2.1 -34, -2.2 -14, -2.2 0
           L -7.2 0
           L -4.9 -3.8
           C -5.4 -9.5, -6.8 -20, -6.4 -29
           C -7 -36, -8.2 -46, -8.5 -58
           Q -12.8 -57.5, -16.8 -59.8
           C -14.8 -72, -11.8 -84.5, -8.2 -95
           C -13.4 -105.5, -15 -118, -13.8 -124
           Q -8.5 -128.8, -11.2 -131
           C -16.5 -137.5, -15.8 -150, -11.8 -155.5
           C -12.8 -163.5, -12.6 -170.5, -11.1 -173.7
           Q -9.8 -176.1, -8.3 -174.1
           C -6.4 -172.2, -4.8 -166, -3.5 -160 Z"
      />
      {/* Distinct flowing horse tail emerging behind right waist/hip outside the skirt */}
      <path
        d="M 11.5 -82.5
           C 21 -86, 29.5 -74, 29.5 -54
           C 29.5 -40, 26 -29, 21.6 -22.5
           Q 20 -20.5, 19.6 -23.2
           C 22.4 -37.5, 22 -58, 14.3 -72"
      />
    </g>
  );
}

/**
 * Pure outer-perimeter Left (L) & Right (R) shoe sole outline (toe at y = -100, heel at y = 0).
 * Renders only the clean exterior outline and centered L / R letter.
 */
function UmaFootprintSvg({
  side,
  strokeColor,
}: {
  side: 'left' | 'right';
  strokeColor: string;
}) {
  const scaleX = side === 'left' ? 1 : -1;
  return (
    <g transform={`scale(${scaleX}, 1)`}>
      <path
        d="M 6 -100
           C 14 -100, 18 -88, 16 -74
           C 14 -63, 4 -54, 4 -41
           C 4 -30, 12 -22, 11 -10
           C 10 -2, 5 0, 0 0
           C -8 0, -13 -6, -13 -18
           C -13 -32, -16 -46, -16 -64
           C -16 -77, -13 -88, -6 -95
           C -2 -98, 2 -100, 6 -100 Z"
        fill="none"
        stroke={strokeColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x={side === 'right' ? 4 : -4}
        y={-46}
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
  const timelineScrollRef = useRef<HTMLDivElement>(null);
  const stampTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const lastWheelZoomAtRef = useRef<number>(0);
  const prevTimelineZoomRef = useRef<number>(1);

  const [activeStep, setActiveStep] = useState<number>(0);
  const [format, setFormat] = useState<WrappedFormat>('landscape');
  const [isExporting, setIsExporting] = useState(false);
  const [exportedOnce, setExportedOnce] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const [selectedSpecialty, setSelectedSpecialty] = useState<AptitudeSpecialtyKey>('Front');
  const [selectedDorm, setSelectedDorm] = useState<'ritto' | 'miho' | 'offCampus'>('ritto');
  const [lockerTab, setLockerTab] = useState<LockerTab>('dormitories');
  const [selectedHeightBracket, setSelectedHeightBracket] = useState<HeightBracketKey>('short');
  const [selectedHeightTraineeId, setSelectedHeightTraineeId] = useState<string | null>(null);
  const [selectedThreeSizesBracket, setSelectedThreeSizesBracket] =
    useState<ThreeSizesBracketKey>('petite');
  const [selectedThreeSizesTraineeId, setSelectedThreeSizesTraineeId] = useState<string | null>(null);
  const [selectedAsymTraineeId, setSelectedAsymTraineeId] = useState<string | null>(null);
  const [eraFilter, setEraFilter] = useState<EraFilterKey>('all');
  const [selectedTimelineId, setSelectedTimelineId] = useState<string | null>(null);
  const [timelineZoom, setTimelineZoom] = useState<number>(1);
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
    setTimelineZoom(1);
    setLockerTab('dormitories');

    const firstPopulatedSpecialty =
      wrapped.aptitudeDNA.dominantStyle?.label ||
      SPECIALTY_KEYS.find((k) => wrapped.aptitudeDNA.membersBySpecialty[k].length > 0) ||
      'Front';
    setSelectedSpecialty(firstPopulatedSpecialty);

    if (wrapped.dormitoryMembers.ritto.length > 0) setSelectedDorm('ritto');
    else if (wrapped.dormitoryMembers.miho.length > 0) setSelectedDorm('miho');
    else setSelectedDorm('offCampus');

    setSelectedHeightBracket('short');
    setSelectedHeightTraineeId(null);
    setSelectedThreeSizesBracket('petite');
    setSelectedThreeSizesTraineeId(null);
    setSelectedAsymTraineeId(wrapped.shoeCabinet.asymmetricList[0]?.trainee.id || null);
    setSelectedTimelineId(wrapped.chronologicalTimeline[0]?.trainee.id || null);
  }, [isOpen, wrapped]);

  // Clean up pending timers or drag listeners on unmount
  useEffect(() => {
    return () => {
      if (stampTimerRef.current) clearTimeout(stampTimerRef.current);
      if (dragCleanupRef.current) {
        dragCleanupRef.current();
        dragCleanupRef.current = null;
      }
    };
  }, []);

  // Keyboard navigation: Escape to close, ArrowLeft / ArrowRight to step slides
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

  const spotlightTimelineEntry: ChronologicalTimelineEntry | null = useMemo(() => {
    if (filteredTimeline.length === 0) return null;
    return (
      filteredTimeline.find((e) => e.trainee.id === selectedTimelineId) || filteredTimeline[0]
    );
  }, [filteredTimeline, selectedTimelineId]);

  // Zoom-aware zero-collision packing for IRL Racing Timeline
  const timelineLayout = useMemo(() => {
    const pxPerYear = Math.round(150 * timelineZoom);
    const activeId = spotlightTimelineEntry?.trainee.id || null;
    if (filteredTimeline.length === 0) {
      return {
        minYear: 1990,
        maxYear: 2022,
        pxPerYear,
        trackWidth: 860,
        lanes: [] as {
          entry: ChronologicalTimelineEntry;
          xStart: number;
          baseBarWidth: number;
          spanWidthPx: number;
          renderedCapsuleWidth: number;
          isSelected: boolean;
          lane: number;
        }[][],
        placementById: {} as Record<
          string,
          { xStart: number; baseBarWidth: number; spanWidthPx: number; renderedCapsuleWidth: number }
        >,
        yearTicks: [] as number[],
      };
    }

    const minYear = Math.min(...filteredTimeline.map((e) => e.startYear));
    const maxYear = Math.max(...filteredTimeline.map((e) => e.endYear));

    const rowEnds: number[] = [];
    const lanes: {
      entry: ChronologicalTimelineEntry;
      xStart: number;
      baseBarWidth: number;
      spanWidthPx: number;
      renderedCapsuleWidth: number;
      isSelected: boolean;
      lane: number;
    }[][] = [];
    const placementById: Record<
      string,
      { xStart: number; baseBarWidth: number; spanWidthPx: number; renderedCapsuleWidth: number }
    > = {};

    for (const item of filteredTimeline) {
      const displayName =
        mode === 'jp' ? item.trainee.nameJp || item.trainee.nameEn : item.trainee.nameEn;
      const estimatedLabelWidthPx = Math.max(
        210,
        Math.min(290, Math.round(145 + displayName.length * (mode === 'jp' ? 10 : 6.4)))
      );
      const xStart = (item.startYear - minYear) * pxPerYear;
      const spanWidthPx = (item.endYear - item.startYear + 1) * pxPerYear;
      const baseBarWidth = Math.max(spanWidthPx, estimatedLabelWidthPx);
      const isSelected = activeId === item.trainee.id;
      const renderedCapsuleWidth = isSelected ? baseBarWidth + 16 : baseBarWidth;

      let targetRow = rowEnds.findIndex((endX) => endX <= xStart);
      if (targetRow === -1) {
        targetRow = rowEnds.length;
        rowEnds.push(0);
        lanes.push([]);
      }

      lanes[targetRow].push({
        entry: item,
        xStart,
        baseBarWidth,
        spanWidthPx,
        renderedCapsuleWidth,
        isSelected,
        lane: targetRow,
      });
      placementById[item.trainee.id] = {
        xStart,
        baseBarWidth,
        spanWidthPx,
        renderedCapsuleWidth,
      };
      rowEnds[targetRow] = xStart + renderedCapsuleWidth + 16;
    }

    // Always render at least 5 swimlane tracks (growing dynamically if >5 simultaneous overlaps occur)
    while (lanes.length < 5) {
      lanes.push([]);
    }

    const yearTicks: number[] = [];
    for (let yr = minYear; yr <= maxYear + 1; yr += 1) {
      yearTicks.push(yr);
    }

    const maxCapsuleRight = rowEnds.length > 0 ? Math.max(...rowEnds) + 48 : 0;
    const trackWidth = Math.max(860, (maxYear - minYear + 2) * pxPerYear, maxCapsuleRight);

    return {
      minYear,
      maxYear,
      pxPerYear,
      trackWidth,
      lanes,
      placementById,
      yearTicks,
    };
  }, [filteredTimeline, timelineZoom, spotlightTimelineEntry, mode]);

  // Auto-center scroll horizontally when Slide 3 selection, Era filter, zoom, or step changes
  useEffect(() => {
    const zoomChanged = prevTimelineZoomRef.current !== timelineZoom;
    prevTimelineZoomRef.current = timelineZoom;
    if (!isOpen || activeStep !== 2 || !spotlightTimelineEntry) return;
    const viewport = timelineScrollRef.current;
    if (!viewport) return;
    const placement = timelineLayout.placementById[spotlightTimelineEntry.trainee.id];
    if (!placement) return;

    const timer = setTimeout(
      () => {
        const viewportWidth = viewport.clientWidth || 760;
        const targetLeft = Math.max(
          0,
          placement.xStart + 24 - viewportWidth / 2 + placement.renderedCapsuleWidth / 2
        );
        if (typeof viewport.scrollTo === 'function') {
          viewport.scrollTo({ left: targetLeft, behavior: zoomChanged ? 'auto' : 'smooth' });
        } else {
          viewport.scrollLeft = targetLeft;
        }
      },
      zoomChanged ? 0 : 45
    );

    return () => clearTimeout(timer);
  }, [isOpen, activeStep, spotlightTimelineEntry, timelineLayout, eraFilter, timelineZoom]);

  // Non-passive Ctrl/Cmd + Wheel and trackpad pinch zoom over Slide 3 timeline canvas
  useEffect(() => {
    if (!isOpen || activeStep !== 2) return;
    const viewport = timelineScrollRef.current;
    if (!viewport) return;

    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      if (e.deltaY === 0) return;

      const now = Date.now();
      if (now - lastWheelZoomAtRef.current < 120) return;
      lastWheelZoomAtRef.current = now;

      setTimelineZoom((curr) => stepZoomValue(curr, e.deltaY < 0 ? 1 : -1));
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
  }, [isOpen, activeStep, filteredTimeline.length]);

  const handleTimelineMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button')) return;

    const viewport = timelineScrollRef.current;
    if (!viewport) return;

    e.preventDefault();
    if (dragCleanupRef.current) {
      dragCleanupRef.current();
      dragCleanupRef.current = null;
    }

    const startX = e.clientX;
    const startY = e.clientY;
    const startScrollLeft = viewport.scrollLeft;
    const startScrollTop = viewport.scrollTop;

    const onMouseMove = (ev: MouseEvent) => {
      viewport.scrollLeft = startScrollLeft - (ev.clientX - startX);
      viewport.scrollTop = startScrollTop - (ev.clientY - startY);
    };

    const cleanup = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', cleanup);
      window.removeEventListener('blur', cleanup);
      dragCleanupRef.current = null;
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', cleanup);
    window.addEventListener('blur', cleanup);
  };

  const activeOrbSwatch = useMemo(() => {
    if (!selectedOrbId) return null;
    return wrapped.auraPalette.swatches.find((sw) => sw.traineeId === selectedOrbId) || null;
  }, [wrapped.auraPalette.swatches, selectedOrbId]);

  const collectorTierPreview = useMemo(() => {
    const ranked = slots
      .filter((s): s is { rank: number; trainee: Trainee } => s.trainee !== null)
      .sort((a, b) => a.rank - b.rank);
    const star3: Trainee[] = [];
    const lowStar: Trainee[] = [];
    const special: Trainee[] = [];

    for (const { trainee } of ranked) {
      const cat = getTraineeCategory(trainee);
      if (cat === 'upcoming' || cat === 'npc' || cat === 'human') {
        if (special.length < 4) special.push(trainee);
      } else if (trainee.baseRarity === 1 || trainee.baseRarity === 2) {
        if (lowStar.length < 4) lowStar.push(trainee);
      } else {
        if (star3.length < 4) star3.push(trainee);
      }
    }

    return { star3, lowStar, special };
  }, [slots]);

  const getName = (t: Trainee) => (mode === 'jp' ? t.nameJp || t.nameEn : t.nameEn);
  const crowned = wrapped.crownedOshi;
  const crownedPrimary = crowned?.colors?.primary || '#EC4899';
  const crownedSecondary = crowned?.colors?.secondary || '#6366F1';
  const isPortraitFormat = format === 'portrait';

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

  const handleReplay = () => {
    if (stampTimerRef.current) {
      clearTimeout(stampTimerRef.current);
      stampTimerRef.current = null;
    }
    setRevealedTopOshi(false);
    setStampPressed(false);
    setSelectedOrbId(null);
    setActiveStep(0);
  };

  const renderPortraitChip = (
    trainee: Trainee,
    badgeText?: string,
    options?: { isSelected?: boolean; onClick?: () => void }
  ) => {
    const rank = wrapped.ranksByTraineeId[trainee.id];
    const primary = trainee.colors?.primary || '#EC4899';
    const isSelected = Boolean(options?.isSelected);
    const chipContent = (
      <>
        <div
          className="w-7 h-7 rounded-full overflow-hidden shrink-0 border"
          style={{ borderColor: isSelected ? '#10b981' : primary }}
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
          <span className="text-[11px] font-bold text-slate-100 light:text-slate-800 whitespace-nowrap">
            {getName(trainee)}
          </span>
          {badgeText && (
            <span
              className={`text-[10px] font-mono shrink-0 ${
                isSelected
                  ? 'text-emerald-300 light:text-emerald-700 font-bold'
                  : 'text-slate-300 light:text-slate-600'
              }`}
            >
              {badgeText}
            </span>
          )}
        </div>
      </>
    );

    if (options?.onClick) {
      return (
        <button
          key={trainee.id}
          type="button"
          onClick={options.onClick}
          className={`inline-flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-full border shadow-sm shrink-0 transition-all cursor-pointer ${
            isSelected
              ? 'bg-emerald-500/20 light:bg-emerald-50 border-emerald-400 light:border-emerald-500 ring-2 ring-emerald-400/50 light:ring-emerald-400/40 shadow-[0_0_14px_-2px_rgba(16,185,129,0.75)]'
              : 'bg-slate-900/70 light:bg-white border-white/15 light:border-slate-200 hover:border-cyan-400/60 light:hover:border-cyan-400'
          }`}
          style={{ borderColor: isSelected ? '#10b981' : `${primary}55` }}
        >
          {chipContent}
        </button>
      );
    }

    return (
      <div
        key={trainee.id}
        className="inline-flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-full bg-slate-900/70 light:bg-white border border-white/15 light:border-slate-200 shadow-sm shrink-0"
        style={{ borderColor: `${primary}55` }}
      >
        {chipContent}
      </div>
    );
  };

  // Exact height mapping: Ground at y=226, UmaFullBodyLineArtSvg ear crest at y=-175 scaled by (cm/175)*1.15
  const heightCmToTopY = (cm: number) => 226 - cm * 1.15;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="oshi-wrapped-modal-title"
      backdropClassName="bg-black/55 light:bg-slate-900/35 backdrop-blur-md p-2.5 sm:p-4 select-none"
      panelClassName="glass-modal relative w-full max-w-5xl h-[700px] max-h-[94vh] border rounded-3xl overflow-hidden flex flex-col my-auto text-slate-100 light:text-slate-900"
    >
      {/* Top Modal Control Header (Pinned) */}
      <div className="px-4 sm:px-6 pt-3.5 pb-3 border-b border-white/10 light:border-slate-200 bg-white/[0.03] light:bg-white/70 shrink-0 space-y-2.5">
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
                Top {wrapped.rankedCount} Interactive Highlights &amp; Shareable Fandom Recap
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Landscape (900x540) | Portrait (540x900) Toggle shown ONLY on Final Recap Card */}
            {activeStep === 5 && (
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
                  <span className="relative z-10">Landscape (900×540)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('portrait')}
                  data-keep-white={format === 'portrait' ? 'true' : undefined}
                  className={`relative px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    format === 'portrait'
                      ? 'text-white'
                      : 'text-slate-300 light:text-slate-600 hover:text-white light:hover:text-slate-900'
                  }`}
                >
                  {format === 'portrait' && (
                    <motion.span
                      layoutId="wrapped-format-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-cyan-600 shadow-sm"
                    />
                  )}
                  <Smartphone className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">Portrait (540×900)</span>
                </button>
              </div>
            )}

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
                onClick={handleReplay}
                className="px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 text-slate-100 light:text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-pink-300 light:text-pink-600" />
                <span>Replay Highlights</span>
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

        {/* Segmented Progress Bar + Recap Card Pill */}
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

          <div
            className="flex-1 min-w-[210px] grid grid-cols-5 gap-1.5"
            role="tablist"
            aria-label="Wrapped slides"
          >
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

      {/* Main Content Stage (Zero Vertical Scrollbars Across Slides & Both Recap Ratios) */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col bg-[#040711]/70 light:bg-[#eef2f7]/80">
        {wrapped.rankedCount === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-3">
            <Sparkles className="w-10 h-10 text-pink-400" />
            <h3 className="text-lg font-black text-white light:text-slate-900">
              No Ranked Oshis Yet
            </h3>
            <p className="text-sm text-slate-300 light:text-slate-600 max-w-md mx-auto">
              Assign trainees to your Top 50 roster first to unlock your interactive Oshi Wrapped highlights and shareable Recap Card.
            </p>
          </div>
        ) : (
          <>
            {activeStep < 5 && (
              <div className="flex-1 min-h-0 p-4 sm:p-5 flex flex-col justify-center overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full flex flex-col justify-center"
                  >
                    {/* SLIDE 1 — Racing & Aptitude DNA */}
                    {activeStep === 0 && (
                      <div
                        data-testid="wrapped-slide-1"
                        className="h-full w-full rounded-3xl p-4 sm:p-5 border border-white/15 light:border-slate-200 bg-gradient-to-br from-slate-900/75 via-indigo-950/35 to-pink-950/30 light:from-white light:via-pink-50/50 light:to-indigo-50/50 flex flex-col justify-between gap-4 shadow-xl overflow-hidden"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-2xl bg-pink-500/20 light:bg-pink-100 border border-pink-400/35 light:border-pink-200 flex items-center justify-center text-pink-300 light:text-pink-600">
                              <Dna className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-widest text-pink-300 light:text-pink-600">
                                Slide 1 of 5 • Scope: Top {analysis.scope}
                              </span>
                              <h3 className="text-base sm:text-lg font-black text-white light:text-slate-900">
                                Racing &amp; Aptitude DNA
                              </h3>
                            </div>
                          </div>
                          <span className="px-3 py-1 rounded-full bg-white/[0.08] light:bg-slate-100 border border-white/15 light:border-slate-200 text-xs font-bold text-slate-200 light:text-slate-700">
                            {analysis.archetype.title}
                          </span>
                        </div>

                        {/* Dominant Style / Distance / Surface Trio */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 shrink-0">
                          <div className="p-3.5 rounded-2xl bg-slate-950/60 light:bg-white border border-pink-500/25 light:border-pink-200 space-y-2 shadow-sm">
                            <span className="text-[10px] font-black uppercase tracking-wider text-pink-300 light:text-pink-600">
                              Dominant Running Style
                            </span>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-lg font-black text-white light:text-slate-900">
                                {wrapped.aptitudeDNA.dominantStyle?.displayLabel || 'Balanced'}
                              </span>
                              {wrapped.aptitudeDNA.dominantStyle && (
                                <span className="text-sm font-mono font-black text-pink-300 light:text-pink-600">
                                  {wrapped.aptitudeDNA.dominantStyle.pct}%
                                </span>
                              )}
                            </div>
                            <div className="space-y-1.5">
                              <div className="h-2 rounded-full overflow-hidden flex bg-slate-800 light:bg-slate-200">
                                <div
                                  style={{ width: `${wrapped.aptitudeDNA.stylePct.front}%` }}
                                  className="bg-emerald-400 h-full"
                                />
                                <div
                                  style={{ width: `${wrapped.aptitudeDNA.stylePct.pace}%` }}
                                  className="bg-amber-400 h-full"
                                />
                                <div
                                  style={{ width: `${wrapped.aptitudeDNA.stylePct.late}%` }}
                                  className="bg-purple-400 h-full"
                                />
                                <div
                                  style={{ width: `${wrapped.aptitudeDNA.stylePct.end}%` }}
                                  className="bg-rose-400 h-full"
                                />
                              </div>
                              <div className="grid grid-cols-4 gap-1 text-[10px] font-mono">
                                <span className="flex items-center gap-1 text-emerald-300 light:text-emerald-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                                  FR {wrapped.aptitudeDNA.stylePct.front}%
                                </span>
                                <span className="flex items-center gap-1 text-amber-300 light:text-amber-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                                  PC {wrapped.aptitudeDNA.stylePct.pace}%
                                </span>
                                <span className="flex items-center gap-1 text-purple-300 light:text-purple-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400 shrink-0" />
                                  LS {wrapped.aptitudeDNA.stylePct.late}%
                                </span>
                                <span className="flex items-center gap-1 text-rose-300 light:text-rose-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                                  EC {wrapped.aptitudeDNA.stylePct.end}%
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="p-3.5 rounded-2xl bg-slate-950/60 light:bg-white border border-indigo-500/25 light:border-indigo-200 space-y-2 shadow-sm">
                            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300 light:text-indigo-600">
                              Dominant Distance
                            </span>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-lg font-black text-white light:text-slate-900">
                                {wrapped.aptitudeDNA.dominantDistance?.displayLabel || 'Versatile'}
                              </span>
                              {wrapped.aptitudeDNA.dominantDistance && (
                                <span className="text-sm font-mono font-black text-indigo-300 light:text-indigo-600">
                                  {wrapped.aptitudeDNA.dominantDistance.pct}%
                                </span>
                              )}
                            </div>
                            <div className="space-y-1.5">
                              <div className="h-2 rounded-full overflow-hidden flex bg-slate-800 light:bg-slate-200">
                                <div
                                  style={{ width: `${wrapped.aptitudeDNA.distPct.short}%` }}
                                  className="bg-pink-400 h-full"
                                />
                                <div
                                  style={{ width: `${wrapped.aptitudeDNA.distPct.mile}%` }}
                                  className="bg-sky-400 h-full"
                                />
                                <div
                                  style={{ width: `${wrapped.aptitudeDNA.distPct.medium}%` }}
                                  className="bg-indigo-400 h-full"
                                />
                                <div
                                  style={{ width: `${wrapped.aptitudeDNA.distPct.long}%` }}
                                  className="bg-amber-400 h-full"
                                />
                              </div>
                              <div className="grid grid-cols-4 gap-1 text-[10px] font-mono">
                                <span className="flex items-center gap-1 text-pink-300 light:text-pink-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-pink-400 shrink-0" />
                                  SP {wrapped.aptitudeDNA.distPct.short}%
                                </span>
                                <span className="flex items-center gap-1 text-sky-300 light:text-sky-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                                  MI {wrapped.aptitudeDNA.distPct.mile}%
                                </span>
                                <span className="flex items-center gap-1 text-indigo-300 light:text-indigo-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                                  MD {wrapped.aptitudeDNA.distPct.medium}%
                                </span>
                                <span className="flex items-center gap-1 text-amber-300 light:text-amber-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                                  LG {wrapped.aptitudeDNA.distPct.long}%
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="p-3.5 rounded-2xl bg-slate-950/60 light:bg-white border border-emerald-500/25 light:border-emerald-200 space-y-2 shadow-sm">
                            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 light:text-emerald-700">
                              Preferred Surface
                            </span>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-lg font-black text-white light:text-slate-900">
                                {wrapped.aptitudeDNA.dominantSurface?.displayLabel || 'Turf & Dirt'}
                              </span>
                              {wrapped.aptitudeDNA.dominantSurface && (
                                <span className="text-sm font-mono font-black text-emerald-300 light:text-emerald-700">
                                  {wrapped.aptitudeDNA.dominantSurface.pct}%
                                </span>
                              )}
                            </div>
                            <div className="space-y-1.5">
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
                              <div className="flex justify-between text-[10px] font-mono">
                                <span className="flex items-center gap-1 text-emerald-300 light:text-emerald-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                                  Turf {wrapped.aptitudeDNA.surfPct.turf}%
                                </span>
                                <span className="flex items-center gap-1 text-amber-300 light:text-amber-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                                  Dirt {wrapped.aptitudeDNA.surfPct.dirt}%
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Clickable Specialty Pills + Horizontal Matched Oshi Grid */}
                        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 p-3.5 rounded-2xl bg-slate-950/55 light:bg-white/90 border border-white/10 light:border-slate-200 overflow-hidden">
                          <div className="space-y-2 shrink-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-black text-white light:text-slate-900">
                                Tap a Specialty to Inspect Native A / S Oshis
                              </span>
                              <span className="text-[11px] font-mono text-slate-300 light:text-slate-600">
                                {wrapped.aptitudeDNA.membersBySpecialty[selectedSpecialty].length}{' '}
                                matched in Top {wrapped.rankedCount}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 overflow-x-auto pr-4 pb-1 custom-scrollbar">
                              {SPECIALTY_KEYS.map((spec) => {
                                const count = wrapped.aptitudeDNA.membersBySpecialty[spec].length;
                                const isSelected = selectedSpecialty === spec;
                                return (
                                  <button
                                    key={spec}
                                    type="button"
                                    onClick={() => setSelectedSpecialty(spec)}
                                    data-keep-white={isSelected ? 'true' : undefined}
                                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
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
                          </div>

                          <div className="flex-1 min-h-0 flex items-center">
                            {wrapped.aptitudeDNA.membersBySpecialty[selectedSpecialty].length > 0 ? (
                              <div className="w-full grid grid-rows-3 grid-flow-col auto-cols-max content-center gap-2 overflow-x-auto pr-4 pb-1 custom-scrollbar">
                                {wrapped.aptitudeDNA.membersBySpecialty[selectedSpecialty].map((t) =>
                                  renderPortraitChip(t)
                                )}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-400 light:text-slate-500 italic py-3">
                                No Oshis in your ranked list hold native A or S aptitude for{' '}
                                {selectedSpecialty}.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SLIDE 2 — Single-Level 5-Tab Tracen Campus & Locker Room Explorer */}
                    {activeStep === 1 && (
                      <div
                        data-testid="wrapped-slide-2"
                        className="h-full w-full rounded-3xl p-4 sm:p-5 border border-white/15 light:border-slate-200 bg-gradient-to-br from-slate-900/75 via-emerald-950/20 to-cyan-950/30 light:from-white light:via-emerald-50/40 light:to-cyan-50/50 flex flex-col justify-between gap-4 shadow-xl overflow-hidden"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-2xl bg-cyan-500/20 light:bg-cyan-100 border border-cyan-400/35 light:border-cyan-200 flex items-center justify-center text-cyan-300 light:text-cyan-700">
                              <Home className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300 light:text-cyan-700">
                                Slide 2 of 5 • Tracen Campus Explorer
                              </span>
                              <h3 className="text-base sm:text-lg font-black text-white light:text-slate-900">
                                Tracen Campus &amp; Locker Room
                              </h3>
                            </div>
                          </div>

                          {/* 5-Tab Horizontal Switcher */}
                          <div
                            className="inline-flex items-center bg-slate-950/75 light:bg-slate-100 p-1 rounded-xl border border-white/10 light:border-slate-200 gap-1 overflow-x-auto max-w-full"
                            role="tablist"
                            aria-label="Campus and locker room tabs"
                          >
                            {(
                              [
                                { id: 'dormitories' as const, label: '🏫 Dormitories' },
                                { id: 'height' as const, label: '📏 Height Chart' },
                                { id: 'threeSizes' as const, label: '💖 3-Sizes' },
                                { id: 'shoes' as const, label: '👟 Shoe Sizes' },
                                { id: 'weight' as const, label: '⚖️ Weight Lore' },
                              ] as const
                            ).map((tab) => {
                              const active = lockerTab === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={active}
                                  onClick={() => setLockerTab(tab.id)}
                                  data-keep-white={active ? 'true' : undefined}
                                  className={`relative px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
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
                                  <span className="relative z-10">{tab.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* TAB 1: Dormitories (Uniform Flex-1 Panel Height + 4-Row Stretched Grid) */}
                        {lockerTab === 'dormitories' && (
                          <div className="flex-1 min-h-0 flex flex-col justify-between p-4 rounded-2xl bg-slate-950/60 light:bg-white border border-white/10 light:border-slate-200 gap-3 overflow-hidden">
                            <div className="space-y-2.5 shrink-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 light:text-emerald-700 block">
                                    TRACEN HOUSING • Dormitory Tug-of-War
                                  </span>
                                  <h4 className="text-sm font-black text-white light:text-slate-900">
                                    {wrapped.dormitoryShare.dominantDormLabel}
                                  </h4>
                                </div>
                                <span className="text-xs font-mono text-slate-300 light:text-slate-600">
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

                              <div className="flex items-center gap-2 overflow-x-auto pr-4 pb-0.5">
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
                                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all shrink-0 cursor-pointer ${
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
                            </div>

                            {wrapped.dormitoryMembers[selectedDorm].length > 0 ? (
                              <div className="flex-1 min-h-0 grid grid-rows-4 grid-flow-col auto-cols-[215px] gap-2.5 overflow-x-auto pr-4 pb-1 items-stretch custom-scrollbar">
                                {wrapped.dormitoryMembers[selectedDorm].map((t) => {
                                  const rank = wrapped.ranksByTraineeId[t.id];
                                  const primary = t.colors?.primary || '#EC4899';
                                  return (
                                    <div
                                      key={t.id}
                                      className="w-full h-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-2xl bg-slate-900/70 light:bg-slate-50 border border-white/15 light:border-slate-200 shadow-sm min-w-0"
                                      style={{ borderColor: `${primary}55` }}
                                    >
                                      <div
                                        className="w-8 h-8 rounded-full overflow-hidden shrink-0 border"
                                        style={{ borderColor: primary }}
                                      >
                                        <TraineePortrait
                                          trainee={t}
                                          lookMode={portraitLook}
                                          themeIntensity="subtle"
                                          alt={getName(t)}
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
                                        <span className="text-xs font-bold text-slate-100 light:text-slate-800 truncate">
                                          {getName(t)}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="flex-1 flex items-center justify-center">
                                <p className="text-xs text-slate-400 light:text-slate-500 italic">
                                  No Oshis from your roster live here.
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* TAB 2: Height Chart — Pure Outer-Perimeter Umamusume Silhouettes & Representative-Only Rulers */}
                        {lockerTab === 'height' && (
                          <div className="flex-1 min-h-0 flex flex-col justify-between p-3.5 rounded-2xl bg-[#071124] light:bg-sky-50/85 border border-cyan-500/25 light:border-cyan-200 gap-2 overflow-hidden">
                            {wrapped.heightExtremes ? (
                              (() => {
                                const hExt = wrapped.heightExtremes;
                                const selectedHeightInfo = (() => {
                                  if (!selectedHeightTraineeId) return null;
                                  const keys: HeightBracketKey[] = ['short', 'midfield', 'tall'];
                                  for (const bk of keys) {
                                    const match = hExt.brackets[bk].find(
                                      (t) => t.id === selectedHeightTraineeId
                                    );
                                    if (match) return { trainee: match, bracketKey: bk };
                                  }
                                  return null;
                                })();

                                const repEntries = [
                                  {
                                    key: 'short' as const,
                                    bracketKey: 'short' as const,
                                    role: 'Shortest',
                                    trainee: hExt.shortest,
                                    repOrder: 0,
                                  },
                                  {
                                    key: 'midfield' as const,
                                    bracketKey: 'midfield' as const,
                                    role: 'Midfield',
                                    trainee: hExt.midfield,
                                    repOrder: 1,
                                  },
                                  {
                                    key: 'tall' as const,
                                    bracketKey: 'tall' as const,
                                    role: 'Tallest',
                                    trainee: hExt.tallest,
                                    repOrder: 2,
                                  },
                                ];

                                const selectedMatchesRep = selectedHeightInfo
                                  ? repEntries.some((r) => r.trainee.id === selectedHeightInfo.trainee.id)
                                  : false;

                                const rawFigures = [
                                  ...repEntries.map((r) => ({
                                    ...r,
                                    key: r.key as 'short' | 'midfield' | 'tall' | 'selected',
                                    isSelected: selectedHeightInfo?.trainee.id === r.trainee.id,
                                    strokeColor:
                                      selectedHeightInfo?.trainee.id === r.trainee.id
                                        ? '#10b981'
                                        : r.trainee.colors?.primary || '#38BDF8',
                                  })),
                                  ...(selectedHeightInfo && !selectedMatchesRep
                                    ? [
                                        {
                                          key: 'selected' as const,
                                          bracketKey: selectedHeightInfo.bracketKey,
                                          role: 'Selected',
                                          trainee: selectedHeightInfo.trainee,
                                          repOrder: 1.5,
                                          isSelected: true,
                                          strokeColor: '#10b981',
                                        },
                                      ]
                                    : []),
                                ];

                                if (rawFigures.length > 3) {
                                  rawFigures.sort(
                                    (a, b) =>
                                      a.trainee.bio.heightCm - b.trainee.bio.heightCm ||
                                      a.repOrder - b.repOrder
                                  );
                                }

                                const cxMin = 235;
                                const cxMax = 675;
                                const plottedFigures = rawFigures.map((item, idx) => ({
                                  ...item,
                                  cx:
                                    rawFigures.length <= 1
                                      ? (cxMin + cxMax) / 2
                                      : Math.round(
                                          (cxMin + (idx / (rawFigures.length - 1)) * (cxMax - cxMin)) *
                                            10
                                        ) / 10,
                                }));

                                const groundY = 226;
                                const axisX = 125;
                                const minLabelGap = 11;
                                const sortedLabels = plottedFigures
                                  .map((item) => ({
                                    key: `${item.key}-${item.trainee.id}`,
                                    hCm: item.trainee.bio.heightCm,
                                    topY: heightCmToTopY(item.trainee.bio.heightCm),
                                    labelY: heightCmToTopY(item.trainee.bio.heightCm),
                                    strokeColor: item.strokeColor,
                                    isSelected: item.isSelected,
                                  }))
                                  .sort((a, b) => a.topY - b.topY);

                                for (let i = 1; i < sortedLabels.length; i += 1) {
                                  if (sortedLabels[i].labelY - sortedLabels[i - 1].labelY < minLabelGap) {
                                    sortedLabels[i].labelY =
                                      sortedLabels[i - 1].labelY + minLabelGap;
                                  }
                                }
                                if (
                                  sortedLabels.length > 0 &&
                                  sortedLabels[sortedLabels.length - 1].labelY > groundY - 9
                                ) {
                                  sortedLabels[sortedLabels.length - 1].labelY = groundY - 9;
                                  for (let i = sortedLabels.length - 2; i >= 0; i -= 1) {
                                    if (
                                      sortedLabels[i + 1].labelY - sortedLabels[i].labelY <
                                      minLabelGap
                                    ) {
                                      sortedLabels[i].labelY = Math.max(
                                        12,
                                        sortedLabels[i + 1].labelY - minLabelGap
                                      );
                                    }
                                  }
                                }

                                return (
                                  <>
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                                      <span className="font-black text-cyan-200 light:text-cyan-900">
                                        TRACEN INFIRMARY • Height Lineup
                                      </span>
                                      <div className="flex flex-wrap items-center gap-2">
                                        {selectedHeightInfo && (
                                          <button
                                            type="button"
                                            onClick={() => setSelectedHeightTraineeId(null)}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 light:bg-emerald-100 light:hover:bg-emerald-200 border border-emerald-400/50 light:border-emerald-300 text-emerald-200 light:text-emerald-800 font-mono text-[11px] font-black transition-all cursor-pointer"
                                          >
                                            <span>
                                              Selected: {getName(selectedHeightInfo.trainee)} (
                                              {selectedHeightInfo.trainee.bio.heightCm} cm)
                                            </span>
                                            <span aria-hidden="true">×</span>
                                          </button>
                                        )}
                                        <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 light:bg-cyan-100 border border-cyan-400/40 light:border-cyan-300 text-cyan-200 light:text-cyan-800 font-mono text-[11px] font-black">
                                          Height Diff: +{hExt.deltaCm} cm
                                        </span>
                                      </div>
                                    </div>

                                    <div
                                      className="flex-1 min-h-0 w-full flex items-center justify-center rounded-xl bg-[#050c1b] light:bg-white border border-cyan-500/20 light:border-cyan-200 px-2 py-1 select-none overflow-hidden"
                                      style={{ containerType: 'size' }}
                                    >
                                      <div
                                        className="flex flex-col shrink-0"
                                        style={{
                                          width:
                                            'min(100cqw, calc(max(60px, 100cqh - 50px) * 760 / 245))',
                                        }}
                                      >
                                        {/* Synchronized Top Portrait Badges directly above each SVG silhouette cx */}
                                        <div className="relative w-full h-[50px] shrink-0">
                                          {plottedFigures.map((item) => {
                                            const hCm = item.trainee.bio.heightCm;
                                            const active =
                                              item.key !== 'selected' &&
                                              selectedHeightBracket === item.key;
                                            return (
                                              <button
                                                key={`hpin-${item.key}-${item.trainee.id}`}
                                                type="button"
                                                onClick={() =>
                                                  setSelectedHeightBracket(item.bracketKey)
                                                }
                                                style={{ left: `${(item.cx / 760) * 100}%` }}
                                                className="absolute top-0.5 -translate-x-1/2 flex flex-col items-center cursor-pointer group"
                                              >
                                                <div
                                                  className={`w-7 h-7 rounded-full overflow-hidden border-2 shrink-0 transition-transform ${
                                                    item.isSelected
                                                      ? 'scale-110 ring-2 ring-emerald-400/75 shadow-[0_0_12px_rgba(16,185,129,0.7)]'
                                                      : active
                                                        ? 'scale-105 shadow-md'
                                                        : 'group-hover:scale-105'
                                                  }`}
                                                  style={{
                                                    borderColor: item.isSelected
                                                      ? '#10b981'
                                                      : item.strokeColor,
                                                  }}
                                                >
                                                  <TraineePortrait
                                                    trainee={item.trainee}
                                                    lookMode={portraitLook}
                                                    themeIntensity="subtle"
                                                    alt={getName(item.trainee)}
                                                    className="w-full h-full"
                                                    imgClassName="w-full h-full object-cover object-top"
                                                    emojiClassName="text-xs"
                                                  />
                                                </div>
                                                <div className="mt-0.5 flex flex-col items-center leading-none whitespace-nowrap">
                                                  <div className="flex items-center gap-1">
                                                    <span
                                                      className={`text-[9px] font-bold ${
                                                        item.isSelected
                                                          ? 'text-emerald-300 light:text-emerald-700'
                                                          : 'text-slate-200 light:text-slate-800'
                                                      }`}
                                                    >
                                                      {item.role}
                                                    </span>
                                                    {item.isSelected && item.key !== 'selected' && (
                                                      <span className="px-1 py-px rounded bg-emerald-500/25 light:bg-emerald-100 border border-emerald-400/50 light:border-emerald-300 text-[8px] font-black text-emerald-300 light:text-emerald-800 uppercase tracking-tight">
                                                        Selected
                                                      </span>
                                                    )}
                                                  </div>
                                                  <span
                                                    className={`text-[9.5px] font-mono font-black ${
                                                      item.isSelected
                                                        ? 'text-emerald-300 light:text-emerald-700'
                                                        : 'text-amber-300 light:text-amber-700'
                                                    }`}
                                                  >
                                                    {hCm} cm
                                                  </span>
                                                </div>
                                              </button>
                                            );
                                          })}
                                        </div>

                                        <svg
                                          viewBox="0 0 760 245"
                                          className="w-full h-auto block shrink-0"
                                          role="img"
                                          aria-label="Tracen Infirmary Umamusume height lineup"
                                        >
                                          {/* Ground baseline */}
                                          <line
                                            x1={axisX}
                                            y1={groundY}
                                            x2="735"
                                            y2={groundY}
                                            stroke="#22D3EE"
                                            strokeOpacity={0.7}
                                            strokeWidth={1.6}
                                          />
                                          <text
                                            x={axisX - 8}
                                            y={groundY + 3}
                                            textAnchor="end"
                                            className="text-[9px] font-bold fill-cyan-300 light:fill-cyan-700"
                                          >
                                            Ground
                                          </text>

                                          {/* Left vertical ruler axis */}
                                          <line
                                            x1={axisX}
                                            y1="10"
                                            x2={axisX}
                                            y2={groundY}
                                            stroke="#38BDF8"
                                            strokeOpacity={0.5}
                                            strokeWidth={1.2}
                                          />

                                          {/* Representative + Selected left-axis cm labels (collision-resolved) */}
                                          {sortedLabels.map((lbl) => (
                                            <g key={`hlbl-${lbl.key}`}>
                                              {Math.abs(lbl.labelY - lbl.topY) > 1 && (
                                                <line
                                                  x1={axisX}
                                                  y1={lbl.topY}
                                                  x2={axisX - 5}
                                                  y2={lbl.labelY}
                                                  stroke={lbl.strokeColor}
                                                  strokeOpacity={0.65}
                                                  strokeWidth={0.9}
                                                />
                                              )}
                                              <text
                                                x={axisX - 8}
                                                y={lbl.labelY + 3}
                                                textAnchor="end"
                                                fill={lbl.isSelected ? '#10b981' : undefined}
                                                className={`text-[9px] font-mono font-bold ${
                                                  lbl.isSelected
                                                    ? ''
                                                    : 'fill-cyan-300 light:fill-cyan-800'
                                                }`}
                                              >
                                                {lbl.hCm} cm
                                              </text>
                                            </g>
                                          ))}

                                          {/* Proportionally Scaled Pure Outer-Perimeter Umamusume Outlines */}
                                          {plottedFigures.map((item) => {
                                            const hCm = item.trainee.bio.heightCm;
                                            const figScale = (hCm / 175) * 1.15;
                                            const topY = heightCmToTopY(hCm);
                                            const active =
                                              item.isSelected ||
                                              (item.key !== 'selected' &&
                                                selectedHeightBracket === item.key);

                                            return (
                                              <g
                                                key={`hfig-${item.key}-${item.trainee.id}`}
                                                onClick={() =>
                                                  setSelectedHeightBracket(item.bracketKey)
                                                }
                                                className="cursor-pointer"
                                              >
                                                {/* Horizontal dashed height line from left axis to silhouette ear crest */}
                                                <line
                                                  x1={axisX}
                                                  y1={topY}
                                                  x2={item.cx}
                                                  y2={topY}
                                                  stroke={item.strokeColor}
                                                  strokeWidth={active ? 1.6 : 1.1}
                                                  strokeDasharray="5 3"
                                                />

                                                {/* Pure outer-perimeter Umamusume standing silhouette */}
                                                <g
                                                  transform={`translate(${item.cx}, ${groundY}) scale(${figScale})`}
                                                >
                                                  <UmaFullBodyLineArtSvg
                                                    primaryColor={item.strokeColor}
                                                  />
                                                </g>

                                                <text
                                                  x={item.cx}
                                                  y={groundY + 13}
                                                  textAnchor="middle"
                                                  fill={item.isSelected ? '#10b981' : undefined}
                                                  className={`text-[8.5px] font-bold ${
                                                    item.isSelected
                                                      ? ''
                                                      : 'fill-slate-300 light:fill-slate-700'
                                                  }`}
                                                >
                                                  {getName(item.trainee).slice(0, 18)}
                                                </text>
                                              </g>
                                            );
                                          })}
                                        </svg>
                                      </div>
                                    </div>

                                    {/* Bracket Pills + Interactive Horizontal-Scrolling Roster Chips */}
                                    <div className="space-y-1.5 shrink-0">
                                      <div className="flex items-center gap-2 overflow-x-auto pr-4 pb-0.5">
                                        {(
                                          [
                                            {
                                              id: 'short' as const,
                                              label: `Shortest (${hExt.brackets.short.length})`,
                                            },
                                            {
                                              id: 'midfield' as const,
                                              label: `Midfield (${hExt.brackets.midfield.length})`,
                                            },
                                            {
                                              id: 'tall' as const,
                                              label: `Tallest (${hExt.brackets.tall.length})`,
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
                                              className={`px-3 py-1 rounded-xl text-xs font-bold border shrink-0 transition-all cursor-pointer ${
                                                active
                                                  ? 'bg-cyan-600 border-cyan-400 text-white shadow-sm'
                                                  : 'bg-white/[0.06] light:bg-white border-white/10 light:border-slate-200 text-slate-200 light:text-slate-700'
                                              }`}
                                            >
                                              {b.label}
                                            </button>
                                          );
                                        })}
                                      </div>
                                      <div className="flex items-center gap-2 overflow-x-auto pr-4 pb-1 custom-scrollbar">
                                        {hExt.brackets[selectedHeightBracket].map((t) =>
                                          renderPortraitChip(t, `${t.bio.heightCm}cm`, {
                                            isSelected: selectedHeightTraineeId === t.id,
                                            onClick: () =>
                                              setSelectedHeightTraineeId((prev) =>
                                                prev === t.id ? null : t.id
                                              ),
                                          })
                                        )}
                                      </div>
                                    </div>
                                  </>
                                );
                              })()
                            ) : (
                              <p className="text-xs text-slate-400 light:text-slate-600 italic py-4">
                                No height measurements found in your current roster.
                              </p>
                            )}
                          </div>
                        )}

                        {/* TAB 3: 3-Sizes Comparison (Side Profile Bust • Waist Shape • Front Silhouette Hip) */}
                        {lockerTab === 'threeSizes' && (
                          <div className="flex-1 min-h-0 flex flex-col justify-between p-3.5 rounded-2xl border border-pink-500/25 light:border-pink-200 bg-[#0b0718] light:bg-pink-50/75 gap-2.5 overflow-hidden">
                            {wrapped.threeSizesExtremes ? (
                              (() => {
                                const tsExt = wrapped.threeSizesExtremes;
                                const { petite, midfield, grand, deltaBust, deltaWaist, deltaHip } =
                                  tsExt;
                                const pTs = petite.bio.threeSizes!;
                                const mTs = midfield.bio.threeSizes!;
                                const gTs = grand.bio.threeSizes!;

                                const allThreeSizesTrainees = [
                                  ...tsExt.brackets.petite,
                                  ...tsExt.brackets.midfield,
                                  ...tsExt.brackets.grand,
                                ];
                                const selectedTrainee = selectedThreeSizesTraineeId
                                  ? allThreeSizesTrainees.find(
                                      (t) => t.id === selectedThreeSizesTraineeId
                                    ) || null
                                  : null;
                                const matchedRepKey = selectedTrainee
                                  ? selectedTrainee.id === petite.id
                                    ? 'petite'
                                    : selectedTrainee.id === midfield.id
                                      ? 'midfield'
                                      : selectedTrainee.id === grand.id
                                        ? 'grand'
                                        : null
                                  : null;
                                const selTs = selectedTrainee?.bio.threeSizes || null;
                                const hasFourthSelected = Boolean(
                                  selectedTrainee && selTs && !matchedRepKey
                                );

                                const pGeom = buildParametricUmaSvg(pTs.bust, pTs.waist, pTs.hip);
                                const mGeom = buildParametricUmaSvg(mTs.bust, mTs.waist, mTs.hip);
                                const gGeom = buildParametricUmaSvg(gTs.bust, gTs.waist, gTs.hip);
                                const selGeom =
                                  hasFourthSelected && selTs
                                    ? buildParametricUmaSvg(selTs.bust, selTs.waist, selTs.hip)
                                    : null;

                                return (
                                  <>
                                    {/* Header Row */}
                                    <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                                      <span className="text-xs font-black text-pink-100 light:text-pink-900">
                                        TRACEN TAILOR STUDIO • 3-Sizes Comparison (B · W · H)
                                      </span>
                                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-300 light:text-slate-700">
                                        <span
                                          className={`font-bold transition-all ${
                                            matchedRepKey === 'petite'
                                              ? 'px-1.5 py-0.5 rounded-md bg-emerald-500/20 light:bg-emerald-100 border border-emerald-400/60 light:border-emerald-400 text-emerald-300 light:text-emerald-800'
                                              : 'text-cyan-300 light:text-cyan-700'
                                          }`}
                                        >
                                          --- {getName(petite)}
                                        </span>
                                        <span
                                          className={`font-bold transition-all ${
                                            matchedRepKey === 'midfield'
                                              ? 'px-1.5 py-0.5 rounded-md bg-emerald-500/20 light:bg-emerald-100 border border-emerald-400/60 light:border-emerald-400 text-emerald-300 light:text-emerald-800'
                                              : 'text-violet-300 light:text-violet-700'
                                          }`}
                                        >
                                          - - {getName(midfield)}
                                        </span>
                                        <span
                                          className={`font-bold transition-all ${
                                            matchedRepKey === 'grand'
                                              ? 'px-1.5 py-0.5 rounded-md bg-emerald-500/20 light:bg-emerald-100 border border-emerald-400/60 light:border-emerald-400 text-emerald-300 light:text-emerald-800'
                                              : 'text-pink-300 light:text-pink-700'
                                          }`}
                                        >
                                          ━━ {getName(grand)}
                                        </span>
                                        {selectedTrainee && selTs && (
                                          <button
                                            type="button"
                                            onClick={() => setSelectedThreeSizesTraineeId(null)}
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 light:bg-emerald-100 light:hover:bg-emerald-200 border border-emerald-400/60 light:border-emerald-400 text-emerald-300 light:text-emerald-800 font-bold cursor-pointer transition-all"
                                          >
                                            <span>
                                              ━ {getName(selectedTrainee)} (B{selTs.bust} W
                                              {selTs.waist} H{selTs.hip})
                                            </span>
                                            <span aria-hidden="true">×</span>
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {/* 3-Column Orthographic CAD Grid */}
                                    <div className="flex-1 min-h-0 grid grid-cols-3 gap-3 items-stretch">
                                      {/* PANEL 1: Side Profile • Bust (B) */}
                                      <div className="p-2.5 rounded-2xl bg-[#050816] light:bg-white border border-pink-400/25 light:border-pink-200 flex flex-col justify-between gap-1.5 min-w-0">
                                        <div className="flex items-center justify-between gap-1 shrink-0">
                                          <span className="text-[11px] font-black text-pink-300 light:text-pink-700 truncate">
                                            Side Profile • Bust (B)
                                          </span>
                                          <span className="px-1.5 py-0.5 rounded-md bg-pink-500/20 light:bg-pink-100 text-[9px] font-mono font-black text-pink-200 light:text-pink-800 shrink-0">
                                            +{deltaBust} cm
                                          </span>
                                        </div>
                                        <svg
                                          viewBox="0 10 180 142"
                                          className="w-full flex-1 min-h-0 rounded-xl bg-[#030612] light:bg-slate-50 border border-white/10 light:border-slate-200"
                                          role="img"
                                          aria-label="Side Profile Bust comparison"
                                        >
                                          <line
                                            x1={gGeom.spineX}
                                            y1={18}
                                            x2={gGeom.spineX}
                                            y2={145}
                                            stroke="#64748B"
                                            strokeDasharray="3 3"
                                            strokeWidth={0.9}
                                          />
                                          <path
                                            d={gGeom.sideProfilePath}
                                            fill="#F472B6"
                                            fillOpacity={matchedRepKey === 'grand' ? 0.24 : 0.12}
                                            stroke="#F472B6"
                                            strokeOpacity={
                                              matchedRepKey && matchedRepKey !== 'grand' ? 0.6 : 1
                                            }
                                            strokeWidth={matchedRepKey === 'grand' ? 2.6 : 1.7}
                                            strokeLinejoin="round"
                                          />
                                          <path
                                            d={mGeom.sideProfilePath}
                                            fill={matchedRepKey === 'midfield' ? '#A78BFA' : 'none'}
                                            fillOpacity={matchedRepKey === 'midfield' ? 0.16 : 0}
                                            stroke="#A78BFA"
                                            strokeOpacity={
                                              matchedRepKey && matchedRepKey !== 'midfield'
                                                ? 0.6
                                                : 1
                                            }
                                            strokeWidth={matchedRepKey === 'midfield' ? 2.5 : 1.4}
                                            strokeDasharray="6 3"
                                            strokeLinejoin="round"
                                          />
                                          <path
                                            d={pGeom.sideProfilePath}
                                            fill="#22D3EE"
                                            fillOpacity={matchedRepKey === 'petite' ? 0.22 : 0.08}
                                            stroke="#22D3EE"
                                            strokeOpacity={
                                              matchedRepKey && matchedRepKey !== 'petite' ? 0.6 : 1
                                            }
                                            strokeWidth={matchedRepKey === 'petite' ? 2.5 : 1.5}
                                            strokeDasharray="3 3"
                                            strokeLinejoin="round"
                                          />
                                          {selGeom && (
                                            <path
                                              d={selGeom.sideProfilePath}
                                              fill="#10b981"
                                              fillOpacity={0.14}
                                              stroke="#10b981"
                                              strokeWidth={2.2}
                                              strokeLinejoin="round"
                                            />
                                          )}
                                        </svg>
                                        <div className="shrink-0 text-center text-[10px] font-mono leading-tight text-pink-300 light:text-pink-700 truncate">
                                          <span>{`B${pTs.bust} · B${mTs.bust} · B${gTs.bust} cm`}</span>
                                          {hasFourthSelected && selTs && (
                                            <span className="text-emerald-400 light:text-emerald-700 font-bold">
                                              {` • B${selTs.bust} cm`}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {/* PANEL 2: Waist Shape • Waist (W) */}
                                      <div className="p-2.5 rounded-2xl bg-[#050816] light:bg-white border border-cyan-400/25 light:border-cyan-200 flex flex-col justify-between gap-1.5 min-w-0">
                                        <div className="flex items-center justify-between gap-1 shrink-0">
                                          <span className="text-[11px] font-black text-cyan-300 light:text-cyan-700 truncate">
                                            Waist Shape • Waist (W)
                                          </span>
                                          <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/20 light:bg-cyan-100 text-[9px] font-mono font-black text-cyan-200 light:text-cyan-800 shrink-0">
                                            {deltaWaist >= 0 ? '+' : ''}
                                            {deltaWaist} cm
                                          </span>
                                        </div>
                                        <svg
                                          viewBox="0 10 180 142"
                                          className="w-full flex-1 min-h-0 rounded-xl bg-[#030612] light:bg-slate-50 border border-white/10 light:border-slate-200"
                                          role="img"
                                          aria-label="Natural Waist Shape comparison"
                                        >
                                          <line
                                            x1={22}
                                            y1={84}
                                            x2={158}
                                            y2={84}
                                            stroke="#38BDF8"
                                            strokeOpacity={0.28}
                                            strokeDasharray="3 3"
                                          />
                                          <line
                                            x1={90}
                                            y1={20}
                                            x2={90}
                                            y2={144}
                                            stroke="#38BDF8"
                                            strokeOpacity={0.28}
                                            strokeDasharray="3 3"
                                          />
                                          <path
                                            d={gGeom.waistShapePath}
                                            fill="#F472B6"
                                            fillOpacity={matchedRepKey === 'grand' ? 0.24 : 0.12}
                                            stroke="#F472B6"
                                            strokeOpacity={
                                              matchedRepKey && matchedRepKey !== 'grand' ? 0.6 : 1
                                            }
                                            strokeWidth={matchedRepKey === 'grand' ? 2.6 : 1.7}
                                            strokeLinejoin="round"
                                          />
                                          <path
                                            d={mGeom.waistShapePath}
                                            fill={matchedRepKey === 'midfield' ? '#A78BFA' : 'none'}
                                            fillOpacity={matchedRepKey === 'midfield' ? 0.16 : 0}
                                            stroke="#A78BFA"
                                            strokeOpacity={
                                              matchedRepKey && matchedRepKey !== 'midfield'
                                                ? 0.6
                                                : 1
                                            }
                                            strokeWidth={matchedRepKey === 'midfield' ? 2.5 : 1.4}
                                            strokeDasharray="6 3"
                                            strokeLinejoin="round"
                                          />
                                          <path
                                            d={pGeom.waistShapePath}
                                            fill="#22D3EE"
                                            fillOpacity={matchedRepKey === 'petite' ? 0.22 : 0.08}
                                            stroke="#22D3EE"
                                            strokeOpacity={
                                              matchedRepKey && matchedRepKey !== 'petite' ? 0.6 : 1
                                            }
                                            strokeWidth={matchedRepKey === 'petite' ? 2.5 : 1.5}
                                            strokeDasharray="3 3"
                                            strokeLinejoin="round"
                                          />
                                          {selGeom && (
                                            <path
                                              d={selGeom.waistShapePath}
                                              fill="#10b981"
                                              fillOpacity={0.14}
                                              stroke="#10b981"
                                              strokeWidth={2.2}
                                              strokeLinejoin="round"
                                            />
                                          )}
                                        </svg>
                                        <div className="shrink-0 text-center text-[10px] font-mono leading-tight text-cyan-300 light:text-cyan-700 truncate">
                                          <span>{`W${pTs.waist} · W${mTs.waist} · W${gTs.waist} cm`}</span>
                                          {hasFourthSelected && selTs && (
                                            <span className="text-emerald-400 light:text-emerald-700 font-bold">
                                              {` • W${selTs.waist} cm`}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {/* PANEL 3: Front Silhouette • Hip (H) */}
                                      <div className="p-2.5 rounded-2xl bg-[#050816] light:bg-white border border-amber-400/25 light:border-amber-200 flex flex-col justify-between gap-1.5 min-w-0">
                                        <div className="flex items-center justify-between gap-1 shrink-0">
                                          <span className="text-[11px] font-black text-amber-300 light:text-amber-700 truncate">
                                            Front Silhouette • Hip (H)
                                          </span>
                                          <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 light:bg-amber-100 text-[9px] font-mono font-black text-amber-200 light:text-amber-800 shrink-0">
                                            +{deltaHip} cm
                                          </span>
                                        </div>
                                        <svg
                                          viewBox="0 10 180 142"
                                          className="w-full flex-1 min-h-0 rounded-xl bg-[#030612] light:bg-slate-50 border border-white/10 light:border-slate-200"
                                          role="img"
                                          aria-label="Front Silhouette Hip comparison"
                                        >
                                          <line
                                            x1={90}
                                            y1={20}
                                            x2={90}
                                            y2={146}
                                            stroke="#64748B"
                                            strokeDasharray="3 3"
                                            strokeWidth={0.9}
                                          />
                                          <path
                                            d={gGeom.frontProfilePath}
                                            fill="#F472B6"
                                            fillOpacity={matchedRepKey === 'grand' ? 0.24 : 0.12}
                                            stroke="#F472B6"
                                            strokeOpacity={
                                              matchedRepKey && matchedRepKey !== 'grand' ? 0.6 : 1
                                            }
                                            strokeWidth={matchedRepKey === 'grand' ? 2.6 : 1.7}
                                            strokeLinejoin="round"
                                          />
                                          <path
                                            d={mGeom.frontProfilePath}
                                            fill={matchedRepKey === 'midfield' ? '#A78BFA' : 'none'}
                                            fillOpacity={matchedRepKey === 'midfield' ? 0.16 : 0}
                                            stroke="#A78BFA"
                                            strokeOpacity={
                                              matchedRepKey && matchedRepKey !== 'midfield'
                                                ? 0.6
                                                : 1
                                            }
                                            strokeWidth={matchedRepKey === 'midfield' ? 2.5 : 1.4}
                                            strokeDasharray="6 3"
                                            strokeLinejoin="round"
                                          />
                                          <path
                                            d={pGeom.frontProfilePath}
                                            fill="#22D3EE"
                                            fillOpacity={matchedRepKey === 'petite' ? 0.22 : 0.08}
                                            stroke="#22D3EE"
                                            strokeOpacity={
                                              matchedRepKey && matchedRepKey !== 'petite' ? 0.6 : 1
                                            }
                                            strokeWidth={matchedRepKey === 'petite' ? 2.5 : 1.5}
                                            strokeDasharray="3 3"
                                            strokeLinejoin="round"
                                          />
                                          {selGeom && (
                                            <path
                                              d={selGeom.frontProfilePath}
                                              fill="#10b981"
                                              fillOpacity={0.14}
                                              stroke="#10b981"
                                              strokeWidth={2.2}
                                              strokeLinejoin="round"
                                            />
                                          )}
                                          <line
                                            x1={90 - gGeom.halfHip}
                                            y1={gGeom.hipLineY}
                                            x2={90 + gGeom.halfHip}
                                            y2={gGeom.hipLineY}
                                            stroke="#FBBF24"
                                            strokeDasharray="3 3"
                                            strokeWidth={1}
                                          />
                                        </svg>
                                        <div className="shrink-0 text-center text-[10px] font-mono leading-tight text-amber-300 light:text-amber-700 truncate">
                                          <span>{`H${pTs.hip} · H${mTs.hip} · H${gTs.hip} cm`}</span>
                                          {hasFourthSelected && selTs && (
                                            <span className="text-emerald-400 light:text-emerald-700 font-bold">
                                              {` • H${selTs.hip} cm`}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Normal-Flow Bracket Toolbar */}
                                    <div className="shrink-0 flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2 overflow-x-auto pr-4">
                                        {(
                                          [
                                            {
                                              id: 'petite' as const,
                                              label: `Petite (${tsExt.brackets.petite.length})`,
                                            },
                                            {
                                              id: 'midfield' as const,
                                              label: `Midfield (${tsExt.brackets.midfield.length})`,
                                            },
                                            {
                                              id: 'grand' as const,
                                              label: `Grand (${tsExt.brackets.grand.length})`,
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
                                              className={`px-3 py-1 rounded-xl text-xs font-bold border shrink-0 transition-all cursor-pointer ${
                                                active
                                                  ? 'bg-pink-600 border-pink-400 text-white shadow-sm'
                                                  : 'bg-white/[0.06] light:bg-white border-white/10 light:border-slate-200 text-slate-200 light:text-slate-700'
                                              }`}
                                            >
                                              {b.label}
                                            </button>
                                          );
                                        })}
                                      </div>
                                      <span className="hidden sm:inline text-[10px] text-slate-400 light:text-slate-600 shrink-0">
                                        Click a trainee chip to overlay her B·W·H contour
                                      </span>
                                    </div>

                                    {/* Horizontal Trainee Chip Strip */}
                                    <div className="shrink-0 flex items-center gap-2.5 overflow-x-auto pr-4 pb-0.5 custom-scrollbar">
                                      {tsExt.brackets[selectedThreeSizesBracket].map((t) =>
                                        renderPortraitChip(
                                          t,
                                          `B${t.bio.threeSizes?.bust} W${t.bio.threeSizes?.waist} H${t.bio.threeSizes?.hip}`,
                                          {
                                            isSelected: selectedThreeSizesTraineeId === t.id,
                                            onClick: () =>
                                              setSelectedThreeSizesTraineeId((prev) =>
                                                prev === t.id ? null : t.id
                                              ),
                                          }
                                        )
                                      )}
                                    </div>
                                  </>
                                );
                              })()
                            ) : (
                              <p className="text-xs text-slate-400 light:text-slate-600 italic py-4">
                                No 3-sizes data found in your current roster.
                              </p>
                            )}
                          </div>
                        )}

                        {/* TAB 4: Shoe Sizes (Zero-Baseline Proportional Scaling & L ≠ R Unique Fit Spotlight) */}
                        {lockerTab === 'shoes' && (
                          <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
                            {wrapped.shoeCabinet.smallest && wrapped.shoeCabinet.largest ? (
                              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
                                {/* Smallest vs Largest on Representative-Only Zero-Baseline Ruler */}
                                <div className="lg:col-span-6 p-3.5 rounded-2xl bg-[#090d1f] light:bg-violet-50/75 border border-violet-500/30 light:border-violet-200 h-full flex flex-col justify-between gap-2 overflow-hidden">
                                  <div className="flex items-center justify-between gap-2 shrink-0">
                                    <span className="text-xs font-black text-violet-200 light:text-violet-900">
                                      Tracen Shoe Size Chart
                                    </span>
                                    <span className="text-[10px] font-mono text-slate-300 light:text-slate-600">
                                      Smallest vs Largest
                                    </span>
                                  </div>

                                  {(() => {
                                    const sm = wrapped.shoeCabinet.smallest!;
                                    const lg = wrapped.shoeCabinet.largest!;
                                    const maxScaleCm = Math.max(lg.maxCm, 28);
                                    const smY = shoeCmToY(sm.maxCm, maxScaleCm);
                                    const lgY = shoeCmToY(lg.maxCm, maxScaleCm);
                                    const smScale = (156 - smY) / 100;
                                    const lgScale = (156 - lgY) / 100;
                                    const smStroke = sm.trainee.colors?.primary || '#A78BFA';
                                    const lgStroke = lg.trainee.colors?.primary || '#F59E0B';
                                    const isSameSize = sm.maxCm === lg.maxCm;
                                    const isClose = !isSameSize && Math.abs(smY - lgY) < 10;
                                    const smLabelY = isClose ? Math.min(148, smY + 4.5) : smY;
                                    const lgLabelY = isClose ? Math.max(16, lgY - 4.5) : lgY;

                                    return (
                                      <>
                                        <div className="grid grid-cols-2 gap-2 shrink-0">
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
                                          className="w-full flex-1 min-h-0 rounded-xl bg-[#050816] light:bg-white border border-white/10 light:border-slate-200"
                                          role="img"
                                          aria-label="Tracen Shoe Size Chart Smallest vs Largest"
                                        >
                                          {/* Bottom floor baseline */}
                                          <line
                                            x1="48"
                                            y1="156"
                                            x2="286"
                                            y2="156"
                                            stroke="#A78BFA"
                                            strokeOpacity={0.6}
                                            strokeWidth={1.3}
                                          />
                                          <text
                                            x="44"
                                            y="159"
                                            textAnchor="end"
                                            className="text-[8px] font-bold fill-violet-300 light:fill-violet-800"
                                          >
                                            Floor
                                          </text>

                                          {/* Left vertical ruler axis */}
                                          <line
                                            x1="48"
                                            y1="22"
                                            x2="48"
                                            y2="156"
                                            stroke="#A78BFA"
                                            strokeOpacity={0.45}
                                            strokeWidth={1.1}
                                          />

                                          {/* Smallest representative dashed line & cm label */}
                                          <line
                                            x1="48"
                                            y1={smY}
                                            x2={105 + 6 * smScale}
                                            y2={smY}
                                            stroke={smStroke}
                                            strokeOpacity={0.85}
                                            strokeWidth={1.2}
                                            strokeDasharray="3 3"
                                          />
                                          <text
                                            x="44"
                                            y={smLabelY + 3}
                                            textAnchor="end"
                                            className="text-[8px] font-mono font-bold fill-violet-300 light:fill-violet-800"
                                          >
                                            {sm.maxCm} cm
                                          </text>

                                          {/* Largest representative dashed line & cm label */}
                                          <line
                                            x1="48"
                                            y1={lgY}
                                            x2={215 - 6 * lgScale}
                                            y2={lgY}
                                            stroke={lgStroke}
                                            strokeOpacity={0.85}
                                            strokeWidth={1.2}
                                            strokeDasharray="3 3"
                                          />
                                          {!isSameSize && (
                                            <text
                                              x="44"
                                              y={lgLabelY + 3}
                                              textAnchor="end"
                                              className="text-[8px] font-mono font-bold fill-amber-300 light:fill-amber-700"
                                            >
                                              {lg.maxCm} cm
                                            </text>
                                          )}

                                          <g transform={`translate(105, 156) scale(${smScale})`}>
                                            <UmaFootprintSvg side="left" strokeColor={smStroke} />
                                          </g>
                                          <g transform={`translate(215, 156) scale(${lgScale})`}>
                                            <UmaFootprintSvg side="right" strokeColor={lgStroke} />
                                          </g>
                                        </svg>
                                      </>
                                    );
                                  })()}
                                </div>

                                {/* L ≠ R Unique Fit Spotlight + Horizontal Scrolling Selector */}
                                <div className="lg:col-span-6 p-3.5 rounded-2xl bg-[#090d1f] light:bg-amber-50/60 border border-amber-500/30 light:border-amber-200 h-full flex flex-col justify-between gap-2 overflow-hidden">
                                  <div className="flex items-center justify-between gap-2 shrink-0">
                                    <span className="text-xs font-black text-amber-200 light:text-amber-900">
                                      L ≠ R Unique Fit Spotlight
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 font-mono text-[10px] font-black">
                                      {wrapped.shoeCabinet.asymmetricList.length} Oshis
                                    </span>
                                  </div>

                                  {activeAsymEntry ? (
                                    <>
                                      <div className="flex items-center gap-1.5 overflow-x-auto pr-4 pb-1 custom-scrollbar shrink-0">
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
                                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 whitespace-nowrap transition-all cursor-pointer ${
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
                                        const asymMaxCm = Math.max(
                                          activeAsymEntry.leftCm,
                                          activeAsymEntry.rightCm,
                                          wrapped.shoeCabinet.largest?.maxCm || 28,
                                          28
                                        );
                                        const leftY = shoeCmToY(activeAsymEntry.leftCm, asymMaxCm);
                                        const rightY = shoeCmToY(activeAsymEntry.rightCm, asymMaxCm);
                                        const leftScale = (156 - leftY) / 100;
                                        const rightScale = (156 - rightY) / 100;
                                        return (
                                          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
                                            <div className="flex items-center justify-between text-xs bg-white/[0.04] light:bg-white p-2 rounded-xl border border-white/10 light:border-slate-200 shrink-0">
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
                                              className="w-full flex-1 min-h-0 rounded-xl bg-[#050816] light:bg-white border border-white/10 light:border-slate-200"
                                              role="img"
                                              aria-label="Unique Left vs Right shoe size comparison"
                                            >
                                              <line
                                                x1="30"
                                                y1="156"
                                                x2="244"
                                                y2="156"
                                                stroke="#F59E0B"
                                                strokeOpacity={0.5}
                                              />
                                              <line
                                                x1="30"
                                                y1={leftY}
                                                x2="244"
                                                y2={leftY}
                                                stroke="#38BDF8"
                                                strokeDasharray="3 3"
                                              />
                                              <line
                                                x1="30"
                                                y1={rightY}
                                                x2="244"
                                                y2={rightY}
                                                stroke="#F472B6"
                                                strokeDasharray="3 3"
                                              />
                                              <g transform={`translate(95, 156) scale(${leftScale})`}>
                                                <UmaFootprintSvg
                                                  side="left"
                                                  strokeColor="#38BDF8"
                                                />
                                              </g>
                                              <g transform={`translate(180, 156) scale(${rightScale})`}>
                                                <UmaFootprintSvg
                                                  side="right"
                                                  strokeColor="#F472B6"
                                                />
                                              </g>
                                            </svg>
                                          </div>
                                        );
                                      })()}
                                    </>
                                  ) : (
                                    <div className="flex-1 flex items-center justify-center">
                                      <p className="text-xs text-slate-400 light:text-slate-600 italic text-center">
                                        Every Oshi in your ranked roster wears symmetric shoe sizes!
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-slate-400 light:text-slate-600 italic py-4">
                                No shoe size records found in your roster.
                              </p>
                            )}
                          </div>
                        )}

                        {/* TAB 5: Top 15 Weight Lore (Uniform Height + 3-Row Stretched Card Deck) */}
                        {lockerTab === 'weight' && (
                          <div className="flex-1 min-h-0 flex flex-col justify-between p-3.5 rounded-2xl bg-slate-950/60 light:bg-white border border-white/10 light:border-slate-200 gap-3 overflow-hidden">
                            <div className="flex items-center justify-between gap-2 shrink-0">
                              <span className="text-xs font-black text-amber-200 light:text-amber-800 flex items-center gap-1.5">
                                <Scale className="w-3.5 h-3.5" />
                                <span>TRACEN INFIRMARY • Top 15 Weight Lore</span>
                              </span>
                              <span className="text-[10px] font-mono text-slate-400 light:text-slate-600">
                                {wrapped.weightLore.length} notable scale notes
                              </span>
                            </div>

                            {wrapped.weightLore.length > 0 ? (
                              <div className="flex-1 min-h-0 grid grid-rows-3 grid-flow-col auto-cols-[260px] gap-3 overflow-x-auto pr-4 pb-1 items-stretch custom-scrollbar">
                                {wrapped.weightLore.map((item) => {
                                  const pCol = item.trainee.colors?.primary || '#F59E0B';
                                  return (
                                    <div
                                      key={item.trainee.id}
                                      className="flex flex-col justify-center px-4 py-3 rounded-2xl bg-slate-900/75 light:bg-slate-50 border border-white/10 light:border-slate-200"
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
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
                                        <div className="min-w-0 space-y-0.5">
                                          <div className="flex items-center gap-1.5">
                                            <span className="px-1.5 py-0.2 rounded-md bg-amber-500/20 light:bg-amber-100 text-amber-300 light:text-amber-800 text-[9px] font-mono font-black shrink-0">
                                              #{item.rank}
                                            </span>
                                            <span className="text-xs font-bold text-white light:text-slate-900 truncate">
                                              {getName(item.trainee)}
                                            </span>
                                          </div>
                                          <p className="text-[11px] text-amber-200/95 light:text-slate-700 italic leading-snug line-clamp-2">
                                            &ldquo;{item.weightNote}&rdquo;
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="flex-1 flex items-center justify-center">
                                <p className="text-xs text-slate-400 light:text-slate-600 italic">
                                  Everyone in your Top 15 reported steady scale readings!
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SLIDE 3 — Wide High-Density IRL Racing Timeline */}
                    {activeStep === 2 && (
                      <div
                        data-testid="wrapped-slide-3"
                        className="h-full w-full rounded-3xl p-4 sm:p-5 border border-white/15 light:border-slate-200 bg-gradient-to-br from-slate-900/75 via-amber-950/25 to-indigo-950/35 light:from-white light:via-amber-50/40 light:to-indigo-50/40 flex flex-col justify-between gap-4 shadow-xl overflow-hidden"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-2xl bg-amber-500/20 light:bg-amber-100 border border-amber-400/35 light:border-amber-200 flex items-center justify-center text-amber-300 light:text-amber-700">
                              <History className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 light:text-amber-700">
                                Slide 3 of 5 • Active Career Spans
                              </span>
                              <h3 className="text-base sm:text-lg font-black text-white light:text-slate-900">
                                IRL Racing Timeline
                              </h3>
                            </div>
                          </div>

                          <span className="px-3 py-1 rounded-full bg-amber-500/15 light:bg-amber-50 border border-amber-400/35 light:border-amber-200 text-xs font-bold text-amber-200 light:text-amber-800">
                            {wrapped.eraAffinity.dominantEraLabel}
                          </span>
                        </div>

                        {/* Era Filter Pills + Compact Zoom Bar + Historical Span Badge */}
                        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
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
                                  className={`relative px-3 py-1 rounded-xl text-xs font-bold border shrink-0 transition-colors cursor-pointer ${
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

                          <div className="flex flex-wrap items-center gap-2">
                            <div
                              className="inline-flex items-center rounded-xl bg-slate-950/55 light:bg-white border border-white/10 light:border-slate-200 p-0.5 text-[11px] font-mono shadow-sm"
                              role="group"
                              aria-label="Timeline zoom controls"
                            >
                              <button
                                type="button"
                                disabled={timelineZoom <= TIMELINE_ZOOM_STEPS[0]}
                                onClick={() => setTimelineZoom((curr) => stepZoomValue(curr, -1))}
                                aria-label="Zoom out timeline"
                                title="Zoom out"
                                className="w-6 h-6 rounded-lg flex items-center justify-center font-bold text-slate-200 hover:bg-white/10 light:text-slate-700 light:hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                −
                              </button>
                              <button
                                type="button"
                                onClick={() => setTimelineZoom(1)}
                                title="Reset zoom to 100%"
                                className="px-2 h-6 rounded-lg font-bold text-amber-200 hover:bg-white/10 light:text-amber-700 light:hover:bg-slate-100 tabular-nums cursor-pointer transition-colors"
                              >
                                {Math.round(timelineZoom * 100)}%
                              </button>
                              <button
                                type="button"
                                disabled={
                                  timelineZoom >=
                                  TIMELINE_ZOOM_STEPS[TIMELINE_ZOOM_STEPS.length - 1]
                                }
                                onClick={() => setTimelineZoom((curr) => stepZoomValue(curr, 1))}
                                aria-label="Zoom in timeline"
                                title="Zoom in"
                                className="w-6 h-6 rounded-lg flex items-center justify-center font-bold text-slate-200 hover:bg-white/10 light:text-slate-700 light:hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                +
                              </button>
                            </div>

                            {wrapped.earliestOshi && wrapped.latestOshi && (
                              <div className="text-[11px] font-mono text-slate-300 light:text-slate-700 bg-slate-950/55 light:bg-white px-3 py-1 rounded-xl border border-white/10 light:border-slate-200">
                                {wrapped.earliestOshi.startYear} → {wrapped.latestOshi.endYear} (
                                {wrapped.latestOshi.endYear - wrapped.earliestOshi.startYear + 1} yrs)
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Zoomable 2D Canvas Swimlane Track */}
                        {filteredTimeline.length > 0 ? (
                          <div
                            ref={timelineScrollRef}
                            onMouseDown={handleTimelineMouseDown}
                            title="Drag to explore timeline • Ctrl+Scroll to zoom"
                            className="flex-1 min-h-0 rounded-2xl bg-slate-950/65 light:bg-white border border-white/10 light:border-slate-200 overflow-auto custom-scrollbar flex flex-col py-2.5 cursor-grab active:cursor-grabbing"
                          >
                            <div
                              className="px-6 shrink-0 my-auto"
                              style={{
                                width: `${timelineLayout.trackWidth}px`,
                              }}
                            >
                              {(() => {
                                const labelStep =
                                  timelineLayout.pxPerYear >= 190
                                    ? 1
                                    : timelineLayout.pxPerYear >= 115
                                      ? 2
                                      : 5;
                                const highlightPlacement = spotlightTimelineEntry
                                  ? timelineLayout.placementById[spotlightTimelineEntry.trainee.id]
                                  : undefined;

                                return (
                                  <div className="relative">
                                    {/* Active Career Window Highlight Band matched strictly to rendered capsule width */}
                                    {spotlightTimelineEntry && highlightPlacement && (
                                      <div
                                        className="absolute top-5 bottom-0 pointer-events-none rounded-xl transition-all z-0 box-border"
                                        style={{
                                          left: `${highlightPlacement.xStart}px`,
                                          width: `${Math.max(
                                            highlightPlacement.spanWidthPx,
                                            highlightPlacement.renderedCapsuleWidth
                                          )}px`,
                                          background: `${
                                            spotlightTimelineEntry.trainee.colors?.primary || '#F59E0B'
                                          }20`,
                                          borderLeft: `1px dashed ${
                                            spotlightTimelineEntry.trainee.colors?.primary || '#F59E0B'
                                          }`,
                                          borderRight: `1px dashed ${
                                            spotlightTimelineEntry.trainee.colors?.primary || '#F59E0B'
                                          }`,
                                        }}
                                      />
                                    )}

                                    {/* Subtle Full-Height Vertical Every-Year Tick Guides */}
                                    <div className="absolute inset-0 pointer-events-none z-0">
                                      {timelineLayout.yearTicks.map((yr) => {
                                        const leftPx =
                                          (yr - timelineLayout.minYear) * timelineLayout.pxPerYear;
                                        const isMajor =
                                          yr % labelStep === 0 || yr === timelineLayout.minYear;
                                        return (
                                          <div
                                            key={`vline-${yr}`}
                                            className="absolute top-5 bottom-0 w-px"
                                            style={{
                                              left: `${leftPx}px`,
                                              backgroundColor: isMajor
                                                ? 'rgba(251, 191, 36, 0.22)'
                                                : 'rgba(148, 163, 184, 0.12)',
                                            }}
                                          />
                                        );
                                      })}
                                    </div>

                                    {/* Adaptive Year Tick Axis Labels Header */}
                                    <div className="relative h-5 border-b border-white/10 light:border-slate-200 mb-2">
                                      {timelineLayout.yearTicks.map((yr) => {
                                        const leftPx =
                                          (yr - timelineLayout.minYear) * timelineLayout.pxPerYear;
                                        const isMajor =
                                          yr % labelStep === 0 || yr === timelineLayout.minYear;
                                        if (!isMajor) return null;
                                        return (
                                          <span
                                            key={`ylbl-${yr}`}
                                            style={{ left: `${leftPx}px` }}
                                            className="absolute top-0 text-[10px] font-mono font-black text-amber-300 light:text-amber-700 -translate-x-1/2 select-none"
                                          >
                                            {yr}
                                          </span>
                                        );
                                      })}
                                    </div>

                                    {/* 5+ Non-Overlapping Career Span Swimlanes */}
                                    <div className="relative z-10 space-y-1.5 py-0.5">
                                      {timelineLayout.lanes.map((laneItems, laneIdx) => (
                                        <div key={laneIdx} className="relative h-8">
                                          {laneItems.map(
                                            ({ entry, xStart, renderedCapsuleWidth, isSelected }) => {
                                              const pCol =
                                                entry.trainee.colors?.primary || '#F59E0B';
                                              return (
                                                <button
                                                  key={`${entry.trainee.id}-${entry.startYear}`}
                                                  type="button"
                                                  onClick={() =>
                                                    setSelectedTimelineId(entry.trainee.id)
                                                  }
                                                  style={{
                                                    left: `${xStart}px`,
                                                    width: `${renderedCapsuleWidth}px`,
                                                    borderColor: isSelected ? pCol : `${pCol}66`,
                                                  }}
                                                  className={`box-border absolute top-0 h-8 rounded-full border flex items-center gap-1.5 transition-all cursor-pointer focus:outline-none overflow-hidden ${
                                                    isSelected
                                                      ? 'pl-2 pr-3.5 bg-slate-900 light:bg-white shadow-lg ring-1 ring-amber-400/70'
                                                      : 'pl-1 pr-2.5 bg-slate-900/85 light:bg-slate-50 hover:brightness-110'
                                                  }`}
                                                >
                                                  <span
                                                    className="absolute inset-0 pointer-events-none"
                                                    style={{
                                                      background: `linear-gradient(90deg, ${pCol}34 0%, ${pCol}14 100%)`,
                                                    }}
                                                  />
                                                  <div
                                                    className="relative z-10 w-6 h-6 rounded-full overflow-hidden border shrink-0"
                                                    style={{ borderColor: pCol }}
                                                  >
                                                    <TraineePortrait
                                                      trainee={entry.trainee}
                                                      lookMode={portraitLook}
                                                      alt={getName(entry.trainee)}
                                                      className="w-full h-full"
                                                      imgClassName="w-full h-full object-cover object-top"
                                                      emojiClassName="text-xs"
                                                    />
                                                  </div>
                                                  <span className="relative z-10 text-[10px] font-bold text-white light:text-slate-900 truncate">
                                                    #{entry.rank} {getName(entry.trainee)}
                                                  </span>
                                                  <span className="relative z-10 text-[9px] font-mono text-amber-200 light:text-amber-800 whitespace-nowrap ml-auto shrink-0">
                                                    ({entry.activeLabel})
                                                  </span>
                                                </button>
                                              );
                                            }
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        ) : (
                          <div className="flex-1 flex items-center justify-center">
                            <p className="text-xs text-slate-400 light:text-slate-600 italic text-center">
                              No Oshis in your roster match the selected racing era filter.
                            </p>
                          </div>
                        )}

                        {/* Compact Career Spotlight Footer Strip + Chronological Stepper */}
                        {spotlightTimelineEntry && (() => {
                          const currentIdx = filteredTimeline.findIndex(
                            (e) => e.trainee.id === spotlightTimelineEntry.trainee.id
                          );
                          const hasPrev = currentIdx > 0;
                          const hasNext =
                            currentIdx !== -1 && currentIdx < filteredTimeline.length - 1;
                          return (
                            <div className="p-2.5 sm:p-3 rounded-2xl bg-slate-950/75 light:bg-white border border-amber-400/30 light:border-amber-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className="w-9 h-9 rounded-full overflow-hidden border-2 shrink-0"
                                  style={{
                                    borderColor:
                                      spotlightTimelineEntry.trainee.colors?.primary || '#F59E0B',
                                  }}
                                >
                                  <TraineePortrait
                                    trainee={spotlightTimelineEntry.trainee}
                                    lookMode={portraitLook}
                                    alt={getName(spotlightTimelineEntry.trainee)}
                                    className="w-full h-full"
                                    imgClassName="w-full h-full object-cover object-top"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 light:text-amber-700 block">
                                    Career Spotlight • #{spotlightTimelineEntry.rank}
                                  </span>
                                  <span className="text-sm font-black text-white light:text-slate-900 truncate block">
                                    {getName(spotlightTimelineEntry.trainee)}
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 light:bg-amber-100 text-amber-200 light:text-amber-800 font-bold">
                                  {spotlightTimelineEntry.activeLabel} (
                                  {spotlightTimelineEntry.careerYears} yr
                                  {spotlightTimelineEntry.careerYears === 1 ? '' : 's'})
                                </span>
                                {spotlightTimelineEntry.trainee.bio?.realHorse?.record && (
                                  <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] light:bg-slate-100 text-slate-200 light:text-slate-700">
                                    Record: {spotlightTimelineEntry.trainee.bio.realHorse.record}
                                  </span>
                                )}
                                <div className="inline-flex items-center gap-1 ml-1">
                                  <button
                                    type="button"
                                    disabled={!hasPrev}
                                    onClick={() =>
                                      hasPrev &&
                                      setSelectedTimelineId(
                                        filteredTimeline[currentIdx - 1].trainee.id
                                      )
                                    }
                                    aria-label="Previous chronological Oshi"
                                    title="Previous Oshi"
                                    className="w-7 h-7 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 flex items-center justify-center text-slate-200 light:text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                  >
                                    ◀
                                  </button>
                                  <span className="text-[10px] text-slate-400 light:text-slate-600 px-1">
                                    {currentIdx + 1}/{filteredTimeline.length}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={!hasNext}
                                    onClick={() =>
                                      hasNext &&
                                      setSelectedTimelineId(
                                        filteredTimeline[currentIdx + 1].trainee.id
                                      )
                                    }
                                    aria-label="Next chronological Oshi"
                                    title="Next Oshi"
                                    className="w-7 h-7 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 flex items-center justify-center text-slate-200 light:text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                  >
                                    ▶
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {/* SLIDE 4 — Chromatic Oshi Aura Mixer & #1 Crown Reveal */}
                    {activeStep === 3 && (
                      <div
                        data-testid="wrapped-slide-4"
                        className="relative h-full w-full rounded-3xl overflow-hidden border border-white/15 light:border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xl bg-slate-950/85 light:bg-white/95"
                      >
                        {/* Inner Ambient Aura & Frosted Scrim strictly clipped to rounded-3xl */}
                        <div
                          className="absolute inset-0 rounded-3xl pointer-events-none z-0 opacity-60 light:opacity-25 transition-all"
                          style={{
                            background: activeOrbSwatch
                              ? `radial-gradient(circle at 20% 20%, ${activeOrbSwatch.primary}66, transparent 58%), radial-gradient(circle at 80% 80%, ${activeOrbSwatch.secondary}66, transparent 58%)`
                              : wrapped.auraPalette.gradientCss,
                          }}
                        />
                        <div className="absolute inset-0 rounded-3xl bg-slate-950/65 light:bg-white/75 backdrop-blur-xl pointer-events-none z-0" />

                        <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between gap-4">
                          <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-2xl bg-fuchsia-500/20 light:bg-pink-100 border border-fuchsia-400/35 light:border-pink-200 flex items-center justify-center text-fuchsia-300 light:text-pink-600">
                                <Palette className="w-4 h-4" />
                              </div>
                              <div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-fuchsia-300 light:text-pink-600">
                                  Slide 4 of 5 • Chromatic Aura Mixer
                                </span>
                                <h3 className="text-base sm:text-lg font-black text-white light:text-slate-900">
                                  {wrapped.auraPalette.paletteTitle}
                                </h3>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setSelectedOrbId(null)}
                              className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                                !selectedOrbId
                                  ? 'bg-fuchsia-500/25 light:bg-pink-100 border-fuchsia-300/60 light:border-pink-300 text-white light:text-pink-800 shadow-sm'
                                  : 'bg-white/[0.1] hover:bg-white/[0.18] light:bg-white light:hover:bg-slate-100 border-white/20 light:border-slate-200 text-white light:text-slate-800'
                              }`}
                            >
                              Blend Top 5
                            </button>
                          </div>

                          {/* Top 5 Dual-Color Interactive Orbs */}
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 flex-1 min-h-0">
                            {wrapped.auraPalette.swatches.map((sw) => {
                              const active = selectedOrbId === sw.traineeId;
                              return (
                                <button
                                  key={`${sw.rank}-${sw.traineeId}`}
                                  type="button"
                                  onClick={() => setSelectedOrbId(sw.traineeId)}
                                  className={`h-full p-3.5 rounded-2xl border flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer ${
                                    active
                                      ? 'bg-white/15 light:bg-white border-white light:border-pink-400 ring-2 ring-white/40 light:ring-pink-300/60 shadow-xl scale-[1.02]'
                                      : 'bg-slate-950/60 light:bg-white/80 border-white/15 light:border-slate-200 hover:border-white/40 light:hover:border-pink-300'
                                  }`}
                                >
                                  <span
                                    className="w-14 h-14 rounded-full border-2 border-white/45 shadow-lg shrink-0"
                                    style={{
                                      background: `linear-gradient(135deg, ${sw.primary} 50%, ${sw.secondary} 50%)`,
                                      boxShadow: active
                                        ? `0 0 28px -2px ${sw.primary}, 0 0 14px -2px ${sw.secondary}`
                                        : `0 0 20px -4px ${sw.primary}`,
                                    }}
                                  />
                                  <div className="text-center min-w-0 w-full space-y-0.5">
                                    <span className="text-[10px] font-mono font-black text-amber-300 light:text-amber-700 block">
                                      #{sw.rank}
                                    </span>
                                    <span className="text-xs font-bold text-white light:text-slate-900 truncate block">
                                      {sw.name}
                                    </span>
                                    <span className="text-[9px] font-mono text-slate-300 light:text-slate-600 truncate block">
                                      {sw.primary} · {sw.secondary}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {/* Mystery Teaser Card -> Spring Reveal of #1 Crowned Oshi (Identical Fixed h-[148px] Height) */}
                          {crowned && wrapped.topOshiTeaser && (
                            <div className="h-[148px] shrink-0 px-4 sm:px-5 rounded-2xl bg-slate-950/80 light:bg-white/95 border border-white/15 light:border-slate-200 shadow-2xl flex items-center overflow-hidden">
                              {!revealedTopOshi ? (
                                <div className="w-full flex flex-col md:flex-row items-center justify-between gap-4">
                                  <div className="flex items-center gap-4 min-w-0">
                                    <div
                                      className="w-16 h-16 rounded-2xl border-2 flex items-center justify-center shrink-0"
                                      style={{
                                        borderColor: wrapped.topOshiTeaser.primaryHex,
                                        background: `linear-gradient(135deg, ${wrapped.topOshiTeaser.primaryHex}33, ${wrapped.topOshiTeaser.secondaryHex}33)`,
                                      }}
                                    >
                                      <Lock className="w-7 h-7 text-amber-300 light:text-amber-600" />
                                    </div>
                                    <div className="space-y-1 min-w-0">
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 light:bg-amber-100 text-amber-200 light:text-amber-800 text-[10px] font-black uppercase tracking-wider">
                                        <Crown className="w-3 h-3" />
                                        <span>Your #1 Crowned Oshi Clues</span>
                                      </span>
                                      <p className="text-xs sm:text-sm italic text-slate-200 light:text-slate-700 max-w-xl line-clamp-2">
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
                                    className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-pink-500 to-fuchsia-500 hover:from-amber-400 hover:to-fuchsia-400 text-white text-xs sm:text-sm font-black shadow-lg shadow-pink-500/30 transition-all active:scale-95 shrink-0 cursor-pointer"
                                  >
                                    ✨ Reveal My #1 Crowned Oshi
                                  </button>
                                </div>
                              ) : (
                                <motion.div
                                  initial={{ scale: 0.88, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                                  className="w-full flex items-center gap-4 sm:gap-5 min-w-0"
                                >
                                  <div
                                    className="w-24 h-24 rounded-2xl overflow-hidden border-2 shrink-0 shadow-2xl"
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
                                      emojiClassName="text-4xl"
                                    />
                                  </div>
                                  <div className="space-y-1 min-w-0">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 light:bg-amber-100 border border-amber-300/40 light:border-amber-300 text-amber-200 light:text-amber-800 text-[10px] font-black uppercase tracking-wider">
                                      <Crown className="w-3 h-3" />
                                      <span>Crowned #1 Oshi Revealed</span>
                                    </span>
                                    <h4 className="text-xl sm:text-2xl font-black text-white light:text-slate-900 truncate">
                                      {getName(crowned)}
                                    </h4>
                                    {crowned.bio?.introQuote && (
                                      <p className="text-xs italic text-slate-200 light:text-slate-700 line-clamp-2">
                                        &ldquo;{crowned.bio.introQuote}&rdquo;
                                      </p>
                                    )}
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-300 light:text-slate-600">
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
                        className="h-full w-full rounded-3xl p-4 sm:p-5 border border-white/15 light:border-slate-200 bg-gradient-to-br from-slate-900/75 via-pink-950/30 to-amber-950/25 light:from-white light:via-pink-50/40 light:to-amber-50/40 flex flex-col justify-between gap-4 shadow-xl overflow-hidden"
                      >
                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="w-8 h-8 rounded-2xl bg-amber-500/20 light:bg-amber-100 border border-amber-400/35 light:border-amber-200 flex items-center justify-center text-amber-300 light:text-amber-700">
                            <Award className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 light:text-amber-700">
                              Slide 5 of 5 • Official Certification
                            </span>
                            <h3 className="text-base sm:text-lg font-black text-white light:text-slate-900">
                              Fandom Collector Stamp Press
                            </h3>
                          </div>
                        </div>

                        {/* Rarity Collector Breakdown */}
                        {(() => {
                          const totalRanked = Math.max(wrapped.rankedCount, 1);
                          const lowStarCount =
                            wrapped.trainerStamp.rarityBreakdown.star1 +
                            wrapped.trainerStamp.rarityBreakdown.star2;
                          const collectorCards = [
                            {
                              key: 'star3',
                              label: '3★ Headliners',
                              count: wrapped.trainerStamp.rarityBreakdown.star3,
                              pct: Math.round(
                                (wrapped.trainerStamp.rarityBreakdown.star3 / totalRanked) * 100
                              ),
                              borderCls: 'border-amber-400/30 light:border-amber-200',
                              labelCls: 'text-amber-300 light:text-amber-700',
                              badgeCls:
                                'bg-amber-500/15 light:bg-amber-50 text-amber-200 light:text-amber-800 border-amber-400/30 light:border-amber-200',
                              trainees: collectorTierPreview.star3,
                            },
                            {
                              key: 'lowStar',
                              label: '1★ & 2★ Favorites',
                              count: lowStarCount,
                              pct: Math.round((lowStarCount / totalRanked) * 100),
                              borderCls: 'border-cyan-400/30 light:border-cyan-200',
                              labelCls: 'text-cyan-300 light:text-cyan-700',
                              badgeCls:
                                'bg-cyan-500/15 light:bg-cyan-50 text-cyan-200 light:text-cyan-800 border-cyan-400/30 light:border-cyan-200',
                              trainees: collectorTierPreview.lowStar,
                            },
                            {
                              key: 'special',
                              label: 'Upcoming / NPC / Staff',
                              count: wrapped.trainerStamp.rarityBreakdown.special,
                              pct: Math.round(
                                (wrapped.trainerStamp.rarityBreakdown.special / totalRanked) * 100
                              ),
                              borderCls: 'border-fuchsia-400/30 light:border-fuchsia-200',
                              labelCls: 'text-fuchsia-300 light:text-fuchsia-700',
                              badgeCls:
                                'bg-fuchsia-500/15 light:bg-fuchsia-50 text-fuchsia-200 light:text-fuchsia-800 border-fuchsia-400/30 light:border-fuchsia-200',
                              trainees: collectorTierPreview.special,
                            },
                          ];

                          return (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1 min-h-0">
                              {collectorCards.map((card) => (
                                <div
                                  key={card.key}
                                  className={`h-full p-4 rounded-2xl bg-slate-950/60 light:bg-white border ${card.borderCls} flex flex-col justify-between gap-3`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span
                                        className={`text-[10px] font-black uppercase tracking-wider ${card.labelCls}`}
                                      >
                                        {card.label}
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold ${card.badgeCls}`}
                                      >
                                        {card.pct}%
                                      </span>
                                    </div>
                                    <p className="text-3xl sm:text-4xl font-black text-white light:text-slate-900 mt-1.5 tabular-nums">
                                      {card.count}
                                    </p>
                                    <p className="text-[11px] text-slate-300 light:text-slate-600 mt-0.5">
                                      {card.pct}% of Top {wrapped.rankedCount}
                                    </p>
                                  </div>

                                  <div className="pt-2 border-t border-white/10 light:border-slate-200 flex items-center justify-between gap-2">
                                    {card.trainees.length > 0 ? (
                                      <div className="flex items-center gap-1.5">
                                        {card.trainees.map((t) => (
                                          <div
                                            key={t.id}
                                            title={getName(t)}
                                            className="w-8 h-8 rounded-full overflow-hidden border border-white/25 light:border-slate-300 shrink-0 shadow-sm"
                                          >
                                            <TraineePortrait
                                              trainee={t}
                                              lookMode={portraitLook}
                                              themeIntensity="rich"
                                              alt={getName(t)}
                                              className="w-full h-full"
                                              imgClassName="w-full h-full object-cover object-top"
                                              emojiClassName="text-sm"
                                            />
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <span className="text-[10px] text-slate-400 light:text-slate-500 italic">
                                        None ranked in this tier
                                      </span>
                                    )}
                                    {card.trainees.length > 0 && (
                                      <span className="text-[10px] font-mono text-slate-400 light:text-slate-500 truncate">
                                        Top {card.trainees.length}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}

                        {/* Interactive Trainer License Card + Slamming Foil Stamp */}
                        <div className="relative h-[148px] shrink-0 px-5 py-4 rounded-3xl bg-slate-950/80 light:bg-white border-2 border-pink-400/40 light:border-pink-300 overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-5 shadow-2xl">
                          <div className="space-y-1.5 max-w-xl min-w-0">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-pink-500/20 light:bg-pink-100 border border-pink-400/40 light:border-pink-300 text-pink-200 light:text-pink-700 text-[10px] font-black tracking-wider">
                              <Stamp className="w-3 h-3" />
                              <span>{wrapped.trainerStamp.badge}</span>
                            </span>
                            <h4 className="text-lg sm:text-xl font-black text-white light:text-slate-900 truncate">
                              {wrapped.trainerStamp.title}
                            </h4>
                            <p className="text-xs text-slate-300 light:text-slate-600 leading-relaxed line-clamp-2">
                              {wrapped.trainerStamp.subtitle}
                            </p>
                          </div>

                          <div className="flex flex-col items-center justify-center gap-2 shrink-0">
                            {stampPressed && (
                              <motion.div
                                initial={{ scale: 2.3, opacity: 0, rotate: -18 }}
                                animate={{ scale: 1, opacity: 1, rotate: -7 }}
                                transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                                className="px-3.5 py-1.5 rounded-2xl border-4 border-double border-amber-400 bg-gradient-to-br from-rose-600/90 to-amber-500/90 text-white font-black text-[11px] tracking-widest uppercase shadow-xl"
                              >
                                ✓ CERTIFIED TRACEN TRAINER
                              </motion.div>
                            )}

                            <button
                              type="button"
                              onClick={handleStampPress}
                              data-keep-white="true"
                              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-pink-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-white text-xs sm:text-sm font-black shadow-lg shadow-pink-500/30 transition-all active:scale-95 cursor-pointer"
                            >
                              🔏 Stamp My Trainer License
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            )}

            {/* FINAL STAGE (activeStep === 5) & ALWAYS-MOUNTED EXPORTABLE BENTO CANVAS */}
            <div
              className={
                activeStep === 5
                  ? 'flex-1 min-h-0 flex items-center justify-center overflow-hidden'
                  : 'fixed -left-[12000px] top-0 pointer-events-none opacity-100'
              }
            >
              <div
                className={
                  activeStep === 5
                    ? isPortraitFormat
                      ? 'scale-[0.52] sm:scale-[0.55] origin-center shrink-0'
                      : 'scale-[0.82] sm:scale-[0.86] origin-center shrink-0'
                    : 'shrink-0'
                }
              >
                <div
                  ref={exportRef}
                  data-export-theme="dark"
                  data-testid="oshi-wrapped-canvas"
                  data-format={format}
                  style={{
                    width: isPortraitFormat ? '540px' : '900px',
                    minHeight: isPortraitFormat ? '900px' : '540px',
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

                  {/* Main Bento Body — Adapts Cleanly Between Landscape (900x540) and Portrait (540x900) */}
                  <div
                    className={`relative z-10 grid gap-3 flex-1 ${
                      isPortraitFormat ? 'grid-cols-1' : 'grid-cols-12'
                    }`}
                  >
                    {/* COLUMN A: #1 Crowned Oshi Spotlight + Trainer Stamp */}
                    <div className={`${isPortraitFormat ? '' : 'col-span-5'} flex flex-col gap-3`}>
                      {crowned && (() => {
                        const podiumRunners = wrapped.top5.filter(
                          (entry) => entry.rank === 2 || entry.rank === 3
                        );
                        const dormLabel = crowned.bio?.dormitory || 'Tracen Campus';
                        const threeSizesStr = crowned.bio?.threeSizes
                          ? `${crowned.bio.threeSizes.bust}-${crowned.bio.threeSizes.waist}-${crowned.bio.threeSizes.hip}`
                          : null;
                        const heightAndSizes = crowned.bio?.heightCm
                          ? `${crowned.bio.heightCm}cm${threeSizesStr ? ` · ${threeSizesStr}` : ''}`
                          : threeSizesStr || '—';
                        const signatureStyle = getSignatureStyleLabel(crowned, mode);
                        const birthdayLabel = crowned.bio?.birthday || 'Secret';

                        return (
                          <div
                            className="p-3.5 rounded-2xl bg-slate-950/75 backdrop-blur-md relative overflow-hidden flex-1 flex flex-col justify-between gap-2"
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

                            {/* Top Portrait & Crowned Name Header */}
                            <div className="relative z-10 flex items-center gap-3">
                              <div
                                className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border-2 shadow-xl"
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
                                  emojiClassName="text-3xl"
                                />
                              </div>
                              <div className="min-w-0 space-y-0.5">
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

                            {/* Middle Zone: 2x2 Vital Specs Pill Grid + TOP 3 PODIUM Strip */}
                            <div className="relative z-10 space-y-2">
                              <div className="grid grid-cols-2 gap-1.5">
                                <div className="px-2.5 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 min-w-0">
                                  <span className="text-[8px] font-black uppercase tracking-wider text-emerald-300/90 block leading-none mb-0.5">
                                    Dormitory
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-100 truncate block leading-tight">
                                    {dormLabel}
                                  </span>
                                </div>
                                <div className="px-2.5 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 min-w-0">
                                  <span className="text-[8px] font-black uppercase tracking-wider text-pink-300/90 block leading-none mb-0.5">
                                    Height &amp; 3-Sizes
                                  </span>
                                  <span className="text-[10px] font-bold font-mono text-slate-100 truncate block leading-tight">
                                    {heightAndSizes}
                                  </span>
                                </div>
                                <div className="px-2.5 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 min-w-0">
                                  <span className="text-[8px] font-black uppercase tracking-wider text-cyan-300/90 block leading-none mb-0.5">
                                    Signature Style
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-100 truncate block leading-tight">
                                    {signatureStyle}
                                  </span>
                                </div>
                                <div className="px-2.5 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 min-w-0">
                                  <span className="text-[8px] font-black uppercase tracking-wider text-amber-300/90 block leading-none mb-0.5">
                                    Birthday
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-100 truncate block leading-tight">
                                    {birthdayLabel}
                                  </span>
                                </div>
                              </div>

                              {/* TOP 3 PODIUM Strip (#2 & #3) */}
                              <div className="space-y-1">
                                <span className="text-[8px] font-black uppercase tracking-widest text-amber-300/90 block leading-none">
                                  TOP 3 PODIUM
                                </span>
                                {podiumRunners.length > 0 ? (
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {podiumRunners.map((runner) => {
                                      const rColor = runner.trainee.colors?.primary || '#A78BFA';
                                      return (
                                        <div
                                          key={`podium-${runner.rank}-${runner.trainee.id}`}
                                          className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-white/[0.04] border border-white/10 min-w-0"
                                        >
                                          <div
                                            className="w-6 h-6 rounded-full overflow-hidden shrink-0 border"
                                            style={{ borderColor: rColor }}
                                          >
                                            <TraineePortrait
                                              trainee={runner.trainee}
                                              lookMode={portraitLook}
                                              alt={getName(runner.trainee)}
                                              className="w-full h-full"
                                              imgClassName="w-full h-full object-cover object-top"
                                              emojiClassName="text-xs"
                                            />
                                          </div>
                                          <div className="min-w-0 flex items-center gap-1">
                                            <span className="text-[9px] font-mono font-black text-amber-300 shrink-0">
                                              #{runner.rank}
                                            </span>
                                            <span className="text-[10px] font-bold text-slate-100 truncate">
                                              {getName(runner.trainee)}
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <div className="px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-[9px] text-slate-400 italic">
                                    Assign #2 &amp; #3 Oshis to complete your podium
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Bottom Intro Quote */}
                            {crowned.bio?.introQuote && (
                              <p className="relative z-10 text-[10.5px] text-slate-200/95 italic leading-snug line-clamp-2 pl-2.5 border-l-2 border-white/30">
                                &ldquo;{crowned.bio.introQuote}&rdquo;
                              </p>
                            )}
                          </div>
                        );
                      })()}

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
                    <div className={`${isPortraitFormat ? '' : 'col-span-7'} flex flex-col gap-3`}>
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
                      Umawife Analyzer • Oshi Wrapped ({format === 'portrait' ? '540×900 Portrait' : '900×540 Landscape'})
                    </span>
                    <span className="font-mono text-pink-300">
                      Top {wrapped.rankedCount} Oshis • {analysis.archetype.title}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Footer Navigation Bar (Pinned) */}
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
              onClick={handleReplay}
              className="px-3.5 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 text-xs font-bold text-slate-100 light:text-slate-800 flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay Highlights</span>
            </button>
          )}
        </div>
      )}
    </ModalShell>
  );
};
