import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TRAINEES } from '../../data/trainees';
import { calculateAnalysis, OshiSlot } from '../../utils/calculator';
import {
  createInitialLedger,
  initPhase3MergeState,
  partitionBalanced,
  serializeSorterSession,
  hydrateSorterSession,
} from '../../utils/sorterEngine';
import { SorterState } from '../../types/sorter';
import { AptitudeMatrix } from '../AptitudeMatrix';
import { OshiCard } from '../OshiCard';
import { Header } from '../Header';
import { HeroArchetype } from '../HeroArchetype';
import { SettingsBar } from '../SettingsBar';
import { SettingsModal } from '../modals/SettingsModal';
import { SorterView, SORTER_STORAGE_KEY } from '../views/SorterView';

function makeSlots(ids: string[]): OshiSlot[] {
  const byId = new Map(TRAINEES.map((t) => [t.id, t]));
  return Array.from({ length: 50 }, (_, i) => ({
    rank: i + 1,
    trainee: ids[i] ? byId.get(ids[i]) || null : null,
  }));
}

describe('Comprehensive 9-Part Polish & Standardization Pass', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('Part 1: serializes full-catalog Umander Sorter session with IDs only (< 15 KB) and re-hydrates gracefully filtering stale IDs', () => {
    const ledger = createInitialLedger(TRAINEES);
    const groups = partitionBalanced(TRAINEES, 5, 4);
    const p3 = initPhase3MergeState(TRAINEES.slice(0, 15));

    const activeState: SorterState = {
      phase: 2,
      ledger,
      p1_cycle: 1,
      p1_pool: TRAINEES,
      p1_qualifiers: TRAINEES.slice(0, 60),
      p1_groups: groups,
      p1_idx: 2,
      p1_current_picks: [TRAINEES[0].id],
      p2_qualifiers: TRAINEES.slice(0, 60),
      p2_round: 2,
      p2_groups: partitionBalanced(TRAINEES.slice(0, 60), 3, 4),
      p2_idx: 3,
      p2_current_picks: { first: TRAINEES[0].id, second: TRAINEES[1].id },
      p3,
      tier1: TRAINEES.slice(0, 5),
      tier2: TRAINEES.slice(5, 15),
      tier3: TRAINEES.slice(15, 30),
      tier4: TRAINEES.slice(30, 50),
    };

    const serialized = serializeSorterSession(activeState, [p3, p3]);
    const json = JSON.stringify(serialized);

    // Must be compact ID-only (< 15 KB instead of multi-MB full Trainee payloads)
    expect(serialized.version).toBe(2);
    expect(json.length).toBeLessThan(15_000);
    expect(json).not.toContain('careerRivals');
    expect(json).not.toContain('realHorse');

    // Inject a stale/non-existent ID and verify graceful filtering during hydration
    const tampered = JSON.parse(json);
    tampered.state.p2_groups[0].push('stale-deleted-uma-999');
    tampered.state.ledger['stale-deleted-uma-999'] = { ...tampered.state.ledger[TRAINEES[0].id] };

    const hydrated = hydrateSorterSession(tampered, TRAINEES);
    expect(hydrated).not.toBeNull();
    expect(hydrated!.state.phase).toBe(2);
    expect(hydrated!.state.p2_round).toBe(2);
    expect(hydrated!.state.p2_idx).toBe(3);
    expect(hydrated!.state.p2_groups[0].every((t) => t.id !== 'stale-deleted-uma-999')).toBe(true);
    expect(hydrated!.state.ledger['stale-deleted-uma-999']).toBeUndefined();
    expect(hydrated!.state.ledger[TRAINEES[0].id].trainee.nameEn).toBe(TRAINEES[0].nameEn);
    expect(hydrated!.p3History).toHaveLength(2);
  });

  it('Part 1: SorterView restores saved ID-only session, displays Continue Session banner with exact Phase & Cluster progress, and opens Start Over modal', () => {
    const sample = TRAINEES.slice(0, 20);
    const ledger = createInitialLedger(sample);
    const p2Groups = partitionBalanced(sample, 3, 4);

    const savedState: SorterState = {
      phase: 2,
      ledger,
      p1_cycle: 1,
      p1_pool: sample,
      p1_qualifiers: sample,
      p1_groups: [],
      p1_idx: 0,
      p1_current_picks: [],
      p2_qualifiers: sample,
      p2_round: 2,
      p2_groups: p2Groups,
      p2_idx: 2,
      p2_current_picks: { first: null, second: null },
      p3: initPhase3MergeState(sample.slice(0, 10)),
      tier1: [],
      tier2: [],
      tier3: [],
      tier4: [],
    };

    localStorage.setItem(
      SORTER_STORAGE_KEY,
      JSON.stringify(serializeSorterSession(savedState, []))
    );

    render(
      <SorterView
        trainees={TRAINEES}
        mode="global"
        activeCount={0}
        onApplyRoster={vi.fn()}
      />
    );

    const banner = screen.getByTestId('sorter-continue-banner');
    expect(banner).toHaveTextContent('Phase 2: Group Showdowns');
    expect(banner).toHaveTextContent(`Round 2/3 • Cluster 3 of ${p2Groups.length}`);

    expect(screen.getByRole('button', { name: /Continue Session/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Start Over/i }));
    expect(screen.getByText(/Start Over & Discard Progress/i)).toBeInTheDocument();
  });

  it('Part 4 & 8: AptitudeMatrix renders standardized 3-row Global & JP layouts, hides for humans, and integrates cleanly in OshiCard', () => {
    const specialWeek = TRAINEES.find((t) => t.id === 'special-week')!;
    const tazuna = TRAINEES.find((t) => t.id === 'tazuna-hayakawa')!;

    const { rerender, container } = render(
      <AptitudeMatrix trainee={specialWeek} mode="global" variant="full" />
    );
    expect(screen.getByText('Turf')).toBeInTheDocument();
    expect(screen.getByText('Dirt')).toBeInTheDocument();
    expect(screen.getByText('Sprint')).toBeInTheDocument();
    expect(screen.getByText('Mile')).toBeInTheDocument();
    expect(screen.getByText('Medium')).toBeInTheDocument();
    expect(screen.getByText('Long')).toBeInTheDocument();
    expect(screen.getByText('Front')).toBeInTheDocument();
    expect(screen.getByText('Pace')).toBeInTheDocument();
    expect(screen.getByText('Late')).toBeInTheDocument();
    expect(screen.getByText('End')).toBeInTheDocument();

    // JP terminology mode
    rerender(<AptitudeMatrix trainee={specialWeek} mode="jp" variant="full" />);
    expect(screen.getByText('芝')).toBeInTheDocument();
    expect(screen.getByText('ダート')).toBeInTheDocument();
    expect(screen.getByText('短距離')).toBeInTheDocument();
    expect(screen.getByText('マイル')).toBeInTheDocument();
    expect(screen.getByText('中距離')).toBeInTheDocument();
    expect(screen.getByText('長距離')).toBeInTheDocument();
    expect(screen.getByText('逃げ')).toBeInTheDocument();
    expect(screen.getByText('先行')).toBeInTheDocument();
    expect(screen.getByText('差し')).toBeInTheDocument();
    expect(screen.getByText('追込')).toBeInTheDocument();

    // Gracefully hides for Staff / Human
    rerender(<AptitudeMatrix trainee={tazuna} mode="global" variant="full" />);
    expect(container.firstChild).toBeNull();

    // OshiCard expanded view uses AptitudeMatrix without legacy FR:/Turf: subline
    render(
      <OshiCard
        rank={1}
        trainee={specialWeek}
        mode="global"
        totalCount={10}
      />
    );
    expect(screen.getByTestId('aptitude-matrix')).toBeInTheDocument();
    expect(screen.getByText('Front')).toBeInTheDocument();
    expect(screen.getByText('Turf')).toBeInTheDocument();
    expect(screen.queryByText('FR:')).toBeNull();
    expect(screen.queryByText('Turf:')).toBeNull();
  });

  it('Part 5 & 6: Header pill-rail focuses on 4 core tabs + Settings gear, SettingsBar opens Scoring modal, and Read-Only mode sandboxes SettingsModal & hides Wrapped/Quiz', () => {
    const onOpenSettings = vi.fn();
    render(
      <Header
        activeTab="dashboard"
        setActiveTab={vi.fn()}
        mode="global"
        setMode={vi.fn()}
        activeCount={12}
        totalCount={TRAINEES.length}
        onOpenExport={vi.fn()}
        onOpenSettings={onOpenSettings}
      />
    );

    // Share & Export removed from primary pill-rail
    expect(screen.queryByRole('button', { name: /Share & Export/i })).toBeNull();
    expect(screen.getByRole('button', { name: /Dashboard & Profile/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /My Top 50 Oshis/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Uma Database/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Oshi Sorter/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Open Settings & Roster Tools/i }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);

    // Streamlined SettingsBar status pill
    const onOpenScoring = vi.fn();
    render(
      <SettingsBar
        weightMode="tiered"
        filterMode="aOnly"
        analysisScope={50}
        distributionBasis="equalized"
        onOpenScoringSettings={onOpenScoring}
      />
    );
    const pillBtn = screen.getByRole('button', { name: /Configure Scoring and Formula Engine/i });
    expect(pillBtn).toHaveTextContent('Tiered');
    expect(pillBtn).toHaveTextContent('A-Rank');
    expect(pillBtn).toHaveTextContent('Top 50');
    fireEvent.click(pillBtn);
    expect(onOpenScoring).toHaveBeenCalledTimes(1);

    // HeroArchetype hides Wrapped & Quiz in Read-Only mode
    const top12Slots = makeSlots(TRAINEES.slice(0, 12).map((t) => t.id));
    const analysis = calculateAnalysis(top12Slots, 'global', 'tiered', 'aOnly', 50, 'equalized', TRAINEES);

    const { rerender } = render(
      <HeroArchetype
        archetype={analysis.archetype}
        activeCount={12}
        totalRosterCount={12}
        isReadOnly={false}
        onFillMore={vi.fn()}
        onOpenWrapped={vi.fn()}
        onOpenQuiz={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /My Oshi Wrapped/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Oshi Knowledge Quiz/i })).toBeInTheDocument();

    rerender(
      <HeroArchetype
        archetype={analysis.archetype}
        activeCount={12}
        totalRosterCount={12}
        isReadOnly={true}
        onFillMore={vi.fn()}
        onOpenWrapped={vi.fn()}
        onOpenQuiz={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: /My Oshi Wrapped/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Oshi Knowledge Quiz/i })).toBeNull();
  });

  it('Part 5, 6 & 7: SettingsModal exposes both tabs normally, hides Starter Rosters in Read-Only mode, and delegates batch Undo snapshots', () => {
    const slots = makeSlots(['special-week', 'gold-ship']);
    const onTriggerUndo = vi.fn();
    const onApplySlots = vi.fn();

    const { rerender } = render(
      <SettingsModal
        isOpen
        activeTab="roster-tools"
        onChangeTab={vi.fn()}
        onClose={vi.fn()}
        isReadOnly={false}
        weightMode="tiered"
        setWeightMode={vi.fn()}
        filterMode="aOnly"
        setFilterMode={vi.fn()}
        analysisScope={50}
        setAnalysisScope={vi.fn()}
        distributionBasis="equalized"
        setDistributionBasis={vi.fn()}
        trainees={TRAINEES}
        slots={slots}
        mode="global"
        portraitLook="race"
        onApplySlots={onApplySlots}
        onOpenExportCard={vi.fn()}
        onShare={vi.fn()}
        onExportCSV={vi.fn()}
        copied={false}
        onTriggerUndo={onTriggerUndo}
      />
    );

    expect(screen.getByRole('tab', { name: /Scoring & Formula Engine/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Starter Rosters, Text Import & Backup/i })).toBeInTheDocument();

    // Applying a preset triggers the global Undo snapshot callback
    fireEvent.click(screen.getByRole('button', { name: /Off-Campus & Independent Aces/i }));
    expect(onApplySlots).toHaveBeenCalledTimes(1);
    expect(onTriggerUndo).toHaveBeenCalledTimes(1);
    expect(onTriggerUndo.mock.calls[0][1][0].trainee?.id).toBe('special-week');

    // Read-Only mode hides Starter Rosters tab and shows sandboxed Scoring Engine only
    rerender(
      <SettingsModal
        isOpen
        activeTab="roster-tools"
        onChangeTab={vi.fn()}
        onClose={vi.fn()}
        isReadOnly={true}
        weightMode="tiered"
        setWeightMode={vi.fn()}
        filterMode="aOnly"
        setFilterMode={vi.fn()}
        analysisScope={50}
        setAnalysisScope={vi.fn()}
        distributionBasis="equalized"
        setDistributionBasis={vi.fn()}
        trainees={TRAINEES}
        slots={slots}
        mode="global"
        portraitLook="race"
        onApplySlots={onApplySlots}
        onOpenExportCard={vi.fn()}
        onShare={vi.fn()}
        onExportCSV={vi.fn()}
        copied={false}
        onTriggerUndo={onTriggerUndo}
      />
    );

    expect(screen.getByRole('tab', { name: /Scoring & Formula Engine/i })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Starter Rosters, Text Import & Backup/i })).toBeNull();
    expect(screen.getByText(/Sandboxed Preview Engine/i)).toBeInTheDocument();
  });
});
