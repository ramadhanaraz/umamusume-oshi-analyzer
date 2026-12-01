import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OshiBioModal } from '../modals/OshiBioModal';
import { Header } from '../Header';
import { TRAINEES } from '../../data/trainees';

describe('OshiBioModal & Navigation Polish', () => {
  it('renders two-color header, 3-sizes, secrets, and switches Race/Casual portraits for playable Umas', () => {
    const specialWeek = TRAINEES.find((t) => t.id === 'special-week')!;
    const onClose = vi.fn();

    render(<OshiBioModal trainee={specialWeek} initialLook="race" onClose={onClose} />);

    expect(screen.getByText('Special Week')).toBeInTheDocument();
    expect(screen.getByText(specialWeek.bio.measurements!)).toBeInTheDocument();
    expect(screen.getByText(specialWeek.bio.secrets[0])).toBeInTheDocument();

    const img = screen.getByAltText('Special Week') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(specialWeek.raceImage);

    // Switch to Casual portrait inside modal
    fireEvent.click(screen.getByRole('button', { name: /Casual/i }));
    expect(img.getAttribute('src')).toBe(specialWeek.casualImage);
  });

  it('hides Casual switcher for upcoming/NPC Umas where casualImage is null', () => {
    const foreverYoung = TRAINEES.find((t) => t.id === 'forever-young')!;
    render(<OshiBioModal trainee={foreverYoung} initialLook="casual" onClose={vi.fn()} />);

    expect(screen.getByText('Forever Young')).toBeInTheDocument();
    expect(screen.getByText('Upcoming / NPC')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Casual/i })).toBeNull();
  });

  it('removes WIP Strategy Center tab from Header and displays Oshi Matchmaker subtitle', () => {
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
