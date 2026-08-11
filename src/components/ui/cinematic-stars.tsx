'use client';

import { useEffect, useRef, useCallback } from 'react';

/* ═══════════════════════════════════════════════════════════════════
   CinematicStars — Ultra-refined deep-space background.

   3 parallax layers of extremely subtle tiny star dots.
   NO glow blobs. NO galaxy points. NO bright streaks.
   Varied blue-white color temperature.
   Mouse-reactive parallax for depth — barely perceptible.
   Pauses rAF when off-screen (IntersectionObserver).
   ═══════════════════════════════════════════════════════════════════ */

interface Star {
  x: number;
  y: number;
  size: number;
  brightness: number;
  twinkleSpeed: number;
  twinklePhase: number;
  // Color temperature: 0 = cool blue, 1 = warm white
  temperature: number;
}

interface StarLayer {
  stars: Star[];
  parallaxFactor: number;
  baseAlpha: number;
}

function generateStars(
  count: number,
  minSize: number,
  maxSize: number,
  maxBright: number,
): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random(),
      y: Math.random(),
      size: minSize + Math.random() * (maxSize - minSize),
      brightness: 0.15 + Math.random() * maxBright,
      twinkleSpeed: 0.2 + Math.random() * 0.8,
      twinklePhase: Math.random() * Math.PI * 2,
      temperature: Math.random(),
    });
  }
  return stars;
}

// 3 depth layers — extremely sparse, cinematic
// Far: many tiny dim dots, Mid: moderate, Near: fewer brighter
const LAYERS: StarLayer[] = [
  {
    stars: generateStars(55, 0.25, 0.5, 0.22),
    parallaxFactor: 0.004,
    baseAlpha: 0.30,
  },
  {
    stars: generateStars(18, 0.35, 0.7, 0.35),
    parallaxFactor: 0.012,
    baseAlpha: 0.40,
  },
  {
    stars: generateStars(6, 0.5, 0.9, 0.50),
    parallaxFactor: 0.025,
    baseAlpha: 0.50,
  },
];

export default function CinematicStars() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const smoothMouse = useRef({ x: 0, y: 0 });
  const sizeRef = useRef({ w: 0, h: 0 });
  const visibleRef = useRef(true);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    mouseRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // ── IntersectionObserver: pause drawing when off-screen ──
    const wrapper = wrapperRef.current;
    if (wrapper) {
      const io = new IntersectionObserver(
        ([entry]) => { visibleRef.current = entry.isIntersecting; },
        { threshold: 0 },
      );
      io.observe(wrapper);
      // Cleanup handled below via roDisconnect
    }

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      const pw = Math.floor(w * dpr);
      const ph = Math.floor(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
        sizeRef.current = { w: pw, h: ph };
      }
    };

    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize, { passive: true });
    resize();

    let raf = 0;
    const t0 = performance.now();

    const draw = () => {
      raf = requestAnimationFrame(draw);

      // Skip draw entirely when off-screen — saves canvas 2D work
      if (!visibleRef.current) return;

      const { w, h } = sizeRef.current;
      if (w === 0 || h === 0) return;

      const t = (performance.now() - t0) / 1000;

      // Smooth mouse interpolation — very slow, cinematic
      smoothMouse.current.x += (mouseRef.current.x - smoothMouse.current.x) * 0.015;
      smoothMouse.current.y += (mouseRef.current.y - smoothMouse.current.y) * 0.015;

      ctx.clearRect(0, 0, w, h);

      for (const layer of LAYERS) {
        const offsetX = smoothMouse.current.x * layer.parallaxFactor * w;
        const offsetY = smoothMouse.current.y * layer.parallaxFactor * h;

        for (const star of layer.stars) {
          // Very subtle twinkle — slow, barely perceptible
          const twinkle = 0.7 + 0.3 * Math.sin(t * star.twinkleSpeed + star.twinklePhase);
          const alpha = star.brightness * layer.baseAlpha * twinkle;

          // Position with parallax offset (wrap around)
          const sx = ((star.x * w + offsetX) % w + w) % w;
          const sy = ((star.y * h + offsetY) % h + h) % h;

          const radius = star.size * (w / 1920);
          const r = Math.max(0.2, radius);

          // Color temperature variation: cool blue → warm white
          const temp = star.temperature;
          const cr = Math.round(195 + temp * 45);
          const cg = Math.round(210 + temp * 35);
          const cb = Math.round(245 - temp * 15);

          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha})`;
          ctx.fill();
        }
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [handleMouseMove]);

  return (
    <div ref={wrapperRef} className="block w-full h-full">
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
        style={{ background: 'transparent' }}
      />
    </div>
  );
}
