import React from 'react';
import { Plus, Check } from 'lucide-react';
import { Trainee, TerminologyMode, PortraitLookMode } from '../../types/trainee';
import { TraineePortrait } from './TraineePortrait';

interface TraineeMiniCardProps {
  trainee: Trainee;
  mode?: TerminologyMode;
  portraitLook?: PortraitLookMode;
  isSelected?: boolean;
  assignedRank?: number;
  onSelect?: (trainee: Trainee) => void;
}

export const TraineeMiniCard: React.FC<TraineeMiniCardProps> = ({
  trainee,
  mode = 'global',
  portraitLook = 'race',
  isSelected = false,
  assignedRank,
  onSelect,
}) => {
  const displayName = mode === 'global' ? trainee.nameEn : trainee.nameJp;

  return (
    <div
      onClick={() => onSelect?.(trainee)}
      className={`group relative flex items-center gap-3 p-2.5 rounded-2xl border transition-all cursor-pointer select-none ${
        isSelected
          ? 'bg-gradient-to-r from-amber-950/60 to-slate-900 light:from-amber-50 light:to-white border-amber-500/80 light:border-amber-300 shadow-md light:shadow-sm shadow-amber-500/10'
          : 'bg-slate-900/60 hover:bg-slate-800/80 light:bg-white light:hover:bg-slate-50 border-slate-800/80 light:border-slate-200 hover:border-slate-700 light:hover:border-slate-300'
      }`}
    >
      <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-slate-700/60 light:border-slate-200 bg-slate-950 light:bg-slate-100">
        <TraineePortrait
          trainee={trainee}
          lookMode={portraitLook}
          alt={trainee.nameEn}
          showAura={false}
          imgClassName="w-full h-full object-cover object-top group-hover:scale-105 transition-transform"
          emojiClassName="text-lg"
        />
        {assignedRank && (
          <span className="absolute top-0 left-0 z-20 bg-amber-500 text-slate-950 text-[9px] font-black px-1 py-0.5 rounded-br-md">
            #{assignedRank}
          </span>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h4 className="text-xs font-bold text-slate-100 light:text-slate-900 truncate group-hover:text-amber-300 light:group-hover:text-amber-700 transition-colors">
          {displayName}
        </h4>
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 light:text-slate-600 mt-0.5">
          <span className="px-1.5 py-0.2 rounded bg-slate-800 light:bg-slate-100 border border-slate-700 light:border-slate-200 font-semibold">
            {'★'.repeat(trainee.baseRarity)}
          </span>
          <span className="truncate">{trainee.nameJp}</span>
        </div>
      </div>

      <div className="shrink-0">
        {isSelected ? (
          <span className="p-1.5 rounded-xl bg-amber-500/20 light:bg-amber-100 text-amber-400 light:text-amber-700 border border-amber-500/40 light:border-amber-300 inline-flex items-center">
            <Check className="w-3.5 h-3.5" />
          </span>
        ) : (
          <span className="p-1.5 rounded-xl bg-slate-800 light:bg-slate-100 text-slate-400 light:text-slate-500 group-hover:text-slate-200 light:group-hover:text-slate-900 group-hover:bg-slate-700 light:group-hover:bg-slate-200 inline-flex items-center transition-colors">
            <Plus className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    </div>
  );
};
