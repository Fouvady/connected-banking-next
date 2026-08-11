'use client';

/* ═══════════════════════════════════════════════════════════════════
   PremiumGlobe — Optimized cinematic 3D Earth.

   Performance & visual fixes:
   - Lower polygon counts (96/64/48) for smooth 60fps
   - Night ambient raised: sphere shape always visible, never pure black
   - City lights toned down: warm accent, not dominant light source
   - Globe pauses rendering when off-screen (frameloop + IntersectionObserver)
   - HoverTracker throttled to every 3rd frame
   - Coordinate spaces: object-space normals + object-space sun = correct
     terminator that visibly sweeps across the texture as Earth rotates.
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
  onNodeHover?: (info: { index: number; screenX: number; screenY: number; name: string; label: string } | null) => void;
}

export { PremiumGlobe };
export default PremiumGlobe;

// ── Constants ──────────────────────────────────────────────────

const R = 2.55;
const CLOUD_R = R * 1.012;
const ATMO_RIM = R * 1.018;
const CYAN = '#6EE7FF';

// Sun direction in WORLD SPACE — fixed, like a real distant star.
const SUN_DIR = new THREE.Vector3(-0.7, 0.35, 0.6).normalize();

// 0.04 rad/s ≈ one full revolution every 157 seconds.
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
// EARTH SHADER — Object-space normals + object-space sun
//
// KEY FIX: We pass the sun direction in OBJECT SPACE (not world space).
// The vertex shader keeps normals in object space (just `normal`, not
// transformed). The CPU inverts the group's rotation matrix each frame
// and passes the rotated sun direction as uSunDirObj.
//
// This means: dot(objectNormal, objectSunDir) changes as the group
// rotates, because the sun direction in object space sweeps around.
// The terminator visibly moves across the texture. ✓
//
// LIGHTING:
// - Day side: texture × diffuse + 0.12 ambient floor
// - Night side: texture × deep blue ambient (0.07), shape always visible
// - Terminator: warm orange atmospheric scattering
// - Ocean specular: subtle, day side only
// ══════════════════════════════════════════════════════════════

const earthVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalObj;
  varying vec3 vPositionW;

  void main() {
    vUv = uv;
    // Keep normal in OBJECT SPACE — don't transform to world
    vNormalObj = normal;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionW = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const earthFragmentShader = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform vec3 uSunDirObj;  // Sun direction in object space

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

    // ── DAY/NIGHT FACTOR ──
    float dayFactor = smoothstep(-0.12, 0.28, NdotL);

    // ═══ DAY SIDE ═══
    float NdotL_wrap = (NdotL + 0.25) / 1.25;
    float diffuse = clamp(NdotL_wrap, 0.0, 1.0);
    diffuse = diffuse / (diffuse + 0.06);

    // Raised ambient floor for better visibility
    vec3 dayLit = texColor * (0.12 + 0.88 * diffuse);

    // ═══ OCEAN SPECULAR ═══
    float oceanMask = smoothstep(0.0, 0.10, texColor.b - max(texColor.r * 1.1, texColor.g));

    vec3 H = normalize(L + V);
    float specTight = pow(max(dot(N, H), 0.0), 200.0) * 0.12 * oceanMask * dayFactor;
    float specBroad = pow(max(dot(N, H), 0.0), 16.0) * 0.02 * oceanMask * dayFactor;

    dayLit += vec3(1.0, 0.97, 0.90) * specTight;
    dayLit += vec3(0.45, 0.55, 0.75) * specBroad;

    // ═══ NIGHT SIDE — shape always visible, deep navy ═══
    vec3 nightAmbient = texColor * vec3(0.065, 0.075, 0.13);
    vec3 nightSide = nightAmbient;

    // ═══ BLEND DAY ↔ NIGHT ═══
    vec3 color = mix(nightSide, dayLit, dayFactor);

    // ═══ TERMINATOR SCATTERING ═══
    float scatter = exp(-pow(NdotL / 0.28, 2.0));
    color += vec3(0.28, 0.10, 0.02) * scatter * 0.22;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// ══════════════════════════════════════════════════════════════
// CLOUD SHADER — also object-space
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

    float light = smoothstep(-0.12, 0.40, NdotL);

    float cloudAlpha = texture2D(uCloudMap, vUv).r;
    cloudAlpha = smoothstep(0.06, 0.82, cloudAlpha);

    float brightness = 0.04 + 0.96 * light;
    vec3 cloudColor = vec3(brightness);

    float cloudScatter = exp(-pow(NdotL / 0.26, 2.0)) * 0.28;
    cloudColor += vec3(0.28, 0.10, 0.02) * cloudScatter;
    cloudColor += vec3(0.004, 0.008, 0.018) * (1.0 - light);

    gl_FragColor = vec4(cloudColor, cloudAlpha * 0.25);
  }
`;

// ══════════════════════════════════════════════════════════════
// ATMOSPHERE — Fresnel rim (world-space normals needed for view calc)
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
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDir);

    float rim = 1.0 - max(dot(V, N), 0.0);
    float intensity = pow(rim, 3.8);

    vec3 rimColor = vec3(0.30, 0.50, 0.92);
    vec3 col = mix(rimColor, vec3(0.82, 0.88, 0.96), pow(rim, 6.0) * 0.30);

    gl_FragColor = vec4(col, intensity * 0.22);
  }
`;

// ══════════════════════════════════════════════════════════════
// CITY LIGHTS — warm amber, night-side ONLY, object-space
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
    float cityMask = smoothstep(0.030, 0.18, luminance);

    // Toned-down warm color — accent, not dominant
    vec3 cityGlow = nightTex * vec3(1.6, 1.2, 0.6);

    // Visibility: ONLY on the night side
    float nightVis = 1.0 - smoothstep(-0.12, 0.28, NdotL);
    float termGlow = exp(-pow(NdotL / 0.26, 2.0)) * 0.15;

    float visibility = clamp(nightVis + termGlow, 0.0, 1.0);

    gl_FragColor = vec4(cityGlow * cityMask * visibility, cityMask * visibility * 0.70);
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

// Reusable sun-direction-in-object-space updater
const _invMat3 = new THREE.Matrix3();
const _sunObj = new THREE.Vector3();

function updateSunDirObj(group: THREE.Object3D, uniforms: { uSunDirObj: { value: THREE.Vector3 } }) {
  // Extract rotation part of the group's world matrix
  _invMat3.setFromMatrix4(group.matrixWorld).invert();
  _sunObj.copy(SUN_DIR).applyMatrix3(_invMat3);
  uniforms.uSunDirObj.value.copy(_sunObj);
}

function EarthMesh({ groupRef }: { groupRef: React.RefObject<THREE.Group | null> }) {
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
    uSunDirObj: { value: new THREE.Vector3() },
  }), [dayMap]);

  // Update object-space sun direction each frame
  useFrame(() => {
    if (groupRef.current) {
      updateSunDirObj(groupRef.current, uniforms);
    }
  });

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

function CloudMesh({ groupRef }: { groupRef: React.RefObject<THREE.Group | null> }) {
  const cloudMap = useSafeTexture('/textures/earth-clouds.png', [255, 255, 255]);
  const { gl } = useThree();
  // eslint-disable-next-line react-hooks/immutability -- Three.js Texture properties are mutable
  cloudMap.anisotropy = gl.capabilities.getMaxAnisotropy();

  const uniforms = useMemo(() => ({
    uCloudMap: { value: cloudMap },
    uSunDirObj: { value: new THREE.Vector3() },
  }), [cloudMap]);

  const cloudAngle = useRef(0);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (meshRef.current) {
      cloudAngle.current -= 0.003 * delta;
      meshRef.current.rotation.y = cloudAngle.current;
    }
    if (groupRef.current) {
      updateSunDirObj(groupRef.current, uniforms);
    }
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

function CityLightsMesh({ groupRef }: { groupRef: React.RefObject<THREE.Group | null> }) {
  const nightMap = useSafeTexture('/textures/earth-night-nasa.png', [0, 0, 0]);
  const { gl } = useThree();
  // eslint-disable-next-line react-hooks/immutability -- Three.js Texture properties are mutable
  nightMap.anisotropy = gl.capabilities.getMaxAnisotropy();

  const uniforms = useMemo(() => ({
    uNightMap: { value: nightMap },
    uSunDirObj: { value: new THREE.Vector3() },
  }), [nightMap]);

  useFrame(() => {
    if (groupRef.current) {
      updateSunDirObj(groupRef.current, uniforms);
    }
  });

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
  const uniforms = useMemo(() => ({}), []);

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

    const pulse = 0.85 + Math.sin(t * 1.0 + phase) * 0.15;
    if (coreRef.current) {
      coreRef.current.scale.setScalar(pulse);
      (coreRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.80 + Math.sin(t * 1.0 + phase) * 0.15;
    }

    if (ringRef.current) {
      const cycle = ((t + phase * 0.5) % 5.0) / 5.0;
      const ringScale = 1.0 + cycle * 3.5;
      ringRef.current.scale.setScalar(ringScale);
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.18 * (1.0 - cycle) * (1.0 - cycle);
    }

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
    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.0008, 4, false);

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
// Throttled to every 3rd frame for performance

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
    // Throttle: only check hover every 3 frames
    frameCount.current++;
    if (frameCount.current % 3 !== 0) return;

    if (!groupRef.current) return;

    smoothMouse.current.x += (mouseNDC.current.x - smoothMouse.current.x) * 0.12;
    smoothMouse.current.y += (mouseNDC.current.y - smoothMouse.current.y) * 0.12;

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
    const breathX = Math.sin(t * 0.06) * 0.008 + Math.sin(t * 0.035) * 0.003;
    const breathY = Math.cos(t * 0.045) * 0.005 + Math.cos(t * 0.03) * 0.002;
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
  const angle = useRef(-0.4);

  useFrame(({ pointer }, delta) => {
    if (!groupRef.current) return;

    // Clamp delta to prevent huge jumps when resuming from paused frameloop
    const dt = Math.min(delta, 1 / 30);

    // ═══ PRIMARY ROTATION ═══
    angle.current += ROT_SPEED * autoRotateSpeed * dt;

    const cursorOffset = pointer.x * 0.02;
    groupRef.current.rotation.y = angle.current + cursorOffset;

    // Subtle tilt from mouse
    const targetTiltX = pointer.y * 0.015;
    const targetTiltZ = pointer.x * -0.005;
    groupRef.current.rotation.x += (targetTiltX - groupRef.current.rotation.x) * 0.004;
    groupRef.current.rotation.z += (targetTiltZ - groupRef.current.rotation.z) * 0.004;

    // Floating motion
    groupRef.current.position.y = Math.sin(angle.current * 1.5) * 0.006;

    // Force matrix update so object-space sun dir stays in sync
    groupRef.current.updateMatrixWorld(true);
  });

  return (
    <>
      {/* Lighting — world-space, for standard Three.js materials only */}
      <hemisphereLight args={['#1e3350', '#000004', 0.10]} />
      <directionalLight
        position={[SUN_DIR.x * 12, SUN_DIR.y * 12, SUN_DIR.z * 12]}
        intensity={1.6}
        color="#F0F4FA"
      />
      <ambientLight intensity={0.02} color="#141c28" />

      {/* Earth group — rotates as a whole */}
      <group ref={groupRef} rotation={[0.08, -0.4, 0]}>
        <EarthMesh groupRef={groupRef} />
        <CityLightsMesh groupRef={groupRef} />
        <CloudMesh groupRef={groupRef} />
        <NetworkLayer />
        <AtmosphereMesh />
      </group>

      <CameraRig />
      <HoverTracker groupRef={groupRef} onHover={onNodeHover} />
    </>
  );
}

// ── Intersection Observer hook — pauses canvas when off-screen ──

function useCanvasVisibility(containerRef: React.RefObject<HTMLDivElement | null>) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Hysteresis: require more visibility to show, less to hide.
    // Prevents rapid toggling at the scroll boundary.
    let isRunning = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isRunning) {
          isRunning = true;
          setVisible(true);
        } else if (!entry.isIntersecting && isRunning && entry.intersectionRatio < 0.02) {
          isRunning = false;
          setVisible(false);
        }
      },
      { threshold: [0, 0.05, 0.1] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  return visible;
}

// ── Main Export ────────────────────────────────────────────────

function PremiumGlobe({ className, autoRotateSpeed = 1.0, onNodeHover }: PremiumGlobeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverInfo, setHoverInfo] = useState<{ index: number; screenX: number; screenY: number; name: string; label: string } | null>(null);
  const isVisible = useCanvasVisibility(containerRef);

  const stableOnHover = useCallback(
    (info: { index: number; screenX: number; screenY: number; name: string; label: string } | null) => {
      setHoverInfo(info);
      onNodeHover?.(info);
    },
    [onNodeHover],
  );

  return (
    <div ref={containerRef} className={className} style={{ background: 'transparent' }}>
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        <Canvas
          dpr={[1, 1.5]}
          frameloop={isVisible ? 'always' : 'never'}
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