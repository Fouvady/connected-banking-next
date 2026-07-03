'use client';

import { useEffect, useRef } from 'react';

// ── Types ────────────────────────────────────
export interface SparklesProps {
  /** Number of particles (desktop). Reduced automatically on smaller viewports. */
  density?: number;
  /** Additional CSS classes on the wrapper div. */
  className?: string;
  /** Hex colour for the particles. Default `#ffffff`. */
  color?: string;
  /** Minimum particle radius in px. Default 0.4. */
  minSize?: number;
  /** Maximum particle radius in px. Default 1.8. */
  maxSize?: number;
}

// ── Helpers ──────────────────────────────────
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16),
  ];
}

/** Return a density multiplier based on viewport width */
function densityMultiplier(w: number): number {
  if (w < 640) return 0.25;
  if (w < 1024) return 0.5;
  return 1;
}

// ── Component ────────────────────────────────
export function Sparkles({
  density = 800,
  className,
  color = '#ffffff',
  minSize = 0.4,
  maxSize = 1.8,
}: SparklesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = container.clientWidth;
    let h = container.clientHeight;
    if (w === 0 || h === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const applySize = () => {
      w = container.clientWidth;
      h = container.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    applySize();

    // Responsive particle count
    const count = Math.floor(density * densityMultiplier(w));
    const [r, g, b] = hexToRgb(color);

    // Create particles
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      radius: Math.random() * (maxSize - minSize) + minSize,
      baseOpacity: Math.random() * 0.4 + 0.2,
      speed: Math.random() * 0.015 + 0.004,
      offset: Math.random() * Math.PI * 2,
    }));

    // Pause when off-screen
    let visible = true;
    const observer = new IntersectionObserver(
      ([e]) => { visible = e.isIntersecting; },
      { threshold: 0.05 },
    );
    observer.observe(container);

    let frameId: number;
    const draw = (t: number) => {
      frameId = requestAnimationFrame(draw);
      if (!visible) return;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const opacity =
          p.baseOpacity + Math.sin(t * p.speed + p.offset) * 0.25;
        if (opacity <= 0.02) continue; // skip invisible

        ctx.globalAlpha = Math.min(1, opacity);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    frameId = requestAnimationFrame(draw);

    const onResize = () => {
      applySize();
      // Re-scatter particles to new dimensions
      for (const p of particles) {
        p.x = Math.random() * w;
        p.y = Math.random() * h;
      }
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [density, color, minSize, maxSize]);

  return (
    <div ref={containerRef} className={className}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}