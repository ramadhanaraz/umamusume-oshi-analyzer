'use client';

import React, { useState, useEffect } from 'react';
import { Trainee, PortraitLookMode } from '../../types/trainee';
import { getTraineePortrait } from '../../utils/traineeHelpers';
import { getUmaPortraitBackdropStyle } from '../../utils/colorHelpers';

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
  /** Controls intensity of the two-color hex glassmorphic backdrop */
  themeIntensity?: 'subtle' | 'rich';
}

export const TraineePortrait: React.FC<TraineePortraitProps> = ({
  trainee,
  lookMode = 'race',
  overrideSrc,
  alt,
  className = 'w-full h-full',
  imgClassName = 'w-full h-full object-cover object-top',
  showAura = false,
  auraClassName = 'absolute inset-0 w-full h-full object-cover blur-md opacity-20 scale-105 pointer-events-none',
  emojiClassName = 'text-2xl',
  priority = false,
  themeIntensity = 'subtle',
}) => {
  const resolvedSrc =
    overrideSrc !== undefined ? overrideSrc || '' : getTraineePortrait(trainee, lookMode);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolvedSrc]);

  const primary = trainee.colors?.primary || '#EC4899';
  const secondary = trainee.colors?.secondary || '#6366F1';
  const backdropStyle = getUmaPortraitBackdropStyle(primary, secondary, themeIntensity);

  if (!resolvedSrc || hasError) {
    return (
      <div
        className={`relative rounded-[inherit] flex items-center justify-center overflow-hidden select-none ${className}`}
        style={backdropStyle}
        role="img"
        aria-label={alt || trainee.nameEn}
      >
        <div
          className="absolute inset-0 pointer-events-none rounded-[inherit]"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 48%, rgba(2,6,23,0.12) 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.24)',
          }}
        />
        <span
          className={`relative z-10 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] ${emojiClassName}`}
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
    <div
      className={`relative rounded-[inherit] overflow-hidden ${className}`}
      style={{
        ...backdropStyle,
        WebkitMaskImage: '-webkit-radial-gradient(white, black)',
      }}
    >
      {/* Crisp frosted glass sheen allowing the Uma's two signature hex colors to shine clearly */}
      <div
        className="absolute inset-0 pointer-events-none rounded-[inherit] z-0"
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.03) 48%, rgba(2,6,23,0.10) 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)',
        }}
      />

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
