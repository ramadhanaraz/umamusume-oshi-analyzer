'use client';

import React, { useState, useEffect } from 'react';
import { Trainee, PortraitLookMode } from '../../types/trainee';
import { getTraineePortrait } from '../../utils/traineeHelpers';

interface TraineePortraitProps {
  trainee: Trainee;
  lookMode?: PortraitLookMode;
  overrideSrc?: string | null;
  alt?: string;
  className?: string;
  imgClassName?: string;
  showAura?: boolean;
  auraClassName?: string;
  emojiClassName?: string;
  /** Set true only for above-the-fold Top 5 spotlight & ExportCardModal capture */
  priority?: boolean;
}

export const TraineePortrait: React.FC<TraineePortraitProps> = ({
  trainee,
  lookMode = 'race',
  overrideSrc,
  alt,
  className = 'w-full h-full',
  imgClassName = 'w-full h-full object-cover object-top',
  showAura = true,
  auraClassName = 'absolute inset-0 w-full h-full object-cover blur-sm opacity-60 scale-125 pointer-events-none',
  emojiClassName = 'text-2xl',
  priority = false,
}) => {
  const resolvedSrc =
    overrideSrc !== undefined ? overrideSrc || '' : getTraineePortrait(trainee, lookMode);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolvedSrc]);

  const primary = trainee.colors?.primary || '#EC4899';
  const secondary = trainee.colors?.secondary || '#6366F1';

  if (!resolvedSrc || hasError) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden select-none ${className}`}
        style={{
          background: `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`,
        }}
        role="img"
        aria-label={alt || trainee.nameEn}
      >
        <div className="absolute inset-0 bg-slate-950/20 pointer-events-none" />
        <span
          className={`relative z-10 drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] ${emojiClassName}`}
        >
          {trainee.emoji || '🐴'}
        </span>
      </div>
    );
  }

  const loadingAttr = priority ? 'eager' : 'lazy';
  const priorityProps = priority
    ? ({ fetchpriority: 'high' } as Record<string, string>)
    : {};

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {showAura && (
        <img
          src={resolvedSrc}
          alt=""
          aria-hidden="true"
          loading={loadingAttr}
          decoding="async"
          {...priorityProps}
          onError={() => setHasError(true)}
          className={auraClassName}
        />
      )}
      <img
        src={resolvedSrc}
        alt={alt || trainee.nameEn}
        loading={loadingAttr}
        decoding="async"
        {...priorityProps}
        onError={() => setHasError(true)}
        className={`relative z-10 ${imgClassName}`}
      />
    </div>
  );
};
