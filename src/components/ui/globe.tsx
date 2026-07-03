'use client';

import { useEffect, useRef, useCallback } from 'react';
import createGlobe from 'cobe';
import type { Marker } from 'cobe';

// ── Types ────────────────────────────────────
export interface EarthMarker {
  /** [latitude, longitude] */
  location: [number, number];
  /** Human-readable label (for aria / future tooltip). */
  label?: string;
  /** Dot size (default 0.07). */
  size?: number;
  /** RGB tuple for the marker colour (default cyan-blue). */
  color?: [number, number, number];
}

interface EarthProps {
  /** Region markers to highlight on the globe. Falls back to 8 CBS markets. */
  markers?: EarthMarker[];
  /** Additional CSS classes on the wrapper div. */
  className?: string;
  /** Auto-rotation speed in radians/frame. Default 0.3. Set 0 to disable. */
  autoRotateSpeed?: number;
  /** Initial latitude for the camera. Default 20. */
  initialLat?: number;
  /** Initial longitude for the camera. Default 30. */
  initialLng?: number;
}

// ── Default CBS region markers ───────────────
const CBS_MARKERS: EarthMarker[] = [
  { location: [30.0444, 31.2357], label: 'Egypt', size: 0.09, color: [0.24, 0.71, 0.99] },
  { location: [-1.2921, 36.8219], label: 'Kenya', size: 0.09, color: [0.24, 0.71, 0.99] },
  { location: [9.0222, 38.7469], label: 'Ethiopia', size: 0.09, color: [0.24, 0.71, 0.99] },
  { location: [5.6037, -0.1870], label: 'Ghana', size: 0.09, color: [0.24, 0.71, 0.99] },
  { location: [-26.2041, 28.0473], label: 'South Africa', size: 0.09, color: [0.24, 0.71, 0.99] },
  { location: [23.5880, 58.3829], label: 'Oman', size: 0.09, color: [0.24, 0.71, 0.99] },
  { location: [24.7136, 46.6753], label: 'Saudi Arabia', size: 0.09, color: [0.24, 0.71, 0.99] },
  { location: [41.0082, 28.9784], label: 'Turkey', size: 0.09, color: [0.24, 0.71, 0.99] },
];

// ── Component ────────────────────────────────
export default function Earth({
  markers,
  className,
  autoRotateSpeed = 0.3,
  initialLat = 20,
  initialLng = 30,
}: EarthProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const phiRef = useRef(0);
  const globeRef = useRef<ReturnType<typeof createGlobe> | null>(null);

  const getSize = useCallback(() => {
    const el = containerRef.current;
    if (!el) return null;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (w === 0 || h === 0) return null;
    return { width: w, height: h };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const size = getSize();
    if (!size) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;

    // Build cobe markers
    const activeMarkers = (markers && markers.length > 0 ? markers : CBS_MARKERS);
    const cobeMarkers: Marker[] = activeMarkers.map((m) => ({
      location: m.location,
      size: m.size ?? 0.09,
      color: m.color ?? [0.24, 0.71, 0.99],
    }));

    // Responsive mapSamples — lighter on mobile
    const isMobile = size.width < 768;
    const mapSamples = isMobile ? 10000 : 18000;

    // Initial camera angles
    phiRef.current = (initialLng * Math.PI) / 180;
    const theta = (initialLat * Math.PI) / 180 - Math.PI / 2;

    // Scale the globe to fill the container nicely
    const shorterDim = Math.min(size.width, size.height);
    const scale = Math.max(0.6, Math.min(1.4, shorterDim / 500));

    const globe = createGlobe(canvas, {
      width: size.width,
      height: size.height,
      devicePixelRatio: dpr,
      phi: phiRef.current,
      theta,
      mapSamples,
      mapBrightness: 2.0,
      mapBaseBrightness: 0.3,
      baseColor: [0.02, 0.06, 0.18] as [number, number, number],
      markerColor: [0.24, 0.71, 0.99] as [number, number, number],
      glowColor: [0.12, 0.35, 0.75] as [number, number, number],
      markers: cobeMarkers,
      diffuse: 1.0,
      dark: 1,
      opacity: 1,
      scale,
    });

    globeRef.current = globe;

    // ── Animation loop ──
    let frameId: number;
    let isVisible = true;
    const container = containerRef.current;
    const observer = new IntersectionObserver(
      ([e]) => { isVisible = e.isIntersecting; },
      { threshold: 0.05 },
    );
    if (container) observer.observe(container);

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (!isVisible) return;
      if (autoRotateSpeed > 0) {
        phiRef.current += autoRotateSpeed * 0.002;
        globe.update({ phi: phiRef.current });
      }
    };
    frameId = requestAnimationFrame(animate);

    // ── Resize handler ──
    const onResize = () => {
      const s = getSize();
      if (s && globeRef.current && canvas) {
        const d = Math.min(window.devicePixelRatio || 1, 2);
        canvas.style.width = `${s.width}px`;
        canvas.style.height = `${s.height}px`;
        const dim = Math.min(s.width, s.height);
        globeRef.current.update({
          width: s.width,
          height: s.height,
          devicePixelRatio: d,
          scale: Math.max(0.6, Math.min(1.4, dim / 500)),
        });
      }
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      globe.destroy();
      globeRef.current = null;
    };
  }, [markers, autoRotateSpeed, initialLat, initialLng, getSize]);

  return (
    <div ref={containerRef} className={className}>
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
    </div>
  );
}