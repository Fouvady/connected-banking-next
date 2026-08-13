'use client';

/* ═══════════════════════════════════════════════════════════════════
   PremiumGlobe — Cinematic 3D Earth, final agency-grade refinement.

   Architecture:
   - Module-level rotation state persists across mount/unmount
   - Object-space normals + CPU-computed object-space sun direction
     → terminator visibly sweeps across the texture as Earth rotates
   - Single coherent animation loop (Scene useFrame)
   - ONE sun-direction computation per frame (shared via module ref)
   - DPR capped at 1, minimal polygon counts for 120fps
   - Delta clamped to 1/30 to prevent scroll-reentry jumps

   Visual layers (back → front):
     1. Earth surface (PBR day/night shader)
     2. City lights (additive, night-side, atmospheric diffusion)
     3. Cloud layer (independent rotation, translucent)
     4. Network layer (markers + arcs, delayed fade-in)
     5. Atmosphere (Fresnel rim, sun-side enhanced)
   ═══════════════════════════════════════════════════════════════════ */

import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree, type RootState } from '@react-three/fiber';
import * as THREE from 'three';
import { useMarketInteraction, REGION_TO_GLOBE_MARKER, GLOBE_MARKER_TO_REGION } from '@/store/market-interaction';

// ── Safe Texture Loader (never throws) ─────────────────────────
function makeFallbackTex(r: number, g: number, b: number): THREE.DataTexture {
  const data = new Uint8Array([r, g, b, 255]);
  const t = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

function useSafeTexture(url: string, fbColor: [number, number, number] = [128, 128, 128]): THREE.Texture {
  const [tex, setTex] = useState<THREE.Texture>(() => makeFallbackTex(...fbColor));

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (t) => { if (!cancelled) setTex(t); },
      undefined,
      () => { /* silently keep fallback */ },
    );
    return () => { cancelled = true; };
  }, [url]);

  return tex;
}

// ── Types ──────────────────────────────────────────────────────

interface PremiumGlobeProps {
  className?: string;
  autoRotateSpeed?: number;
  onNodeHover?: (info: {
    index: number;
    screenX: number;
    screenY: number;
    name: string;
    date: string;
    event: string;
    label: string;
  } | null) => void;
}

export { PremiumGlobe };
export default PremiumGlobe;

// ── Constants ──────────────────────────────────────────────────

const R = 2.55;
const CLOUD_R = R * 1.012;
const ATMO_RIM = R * 1.02;
const CYAN = '#6EE7FF';

// Sun direction in WORLD SPACE — fixed, like a real distant star.
const SUN_DIR = new THREE.Vector3(-0.7, 0.35, 0.6).normalize();

// 0.04 rad/s ≈ one full revolution every ~157 seconds. Cinematic, slow.
const ROT_SPEED = 0.04;

// Cloud rotation: 0.90x of Earth → 0.036 rad/s offset from group
const CLOUD_ROT_OFFSET = 0.036;

// ═══ Module-level rotation state ═══
// Persists across mount/unmount so the earth NEVER stops rotating.
let _globalAngle = -0.4;
let _lastTick = 0;

// Background tick: advances angle even when the R3F canvas is unmounted
// (e.g. user navigated to /contact). Runs at ~60hz via setInterval.
if (typeof globalThis !== 'undefined' && !_lastTick) {
  _lastTick = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = Math.min((now - _lastTick) / 1000, 1 / 30);
    _lastTick = now;
    _globalAngle += ROT_SPEED * dt;
  }, 16);
}

// Shared sun-direction-in-object-space (computed once per frame in Scene)
const _sharedSunDirObj = new THREE.Vector3();

// City data for tooltips — includes event date and name
const CITY_DATA = [
  { name: 'London', label: 'European Gateway', date: '15 MARCH 2026', event: 'EUROPEAN FINTECH FORUM' },
  { name: 'Dubai', label: 'Global Hub', date: '21 APRIL 2026', event: 'CONNECTED BANKING SUMMIT' },
  { name: 'Riyadh', label: 'Regional Center', date: '30 SEPTEMBER 2026', event: 'CONNECTED BANKING SUMMIT' },
  { name: 'Nairobi', label: 'East Africa Hub', date: '10 NOVEMBER 2026', event: 'CONNECTED BANKING SUMMIT' },
  { name: 'Johannesburg', label: 'Southern Africa Hub', date: '8 OCTOBER 2026', event: 'SOUTHERN AFRICA SUMMIT' },
  { name: 'Lagos', label: 'West Africa Hub', date: '22 MAY 2026', event: 'WEST AFRICA FORUM' },
  { name: 'Cairo', label: 'North Africa Hub', date: '15 SEPTEMBER 2026', event: 'CONNECTED BANKING SUMMIT' },
  { name: 'Mumbai', label: 'South Asia Hub', date: '12 JUNE 2026', event: 'ASIA BANKING SUMMIT' },
  { name: 'Tel Aviv', label: 'Innovation Center', date: '18 JULY 2026', event: 'INNOVATION SUMMIT' },
];

// ── Helpers ────────────────────────────────────────────────────

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function createArcCurve(
  from: THREE.Vector3,
  to: THREE.Vector3,
  height: number,
): THREE.CatmullRomCurve3 {
  const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
  mid.normalize().multiplyScalar(R + height);
  const pts = [from.clone(), mid, to.clone()];
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}

// Smoothstep utility for JS-side interpolation
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// ══════════════════════════════════════════════════════════════
// EARTH SHADER — Object-space normals + object-space sun
//
// KEY: Sun direction is in OBJECT SPACE. The CPU inverts the
// group's world matrix each frame and writes to _sharedSunDirObj.
// dot(objectNormal, objectSunDir) changes as the group rotates,
// so the terminator visibly moves across the geographic texture.
//
// LIGHTING MODEL:
// - Day: texture × wrap-diffuse + 0.10 ambient floor
// - Night: texture × deep navy ambient (0.055/0.065/0.12) — always visible
// - Terminator: wide warm twilight band + orange atmospheric scatter
// - Ocean: subtle dual specular (tight sun glint + broad sheen)
// ══════════════════════════════════════════════════════════════

const earthVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalObj;
  varying vec3 vPositionW;

  void main() {
    vUv = uv;
    // Keep normal in OBJECT SPACE — do NOT transform to world
    vNormalObj = normal;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionW = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const earthFragmentShader = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform vec3 uSunDirObj;

  varying vec2 vUv;
  varying vec3 vNormalObj;
  varying vec3 vPositionW;

  void main() {
    vec3 N = normalize(vNormalObj);
    vec3 L = normalize(uSunDirObj);
    vec3 V = normalize(cameraPosition - vPositionW);

    float NdotL = dot(N, L);

    // ── Sample the Earth texture ──
    vec3 texColor = texture2D(uDayMap, vUv).rgb;

    // ── DAY/NIGHT FACTOR — wide atmospheric transition ──
    // smoothstep from -0.18 to 0.35 → ~30° twilight band
    float dayFactor = smoothstep(-0.18, 0.35, NdotL);

    // ═══ DAY SIDE ═══
    float NdotL_wrap = (NdotL + 0.25) / 1.25;
    float diffuse = clamp(NdotL_wrap, 0.0, 1.0);
    diffuse = diffuse / (diffuse + 0.06);

    // Natural ambient floor — keeps daylight surface always visible
    vec3 dayLit = texColor * (0.10 + 0.90 * diffuse);

    // ═══ OCEAN SPECULAR — extremely subtle, day-side only ═══
    float oceanMask = smoothstep(0.0, 0.10, texColor.b - max(texColor.r * 1.1, texColor.g));

    vec3 H = normalize(L + V);
    float specTight = pow(max(dot(N, H), 0.0), 220.0) * 0.10 * oceanMask * dayFactor;
    float specBroad = pow(max(dot(N, H), 0.0), 18.0) * 0.015 * oceanMask * dayFactor;

    dayLit += vec3(1.0, 0.97, 0.90) * specTight;
    dayLit += vec3(0.45, 0.55, 0.75) * specBroad;

    // ═══ NIGHT SIDE — deep navy, shape always visible ═══
    vec3 nightAmbient = texColor * vec3(0.055, 0.065, 0.12);

    // ═══ BLEND DAY ↔ NIGHT ═══
    vec3 color = mix(nightAmbient, dayLit, dayFactor);

    // ═══ TERMINATOR — wide warm twilight + atmospheric scatter ═══
    // Primary scatter: centered on NdotL ≈ 0, Gaussian falloff
    float scatter = exp(-pow(NdotL / 0.30, 2.0));
    color += vec3(0.22, 0.09, 0.015) * scatter * 0.20;

    // Secondary warm band: slightly offset toward day side
    float warmBand = exp(-pow((NdotL - 0.08) / 0.20, 2.0));
    color += vec3(0.15, 0.06, 0.01) * warmBand * 0.10;

    // Deep blue twilight on the night side of terminator
    float twilightBlue = exp(-pow((NdotL + 0.12) / 0.22, 2.0));
    color += vec3(0.01, 0.02, 0.06) * twilightBlue * 0.30;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// ══════════════════════════════════════════════════════════════
// CLOUD SHADER — object-space, independent rotation
// Warm white on day side, subtle blue on night side.
// Soft wrap lighting for natural appearance.
// ══════════════════════════════════════════════════════════════

const cloudVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalObj;

  void main() {
    vUv = uv;
    vNormalObj = normal;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

const cloudFragmentShader = /* glsl */ `
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDirObj;

  varying vec2 vUv;
  varying vec3 vNormalObj;

  void main() {
    vec3 N = normalize(vNormalObj);
    vec3 L = normalize(uSunDirObj);
    float NdotL = dot(N, L);

    // Soft wrap lighting — no hard shadow edge
    float wrap = (NdotL + 0.3) / 1.3;
    float light = smoothstep(0.0, 0.65, wrap);

    // Cloud density with soft edges
    float cloudAlpha = texture2D(uCloudMap, vUv).r;
    cloudAlpha = smoothstep(0.04, 0.72, cloudAlpha);

    // Day: warm white / Night: very subtle blue
    vec3 dayCloud = vec3(0.94, 0.94, 0.90);
    vec3 nightCloud = vec3(0.015, 0.025, 0.05);
    vec3 cloudColor = mix(nightCloud, dayCloud, light);

    // Terminator warm scatter — matches Earth shader
    float scatter = exp(-pow(NdotL / 0.30, 2.0));
    cloudColor += vec3(0.18, 0.07, 0.015) * scatter * 0.12;

    // Alpha varies: more visible on day side, subtle on night
    float alpha = cloudAlpha * mix(0.10, 0.26, light);

    gl_FragColor = vec4(cloudColor, alpha);
  }
`;

// ══════════════════════════════════════════════════════════════
// ATMOSPHERE — Fresnel rim with sun-side enhancement
// Thin blue glow strongest at silhouette, slightly brighter on
// the sunlit limb. World-space normals for correct view calc.
// ══════════════════════════════════════════════════════════════

const atmoVertexShader = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const atmoFragmentShader = /* glsl */ `
  uniform vec3 uSunDirWorld;

  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDirWorld);

    float rim = 1.0 - max(dot(V, N), 0.0);
    float intensity = pow(rim, 4.0);

    // Sun-side enhancement: atmosphere slightly brighter on lit limb
    float sunFacing = max(dot(N, L), 0.0);
    float sunBoost = 0.55 + 0.45 * sunFacing;
    intensity *= sunBoost;

    // Color: blue-cyan at rim, whiter at extreme silhouette
    vec3 rimColor = vec3(0.28, 0.48, 0.90);
    vec3 col = mix(rimColor, vec3(0.80, 0.86, 0.94), pow(rim, 7.0) * 0.25);

    // Night side: suppress atmosphere to deep blue
    float nightSuppression = 0.40 + 0.60 * smoothstep(-0.15, 0.20, sunFacing);

    gl_FragColor = vec4(col, intensity * 0.20 * nightSuppression);
  }
`;

// ══════════════════════════════════════════════════════════════
// CITY LIGHTS — warm amber, night-side only, atmospheric diffusion
// Dual-layer mask: sharp cores + soft glow for realistic look.
// Object-space normals + object-space sun direction.
// ══════════════════════════════════════════════════════════════

const cityLightsVertShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalObj;

  void main() {
    vUv = uv;
    vNormalObj = normal;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

const cityLightsFragShader = /* glsl */ `
  uniform sampler2D uNightMap;
  uniform vec3 uSunDirObj;

  varying vec2 vUv;
  varying vec3 vNormalObj;

  void main() {
    vec3 N = normalize(vNormalObj);
    vec3 L = normalize(uSunDirObj);
    float NdotL = dot(N, L);

    vec3 nightTex = texture2D(uNightMap, vUv).rgb;
    float luminance = dot(nightTex, vec3(0.299, 0.587, 0.114));

    // ═══ DUAL-LAYER MASK: sharp cores + soft atmospheric diffusion ═══
    float cityMask_sharp = smoothstep(0.045, 0.22, luminance);
    float cityMask_soft  = smoothstep(0.015, 0.12, luminance) * 0.35;
    float cityMask = max(cityMask_sharp, cityMask_soft);

    // Warm amber color — toned down, not white, not dominant
    vec3 cityGlow = nightTex * vec3(1.35, 1.05, 0.50);

    // ═══ VISIBILITY: smooth transition, night-side only ═══
    float nightVis = 1.0 - smoothstep(-0.15, 0.30, NdotL);
    float termGlow = exp(-pow(NdotL / 0.28, 2.0)) * 0.10;
    float visibility = clamp(nightVis + termGlow, 0.0, 1.0);

    // ~20% intensity reduction from previous version
    float finalIntensity = 0.80;

    gl_FragColor = vec4(
      cityGlow * cityMask * visibility * finalIntensity,
      cityMask * visibility * 0.55 * finalIntensity
    );
  }
`;

// ══════════════════════════════════════════════════════════════
// ARC TRAVELING PULSE SHADER — occasional, with subtle trail
// Thin cyan line with slow-moving luminous particle + short tail.
// ══════════════════════════════════════════════════════════════

const arcVertexShader = /* glsl */ `
  attribute float aLineDistance;
  varying float vLineDistance;

  void main() {
    vLineDistance = aLineDistance;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

const arcFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOffset;
  uniform float uHasPulse;
  uniform vec3 uColor;

  varying float vLineDistance;

  void main() {
    float baseLine = 0.065;

    float pulse = 0.0;
    if (uHasPulse > 0.5) {
      // Pulse position moves along the arc
      float pulsePos = fract(uTime * 0.018 + uOffset);

      // Head: tight bright spot
      float headDist = abs(vLineDistance - pulsePos);
      headDist = min(headDist, 1.0 - headDist);
      float head = exp(-headDist * headDist * 160.0) * 0.28;

      // Trail: short soft glow behind the head
      float trailPos = pulsePos - 0.04;
      if (trailPos < 0.0) trailPos += 1.0;
      float trailDist = abs(vLineDistance - trailPos);
      trailDist = min(trailDist, 1.0 - trailDist);
      float trail = exp(-trailDist * trailDist * 50.0) * 0.08;

      pulse = head + trail;
    }

    float alpha = baseLine + pulse;
    vec3 color = mix(uColor * 0.25, vec3(1.0), pulse * 0.40);

    gl_FragColor = vec4(color, alpha);
  }
`;

// ══════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ══════════════════════════════════════════════════════════════

// Reusable sun-direction-in-object-space updater (writes to _sharedSunDirObj)
const _invMat3 = new THREE.Matrix3();
const _sunObj = new THREE.Vector3();

function updateSunDirObj(group: THREE.Object3D) {
  _invMat3.setFromMatrix4(group.matrixWorld).invert();
  _sunObj.copy(SUN_DIR).applyMatrix3(_invMat3);
  _sharedSunDirObj.copy(_sunObj);
}

function EarthMesh() {
  const dayMap = useSafeTexture('/textures/earth-blue-marble.jpg', [30, 60, 120]);

  const { gl } = useThree();
  const maxAniso = gl.capabilities.getMaxAnisotropy();
  // eslint-disable-next-line react-hooks/immutability -- Three.js Texture properties are mutable
  dayMap.anisotropy = maxAniso;
  // eslint-disable-next-line react-hooks/immutability
  dayMap.minFilter = THREE.LinearMipmapLinearFilter;
  // eslint-disable-next-line react-hooks/immutability
  dayMap.magFilter = THREE.LinearFilter;
  // eslint-disable-next-line react-hooks/immutability
  dayMap.generateMipmaps = true;

  const uniforms = useMemo(() => ({
    uDayMap: { value: dayMap },
    uSunDirObj: { value: _sharedSunDirObj },
  }), [dayMap]);

  return (
    <mesh>
      <sphereGeometry args={[R, 96, 96]} />
      <shaderMaterial
        vertexShader={earthVertexShader}
        fragmentShader={earthFragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}

function CloudMesh() {
  const cloudMap = useSafeTexture('/textures/earth-clouds.png', [255, 255, 255]);
  const { gl } = useThree();
  // eslint-disable-next-line react-hooks/immutability -- Three.js Texture properties are mutable
  cloudMap.anisotropy = gl.capabilities.getMaxAnisotropy();

  const uniforms = useMemo(() => ({
    uCloudMap: { value: cloudMap },
    uSunDirObj: { value: _sharedSunDirObj },
  }), [cloudMap]);

  // Clouds rotate at 0.90x Earth speed (relative to group)
  // Since group rotates at ROT_SPEED, the local offset gives:
  // net cloud speed = ROT_SPEED - CLOUD_ROT_OFFSET = 0.04 - 0.036 = 0.004 relative lag
  // Actually: group rotates the whole system; cloud mesh adds its own rotation.
  // Net = group.rotation.y + mesh.rotation.y. We want cloud net ≈ 0.90 * Earth net.
  // Earth net = _globalAngle + cursorOffset (from Scene).
  // Cloud net = _globalAngle + cursorOffset + mesh.rotation.y
  // We want: _globalAngle + cursorOffset + meshRot ≈ 0.90 * (_globalAngle + cursorOffset)
  // So: meshRot ≈ -0.10 * (_globalAngle + cursorOffset)
  // This means cloud mesh rotates opposite to the group at 10% of group speed.
  const meshRef = useRef<THREE.Mesh>(null);
  const cloudLocalAngle = useRef(0);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const dt = Math.min(delta, 1 / 30);
    // Rotate opposite to group at 10% of ROT_SPEED to achieve ~0.90x net
    cloudLocalAngle.current -= ROT_SPEED * 0.10 * dt;
    meshRef.current.rotation.y = cloudLocalAngle.current;
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[CLOUD_R, 48, 48]} />
      <shaderMaterial
        vertexShader={cloudVertexShader}
        fragmentShader={cloudFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function CityLightsMesh() {
  const nightMap = useSafeTexture('/textures/earth-night-nasa.png', [0, 0, 0]);
  const { gl } = useThree();
  // eslint-disable-next-line react-hooks/immutability -- Three.js Texture properties are mutable
  nightMap.anisotropy = gl.capabilities.getMaxAnisotropy();

  const uniforms = useMemo(() => ({
    uNightMap: { value: nightMap },
    uSunDirObj: { value: _sharedSunDirObj },
  }), [nightMap]);

  return (
    <mesh>
      <sphereGeometry args={[R * 1.002, 64, 64]} />
      <shaderMaterial
        vertexShader={cityLightsVertShader}
        fragmentShader={cityLightsFragShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

function AtmosphereMesh() {
  const uniforms = useMemo(() => ({
    uSunDirWorld: { value: SUN_DIR },
  }), []);

  return (
    <mesh>
      <sphereGeometry args={[ATMO_RIM, 48, 48]} />
      <shaderMaterial
        vertexShader={atmoVertexShader}
        fragmentShader={atmoFragmentShader}
        uniforms={uniforms}
        transparent
        side={THREE.FrontSide}
        depthWrite={false}
      />
    </mesh>
  );
}

// ── Node point: tiny cyan-white dot + soft pulse ring + minimal glow ──

function NodePoint({
  position,
  index,
}: {
  position: THREE.Vector3;
  index: number;
}) {
  const coreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  const pos = useMemo(
    () => position.clone().multiplyScalar(R * 1.003),
    [position],
  );

  const ringQuat = useMemo(() => {
    const outward = pos.clone().normalize();
    return new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      outward,
    );
  }, [pos]);

  // Precompute which region this globe marker represents (for bidirectional hover)
  const correspondingRegion = useMemo(() => {
    for (const [regionIdx, markerIdx] of Object.entries(REGION_TO_GLOBE_MARKER)) {
      if (markerIdx === index) return Number(regionIdx);
    }
    return null;
  }, [index]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const phase = index * 2.1;

    // Check if this marker's corresponding region card is being hovered
    const { hoveredRegionIndex, hoverSource } = useMarketInteraction.getState();
    const isHighlighted = hoveredRegionIndex !== null &&
      hoverSource === 'card' &&
      correspondingRegion === hoveredRegionIndex;
    const hBoost = isHighlighted ? 2.2 : 1.0;

    // Subtle pulse — very restrained, brighter when highlighted
    const pulse = (0.88 + Math.sin(t * 0.8 + phase) * 0.12) * hBoost;
    if (coreRef.current) {
      coreRef.current.scale.setScalar(pulse);
      (coreRef.current.material as THREE.MeshBasicMaterial).opacity =
        Math.min(1.0, (0.75 + Math.sin(t * 0.8 + phase) * 0.12) * hBoost);
    }

    // Expanding ring — brighter when highlighted
    if (ringRef.current) {
      const cycle = ((t * 0.7 + phase * 0.5) % 6.0) / 6.0;
      const ringScale = 1.0 + cycle * 3.0;
      ringRef.current.scale.setScalar(ringScale);
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity =
        (0.12 * (1.0 - cycle) * (1.0 - cycle)) * hBoost;
    }

    // Soft glow halo — more visible when highlighted
    if (glowRef.current) {
      const s = pulse * (isHighlighted ? 3.0 : 2.0);
      glowRef.current.scale.setScalar(s);
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity =
        (isHighlighted ? 0.08 : 0.025) + Math.sin(t * 0.8 + phase) * 0.012;
    }
  });

  return (
    <group position={pos}>
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.012, 8, 8]} />
        <meshBasicMaterial color="#EEF6FF" transparent opacity={0.80} />
      </mesh>
      <mesh ref={ringRef} quaternion={ringQuat}>
        <ringGeometry args={[0.014, 0.020, 24]} />
        <meshBasicMaterial
          color={CYAN}
          transparent
          opacity={0.12}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.012, 8, 8]} />
        <meshBasicMaterial
          color={CYAN}
          transparent
          opacity={0.035}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/** Single arc with occasional traveling light pulse + subtle trail */
function PulseArc({
  from,
  to,
  height,
  index,
  hasPulse = false,
}: {
  from: THREE.Vector3;
  to: THREE.Vector3;
  height: number;
  index: number;
  hasPulse?: boolean;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const { geometry } = useMemo(() => {
    const curve = createArcCurve(from, to, height);
    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.0007, 4, false);
    const posAttr = tubeGeo.getAttribute('position');
    const lineDist = new Float32Array(posAttr.count);

    for (let i = 0; i < posAttr.count; i++) {
      lineDist[i] = i / (posAttr.count - 1);
    }

    tubeGeo.setAttribute('aLineDistance', new THREE.BufferAttribute(lineDist, 1));
    return { geometry: tubeGeo };
  }, [from, to, height]);

  const uniforms = useMemo(() => ({
    uTime:     { value: 0 },
    uOffset:   { value: index * 0.22 },
    uHasPulse: { value: hasPulse ? 1.0 : 0.0 },
    uColor:    { value: new THREE.Color(CYAN) },
  }), [index, hasPulse]);

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  return (
    <mesh geometry={geometry}>
      <shaderMaterial
        ref={matRef}
        vertexShader={arcVertexShader}
        fragmentShader={arcFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={true}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

// ── Network layer: strategic connections + delayed fade-in ──

function NetworkLayer() {
  const groupRef = useRef<THREE.Group>(null);
  const startTime = useRef(-1);

  const cities = useMemo(() => [
    { lat: 51.5, lng: -0.1 },
    { lat: 25.2, lng: 55.3 },
    { lat: 24.7, lng: 46.7 },
    { lat: -1.3, lng: 36.8 },
    { lat: -26.2, lng: 28.0 },
    { lat: 6.5, lng: 3.4 },
    { lat: 30.0, lng: 31.2 },
    { lat: 19.1, lng: 72.9 },
    { lat: 32.1, lng: 34.8 },
  ], []);

  // Only 3 of 7 arcs have pulses — occasional, not everywhere
  const connections: [number, number, number, boolean][] = useMemo(() => [
    [0, 1, 0.60, true],   // London → Dubai (pulse)
    [1, 2, 0.22, false],  // Dubai → Riyadh
    [1, 3, 0.48, false],  // Dubai → Nairobi
    [1, 7, 0.42, true],   // Dubai → Mumbai (pulse)
    [3, 4, 0.42, false],  // Nairobi → Johannesburg
    [5, 3, 0.38, true],   // Lagos → Nairobi (pulse)
    [6, 1, 0.35, false],  // Cairo → Dubai
  ], []);

  const cityPositions = useMemo(
    () => cities.map(c => latLngToVec3(c.lat, c.lng, R).normalize()),
    [cities],
  );

  const nodeIndices = useMemo(() => {
    const set = new Set<number>();
    connections.forEach(([a, b]) => { set.add(a); set.add(b); });
    return Array.from(set);
  }, [connections]);

  // Delayed fade-in: markers appear 3s after mount (after globe fades in)
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    if (startTime.current < 0) startTime.current = clock.getElapsedTime();
    const elapsed = clock.getElapsedTime() - startTime.current;
    // Smooth scale from 0 to 1 between 3.0s and 4.5s after mount
    const fadeIn = smoothstep(3.0, 4.5, elapsed);
    groupRef.current.scale.setScalar(fadeIn);
  });

  return (
    <group ref={groupRef}>
      {connections.map(([fi, ti, h, p], i) => (
        <PulseArc
          key={`arc-${i}`}
          from={cityPositions[fi]}
          to={cityPositions[ti]}
          height={h}
          index={i}
          hasPulse={p}
        />
      ))}
      {nodeIndices.map(idx => (
        <NodePoint
          key={`node-${idx}`}
          position={cityPositions[idx]}
          index={idx}
        />
      ))}
    </group>
  );
}

// ── Hover tracker: projects node positions to screen for tooltips ──
// Throttled to every 5th frame; zero-alloc projection

const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _nodeNormal = new THREE.Vector3();
const _viewDir = new THREE.Vector3();

function HoverTracker({
  groupRef,
  onHover,
}: {
  groupRef: React.RefObject<THREE.Group | null>;
  onHover: (info: {
    index: number;
    screenX: number;
    screenY: number;
    name: string;
    date: string;
    event: string;
    label: string;
  } | null) => void;
}) {
  const { camera, gl } = useThree();
  const mouseNDC = useRef({ x: 0, y: 0 });
  const smoothMouse = useRef({ x: 0, y: 0 });
  const hoveredRef = useRef<number | null>(null);
  const frameCount = useRef(0);

  const cities = useMemo(() => [
    { lat: 51.5, lng: -0.1 },
    { lat: 25.2, lng: 55.3 },
    { lat: 24.7, lng: 46.7 },
    { lat: -1.3, lng: 36.8 },
    { lat: -26.2, lng: 28.0 },
    { lat: 6.5, lng: 3.4 },
    { lat: 30.0, lng: 31.2 },
    { lat: 19.1, lng: 72.9 },
    { lat: 32.1, lng: 34.8 },
  ], []);

  const nodeWorldPositions = useMemo(
    () => cities.map(c => latLngToVec3(c.lat, c.lng, R * 1.003).normalize()),
    [cities],
  );

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      mouseNDC.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNDC.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    gl.domElement.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => gl.domElement.removeEventListener('pointermove', onPointerMove);
  }, [gl.domElement]);

  useFrame(() => {
    // Throttle: only check hover every 5 frames
    frameCount.current++;
    if (frameCount.current % 5 !== 0) return;

    if (!groupRef.current) return;

    smoothMouse.current.x += (mouseNDC.current.x - smoothMouse.current.x) * 0.12;
    smoothMouse.current.y += (mouseNDC.current.y - smoothMouse.current.y) * 0.12;

    let closestIdx: number | null = null;
    let closestDist = Infinity;

    // Pre-compute view direction once (no .clone() allocation)
    _viewDir.copy(camera.position).normalize();

    for (let i = 0; i < nodeWorldPositions.length; i++) {
      _v3A.copy(nodeWorldPositions[i]).applyMatrix4(groupRef.current.matrixWorld);

      // Reuse pre-allocated vector
      _nodeNormal.copy(_v3A).normalize();
      const facing = _nodeNormal.dot(_viewDir);

      // Only show tooltip for markers on the visible hemisphere
      if (facing < 0.15) continue;

      _v3A.project(camera);

      const dx = _v3A.x - smoothMouse.current.x;
      const dy = _v3A.y - smoothMouse.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 0.08 && dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }

    if (closestIdx !== hoveredRef.current) {
      hoveredRef.current = closestIdx;

      if (closestIdx !== null) {
        // Bidirectional: notify cards if this marker maps to a region
        const { hoverSource } = useMarketInteraction.getState();
        if (hoverSource !== 'card') {
          const regionIdx = GLOBE_MARKER_TO_REGION[closestIdx];
          if (regionIdx !== undefined) {
            useMarketInteraction.getState().setHoveredRegion(regionIdx, 'globe');
          }
        }

        _v3B.copy(nodeWorldPositions[closestIdx]).applyMatrix4(groupRef.current.matrixWorld);
        _v3B.project(camera);

        const rect = gl.domElement.getBoundingClientRect();
        const sx = (_v3B.x * 0.5 + 0.5) * rect.width;
        const sy = (-_v3B.y * 0.5 + 0.5) * rect.height;

        onHover({
          index: closestIdx,
          screenX: sx,
          screenY: sy,
          name: CITY_DATA[closestIdx].name,
          date: CITY_DATA[closestIdx].date,
          event: CITY_DATA[closestIdx].event,
          label: CITY_DATA[closestIdx].label,
        });
      } else {
        // Bidirectional: clear only if we were the source
        const { hoverSource } = useMarketInteraction.getState();
        if (hoverSource === 'globe') {
          useMarketInteraction.getState().setHoveredRegion(null);
        }
        onHover(null);
      }
    }
  });

  return null;
}

// ── Camera rig: extremely slow cinematic drift + cursor parallax ──
// Camera stays mostly stationary. Movement is subtle and monumental.

function CameraRig() {
  useFrame(({ camera, pointer, clock }: RootState) => {
    const t = clock.getElapsedTime();
    const breathX = Math.sin(t * 0.055) * 0.006 + Math.sin(t * 0.032) * 0.002;
    const breathY = Math.cos(t * 0.04) * 0.004 + Math.cos(t * 0.025) * 0.0015;
    const targetX = pointer.x * 0.020 + breathX;
    const targetY = 0.1 + pointer.y * 0.006 + breathY;
    camera.position.x += (targetX - camera.position.x) * 0.003;
    camera.position.y += (targetY - camera.position.y) * 0.003;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

// ── Master scene — SINGLE coherent animation loop ──
// Updates: rotation, cloud, sun dir, marker positions, pulses, stars, camera.

function Scene({
  autoRotateSpeed,
  groupRef,
  onNodeHover,
}: {
  autoRotateSpeed: number;
  groupRef: React.RefObject<THREE.Group | null>;
  onNodeHover: (info: {
    index: number;
    screenX: number;
    screenY: number;
    name: string;
    date: string;
    event: string;
    label: string;
  } | null) => void;
}) {
  useFrame(({ pointer }, delta) => {
    if (!groupRef.current) return;

    // Clamp delta to prevent huge jumps after scroll re-entry
    const dt = Math.min(delta, 1 / 30);

    // ═══ PRIMARY ROTATION (module-level angle, persists across unmount) ═══
    _globalAngle += ROT_SPEED * autoRotateSpeed * dt;
    _lastTick = performance.now(); // keep background tick in sync

    // Cursor parallax: subtle offset on Y rotation (does NOT stop auto-rotation)
    const cursorOffset = pointer.x * 0.02;
    groupRef.current.rotation.y = _globalAngle + cursorOffset;

    // Subtle tilt toward cursor — 1-2 degrees, physically natural
    const targetTiltX = pointer.y * 0.022;
    const targetTiltZ = pointer.x * -0.010;
    groupRef.current.rotation.x += (targetTiltX - groupRef.current.rotation.x) * 0.003;
    groupRef.current.rotation.z += (targetTiltZ - groupRef.current.rotation.z) * 0.003;

    // Floating motion — very subtle vertical oscillation
    groupRef.current.position.y = Math.sin(_globalAngle * 1.5) * 0.005;

    // Force matrix update so object-space sun dir stays in sync
    groupRef.current.updateMatrixWorld(true);

    // ═══ SINGLE sun-dir computation per frame ═══
    updateSunDirObj(groupRef.current);
  });

  return (
    <>
      {/* Lighting — world-space, for standard Three.js materials only */}
      <hemisphereLight args={['#1a2d45', '#000004', 0.08]} />
      <directionalLight
        position={[SUN_DIR.x * 12, SUN_DIR.y * 12, SUN_DIR.z * 12]}
        intensity={1.4}
        color="#EFF3F8"
      />
      <ambientLight intensity={0.015} color="#101824" />

      {/* Earth group — everything rotates as a whole */}
      <group ref={groupRef} rotation={[0.08, -0.4, 0]}>
        <EarthMesh />
        <CityLightsMesh />
        <CloudMesh />
        <NetworkLayer />
        <AtmosphereMesh />
      </group>

      <CameraRig />
      <HoverTracker groupRef={groupRef} onHover={onNodeHover} />
    </>
  );
}



// ── Main Export ────────────────────────────────────────────────

function PremiumGlobe({ className, autoRotateSpeed = 1.0, onNodeHover }: PremiumGlobeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hoverInfo, setHoverInfo] = useState<{
    index: number;
    screenX: number;
    screenY: number;
    name: string;
    date: string;
    event: string;
    label: string;
  } | null>(null);

  const stableOnHover = useCallback(
    (info: {
      index: number;
      screenX: number;
      screenY: number;
      name: string;
      date: string;
      event: string;
      label: string;
    } | null) => {
      setHoverInfo(info);
      onNodeHover?.(info);
    },
    [onNodeHover],
  );

  return (
    <div className={className} style={{ background: 'transparent' }}>
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        <Canvas
          dpr={1}
          frameloop="always"
          gl={{
            antialias: false,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
          }}
          style={{ background: 'transparent' }}
          camera={{ position: [0, 0.1, 8.5], fov: 42, near: 0.1, far: 200 }}
        >
          <Scene
            autoRotateSpeed={autoRotateSpeed}
            groupRef={groupRef}
            onNodeHover={stableOnHover}
          />
        </Canvas>

        {/* Premium glass tooltip — event info */}
        {hoverInfo && (
          <div
            className="pointer-events-none"
            style={{
              position: 'absolute',
              left: hoverInfo.screenX,
              top: hoverInfo.screenY - 72,
              transform: 'translateX(-50%)',
              zIndex: 30,
            }}
          >
            <div
              style={{
                background: 'rgba(8, 12, 22, 0.72)',
                backdropFilter: 'blur(28px)',
                WebkitBackdropFilter: 'blur(28px)',
                border: '0.5px solid rgba(110, 231, 255, 0.10)',
                borderRadius: '10px',
                padding: '10px 16px',
                boxShadow: '0 6px 24px rgba(0, 0, 0, 0.45), inset 0 0.5px 0 rgba(255,255,255,0.03)',
                minWidth: '140px',
              }}
            >
              {/* City name */}
              <div
                style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'rgba(255, 255, 255, 0.92)',
                  letterSpacing: '0.02em',
                  marginBottom: '3px',
                }}
              >
                {hoverInfo.name}
              </div>
              {/* Event date */}
              <div
                style={{
                  fontSize: '9px',
                  color: 'rgba(110, 231, 255, 0.50)',
                  letterSpacing: '0.06em',
                  marginBottom: '2px',
                }}
              >
                {hoverInfo.date}
              </div>
              {/* Event name */}
              <div
                style={{
                  fontSize: '8.5px',
                  color: 'rgba(200, 210, 220, 0.50)',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                }}
              >
                {hoverInfo.event}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
