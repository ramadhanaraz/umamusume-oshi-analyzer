'use client';

import React from 'react';
import { Flag, Shirt } from 'lucide-react';
import { PortraitLookMode } from '../../types/trainee';

interface PortraitLookToggleProps {
  lookMode: PortraitLookMode;
  onChange: (mode: PortraitLookMode) => void;
  compact?: boolean;
}

export const PortraitLookToggle: React.FC<PortraitLookToggleProps> = ({
  lookMode,
  onChange,
  compact = false,
}) => {
  return (
    <div
      className="inline-flex items-center bg-slate-950/90 p-1 rounded-xl border border-slate-800 text-xs shadow-inner shrink-0"
      role="group"
      aria-label="Portrait outfit toggle"
    >
      <button
        type="button"
        onClick={() => onChange('race')}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-bold transition-all text-[11px] sm:text-xs whitespace-nowrap ${
          lookMode === 'race'
            ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-sm shadow-pink-500/25'
            : 'text-slate-400 hover:text-slate-200'
        }`}
        title="Show original racewear portraits"
      >
        <Flag className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Race' : 'Race Outfit'}</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('casual')}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-bold transition-all text-[11px] sm:text-xs whitespace-nowrap ${
          lookMode === 'casual'
            ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-sm shadow-cyan-500/25'
            : 'text-slate-400 hover:text-slate-200'
        }`}
        title="Show casual / Tracen uniform portraits (NPCs fall back to default profile)"
      >
        <Shirt className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Casual' : 'Casual Look'}</span>
      </button>
    </div>
  );
};
