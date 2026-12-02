'use client';

import React from 'react';
import { AptitudeGrade, TerminologyMode, Trainee } from '../types/trainee';
import { getAptitudeSquareBadgeStyle } from '../utils/gradeStyles';
import { getTraineeCategory } from '../utils/traineeHelpers';

export interface AptitudeMatrixProps {
  trainee: Trainee;
  mode?: TerminologyMode;
  variant?: 'compact' | 'full';
  /**
   * 'row' uses 2-col Track + 4-col Distance + 4-col Style (DatabaseView, OshiCard, OshiBioModal).
   * 'narrow' uses 2-col Track + 2x2 Distance + 2x2 Style for narrow portrait cards (TopFiveOshis)
   * so full discipline names never clip.
   */
  layout?: 'row' | 'narrow';
  showRowHeaders?: boolean;
  className?: string;
}

interface DisciplineItem {
  key: string;
  label: string;
  grade: AptitudeGrade;
}

export const AptitudeMatrix: React.FC<AptitudeMatrixProps> = ({
  trainee,
  mode = 'global',
  variant = 'full',
  layout = 'row',
  showRowHeaders,
  className = '',
}) => {
  const category = getTraineeCategory(trainee);
  if (category === 'human') {
    return null;
  }

  const isJp = mode === 'jp';
  const isCompact = variant === 'compact';
  const renderHeaders = showRowHeaders ?? !isCompact;

  const trackRow: DisciplineItem[] = [
    { key: 'turf', label: isJp ? '芝' : 'Turf', grade: trainee.surface?.turf || 'G' },
    { key: 'dirt', label: isJp ? 'ダート' : 'Dirt', grade: trainee.surface?.dirt || 'G' },
  ];

  const distanceRow: DisciplineItem[] = [
    { key: 'short', label: isJp ? '短距離' : 'Sprint', grade: trainee.distance?.short || 'G' },
    { key: 'mile', label: isJp ? 'マイル' : 'Mile', grade: trainee.distance?.mile || 'G' },
    { key: 'medium', label: isJp ? '中距離' : 'Medium', grade: trainee.distance?.medium || 'G' },
    { key: 'long', label: isJp ? '長距離' : 'Long', grade: trainee.distance?.long || 'G' },
  ];

  const styleRow: DisciplineItem[] = [
    { key: 'front', label: isJp ? '逃げ' : 'Front', grade: trainee.style?.front || 'G' },
    { key: 'pace', label: isJp ? '先行' : 'Pace', grade: trainee.style?.pace || 'G' },
    { key: 'late', label: isJp ? '差し' : 'Late', grade: trainee.style?.late || 'G' },
    { key: 'end', label: isJp ? '追込' : 'End', grade: trainee.style?.end || 'G' },
  ];

  const fourColGrid =
    layout === 'narrow'
      ? 'grid-cols-2'
      : isCompact
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-4';

  const cellClass = isCompact
    ? 'px-1.5 py-0.5 rounded-lg bg-slate-900/85 light:bg-[#eef2f7] border border-slate-800/90 light:border-slate-200/90 flex items-center justify-between gap-1 min-w-0'
    : 'px-2.5 py-1.5 rounded-xl bg-slate-900/80 light:bg-[#eef2f7] border border-slate-800/90 light:border-slate-200/90 flex items-center justify-between gap-1.5 min-w-0';

  const labelClass = isCompact
    ? 'text-[9.5px] font-semibold text-slate-300 light:text-slate-700 truncate leading-none'
    : 'text-[11px] font-bold text-slate-200 light:text-slate-700 truncate leading-none';

  const badgeClass = isCompact
    ? 'w-4 h-4 rounded-[5px] border text-[9px] font-black flex items-center justify-center shrink-0 leading-none'
    : 'w-5 h-5 rounded-md border text-[11px] font-black flex items-center justify-center shrink-0 leading-none';

  const renderRow = (title: string, items: DisciplineItem[], gridColsClass: string) => (
    <div className={renderHeaders ? 'space-y-1' : undefined}>
      {renderHeaders && (
        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 light:text-slate-500 block pl-0.5">
          {title}
        </span>
      )}
      <div className={`grid ${gridColsClass} ${isCompact ? 'gap-1' : 'gap-1.5'}`}>
        {items.map((item) => (
          <div key={item.key} className={cellClass}>
            <span className={labelClass}>{item.label}</span>
            <span
              className={`${badgeClass} ${getAptitudeSquareBadgeStyle(item.grade)}`}
              aria-label={`${item.label} aptitude ${item.grade}`}
            >
              {item.grade}
            </span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div
      data-testid="aptitude-matrix"
      className={`${isCompact ? 'space-y-1' : 'space-y-2'} w-full ${className}`}
    >
      {renderRow(isJp ? 'バ場' : 'Track', trackRow, 'grid-cols-2')}
      {renderRow(isJp ? '距離' : 'Distance', distanceRow, fourColGrid)}
      {renderRow(isJp ? '脚質' : 'Style', styleRow, fourColGrid)}
    </div>
  );
};
