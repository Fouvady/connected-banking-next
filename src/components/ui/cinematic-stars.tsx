'use client';

import { useEffect, useRef, useCallback } from 'react';

/* ═══════════════════════════════════════════════════════════════════
   CinematicStars — Premium deep-space background.
   
   3 parallax layers of TINY star dots (no bloom, no glow blobs).
   5-10 brighter "galaxy" points with subtle soft glow.
   Mouse-reactive parallax for depth.
   ═══════════════════════════════════════════════════════════════════ */

interface Star {
  x: number;  // 0-1 normalized
  y: number;  // 0-1 normalized
  size: number;
  brightness: number;
  twinkleSpeed: number;
  twinklePhase: number;
}

interface StarLayer {
  stars: Star[];
  parallaxFactor: number;  // 0 = static, 1 = moves with mouse
  baseAlpha: number;
}

// Generate stars for a layer
function generateStars(count: number, minSize: number, maxSize: number, maxBright: number): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random(),
      y: Math.random(),
      size: minSize + Math.random() * (maxSize - minSize),
      brightness: 0.3 + Math.random() * maxBright,
      twinkleSpeed: 0.3 + Math.random() * 1.5,
      twinklePhase: Math.random() * Math.PI * 2,
    });
  }
  return stars;
}

// Generate a few bright galaxy points
function generateGalaxies(count: number): Star[] {
  const galaxies: Star[] = [];
  for (let i = 0; i < count; i++) {
    galaxies.push({
      x: Math.random(),
      y: Math.random(),
      size: 1.5 + Math.random() * 2.0,
      brightness: 0.6 + Math.random() * 0.4,
      twinkleSpeed: 0.1 + Math.random() * 0.3,
      twinklePhase: Math.random() * Math.PI * 2,
    });
  }
  return galaxies;
}

// 3 depth layers: far (dim, many, slow parallax), mid, near (brighter, fewer, faster parallax)
const LAYERS: StarLayer[] = [
  {
    stars: generateStars(180, 0.3, 0.6, 0.3),   // Far: many tiny dim dots
    parallaxFactor: 0.008,
    baseAlpha: 0.35,
  },
  {
    stars: generateStars(60, 0.4, 0.9, 0.5),    // Mid: moderate
    parallaxFactor: 0.02,
    baseAlpha: 0.5,
  },
  {
    stars: generateStars(20, 0.6, 1.2, 0.7),    // Near: fewer, brighter
    parallaxFactor: 0.04,
    baseAlpha: 0.65,
  },
];

const GALAXIES = generateGalaxies(7);

export default function CinematicStars() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const smoothMouse = useRef({ x: 0, y: 0 });
  const sizeRef = useRef({ w: 0, h: 0 });

  // Track mouse position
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
      const { w, h } = sizeRef.current;
      if (w === 0 || h === 0) {
        raf = requestAnimationFrame(draw);
        return;
      }

      const t = (performance.now() - t0) / 1000;

      // Smooth mouse interpolation
      smoothMouse.current.x += (mouseRef.current.x - smoothMouse.current.x) * 0.03;
      smoothMouse.current.y += (mouseRef.current.y - smoothMouse.current.y) * 0.03;

      ctx.clearRect(0, 0, w, h);

      // ── Draw 3 star layers with parallax ──
      for (const layer of LAYERS) {
        const offsetX = smoothMouse.current.x * layer.parallaxFactor * w;
        const offsetY = smoothMouse.current.y * layer.parallaxFactor * h;

        for (const star of layer.stars) {
          // Twinkle
          const twinkle = 0.6 + 0.4 * Math.sin(t * star.twinkleSpeed + star.twinklePhase);
          const alpha = star.brightness * layer.baseAlpha * twinkle;

          // Position with parallax offset (wrap around)
          let sx = ((star.x * w + offsetX) % w + w) % w;
          let sy = ((star.y * h + offsetY) % h + h) % h;

          const radius = star.size * (w / 1920); // Scale with screen
          const r = Math.max(0.3, radius);

          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(220, 230, 255, ${alpha})`;
          ctx.fill();
        }
      }

      // ── Draw galaxy points with soft glow ──
      for (const g of GALAXIES) {
        const twinkle = 0.7 + 0.3 * Math.sin(t * g.twinkleSpeed + g.twinklePhase);
        const alpha = g.brightness * twinkle;
        const sx = g.x * w;
        const sy = g.y * h;
        const glowR = g.size * (w / 1920) * 4;

        // Soft radial glow (gradient)
        const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(1, glowR));
        grad.addColorStop(0, `rgba(200, 215, 255, ${alpha * 0.9})`);
        grad.addColorStop(0.15, `rgba(180, 200, 255, ${alpha * 0.4})`);
        grad.addColorStop(0.5, `rgba(160, 185, 240, ${alpha * 0.08})`);
        grad.addColorStop(1, 'rgba(160, 185, 240, 0)');

        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1, glowR), 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // Bright core dot
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.5, g.size * 0.3 * (w / 1920)), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 245, 255, ${alpha * 0.95})`;
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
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
    <canvas
      ref={canvasRef}
      className="block w-full h-full"
      style={{ background: 'transparent' }}
    />
  );
}
