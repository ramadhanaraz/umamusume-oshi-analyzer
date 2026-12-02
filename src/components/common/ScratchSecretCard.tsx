'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface ScratchSecretCardProps {
  index: number;
  secret: string;
  isRevealed: boolean;
  onReveal: () => void;
  primaryColor?: string;
  secondaryColor?: string;
}

/**
 * Interactive metallic/sparkle foil scratch-off card for Tracen Secrets.
 * Supports mouse & touch pointer dragging with automatic full reveal once ~45% scratched,
 * plus keyboard activation for accessibility.
 */
export const ScratchSecretCard: React.FC<ScratchSecretCardProps> = ({
  index,
  secret,
  isRevealed,
  onReveal,
  primaryColor = '#f59e0b',
  secondaryColor = '#ec4899',
}) => {
  const containerRef = useRef<HTMLLIElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const strokeCountRef = useRef(0);
  const [scratchProgress, setScratchProgress] = useState(0);

  const paintFoil = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || isRevealed) return;

    const width = Math.max(container.clientWidth || 320, 120);
    const height = Math.max(container.clientHeight || 64, 52);

    canvas.width = width;
    canvas.height = height;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    ctx.globalCompositeOperation = 'source-over';

    // Brushed metallic foil base
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#334155');
    grad.addColorStop(0.25, '#475569');
    grad.addColorStop(0.5, '#64748b');
    grad.addColorStop(0.75, '#475569');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle sheen diagonal bands
    const sheen = ctx.createLinearGradient(0, 0, width * 0.85, height);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0.14)');
    sheen.addColorStop(0.5, 'rgba(253,224,71,0.18)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.14)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);

    // Subtle Uma signature color shimmer dots / sparkles (deterministic positions)
    const sparkleCount = 26;
    for (let i = 0; i < sparkleCount; i++) {
      const seed = (index + 1) * 97 + i * 31;
      const sx = ((seed * 17) % (width - 12)) + 6;
      const sy = ((seed * 29) % (height - 10)) + 5;
      const r = (i % 3) * 0.7 + 0.8;

      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(253, 224, 71, 0.75)'
          : i % 4 === 1
          ? primaryColor
          : i % 4 === 2
          ? secondaryColor
          : 'rgba(255, 255, 255, 0.65)';
      ctx.globalAlpha = i % 4 === 1 || i % 4 === 2 ? 0.35 : 0.7;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Prompt text centered on foil
    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.font = '700 11px ui-sans-serif, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`✦ Scratch to reveal Tracen Secret #${index + 1} ✦`, width / 2, height / 2);
  }, [index, isRevealed, primaryColor, secondaryColor]);

  useEffect(() => {
    if (isRevealed) {
      setScratchProgress(100);
      return;
    }
    setScratchProgress(0);
    paintFoil();

    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      if (strokeCountRef.current === 0) {
        paintFoil();
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [isRevealed, paintFoil, secret]);

  const checkRevealProgress = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    try {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let cleared = 0;
      let sampled = 0;
      // Sample every 16th pixel for fast mobile performance
      for (let i = 3; i < imgData.length; i += 64) {
        sampled++;
        if (imgData[i] < 128) cleared++;
      }
      const pct = sampled > 0 ? Math.round((cleared / sampled) * 100) : 0;
      setScratchProgress(pct);
      if (pct >= 42) {
        onReveal();
      }
    } catch {
      // Ignore canvas readback errors in non-standard environments
    }
  }, [onReveal]);

  const getRelativePoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const scratchAt = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 30;

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // Also stamp a circle at the destination for single taps
    ctx.beginPath();
    ctx.arc(to.x, to.y, 15, 0, Math.PI * 2);
    ctx.fill();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isRevealed) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors in synthetic test events
    }
    isDrawingRef.current = true;
    const pt = getRelativePoint(e);
    lastPointRef.current = pt;
    scratchAt(pt, pt);
    strokeCountRef.current += 1;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || isRevealed) return;
    e.preventDefault();
    const pt = getRelativePoint(e);
    const prev = lastPointRef.current || pt;
    scratchAt(prev, pt);
    lastPointRef.current = pt;
    strokeCountRef.current += 1;

    if (strokeCountRef.current % 8 === 0) {
      checkRevealProgress();
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    checkRevealProgress();
  };

  return (
    <li
      ref={containerRef}
      className="relative flex items-center rounded-2xl bg-white/[0.04] light:bg-white/85 backdrop-blur-md border border-amber-400/25 light:border-amber-300/80 overflow-hidden select-none min-h-[56px]"
    >
      {/* Revealed Secret Layer (Y-axis centered) */}
      <div
        className={`w-full px-3.5 py-3 text-xs text-slate-100 light:text-slate-800 leading-relaxed flex items-center gap-3 transition-opacity duration-300 ${
          isRevealed ? 'opacity-100' : 'opacity-90'
        }`}
      >
        <span className="w-6 h-6 rounded-lg bg-amber-500/20 light:bg-amber-100 border border-amber-400/40 light:border-amber-300 text-amber-300 light:text-amber-800 text-[11px] font-black flex items-center justify-center shrink-0">
          {index + 1}
        </span>
        <span className={`leading-snug ${isRevealed ? '' : 'select-none'}`}>{secret}</span>
      </div>

      {/* Metallic Scratch-Off Foil Overlay */}
      {!isRevealed && (
        <canvas
          ref={canvasRef}
          role="button"
          tabIndex={0}
          aria-label={`Scratch or press Enter to reveal Tracen Secret ${index + 1}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onReveal();
            }
          }}
          className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none z-10 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
      )}

      {/* Subtle Progress Indicator While Scratching */}
      {!isRevealed && scratchProgress > 0 && (
        <div className="pointer-events-none absolute top-1.5 right-2 z-20 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-950/80 border border-amber-400/30 text-[9px] font-mono font-bold text-amber-300">
          <Sparkles className="w-2.5 h-2.5" />
          <span>{Math.min(Math.round((scratchProgress / 42) * 100), 99)}%</span>
        </div>
      )}
    </li>
  );
};
