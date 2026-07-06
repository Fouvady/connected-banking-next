'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import * as THREE from 'three';
import { MapPin } from 'lucide-react';

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

export interface GlobeLocation {
  slug: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
}

export interface GlobeConnection {
  from: string;
  to: string;
}

export interface EarthGlobeProps {
  className?: string;
  highlightedRegion?: string | null;
  onRegionHover?: (slug: string) => void;
  onRegionLeave?: () => void;
}

/* ═══════════════════════════════════════════════════════════════
   DATA — 8 CBS markets + connections + camera keyframes
   ═══════════════════════════════════════════════════════════════ */

export const CBS_LOCATIONS: GlobeLocation[] = [
  { slug: 'egypt', name: 'Cairo', country: 'Egypt', lat: 30.0444, lng: 31.2357 },
  { slug: 'kenya', name: 'Nairobi', country: 'Kenya', lat: -1.2921, lng: 36.8219 },
  { slug: 'ethiopia', name: 'Addis Ababa', country: 'Ethiopia', lat: 9.0222, lng: 38.7469 },
  { slug: 'ghana', name: 'Accra', country: 'Ghana', lat: 5.6037, lng: -0.1870 },
  { slug: 'johannesburg', name: 'Johannesburg', country: 'South Africa', lat: -26.2041, lng: 28.0473 },
  { slug: 'oman', name: 'Muscat', country: 'Oman', lat: 23.5880, lng: 58.3829 },
  { slug: 'riyadh', name: 'Riyadh', country: 'Saudi Arabia', lat: 24.7136, lng: 46.6753 },
  { slug: 'turkey', name: 'Istanbul', country: 'Turkey', lat: 41.0082, lng: 28.9784 },
];

const CONNECTIONS: GlobeConnection[] = [
  { from: 'egypt', to: 'riyadh' },
  { from: 'egypt', to: 'kenya' },
  { from: 'egypt', to: 'ethiopia' },
  { from: 'egypt', to: 'ghana' },
  { from: 'egypt', to: 'turkey' },
  { from: 'kenya', to: 'ethiopia' },
  { from: 'kenya', to: 'johannesburg' },
  { from: 'kenya', to: 'oman' },
  { from: 'ghana', to: 'johannesburg' },
  { from: 'turkey', to: 'riyadh' },
  { from: 'oman', to: 'riyadh' },
];

interface CameraKeyframe {
  lat: number;
  lng: number;
  hold: number; // seconds to pause
}

const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  { lat: 5, lng: 22, hold: 5 },    // Africa overview
  { lat: 26, lng: 30, hold: 4 },    // Egypt
  { lat: 24, lng: 46, hold: 4 },    // Saudi Arabia
  { lat: 38, lng: 30, hold: 4 },    // Turkey
];

const TRANSITION_DURATION = 3;       // seconds between keyframes
const AUTO_RESUME_DELAY = 4;        // seconds of inactivity before auto-rotation resumes
const GLOBE_RADIUS = 2;
const CAMERA_DISTANCE = 7.0;

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */

/** Convert lat/lng to 3D position matching Three.js SphereGeometry UV mapping. */
function latLngToVec3(lat: number, lng: number, r: number): THREE.Vector3 {
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  return new THREE.Vector3(
    r * Math.cos(lngRad) * Math.cos(latRad),
    r * Math.sin(latRad),
    -r * Math.sin(lngRad) * Math.cos(latRad),
  );
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function getBySlug(slug: string): GlobeLocation | undefined {
  return CBS_LOCATIONS.find((l) => l.slug === slug);
}

/* ═══════════════════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function EarthGlobe({
  className,
  highlightedRegion,
  onRegionHover,
  onRegionLeave,
}: EarthGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeLabel, setActiveLabel] = useState<{
    slug: string;
    name: string;
    country: string;
    x: number;
    y: number;
  } | null>(null);

  // ── Refs ────────────────────────────────────────────────
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const markerMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const pulseRingsRef = useRef<Map<string, THREE.Mesh[]>>(new Map());
  const spritesRef = useRef<Map<string, THREE.Sprite>>(new Map());
  const arcMaterialsRef = useRef<
    { mat: THREE.ShaderMaterial; from: string; to: string }[]
  >([]);
  const starMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const atmosMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const earthMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const frameIdRef = useRef(0);

  // ── Camera / drag state ─────────────────────────────────
  const cam = useRef({
    lat: 5,
    lng: 22,
    // Auto-rotation state
    kfIndex: 0,
    kfElapsed: 0,
    kfTransitioning: false,
    kfTransElapsed: 0,
    kfFrom: { lat: 0, lng: 0 },
    kfTo: { lat: 0, lng: 0 },
    // Drag + inertia
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartLat: 0,
    dragStartLng: 0,
    velocityX: 0,
    velocityY: 0,
    prevPointerX: 0,
    prevPointerY: 0,
    prevPointerTime: 0,
    lastInteractionTime: 0,
    // Blend: 0 = manual, 1 = auto
    autoBlend: 1,
    // Highlight
    highlightLat: 0,
    highlightLng: 0,
    highlightBlend: 0,
  });

  // ── Main setup effect ────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;

    /* ──────────── Renderer ──────────── */
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    /* ──────────── Scene ──────────── */
    const scene = new THREE.Scene();

    /* ──────────── Camera ──────────── */
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 200);
    cameraRef.current = camera;

    /* ──────────── Lighting ──────────── */
    const sunDir = new THREE.Vector3(0.6, 0.3, 0.7).normalize();

    const ambientLight = new THREE.AmbientLight(0x112244, 0.35);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0x88aadd, 0.8);
    sunLight.position.copy(sunDir.clone().multiplyScalar(10));
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x3366bb, 1.0);
    rimLight.position.set(-4, -2, -5);
    scene.add(rimLight);

    /* ──────────── Star Field ──────────── */
    const STAR_COUNT = 600;
    const starPositions = new Float32Array(STAR_COUNT * 3);
    const starSizes = new Float32Array(STAR_COUNT);
    for (let i = 0; i < STAR_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 30 + Math.random() * 20;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);
      starSizes[i] = 0.3 + Math.random() * 1.0;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));

    const starMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: renderer.getPixelRatio() },
      },
      vertexShader: `
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vOpacity;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = aSize * uPixelRatio * (150.0 / -mvPos.z);
          float twinkle = sin(uTime * 1.5 + position.x * 8.0 + position.y * 5.0) * 0.3 + 0.7;
          vOpacity = twinkle * 0.5;
        }
      `,
      fragmentShader: `
        varying float vOpacity;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float alpha = smoothstep(0.5, 0.05, d) * vOpacity;
          gl_FragColor = vec4(0.75, 0.82, 1.0, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(starGeo, starMat));
    starMaterialRef.current = starMat;

    /* ──────────── Nebula haze (subtle background sprites) ──────────── */
    const nebCanvas = document.createElement('canvas');
    nebCanvas.width = 128;
    nebCanvas.height = 128;
    const nebCtx = nebCanvas.getContext('2d')!;
    const nebGrad = nebCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    nebGrad.addColorStop(0, 'rgba(15,45,110,0.18)');
    nebGrad.addColorStop(0.5, 'rgba(8,25,70,0.06)');
    nebGrad.addColorStop(1, 'rgba(0,0,0,0)');
    nebCtx.fillStyle = nebGrad;
    nebCtx.fillRect(0, 0, 128, 128);
    const nebTex = new THREE.CanvasTexture(nebCanvas);
    const nebPositions = [
      [-8, 3, -18],
      [10, -4, -22],
      [0, 8, -20],
    ];
    for (const [nx, ny, nz] of nebPositions) {
      const nebSpriteMat = new THREE.SpriteMaterial({
        map: nebTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.4,
      });
      const neb = new THREE.Sprite(nebSpriteMat);
      neb.position.set(nx, ny, nz);
      neb.scale.set(18, 18, 1);
      scene.add(neb);
    }

    /* ──────────── Earth Sphere ──────────── */
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 80, 80);
    const earthMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: null as THREE.Texture | null },
        uSunDir: { value: sunDir },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uSunDir;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;

        void main() {
          vec4 tex = texture2D(uMap, vUv);
          vec3 n = normalize(vNormal);
          vec3 viewDir = normalize(-vViewPos);

          // Sun lighting
          float NdotL = dot(n, uSunDir);
          float diffuse = max(0.0, NdotL);
          float wrap = max(0.0, (NdotL + 0.25) / 1.25);

          // Land / ocean detection
          float blue = tex.b;
          float green = tex.g;
          float red = tex.r;
          float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
          float oceanMix = smoothstep(0.15, 0.40, blue - max(red, green) * 0.55);
          oceanMix *= smoothstep(0.04, 0.09, lum);

          // Ocean: near-black with blue hint
          vec3 oceanCol = vec3(0.003, 0.008, 0.025);
          // Land: very dark blue-gray
          vec3 landCol = vec3(0.012, 0.035, 0.09);

          vec3 surface = mix(landCol, oceanCol, oceanMix);

          // Apply diffuse + wrap ambient (darker, cooler)
          vec3 lit = surface * (0.08 + wrap * 0.55);

          // Specular on water (Blinn-Phong)
          vec3 halfDir = normalize(uSunDir + viewDir);
          float spec = pow(max(0.0, dot(n, halfDir)), 80.0);
          lit += vec3(0.10, 0.25, 0.55) * spec * oceanMix * 0.6;

          // Rim / Fresnel atmosphere (stronger, more vivid)
          float fresnel = 1.0 - max(0.0, dot(viewDir, n));
          fresnel = pow(fresnel, 2.8);
          lit += vec3(0.10, 0.35, 0.85) * fresnel * 0.7;

          // Night-side darkening
          float nightFade = smoothstep(-0.05, 0.25, NdotL);
          lit *= (0.06 + 0.94 * nightFade);

          gl_FragColor = vec4(lit, 1.0);
        }
      `,
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earth);
    earthMatRef.current = earthMat;

    // Load Earth texture
    const texLoader = new THREE.TextureLoader();
    texLoader.crossOrigin = 'anonymous';
    texLoader.load(
      'https://unpkg.com/three-globe@2.31.1/example/img/earth-blue-marble.jpg',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        earthMat.uniforms.uMap.value = tex;
      },
      undefined,
      () => { /* texture failed — shader renders deep navy fallback */ },
    );

    /* ──────────── Atmosphere Glow ──────────── */
    const atmosGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.15, 64, 64);
    const atmosMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uCamPos;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 vd = normalize(uCamPos - vWorldPos);
          float f = 1.0 - max(0.0, dot(vd, vWorldNormal));
          f = pow(f, 2.5);
          vec3 col = mix(vec3(0.08, 0.28, 0.75), vec3(0.22, 0.58, 1.0), f);
          gl_FragColor = vec4(col, f * 0.6);
        }
      `,
      uniforms: { uCamPos: { value: camera.position } },
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(atmosGeo, atmosMat));
    atmosMatRef.current = atmosMat;

    /* ──────────── Inner Holographic Glow (front-face Fresnel) ──────────── */
    const innerGlowGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.008, 64, 64);
    const innerGlowMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(-vViewPos);
          float f = 1.0 - max(0.0, dot(viewDir, vNormal));
          f = pow(f, 3.5);
          vec3 col = mix(vec3(0.06, 0.18, 0.55), vec3(0.15, 0.45, 1.0), f);
          gl_FragColor = vec4(col, f * 0.35);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Mesh(innerGlowGeo, innerGlowMat));

    /* ──────────── Surface Flowing Particles ──────────── */
    const SURF_COUNT = 1500;
    const surfPos = new Float32Array(SURF_COUNT * 3);
    const surfSz = new Float32Array(SURF_COUNT);
    const surfPh = new Float32Array(SURF_COUNT);
    const surfSp = new Float32Array(SURF_COUNT);
    for (let i = 0; i < SURF_COUNT; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const r = GLOBE_RADIUS * 1.004;
      surfPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      surfPos[i * 3 + 1] = r * Math.cos(ph);
      surfPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      surfSz[i] = 0.3 + Math.random() * 1.2;
      surfPh[i] = Math.random() * Math.PI * 2;
      surfSp[i] = 0.15 + Math.random() * 0.6;
    }
    const surfGeo = new THREE.BufferGeometry();
    surfGeo.setAttribute('position', new THREE.BufferAttribute(surfPos, 3));
    surfGeo.setAttribute('aSize', new THREE.BufferAttribute(surfSz, 1));
    surfGeo.setAttribute('aPhase', new THREE.BufferAttribute(surfPh, 1));
    surfGeo.setAttribute('aSpeed', new THREE.BufferAttribute(surfSp, 1));
    const surfMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: renderer.getPixelRatio() },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        attribute float aSpeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = aSize * uPixelRatio * (80.0 / -mvPos.z);
          float pulse = sin(uTime * aSpeed + aPhase) * 0.5 + 0.5;
          pulse = pow(pulse, 4.0);
          vAlpha = pulse * 0.35;
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.0, d) * vAlpha;
          gl_FragColor = vec4(0.35, 0.65, 1.0, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(surfGeo, surfMat));

    /* ──────────── Markers ──────────── */
    const markersGroup = new THREE.Group();
    scene.add(markersGroup);

    const markerGeo = new THREE.SphereGeometry(0.035, 12, 12);
    const pulseGeo = new THREE.RingGeometry(0.045, 0.07, 32);
    const markerMeshes = new Map<string, THREE.Mesh>();
    const pulseRings = new Map<string, THREE.Mesh[]>();
    const spriteMap = new Map<string, THREE.Sprite>();

    // Glow sprite texture
    const sprCanvas = document.createElement('canvas');
    sprCanvas.width = 64;
    sprCanvas.height = 64;
    const sprCtx = sprCanvas.getContext('2d')!;
    const sprGrad = sprCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    sprGrad.addColorStop(0, 'rgba(120,210,255,1)');
    sprGrad.addColorStop(0.15, 'rgba(70,180,255,0.85)');
    sprGrad.addColorStop(0.4, 'rgba(40,120,255,0.25)');
    sprGrad.addColorStop(1, 'rgba(20,60,255,0)');
    sprCtx.fillStyle = sprGrad;
    sprCtx.fillRect(0, 0, 64, 64);
    const sprTex = new THREE.CanvasTexture(sprCanvas);

    for (const loc of CBS_LOCATIONS) {
      const pos = latLngToVec3(loc.lat, loc.lng, GLOBE_RADIUS * 1.008);

      // Bright dot
      const dotMat = new THREE.MeshBasicMaterial({
        color: 0x88ddff,
        depthWrite: false,
        transparent: true,
        opacity: 0,
      });
      const dot = new THREE.Mesh(markerGeo, dotMat);
      dot.position.copy(pos);
      dot.userData = { slug: loc.slug };
      dot.scale.setScalar(0);
      markersGroup.add(dot);
      markerMeshes.set(loc.slug, dot);

      // Glow sprite
      const spMat = new THREE.SpriteMaterial({
        map: sprTex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        opacity: 0,
      });
      const sp = new THREE.Sprite(spMat);
      sp.position.copy(pos.clone().multiplyScalar(1.018));
      sp.scale.set(0.25, 0.25, 1);
      markersGroup.add(sp);
      spriteMap.set(loc.slug, sp);

      // Pulse rings (2 staggered)
      const rings: THREE.Mesh[] = [];
      for (let j = 0; j < 2; j++) {
        const rMat = new THREE.MeshBasicMaterial({
          color: 0x44aaff,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(pulseGeo, rMat);
        ring.position.copy(pos);
        ring.lookAt(pos.clone().multiplyScalar(2));
        markersGroup.add(ring);
        rings.push(ring);
      }
      pulseRings.set(loc.slug, rings);
    }

    markerMeshesRef.current = markerMeshes;
    pulseRingsRef.current = pulseRings;
    spritesRef.current = spriteMap;

    /* ──────────── Arc Connections ──────────── */
    const arcsGroup = new THREE.Group();
    scene.add(arcsGroup);
    const arcEntries: { mat: THREE.ShaderMaterial; from: string; to: string }[] = [];

    for (const conn of CONNECTIONS) {
      const fLoc = getBySlug(conn.from);
      const tLoc = getBySlug(conn.to);
      if (!fLoc || !tLoc) continue;

      const start = latLngToVec3(fLoc.lat, fLoc.lng, GLOBE_RADIUS * 1.003);
      const end = latLngToVec3(tLoc.lat, tLoc.lng, GLOBE_RADIUS * 1.003);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      const dist = start.distanceTo(end);
      mid.normalize().multiplyScalar(GLOBE_RADIUS + dist * 0.3);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const numPts = 80;
      const pts = curve.getPoints(numPts);
      const positions = new Float32Array((numPts + 1) * 3);
      const progresses = new Float32Array(numPts + 1);
      for (let i = 0; i <= numPts; i++) {
        positions[i * 3] = pts[i].x;
        positions[i * 3 + 1] = pts[i].y;
        positions[i * 3 + 2] = pts[i].z;
        progresses[i] = i / numPts;
      }

      const arcGeo = new THREE.BufferGeometry();
      arcGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      arcGeo.setAttribute('aProgress', new THREE.BufferAttribute(progresses, 1));

      const arcMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBaseOpacity: { value: 0 },
          uHighlight: { value: 0 },
        },
        vertexShader: `
          attribute float aProgress;
          varying float vProgress;
          void main() {
            vProgress = aProgress;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uBaseOpacity;
          uniform float uHighlight;
          varying float vProgress;
          void main() {
            float pulse = fract(vProgress * 2.0 - uTime * 0.25);
            float glow = smoothstep(0.0, 0.12, pulse) * smoothstep(0.35, 0.12, pulse);
            float alpha = uBaseOpacity * (0.2 + glow * 0.8) + uHighlight * glow * 0.6;
            vec3 col = mix(vec3(0.25, 0.55, 1.0), vec3(0.5, 0.8, 1.0), uHighlight);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const arc = new THREE.Line(arcGeo, arcMat);
      arcsGroup.add(arc);
      arcEntries.push({ mat: arcMat, from: conn.from, to: conn.to });
    }
    arcMaterialsRef.current = arcEntries;

    /* ──────────── Raycaster ──────────── */
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    /* ──────────── Visibility Observer ──────────── */
    let isVisible = true;
    let revealStartTime = -1;

    const observer = new IntersectionObserver(
      ([e]) => {
        isVisible = e.isIntersecting;
        if (isVisible && revealStartTime < 0) revealStartTime = performance.now();
      },
      { threshold: 0.02 },
    );
    observer.observe(container);

    // Start reveal immediately if already visible
    if (isVisible) revealStartTime = performance.now();

    /* ═══════════════════════════════════════════════════════════
       ANIMATION LOOP
       ═══════════════════════════════════════════════════════════ */
    let prevTime = performance.now();

    const animate = () => {
      frameIdRef.current = requestAnimationFrame(animate);
      if (!isVisible) return;

      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.1);
      prevTime = now;
      const c = cam.current;
      const time = now / 1000;

      /* ── 1. Camera keyframe auto-rotation ── */
      let autoLat = CAMERA_KEYFRAMES[0].lat;
      let autoLng = CAMERA_KEYFRAMES[0].lng;

      if (!c.isDragging) {
        c.kfElapsed += dt;
        const kf = CAMERA_KEYFRAMES[c.kfIndex];

        if (c.kfElapsed >= kf.hold && !c.kfTransitioning) {
          c.kfTransitioning = true;
          c.kfTransElapsed = 0;
          c.kfFrom = { lat: kf.lat, lng: kf.lng };
          const nextIdx = (c.kfIndex + 1) % CAMERA_KEYFRAMES.length;
          c.kfTo = { lat: CAMERA_KEYFRAMES[nextIdx].lat, lng: CAMERA_KEYFRAMES[nextIdx].lng };
        }

        if (c.kfTransitioning) {
          c.kfTransElapsed += dt;
          const t = smoothstep(Math.min(1, c.kfTransElapsed / TRANSITION_DURATION));
          autoLat = c.kfFrom.lat + (c.kfTo.lat - c.kfFrom.lat) * t;
          autoLng = c.kfFrom.lng + (c.kfTo.lng - c.kfFrom.lng) * t;
          if (t >= 1) {
            c.kfTransitioning = false;
            c.kfElapsed = 0;
            c.kfIndex = (c.kfIndex + 1) % CAMERA_KEYFRAMES.length;
          }
        } else {
          autoLat = kf.lat;
          autoLng = kf.lng;
        }
      }

      /* ── 2. Highlight override ── */
      if (highlightedRegion) {
        c.highlightBlend = Math.min(1, c.highlightBlend + dt * 3);
      } else {
        c.highlightBlend = Math.max(0, c.highlightBlend - dt * 2);
      }

      /* ── 3. Inertia + auto-resume blend ── */
      const hasInertia = Math.abs(c.velocityX) > 0.3 || Math.abs(c.velocityY) > 0.3;

      if (c.isDragging) {
        c.autoBlend = 0;
        c.lastInteractionTime = now;
      } else if (hasInertia) {
        c.lat = Math.max(-50, Math.min(65, c.lat + c.velocityY * dt));
        c.lng = c.lng + c.velocityX * dt;
        c.velocityX *= Math.pow(0.03, dt);
        c.velocityY *= Math.pow(0.03, dt);
        c.autoBlend = 0;
        c.lastInteractionTime = now;
      } else {
        const idle = (now - c.lastInteractionTime) / 1000;
        if (idle > AUTO_RESUME_DELAY) {
          c.autoBlend = Math.min(1, c.autoBlend + dt * 0.6);
        }
      }

      /* ── 4. Compute final camera lat/lng ── */
      const hLat = c.highlightBlend * c.highlightLat + (1 - c.highlightBlend) * autoLat;
      const hLng = c.highlightBlend * c.highlightLng + (1 - c.highlightBlend) * autoLng;
      const finalLat = c.autoBlend * hLat + (1 - c.autoBlend) * c.lat;
      const finalLng = c.autoBlend * hLng + (1 - c.autoBlend) * c.lng;

      const targetPos = latLngToVec3(finalLat, finalLng, CAMERA_DISTANCE);
      const lerpF = 1 - Math.pow(0.02, dt);
      const currentPos = new THREE.Vector3().copy(camera.position).normalize().multiplyScalar(CAMERA_DISTANCE);
      currentPos.lerp(targetPos, lerpF);
      camera.position.copy(currentPos);
      camera.lookAt(0, 0, 0);
      atmosMat.uniforms.uCamPos.value.copy(camera.position);

      /* ── 5. Stars + surface particles ── */
      starMat.uniforms.uTime.value = time;
      surfMat.uniforms.uTime.value = time;

      /* ── 6. Entrance animation (staged reveal) ── */
      if (revealStartTime >= 0) {
        const age = (now - revealStartTime) / 1000;

        // Markers: appear 0.6s after visible, staggered
        for (let i = 0; i < CBS_LOCATIONS.length; i++) {
          const loc = CBS_LOCATIONS[i];
          const mStart = 0.6 + i * 0.12;
          const mEnd = mStart + 0.5;
          const mT = smoothstep((age - mStart) / (mEnd - mStart));

          const dot = markerMeshes.get(loc.slug);
          if (dot) {
            dot.scale.setScalar(mT);
            (dot.material as THREE.MeshBasicMaterial).opacity = mT;
          }
          const sp = spriteMap.get(loc.slug);
          if (sp) (sp.material as THREE.SpriteMaterial).opacity = mT * 0.6;
        }

        // Arcs: appear after all markers
        const arcStart = 0.6 + CBS_LOCATIONS.length * 0.12 + 0.3;
        for (let i = 0; i < arcEntries.length; i++) {
          const aStart = arcStart + i * 0.1;
          const aEnd = aStart + 0.6;
          const aT = smoothstep((age - aStart) / (aEnd - aStart));
          arcEntries[i].mat.uniforms.uBaseOpacity.value = aT * 0.4;
        }
      }

      /* ── 7. Marker pulse animation ── */
      for (const loc of CBS_LOCATIONS) {
        const isHL =
          highlightedRegion === loc.slug ||
          (activeLabel && activeLabel.slug === loc.slug);

        // Pulse rings
        const rings = pulseRings.get(loc.slug);
        if (rings) {
          const bScale = isHL ? 1.8 : 1;
          const bOp = isHL ? 0.65 : 0.4;
          for (let j = 0; j < rings.length; j++) {
            const ring = rings[j];
            const phase = (time * 0.6 + j * 0.5) % 1;
            ring.scale.set(bScale * (1 + phase * 1.8), bScale * (1 + phase * 1.8), 1);
            (ring.material as THREE.MeshBasicMaterial).opacity =
              bOp * (1 - phase);
          }
        }

        // Dot highlight
        const dot = markerMeshes.get(loc.slug);
        if (dot && revealStartTime >= 0) {
          const age = (now - revealStartTime) / 1000;
          const mEnd = 0.6 + CBS_LOCATIONS.indexOf(loc) * 0.12 + 0.5;
          if (age > mEnd) {
            const mat = dot.material as THREE.MeshBasicMaterial;
            mat.color.set(isHL ? 0xaaeeff : 0x88ddff);
            dot.scale.setScalar(isHL ? 1.8 : 1);
          }
        }

        // Sprite highlight
        const sp = spriteMap.get(loc.slug);
        if (sp) {
          const sz = isHL ? 0.45 : 0.25;
          sp.scale.set(sz, sz, 1);
          if (revealStartTime >= 0) {
            const age = (now - revealStartTime) / 1000;
            const mEnd = 0.6 + CBS_LOCATIONS.indexOf(loc) * 0.12 + 0.5;
            if (age > mEnd) {
              (sp.material as THREE.SpriteMaterial).opacity = isHL ? 1 : 0.6;
            }
          }
        }
      }

      /* ── 8. Arc highlight + time update ── */
      for (const entry of arcEntries) {
        const isHL =
          highlightedRegion === entry.from || highlightedRegion === entry.to;
        entry.mat.uniforms.uHighlight.value += ((isHL ? 1 : 0) - entry.mat.uniforms.uHighlight.value) * dt * 4;
        entry.mat.uniforms.uTime.value = time;
      }

      /* ── 9. Render ── */
      renderer.render(scene, camera);
    };

    frameIdRef.current = requestAnimationFrame(animate);

    /* ──────────── Event Handlers ──────────── */
    const onPointerDown = (e: PointerEvent) => {
      const c = cam.current;
      c.isDragging = true;
      c.dragStartX = e.clientX;
      c.dragStartY = e.clientY;
      c.dragStartLat = c.lat;
      c.dragStartLng = c.lng;
      c.velocityX = 0;
      c.velocityY = 0;
      c.prevPointerX = e.clientX;
      c.prevPointerY = e.clientY;
      c.prevPointerTime = performance.now();
      c.lastInteractionTime = performance.now();
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      // Raycaster hover (always active)
      const cc = cam.current;
      if (!cc.isDragging) {
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(Array.from(markerMeshes.values()));
        if (hits.length > 0) {
          const slug = hits[0].object.userData.slug as string;
          const loc = getBySlug(slug);
          if (loc) {
            onRegionHover?.(slug);
            const pos3 = hits[0].object.position.clone().project(camera);
            const hw = container.clientWidth / 2;
            const hh = container.clientHeight / 2;
            setActiveLabel({
              slug,
              name: loc.name,
              country: loc.country,
              x: pos3.x * hw + hw,
              y: -pos3.y * hh + hh,
            });
            renderer.domElement.style.cursor = 'pointer';
          }
        } else {
          onRegionLeave?.();
          setActiveLabel(null);
          if (!cc.isDragging) renderer.domElement.style.cursor = 'grab';
        }
      }

      if (!cc.isDragging) return;

      const now2 = performance.now();
      const dt2 = Math.max(1, now2 - cc.prevPointerTime);

      // Track velocity for inertia
      cc.velocityX = (e.clientX - cc.prevPointerX) / dt2 * 16; // normalise to ~60fps
      cc.velocityY = (e.clientY - cc.prevPointerY) / dt2 * 16;
      cc.prevPointerX = e.clientX;
      cc.prevPointerY = e.clientY;
      cc.prevPointerTime = now2;

      // Apply drag rotation
      const dx = e.clientX - cc.dragStartX;
      const dy = e.clientY - cc.dragStartY;
      const sensitivity = 0.12;
      cc.lat = Math.max(-50, Math.min(65, cc.dragStartLat + dy * sensitivity));
      cc.lng = cc.dragStartLng - dx * sensitivity;
    };

    const onPointerUp = () => {
      const c = cam.current;
      if (c.isDragging) {
        c.isDragging = false;
        c.lastInteractionTime = performance.now();
        // Clamp velocity
        c.velocityX = Math.max(-8, Math.min(8, c.velocityX));
        c.velocityY = Math.max(-8, Math.min(8, c.velocityY));
      }
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.style.cursor = 'grab';

    /* ──────────── Resize ──────────── */
    const onResize = () => {
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (nw === 0 || nh === 0) return;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      starMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    };
    window.addEventListener('resize', onResize);

    /* ──────────── Cleanup ──────────── */
    return () => {
      cancelAnimationFrame(frameIdRef.current);
      observer.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);

      earthGeo.dispose();
      earthMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      innerGlowGeo.dispose();
      innerGlowMat.dispose();
      surfGeo.dispose();
      surfMat.dispose();
      markerGeo.dispose();
      pulseGeo.dispose();
      sprTex.dispose();
      nebTex.dispose();
      starGeo.dispose();
      starMat.dispose();
      arcEntries.forEach((e) => {
        e.mat.dispose();
        (e.mat as unknown as { geometry: { dispose: () => void } }).geometry?.dispose?.();
      });
      markerMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      pulseRings.forEach((rs) => rs.forEach((r) => (r.material as THREE.Material).dispose()));
      spriteMap.forEach((s) => (s.material as THREE.Material).dispose());
      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // ── Respond to highlightedRegion prop ────────────
  useEffect(() => {
    if (!highlightedRegion) return;
    const loc = getBySlug(highlightedRegion);
    if (!loc) return;

    cam.current.highlightLat = loc.lat;
    cam.current.highlightLng = loc.lng;

    // Show label
    const camera = cameraRef.current;
    const renderer = rendererRef.current;
    const container = containerRef.current;
    if (camera && renderer && container) {
      const pos3 = latLngToVec3(loc.lat, loc.lng, GLOBE_RADIUS);
      pos3.project(camera);
      const hw = container.clientWidth / 2;
      const hh = container.clientHeight / 2;
      setActiveLabel({
        slug: loc.slug,
        name: loc.name,
        country: loc.country,
        x: pos3.x * hw + hw,
        y: -pos3.y * hh + hh,
      });
    }

    return () => {
      setActiveLabel(null);
    };
  }, [highlightedRegion]);

  /* ═══════════════════════════════════════════════════════════════
     JSX — Globe + floating glassmorphism labels
     ═══════════════════════════════════════════════════════════════ */
  return (
    <div className={`relative ${className || ''}`}>
      <div ref={containerRef} className="w-full h-full" />

      <AnimatePresence>
        {activeLabel && (
          <motion.div
            key={activeLabel.slug}
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="pointer-events-none absolute z-20"
            style={{
              left: `${activeLabel.x}px`,
              top: `${activeLabel.y}px`,
              transform: 'translate(-50%, calc(-100% - 18px))',
            }}
          >
            {/* Connector line */}
            <div className="absolute left-1/2 -translate-x-1/2 top-full w-px h-4 bg-gradient-to-b from-blue-400/50 to-transparent" />
            <div className="rounded-xl backdrop-blur-xl bg-[#0a1628]/85 border border-blue-400/20 shadow-[0_0_24px_rgba(59,130,246,0.12),0_8px_32px_rgba(0,0,0,0.5)] px-4 py-2.5 text-center whitespace-nowrap">
              <div className="flex items-center justify-center gap-1.5 mb-0.5">
                <MapPin className="w-3 h-3 text-blue-400" />
                <span className="text-sm font-semibold text-white/95">
                  {activeLabel.name}
                </span>
              </div>
              <p className="text-[11px] text-blue-300/70 leading-tight">
                {activeLabel.country}
              </p>
              <p className="text-[9px] text-blue-400/40 mt-0.5 tracking-wide uppercase">
                Connected Banking Summit
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}