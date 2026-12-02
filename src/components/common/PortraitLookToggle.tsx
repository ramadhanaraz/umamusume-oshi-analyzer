'use client';

import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { Flag, Shirt } from 'lucide-react';
import { PortraitLookMode } from '../../types/trainee';

interface PortraitLookToggleProps {
  lookMode: PortraitLookMode;
  onChange: (mode: PortraitLookMode) => void;
  compact?: boolean;
  layoutId?: string;
}

export const PortraitLookToggle: React.FC<PortraitLookToggleProps> = ({
  lookMode,
  onChange,
  compact = false,
  layoutId: customLayoutId,
}) => {
  const generatedId = useId();
  const layoutId = customLayoutId || `portrait-outfit-pill-${generatedId}`;

  return (
    <div
      className="inline-flex items-center bg-slate-950/90 light:bg-slate-100 p-1 rounded-xl border border-slate-800 light:border-slate-200 text-xs shadow-inner shrink-0"
      role="group"
      aria-label="Portrait outfit toggle"
    >
      {(
        [
          {
            id: 'race' as PortraitLookMode,
            label: compact ? 'Race' : 'Race Outfit',
            icon: Flag,
            title: 'Show original racewear portraits',
            activeBg: 'bg-gradient-to-r from-pink-600 to-rose-600 shadow-pink-500/25',
          },
          {
            id: 'casual' as PortraitLookMode,
            label: compact ? 'Casual' : 'Casual Look',
            icon: Shirt,
            title: 'Show casual / Tracen uniform portraits (NPCs fall back to default profile)',
            activeBg: 'bg-gradient-to-r from-cyan-600 to-sky-600 shadow-cyan-500/25',
          },
        ] as const
      ).map((opt) => {
        const Icon = opt.icon;
        const active = lookMode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            data-keep-white={active ? 'true' : undefined}
            className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-bold transition-colors text-[11px] sm:text-xs whitespace-nowrap cursor-pointer ${
              active
                ? 'text-white'
                : 'text-slate-400 light:text-slate-600 hover:text-slate-200 light:hover:text-slate-900'
            }`}
            title={opt.title}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                className={`absolute inset-0 rounded-lg shadow-sm ${opt.activeBg}`}
              />
            )}
            <Icon className="w-3.5 h-3.5 shrink-0 relative z-10" />
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
