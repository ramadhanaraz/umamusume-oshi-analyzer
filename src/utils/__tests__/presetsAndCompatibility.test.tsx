import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TRAINEES } from '../../data/trainees';
import {
  CURATED_PRESETS,
  resolvePresetTrainees,
  applyTraineesToSlots,
  getPresetPreviewTrainees,
} from '../../data/presets';
import { parseRosterText } from '../rosterImporter';
import { compareRosters, decodeFriendLinkToSlots, buildSideBySideDiff } from '../rosterComparison';
import { encodeRosterToUrl } from '../urlSerializer';
import { OshiSlot } from '../calculator';
import { PresetsView } from '../../components/views/PresetsView';
import { CompatibilityModal } from '../../components/modals/CompatibilityModal';
import { ExportCardModal } from '../../components/modals/ExportCardModal';

function makeSlots(ids: string[]): OshiSlot[] {
  const byId = new Map(TRAINEES.map((t) => [t.id, t]));
  return Array.from({ length: 50 }, (_, i) => ({
    rank: i + 1,
    trainee: ids[i] ? byId.get(ids[i]) || null : null,
  }));
}

describe('Part 2: Curated Presets, Plain-Text Importer & Oshi Compatibility Sync', () => {
  it('resolves all curated, era, server/academy, and smart shuffle presets cleanly', () => {
    expect(CURATED_PRESETS.length).toBeGreaterThanOrEqual(15);

    for (const preset of CURATED_PRESETS) {
      const resolved = resolvePresetTrainees(preset.id, TRAINEES);
      expect(resolved.trainees.length).toBeGreaterThan(0);
      expect(resolved.trainees.length).toBeLessThanOrEqual(50);

      const previews = getPresetPreviewTrainees(preset, TRAINEES);
      expect(previews.length).toBe(5);
    }

    // Off-Campus pack includes Maruzensky ("Lives Alone (Off-Campus)")
    const offCampus = resolvePresetTrainees('off-campus', TRAINEES);
    expect(offCampus.trainees.some((t) => t.id === 'maruzensky')).toBe(true);

    // Color-Aura Matched 50 fills 50 slots and reports a palette family
    const colorAura = resolvePresetTrainees('color-aura', TRAINEES);
    expect(colorAura.trainees.length).toBe(50);
    expect(colorAura.metaLabel).toBeTruthy();
  });

  it('supports Replace Full Roster vs Fill Empty Slots Only cleanly', () => {
    const existing = makeSlots(['special-week', 'silence-suzuka', 'tokai-teio']);
    const incoming = [
      TRAINEES.find((t) => t.id === 'tokai-teio')!, // duplicate of #3
      TRAINEES.find((t) => t.id === 'oguri-cap')!,
      TRAINEES.find((t) => t.id === 'gold-ship')!,
    ];

    const filled = applyTraineesToSlots(existing, incoming, 'fill-empty');
    expect(filled[0].trainee?.id).toBe('special-week');
    expect(filled[1].trainee?.id).toBe('silence-suzuka');
    expect(filled[2].trainee?.id).toBe('tokai-teio');
    expect(filled[3].trainee?.id).toBe('oguri-cap');
    expect(filled[4].trainee?.id).toBe('gold-ship');
    expect(filled[5].trainee).toBeNull();

    const replaced = applyTraineesToSlots(existing, incoming, 'replace');
    expect(replaced[0].trainee?.id).toBe('tokai-teio');
    expect(replaced[1].trainee?.id).toBe('oguri-cap');
    expect(replaced[2].trainee?.id).toBe('gold-ship');
    expect(replaced[3].trainee).toBeNull();
  });

  it('parses numbered, TierMaker, JP, alias, and legacy-slug plain-text lists', () => {
    const pasted = `
      1. Special Week
      #2 - Golshi
      3) オグリキャップ
      S: Mambo, matikane-fukukitaru, Golshi
      - Not A Real Horse Name
    `;

    const result = parseRosterText(pasted, TRAINEES);
    expect(result.matched.map((m) => m.trainee.id)).toEqual([
      'special-week',
      'gold-ship',
      'oguri-cap',
      'matikanetannhauser',
      'matikanefukukitaru',
    ]);
    expect(result.duplicates).toEqual(['Golshi']);
    expect(result.unmatched).toEqual(['Not A Real Horse Name']);
  });

  it('computes weighted compatibility, Mutual Crowns, Courtroom Hot Takes, and normalizes legacy slugs', () => {
    const sample10 = TRAINEES.slice(0, 10).map((t) => t.id);
    const sameSlots = makeSlots(sample10);
    const identical = compareRosters(sameSlots, sameSlots, TRAINEES, 'global');
    expect(identical.score).toBe(100);
    expect(identical.tier.title).toContain('Soulbound Co-Trainers');
    expect(identical.mutualCrowns.length).toBe(10);
    expect(identical.hotTakes.length).toBe(0);

    const disjointA = makeSlots(TRAINEES.slice(0, 10).map((t) => t.id));
    const disjointB = makeSlots(TRAINEES.slice(20, 30).map((t) => t.id));
    const disjoint = compareRosters(disjointA, disjointB, TRAINEES, 'global');
    expect(disjoint.score).toBe(0);
    expect(disjoint.tier.title).toContain('Zero Banner Competition');

    // Legacy slug normalization + Courtroom Hot Take ranking
    const mambo = TRAINEES.find((t) => t.id === 'matikanetannhauser')!;
    const legacySlotA = makeSlots(TRAINEES.slice(0, 40).map((t) => t.id));
    legacySlotA[0] = { rank: 1, trainee: { ...mambo, id: 'matikane-tannhauser' } };
    const slotB = makeSlots(TRAINEES.slice(0, 40).map((t) => t.id));
    slotB[0] = { rank: 1, trainee: TRAINEES[15] };
    slotB[39] = { rank: 40, trainee: mambo };

    const compared = compareRosters(legacySlotA, slotB, TRAINEES, 'jp');
    expect(compared.hotTakes[0].trainee.id).toBe('matikanetannhauser');
    expect(compared.hotTakes[0].delta).toBe(39);
    expect(compared.you.dominantStyleLabel).toBeTruthy();

    // Friend link decoder handles full ?roster= and ?share= URLs
    const compressed = encodeRosterToUrl(disjointA);
    const decoded = decodeFriendLinkToSlots(`https://umawife.app/?share=${compressed}`, TRAINEES);
    expect(decoded).not.toBeNull();
    expect(decoded!.count).toBe(10);
    expect(decoded!.slots[0].trainee?.id).toBe(disjointA[0].trainee?.id);
  });

  it('renders PresetsView with Fill Empty toggle, Undo toast, and live Plain-Text importer', () => {
    const initialSlots = makeSlots(['special-week', 'silence-suzuka']);
    const onApplySlots = vi.fn();

    render(
      <PresetsView
        trainees={TRAINEES}
        slots={initialSlots}
        onApplySlots={onApplySlots}
        onOpenExportCard={vi.fn()}
        onShare={vi.fn()}
        onExportCSV={vi.fn()}
        copied={false}
      />
    );

    // Switch to Fill Empty Slots Only and click a preset
    fireEvent.click(screen.getByRole('button', { name: /Fill Empty Slots Only/i }));
    fireEvent.click(screen.getByRole('button', { name: /Off-Campus & Independent Aces/i }));

    expect(onApplySlots).toHaveBeenCalledTimes(1);
    const appliedSlots: OshiSlot[] = onApplySlots.mock.calls[0][0];
    expect(appliedSlots[0].trainee?.id).toBe('special-week');
    expect(appliedSlots[1].trainee?.id).toBe('silence-suzuka');
    expect(appliedSlots[2].trainee?.id).toBe('maruzensky');

    // Undo toast appears and restores snapshot
    const undoBtn = screen.getByRole('button', { name: /Undo/i });
    expect(undoBtn).toBeInTheDocument();
    fireEvent.click(undoBtn);
    expect(onApplySlots).toHaveBeenCalledTimes(2);
    expect(onApplySlots.mock.calls[1][0][2].trainee).toBeNull();

    // Paste text importer live preview
    const textarea = screen.getByRole('textbox', { name: /Paste trainee names list/i });
    fireEvent.change(textarea, { target: { value: '1. Golshi\n2. オグリキャップ' } });
    expect(screen.getByText('2 Matched')).toBeInTheDocument();
    expect(screen.getByText('Gold Ship')).toBeInTheDocument();
    expect(screen.getByText('Oguri Cap')).toBeInTheDocument();
  });

  it('renders CompatibilityModal and supports Compare With a Friend Link inside ExportCardModal', () => {
    const mySlots = makeSlots(['special-week', 'gold-ship', 'oguri-cap', 'tokai-teio', 'maruzensky']);
    const friendSlots = makeSlots(['gold-ship', 'special-week', 'rice-shower', 'tokai-teio', 'haru-urara']);

    render(
      <CompatibilityModal
        isOpen
        onClose={vi.fn()}
        mySlots={mySlots}
        friendSlots={friendSlots}
        trainees={TRAINEES}
        mode="global"
      />
    );

    expect(screen.getByText('Oshi Compatibility Sync')).toBeInTheDocument();
    expect(screen.getByText(/Mutual Crowns/i)).toBeInTheDocument();
    expect(screen.getByText('Courtroom Hot Takes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download Compatibility Card/i })).toBeInTheDocument();

    // Test ExportCardModal friend link paste input
    const onCompareWithFriend = vi.fn();
    const encodedFriend = encodeRosterToUrl(friendSlots);
    render(
      <ExportCardModal
        isOpen
        onClose={vi.fn()}
        slots={mySlots}
        trainees={TRAINEES}
        onCompareWithFriend={onCompareWithFriend}
      />
    );

    const linkInput = screen.getByRole('textbox', { name: /Friend's shared roster URL/i });
    fireEvent.change(linkInput, { target: { value: `https://example.com/?roster=${encodedFriend}` } });
    fireEvent.click(screen.getByRole('button', { name: /Compare Rosters/i }));
    expect(onCompareWithFriend).toHaveBeenCalledTimes(1);
    expect(onCompareWithFriend.mock.calls[0][0][0].trainee?.id).toBe('gold-ship');
  });

  it('builds 50-row Side-by-Side Diff across 4 Oshi tiers with Git-diff badges and interactive filter chips', () => {
    const mySlots = makeSlots([
      'special-week',   // #1 (Friend #2 -> ▲ +1)
      'gold-ship',      // #2 (Friend #10 -> ▲ +8)
      'oguri-cap',      // #3 (ONLY YOU)
      'tokai-teio',     // #4 (= EXACT)
      'maruzensky',     // #5 (ONLY YOU)
    ]);
    const friendSlots = makeSlots([
      'rice-shower',    // #1 (ONLY FRIEND)
      'special-week',   // #2 (You #1 -> ▼ -1)
      'haru-urara',     // #3 (ONLY FRIEND)
      'tokai-teio',     // #4 (= EXACT)
      'silence-suzuka', // #5 (ONLY FRIEND)
      'mejiro-mcqueen',
      'symboli-rudolf',
      'vodka',
      'daiwa-scarlet',
      'gold-ship',      // #10 (You #2 -> ▼ -8)
    ]);

    const diff = buildSideBySideDiff(mySlots, friendSlots, TRAINEES);
    expect(diff.rows).toHaveLength(50);
    expect(diff.exactCount).toBe(1);
    expect(diff.rows[0].myBadge).toEqual({
      kind: 'higher',
      label: '▲ +1',
      delta: 1,
      opposingRank: 2,
    });
    expect(diff.rows[0].friendBadge).toEqual({
      kind: 'only-friend',
      label: '+ ONLY FRIEND',
    });
    expect(diff.rows[1].myBadge).toEqual({
      kind: 'higher',
      label: '▲ +8',
      delta: 8,
      opposingRank: 10,
    });
    expect(diff.rows[2].myBadge.label).toBe('+ ONLY YOU');
    expect(diff.rows[3].isExactMatch).toBe(true);
    expect(diff.rows[3].myBadge.label).toBe('= EXACT');
    expect(diff.rows[9].tierId).toBe('tier2');
    expect(diff.rows[9].friendBadge).toEqual({
      kind: 'lower',
      label: '▼ -8',
      delta: 8,
      opposingRank: 2,
    });

    render(
      <CompatibilityModal
        isOpen
        onClose={vi.fn()}
        mySlots={mySlots}
        friendSlots={friendSlots}
        trainees={TRAINEES}
        mode="global"
      />
    );

    // Switch to Side-by-Side Diff (#1-#50)
    fireEvent.click(screen.getByRole('tab', { name: /Side-by-Side Diff/i }));
    expect(screen.getByTestId('side-by-side-diff-view')).toBeInTheDocument();

    // All 4 official Oshi tier headers are rendered
    expect(screen.getByText(/Tier 1 — Top 5 Crowned/i)).toBeInTheDocument();
    expect(screen.getByText(/Tier 2 — Inner Circle/i)).toBeInTheDocument();
    expect(screen.getByText(/Tier 3 — Core Stable/i)).toBeInTheDocument();
    expect(screen.getByText(/Tier 4 — Honorable Mentions/i)).toBeInTheDocument();

    // Exact match and delta badges visible
    expect(screen.getAllByText('= EXACT').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('▲ +8')).toBeInTheDocument();
    expect(screen.getByText('▼ -8')).toBeInTheDocument();
    expect(screen.getAllByText('+ ONLY YOU').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('+ ONLY FRIEND').length).toBeGreaterThanOrEqual(2);

    // Filter to Biggest Gaps -> row #2 (delta 8) comes before row #1 (delta 1)
    fireEvent.click(screen.getByRole('button', { name: /Biggest Gaps/i }));
    expect(screen.getByTestId('diff-row-2')).toBeInTheDocument();
    expect(screen.getByTestId('diff-row-10')).toBeInTheDocument();
    expect(screen.queryByTestId('diff-row-4')).toBeNull(); // Exact match has delta 0

    // Filter to Only You -> row #3 visible, row #4 hidden
    fireEvent.click(screen.getByRole('button', { name: /Only You/i }));
    expect(screen.getByTestId('diff-row-3')).toBeInTheDocument();
    expect(screen.queryByTestId('diff-row-4')).toBeNull();
  });
});
