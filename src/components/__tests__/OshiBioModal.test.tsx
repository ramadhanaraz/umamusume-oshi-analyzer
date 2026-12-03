import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OshiBioModal } from '../modals/OshiBioModal';
import { TraineeModal } from '../modals/TraineeModal';
import { Header } from '../Header';
import { SettingsBar } from '../SettingsBar';
import { SettingsModal } from '../modals/SettingsModal';
import { DatabaseView } from '../views/DatabaseView';
import { SorterView } from '../views/SorterView';
import { TraineePortrait } from '../common/TraineePortrait';
import { TRAINEES } from '../../data/trainees';

describe('OshiBioModal, DatabaseView, Lazy Loading & Navigation Polish', () => {
  it('renders Vitals (including Shoe Size), 3 tabs (Profile & Secrets, Career Planner & Rivals, RL Counterpart), and clickable rival/pedigree switching', () => {
    const base = TRAINEES.find((t) => t.id === 'special-week')!;
    const silenceSuzuka = TRAINEES.find((t) => t.id === 'silence-suzuka')!;
    const maruzensky = TRAINEES.find((t) => t.id === 'maruzensky')!;

    const specialWeek = {
      ...base,
      casualImage: '/trainees/casual/special-week.webp',
      bio: {
        ...base.bio,
        weightNote: 'Slight decrease (pre-race nerves)',
        shoes: 'Left: 23.5cm Right: 23.0cm',
        strongPoints: 'Eating heaps of carrots',
        weakPoints: 'Overthinking before starts',
        family: 'Raised by her adoptive human mother in Hokkaido',
        objectives: [
          {
            step: 1,
            raceName: 'Junior Make Debut',
            condition: 'Participate in Junior Make Debut',
            year: 'Junior' as const,
            turn: 12,
            halfMonth: 'Late Jun',
            grade: 'Debut' as const,
            surface: 'Turf' as const,
            distance: '1800m',
          },
          {
            step: 2,
            raceName: 'Japanese Derby',
            condition: 'Place 1st in the Japanese Derby',
            year: 'Classic' as const,
            turn: 34,
            halfMonth: 'Late May',
            grade: 'G1' as const,
            surface: 'Turf' as const,
            distance: '2400m',
          },
        ],
        careerRivals: [
          {
            raceName: 'Japanese Derby',
            grade: 'G1' as const,
            year: 'Classic' as const,
            turn: 34,
            halfMonth: 'Late May',
            isObjectiveRace: true,
            surface: 'Turf' as const,
            distance: '2400m',
            rivals: ['silence-suzuka'],
          },
          {
            raceName: 'Mainichi Okan',
            grade: 'G2' as const,
            year: 'Classic' as const,
            turn: 43,
            halfMonth: 'Early Oct',
            isObjectiveRace: false,
            surface: 'Turf' as const,
            distance: '1800m',
            rivals: ['silence-suzuka'],
          },
        ],
        realHorse: {
          active: '1997-1999',
          record: '10-4-2-1',
          country: 'Japan',
          races: 17,
          wins: 10,
          earnings: '¥1,092,623,000',
          dob: 'May 2, 1995',
          dod: 'Apr 27, 2018',
          siblings: 6,
          offspring: 1419,
          pedigree: {
            sire: { name: 'Sunday Silence' },
            dam: { name: 'Campaign Girl' },
            damSire: { name: 'Maruzensky', traineeId: 'maruzensky' },
          },
        },
      },
      release: {
        jpDate: '2021-02-24',
        globalDate: '2025-06-26',
      },
    };
    const onClose = vi.fn();
    const onSelectTrainee = vi.fn();

    render(
      <OshiBioModal
        trainee={specialWeek}
        allTrainees={[specialWeek, silenceSuzuka, maruzensky]}
        initialLook="race"
        onSelectTrainee={onSelectTrainee}
        onClose={onClose}
      />
    );

    // Pinned Hero & Vitals (including Shoe Size)
    expect(screen.getByText('Special Week')).toBeInTheDocument();
    expect(screen.getByText(specialWeek.bio.measurements!)).toBeInTheDocument();
    expect(screen.getByText('Slight decrease (pre-race nerves)')).toBeInTheDocument();
    expect(screen.getByText('Left: 23.5cm Right: 23.0cm')).toBeInTheDocument();
    expect(screen.getByText('Feb 24, 2021')).toBeInTheDocument();
    expect(screen.getByText('Jun 26, 2025')).toBeInTheDocument();

    // Tab 1: Profile & Secrets
    expect(screen.getByText('Eating heaps of carrots')).toBeInTheDocument();
    expect(screen.getByText('Overthinking before starts')).toBeInTheDocument();
    expect(screen.getByText(/adoptive human mother/i)).toBeInTheDocument();
    expect(screen.getByText('Signature Theme Colors')).toBeInTheDocument();

    // Portrait switches Race -> Casual
    const img = screen.getByAltText('Special Week') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(specialWeek.raceImage);
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('decoding')).toBe('async');

    fireEvent.click(screen.getByRole('button', { name: /Casual/i }));
    expect(img.getAttribute('src')).toBe('/trainees/casual/special-week.webp');

    // Click primary color swatch to copy
    const copyPrimaryBtn = screen.getByRole('button', {
      name: new RegExp(`Copy primary color ${specialWeek.colors.primary}`, 'i'),
    });
    fireEvent.click(copyPrimaryBtn);
    expect(screen.getByText('Copied!')).toBeInTheDocument();

    // Scratch-to-reveal Reveal All button toggles cleanly
    const revealAllBtn = screen.getByRole('button', { name: /Reveal All/i });
    fireEvent.click(revealAllBtn);
    expect(screen.getByRole('button', { name: /Hide All/i })).toBeInTheDocument();
    expect(screen.getByText(specialWeek.bio.secrets[0])).toBeInTheDocument();

    // Tab 2: Career Planner & Rivals
    fireEvent.click(screen.getByRole('tab', { name: /Career Planner/i }));
    const grid = screen.getByTestId('career-planner-grid');
    expect(grid.children.length).toBe(24);
    expect(screen.getByText('Junior Make Debut')).toBeInTheDocument();

    // Switch to Classic Year -> shows Japanese Derby + optional Mainichi Okan
    fireEvent.click(screen.getByRole('button', { name: /Classic Year/i }));
    expect(screen.getByText('Japanese Derby')).toBeInTheDocument();
    expect(screen.getByText('Mainichi Okan')).toBeInTheDocument();

    // Uncheck optional rival races -> Mainichi Okan disappears
    fireEvent.click(screen.getByLabelText(/Include non-objective rival races/i));
    expect(screen.queryByText('Mainichi Okan')).toBeNull();
    expect(screen.getByText('Japanese Derby')).toBeInTheDocument();

    // Clicking rival avatar calls onSelectTrainee with Silence Suzuka
    fireEvent.click(screen.getByRole('button', { name: /View rival Silence Suzuka/i }));
    expect(onSelectTrainee).toHaveBeenCalledWith(silenceSuzuka);

    // Tab 3: RL Counterpart + clickable pedigree ancestor
    fireEvent.click(screen.getByRole('tab', { name: /RL Counterpart/i }));
    expect(screen.getByText('Real-Life Thoroughbred Heritage')).toBeInTheDocument();
    expect(screen.getByText('1st Place')).toBeInTheDocument();
    expect(screen.getByText('Japan')).toBeInTheDocument();
    expect(screen.getByText('¥1,092,623,000')).toBeInTheDocument();
    expect(screen.getByText('May 2, 1995')).toBeInTheDocument();
    expect(screen.getByText('Sire × Dam Lineage')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /View Maruzensky profile/i }));
    expect(onSelectTrainee).toHaveBeenCalledWith(maruzensky);
  });

  it('distinguishes Upcoming Uma vs Story NPC Rival badges and hides Casual switcher when casualImage is null', () => {
    const foreverYoung = TRAINEES.find((t) => t.id === 'forever-young')!;
    const { rerender } = render(
      <OshiBioModal trainee={foreverYoung} initialLook="casual" onClose={vi.fn()} />
    );

    expect(screen.getByText('Forever Young')).toBeInTheDocument();
    expect(screen.getByText('Upcoming Uma')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Casual/i })).toBeNull();

    const happyMeek = TRAINEES.find((t) => t.id === 'happy-meek')!;
    rerender(<OshiBioModal trainee={happyMeek} initialLook="race" onClose={vi.fn()} />);
    expect(screen.getByText('Story NPC Rival')).toBeInTheDocument();
  });

  it('enforces loading=lazy by default and loading=eager when priority is true on TraineePortrait', () => {
    const specialWeek = TRAINEES.find((t) => t.id === 'special-week')!;
    const { rerender } = render(<TraineePortrait trainee={specialWeek} alt="Lazy Uma" />);
    const lazyImg = screen.getByAltText('Lazy Uma');
    expect(lazyImg.getAttribute('loading')).toBe('lazy');
    expect(lazyImg.getAttribute('decoding')).toBe('async');

    rerender(<TraineePortrait trainee={specialWeek} alt="Priority Uma" priority />);
    const eagerImg = screen.getByAltText('Priority Uma');
    expect(eagerImg.getAttribute('loading')).toBe('eager');
  });

  it('supports split Upcoming & Story NPC pills, card-click bio trigger with stopPropagation on Add, and Advanced Filters in DatabaseView', () => {
    const sample = [
      TRAINEES.find((t) => t.id === 'special-week')!,
      TRAINEES.find((t) => t.id === 'forever-young')!,
      TRAINEES.find((t) => t.id === 'happy-meek')!,
    ];
    const onOpenBio = vi.fn();
    const onAddTrainee = vi.fn();

    render(
      <DatabaseView
        trainees={sample}
        activeTraineeIds={[]}
        onAddTrainee={onAddTrainee}
        onOpenBio={onOpenBio}
      />
    );

    // Split filter pills exist
    expect(screen.getByRole('button', { name: /Upcoming/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Story NPC/i })).toBeInTheDocument();

    // Clicking Add to Top 50 calls onAddTrainee WITHOUT triggering onOpenBio
    const addButtons = screen.getAllByRole('button', { name: /Add to Top 50/i });
    fireEvent.click(addButtons[0]);
    expect(onAddTrainee).toHaveBeenCalledTimes(1);
    expect(onOpenBio).not.toHaveBeenCalled();

    // Clicking the card opens OshiBioModal
    fireEvent.click(screen.getByText('Special Week'));
    expect(onOpenBio).toHaveBeenCalledWith(sample[0]);

    // Filter to Story NPC only
    fireEvent.click(screen.getByRole('button', { name: /Story NPC/i }));
    expect(screen.getByText('Happy Meek')).toBeInTheDocument();
    expect(screen.queryByText('Forever Young')).toBeNull();
    expect(screen.queryByText('Special Week')).toBeNull();
  });

  it('removes WIP Strategy Center tab from Header and displays concise single-line Oshi Matchmaker subtitle', () => {
    render(
      <Header
        activeTab="dashboard"
        setActiveTab={vi.fn()}
        mode="global"
        setMode={vi.fn()}
        activeCount={5}
        totalCount={TRAINEES.length}
        onOpenExport={vi.fn()}
      />
    );

    expect(screen.queryByText(/Strategy Center/i)).toBeNull();
    expect(screen.getByText(/Umawife Analyzer/i)).toBeInTheDocument();
    expect(screen.getByText(/Oshi Matchmaker & Fandom Profile/i)).toBeInTheDocument();
  });

  it('renders streamlined SettingsBar status pill and disables Rank Multiplier Curve inside SettingsModal unless Top 50 is selected', () => {
    const setWeightMode = vi.fn();
    const onOpenScoringSettings = vi.fn();

    render(
      <SettingsBar
        weightMode="tiered"
        filterMode="aOnly"
        analysisScope={5}
        distributionBasis="equalized"
        onOpenScoringSettings={onOpenScoringSettings}
      />
    );

    const statusPill = screen.getByRole('button', { name: /Configure Scoring and Formula Engine/i });
    expect(statusPill).toHaveTextContent('Equal');
    expect(statusPill).toHaveTextContent('Top 5');
    fireEvent.click(statusPill);
    expect(onOpenScoringSettings).toHaveBeenCalledTimes(1);

    const { rerender } = render(
      <SettingsModal
        isOpen
        activeTab="scoring"
        onChangeTab={vi.fn()}
        onClose={vi.fn()}
        weightMode="tiered"
        setWeightMode={setWeightMode}
        filterMode="aOnly"
        setFilterMode={vi.fn()}
        analysisScope={5}
        setAnalysisScope={vi.fn()}
        distributionBasis="equalized"
        setDistributionBasis={vi.fn()}
        trainees={TRAINEES}
        slots={[]}
        mode="global"
        portraitLook="race"
        onApplySlots={vi.fn()}
        onOpenExportCard={vi.fn()}
        onShare={vi.fn()}
        onExportCSV={vi.fn()}
        copied={false}
      />
    );

    expect(screen.getByText('Rank Multiplier Curve')).toBeInTheDocument();
    expect(screen.getByText(/Select Top 50 to enable/i)).toBeInTheDocument();

    // Curve buttons are disabled on Top 5
    const equalBtn = screen.getByRole('button', { name: /Equal Weight/i });
    expect(equalBtn).toBeDisabled();

    // Switch scope to Top 50 -> Curve unlocks
    rerender(
      <SettingsModal
        isOpen
        activeTab="scoring"
        onChangeTab={vi.fn()}
        onClose={vi.fn()}
        weightMode="tiered"
        setWeightMode={setWeightMode}
        filterMode="aOnly"
        setFilterMode={vi.fn()}
        analysisScope={50}
        setAnalysisScope={vi.fn()}
        distributionBasis="equalized"
        setDistributionBasis={vi.fn()}
        trainees={TRAINEES}
        slots={[]}
        mode="global"
        portraitLook="race"
        onApplySlots={vi.fn()}
        onOpenExportCard={vi.fn()}
        onShare={vi.fn()}
        onExportCSV={vi.fn()}
        copied={false}
      />
    );
    expect(screen.getByRole('button', { name: /Equal Weight/i })).not.toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Equal Weight/i }));
    expect(setWeightMode).toHaveBeenCalledWith('equal');
  });

  it('renders custom Sort dropdown and interactive Birthday Calendar range picker in DatabaseView', () => {
    const sample = [
      TRAINEES.find((t) => t.id === 'special-week')!,   // May 2
      TRAINEES.find((t) => t.id === 'silence-suzuka')!, // May 1
      TRAINEES.find((t) => t.id === 'oguri-cap')!,      // March 27
    ];

    render(
      <DatabaseView
        trainees={sample}
        activeTraineeIds={[]}
        onAddTrainee={vi.fn()}
        onOpenBio={vi.fn()}
      />
    );

    // Open custom sort dropdown (no native select)
    const sortTrigger = screen.getByRole('button', { name: /Sort trainees by/i });
    fireEvent.click(sortTrigger);
    expect(screen.getByRole('listbox', { name: /Sort options/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Height (cm)' }));
    expect(sortTrigger).toHaveTextContent('Height (cm)');

    // Open Advanced Filters -> Birthday Calendar Picker
    fireEvent.click(screen.getByRole('button', { name: /Advanced Filters/i }));
    fireEvent.click(screen.getByRole('button', { name: /Open birthday calendar range picker/i }));

    // Jump to May and select Whole Month -> should keep Special Week & Silence Suzuka and hide Oguri Cap (Mar 27)
    fireEvent.click(screen.getByRole('button', { name: 'May' }));
    fireEvent.click(screen.getByRole('button', { name: 'Whole Month' }));

    expect(screen.getByText('Special Week')).toBeInTheDocument();
    expect(screen.getByText('Silence Suzuka')).toBeInTheDocument();
    expect(screen.queryByText('Oguri Cap')).toBeNull();
  });

  it('supports classification pills, custom sort, and aptitude filters inside TraineeModal', () => {
    const sample = [
      TRAINEES.find((t) => t.id === 'special-week')!,
      TRAINEES.find((t) => t.id === 'haru-urara')!,
      TRAINEES.find((t) => t.id === 'forever-young')!,
      TRAINEES.find((t) => t.id === 'happy-meek')!,
    ];
    const onSelect = vi.fn();

    render(
      <TraineeModal
        rank={1}
        trainees={sample}
        activeTraineeRanks={{}}
        onSelect={onSelect}
        onClose={vi.fn()}
      />
    );

    // Pool classification pills
    fireEvent.click(screen.getByRole('button', { name: /Story NPC/i }));
    expect(screen.getByText('Happy Meek')).toBeInTheDocument();
    expect(screen.queryByText('Special Week')).toBeNull();

    // Switch back to All and filter by Dirt aptitude
    fireEvent.click(screen.getByRole('button', { name: /^All/i }));
    fireEvent.click(screen.getByRole('button', { name: /Dirt/i }));
    expect(screen.getByText('Haru Urara')).toBeInTheDocument();
    expect(screen.queryByText('Special Week')).toBeNull();

    // Select Haru Urara
    fireEvent.click(screen.getByText('Haru Urara'));
    expect(onSelect).toHaveBeenCalledWith(sample[1]);
  });

  it('hides Uma-specific bio fields for Staff / Human characters and displays estimated Global release dates', () => {
    const tazuna = TRAINEES.find((t) => t.id === 'tazuna-hayakawa')!;
    expect(tazuna).toBeDefined();
    expect(tazuna.category).toBe('human');

    const { rerender } = render(<OshiBioModal trainee={tazuna} onClose={vi.fn()} />);
    expect(screen.getByText('Tazuna Hayakawa')).toBeInTheDocument();
    expect(screen.getAllByText('Staff / Human').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('3-Sizes')).toBeNull();
    expect(screen.queryByText('Ears Quirk')).toBeNull();
    expect(screen.queryByText('Tail Quirk')).toBeNull();
    expect(screen.queryByText('Real-Life Thoroughbred Heritage')).toBeNull();
    expect(screen.queryByRole('tab', { name: /Career Planner/i })).toBeNull();
    expect(screen.queryByRole('tab', { name: /RL Counterpart/i })).toBeNull();

    const jpOnlyWithEst = TRAINEES.find(
      (t) => t.category === 'playable' && !t.release?.globalDate && t.release?.globalEstimatedDate
    )!;
    expect(jpOnlyWithEst).toBeDefined();

    rerender(<OshiBioModal trainee={jpOnlyWithEst} onClose={vi.fn()} />);
    expect(screen.getByText(/Est\.\s+[A-Z][a-z]{2}\s+\d{1,2},\s+\d{4}/)).toBeInTheDocument();
    expect(screen.queryByText('Released (JP)')).toBeNull();
    expect(screen.queryByText('Released (Global)')).toBeNull();
  });

  it('scopes All Umas away from Staff / Human and supports Staff / Human & Off-Campus / Other filtering in DatabaseView', () => {
    const specialWeek = TRAINEES.find((t) => t.id === 'special-week')!;
    const maruzensky = TRAINEES.find((t) => t.id === 'maruzensky')!;
    const tazuna = TRAINEES.find((t) => t.id === 'tazuna-hayakawa')!;
    expect(maruzensky.bio.dormitory).toBe('Lives Alone (Off-Campus)');

    render(
      <DatabaseView
        trainees={[specialWeek, maruzensky, tazuna]}
        activeTraineeIds={[]}
        onAddTrainee={vi.fn()}
        onOpenBio={vi.fn()}
      />
    );

    // Default 'All Umas' shows Umas only, excluding Staff / Human
    expect(screen.getByText('Special Week')).toBeInTheDocument();
    expect(screen.getByText('Maruzensky')).toBeInTheDocument();
    expect(screen.queryByText('Tazuna Hayakawa')).toBeNull();

    // Filter by Off-Campus / Other in Advanced Filters -> isolates Maruzensky
    fireEvent.click(screen.getByRole('button', { name: /Advanced Filters/i }));
    fireEvent.click(screen.getByRole('button', { name: /Off-Campus \/ Other/i }));
    expect(screen.getByText('Maruzensky')).toBeInTheDocument();
    expect(screen.queryByText('Special Week')).toBeNull();

    // Switch to Staff / Human pill -> shows Tazuna Hayakawa
    fireEvent.click(screen.getByRole('button', { name: /Clear Advanced Filters/i }));
    fireEvent.click(screen.getByRole('button', { name: /Staff \/ Human/i }));
    expect(screen.getByText('Tazuna Hayakawa')).toBeInTheDocument();
    expect(screen.queryByText('Special Week')).toBeNull();
  });

  it('updates Umander Matchmaker copy and supports Story NPC & Staff / Humans toggle chips', () => {
    const sample = [
      TRAINEES.find((t) => t.id === 'special-week')!,
      TRAINEES.find((t) => t.id === 'forever-young')!,
      TRAINEES.find((t) => t.id === 'casino-drive')!,
      TRAINEES.find((t) => t.id === 'tazuna-hayakawa')!,
    ];

    render(<SorterView trainees={sample} mode="global" onApplyRoster={vi.fn()} />);

    expect(screen.getByText('Oshi Matchmaker Pool')).toBeInTheDocument();
    expect(screen.getByText(/interactive Oshi matchmaker/i)).toBeInTheDocument();
    expect(screen.queryByText(/Tournament Roster Pool/i)).toBeNull();

    // Initial All Umas = playable + upcoming + npc = 3 (human excluded)
    expect(screen.getByText(/among/i).textContent).toContain('3');

    // Toggle Story NPCs OFF -> 2 (playable + upcoming)
    fireEvent.click(screen.getByRole('button', { name: /Story NPCs/i }));
    expect(screen.getByText(/among/i).textContent).toContain('2');

    // Toggle + Include Staff / Humans ON -> 3 (playable + upcoming + human)
    fireEvent.click(screen.getByRole('button', { name: /Include Staff \/ Humans/i }));
    expect(screen.getByText(/among/i).textContent).toContain('3');

    // Re-enable Story NPCs -> all 4
    fireEvent.click(screen.getByRole('button', { name: /Include Story NPCs/i }));
    expect(screen.getByText(/among/i).textContent).toContain('4');
  });
});
