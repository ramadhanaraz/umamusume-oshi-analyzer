import type { CSSProperties } from 'react';

/**
 * Color helpers for translating each Uma's official primary & secondary hex codes
 * into luminous, contrast-safe glassmorphic gradients.
 */

function parseHexRgb(hex: string | undefined, fallback = '#EC4899'): [number, number, number] {
  const raw = (hex && /^#?[0-9A-Fa-f]{6}$/.test(hex.trim()) ? hex.trim() : fallback).replace('#', '');
  return [
    parseInt(raw.slice(0, 2), 16),
    parseInt(raw.slice(2, 4), 16),
    parseInt(raw.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Computes WCAG 2.1 relative luminance (0 = black, 1 = white).
 */
export function getRelativeLuminance(hex: string | undefined, fallback = '#EC4899'): number {
  const [r, g, b] = parseHexRgb(hex, fallback).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Automatically darkens bright/pastel hex colors (e.g. #FFDEF9, #FFFFFF) while preserving hue
 * so ambient glass washes never wash out white/light text contrast.
 */
export function darkenForGlassContrast(
  hex: string | undefined,
  maxLuminance = 0.24,
  fallback = '#EC4899'
): string {
  const [r, g, b] = parseHexRgb(hex, fallback);
  const lum = getRelativeLuminance(hex, fallback);
  if (lum <= maxLuminance) return rgbToHex(r, g, b);

  // Scale RGB down proportionally (approximate gamma curve) to target maxLuminance
  const scale = Math.pow(maxLuminance / Math.max(lum, 0.001), 0.48);
  return rgbToHex(r * scale, g * scale, b * scale);
}

/**
 * Ensures accent text (e.g. Uma tagline) remains legible on dark glass
 * by lightening very dark colors while leaving bright colors crisp.
 */
export function getReadableAccentTextColor(
  secondary?: string,
  primary?: string
): string {
  const chosen = secondary && secondary.toUpperCase() !== '#FFFFFF' ? secondary : primary || '#F9A8D4';
  const [r, g, b] = parseHexRgb(chosen, '#F9A8D4');
  const lum = getRelativeLuminance(chosen, '#F9A8D4');
  if (lum >= 0.28) return rgbToHex(r, g, b);

  // Mix toward white enough to hit crisp readability on dark glass
  const mix = 0.55;
  return rgbToHex(r + (255 - r) * mix, g + (255 - g) * mix, b + (255 - b) * mix);
}

export function hexToRgba(hex: string | undefined, alpha: number, fallback = '#EC4899'): string {
  const [r, g, b] = parseHexRgb(hex, fallback);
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
 * Generates a more transparent, full-bleed ambient two-color glassmorphic wash for OshiBioModal.
 * Automatically darkens bright/pastel hex colors via luminance checks so white text & inner
 * cards always maintain strong readability.
 */
export function getUmaBioGlassStyle(primary?: string, secondary?: string): CSSProperties {
  const safePrimary = darkenForGlassContrast(primary, 0.22, '#EC4899');
  const safeSecondary = darkenForGlassContrast(secondary, 0.20, '#6366F1');

  return {
    backgroundColor: 'rgba(9, 13, 25, 0.38)',
    backgroundImage: [
      `radial-gradient(ellipse 75% 50% at 12% 4%, ${hexToRgba(safePrimary, 0.30, '#EC4899')} 0%, transparent 68%)`,
      `radial-gradient(ellipse 70% 50% at 92% 96%, ${hexToRgba(safeSecondary, 0.26, '#6366F1')} 0%, transparent 70%)`,
      `linear-gradient(135deg, ${hexToRgba(safePrimary, 0.14, '#EC4899')} 0%, rgba(9, 13, 25, 0.26) 52%, ${hexToRgba(safeSecondary, 0.12, '#6366F1')} 100%)`,
    ].join(', '),
  };
}

/**
 * Subtle contrast-safe header wash for secondary Uma-scoped dialogs like CardActionModal.
 */
export function getUmaBioBannerStyle(primary?: string, secondary?: string): CSSProperties {
  const safePrimary = darkenForGlassContrast(primary, 0.24, '#EC4899');
  const safeSecondary = darkenForGlassContrast(secondary, 0.22, '#6366F1');

  return {
    backgroundImage: `linear-gradient(120deg, ${hexToRgba(safePrimary, 0.24, '#EC4899')} 0%, rgba(15, 23, 42, 0.22) 55%, ${hexToRgba(safeSecondary, 0.20, '#6366F1')} 100%)`,
  };
}

/**
 * Luminous Tracen Daylight two-color frosted glass wash for Light Mode OshiBioModal.
 * Mirrors the translucent character-tinted glassmorphism of Dark Mode instead of washing out to solid white.
 */
export function getUmaBioLightGlassStyle(primary?: string, secondary?: string): CSSProperties {
  const p = primary || '#EC4899';
  const s = secondary || '#6366F1';

  return {
    backgroundColor: 'rgba(248, 250, 252, 0.64)',
    backgroundImage: [
      `radial-gradient(ellipse 75% 50% at 12% 4%, ${hexToRgba(p, 0.28, '#EC4899')} 0%, transparent 66%)`,
      `radial-gradient(ellipse 70% 50% at 92% 96%, ${hexToRgba(s, 0.24, '#6366F1')} 0%, transparent 68%)`,
      `linear-gradient(135deg, ${hexToRgba(p, 0.14, '#EC4899')} 0%, rgba(255, 255, 255, 0.44) 52%, ${hexToRgba(s, 0.13, '#6366F1')} 100%)`,
    ].join(', '),
  };
}

/**
 * Light Mode header wash for secondary Uma-scoped dialogs like CardActionModal.
 */
export function getUmaBioLightBannerStyle(primary?: string, secondary?: string): CSSProperties {
  const p = primary || '#EC4899';
  const s = secondary || '#6366F1';

  return {
    backgroundImage: `linear-gradient(120deg, ${hexToRgba(p, 0.20, '#EC4899')} 0%, rgba(248, 250, 252, 0.55) 55%, ${hexToRgba(s, 0.18, '#6366F1')} 100%)`,
  };
}

/**
 * Darkens very light accent colors for legible text on Tracen Daylight white cards.
 */
export function getReadableLightAccentTextColor(
  primary?: string,
  secondary?: string
): string {
  const chosen = primary && primary.toUpperCase() !== '#FFFFFF' ? primary : secondary || '#BE185D';
  return darkenForGlassContrast(chosen, 0.14, '#BE185D');
}

