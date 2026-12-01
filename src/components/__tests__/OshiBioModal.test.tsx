import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OshiBioModal } from '../modals/OshiBioModal';
import { Header } from '../Header';
import { DatabaseView } from '../views/DatabaseView';
import { TraineePortrait } from '../common/TraineePortrait';
import { TRAINEES } from '../../data/trainees';

describe('OshiBioModal, DatabaseView, Lazy Loading & Navigation Polish', () => {
  it('renders Vitals, Release Dates, Signature Theme Colors copy card, RL Heritage podium, and Scratch-to-Reveal secrets', () => {
    const base = TRAINEES.find((t) => t.id === 'special-week')!;
    const specialWeek = {
      ...base,
      casualImage: '/trainees/casual/special-week.webp',
      bio: {
        ...base.bio,
        weightNote: 'Slight decrease (pre-race nerves)',
      },
      release: {
        jpDate: '2021-02-24',
        globalDate: '2025-06-26',
      },
    };
    const onClose = vi.fn();

    render(<OshiBioModal trainee={specialWeek} initialLook="race" onClose={onClose} />);

    expect(screen.getByText('Special Week')).toBeInTheDocument();
    expect(screen.getByText(specialWeek.bio.measurements!)).toBeInTheDocument();
    expect(screen.getByText('Slight decrease (pre-race nerves)')).toBeInTheDocument();
    expect(screen.getByText('Feb 24, 2021')).toBeInTheDocument();
    expect(screen.getByText('Jun 26, 2025')).toBeInTheDocument();
    expect(screen.getByText('Signature Theme Colors')).toBeInTheDocument();
    expect(screen.getByText('Real-Life Thoroughbred Heritage')).toBeInTheDocument();
    expect(screen.getByText('1st Place')).toBeInTheDocument();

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
});
