'use client';

import { useEffect, useRef, useCallback } from 'react';
import createGlobe, { type Marker, type Arc } from 'cobe';

// ── Types ────────────────────────────────────
export interface GlobeArcData {
  order: number;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  arcAlt?: number;
  color: string;
}

export interface GlobeConfig {
  pointSize?: number;
  globeColor?: string;
  showAtmosphere?: boolean;
  atmosphereColor?: string;
  atmosphereAltitude?: number;
  emissive?: string;
  emissiveIntensity?: number;
  shininess?: number;
  polygonColor?: string;
  ambientLight?: string;
  directionalLeftLight?: string;
  directionalTopLight?: string;
  pointLight?: string;
  arcTime?: number;
  arcLength?: number;
  rings?: number;
  maxRings?: number;
  initialPosition?: { lat: number; lng: number };
  autoRotate?: boolean;
  autoRotateSpeed?: number;
}

interface WorldProps {
  data: GlobeArcData[];
  globeConfig?: GlobeConfig;
}

// ── Helpers ──────────────────────────────────
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    parseInt(h.substring(0, 2), 16) / 255,
    parseInt(h.substring(2, 4), 16) / 255,
    parseInt(h.substring(4, 6), 16) / 255,
  ];
}

// ── Component ────────────────────────────────
export function World({ data, globeConfig: config = {} }: WorldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const phiRef = useRef(0);
  const globeRef = useRef<ReturnType<typeof createGlobe> | null>(null);

  const getCssSize = useCallback(() => {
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

    const cssSize = getCssSize();
    if (!cssSize) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Set CSS display size
    canvas.style.width = `${cssSize.width}px`;
    canvas.style.height = `${cssSize.height}px`;

    // Convert hex config colors to RGB tuples
    const globeColorRgb = hexToRgb(config.globeColor || '#062056');
    const ambientRgb = hexToRgb(config.ambientLight || '#38bdf8');

    // Build markers from arc endpoints
    const markerMap = new Map<string, Marker>();
    const addMarker = (lat: number, lng: number) => {
      const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
      if (!markerMap.has(key)) {
        markerMap.set(key, {
          location: [lat, lng],
          size: config.pointSize || 0.04,
          color: ambientRgb,
        });
      }
    };

    // Build arcs for cobe v2
    const arcs: Arc[] = data.map((arc) => {
      addMarker(arc.startLat, arc.startLng);
      addMarker(arc.endLat, arc.endLng);
      const rgb = hexToRgb(arc.color);
      return {
        from: [arc.startLat, arc.startLng] as [number, number],
        to: [arc.endLat, arc.endLng] as [number, number],
        color: rgb,
      };
    });

    const markers = Array.from(markerMap.values());

    // Initial phi/theta from initialPosition
    const initPos = config.initialPosition || { lat: 20, lng: 30 };
    phiRef.current = (initPos.lng * Math.PI) / 180;
    const theta = (initPos.lat * Math.PI) / 180 - Math.PI / 2;

    // Create the globe — pass CSS pixel dimensions, let cobe handle DPR
    const globe = createGlobe(canvas, {
      width: cssSize.width,
      height: cssSize.height,
      devicePixelRatio: dpr,
      phi: phiRef.current,
      theta: theta,
      mapSamples: 6000,
      mapBrightness: 1.2,
      baseColor: globeColorRgb,
      markerColor: ambientRgb,
      glowColor: [0.15, 0.35, 0.65],
      markers: markers,
      arcs: arcs,
      arcColor: ambientRgb,
      arcWidth: 0.6,
      arcHeight: 0.4,
      markerElevation: 0.02,
      diffuse: 1.2,
      dark: 1,
      opacity: 1,
    });

    globeRef.current = globe;

    // Animation loop
    let frameId: number;
    const autoRotate = config.autoRotate !== false;
    const speed = config.autoRotateSpeed || 0.5;

    // Pause animation when off-screen
    let isVisible = true;
    const container = containerRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => { isVisible = entry.isIntersecting; },
      { threshold: 0.05 }
    );
    if (container) observer.observe(container);

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (!isVisible) return;
      if (autoRotate) {
        phiRef.current += speed * 0.002;
        globe.update({ phi: phiRef.current });
      }
    };
    frameId = requestAnimationFrame(animate);

    // Resize handler
    const onResize = () => {
      const s = getCssSize();
      if (s && globeRef.current && canvas) {
        const d = Math.min(window.devicePixelRatio || 1, 2);
        canvas.style.width = `${s.width}px`;
        canvas.style.height = `${s.height}px`;
        globeRef.current.update({
          width: s.width,
          height: s.height,
          devicePixelRatio: d,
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
  }, [data, config, getCssSize]);

  return (
    <div ref={containerRef} className="w-full h-full">
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
    </div>
  );
}