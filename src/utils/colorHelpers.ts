import type { CSSProperties } from 'react';

/**
 * Color helpers for translating each Uma's official primary & secondary hex codes
 * into luminous, glassmorphic two-color gradients.
 */

export function hexToRgba(hex: string | undefined, alpha: number, fallback = '#EC4899'): string {
  const raw = (hex && /^#?[0-9A-Fa-f]{6}$/.test(hex.trim()) ? hex.trim() : fallback).replace('#', '');
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generates a vivid, glassmorphic two-color gradient backdrop tailored to an Uma's
 * primary & secondary theme colors for portrait containers (icons, cards, Top 5, export).
 */
export function getUmaPortraitBackdropStyle(
  primary?: string,
  secondary?: string,
  intensity: 'subtle' | 'rich' = 'subtle'
): CSSProperties {
  const p = primary || '#EC4899';
  const s = secondary || '#6366F1';

  const topGlow = intensity === 'rich' ? 0.72 : 0.62;
  const bottomGlow = intensity === 'rich' ? 0.65 : 0.56;
  const diagStart = intensity === 'rich' ? 0.54 : 0.45;
  const diagMid = intensity === 'rich' ? 0.24 : 0.22;
  const diagEnd = intensity === 'rich' ? 0.48 : 0.4;

  return {
    backgroundColor: '#11182c',
    backgroundImage: [
      `radial-gradient(circle at 18% 15%, ${hexToRgba(p, topGlow, '#EC4899')} 0%, transparent 64%)`,
      `radial-gradient(circle at 86% 88%, ${hexToRgba(s, bottomGlow, '#6366F1')} 0%, transparent 66%)`,
      `linear-gradient(135deg, ${hexToRgba(p, diagStart, '#EC4899')} 0%, rgba(17, 24, 44, ${diagMid}) 50%, ${hexToRgba(s, diagEnd, '#6366F1')} 100%)`,
    ].join(', '),
  };
}

/**
 * Generates a full-bleed ambient two-color glassmorphic wash for the entire OshiBioModal surface
 * (no harsh header split; flows smoothly across the frosted glass modal).
 */
export function getUmaBioGlassStyle(primary?: string, secondary?: string): CSSProperties {
  const p = primary || '#EC4899';
  const s = secondary || '#6366F1';

  return {
    backgroundColor: 'rgba(11, 16, 30, 0.56)',
    backgroundImage: [
      `radial-gradient(ellipse 80% 55% at 12% 4%, ${hexToRgba(p, 0.28, '#EC4899')} 0%, transparent 68%)`,
      `radial-gradient(ellipse 75% 55% at 92% 96%, ${hexToRgba(s, 0.24, '#6366F1')} 0%, transparent 70%)`,
      `linear-gradient(135deg, ${hexToRgba(p, 0.14, '#EC4899')} 0%, rgba(11, 16, 30, 0.42) 52%, ${hexToRgba(s, 0.12, '#6366F1')} 100%)`,
    ].join(', '),
  };
}

/**
 * Subtle header wash for secondary Uma-scoped dialogs like CardActionModal.
 */
export function getUmaBioBannerStyle(primary?: string, secondary?: string): CSSProperties {
  const p = primary || '#EC4899';
  const s = secondary || '#6366F1';

  return {
    backgroundImage: `linear-gradient(120deg, ${hexToRgba(p, 0.22, '#EC4899')} 0%, rgba(15, 23, 42, 0.35) 55%, ${hexToRgba(s, 0.18, '#6366F1')} 100%)`,
  };
}
