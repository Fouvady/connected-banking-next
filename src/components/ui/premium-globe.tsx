'use client';

/* ═══════════════════════════════════════════════════════════════════
   PremiumGlobe — Corrected cinematic 3D Earth.

   Rendering fixes applied:
   - Uses the REAL Blue Marble texture (not broken 8K stub)
   - Earth shader: preserves texture colors, proper day/night blend
   - City lights: separate mesh ONLY (not doubled in earth shader)
   - Rotation: 0.04 rad/s, frame-rate independent via delta time
   - Coordinate spaces: world-space normals vs world-space sun (correct)
   - Clouds: independent rotation, slightly slower than Earth
   - Night side: deep blue ambient preserves sphere shape
   ═══════════════════════════════════════════════════════════════════ */

import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree, type RootState } from '@react-three/fiber';
import * as THREE from 'three';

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
}

export { PremiumGlobe };
export default PremiumGlobe;

// ── Constants ──────────────────────────────────────────────────

const R = 2.55;
const CLOUD_R = R * 1.012;
const ATMO_RIM = R * 1.018;
const CYAN = '#6EE7FF';

// FIXED sun direction — stable in WORLD SPACE.
// The Earth group rotates through this fixed light.
// This creates a naturally moving terminator.
const SUN_DIR = new THREE.Vector3(-0.7, 0.35, 0.6).normalize();

// 0.04 rad/s ≈ one full revolution every 157 seconds.
// Clearly perceptible, slow, cinematic.
const ROT_SPEED = 0.04;

// City data for tooltips
const CITY_DATA = [
  { name: 'London', label: 'European Gateway' },
  { name: 'Dubai', label: 'Global Hub' },
  { name: 'Riyadh', label: 'Regional Center' },
  { name: 'Nairobi', label: 'East Africa Hub' },
  { name: 'Johannesburg', label: 'Southern Africa Hub' },
  { name: 'Lagos', label: 'West Africa Hub' },
  { name: 'Cairo', label: 'North Africa Hub' },
  { name: 'Mumbai', label: 'South Asia Hub' },
  { name: 'Tel Aviv', label: 'Innovation Center' },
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

// ══════════════════════════════════════════════════════════════
// EARTH SHADER — Correct lighting pipeline
//
// DESIGN PRINCIPLES:
// 1. The Blue Marble texture IS the correct appearance.
//    We do NOT replace or heavily grade its colors.
// 2. Day side: texture × diffuse lighting. Clear, readable.
// 3. Night side: texture × deep blue ambient (shape visible)
//    + city lights added by SEPARATE mesh (not here).
// 4. Terminator: warm orange scattering for atmospheric realism.
// 5. Specular: only on ocean, subtle.
//
// COORDINATE SPACES:
// - vNormalW = world-space normal (rotates with Earth group)
// - uSunDir = world-space sun direction (FIXED)
// - cameraPosition = world-space camera (FIXED)
// → dot(N, L) correctly produces a moving terminator.
// ══════════════════════════════════════════════════════════════

const earthVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPositionW;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vPositionW = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const earthFragmentShader = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform vec3 uSunDir;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPositionW;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vPositionW);

    float NdotL = dot(N, L);

    // ── Sample the REAL Earth texture ──
    vec3 texColor = texture2D(uDayMap, vUv).rgb;

    // ── DAY/NIGHT FACTOR ──
    // smoothstep creates a natural DUSK → NIGHT → DAY transition.
    // Full night below NdotL = -0.15, full day above NdotL = 0.30.
    float dayFactor = smoothstep(-0.15, 0.30, NdotL);

    // ════════════════════════════════
    // DAY SIDE — clear, readable lighting
    // ════════════════════════════════
    // Wrap diffuse: soft illumination that wraps slightly around the sphere
    float NdotL_wrap = (NdotL + 0.25) / 1.25;
    float diffuse = clamp(NdotL_wrap, 0.0, 1.0);
    // Soft rolloff (Oren-Nayar-like) for natural falloff
    diffuse = diffuse / (diffuse + 0.06);

    // Ambient floor prevents completely black shadows
    vec3 dayLit = texColor * (0.08 + 0.92 * diffuse);

    // ════════════════════════════════
    // OCEAN SPECULAR — subtle, day side only
    // ════════════════════════════════
    // Detect ocean: blue channel dominates
    float oceanMask = smoothstep(0.0, 0.10, texColor.b - max(texColor.r * 1.1, texColor.g));

    vec3 H = normalize(L + V);
    // Tight sun glint on water surface
    float specTight = pow(max(dot(N, H), 0.0), 200.0) * 0.12 * oceanMask * dayFactor;
    // Broad subtle sky reflection
    float specBroad = pow(max(dot(N, H), 0.0), 16.0) * 0.02 * oceanMask * dayFactor;

    dayLit += vec3(1.0, 0.97, 0.90) * specTight;
    dayLit += vec3(0.45, 0.55, 0.75) * specBroad;

    // ════════════════════════════════
    // NIGHT SIDE — sphere shape always visible
    // ════════════════════════════════
    // Deep blue ambient: retains shape, never pure black
    vec3 nightAmbient = texColor * vec3(0.025, 0.030, 0.058);

    // City lights are handled by a SEPARATE additive mesh.
    // Do NOT blend them here to avoid doubling.

    vec3 nightSide = nightAmbient;

    // ════════════════════════════════
    // BLEND DAY ↔ NIGHT
    // ════════════════════════════════
    vec3 color = mix(nightSide, dayLit, dayFactor);

    // ════════════════════════════════
    // TERMINATOR SCATTERING — warm orange/amber twilight
    // ════════════════════════════════
    float scatter = exp(-pow(NdotL / 0.28, 2.0));
    color += vec3(0.28, 0.10, 0.02) * scatter * 0.22;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// ══════════════════════════════════════════════════════════════
// CLOUD SHADER — translucent, independently rotating
// ══════════════════════════════════════════════════════════════

const cloudVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;

  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

const cloudFragmentShader = /* glsl */ `
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDir;

  varying vec2 vUv;
  varying vec3 vNormalW;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 L = normalize(uSunDir);
    float NdotL = dot(N, L);

    // Lighting: smooth transition
    float light = smoothstep(-0.15, 0.40, NdotL);

    // Cloud texture → alpha (soft edges)
    float cloudAlpha = texture2D(uCloudMap, vUv).r;
    cloudAlpha = smoothstep(0.06, 0.82, cloudAlpha);

    // Brightness: lit by sun on day side
    float brightness = 0.03 + 0.97 * light;
    vec3 cloudColor = vec3(brightness);

    // Warm terminator scattering
    float cloudScatter = exp(-pow(NdotL / 0.26, 2.0)) * 0.28;
    cloudColor += vec3(0.28, 0.10, 0.02) * cloudScatter;

    // Cool tint on night side
    cloudColor += vec3(0.004, 0.008, 0.018) * (1.0 - light);

    gl_FragColor = vec4(cloudColor, cloudAlpha * 0.25);
  }
`;

// ══════════════════════════════════════════════════════════════
// ATMOSPHERE — thin Fresnel rim, physically convincing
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
  uniform vec3 uSunDir;

  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // Fresnel — thin blue atmospheric rim
    float rim = 1.0 - max(dot(V, N), 0.0);
    float intensity = pow(rim, 3.8);

    // Sun-side bias: brighter where sun hits
    float sunFacing = max(dot(N, L), 0.0);
    intensity *= 0.40 + 0.60 * sunFacing;

    // Pure blue rim — thin, realistic
    vec3 rimColor = vec3(0.30, 0.50, 0.92);
    // Slightly brighter white at extreme limb edge
    vec3 col = mix(rimColor, vec3(0.82, 0.88, 0.96), pow(rim, 6.0) * 0.30);

    gl_FragColor = vec4(col, intensity * 0.22);
  }
`;

// ══════════════════════════════════════════════════════════════
// CITY LIGHTS SHADER — warm amber, night-side ONLY
// ══════════════════════════════════════════════════════════════

const cityLightsVertShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;

  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

const cityLightsFragShader = /* glsl */ `
  uniform sampler2D uNightMap;
  uniform vec3 uSunDir;

  varying vec2 vUv;
  varying vec3 vNormalW;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 L = normalize(uSunDir);
    float NdotL = dot(N, L);

    vec3 nightTex = texture2D(uNightMap, vUv).rgb;

    // Detect populated areas (city lights in the texture)
    float luminance = dot(nightTex, vec3(0.299, 0.587, 0.114));
    float cityMask = smoothstep(0.030, 0.18, luminance);

    // Warm amber/golden color
    vec3 cityGlow = nightTex * vec3(3.0, 2.2, 1.0);

    // Visibility: ONLY on the night side, smooth transition
    // Matches earth shader's dayFactor range
    float nightVis = 1.0 - smoothstep(-0.15, 0.30, NdotL);
    // Subtle warm glow in terminator zone
    float termGlow = exp(-pow(NdotL / 0.26, 2.0)) * 0.25;

    float visibility = clamp(nightVis + termGlow, 0.0, 1.0);

    gl_FragColor = vec4(cityGlow * cityMask * visibility, cityMask * visibility * 0.85);
  }
`;

// ══════════════════════════════════════════════════════════════
// ARC TRAVELING PULSE SHADER — ultra-subtle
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
    float baseLine = 0.08;

    float pulse = 0.0;
    if (uHasPulse > 0.5) {
      float pulsePos = fract(uTime * 0.025 + uOffset);
      float dist = abs(vLineDistance - pulsePos);
      dist = min(dist, 1.0 - dist);
      pulse = exp(-dist * dist * 140.0) * 0.35;
    }

    float alpha = baseLine + pulse;
    vec3 color = mix(uColor * 0.30, vec3(1.0), pulse * 0.45);

    gl_FragColor = vec4(color, alpha);
  }
`;

// ══════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ══════════════════════════════════════════════════════════════

function EarthMesh() {
  // Use the REAL Blue Marble texture (2.5MB), not the broken 8K stub.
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
    uSunDir: { value: SUN_DIR.clone() },
  }), [dayMap]);

  return (
    <mesh>
      <sphereGeometry args={[R, 128, 128]} />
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
  // eslint-disable-next-line react-hooks/immutability
  cloudMap.anisotropy = gl.capabilities.getMaxAnisotropy();

  const uniforms = useMemo(() => ({
    uCloudMap: { value: cloudMap },
    uSunDir:   { value: SUN_DIR.clone() },
  }), [cloudMap]);

  // Track cloud angle independently — drifts slightly slower than Earth
  const cloudAngle = useRef(0);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (meshRef.current) {
      // Clouds drift -0.003 rad/s relative to Earth surface.
      // Since the group already rotates Earth at ROT_SPEED,
      // the cloud's own rotation is RELATIVE to the group.
      cloudAngle.current -= 0.003 * delta;
      meshRef.current.rotation.y = cloudAngle.current;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[CLOUD_R, 64, 64]} />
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
  // eslint-disable-next-line react-hooks/immutability
  nightMap.anisotropy = gl.capabilities.getMaxAnisotropy();

  const uniforms = useMemo(() => ({
    uNightMap: { value: nightMap },
    uSunDir:   { value: SUN_DIR.clone() },
  }), [nightMap]);

  return (
    <mesh>
      <sphereGeometry args={[R * 1.002, 128, 128]} />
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
    uSunDir: { value: SUN_DIR.clone() },
  }), []);

  return (
    <mesh>
      <sphereGeometry args={[ATMO_RIM, 64, 64]} />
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

// ── Node point: tiny dot + soft pulse ring + minimal glow ──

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

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const phase = index * 2.1;

    // Core: very gentle breathing
    const pulse = 0.85 + Math.sin(t * 1.0 + phase) * 0.15;
    if (coreRef.current) {
      coreRef.current.scale.setScalar(pulse);
      (coreRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.80 + Math.sin(t * 1.0 + phase) * 0.15;
    }

    // Pulse ring: expands every 5 seconds, very subtle
    if (ringRef.current) {
      const cycle = ((t + phase * 0.5) % 5.0) / 5.0;
      const ringScale = 1.0 + cycle * 3.5;
      ringRef.current.scale.setScalar(ringScale);
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.18 * (1.0 - cycle) * (1.0 - cycle);
    }

    // Soft glow: extremely subtle
    if (glowRef.current) {
      const s = pulse * 2.2;
      glowRef.current.scale.setScalar(s);
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.03 + Math.sin(t * 1.0 + phase) * 0.015;
    }
  });

  return (
    <group position={pos}>
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.014, 8, 8]} />
        <meshBasicMaterial color="#EEF6FF" transparent opacity={0.85} />
      </mesh>
      <mesh ref={ringRef} quaternion={ringQuat}>
        <ringGeometry args={[0.016, 0.022, 24]} />
        <meshBasicMaterial
          color={CYAN}
          transparent
          opacity={0.18}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.014, 8, 8]} />
        <meshBasicMaterial
          color={CYAN}
          transparent
          opacity={0.04}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/** Single arc with slow traveling light pulse */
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
    const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.0008, 4, false);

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
    uOffset:   { value: index * 0.18 },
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

// ── Network layer: strategic connections ──

function NetworkLayer() {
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

  // 7 key connections — meaningful, not excessive
  const connections: [number, number, number, number][] = useMemo(() => [
    [0, 1, 0.60, 1],  // London → Dubai
    [1, 2, 0.22, 1],  // Dubai → Riyadh
    [1, 3, 0.48, 1],  // Dubai → Nairobi
    [1, 7, 0.42, 1],  // Dubai → Mumbai
    [3, 4, 0.42, 1],  // Nairobi → Johannesburg
    [5, 3, 0.38, 1],  // Lagos → Nairobi
    [6, 1, 0.35, 1],  // Cairo → Dubai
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

  return (
    <group>
      {connections.map(([fi, ti, h, p], i) => (
        <PulseArc
          key={`arc-${i}`}
          from={cityPositions[fi]}
          to={cityPositions[ti]}
          height={h}
          index={i}
          hasPulse={p === 1}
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

const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();

function HoverTracker({
  groupRef,
  onHover,
}: {
  groupRef: React.RefObject<THREE.Group | null>;
  onHover: (info: { index: number; screenX: number; screenY: number; name: string; label: string } | null) => void;
}) {
  const { camera, gl } = useThree();
  const mouseNDC = useRef({ x: 0, y: 0 });
  const smoothMouse = useRef({ x: 0, y: 0 });
  const hoveredRef = useRef<number | null>(null);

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
    if (!groupRef.current) return;

    smoothMouse.current.x += (mouseNDC.current.x - smoothMouse.current.x) * 0.08;
    smoothMouse.current.y += (mouseNDC.current.y - smoothMouse.current.y) * 0.08;

    let closestIdx: number | null = null;
    let closestDist = Infinity;

    for (let i = 0; i < nodeWorldPositions.length; i++) {
      _v3A.copy(nodeWorldPositions[i]).applyMatrix4(groupRef.current.matrixWorld);

      const nodeNormal = _v3A.clone().normalize();
      const viewDir = camera.position.clone().normalize();
      const facing = nodeNormal.dot(viewDir);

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
          label: CITY_DATA[closestIdx].label,
        });
      } else {
        onHover(null);
      }
    }
  });

  return null;
}

// ── Camera rig: extremely slow cinematic drift + cursor parallax ──

function CameraRig() {
  useFrame(({ camera, pointer, clock }: RootState) => {
    const t = clock.getElapsedTime();
    // Extremely slow organic drift — nearly imperceptible
    const breathX = Math.sin(t * 0.06) * 0.008 + Math.sin(t * 0.035) * 0.003;
    const breathY = Math.cos(t * 0.045) * 0.005 + Math.cos(t * 0.03) * 0.002;
    // Mouse-reactive parallax — extremely subtle
    const targetX = pointer.x * 0.025 + breathX;
    const targetY = 0.1 + pointer.y * 0.008 + breathY;
    camera.position.x += (targetX - camera.position.x) * 0.004;
    camera.position.y += (targetY - camera.position.y) * 0.004;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

// ── Master scene ──

function Scene({
  autoRotateSpeed,
  groupRef,
  onNodeHover,
}: {
  autoRotateSpeed: number;
  groupRef: React.RefObject<THREE.Group | null>;
  onNodeHover: (info: { index: number; screenX: number; screenY: number; name: string; label: string } | null) => void;
}) {
  // Accumulated rotation angle — NEVER reset, only incremented.
  const angle = useRef(-0.4);

  useFrame(({ pointer }, delta) => {
    if (!groupRef.current) return;

    // ═══ PRIMARY ROTATION ═══
    // Frame-rate independent: angle += speed × delta
    // This ensures consistent rotation regardless of FPS.
    angle.current += ROT_SPEED * autoRotateSpeed * delta;

    // Cursor adds a SMALL secondary offset (±1.1° max).
    // This does NOT replace or reset the primary rotation.
    const cursorOffset = pointer.x * 0.02;
    groupRef.current.rotation.y = angle.current + cursorOffset;

    // Subtle tilt from mouse — secondary, does not affect Y rotation
    const targetTiltX = pointer.y * 0.015;
    const targetTiltZ = pointer.x * -0.005;
    groupRef.current.rotation.x += (targetTiltX - groupRef.current.rotation.x) * 0.004;
    groupRef.current.rotation.z += (targetTiltZ - groupRef.current.rotation.z) * 0.004;

    // Barely perceptible floating motion
    groupRef.current.position.y = Math.sin(angle.current * 1.5) * 0.006;
  });

  return (
    <>
      {/* Lighting — matches fixed sun direction in WORLD SPACE */}
      <hemisphereLight args={['#1e3350', '#000004', 0.10]} />
      <directionalLight
        position={[SUN_DIR.x * 12, SUN_DIR.y * 12, SUN_DIR.z * 12]}
        intensity={1.6}
        color="#F0F4FA"
      />
      <ambientLight intensity={0.02} color="#141c28" />
      <directionalLight
        position={[5.0, -1.0, 6.0]}
        intensity={0.05}
        color="#142244"
      />

      {/* Earth group — rotates as a whole */}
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
  const [hoverInfo, setHoverInfo] = useState<{ index: number; screenX: number; screenY: number; name: string; label: string } | null>(null);

  const stableOnHover = useCallback(
    (info: { index: number; screenX: number; screenY: number; name: string; label: string } | null) => {
      setHoverInfo(info);
      onNodeHover?.(info);
    },
    [onNodeHover],
  );

  return (
    <div className={className} style={{ background: 'transparent' }}>
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        <Canvas
          dpr={[1, 1.5]}
          frameloop="always"
          gl={{
            antialias: false,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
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

        {/* VisionOS-style glass tooltip */}
        {hoverInfo && (
          <div
            className="pointer-events-none"
            style={{
              position: 'absolute',
              left: hoverInfo.screenX,
              top: hoverInfo.screenY - 60,
              transform: 'translateX(-50%)',
              zIndex: 30,
            }}
          >
            <div
              style={{
                background: 'rgba(10, 15, 25, 0.65)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                border: '0.5px solid rgba(110, 231, 255, 0.12)',
                borderRadius: '10px',
                padding: '8px 14px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4), inset 0 0.5px 0 rgba(255,255,255,0.04)',
              }}
            >
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'rgba(255, 255, 255, 0.92)',
                  letterSpacing: '0.03em',
                  marginBottom: '2px',
                }}
              >
                {hoverInfo.name}
              </div>
              <div
                style={{
                  fontSize: '9px',
                  color: 'rgba(110, 231, 255, 0.55)',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                {hoverInfo.label}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
