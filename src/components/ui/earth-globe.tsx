'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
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
  /** Slug of the region the parent wants highlighted (from card hover). */
  highlightedRegion?: string | null;
  /** Fired when user hovers a marker on the globe. */
  onRegionHover?: (slug: string) => void;
  /** Fired when user stops hovering a marker. */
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
  { from: 'kenya', to: 'ethiopia' },
  { from: 'ghana', to: 'johannesburg' },
  { from: 'turkey', to: 'riyadh' },
  { from: 'oman', to: 'riyadh' },
];

interface CameraKeyframe {
  lat: number;
  lng: number;
  duration: number; // seconds to hold
}

const CAMERA_SEQUENCE: CameraKeyframe[] = [
  { lat: 5, lng: 25, duration: 7 },     // Africa
  { lat: 25, lng: 48, duration: 5.5 },   // Middle East
  { lat: 38, lng: 32, duration: 5 },     // Turkey / East Med
  { lat: -10, lng: 28, duration: 5 },    // Southern Africa
  { lat: 5, lng: 25, duration: 4 },      // Back to Africa
];

const GLOBE_RADIUS = 2;

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */

/** Convert lat/lng (degrees) to a 3-D point on the globe surface. */
function latLngToVec3(lat: number, lng: number, r: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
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
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function EarthGlobe({
  className,
  highlightedRegion,
  onRegionHover,
  onRegionLeave,
}: EarthGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);

  // Expose hovered slug to parent for label rendering
  const [activeLabel, setActiveLabel] = useState<{
    slug: string;
    name: string;
    country: string;
    x: number;
    y: number;
  } | null>(null);

  // ── Refs for Three.js objects ────────────────────────────
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const earthRef = useRef<THREE.Mesh | null>(null);
  const markersGroupRef = useRef<THREE.Group | null>(null);
  const arcsGroupRef = useRef<THREE.Group | null>(null);
  const markerMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const pulseRingsRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const frameIdRef = useRef(0);

  // ── Camera state ─────────────────────────────────────────
  const camState = useRef({
    theta: (30 * Math.PI) / 180, // longitude rotation
    phi: (20 * Math.PI) / 180,   // latitude tilt
    radius: 5.2,
    targetTheta: (30 * Math.PI) / 180,
    targetPhi: (20 * Math.PI) / 180,
    targetRadius: 5.2,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartTheta: 0,
    dragStartPhi: 0,
    lastInteraction: 0,
    kfIndex: 0,
    kfElapsed: 0,
    kfTransitioning: false,
    kfFrom: { theta: 0, phi: 0 },
    kfTo: { theta: 0, phi: 0 },
    kfTransElapsed: 0,
    kfTransDuration: 2.5,
    pausedByHighlight: false,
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
    sceneRef.current = scene;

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

    // ── Earth Sphere (custom shader for dark-theme realistic Earth) ──
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64);
    const earthMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: null as THREE.Texture | null },
        uLightDir: { value: new THREE.Vector3(0.5, 0.3, 0.8).normalize() },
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
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec4 tex = texture2D(uMap, vUv);

          // Land detection: ocean is high-blue; land has more red/green relative to blue
          float blue = tex.b;
          float green = tex.g;
          float red = tex.r;
          float brightness = (red + green + blue) * 0.333;

          float isNotOcean = 1.0 - smoothstep(0.2, 0.45, blue - max(red, green) * 0.8);
          float hasBrightness = smoothstep(0.06, 0.14, brightness);
          float landFactor = isNotOcean * hasBrightness;

          // Deep navy oceans
          vec3 oceanColor = vec3(0.015, 0.05, 0.14);

          // Illuminated land: blend original texture with blue-white glow
          vec3 landGlow = vec3(0.18, 0.42, 0.65);
          vec3 landColor = mix(
            tex.rgb * 0.45 + landGlow * 0.55,
            tex.rgb * 0.55 + landGlow * 0.45,
            0.5
          );

          vec3 color = mix(oceanColor, landColor, landFactor);

          // Diffuse lighting for 3D depth
          vec3 n = normalize(vNormal);
          float diff = max(0.0, dot(n, uLightDir));
          color += vec3(0.06, 0.1, 0.18) * diff * 0.6;

          // Specular on oceans
          vec3 viewDir = normalize(-vViewPos);
          vec3 halfDir = normalize(uLightDir + viewDir);
          float spec = pow(max(0.0, dot(n, halfDir)), 25.0);
          color += vec3(0.08, 0.12, 0.22) * spec * (1.0 - landFactor) * 0.5;

          // Fresnel atmosphere rim glow
          float fresnel = 1.0 - max(0.0, dot(viewDir, n));
          fresnel = pow(fresnel, 3.2);
          color += vec3(0.14, 0.38, 0.82) * fresnel * 0.4;

          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earth);
    earthRef.current = earth;

    // Load Earth texture asynchronously
    const textureLoader = new THREE.TextureLoader();
    textureLoader.crossOrigin = 'anonymous';
    textureLoader.load(
      'https://unpkg.com/three-globe@2.31.1/example/img/earth-blue-marble.jpg',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        earthMat.uniforms.uMap.value = tex;
      },
      undefined,
      () => { /* texture failed — shader renders deep navy fallback */ },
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
          vec3 col = mix(vec3(0.1, 0.35, 0.8), vec3(0.2, 0.6, 1.0), fresnel);
          gl_FragColor = vec4(col, fresnel * 0.45);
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
    markersGroupRef.current = markersGroup;

    const markerGeo = new THREE.SphereGeometry(0.055, 16, 16);
    const pulseGeo = new THREE.RingGeometry(0.06, 0.09, 32);
    const markerMeshes = new Map<string, THREE.Mesh>();
    const pulseRings = new Map<string, THREE.Mesh[]>();

    // ── Create a glow sprite texture ──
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
    const spritesRef = new Map<string, THREE.Sprite>();

    for (const loc of CBS_LOCATIONS) {
      const pos = latLngToVec3(loc.lat, loc.lng, GLOBE_RADIUS * 1.012);

      // Marker dot — bright cyan with emissive feel
      const mat = new THREE.MeshBasicMaterial({ color: 0x66ddff, depthWrite: false });
      const mesh = new THREE.Mesh(markerGeo, mat);
      mesh.position.copy(pos);
      mesh.userData = { slug: loc.slug };
      markersGroup.add(mesh);
      markerMeshes.set(loc.slug, mesh);

      // Glow sprite (always faces camera, visible even on far side)
      const spriteMat = new THREE.SpriteMaterial({
        map: spriteTex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.copy(pos.clone().multiplyScalar(1.03));
      sprite.scale.set(0.35, 0.35, 1);
      markersGroup.add(sprite);
      spritesRef.set(loc.slug, sprite);

      // Pulse rings (2 staggered)
      const rings: THREE.Mesh[] = [];
      for (let i = 0; i < 2; i++) {
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x44aaff,
          transparent: true,
          opacity: 0.6,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(pulseGeo, ringMat);
        ring.position.copy(pos);
        ring.lookAt(pos.clone().multiplyScalar(2)); // Face outward
        markersGroup.add(ring);
        rings.push(ring);
      }
      pulseRings.set(loc.slug, rings);
    }

    markerMeshesRef.current = markerMeshes;
    pulseRingsRef.current = pulseRings;

    // ── Connection Arcs ──
    const arcsGroup = new THREE.Group();
    scene.add(arcsGroup);
    arcsGroupRef.current = arcsGroup;

    for (const conn of CONNECTIONS) {
      const fromLoc = getBySlug(conn.from);
      const toLoc = getBySlug(conn.to);
      if (!fromLoc || !toLoc) continue;

      const start = latLngToVec3(fromLoc.lat, fromLoc.lng, GLOBE_RADIUS);
      const end = latLngToVec3(toLoc.lat, toLoc.lng, GLOBE_RADIUS);

      // Control point: midpoint elevated above globe surface
      const mid = start.clone().add(end).multiplyScalar(0.5);
      const dist = start.distanceTo(end);
      mid.normalize().multiplyScalar(GLOBE_RADIUS + dist * 0.35);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const points = curve.getPoints(64);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(points);

      const arcMat = new THREE.LineBasicMaterial({
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      });

      const arc = new THREE.Line(arcGeo, arcMat);
      arc.userData = { curve, material: arcMat };
      arcsGroup.add(arc);
    }

    // ── Raycaster for hover ──
    const raycaster = new THREE.Raycaster();
    raycaster.params.Points = { threshold: 0.1 };
    const mouse = new THREE.Vector2();

    // ── Visibility Observer ──
    let isVisible = true;
    const observer = new IntersectionObserver(
      ([e]) => { isVisible = e.isIntersecting; },
      { threshold: 0.02 },
    );
    observer.observe(container);

    // ── Camera initial position ──
    const initKf = CAMERA_SEQUENCE[0];
    camState.current.targetTheta = camState.current.theta =
      ((initKf.lng + 90) * Math.PI) / 180;
    camState.current.targetPhi = camState.current.phi =
      ((90 - initKf.lat) * Math.PI) / 180;
    camState.current.kfIndex = 0;
    camState.current.kfElapsed = 0;

    // ═══════════════════════════════════════════════════════════
    // ANIMATION LOOP
    // ═══════════════════════════════════════════════════════════
    let prevTime = performance.now();

    const animate = () => {
      frameIdRef.current = requestAnimationFrame(animate);
      if (!isVisible) return;

      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.1); // cap delta
      prevTime = now;
      const cs = camState.current;
      const time = now / 1000;

      // ── 1. Camera keyframe sequence ──
      if (!cs.isDragging && !cs.pausedByHighlight) {
        cs.kfElapsed += dt;
        const kf = CAMERA_SEQUENCE[cs.kfIndex];

        if (cs.kfElapsed >= kf.duration) {
          cs.kfElapsed = 0;
          cs.kfIndex = (cs.kfIndex + 1) % CAMERA_SEQUENCE.length;
          cs.kfTransitioning = true;
          const nextKf = CAMERA_SEQUENCE[cs.kfIndex];
          cs.kfFrom = { theta: cs.targetTheta, phi: cs.targetPhi };
          cs.kfTo = {
            theta: ((nextKf.lng + 90) * Math.PI) / 180,
            phi: ((90 - nextKf.lat) * Math.PI) / 180,
          };
          cs.kfTransElapsed = 0;
        }

        if (cs.kfTransitioning) {
          cs.kfTransElapsed += dt;
          const t = smoothstep(
            Math.min(1, cs.kfTransElapsed / cs.kfTransDuration),
          );
          cs.targetTheta = cs.kfFrom.theta + (cs.kfTo.theta - cs.kfFrom.theta) * t;
          cs.targetPhi = cs.kfFrom.phi + (cs.kfTo.phi - cs.kfFrom.phi) * t;
          if (t >= 1) cs.kfTransitioning = false;
        }
      }

      // ── 2. Smooth camera follow ──
      const lerpFactor = 1 - Math.pow(0.05, dt);
      cs.theta += (cs.targetTheta - cs.theta) * lerpFactor;
      cs.phi += (cs.targetPhi - cs.phi) * lerpFactor;
      cs.radius += (cs.targetRadius - cs.radius) * lerpFactor;

      // Clamp phi to avoid flipping
      cs.phi = Math.max(0.1, Math.min(Math.PI - 0.1, cs.phi));

      // ── 3. Update camera position ──
      camera.position.set(
        cs.radius * Math.sin(cs.phi) * Math.cos(cs.theta),
        cs.radius * Math.cos(cs.phi),
        cs.radius * Math.sin(cs.phi) * Math.sin(cs.theta),
      );
      camera.lookAt(0, 0, 0);
      atmosMat.uniforms.uCameraPos.value.copy(camera.position);

      // ── 4. Animate pulse rings ──
      for (const [slug, rings] of pulseRings) {
        const isHighlighted =
          highlightedRegion === slug ||
          (activeLabel && activeLabel.slug === slug);
        const baseScale = isHighlighted ? 1.6 : 1;
        const baseOpacity = isHighlighted ? 0.7 : 0.4;

        for (let i = 0; i < rings.length; i++) {
          const ring = rings[i];
          const phase = (time * 0.8 + i * 0.5) % 1.0; // 0→1 cycle
          const scale = baseScale * (1 + phase * 1.5);
          const opacity = baseOpacity * (1 - phase);
          ring.scale.set(scale, scale, 1);
          (ring.material as THREE.MeshBasicMaterial).opacity = opacity;
        }

        // Highlight marker glow + sprite
        const markerMesh = markerMeshes.get(slug);
        if (markerMesh) {
          const mat = markerMesh.material as THREE.MeshBasicMaterial;
          mat.color.set(isHighlighted ? 0xaaeeff : 0x66ddff);
          markerMesh.scale.setScalar(isHighlighted ? 1.8 : 1);
        }
        const sp = spritesRef.get(slug);
        if (sp) {
          const sz = isHighlighted ? 0.55 : 0.35;
          sp.scale.set(sz, sz, 1);
          (sp.material as THREE.SpriteMaterial).opacity = isHighlighted ? 1 : 0.7;
        }
      }

      // ── 5. Animate arcs (subtle pulse) ──
      arcsGroup.children.forEach((child) => {
        const arc = child as THREE.Line;
        const mat = arc.material as THREE.LineBasicMaterial;
        mat.opacity = 0.18 + Math.sin(time * 1.5) * 0.08;
      });

      // ── 6. Render ──
      renderer.render(scene, camera);
    };

    frameIdRef.current = requestAnimationFrame(animate);

    // ── Mouse / Touch interaction ──
    const onPointerDown = (e: PointerEvent) => {
      cs.isDragging = true;
      cs.dragStartX = e.clientX;
      cs.dragStartY = e.clientY;
      cs.dragStartTheta = cs.targetTheta;
      cs.dragStartPhi = cs.targetPhi;
      cs.lastInteraction = performance.now();
    };

    const onPointerMove = (e: PointerEvent) => {
      // Raycasting for marker hover (even when not dragging)
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!cs.isDragging) {
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(
          Array.from(markerMeshes.values()),
        );
        if (hits.length > 0) {
          const slug = hits[0].object.userData.slug;
          const loc = getBySlug(slug);
          if (loc) {
            onRegionHover?.(slug);
            // Project marker to screen for label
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
      cs.targetTheta = cs.dragStartTheta - dx * 0.005;
      cs.targetPhi = cs.dragStartPhi + dy * 0.005;
      cs.targetPhi = Math.max(0.1, Math.min(Math.PI - 0.1, cs.targetPhi));
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerUp = () => {
      cs.isDragging = false;
      cs.lastInteraction = performance.now();
      renderer.domElement.style.cursor = 'grab';
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cs.targetRadius = Math.max(3.5, Math.min(8, cs.targetRadius + e.deltaY * 0.003));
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

      // Dispose Three.js resources
      earthGeo.dispose();
      earthMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      markerGeo.dispose();
      pulseGeo.dispose();
      arcsGroup.children.forEach((c) => {
        (c as THREE.Line).geometry.dispose();
        ((c as THREE.Line).material as THREE.Material).dispose();
      });
      markerMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      pulseRings.forEach((rings) =>
        rings.forEach((r) => (r.material as THREE.Material).dispose()),
      );
      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // ── Respond to external highlightedRegion prop ────────────
  useEffect(() => {
    if (!highlightedRegion) {
      camState.current.pausedByHighlight = false;
      return;
    }
    const loc = getBySlug(highlightedRegion);
    if (!loc) return;

    camState.current.pausedByHighlight = true;
    camState.current.targetTheta = ((loc.lng + 90) * Math.PI) / 180;
    camState.current.targetPhi = ((90 - loc.lat) * Math.PI) / 180;
    camState.current.kfTransitioning = false;

    // Show label for highlighted region
    const camera = cameraRef.current;
    const renderer = rendererRef.current;
    const container = containerRef.current;
    if (camera && renderer && container) {
      const pos = latLngToVec3(loc.lat, loc.lng, GLOBE_RADIUS);
      pos.project(camera);
      const hw = container.clientWidth / 2;
      const hh = container.clientHeight / 2;
      setActiveLabel({
        slug: loc.slug,
        name: loc.name,
        country: loc.country,
        x: pos.x * hw + hw,
        y: -pos.y * hh + hh,
      });
    }

    return () => {
      camState.current.pausedByHighlight = false;
      setActiveLabel(null);
    };
  }, [highlightedRegion]);

  return (
    <div className={`relative ${className || ''}`}>
      <div ref={containerRef} className="w-full h-full" />
      {/* Floating labels */}
      {activeLabel && (
        <div
          ref={labelsRef}
          className="pointer-events-none absolute z-20 transition-all duration-300"
          style={{
            left: `${activeLabel.x}px`,
            top: `${activeLabel.y - 20}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="flex flex-col items-center gap-0.5">
            {/* Connector line */}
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