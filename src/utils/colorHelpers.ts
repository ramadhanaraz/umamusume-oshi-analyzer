import type { CSSProperties } from 'react';

/**
 * Color helpers for translating each Uma's official primary & secondary hex codes
 * into soft, translucent glassmorphic gradients without harsh saturation.
 */

export function hexToRgba(hex: string | undefined, alpha: number, fallback = '#EC4899'): string {
  const raw = (hex && /^#?[0-9A-Fa-f]{6}$/.test(hex.trim()) ? hex.trim() : fallback).replace('#', '');
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generates a cohesive, subtle two-color gradient + radial glow backdrop
 * tailored to an Uma's primary & secondary theme colors for portrait containers.
 */
export function getUmaPortraitBackdropStyle(
  primary?: string,
  secondary?: string,
  intensity: 'subtle' | 'rich' = 'subtle'
): CSSProperties {
  const p = primary || '#EC4899';
  const s = secondary || '#6366F1';

  const pAlpha = intensity === 'rich' ? 0.42 : 0.34;
  const sAlpha = intensity === 'rich' ? 0.36 : 0.28;
  const diagP = intensity === 'rich' ? 0.24 : 0.18;
  const diagS = intensity === 'rich' ? 0.2 : 0.15;

  return {
    backgroundColor: '#0b1120',
    backgroundImage: [
      `radial-gradient(circle at 18% 18%, ${hexToRgba(p, pAlpha, '#EC4899')} 0%, transparent 62%)`,
      `radial-gradient(circle at 86% 84%, ${hexToRgba(s, sAlpha, '#6366F1')} 0%, transparent 64%)`,
      `linear-gradient(135deg, ${hexToRgba(p, diagP, '#EC4899')} 0%, rgba(11, 17, 32, 0.72) 52%, ${hexToRgba(s, diagS, '#6366F1')} 100%)`,
    ].join(', '),
  };
}

/**
 * Generates a soft, toned-down two-color glassmorphic header banner for OshiBioModal.
 */
export function getUmaBioBannerStyle(primary?: string, secondary?: string): CSSProperties {
  const p = primary || '#EC4899';
  const s = secondary || '#6366F1';

  return {
    backgroundColor: '#0d1426',
    backgroundImage: [
      `radial-gradient(ellipse 70% 120% at 15% 0%, ${hexToRgba(p, 0.44, '#EC4899')} 0%, transparent 68%)`,
      `radial-gradient(ellipse 70% 120% at 88% 0%, ${hexToRgba(s, 0.34, '#6366F1')} 0%, transparent 68%)`,
      `linear-gradient(125deg, ${hexToRgba(p, 0.22, '#EC4899')} 0%, rgba(13, 20, 38, 0.55) 52%, ${hexToRgba(s, 0.18, '#6366F1')} 100%)`,
    ].join(', '),
  };
}
