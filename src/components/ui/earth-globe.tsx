'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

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
   DATA — 8 CBS markets + connections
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
  { from: 'kenya', to: 'ethiopia' },
  { from: 'ghana', to: 'johannesburg' },
  { from: 'turkey', to: 'riyadh' },
  { from: 'oman', to: 'riyadh' },
];

const GLOBE_RADIUS = 2;

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */

/**
 * Convert lat/lng (degrees) to 3-D position on the sphere.
 * Coordinate system matches Three.js SphereGeometry UV mapping
 * so that markers align with the Earth texture.
 *
 * Three.js SphereGeometry:
 *   vertex.x = -radius * cos(u*2π) * sin(v*π)
 *   vertex.y =  radius * cos(v*π)
 *   vertex.z =  radius * sin(u*2π) * sin(v*π)
 *
 * With u = (lng+180)/360, v = (90-lat)/180 this simplifies to:
 */
function latLngToVec3(lat: number, lng: number, r: number): THREE.Vector3 {
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  return new THREE.Vector3(
    r * Math.cos(lngRad) * Math.cos(latRad),
    r * Math.sin(latRad),
    -r * Math.sin(lngRad) * Math.cos(latRad),
  );
}

/** Smooth-step ease-in-out. */
function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/** Get location by slug. */
function getBySlug(slug: string): GlobeLocation | undefined {
  return CBS_LOCATIONS.find((l) => l.slug === slug);
}

/* ═══════════════════════════════════════════════════════════════
   PENDULUM CONFIG
   Camera oscillates gently between Africa and Middle East.
   All 8 CBS locations stay visible at all times.
   ═══════════════════════════════════════════════════════════════ */

const PENDULUM = {
  centerLat: 5,
  centerLng: 28,
  lngAmplitude: 10,  // ±10° longitude (18° to 38°)
  latAmplitude: 4,   // ±4° latitude (1° to 9°)
  period: 20,        // seconds for full cycle
};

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

  // ── Refs for Three.js objects ────────────────────────────
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const markerMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const pulseRingsRef = useRef<Map<string, THREE.Mesh[]>>(new Map());
  const spritesRef = useRef<Map<string, THREE.Sprite>>(new Map());
  const frameIdRef = useRef(0);

  // ── Camera state ─────────────────────────────────────────
  const camState = useRef({
    currentPos: new THREE.Vector3(0, 0, 5),
    targetPos: new THREE.Vector3(0, 0, 5),
    radius: 5,
    targetRadius: 5,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartTarget: new THREE.Vector3(),
    lastInteraction: 0,
    highlightBlend: 0, // 0=pendulum, 1=highlight
    highlightTarget: new THREE.Vector3(),
  });

  // ── Main setup effect ────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;

    // ── Renderer ──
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

    // ── Scene ──
    const scene = new THREE.Scene();

    // ── Camera ──
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0, 0, camState.current.radius);
    cameraRef.current = camera;

    // ── Lighting ──
    const ambient = new THREE.AmbientLight(0x334466, 1.8);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0x88bbff, 1.2);
    dirLight.position.set(5, 3, 5);
    scene.add(dirLight);

    const backLight = new THREE.DirectionalLight(0x2244aa, 0.4);
    backLight.position.set(-3, -2, -5);
    scene.add(backLight);

    // ── Earth Sphere (dark-theme shader) ──
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64);
    const earthMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: null as THREE.Texture | null },
        uLightDir: { value: new THREE.Vector3(0.5, 0.3, 0.8).normalize() },
        uHasTexture: { value: 0.0 },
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
        uniform vec3 uLightDir;
        uniform float uHasTexture;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;

        void main() {
          vec4 tex = texture2D(uMap, vUv);

          float blue = tex.b;
          float green = tex.g;
          float red = tex.r;
          float brightness = (red + green + blue) * 0.333;

          // Ocean detection: high blue relative to red/green
          float isOcean = smoothstep(0.12, 0.35, blue - max(red, green) * 0.7);
          // Very dark = deep ocean
          float isDark = 1.0 - smoothstep(0.02, 0.07, brightness);
          float landFactor = (1.0 - isOcean) * (1.0 - isDark * 0.6);
          landFactor = clamp(landFactor, 0.0, 1.0);

          // Deep navy oceans
          vec3 oceanColor = vec3(0.012, 0.04, 0.12);

          // Illuminated land — subtle blue-white tint
          vec3 landGlow = vec3(0.15, 0.38, 0.62);
          vec3 landColor = mix(
            tex.rgb * 0.4 + landGlow * 0.6,
            tex.rgb * 0.5 + landGlow * 0.5,
            0.5
          );

          vec3 color = mix(oceanColor, landColor, landFactor);

          // Diffuse lighting for 3D depth
          vec3 n = normalize(vNormal);
          float diff = max(0.0, dot(n, uLightDir));
          color += vec3(0.05, 0.09, 0.16) * diff * 0.5;

          // Subtle specular on oceans
          vec3 viewDir = normalize(-vViewPos);
          vec3 halfDir = normalize(uLightDir + viewDir);
          float spec = pow(max(0.0, dot(n, halfDir)), 30.0);
          color += vec3(0.06, 0.10, 0.20) * spec * (1.0 - landFactor) * 0.4;

          // Fresnel atmosphere rim glow
          float fresnel = 1.0 - max(0.0, dot(viewDir, n));
          fresnel = pow(fresnel, 3.5);
          color += vec3(0.12, 0.35, 0.78) * fresnel * 0.35;

          // If no texture, add subtle noise to avoid flat sphere
          if (uHasTexture < 0.5) {
            float noise = fract(sin(dot(vUv * 200.0, vec2(12.9898, 78.233))) * 43758.5453);
            color += vec3(0.02, 0.04, 0.08) * noise * 0.3;
          }

          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earth);

    // Load Earth texture
    const textureLoader = new THREE.TextureLoader();
    textureLoader.crossOrigin = 'anonymous';
    textureLoader.load(
      'https://unpkg.com/three-globe@2.31.1/example/img/earth-blue-marble.jpg',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        earthMat.uniforms.uMap.value = tex;
        earthMat.uniforms.uHasTexture.value = 1.0;
      },
      undefined,
      () => {
        // Texture failed — fallback to dark navy sphere with markers
        earthMat.uniforms.uHasTexture.value = 0.0;
      },
    );

    // ── Atmosphere Glow ──
    const atmosGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.12, 64, 64);
    const atmosMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uCameraPos;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 viewDir = normalize(uCameraPos - vWorldPos);
          float fresnel = 1.0 - max(0.0, dot(viewDir, vWorldNormal));
          fresnel = pow(fresnel, 3.5);
          vec3 col = mix(vec3(0.08, 0.30, 0.75), vec3(0.18, 0.55, 1.0), fresnel);
          gl_FragColor = vec4(col, fresnel * 0.4);
        }
      `,
      uniforms: {
        uCameraPos: { value: camera.position },
      },
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const atmosphere = new THREE.Mesh(atmosGeo, atmosMat);
    scene.add(atmosphere);

    // ── Markers ──
    const markersGroup = new THREE.Group();
    scene.add(markersGroup);

    const markerGeo = new THREE.SphereGeometry(0.045, 16, 16);
    const pulseGeo = new THREE.RingGeometry(0.055, 0.085, 32);
    const markerMeshes = new Map<string, THREE.Mesh>();
    const pulseRings = new Map<string, THREE.Mesh[]>();
    const sprites = new Map<string, THREE.Sprite>();

    // Glow sprite texture
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    const sCtx = spriteCanvas.getContext('2d')!;
    const grad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(100,220,255,1)');
    grad.addColorStop(0.2, 'rgba(60,170,255,0.8)');
    grad.addColorStop(0.5, 'rgba(40,120,255,0.25)');
    grad.addColorStop(1, 'rgba(30,80,255,0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 64, 64);
    const spriteTex = new THREE.CanvasTexture(spriteCanvas);

    for (const loc of CBS_LOCATIONS) {
      const pos = latLngToVec3(loc.lat, loc.lng, GLOBE_RADIUS * 1.012);

      // Marker dot
      const mat = new THREE.MeshBasicMaterial({ color: 0x66ddff, depthWrite: false });
      const mesh = new THREE.Mesh(markerGeo, mat);
      mesh.position.copy(pos);
      mesh.userData = { slug: loc.slug };
      markersGroup.add(mesh);
      markerMeshes.set(loc.slug, mesh);

      // Glow sprite
      const spriteMat = new THREE.SpriteMaterial({
        map: spriteTex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.copy(pos.clone().multiplyScalar(1.025));
      sprite.scale.set(0.3, 0.3, 1);
      markersGroup.add(sprite);
      sprites.set(loc.slug, sprite);

      // Pulse rings (2 staggered)
      const rings: THREE.Mesh[] = [];
      for (let i = 0; i < 2; i++) {
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x44aaff,
          transparent: true,
          opacity: 0.5,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(pulseGeo, ringMat);
        ring.position.copy(pos);
        ring.lookAt(pos.clone().multiplyScalar(2));
        markersGroup.add(ring);
        rings.push(ring);
      }
      pulseRings.set(loc.slug, rings);
    }

    markerMeshesRef.current = markerMeshes;
    pulseRingsRef.current = pulseRings;
    spritesRef.current = sprites;

    // ── Connection Arcs ──
    const arcsGroup = new THREE.Group();
    scene.add(arcsGroup);

    for (const conn of CONNECTIONS) {
      const fromLoc = getBySlug(conn.from);
      const toLoc = getBySlug(conn.to);
      if (!fromLoc || !toLoc) continue;

      const start = latLngToVec3(fromLoc.lat, fromLoc.lng, GLOBE_RADIUS);
      const end = latLngToVec3(toLoc.lat, toLoc.lng, GLOBE_RADIUS);

      const mid = start.clone().add(end).multiplyScalar(0.5);
      const dist = start.distanceTo(end);
      mid.normalize().multiplyScalar(GLOBE_RADIUS + dist * 0.35);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const points = curve.getPoints(64);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(points);

      const arcMat = new THREE.LineBasicMaterial({
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });

      const arc = new THREE.Line(arcGeo, arcMat);
      arcsGroup.add(arc);
    }

    // ── Raycaster ──
    const raycaster = new THREE.Raycaster();
    raycaster.params.Points = { threshold: 0.15 };
    const mouse = new THREE.Vector2();

    // ── Visibility Observer ──
    let isVisible = true;
    const observer = new IntersectionObserver(
      ([e]) => { isVisible = e.isIntersecting; },
      { threshold: 0.02 },
    );
    observer.observe(container);

    // ── Initial camera position (centered on Africa) ──
    const initPos = latLngToVec3(PENDULUM.centerLat, PENDULUM.centerLng, camState.current.radius);
    camState.current.currentPos.copy(initPos);
    camState.current.targetPos.copy(initPos);

    // ═══════════════════════════════════════════════════════════
    // ANIMATION LOOP
    // ═══════════════════════════════════════════════════════════
    let prevTime = performance.now();

    const animate = () => {
      frameIdRef.current = requestAnimationFrame(animate);
      if (!isVisible) return;

      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.1);
      prevTime = now;
      const cs = camState.current;
      const time = now / 1000;

      // ── 1. Compute pendulum target ──
      const pendulumPhase = (time / PENDULUM.period) * Math.PI * 2;
      const pendLat = PENDULUM.centerLat + Math.sin(pendulumPhase) * PENDULUM.latAmplitude;
      const pendLng = PENDULUM.centerLng + Math.sin(pendulumPhase) * PENDULUM.lngAmplitude;
      const pendulumPos = latLngToVec3(pendLat, pendLng, cs.radius);

      // ── 2. Blend pendulum with highlight ──
      if (highlightedRegion) {
        cs.highlightBlend = Math.min(1, cs.highlightBlend + dt * 2.5);
      } else {
        cs.highlightBlend = Math.max(0, cs.highlightBlend - dt * 1.5);
      }

      cs.targetPos.lerpVectors(pendulumPos, cs.highlightTarget, cs.highlightBlend);

      // Don't override target if user is dragging
      if (!cs.isDragging) {
        // Also handle auto-resume: if user interacted >8s ago, smoothly return to pendulum
        if (cs.lastInteraction > 0 && now - cs.lastInteraction > 8000) {
          // The targetPos is already set by pendulum/highlight blend
        }
      }

      // ── 3. Smooth camera follow ──
      const lerpFactor = 1 - Math.pow(0.04, dt);
      cs.currentPos.lerp(cs.targetPos, lerpFactor);

      // ── 4. Zoom lerp ──
      cs.radius += (cs.targetRadius - cs.radius) * lerpFactor;

      // Update camera
      const camDir = cs.currentPos.clone().normalize();
      camera.position.copy(camDir.multiplyScalar(cs.radius));
      camera.lookAt(0, 0, 0);
      atmosMat.uniforms.uCameraPos.value.copy(camera.position);

      // ── 5. Animate pulse rings ──
      for (const [slug, rings] of pulseRings) {
        const isHighlighted =
          highlightedRegion === slug ||
          (activeLabel && activeLabel.slug === slug);
        const baseScale = isHighlighted ? 1.8 : 1;
        const baseOpacity = isHighlighted ? 0.7 : 0.45;

        for (let i = 0; i < rings.length; i++) {
          const ring = rings[i];
          const phase = (time * 0.7 + i * 0.5) % 1.0;
          const scale = baseScale * (1 + phase * 1.6);
          const opacity = baseOpacity * (1 - phase);
          ring.scale.set(scale, scale, 1);
          (ring.material as THREE.MeshBasicMaterial).opacity = opacity;
        }

        // Highlight marker + sprite
        const markerMesh = markerMeshes.get(slug);
        if (markerMesh) {
          const mat = markerMesh.material as THREE.MeshBasicMaterial;
          mat.color.set(isHighlighted ? 0xaaeeff : 0x66ddff);
          markerMesh.scale.setScalar(isHighlighted ? 2.0 : 1);
        }
        const sp = sprites.get(slug);
        if (sp) {
          const sz = isHighlighted ? 0.55 : 0.3;
          sp.scale.set(sz, sz, 1);
          (sp.material as THREE.SpriteMaterial).opacity = isHighlighted ? 1 : 0.65;
        }
      }

      // ── 6. Animate arcs (subtle pulse) ──
      arcsGroup.children.forEach((child) => {
        const arc = child as THREE.Line;
        const mat = arc.material as THREE.LineBasicMaterial;
        mat.opacity = 0.16 + Math.sin(time * 1.2) * 0.06;
      });

      // ── 7. Render ──
      renderer.render(scene, camera);
    };

    frameIdRef.current = requestAnimationFrame(animate);

    // ── Mouse / Touch interaction ──
    const onPointerDown = (e: PointerEvent) => {
      cs.isDragging = true;
      cs.dragStartX = e.clientX;
      cs.dragStartY = e.clientY;
      cs.dragStartTarget.copy(cs.targetPos);
      cs.lastInteraction = performance.now();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      // Raycasting for hover (even when not dragging)
      if (!cs.isDragging) {
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(Array.from(markerMeshes.values()));
        if (hits.length > 0) {
          const slug = hits[0].object.userData.slug;
          const loc = getBySlug(slug);
          if (loc) {
            onRegionHover?.(slug);
            const pos = hits[0].object.position.clone();
            pos.project(camera);
            const hw = container.clientWidth / 2;
            const hh = container.clientHeight / 2;
            setActiveLabel({
              slug,
              name: loc.name,
              country: loc.country,
              x: pos.x * hw + hw,
              y: -pos.y * hh + hh,
            });
            renderer.domElement.style.cursor = 'pointer';
          }
        } else {
          onRegionLeave?.();
          setActiveLabel(null);
          renderer.domElement.style.cursor = 'grab';
        }
      }

      if (!cs.isDragging) return;
      cs.lastInteraction = performance.now();

      const dx = e.clientX - cs.dragStartX;
      const dy = e.clientY - cs.dragStartY;

      // Convert pixel drag to angular change
      const angularSensitivity = 0.15; // degrees per pixel
      const dLng = -dx * angularSensitivity;
      const dLat = dy * angularSensitivity;

      // Get current target lat/lng from the drag start
      const startTarget = cs.dragStartTarget.clone().normalize();
      const startLat = Math.asin(startTarget.y) * (180 / Math.PI);
      const startLng = -Math.atan2(startTarget.z, startTarget.x) * (180 / Math.PI);

      const newLat = Math.max(-40, Math.min(60, startLat + dLat));
      const newLng = startLng + dLng;

      cs.targetPos.copy(latLngToVec3(newLat, newLng, cs.radius));
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerUp = () => {
      cs.isDragging = false;
      cs.lastInteraction = performance.now();
      renderer.domElement.style.cursor = 'grab';
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cs.targetRadius = Math.max(3.2, Math.min(8, cs.targetRadius + e.deltaY * 0.003));
      cs.lastInteraction = performance.now();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.style.cursor = 'grab';

    // ── Resize ──
    const onResize = () => {
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (nw === 0 || nh === 0) return;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    // ── Cleanup ──
    return () => {
      cancelAnimationFrame(frameIdRef.current);
      observer.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);

      earthGeo.dispose();
      earthMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      markerGeo.dispose();
      pulseGeo.dispose();
      spriteTex.dispose();
      arcsGroup.children.forEach((c) => {
        (c as THREE.Line).geometry.dispose();
        ((c as THREE.Line).material as THREE.Material).dispose();
      });
      markerMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      pulseRings.forEach((rings) =>
        rings.forEach((r) => (r.material as THREE.Material).dispose()),
      );
      sprites.forEach((s) => (s.material as THREE.Material).dispose());
      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
    }, []);

  // ── Respond to external highlightedRegion prop ────────────
  useEffect(() => {
    if (!highlightedRegion) return;

    const loc = getBySlug(highlightedRegion);
    if (!loc) return;

    const pos = latLngToVec3(loc.lat, loc.lng, camState.current.radius);
    camState.current.highlightTarget.copy(pos);

    // Show label for highlighted region
    const camera = cameraRef.current;
    const renderer = rendererRef.current;
    const container = containerRef.current;
    if (camera && renderer && container) {
      const markerPos = latLngToVec3(loc.lat, loc.lng, GLOBE_RADIUS);
      const projected = markerPos.clone().project(camera);
      const hw = container.clientWidth / 2;
      const hh = container.clientHeight / 2;
      setActiveLabel({
        slug: loc.slug,
        name: loc.name,
        country: loc.country,
        x: projected.x * hw + hw,
        y: -projected.y * hh + hh,
      });
    }

    return () => {
      setActiveLabel(null);
    };
  }, [highlightedRegion]);

  return (
    <div className={`relative ${className || ''}`}>
      <div ref={containerRef} className="w-full h-full" />
      {/* Floating labels */}
      {activeLabel && (
        <div
          className="pointer-events-none absolute z-20 transition-all duration-300"
          style={{
            left: `${activeLabel.x}px`,
            top: `${activeLabel.y - 20}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="flex flex-col items-center gap-0.5">
            <div className="w-px h-3 bg-blue-400/60" />
            <div className="rounded-lg bg-black/80 backdrop-blur-md border border-blue-400/20 px-3 py-1.5 text-center whitespace-nowrap">
              <p className="text-xs font-semibold text-blue-300 leading-tight">
                {activeLabel.name}
              </p>
              <p className="text-[10px] text-blue-400/60 leading-tight">
                {activeLabel.country}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}