'use client';

/* ═══════════════════════════════════════════════════════════════════
   PremiumGlobe — Ultra-premium cinematic 3D Earth.

   Refined for NASA-level photorealism:
   - PBR ocean with subtle Fresnel reflection, depth variation
   - Natural biome-aware land grading (no oversaturation)
   - Soft day/night terminator with atmospheric twilight
   - Separate cloud layer (independent rotation, photographic)
   - Thin Fresnel atmosphere (no neon halo)
   - Warm amber city lights with atmospheric haze
   - Premium location markers (tiny, soft pulse)
   - Elegant connection arcs (thin, subtle traveling pulse)
   - Apple-style cursor interaction (1-2° max)
   - Cinematic camera drift (barely perceptible)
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
  onNodeHover?: (info: { index: number; screenX: number; screenY: number; name: string } | null) => void;
}

export { PremiumGlobe };
export default PremiumGlobe;

// ── Constants ──────────────────────────────────────────────────

const R = 2.55;
const CLOUD_R = R * 1.012;
const ATMO_RIM = R * 1.018;
const CYAN = '#6EE7FF';

// FIXED sun direction — upper-left, slightly toward camera.
const SUN_DIR = new THREE.Vector3(-0.7, 0.35, 0.6).normalize();

// One full revolution in ~180 seconds (very slow, cinematic)
const ROT_SPEED = (2 * Math.PI) / 180;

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
// EARTH PBR SHADER
// Natural biome grading, realistic ocean, soft terminator.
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
  uniform sampler2D uNightMap;
  uniform vec3 uSunDir;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPositionW;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vPositionW);

    float NdotL = dot(N, L);

    // ── Soft curved terminator with gradual twilight ──
    float dayFactor = smoothstep(-0.15, 0.25, NdotL);

    // Sample textures
    vec3 dayColor = texture2D(uDayMap, vUv).rgb;
    vec3 nightColor = texture2D(uNightMap, vUv).rgb;

    // ── ICE/SNOW PRESERVATION ──
    float lum = dot(dayColor, vec3(0.299, 0.587, 0.114));
    float cMax = max(max(dayColor.r, dayColor.g), dayColor.b);
    float cMin = min(min(dayColor.r, dayColor.g), dayColor.b);
    float chanRange = cMax - cMin;
    float chanNorm = chanRange / (cMax + 0.001);
    float iceMask = smoothstep(0.62, 0.80, lum) * smoothstep(0.0, 0.10, chanNorm);

    // ══════════════════════════════════════════
    // OCEAN MATERIAL — realistic, not glossy
    // ══════════════════════════════════════════
    float oceanFactor = smoothstep(-0.02, 0.10, dayColor.b - max(dayColor.r * 1.2, dayColor.g * 1.1));
    float oceanDepth = smoothstep(0.0, 0.30, dayColor.b - max(dayColor.r * 1.1, dayColor.g));

    // Deep ocean: rich dark navy (not flat blue)
    vec3 deepOcean = dayColor * vec3(0.16, 0.24, 0.55) + vec3(0.001, 0.003, 0.022);
    // Shallow ocean: slightly lighter, subtle teal hint
    vec3 shallowOcean = dayColor * vec3(0.22, 0.34, 0.62) + vec3(0.003, 0.008, 0.018);

    vec3 oceanColor = mix(shallowOcean, deepOcean, oceanDepth);

    // Ocean Fresnel — very subtle, realistic water edge reflection
    float oceanFresnel = pow(1.0 - max(dot(N, V), 0.0), 5.5);
    oceanColor += vec3(0.015, 0.028, 0.055) * oceanFresnel * dayFactor;

    // ══════════════════════════════════════════
    // LAND COLOR — natural, restrained biome grading
    // ══════════════════════════════════════════

    float aridW = smoothstep(0.28, 0.50, lum)
              * smoothstep(-0.05, 0.04, dayColor.r - dayColor.g);

    float vegIntensity = smoothstep(0.03, 0.12, dayColor.g - dayColor.r);
    float darkVeg = smoothstep(0.22, 0.06, lum) * vegIntensity;
    float lightVeg = smoothstep(0.10, 0.28, lum) * vegIntensity * (1.0 - darkVeg);

    // Keep land close to natural — minimal manipulation
    vec3 landBase = dayColor * vec3(1.04, 0.98, 0.60);
    landBase += vec3(0.006, 0.002, -0.003);

    vec3 desertGrade = landBase * vec3(1.06, 0.98, 0.80);
    desertGrade += vec3(0.015, 0.006, -0.005);

    vec3 tropicalGrade = landBase * vec3(0.82, 1.00, 0.55);
    tropicalGrade = mix(tropicalGrade, vec3(0.22, 0.28, 0.12), 0.14);

    vec3 temperateGrade = landBase * vec3(1.00, 1.01, 0.60);
    temperateGrade = mix(temperateGrade, vec3(0.34, 0.36, 0.19), 0.08);

    vec3 landColor = mix(landBase, desertGrade, aridW);
    landColor = mix(landColor, tropicalGrade, darkVeg);
    landColor = mix(landColor, temperateGrade, lightVeg);

    // Safety: prevent neon green, keep natural
    float greenExcess = max(0.0, landColor.g - landColor.r * 1.10);
    landColor.g -= greenExcess * 0.50;
    landColor.r += greenExcess * 0.10;

    // Blend ocean/land, restore ice
    vec3 gradedColor = mix(landColor, oceanColor, oceanFactor);
    dayColor = mix(gradedColor, dayColor, iceMask);

    // ── Diffuse lighting — gentle rolloff, realistic ambient ──
    float wrapDiffuse = max((NdotL + 0.15) / 1.15, 0.0);
    float litDiffuse = wrapDiffuse / (wrapDiffuse + 0.05);
    vec3 litDay = dayColor * (0.06 + 0.94 * litDiffuse);

    // ── SPECULAR — ocean realism, very restrained ──
    vec3 H = normalize(L + V);
    // Tight sun glint — warm white, very focused
    float spec = pow(max(dot(N, H), 0.0), 320.0) * 0.14 * dayFactor * oceanFactor;
    // Broad ocean surface haze — cool blue sky reflection
    float spec2 = pow(max(dot(N, H), 0.0), 20.0) * 0.025 * dayFactor * oceanFactor;

    // ── Night side: deep blue ambient + warm amber city lights ──
    vec3 nightAmbient = dayColor * vec3(0.012, 0.016, 0.032);
    // Warm amber/golden city lights — more realistic
    vec3 cityGlow = nightColor * vec3(2.8, 2.2, 1.1);
    vec3 nightResult = nightAmbient + cityGlow;

    // Blend day and night
    vec3 color = mix(nightResult, litDay, dayFactor);

    // ── Atmospheric scattering at terminator — warm orange/amber ──
    float scatterGlow = exp(-pow(NdotL / 0.28, 2.0));
    float terrainBright = dot(dayColor, vec3(0.299, 0.587, 0.114));
    scatterGlow *= 0.20 + terrainBright * 0.40;
    color += vec3(0.35, 0.12, 0.02) * scatterGlow * 0.28;

    // Add specular highlights
    color += vec3(1.0, 0.96, 0.88) * spec;
    color += vec3(0.50, 0.60, 0.80) * spec2;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// ══════════════════════════════════════════════════════════════
// CLOUD SHADER — photographic, extremely subtle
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
    float light = smoothstep(-0.12, 0.40, NdotL);

    float cloudAlpha = texture2D(uCloudMap, vUv).r;
    // Softer edge — photographic feel
    cloudAlpha = smoothstep(0.08, 0.85, cloudAlpha);

    float brightness = 0.03 + 0.97 * light;
    vec3 cloudColor = vec3(brightness);

    // Very subtle warm terminator scattering on clouds
    float cloudScatter = exp(-pow(NdotL / 0.25, 2.0)) * 0.30;
    cloudColor += vec3(0.28, 0.10, 0.02) * cloudScatter;

    // Cool tint on deep night side
    cloudColor += vec3(0.004, 0.008, 0.016) * (1.0 - light);

    gl_FragColor = vec4(cloudColor, cloudAlpha * 0.22);
  }
`;

// ══════════════════════════════════════════════════════════════
// ATMOSPHERE SHADER — thin Fresnel rim, physically convincing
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

    // Fresnel — thin blue atmospheric rim (NASA satellite photo feel)
    float rim = 1.0 - max(dot(V, N), 0.0);
    float intensity = pow(rim, 3.8);

    // Sun-direction bias — sun side slightly brighter
    float sunFacing = max(dot(N, L), 0.0);
    intensity *= 0.40 + 0.60 * sunFacing;

    // Pure blue atmospheric rim — no warm tint, no purple
    vec3 rimColor = vec3(0.30, 0.50, 0.92);
    // Slightly brighter white at extreme edges
    vec3 col = mix(rimColor, vec3(0.82, 0.88, 0.96), pow(rim, 6.0) * 0.30);

    gl_FragColor = vec4(col, intensity * 0.22);
  }
`;

// ══════════════════════════════════════════════════════════════
// CITY LIGHTS SHADER — warm amber, atmospheric haze, night-only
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

    vec3 nightColor = texture2D(uNightMap, vUv).rgb;

    float luminance = dot(nightColor, vec3(0.299, 0.587, 0.114));
    float cityMask = smoothstep(0.030, 0.16, luminance);

    // Warm amber/golden — like real city lights from orbit
    vec3 cityGlow = nightColor * vec3(3.2, 2.5, 1.2);

    // Night side: full strength
    float nightVis = 1.0 - smoothstep(-0.35, 0.08, NdotL);
    // Terminator zone: warm glow (atmospheric haze)
    float termVis = exp(-pow(NdotL / 0.28, 2.0)) * 0.50;
    // Day side: invisible
    float dayVis = smoothstep(0.08, 0.40, NdotL) * 0.015;

    float visibility = clamp(nightVis + termVis + dayVis, 0.0, 1.0);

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
    // Base line: extremely subtle
    float baseLine = 0.07;

    // Traveling pulse — slow, restrained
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
  const dayMap = useSafeTexture('/textures/earth-blue-marble-8k.jpg', [30, 60, 120]);
  const nightMap = useSafeTexture('/textures/earth-night-nasa.png', [0, 0, 0]);

  const { gl } = useThree();
  const maxAniso = gl.capabilities.getMaxAnisotropy();
  [dayMap, nightMap].forEach(t => {
    t.anisotropy = maxAniso;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
  });

  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uDayMap:   { value: dayMap },
    uNightMap: { value: nightMap },
    uSunDir:   { value: SUN_DIR.clone() },
    uTime:     { value: 0 },
  }), [dayMap, nightMap]);

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[R, 128, 128]} />
      <shaderMaterial
        ref={matRef}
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

  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uCloudMap: { value: cloudMap },
    uSunDir:   { value: SUN_DIR.clone() },
  }), [cloudMap]);

  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = clock.getElapsedTime() * 0.010;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[CLOUD_R, 64, 64]} />
      <shaderMaterial
        ref={matRef}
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

  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uNightMap: { value: nightMap },
    uSunDir:   { value: SUN_DIR.clone() },
  }), [nightMap]);

  return (
    <mesh>
      <sphereGeometry args={[R * 1.002, 128, 128]} />
      <shaderMaterial
        ref={matRef}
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
      {/* Core dot — tiny, cyan-white */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.014, 8, 8]} />
        <meshBasicMaterial color="#EEF6FF" transparent opacity={0.85} />
      </mesh>
      {/* Expanding pulse ring */}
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
      {/* Minimal glow halo */}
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

// ── Network layer: strategic CBS connections ──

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

// ── Hover tracker: projects node positions to screen, detects proximity ──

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

    // Smooth mouse interpolation
    smoothMouse.current.x += (mouseNDC.current.x - smoothMouse.current.x) * 0.08;
    smoothMouse.current.y += (mouseNDC.current.y - smoothMouse.current.y) * 0.08;

    let closestIdx: number | null = null;
    let closestDist = Infinity;

    for (let i = 0; i < nodeWorldPositions.length; i++) {
      // Get world position of node (apply group rotation)
      const localPos = nodeWorldPositions[i];
      _v3A.copy(localPos).applyMatrix4(groupRef.current.matrixWorld);

      // Check if node is facing camera (front side of globe)
      const nodeNormal = _v3A.clone().normalize();
      const viewDir = camera.position.clone().normalize();
      const facing = nodeNormal.dot(viewDir);

      if (facing < 0.15) continue; // Node is on back side or edge

      // Project to screen NDC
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
        // Convert NDC to screen pixels
        const localPos = nodeWorldPositions[closestIdx];
        _v3B.copy(localPos).applyMatrix4(groupRef.current.matrixWorld);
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

// ── Camera rig: extremely slow cinematic drift + Apple-style cursor rotation ──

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
  const angle = useRef(-0.4);

  useFrame(({ pointer }, delta) => {
    if (!groupRef.current) return;

    // Continuous smooth rotation
    angle.current += ROT_SPEED * autoRotateSpeed * delta;

    // Apple-like cursor interaction: ±1.1° rotation max
    const cursorOffset = pointer.x * 0.02;
    groupRef.current.rotation.y = angle.current + cursorOffset;

    // Subtle tilt from mouse
    const targetTiltX = pointer.y * 0.015;
    const targetTiltZ = pointer.x * -0.005;
    groupRef.current.rotation.x += (targetTiltX - groupRef.current.rotation.x) * 0.004;
    groupRef.current.rotation.z += (targetTiltZ - groupRef.current.rotation.z) * 0.004;

    // Floating motion — barely perceptible
    groupRef.current.position.y = Math.sin(angle.current * 1.5) * 0.006;
  });

  return (
    <>
      {/* Lighting — physically believable sun direction */}
      <hemisphereLight args={['#1e3350', '#000004', 0.10]} />
      <directionalLight
        position={[SUN_DIR.x * 12, SUN_DIR.y * 12, SUN_DIR.z * 12]}
        intensity={1.6}
        color="#F0F4FA"
      />
      <ambientLight intensity={0.02} color="#141c28" />

      {/* Very subtle fill from camera-right for shadow side dimensionality */}
      <directionalLight
        position={[5.0, -1.0, 6.0]}
        intensity={0.05}
        color="#142244"
      />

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
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverInfo, setHoverInfo] = useState<{ index: number; screenX: number; screenY: number; name: string; label: string } | null>(null);
  const stableOnHover = useCallback((info: { index: number; screenX: number; screenY: number; name: string; label: string } | null) => {
    setHoverInfo(info);
    onNodeHover?.(info);
  }, [onNodeHover]);

  return (
    <div ref={containerRef} className={className} style={{ background: 'transparent' }}>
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
