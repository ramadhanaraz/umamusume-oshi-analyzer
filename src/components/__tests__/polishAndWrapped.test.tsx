import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TRAINEES } from '../../data/trainees';
import { calculateAnalysis, OshiSlot } from '../../utils/calculator';
import {
  filterAndSortTrainees,
  INITIAL_ADVANCED_FILTERS,
  parseShoeSizes,
} from '../../utils/traineeFilters';
import { buildOshiWrapped } from '../../utils/wrappedAnalyzer';
import { rankTraineesByColorHex } from '../../data/presets';
import { OshiBioModal } from '../modals/OshiBioModal';
import { OshiWrappedModal } from '../modals/OshiWrappedModal';
import { TopFiveOshis } from '../TopFiveOshis';
import { DatabaseView } from '../views/DatabaseView';
import { TraineeModal } from '../modals/TraineeModal';
import { Header } from '../Header';
import { PresetsView, formatRosterAsText } from '../views/PresetsView';

function makeSlots(ids: string[]): OshiSlot[] {
  const byId = new Map(TRAINEES.map((t) => [t.id, t]));
  return Array.from({ length: 50 }, (_, i) => ({
    rank: i + 1,
    trainee: ids[i] ? byId.get(ids[i]) || null : null,
  }));
}

describe('Polish Pass & Feature B (Oshi Wrapped)', () => {
  it('classifies Tucker Bryne as Story NPC (npc) instead of human', () => {
    const tucker = TRAINEES.find((t) => t.id.includes('tucker'));
    expect(tucker).toBeDefined();
    expect(tucker!.category).toBe('npc');
    expect(tucker!.emoji).toBe('🎭');
  });

  it('supports Bio history stack with Back navigation, collapsible Base Racing Aptitudes, swipeable 3-year Career track, and hides Release Dates for npc/human', () => {
    const specialWeek = TRAINEES.find((t) => t.id === 'special-week')!;
    const happyMeek = TRAINEES.find((t) => t.id === 'happy-meek')!;
    const tazuna = TRAINEES.find((t) => t.id === 'tazuna-hayakawa')!;

    // Render without external onSelectTrainee so internal history stack manages navigation cleanly
    const { rerender } = render(
      <OshiBioModal
        trainee={specialWeek}
        allTrainees={TRAINEES}
        mode="global"
        onClose={vi.fn()}
      />
    );

    // Server Release Dates shown for playable
    expect(screen.getByText('Server Release Dates')).toBeInTheDocument();

    // Base Racing Aptitudes accordion starts collapsed, expands 2x4 matrix on click
    expect(screen.queryByTestId('bio-aptitude-matrix')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Base Racing Aptitudes/i }));
    expect(screen.getByTestId('bio-aptitude-matrix')).toBeInTheDocument();

    // Career Planner tab has horizontally swipeable 3-year track (Junior, Classic, Senior)
    fireEvent.click(screen.getByRole('tab', { name: /Career Planner/i }));
    expect(screen.getByTestId('career-planner-track')).toBeInTheDocument();
    expect(screen.getByTestId('career-planner-grid').children).toHaveLength(24);
    expect(screen.getByTestId('career-planner-grid-classic').children).toHaveLength(24);
    expect(screen.getByTestId('career-planner-grid-senior').children).toHaveLength(24);

    // Jump to Maruzensky via RL Counterpart pedigree -> Back to Special Week appears
    fireEvent.click(screen.getByRole('tab', { name: /RL Counterpart/i }));
    fireEvent.click(screen.getByRole('button', { name: /View Maruzensky profile/i }));
    expect(screen.getByRole('heading', { name: 'Maruzensky' })).toBeInTheDocument();

    const backBtn = screen.getByRole('button', { name: /Back to Special Week/i });
    expect(backBtn).toBeInTheDocument();
    fireEvent.click(backBtn);
    expect(screen.getByRole('heading', { name: 'Special Week' })).toBeInTheDocument();

    // Story NPC hides Server Release Dates
    rerender(<OshiBioModal trainee={happyMeek} allTrainees={TRAINEES} onClose={vi.fn()} />);
    expect(screen.queryByText('Server Release Dates')).toBeNull();

    // Staff / Human hides Server Release Dates & Base Racing Aptitudes
    rerender(<OshiBioModal trainee={tazuna} allTrainees={TRAINEES} onClose={vi.fn()} />);
    expect(screen.queryByText('Server Release Dates')).toBeNull();
    expect(screen.queryByRole('button', { name: /Base Racing Aptitudes/i })).toBeNull();
  });

  it('supports unified Shoe Size, Height Bracket, RL Status filters & expanded sorts across DatabaseView and TraineeModal', () => {
    const parsedAsym = parseShoeSizes('Left: 23.5cm Right: 23.0cm');
    expect(parsedAsym?.isAsymmetrical).toBe(true);
    expect(parsedAsym?.avg).toBeCloseTo(23.25);

    const asymUmas = filterAndSortTrainees(TRAINEES, {
      poolFilter: 'all',
      searchQuery: '',
      selectedAptitudes: [],
      advanced: { ...INITIAL_ADVANCED_FILTERS, shoeSizeFilter: 'asymmetrical' },
      sortBy: 'shoes',
      sortDir: 'desc',
    });
    expect(asymUmas.length).toBeGreaterThan(0);
    expect(asymUmas.every((t) => parseShoeSizes(t.bio.shoes)?.isAsymmetrical)).toBe(true);

    const aliveUmas = filterAndSortTrainees(TRAINEES, {
      poolFilter: 'all',
      searchQuery: '',
      selectedAptitudes: [],
      advanced: { ...INITIAL_ADVANCED_FILTERS, rlStatusFilter: 'alive' },
      sortBy: 'rlEarnings',
      sortDir: 'desc',
    });
    expect(aliveUmas.length).toBeGreaterThan(0);
    expect(aliveUmas.every((t) => t.bio.realHorse?.dod === 'Alive')).toBe(true);

    // DatabaseView: no (i) button, collapsible per-card aptitudes + Expand All toggle
    const sample = [TRAINEES.find((t) => t.id === 'special-week')!];
    const onOpenBio = vi.fn();
    const { unmount } = render(
      <DatabaseView
        trainees={sample}
        activeTraineeIds={[]}
        onAddTrainee={vi.fn()}
        onOpenBio={onOpenBio}
      />
    );
    expect(screen.queryByRole('button', { name: /bio and secrets/i })).toBeNull();
    // Collapsed by default (no aptitude-matrix mounted yet)
    expect(screen.queryByTestId('aptitude-matrix')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Toggle Special Week aptitudes/i }));
    expect(screen.getByTestId('aptitude-matrix')).toBeInTheDocument();
    expect(onOpenBio).not.toHaveBeenCalled();
    unmount();

    // TraineeModal has Advanced Filters button with unified filters
    render(
      <TraineeModal
        rank={1}
        trainees={sample}
        activeTraineeRanks={{}}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Advanced Filters/i }));
    expect(screen.getByText('Asymmetrical (L ≠ R)')).toBeInTheDocument();
    expect(screen.getByText('Alive IRL')).toBeInTheDocument();
  });

  it('renders docked TopFiveOshis companion aptitude pods and opens OshiBioModal directly on card click', () => {
    const specialWeek = TRAINEES.find((t) => t.id === 'special-week')!;
    const slots = makeSlots(['special-week']);
    const onOpenBio = vi.fn();

    render(
      <TopFiveOshis
        slots={slots}
        mode="global"
        onSelectSlot={vi.fn()}
        onOpenActionMenu={vi.fn()}
        onOpenBio={onOpenBio}
        onManageTop50={vi.fn()}
      />
    );

    // Aptitudes visible immediately in docked external companion pod beneath pure portrait card
    const pod = screen.getByTestId('top5-companion-pod-1');
    expect(pod).toHaveTextContent('Turf');
    expect(pod).toHaveTextContent('SP');
    expect(pod).toHaveTextContent('FR');
    // Clicking the filled card directly opens OshiBioModal
    fireEvent.click(screen.getByRole('button', { name: /View Special Week bio and profile/i }));
    expect(onOpenBio).toHaveBeenCalledWith(specialWeek);
  });

  it('renders universal Race | Casual and Dark | Light toggles in Header and interactive Color-Aura picker + Copy Roster Text in PresetsView', () => {
    const setPortraitLook = vi.fn();
    const onToggleTheme = vi.fn();

    render(
      <Header
        activeTab="dashboard"
        setActiveTab={vi.fn()}
        mode="global"
        setMode={vi.fn()}
        portraitLook="race"
        setPortraitLook={setPortraitLook}
        theme="dark"
        onToggleTheme={onToggleTheme}
        activeCount={10}
        totalCount={TRAINEES.length}
        onOpenExport={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Casual/i }));
    expect(setPortraitLook).toHaveBeenCalledWith('casual');

    fireEvent.click(screen.getByRole('button', { name: /Switch to Light Mode/i }));
    expect(onToggleTheme).toHaveBeenCalledTimes(1);

    // Color-Aura perceptual ranking & formatted roster text
    const rankedPink = rankTraineesByColorHex('#EC4899', TRAINEES, 10);
    expect(rankedPink).toHaveLength(10);

    const slots = makeSlots(['special-week', 'gold-ship', 'oguri-cap']);
    expect(formatRosterAsText(slots, 'numbered', 'global')).toContain('1. Special Week');
    expect(formatRosterAsText(slots, 'tiered', 'global')).toContain('Tier 1');

    render(
      <PresetsView
        trainees={TRAINEES}
        slots={slots}
        mode="global"
        onApplySlots={vi.fn()}
        onOpenExportCard={vi.fn()}
        onShare={vi.fn()}
        onExportCSV={vi.fn()}
        copied={false}
      />
    );

    expect(screen.getByLabelText(/Pick custom aura color/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Randomize aura color/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy My Roster Text/i })).toBeInTheDocument();
  });

  it('builds Oshi Wrapped summary and renders Landscape (900x540) vs Story (540x900) OshiWrappedModal', () => {
    const top12Ids = TRAINEES.slice(0, 12).map((t) => t.id);
    const slots = makeSlots(top12Ids);
    const analysis = calculateAnalysis(slots, 'global', 'tiered', 'aOnly', 50, 'equalized', TRAINEES);

    const wrapped = buildOshiWrapped(slots, analysis, 'global');
    expect(wrapped.rankedCount).toBe(12);
    expect(wrapped.crownedOshi?.id).toBe(top12Ids[0]);
    expect(wrapped.auraPalette.swatches).toHaveLength(5);
    expect(wrapped.extremes.shortest).not.toBeNull();
    expect(wrapped.extremes.tallest).not.toBeNull();
    expect(wrapped.extremes.shoeCabinet.smallest).not.toBeNull();
    expect(wrapped.extremes.shoeCabinet.asymmetricalCount).toBeGreaterThan(0);

    render(
      <OshiWrappedModal
        isOpen
        onClose={vi.fn()}
        slots={slots}
        analysis={analysis}
        mode="global"
        portraitLook="race"
      />
    );

    expect(screen.getByText('My Oshi Wrapped')).toBeInTheDocument();
    expect(screen.getByText('#1 Crowned Oshi')).toBeInTheDocument();
    expect(screen.getByText('Tracen Shoe Cabinet')).toBeInTheDocument();
    expect(screen.getByText('Racing Era Affinity')).toBeInTheDocument();
    expect(screen.getByText('Dormitory Tug-of-War')).toBeInTheDocument();

    const canvas = screen.getByTestId('oshi-wrapped-canvas');
    expect(canvas.getAttribute('data-format')).toBe('landscape');

    fireEvent.click(screen.getByRole('button', { name: /Story \(540×900\)/i }));
    expect(canvas.getAttribute('data-format')).toBe('story');
  });
});
