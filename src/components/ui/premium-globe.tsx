'use client';

/* ═══════════════════════════════════════════════════════════════════
   PremiumGlobe — NASA-realism cinematic 3D Earth.
   Fixed sun direction for visible terminator + city lights.
   PBR ocean with Fresnel + dual specular.
   8 premium CBS-focused connections with pulse rings.
   ═══════════════════════════════════════════════════════════════════ */

import { useRef, useMemo, useState, useEffect } from 'react';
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

// FIXED sun direction — upper-left, slightly toward camera.
// Creates a clear visible terminator: warm highlights left, cool shadows right.
// As Earth rotates, the terminator sweeps across the visible face
// revealing city lights on the night side.
const SUN_DIR = new THREE.Vector3(-0.7, 0.35, 0.6).normalize();

// One full revolution in ~160 seconds at speed 1 (slow, cinematic)
const ROT_SPEED = (2 * Math.PI) / 160;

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
// Blends Blue Marble (day) with Night city lights (emissive).
// Fixed sun → visible terminator, realistic day/night cycle.
// Ocean: Fresnel reflection, depth variation, dual specular.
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

    // ── Realistic curved terminator with gradual twilight zone ──
    float dayFactor = smoothstep(-0.12, 0.22, NdotL);

    // Sample textures
    vec3 dayColor = texture2D(uDayMap, vUv).rgb;
    vec3 nightColor = texture2D(uNightMap, vUv).rgb;

    // ── ICE/SNOW PRESERVATION ──
    float lum = dot(dayColor, vec3(0.299, 0.587, 0.114));
    float cMax = max(max(dayColor.r, dayColor.g), dayColor.b);
    float cMin = min(min(dayColor.r, dayColor.g), dayColor.b);
    float chanRange = cMax - cMin;
    float chanNorm = chanRange / (cMax + 0.001);
    float iceMask = smoothstep(0.65, 0.82, lum) * smoothstep(0.0, 0.12, chanNorm);

    // ══════════════════════════════════════════
    // OCEAN MATERIAL — PBR realism
    // ══════════════════════════════════════════
    // Ocean detection: blue channel dominance
    float oceanFactor = smoothstep(-0.02, 0.12, dayColor.b - max(dayColor.r * 1.2, dayColor.g * 1.1));

    // Ocean depth — deeper = more saturated blue
    float oceanDepth = smoothstep(0.0, 0.35, dayColor.b - max(dayColor.r * 1.1, dayColor.g));

    // Deep ocean: rich dark navy
    vec3 deepOcean = dayColor * vec3(0.18, 0.28, 0.62) + vec3(0.002, 0.004, 0.028);
    // Shallow ocean: slightly lighter, hint of teal
    vec3 shallowOcean = dayColor * vec3(0.24, 0.38, 0.68) + vec3(0.005, 0.012, 0.025);

    vec3 oceanColor = mix(shallowOcean, deepOcean, oceanDepth);

    // Ocean Fresnel — brighter at grazing angles (realistic water reflection)
    float oceanFresnel = pow(1.0 - max(dot(N, V), 0.0), 5.0);
    oceanColor += vec3(0.025, 0.04, 0.08) * oceanFresnel * dayFactor;

    // ══════════════════════════════════════════
    // LAND COLOR: BIOME-AWARE GRADING
    // ══════════════════════════════════════════

    // Arid/desert: high luminance, warm hue
    float aridW = smoothstep(0.28, 0.52, lum)
              * smoothstep(-0.06, 0.04, dayColor.r - dayColor.g);

    // Vegetation intensity
    float vegIntensity = smoothstep(0.03, 0.14, dayColor.g - dayColor.r);

    // Dark vegetation (tropical/rainforest)
    float darkVeg = smoothstep(0.22, 0.06, lum) * vegIntensity;

    // Light vegetation (temperate)
    float lightVeg = smoothstep(0.10, 0.28, lum) * vegIntensity * (1.0 - darkVeg);

    // Universal land base
    vec3 landBase = dayColor * vec3(1.10, 1.02, 0.55);
    landBase += vec3(0.012, 0.004, -0.004);

    // Desert grade
    vec3 desertGrade = landBase * vec3(1.12, 1.00, 0.75);
    desertGrade += vec3(0.03, 0.012, -0.008);

    // Tropical grade
    vec3 tropicalGrade = landBase * vec3(0.78, 1.00, 0.48);
    tropicalGrade = mix(tropicalGrade, vec3(0.24, 0.30, 0.13), 0.18);

    // Temperate grade
    vec3 temperateGrade = landBase * vec3(1.00, 1.02, 0.55);
    temperateGrade = mix(temperateGrade, vec3(0.36, 0.38, 0.20), 0.12);

    // Compose biome grades
    vec3 landColor = mix(landBase, desertGrade, aridW);
    landColor = mix(landColor, tropicalGrade, darkVeg);
    landColor = mix(landColor, temperateGrade, lightVeg);

    // Muted clamp
    landColor = min(landColor, vec3(0.82, 0.78, 0.50));

    // Safety: prevent neon green
    float greenExcess = max(0.0, landColor.g - landColor.r * 1.15);
    landColor.g -= greenExcess * 0.55;
    landColor.r += greenExcess * 0.12;

    // Blend ocean/land, restore ice
    vec3 gradedColor = mix(landColor, oceanColor, oceanFactor);
    dayColor = mix(gradedColor, dayColor, iceMask);

    // ── Regional balance tweaks ──
    float saharaU = smoothstep(0.42, 0.48, vUv.x) * (1.0 - smoothstep(0.62, 0.68, vUv.x));
    float saharaV = smoothstep(0.29, 0.34, vUv.y) * (1.0 - smoothstep(0.40, 0.46, vUv.y));
    dayColor *= 1.0 - saharaU * saharaV * 0.12;

    float naU = smoothstep(0.02, 0.08, vUv.x) * (1.0 - smoothstep(0.34, 0.40, vUv.x));
    float naV = smoothstep(0.08, 0.14, vUv.y) * (1.0 - smoothstep(0.40, 0.46, vUv.y));
    dayColor *= 1.0 - naU * naV * 0.08;

    // ── Diffuse lighting with gentle rolloff ──
    float wrapDiffuse = max((NdotL + 0.2) / 1.2, 0.0);
    float litDiffuse = wrapDiffuse / (wrapDiffuse + 0.04);
    vec3 litDay = dayColor * (0.08 + 0.92 * litDiffuse);

    // ── DUAL SPECULAR — ocean PBR realism ──
    vec3 H = normalize(L + V);
    // Tight sun glint — warm white
    float spec = pow(max(dot(N, H), 0.0), 256.0) * 0.22 * dayFactor * oceanFactor;
    // Broad ocean surface haze — cool blue sky reflection
    float spec2 = pow(max(dot(N, H), 0.0), 16.0) * 0.04 * dayFactor * oceanFactor;

    // ── Night side: dark blue ambient + city lights ──
    vec3 nightAmbient = dayColor * vec3(0.015, 0.020, 0.038);
    vec3 cityGlow = nightColor * vec3(2.2, 1.7, 0.95);
    vec3 nightResult = nightAmbient + cityGlow;

    // Blend day and night
    vec3 color = mix(nightResult, litDay, dayFactor);

    // ── Realistic atmospheric scattering at terminator ──
    float scatterGlow = exp(-pow(NdotL / 0.25, 2.0));
    float terrainBright = dot(dayColor, vec3(0.299, 0.587, 0.114));
    scatterGlow *= 0.25 + terrainBright * 0.45;
    color += vec3(0.40, 0.14, 0.03) * scatterGlow * 0.35;

    // Add dual specular
    color += vec3(1.0, 0.97, 0.90) * spec;
    color += vec3(0.55, 0.65, 0.85) * spec2;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// ══════════════════════════════════════════════════════════════
// CLOUD SHADER — slightly more visible, realistic transparency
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
    float light = smoothstep(-0.1, 0.4, NdotL);

    float cloudAlpha = texture2D(uCloudMap, vUv).r;
    cloudAlpha = smoothstep(0.04, 0.80, cloudAlpha);

    float brightness = 0.04 + 0.96 * light;
    vec3 cloudColor = vec3(brightness);

    // Warm terminator scattering on clouds
    float cloudScatter = exp(-pow(NdotL / 0.22, 2.0)) * 0.4;
    cloudColor += vec3(0.35, 0.12, 0.02) * cloudScatter;

    // Cool tint on deep night side
    cloudColor += vec3(0.006, 0.010, 0.020) * (1.0 - light);

    gl_FragColor = vec4(cloudColor, cloudAlpha * 0.35);
  }
`;

// ══════════════════════════════════════════════════════════════
// ATMOSPHERE SHADER — stronger Fresnel rim, sun-side bias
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
  uniform float uTime;

  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // Fresnel — visible blue atmospheric rim
    float rim = 1.0 - max(dot(V, N), 0.0);
    float intensity = pow(rim, 2.8);

    // Sun-direction bias — sun side brighter (NASA-like)
    float sunFacing = max(dot(N, L), 0.0);
    intensity *= 0.45 + 0.55 * sunFacing;

    // Very subtle shimmer
    float shimmer = 1.0 + sin(uTime * 0.2) * 0.012;
    intensity *= shimmer;

    // Soft blue atmospheric rim with warm terminator tint
    vec3 rimColor = vec3(0.32, 0.52, 0.95);
    // Slightly warmer on the terminator edge (sunrise/sunset)
    float terminatorMix = 1.0 - abs(dot(N, L));
    rimColor = mix(rimColor, vec3(0.55, 0.45, 0.80), terminatorMix * 0.25);
    // Brighter white at extreme edges (like real photos)
    vec3 col = mix(rimColor, vec3(0.85, 0.90, 0.97), pow(rim, 5.5) * 0.35);

    gl_FragColor = vec4(col, intensity * 0.35);
  }
`;

// ══════════════════════════════════════════════════════════════
// CITY LIGHTS SHADER — night-side only, warm golden glow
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
    float cityMask = smoothstep(0.025, 0.14, luminance);

    vec3 cityGlow = nightColor * vec3(6.0, 5.2, 3.2);

    // Night side: full strength
    float nightVis = 1.0 - smoothstep(-0.4, 0.1, NdotL);
    // Terminator zone: warm glow
    float termVis = exp(-pow(NdotL / 0.25, 2.0)) * 0.75;
    // Day side: very subtle (nearly invisible)
    float dayVis = smoothstep(0.05, 0.45, NdotL) * 0.03;

    float visibility = clamp(nightVis + termVis + dayVis, 0.0, 1.0);

    gl_FragColor = vec4(cityGlow * cityMask * visibility, cityMask * visibility * 0.92);
  }
`;

// ══════════════════════════════════════════════════════════════
// ARC TRAVELING PULSE SHADER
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
    // Base line: very subtle
    float baseLine = 0.12;

    // Traveling pulse
    float pulse = 0.0;
    if (uHasPulse > 0.5) {
      float pulsePos = fract(uTime * 0.04 + uOffset);
      float dist = abs(vLineDistance - pulsePos);
      dist = min(dist, 1.0 - dist);
      pulse = exp(-dist * dist * 120.0) * 0.5;
    }

    float alpha = baseLine + pulse;
    vec3 color = mix(uColor * 0.35, vec3(1.0), pulse * 0.55);

    gl_FragColor = vec4(color, alpha);
  }
`;

// ══════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ══════════════════════════════════════════════════════════════

function EarthMesh() {
  const dayMap = useSafeTexture('/textures/earth-blue-marble.jpg', [30, 60, 120]);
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
  // eslint-disable-next-line react-hooks/immutability -- Three.js Texture.anisotropy is mutable
  cloudMap.anisotropy = gl.capabilities.getMaxAnisotropy();

  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uCloudMap: { value: cloudMap },
    uSunDir:   { value: SUN_DIR.clone() },
  }), [cloudMap]);

  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      // Clouds drift independently — slower than Earth rotation
      meshRef.current.rotation.y = clock.getElapsedTime() * 0.012;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[CLOUD_R, 48, 48]} />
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
  // eslint-disable-next-line react-hooks/immutability -- Three.js Texture.anisotropy is mutable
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
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uSunDir: { value: SUN_DIR.clone() },
    uTime:   { value: 0 },
  }), []);

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[ATMO_RIM, 48, 48]} />
      <shaderMaterial
        ref={matRef}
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

// ── Premium node point: core + expanding pulse ring + soft glow ──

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

  // Orient ring to face outward from sphere surface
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

    // Core: gentle breathing
    const pulse = 0.75 + Math.sin(t * 1.5 + phase) * 0.25;
    if (coreRef.current) {
      coreRef.current.scale.setScalar(pulse);
      (coreRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.85 + Math.sin(t * 1.5 + phase) * 0.15;
    }

    // Pulse ring: expands every 3.5 seconds, fades out
    if (ringRef.current) {
      const cycle = ((t + phase * 0.5) % 3.5) / 3.5;
      const ringScale = 1.0 + cycle * 4.0;
      ringRef.current.scale.setScalar(ringScale);
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.35 * (1.0 - cycle) * (1.0 - cycle);
    }

    // Soft glow: gentle pulse
    if (glowRef.current) {
      const s = pulse * 2.8;
      glowRef.current.scale.setScalar(s);
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.06 + Math.sin(t * 1.5 + phase) * 0.03;
    }
  });

  return (
    <group position={pos}>
      {/* Core dot — small, bright white */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.020, 8, 8]} />
        <meshBasicMaterial color="#F7FBFF" transparent opacity={0.95} />
      </mesh>
      {/* Expanding pulse ring — oriented to face outward */}
      <mesh ref={ringRef} quaternion={ringQuat}>
        <ringGeometry args={[0.022, 0.028, 24]} />
        <meshBasicMaterial
          color={CYAN}
          transparent
          opacity={0.35}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Soft glow halo */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.020, 8, 8]} />
        <meshBasicMaterial
          color={CYAN}
          transparent
          opacity={0.10}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/** Single arc with traveling light pulse */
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
    const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.0012, 4, false);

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
    uOffset:   { value: index * 0.15 },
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

// ── Network layer: 8 premium CBS-focused connections ──

function NetworkLayer() {
  const cities = useMemo(() => [
    { lat: 51.5, lng: -0.1 },      // 0  London
    { lat: 25.2, lng: 55.3 },       // 1  Dubai
    { lat: 24.7, lng: 46.7 },       // 2  Riyadh
    { lat: -1.3, lng: 36.8 },       // 3  Nairobi
    { lat: -26.2, lng: 28.0 },      // 4  Johannesburg
    { lat: 6.5, lng: 3.4 },         // 5  Lagos
    { lat: 30.0, lng: 31.2 },       // 6  Cairo
    { lat: 19.1, lng: 72.9 },       // 7  Mumbai
    { lat: 32.1, lng: 34.8 },       // 8  Tel Aviv
  ], []);

  // 8 premium connections — all with traveling pulses
  const connections: [number, number, number, number][] = useMemo(() => [
    [0, 1, 0.65, 1],  // London → Dubai ★
    [1, 2, 0.25, 1],  // Dubai → Riyadh ★
    [1, 3, 0.50, 1],  // Dubai → Nairobi ★
    [1, 7, 0.45, 1],  // Dubai → Mumbai ★
    [1, 8, 0.25, 1],  // Dubai → Tel Aviv ★
    [3, 4, 0.45, 1],  // Nairobi → Johannesburg ★
    [5, 3, 0.40, 1],  // Lagos → Nairobi ★
    [6, 1, 0.40, 1],  // Cairo → Dubai ★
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

// ── Camera rig: very slow cinematic drift + Apple-like cursor rotation ──

function CameraRig() {
  useFrame(({ camera, pointer, clock }: RootState) => {
    const t = clock.getElapsedTime();
    // Extremely slow organic drift — cinematic, not game-like
    const breathX = Math.sin(t * 0.08) * 0.015 + Math.sin(t * 0.05) * 0.006;
    const breathY = Math.cos(t * 0.06) * 0.010 + Math.cos(t * 0.04) * 0.004;
    // Mouse-reactive parallax — very subtle, premium feel
    const targetX = pointer.x * 0.04 + breathX;
    const targetY = 0.1 + pointer.y * 0.010 + breathY;
    camera.position.x += (targetX - camera.position.x) * 0.006;
    camera.position.y += (targetY - camera.position.y) * 0.006;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

// ── Master scene ──

function Scene({ autoRotateSpeed }: { autoRotateSpeed: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const angle = useRef(-0.4);

  useFrame(({ pointer }, delta) => {
    if (!groupRef.current) return;

    // Continuous smooth rotation
    angle.current += ROT_SPEED * autoRotateSpeed * delta;

    // Apple-like cursor interaction: cursor moves → Earth rotates subtly
    const cursorOffset = pointer.x * 0.03; // ±1.7° rotation
    groupRef.current.rotation.y = angle.current + cursorOffset;

    // Subtle tilt from mouse — very gentle
    const targetTiltX = pointer.y * 0.02;
    const targetTiltZ = pointer.x * -0.008;
    groupRef.current.rotation.x += (targetTiltX - groupRef.current.rotation.x) * 0.006;
    groupRef.current.rotation.z += (targetTiltZ - groupRef.current.rotation.z) * 0.006;

    // Floating motion — barely perceptible
    groupRef.current.position.y = Math.sin(angle.current * 1.5) * 0.010;
  });

  return (
    <>
      {/* Lighting — matches fixed sun direction */}
      <hemisphereLight args={['#2a4068', '#000005', 0.15]} />
      <directionalLight
        position={[SUN_DIR.x * 12, SUN_DIR.y * 12, SUN_DIR.z * 12]}
        intensity={1.8}
        color="#F5F8FF"
      />
      <ambientLight intensity={0.03} color="#1a2233" />

      {/* Very subtle fill from camera-right for shadow side visibility */}
      <directionalLight
        position={[5.0, -1.0, 6.0]}
        intensity={0.08}
        color="#1a2a55"
      />

      <group ref={groupRef} rotation={[0.08, -0.4, 0]}>
        <EarthMesh />
        <CityLightsMesh />
        <CloudMesh />
        <NetworkLayer />
        <AtmosphereMesh />
      </group>

      <CameraRig />
    </>
  );
}

// ── Main Export ────────────────────────────────────────────────

function PremiumGlobe({ className, autoRotateSpeed = 1.0 }: PremiumGlobeProps) {
  return (
    <div className={className} style={{ background: 'transparent' }}>
      <Canvas
        dpr={[1, 1.5]}
        frameloop="always"
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
        }}
        style={{ background: 'transparent' }}
        camera={{ position: [0, 0.1, 8.5], fov: 42, near: 0.1, far: 200 }}
      >
        <Scene autoRotateSpeed={autoRotateSpeed} />
      </Canvas>
    </div>
  );
}
