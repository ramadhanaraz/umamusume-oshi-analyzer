'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  ArrowLeft,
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
  Footprints,
  Zap,
  ShieldAlert,
  Users,
  Swords,
  GitBranch,
  Coins,
  MapPin,
  HeartPulse,
  Plus,
  BookOpen,
  CalendarDays,
  Award,
  ChevronDown,
  ChevronUp,
  BarChart3,
} from 'lucide-react';
import {
  Trainee,
  PortraitLookMode,
  TerminologyMode,
  TERMINOLOGY,
  CareerYear,
  RaceGrade,
  TraineeCareerObjective,
  TraineeCareerRival,
  TraineePedigreeNode,
} from '../../types/trainee';
import { TRAINEES } from '../../data/trainees';
import { getTraineeCategory, parseRaceRecord } from '../../utils/traineeHelpers';
import { getGradeBadgeStyle } from '../../utils/gradeStyles';
import {
  getUmaBioGlassStyle,
  hexToRgba,
  getReadableAccentTextColor,
} from '../../utils/colorHelpers';
import { TraineePortrait } from '../common/TraineePortrait';
import { ScratchSecretCard } from '../common/ScratchSecretCard';

interface OshiBioModalProps {
  trainee: Trainee | null;
  allTrainees?: Trainee[];
  mode?: TerminologyMode;
  initialLook?: PortraitLookMode;
  onSelectTrainee?: (trainee: Trainee) => void;
  onClose: () => void;
}

type BioTab = 'profile' | 'career' | 'rl';

const CAREER_YEARS: { key: CareerYear; label: string; startTurn: number; endTurn: number }[] = [
  { key: 'Junior', label: 'Junior Year', startTurn: 1, endTurn: 24 },
  { key: 'Classic', label: 'Classic Year', startTurn: 25, endTurn: 48 },
  { key: 'Senior', label: 'Senior Year', startTurn: 49, endTurn: 72 },
];

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const HALF_MONTH_SLOTS: { offset: number; label: string }[] = Array.from({ length: 24 }, (_, i) => ({
  offset: i,
  label: `${i % 2 === 0 ? 'Early' : 'Late'} ${MONTHS_SHORT[Math.floor(i / 2)]}`,
}));

const GRADE_STYLE_MAP: Record<
  RaceGrade,
  { badge: string; cellBorder: string; cellBg: string; bar: string }
> = {
  G1: {
    badge: 'bg-sky-500/25 text-sky-200 border-sky-400/50',
    cellBorder: 'border-sky-400/45',
    cellBg: 'bg-sky-500/[0.11]',
    bar: 'bg-gradient-to-r from-sky-400 to-blue-500',
  },
  G2: {
    badge: 'bg-rose-500/25 text-rose-200 border-rose-400/50',
    cellBorder: 'border-rose-400/45',
    cellBg: 'bg-rose-500/[0.10]',
    bar: 'bg-gradient-to-r from-rose-400 to-pink-500',
  },
  G3: {
    badge: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    cellBorder: 'border-emerald-400/45',
    cellBg: 'bg-emerald-500/[0.10]',
    bar: 'bg-gradient-to-r from-emerald-400 to-teal-500',
  },
  OP: {
    badge: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
    cellBorder: 'border-amber-400/40',
    cellBg: 'bg-amber-500/[0.09]',
    bar: 'bg-gradient-to-r from-amber-400 to-orange-500',
  },
  'Pre-OP': {
    badge: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/45',
    cellBorder: 'border-indigo-400/35',
    cellBg: 'bg-indigo-500/[0.08]',
    bar: 'bg-gradient-to-r from-indigo-400 to-violet-500',
  },
  Debut: {
    badge: 'bg-lime-500/25 text-lime-200 border-lime-400/50',
    cellBorder: 'border-lime-400/45',
    cellBg: 'bg-lime-500/[0.10]',
    bar: 'bg-gradient-to-r from-lime-400 to-emerald-500',
  },
};

function formatReleaseDate(iso?: string | null): string {
  if (!iso || !iso.trim()) return '';
  const parts = iso.trim().split('-');
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts.map((p) => parseInt(p, 10));
  if (isNaN(y) || isNaN(m) || isNaN(d)) return iso;
  const monthLabel = MONTHS_SHORT[m - 1];
  return monthLabel ? `${monthLabel} ${d}, ${y}` : iso;
}

export const OshiBioModal: React.FC<OshiBioModalProps> = ({
  trainee,
  allTrainees,
  mode = 'global',
  initialLook = 'race',
  onSelectTrainee,
  onClose,
}) => {
  const [history, setHistory] = useState<Trainee[]>([]);
  const [internalTrainee, setInternalTrainee] = useState<Trainee | null>(trainee);
  const internalNavRef = useRef(false);

  const [modalLook, setModalLook] = useState<PortraitLookMode>(initialLook);
  const [activeTab, setActiveTab] = useState<BioTab>('profile');
  const [activeYear, setActiveYear] = useState<CareerYear>('Junior');
  const [includeOptionalRivals, setIncludeOptionalRivals] = useState(true);
  const [showAptitudes, setShowAptitudes] = useState(false);
  const [copiedHex, setCopiedHex] = useState<'primary' | 'secondary' | null>(null);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<number, boolean>>({});
  const [isScrolled, setIsScrolled] = useState(false);

  const careerTrackRef = useRef<HTMLDivElement | null>(null);
  const yearPanelRefs = useRef<Record<CareerYear, HTMLDivElement | null>>({
    Junior: null,
    Classic: null,
    Senior: null,
  });

  // Keep internal display trainee & history in sync with external prop changes
  useEffect(() => {
    if (!trainee) {
      setInternalTrainee(null);
      setHistory([]);
      internalNavRef.current = false;
      return;
    }

    setInternalTrainee(trainee);
    if (internalNavRef.current) {
      internalNavRef.current = false;
    } else {
      // Opened fresh from outside modal -> clear navigation history
      setHistory([]);
    }
  }, [trainee]);

  const currentTrainee = onSelectTrainee ? trainee : internalTrainee;

  const rosterLookup = useMemo(() => {
    const source = allTrainees && allTrainees.length > 0 ? allTrainees : TRAINEES;
    const map = new Map<string, Trainee>();
    for (const item of source) {
      map.set(item.id, item);
    }
    return map;
  }, [allTrainees]);

  useEffect(() => {
    if (!currentTrainee) return;
    setModalLook(currentTrainee.casualImage ? initialLook : 'race');
    setActiveTab('profile');
    setActiveYear('Junior');
    setIncludeOptionalRivals(true);
    setShowAptitudes(false);
    setRevealedSecrets({});
    setCopiedHex(null);
    setIsScrolled(false);
  }, [currentTrainee, initialLook]);

  const handleClose = () => {
    setHistory([]);
    onClose();
  };

  useEffect(() => {
    if (!currentTrainee) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHistory([]);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentTrainee, onClose]);

  const bio = currentTrainee?.bio;
  const category = currentTrainee ? getTraineeCategory(currentTrainee) : 'playable';
  const isHuman = category === 'human';
  const isPlayable = category === 'playable';
  const showReleaseCard = category === 'playable' || category === 'upcoming';

  const objectives = useMemo(
    () => (!isHuman && bio?.objectives ? bio.objectives : []),
    [isHuman, bio?.objectives]
  );

  const careerRivals = useMemo(
    () => (!isHuman && bio?.careerRivals ? bio.careerRivals : []),
    [isHuman, bio?.careerRivals]
  );

  const hasCareerTab = !isHuman && (objectives.length > 0 || careerRivals.length > 0);
  const hasRealHorse =
    !isHuman &&
    Boolean(
      bio?.realHorse &&
        (bio.realHorse.active ||
          bio.realHorse.record ||
          bio.realHorse.country ||
          bio.realHorse.dob ||
          bio.realHorse.earnings ||
          bio.realHorse.pedigree)
    );

  // Build per-turn calendar index for the Career Planner tab
  const calendarByTurn = useMemo(() => {
    const map = new Map<
      number,
      {
        objectives: TraineeCareerObjective[];
        rivalRaces: TraineeCareerRival[];
        uniqueRivalIds: string[];
      }
    >();

    for (const obj of objectives) {
      const existing = map.get(obj.turn) || { objectives: [], rivalRaces: [], uniqueRivalIds: [] };
      existing.objectives.push(obj);
      map.set(obj.turn, existing);
    }

    for (const rv of careerRivals) {
      if (!includeOptionalRivals && !rv.isObjectiveRace) continue;
      const existing = map.get(rv.turn) || { objectives: [], rivalRaces: [], uniqueRivalIds: [] };
      existing.rivalRaces.push(rv);
      for (const slug of rv.rivals) {
        if (!existing.uniqueRivalIds.includes(slug)) {
          existing.uniqueRivalIds.push(slug);
        }
      }
      map.set(rv.turn, existing);
    }

    return map;
  }, [objectives, careerRivals, includeOptionalRivals]);

  // Year counts for Junior | Classic | Senior switcher badges
  const yearEventCounts = useMemo(() => {
    const counts: Record<CareerYear, number> = { Junior: 0, Classic: 0, Senior: 0 };
    for (const y of CAREER_YEARS) {
      let activeTurns = 0;
      for (let t = y.startTurn; t <= y.endTurn; t++) {
        if (calendarByTurn.has(t)) activeTurns++;
      }
      counts[y.key] = activeTurns;
    }
    return counts;
  }, [calendarByTurn]);

  // Compact Rival Summary strip
  const rivalSummary = useMemo(() => {
    const counts = new Map<
      string,
      { trainee: Trainee; encounters: number; objectiveEncounters: number }
    >();
    for (const rv of careerRivals) {
      if (!includeOptionalRivals && !rv.isObjectiveRace) continue;
      for (const slug of rv.rivals) {
        const matched = rosterLookup.get(slug);
        if (!matched) continue;
        const cur = counts.get(slug) || { trainee: matched, encounters: 0, objectiveEncounters: 0 };
        cur.encounters += 1;
        if (rv.isObjectiveRace) cur.objectiveEncounters += 1;
        counts.set(slug, cur);
      }
    }
    return Array.from(counts.values()).sort((a, b) => {
      if (b.encounters !== a.encounters) return b.encounters - a.encounters;
      if (b.objectiveEncounters !== a.objectiveEncounters) {
        return b.objectiveEncounters - a.objectiveEncounters;
      }
      return a.trainee.nameEn.localeCompare(b.trainee.nameEn);
    });
  }, [careerRivals, includeOptionalRivals, rosterLookup]);

  if (!currentTrainee) return null;

  const primary = currentTrainee.colors?.primary || '#EC4899';
  const secondary = currentTrainee.colors?.secondary || '#6366F1';
  const taglineColor = getReadableAccentTextColor(secondary, primary);
  const hasCasual = Boolean(currentTrainee.casualImage);
  const activeLook: PortraitLookMode = hasCasual ? modalLook : 'race';
  const dict = TERMINOLOGY[mode] || TERMINOLOGY.global;

  const vaDisplay =
    bio?.voiceActor?.en && bio?.voiceActor?.jp
      ? `${bio.voiceActor.en} (${bio.voiceActor.jp})`
      : bio?.voiceActor?.en || bio?.voiceActor?.jp || 'TBA';

  const jpDateFormatted = formatReleaseDate(currentTrainee.release?.jpDate);
  const globalDateFormatted = formatReleaseDate(currentTrainee.release?.globalDate);
  const globalEstimatedFormatted = formatReleaseDate(currentTrainee.release?.globalEstimatedDate);

  const jpReleaseLabel = jpDateFormatted || (category === 'upcoming' ? 'TBA / Upcoming' : 'TBA');
  const globalReleaseLabel =
    globalDateFormatted ||
    (globalEstimatedFormatted
      ? `Est. ${globalEstimatedFormatted}`
      : category === 'playable'
      ? 'JP Exclusive'
      : 'TBA / Upcoming');

  const parsedRecord = parseRaceRecord(bio?.realHorse?.record);
  const secretsCount = bio?.secrets?.length || 0;
  const allSecretsRevealed =
    secretsCount > 0 &&
    Array.from({ length: secretsCount }, (_, i) => i).every((i) => revealedSecrets[i]);

  const resolvedActiveTab: BioTab =
    activeTab === 'career' && !hasCareerTab
      ? 'profile'
      : activeTab === 'rl' && !hasRealHorse
      ? 'profile'
      : activeTab;

  // Native A-rank highlights for the collapsed Base Racing Aptitudes header
  const shortLabels = {
    front: mode === 'jp' ? '逃' : 'FR',
    pace: mode === 'jp' ? '先' : 'PC',
    late: mode === 'jp' ? '差' : 'LS',
    end: mode === 'jp' ? '追' : 'EC',
    short: mode === 'jp' ? '短' : 'SP',
    mile: mode === 'jp' ? 'マ' : 'MI',
    medium: mode === 'jp' ? '中' : 'MD',
    long: mode === 'jp' ? '長' : 'LG',
  };

  const nativeAHighlights: string[] = [];
  if (isPlayable) {
    (['front', 'pace', 'late', 'end'] as const).forEach((k) => {
      if (['S', 'A'].includes(currentTrainee.style?.[k])) {
        nativeAHighlights.push(mode === 'jp' ? dict.style[k].split(' ')[0] : shortLabels[k]);
      }
    });
    (['short', 'mile', 'medium', 'long'] as const).forEach((k) => {
      if (['S', 'A'].includes(currentTrainee.distance?.[k])) {
        nativeAHighlights.push(mode === 'jp' ? dict.distance[k].split(' ')[0] : shortLabels[k]);
      }
    });
  }

  const previousTrainee = history.length > 0 ? history[history.length - 1] : null;
  const previousTraineeName = previousTrainee
    ? mode === 'jp'
      ? previousTrainee.nameJp || previousTrainee.nameEn
      : previousTrainee.nameEn
    : '';

  const handleSwitchToTrainee = (target: Trainee) => {
    if (target.id === currentTrainee.id) return;
    setHistory((prev) => [...prev, currentTrainee]);
    internalNavRef.current = true;
    if (onSelectTrainee) {
      onSelectTrainee(target);
    } else {
      setInternalTrainee(target);
    }
  };

  const handleGoBack = () => {
    if (history.length === 0) return;
    const prevTarget = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    internalNavRef.current = true;
    if (onSelectTrainee) {
      onSelectTrainee(prevTarget);
    } else {
      setInternalTrainee(prevTarget);
    }
  };

  const handleScrollToYear = (year: CareerYear) => {
    setActiveYear(year);
    const panel = yearPanelRefs.current[year];
    if (panel && typeof panel.scrollIntoView === 'function') {
      panel.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }
  };

  const handleCareerTrackScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    if (!container.clientWidth) return;
    const idx = Math.round(container.scrollLeft / container.clientWidth);
    const clamped = Math.max(0, Math.min(CAREER_YEARS.length - 1, idx));
    const nextYear = CAREER_YEARS[clamped]?.key;
    if (nextYear && nextYear !== activeYear) {
      setActiveYear(nextYear);
    }
  };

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

  const renderPedigreeNode = (
    node: TraineePedigreeNode | undefined,
    roleLabel: string,
    compact = false
  ) => {
    if (!node) {
      return (
        <div
          className={`rounded-xl bg-white/[0.03] border border-white/10 ${
            compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
          }`}
        >
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block">
            {roleLabel}
          </span>
          <span className="text-[11px] text-slate-500 italic">Unknown</span>
        </div>
      );
    }

    const matched = node.traineeId ? rosterLookup.get(node.traineeId) : undefined;
    if (matched) {
      return (
        <button
          type="button"
          onClick={() => handleSwitchToTrainee(matched)}
          aria-label={`View ${matched.nameEn} profile (${roleLabel})`}
          className={`w-full text-left rounded-xl bg-amber-400/12 hover:bg-amber-400/22 border border-amber-400/40 hover:border-amber-300/70 transition-all flex items-center gap-2 group cursor-pointer active:scale-[0.98] ${
            compact ? 'px-2 py-1.5' : 'px-2.5 py-2'
          }`}
        >
          <div className="w-8 h-8 rounded-full overflow-hidden border border-amber-300/60 shrink-0 shadow-sm">
            <TraineePortrait
              trainee={matched}
              lookMode="race"
              alt={matched.nameEn}
              className="w-full h-full"
              imgClassName="w-full h-full object-cover object-top"
              emojiClassName="text-sm"
            />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300/90 block leading-none">
              {roleLabel}
            </span>
            <span className="text-xs font-black text-white group-hover:text-amber-100 truncate block mt-0.5">
              {matched.nameEn}
            </span>
          </div>
          <Sparkles className="w-3 h-3 text-amber-300 shrink-0 opacity-80 group-hover:opacity-100" />
        </button>
      );
    }

    return (
      <div
        className={`rounded-xl bg-white/[0.04] border border-white/12 ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
        }`}
      >
        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block leading-none">
          {roleLabel}
        </span>
        <span
          className="text-xs font-bold text-slate-200 truncate block mt-0.5"
          title={node.name}
        >
          {node.name}
        </span>
      </div>
    );
  };

  const scrollMaskStyle: React.CSSProperties = isScrolled
    ? {
        maskImage: 'linear-gradient(to bottom, transparent 0%, black 34px, black 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 34px, black 100%)',
      }
    : {};

  const winRatePct =
    bio?.realHorse?.races && bio.realHorse.races > 0 && typeof bio.realHorse.wins === 'number'
      ? Math.round((bio.realHorse.wins / bio.realHorse.races) * 100)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 animate-fadeIn"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="oshi-bio-modal-title"
    >
      {/* Full-Fledged Two-Color Frosted Glassmorphic Bio Modal (luminance-guarded) */}
      <div
        data-export-theme="dark"
        className="w-full max-w-3xl max-h-[92vh] backdrop-blur-2xl border border-white/20 rounded-3xl shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_28px_90px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col animate-scaleIn relative text-slate-100"
        style={getUmaBioGlassStyle(primary, secondary)}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Seamless Floating Top Bar with Back History Button & Close Button */}
        <div className="relative z-20 shrink-0 px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-2">
          {/* Left: Back Navigation Button (when history exists) + Status Badges */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {previousTrainee && (
              <button
                type="button"
                onClick={handleGoBack}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/60 hover:bg-white/[0.18] text-white backdrop-blur-md border border-white/25 text-[11px] font-black transition-all active:scale-95 shadow-sm cursor-pointer max-w-[200px]"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Back to {previousTraineeName}</span>
              </button>
            )}

            {category === 'playable' ? (
              <>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/45 backdrop-blur-md border border-white/20 text-[10px] font-black text-amber-300 shadow-sm">
                  <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                  <span>{currentTrainee.baseRarity}★</span>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full bg-slate-950/45 backdrop-blur-md border text-[10px] font-black shadow-sm ${
                    currentTrainee.isReleasedGlobal
                      ? 'border-emerald-400/45 text-emerald-300'
                      : 'border-cyan-400/45 text-cyan-300'
                  }`}
                >
                  {currentTrainee.isReleasedGlobal ? 'Global & JP' : 'JP Playable'}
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
            onClick={handleClose}
            aria-label="Close bio modal"
            className="p-2 rounded-xl bg-slate-950/40 hover:bg-white/[0.16] text-slate-200 hover:text-white backdrop-blur-md border border-white/15 transition-all active:scale-90 shadow-md cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div
          onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 6)}
          style={scrollMaskStyle}
          className="overflow-y-auto custom-scrollbar px-4 sm:px-6 pt-2 pb-6 relative z-10 space-y-5"
        >
          {/* Portrait + Identity Hero Row (Pinned at Top) */}
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 sm:gap-5">
            {/* Portrait Column with In-Modal Switcher */}
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden shadow-2xl border-2"
                style={{ borderColor: hexToRgba(primary, 0.7) }}
              >
                <TraineePortrait
                  trainee={currentTrainee}
                  lookMode={activeLook}
                  themeIntensity="rich"
                  alt={currentTrainee.nameEn}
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
                <span className="text-2xl select-none">{currentTrainee.emoji}</span>
                <h2
                  id="oshi-bio-modal-title"
                  className="text-xl sm:text-2xl font-black text-white tracking-tight truncate drop-shadow-sm"
                >
                  {currentTrainee.nameEn}
                </h2>
              </div>

              {currentTrainee.nameJp && (
                <p className="text-xs font-semibold text-slate-300/80">{currentTrainee.nameJp}</p>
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

          {/* Core Vitals & Server Release Grid (Pinned Above Accordion & Tabs) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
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

            {bio?.shoes && (
              <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300/80">
                  <Footprints className="w-3 h-3 text-violet-400" />
                  <span>Shoe Size</span>
                </div>
                <p
                  className="text-xs font-black text-violet-200 leading-snug"
                  title={bio.shoes}
                >
                  {bio.shoes}
                </p>
              </div>
            )}

            <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300/80">
                <Home className="w-3 h-3 text-emerald-400" />
                <span>{isHuman ? 'Affiliation' : 'Dormitory'}</span>
              </div>
              <p
                className="text-xs font-black text-white truncate"
                title={bio?.dormitory || 'Tracen Academy'}
              >
                {bio?.dormitory || 'Tracen Academy'}
              </p>
              {bio?.schoolDivision && (
                <p className="text-[10px] text-slate-300/80 flex items-center gap-1 truncate">
                  <GraduationCap className="w-2.5 h-2.5 shrink-0" />
                  <span>{bio.schoolDivision}</span>
                </p>
              )}
            </div>

            {showReleaseCard && (
              <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1 col-span-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300/80">
                  <Globe className="w-3 h-3 text-indigo-400" />
                  <span>Server Release Dates</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-0.5">
                  <div className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-slate-950/40 border border-white/10">
                    <span className="text-slate-300/80 font-semibold">JP</span>
                    <span className="font-mono font-bold text-cyan-200 truncate">
                      {jpReleaseLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-slate-950/40 border border-white/10">
                    <span className="text-slate-300/80 font-semibold">Global</span>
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
            )}
          </div>

          {/* Collapsible Base Racing Aptitudes Accordion (Playable Umas only, hidden for human/npc/upcoming) */}
          {isPlayable && (
            <div className="rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAptitudes((prev) => !prev)}
                aria-expanded={showAptitudes}
                className="w-full px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-white">
                    <BarChart3 className="w-3.5 h-3.5 text-cyan-300" />
                    <span>📊 Base Racing Aptitudes</span>
                  </span>

                  {/* Quick Turf / Dirt pills */}
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-950/50 border border-white/10 text-slate-300">
                      <span>{mode === 'jp' ? '芝' : 'Turf'}</span>
                      <span
                        className={`px-1 rounded border text-[9px] font-black ${getGradeBadgeStyle(
                          currentTrainee.surface?.turf
                        )}`}
                      >
                        {currentTrainee.surface?.turf || 'G'}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-950/50 border border-white/10 text-slate-300">
                      <span>{mode === 'jp' ? 'ダ' : 'Dirt'}</span>
                      <span
                        className={`px-1 rounded border text-[9px] font-black ${getGradeBadgeStyle(
                          currentTrainee.surface?.dirt
                        )}`}
                      >
                        {currentTrainee.surface?.dirt || 'G'}
                      </span>
                    </span>
                  </div>

                  {/* Native A-rank highlights */}
                  {nativeAHighlights.length > 0 && (
                    <div className="hidden sm:flex items-center gap-1">
                      {nativeAHighlights.map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.5 rounded-md bg-orange-500/20 border border-orange-400/40 text-orange-200 font-mono text-[9px] font-black"
                        >
                          {tag}:A
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-300 shrink-0">
                  <span>{showAptitudes ? 'Hide' : 'Matrix'}</span>
                  {showAptitudes ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </span>
              </button>

              {showAptitudes && (
                <div
                  data-testid="bio-aptitude-matrix"
                  className="px-3.5 pb-3.5 pt-2 border-t border-white/10 space-y-2 animate-fadeIn"
                >
                  {/* Row 1: Running Style */}
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-300/80 block">
                      Running Style
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono">
                      {(['front', 'pace', 'late', 'end'] as const).map((key) => {
                        const grade = currentTrainee.style?.[key] || 'G';
                        return (
                          <div
                            key={key}
                            className={`px-2 py-1 rounded-xl border text-[10px] font-bold flex items-center justify-between gap-1 ${getGradeBadgeStyle(
                              grade
                            )}`}
                          >
                            <span className="truncate opacity-85">{dict.style[key]}</span>
                            <strong className="font-black shrink-0">{grade}</strong>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Row 2: Distance */}
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-300/80 block">
                      Distance
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono">
                      {(['short', 'mile', 'medium', 'long'] as const).map((key) => {
                        const grade = currentTrainee.distance?.[key] || 'G';
                        return (
                          <div
                            key={key}
                            className={`px-2 py-1 rounded-xl border text-[10px] font-bold flex items-center justify-between gap-1 ${getGradeBadgeStyle(
                              grade
                            )}`}
                          >
                            <span className="truncate opacity-85">{dict.distance[key]}</span>
                            <strong className="font-black shrink-0">{grade}</strong>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3-Tab Navigation Bar */}
          {(hasCareerTab || hasRealHorse) && (
            <div
              role="tablist"
              aria-label="Character Bio Sections"
              className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-slate-950/55 backdrop-blur-md border border-white/15"
            >
              <button
                type="button"
                role="tab"
                aria-selected={resolvedActiveTab === 'profile'}
                onClick={() => setActiveTab('profile')}
                className={`flex-1 min-w-[140px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  resolvedActiveTab === 'profile'
                    ? 'bg-white/[0.18] text-white border border-white/25 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-pink-300" />
                <span>📖 Profile &amp; Secrets</span>
              </button>

              {hasCareerTab && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={resolvedActiveTab === 'career'}
                  onClick={() => setActiveTab('career')}
                  className={`flex-1 min-w-[155px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    resolvedActiveTab === 'career'
                      ? 'bg-white/[0.18] text-white border border-white/25 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5 text-cyan-300" />
                  <span>🏁 Career Planner &amp; Rivals</span>
                </button>
              )}

              {hasRealHorse && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={resolvedActiveTab === 'rl'}
                  onClick={() => setActiveTab('rl')}
                  className={`flex-1 min-w-[140px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    resolvedActiveTab === 'rl'
                      ? 'bg-white/[0.18] text-white border border-white/25 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-300" />
                  <span>🐎 RL Counterpart</span>
                </button>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 1 — 📖 Profile & Secrets                                      */}
          {/* ================================================================= */}
          {resolvedActiveTab === 'profile' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Strong Points vs Weak Points */}
              {(bio?.strongPoints || bio?.weakPoints) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {bio.strongPoints && (
                    <div className="p-3.5 rounded-2xl bg-emerald-500/[0.08] backdrop-blur-md border border-emerald-400/25 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                        <Zap className="w-3.5 h-3.5" />
                        <span>Strong Points</span>
                      </div>
                      <p className="text-xs text-slate-100 leading-relaxed">{bio.strongPoints}</p>
                    </div>
                  )}

                  {bio.weakPoints && (
                    <div className="p-3.5 rounded-2xl bg-rose-500/[0.08] backdrop-blur-md border border-rose-400/25 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-300">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Weak Points</span>
                      </div>
                      <p className="text-xs text-slate-100 leading-relaxed">{bio.weakPoints}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Family Card */}
              {bio?.family && (
                <div className="p-3.5 rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/12 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <Users className="w-3.5 h-3.5" />
                    <span>Family &amp; Background</span>
                  </div>
                  <p className="text-xs text-slate-100 leading-relaxed">{bio.family}</p>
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

              {/* Signature Theme Colors Card */}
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

              {/* Interactive Scratch-to-Reveal Tracen Secrets */}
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
                        key={`${currentTrainee.id}-secret-${idx}`}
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
          )}

          {/* ================================================================= */}
          {/* TAB 2 — 🏁 Career Planner & Rivals (Swipeable 3-Year Calendar)    */}
          {/* ================================================================= */}
          {resolvedActiveTab === 'career' && hasCareerTab && (
            <div className="space-y-4 animate-fadeIn">
              {/* Synced Year Pills + Optional Rival Races Toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-950/45 border border-white/12">
                <div
                  className="inline-flex items-center gap-1 bg-slate-950/60 p-1 rounded-xl border border-white/10"
                  role="group"
                  aria-label="Select career year"
                >
                  {CAREER_YEARS.map((y) => {
                    const isSelected = activeYear === y.key;
                    const count = yearEventCounts[y.key];
                    return (
                      <button
                        key={y.key}
                        type="button"
                        onClick={() => handleScrollToYear(y.key)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-cyan-500/30 text-white border border-cyan-400/50 shadow-sm'
                            : 'text-slate-300 hover:text-white border border-transparent'
                        }`}
                      >
                        <span>{y.label}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${
                            isSelected ? 'bg-cyan-400/30 text-cyan-100' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <label className="inline-flex items-center gap-2 text-[11px] font-bold text-slate-200 cursor-pointer select-none px-2 py-1 rounded-xl hover:bg-white/[0.06] transition-colors">
                  <input
                    type="checkbox"
                    checked={includeOptionalRivals}
                    onChange={(e) => setIncludeOptionalRivals(e.target.checked)}
                    className="w-3.5 h-3.5 rounded accent-pink-500 cursor-pointer"
                  />
                  <span>Include non-objective rival races</span>
                </label>
              </div>

              <p className="text-[10px] text-slate-300/75 text-center sm:text-left px-1">
                Swipe horizontally or tap a year pill to jump across Junior → Classic → Senior Year
              </p>

              {/* Horizontally Scrollable & Touch-Swipeable 3-Year Track */}
              <div
                ref={careerTrackRef}
                onScroll={handleCareerTrackScroll}
                data-testid="career-planner-track"
                className="overflow-x-auto snap-x snap-mandatory flex gap-4 pb-2 custom-scrollbar touch-pan-x"
              >
                {CAREER_YEARS.map((yearMeta) => (
                  <div
                    key={yearMeta.key}
                    ref={(el) => {
                      yearPanelRefs.current[yearMeta.key] = el;
                    }}
                    className="w-full shrink-0 snap-start space-y-2"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-black uppercase tracking-wider text-cyan-200">
                        {yearMeta.label}
                      </span>
                      <span className="text-[10px] font-mono text-slate-300/80">
                        Turns {yearMeta.startTurn}–{yearMeta.endTurn} • {yearEventCounts[yearMeta.key]}{' '}
                        scheduled
                      </span>
                    </div>

                    <div
                      data-testid={
                        yearMeta.key === 'Junior'
                          ? 'career-planner-grid'
                          : `career-planner-grid-${yearMeta.key.toLowerCase()}`
                      }
                      className="grid grid-cols-2 sm:grid-cols-4 auto-rows-fr gap-2"
                    >
                      {HALF_MONTH_SLOTS.map(({ offset, label }) => {
                        const turn = yearMeta.startTurn + offset;
                        const cell = calendarByTurn.get(turn);

                        if (!cell) {
                          return (
                            <div
                              key={turn}
                              data-testid={`calendar-cell-${turn}`}
                              className="h-[158px] p-2.5 rounded-xl bg-white/[0.025] border border-white/[0.07] flex flex-col justify-between text-slate-400/60"
                            >
                              <div className="flex items-center justify-between text-[10px] font-mono">
                                <span>{label}</span>
                                <span className="text-[9px] opacity-50">T{turn}</span>
                              </div>
                              <div className="flex items-center justify-center flex-1">
                                <Plus className="w-3.5 h-3.5 opacity-30" />
                              </div>
                            </div>
                          );
                        }

                        const primaryObj = cell.objectives[0];
                        const primaryRivalRace = cell.rivalRaces[0];
                        const grade: RaceGrade =
                          primaryObj?.grade || primaryRivalRace?.grade || 'OP';
                        const gradeStyle = GRADE_STYLE_MAP[grade] || GRADE_STYLE_MAP.OP;
                        const title =
                          primaryObj?.raceName || primaryRivalRace?.raceName || 'Career Event';
                        const surface = primaryObj?.surface || primaryRivalRace?.surface;
                        const distance = primaryObj?.distance || primaryRivalRace?.distance;
                        const metaLine = [distance, surface].filter(Boolean).join(' · ');
                        const rivalTrainees = cell.uniqueRivalIds
                          .map((slug) => rosterLookup.get(slug))
                          .filter((t): t is Trainee => Boolean(t));
                        const hasManyRivals = rivalTrainees.length >= 3;

                        return (
                          <div
                            key={turn}
                            data-testid={`calendar-cell-${turn}`}
                            title={
                              primaryObj ? primaryObj.condition : `${title} (Optional Rival Race)`
                            }
                            className={`h-[158px] rounded-xl border overflow-hidden flex flex-col justify-between transition-all shadow-sm ${gradeStyle.cellBg} ${gradeStyle.cellBorder}`}
                          >
                            {/* Top Color-Coded Grade Banner */}
                            <div className={`h-1 w-full shrink-0 ${gradeStyle.bar}`} />

                            <div className="p-2 flex-1 flex flex-col justify-between gap-1 min-h-0">
                              {/* Header row: Half-month + Grade badge */}
                              <div className="flex items-center justify-between gap-1 shrink-0">
                                <span className="text-[10px] font-mono font-bold text-slate-200 truncate">
                                  {label}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded-md border text-[9px] font-black leading-none shrink-0 ${gradeStyle.badge}`}
                                >
                                  {grade}
                                </span>
                              </div>

                              {/* Race title + Objective / Optional tag */}
                              <div className="space-y-0.5 min-h-0">
                                <p
                                  className="text-[11px] font-black text-white leading-tight line-clamp-2"
                                  title={title}
                                >
                                  {title}
                                </p>
                                {metaLine && (
                                  <p className="text-[9px] font-mono text-slate-300/85 truncate">
                                    {metaLine}
                                  </p>
                                )}
                                {primaryObj ? (
                                  <p
                                    className="text-[9px] font-semibold text-amber-200/95 leading-tight line-clamp-2 bg-slate-950/40 rounded-md px-1.5 py-0.5 border border-amber-400/20"
                                    title={primaryObj.condition}
                                  >
                                    #{primaryObj.step}: {primaryObj.condition}
                                  </p>
                                ) : (
                                  <span className="inline-block text-[9px] font-bold text-pink-200/90 bg-pink-500/15 border border-pink-400/25 rounded-md px-1.5 py-0.5">
                                    Rival Encounter
                                  </span>
                                )}
                              </div>

                              {/* Enlarged Rival Avatars (w-9 h-9, or w-8 h-8 with -space-x-2 when 3+) */}
                              <div className="flex items-center justify-between gap-1 shrink-0 min-h-[36px]">
                                {rivalTrainees.length > 0 ? (
                                  <div
                                    className={`flex items-center ${
                                      hasManyRivals ? '-space-x-2' : 'gap-1'
                                    }`}
                                  >
                                    {rivalTrainees.slice(0, 4).map((rival) => (
                                      <button
                                        key={rival.id}
                                        type="button"
                                        onClick={() => handleSwitchToTrainee(rival)}
                                        title={`View ${rival.nameEn}'s profile`}
                                        aria-label={`View rival ${rival.nameEn}`}
                                        className={`${
                                          hasManyRivals ? 'w-8 h-8' : 'w-9 h-9'
                                        } rounded-full overflow-hidden border-2 border-white/70 bg-slate-900 shadow-md hover:z-10 hover:scale-110 transition-transform cursor-pointer shrink-0`}
                                      >
                                        <TraineePortrait
                                          trainee={rival}
                                          lookMode="race"
                                          alt={rival.nameEn}
                                          className="w-full h-full"
                                          imgClassName="w-full h-full object-cover object-top"
                                          emojiClassName="text-sm"
                                        />
                                      </button>
                                    ))}
                                    {rivalTrainees.length > 4 && (
                                      <span className="w-8 h-8 rounded-full bg-slate-950/90 border border-white/30 text-[10px] font-mono font-black text-slate-200 flex items-center justify-center shrink-0">
                                        +{rivalTrainees.length - 4}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-[9px] font-mono text-slate-400/60">
                                    Turn {turn}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Compact Rival Summary Strip with Enlarged w-10 h-10 Avatars */}
              {rivalSummary.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/12 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-pink-300">
                      <Swords className="w-3.5 h-3.5" />
                      <span>Career Rival Roster ({rivalSummary.length})</span>
                    </div>
                    <span className="text-[10px] text-slate-300/75">
                      Click any rival to jump to her profile
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {rivalSummary.map(({ trainee: rival, encounters }) => (
                      <button
                        key={rival.id}
                        type="button"
                        onClick={() => handleSwitchToTrainee(rival)}
                        className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-2xl bg-slate-950/55 hover:bg-white/[0.14] border border-white/15 hover:border-pink-400/50 transition-all text-xs font-bold text-slate-100 cursor-pointer active:scale-95"
                      >
                        <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white/35 shrink-0 shadow-sm">
                          <TraineePortrait
                            trainee={rival}
                            lookMode="race"
                            alt={rival.nameEn}
                            className="w-full h-full"
                            imgClassName="w-full h-full object-cover object-top"
                            emojiClassName="text-base"
                          />
                        </div>
                        <span className="truncate max-w-[130px]">{rival.nameEn}</span>
                        <span className="px-1.5 py-0.5 rounded-full bg-pink-500/25 text-pink-200 text-[10px] font-mono font-black">
                          ×{encounters}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 3 — 🐎 RL Counterpart (Real-World Thoroughbred Reference)      */}
          {/* ================================================================= */}
          {resolvedActiveTab === 'rl' && hasRealHorse && bio?.realHorse && (
            <div className="space-y-4 animate-fadeIn">
              {/* Real-Life Thoroughbred Heritage Panel */}
              <div className="p-4 rounded-2xl bg-amber-500/[0.06] backdrop-blur-md border border-amber-400/25 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    <span>Real-Life Thoroughbred Heritage</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {bio.realHorse.active && (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-950/50 border border-white/12 font-mono font-bold text-slate-100">
                        Active: <span className="text-amber-200">{bio.realHorse.active}</span>
                      </span>
                    )}
                    {bio.realHorse.dod && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-mono font-bold ${
                          bio.realHorse.dod === 'Alive'
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                            : 'bg-slate-950/50 border-white/15 text-slate-300'
                        }`}
                      >
                        <HeartPulse className="w-3 h-3" />
                        <span>
                          {bio.realHorse.dod === 'Alive' ? 'Alive' : `d. ${bio.realHorse.dod}`}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Podium Breakdown */}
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
                ) : bio.realHorse.record ? (
                  <p className="text-xs font-mono font-bold text-amber-200">
                    Career Record: {bio.realHorse.record}
                  </p>
                ) : null}

                {/* Detailed Thoroughbred Card Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {bio.realHorse.country && (
                    <div className="p-2.5 rounded-xl bg-slate-950/45 border border-white/10 space-y-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5 text-amber-400" />
                        <span>Country</span>
                      </span>
                      <p className="text-xs font-black text-white">{bio.realHorse.country}</p>
                    </div>
                  )}

                  {typeof bio.realHorse.races === 'number' && (
                    <div className="p-2.5 rounded-xl bg-slate-950/45 border border-white/10 space-y-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Flag className="w-2.5 h-2.5 text-cyan-400" />
                        <span>Races / Wins</span>
                      </span>
                      <p className="text-xs font-mono font-black text-white">
                        {bio.realHorse.races} starts ·{' '}
                        <span className="text-amber-300">{bio.realHorse.wins ?? 0}W</span>
                        {winRatePct !== null && (
                          <span className="text-[10px] text-slate-400 ml-1">({winRatePct}%)</span>
                        )}
                      </p>
                    </div>
                  )}

                  {bio.realHorse.earnings && (
                    <div className="p-2.5 rounded-xl bg-slate-950/45 border border-white/10 space-y-0.5 col-span-2">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Coins className="w-2.5 h-2.5 text-emerald-400" />
                        <span>Career Earnings</span>
                      </span>
                      <p
                        className="text-xs font-mono font-black text-emerald-200 truncate"
                        title={bio.realHorse.earnings}
                      >
                        {bio.realHorse.earnings}
                      </p>
                    </div>
                  )}

                  {bio.realHorse.dob && (
                    <div className="p-2.5 rounded-xl bg-slate-950/45 border border-white/10 space-y-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Calendar className="w-2.5 h-2.5 text-rose-400" />
                        <span>Date of Birth</span>
                      </span>
                      <p className="text-xs font-mono font-bold text-white">{bio.realHorse.dob}</p>
                    </div>
                  )}

                  {bio.realHorse.dod && (
                    <div className="p-2.5 rounded-xl bg-slate-950/45 border border-white/10 space-y-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <HeartPulse className="w-2.5 h-2.5 text-pink-400" />
                        <span>Status / DoD</span>
                      </span>
                      <p
                        className={`text-xs font-mono font-bold ${
                          bio.realHorse.dod === 'Alive' ? 'text-emerald-300' : 'text-slate-200'
                        }`}
                      >
                        {bio.realHorse.dod}
                      </p>
                    </div>
                  )}

                  {typeof bio.realHorse.siblings === 'number' && (
                    <div className="p-2.5 rounded-xl bg-slate-950/45 border border-white/10 space-y-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Users className="w-2.5 h-2.5 text-indigo-400" />
                        <span>Siblings</span>
                      </span>
                      <p className="text-xs font-mono font-black text-white">
                        {bio.realHorse.siblings}
                      </p>
                    </div>
                  )}

                  {typeof bio.realHorse.offspring === 'number' && (
                    <div className="p-2.5 rounded-xl bg-slate-950/45 border border-white/10 space-y-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Award className="w-2.5 h-2.5 text-amber-400" />
                        <span>Offspring</span>
                      </span>
                      <p className="text-xs font-mono font-black text-white">
                        {bio.realHorse.offspring.toLocaleString()}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Sire × Dam Lineage Strip */}
              {bio.realHorse.pedigree && (
                <div className="p-4 rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/12 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>Sire × Dam Lineage</span>
                    </div>
                    <span className="text-[10px] text-slate-300/75">
                      Highlighted ancestors are in Tracen&apos;s roster — click to jump!
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Paternal Line (Sire) */}
                    <div className="p-3 rounded-2xl bg-slate-950/45 border border-sky-400/20 space-y-2">
                      {renderPedigreeNode(bio.realHorse.pedigree.sire, 'Sire (Father)')}
                      <div className="grid grid-cols-2 gap-1.5 pl-2 border-l-2 border-sky-400/30">
                        {renderPedigreeNode(bio.realHorse.pedigree.sireSire, "Sire's Sire", true)}
                        {renderPedigreeNode(bio.realHorse.pedigree.sireDam, "Sire's Dam", true)}
                      </div>
                    </div>

                    {/* Maternal Line (Dam) */}
                    <div className="p-3 rounded-2xl bg-slate-950/45 border border-pink-400/20 space-y-2">
                      {renderPedigreeNode(bio.realHorse.pedigree.dam, 'Dam (Mother)')}
                      <div className="grid grid-cols-2 gap-1.5 pl-2 border-l-2 border-pink-400/30">
                        {renderPedigreeNode(bio.realHorse.pedigree.damSire, "Dam's Sire", true)}
                        {renderPedigreeNode(bio.realHorse.pedigree.damDam, "Dam's Dam", true)}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
