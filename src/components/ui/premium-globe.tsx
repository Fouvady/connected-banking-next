'use client';

/* ═══════════════════════════════════════════════════════════════════
   PremiumGlobe — Enterprise-grade cinematic 3D Earth.
   Custom PBR shader blends Blue Marble (day) with city lights (night).
   Traveling pulse arcs, cloud layer, multi-layer atmosphere, bloom.
   ═══════════════════════════════════════════════════════════════════ */

import { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree, type RootState } from '@react-three/fiber';
import * as THREE from 'three';

// ── Safe Texture Loader (never throws) ─────────────────────────
// Creates a tiny 1×1 fallback texture in a single color.
function makeFallbackTex(r: number, g: number, b: number): THREE.DataTexture {
  const data = new Uint8Array([r, g, b, 255]);
  const t = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

/** Like useLoader(TextureLoader, url) but returns a fallback instead of throwing. */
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

const R = 2.3;              // Globe radius (scaled up ~15%)
const CLOUD_R = R * 1.012;   // Cloud layer — very close to surface
const ATMO_RIM = R * 1.015; // Thin atmosphere rim
const CYAN = '#6EE7FF';
const WARM = '#FFD28A';

// Light from behind-left so camera sees the twilight terminator + city lights on near side
const LIGHT_DIR = new THREE.Vector3(-1.5, 0.5, -0.5).normalize();

// Rotation: one full revolution in ~55 seconds at speed 1
const ROT_SPEED = (2 * Math.PI) / 55;

// Camera-tracking sun: keeps visible hemisphere consistently lit during 360° rotation.
// The sun direction follows the camera with a slight offset so ~87% of the visible
// area remains in daylight, preserving a thin terminator with city lights for depth.
const _yAxis = new THREE.Vector3(0, 1, 0);
const _sunOffset = 0.35;

// Reusable temp Vector3 — avoids allocating a new one every frame in 4 useFrame hooks
const _tmpSunDir = new THREE.Vector3();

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

// ── EARTH PBR SHADER ───────────────────────────────────────────
// Blends Blue Marble (day) with Night city lights (emissive)
// based on light direction for a realistic terminator.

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
  uniform sampler2D uBumpMap;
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

    // ── PREMIUM COLOR GRADING PASS ──
    // Ice/snow preservation: high luminance + balanced channels → keep as-is
    float lum = dot(dayColor, vec3(0.299, 0.587, 0.114));
    float cMax = max(max(dayColor.r, dayColor.g), dayColor.b);
    float cMin = min(min(dayColor.r, dayColor.g), dayColor.b);
    float chanRange = cMax - cMin;
    float chanNorm = chanRange / (cMax + 0.001);
    float iceMask = smoothstep(0.65, 0.82, lum) * smoothstep(0.0, 0.12, chanNorm);

    // Ocean detection: blue channel dominance over red and green
    float oceanFactor = smoothstep(-0.02, 0.12, dayColor.b - max(dayColor.r * 1.2, dayColor.g * 1.1));

    // OCEAN: Deep rich navy #0A1A3C to #14213D
    vec3 oceanColor = dayColor * vec3(0.20, 0.30, 0.64) + vec3(0.003, 0.006, 0.030);

    // ═══ LAND COLOR: BIOME-AWARE GRADING ═══
    // Color varies by real-world biome — never flat, never neon.
    // When unsure, defaults to muted/desaturated.

    // ── Biome detection (soft weights, overlapping transitions) ──

    // Arid/desert: high luminance, warm hue (red ≥ green)
    // Covers Sahara, Arabia, Australia, US Southwest, Central Asian steppe
    float aridW = smoothstep(0.28, 0.52, lum)
              * smoothstep(-0.06, 0.04, dayColor.r - dayColor.g);

    // Vegetation intensity — TIGHT threshold to exclude tundra/boreal
    // Only pixels with clear green dominance qualify as "vegetated"
    float vegIntensity = smoothstep(0.03, 0.14, dayColor.g - dayColor.r);

    // Dark vegetation (tropical/rainforest): low luminance + green dominant
    // Amazon, Congo Basin, Southeast Asia — target deep olive-green #4F5D2A
    float darkVeg = smoothstep(0.22, 0.06, lum) * vegIntensity;

    // Light vegetation (temperate): moderate luminance + green
    // Eastern US, Europe, E. China — target muted olive-gold #7A8450
    float lightVeg = smoothstep(0.10, 0.28, lum) * vegIntensity * (1.0 - darkVeg);

    // Tundra/boreal: moderate lum, NOT strongly green → gets warm muted base
    // Northern Canada, Siberia, Scandinavia — EXPLICITLY not neon/lime green
    // (These pixels fail vegIntensity threshold, so they skip vegetation grades)

    // ── Color targets per biome (all MUTED, never oversaturated) ──

    // Universal land base: subtle warm shift for all non-ice land
    vec3 landBase = dayColor * vec3(1.10, 1.02, 0.55);
    landBase += vec3(0.012, 0.004, -0.004);

    // Desert grade: warm gold-amber #C9A15C to #B8860B
    vec3 desertGrade = landBase * vec3(1.12, 1.00, 0.75);
    desertGrade += vec3(0.03, 0.012, -0.008);

    // Tropical grade: deep olive-green #4F5D2A to #6B7B3A (dark, warm)
    vec3 tropicalGrade = landBase * vec3(0.78, 1.00, 0.48);
    tropicalGrade = mix(tropicalGrade, vec3(0.24, 0.30, 0.13), 0.18);

    // Temperate grade: muted olive-gold #7A8450 to #8C8058
    vec3 temperateGrade = landBase * vec3(1.00, 1.02, 0.55);
    temperateGrade = mix(temperateGrade, vec3(0.36, 0.38, 0.20), 0.12);

    // ── Compose: blend biome grades with smooth transitions ──
    vec3 landColor = mix(landBase, desertGrade, aridW);
    landColor = mix(landColor, tropicalGrade, darkVeg);
    landColor = mix(landColor, temperateGrade, lightVeg);

    // Muted clamp — prevent any channel from exceeding natural range
    landColor = min(landColor, vec3(0.82, 0.78, 0.50));

    // Safety: prevent green from ever appearing neon/bright relative to red
    float greenExcess = max(0.0, landColor.g - landColor.r * 1.15);
    landColor.g -= greenExcess * 0.55;
    landColor.r += greenExcess * 0.12;

    // Blend ocean/land, then restore ice to original
    vec3 gradedColor = mix(landColor, oceanColor, oceanFactor);
    dayColor = mix(gradedColor, dayColor, iceMask);

    // ── Subtle regional balance tweaks (complement biome grading) ──
    // Sahara/Arabia: slight warmth reduction to prevent over-saturation
    float saharaU = smoothstep(0.42, 0.48, vUv.x) * (1.0 - smoothstep(0.62, 0.68, vUv.x));
    float saharaV = smoothstep(0.29, 0.34, vUv.y) * (1.0 - smoothstep(0.40, 0.46, vUv.y));
    float saharaMask = saharaU * saharaV;
    dayColor *= 1.0 - saharaMask * 0.12;

    // North America: subtle dimming for tonal balance
    float naU = smoothstep(0.02, 0.08, vUv.x) * (1.0 - smoothstep(0.34, 0.40, vUv.x));
    float naV = smoothstep(0.08, 0.14, vUv.y) * (1.0 - smoothstep(0.40, 0.46, vUv.y));
    dayColor *= 1.0 - (naU * naV) * 0.08;

    // ── Diffuse lighting with gentle rolloff ──
    float wrapDiffuse = max((NdotL + 0.2) / 1.2, 0.0);
    // Minimal rolloff — preserves full dynamic range across all continents
    float litDiffuse = wrapDiffuse / (wrapDiffuse + 0.04);
    vec3 litDay = dayColor * (0.08 + 0.92 * litDiffuse);

    // Subtle specular — tight ocean glint (not metallic)
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 150.0) * 0.10 * dayFactor;

    // ── Night side: dark blue ambient showing terrain detail ──
    vec3 nightAmbient = dayColor * vec3(0.015, 0.020, 0.038);

    // City lights from night texture — warm golden glow
    vec3 cityGlow = nightColor * vec3(2.2, 1.7, 0.95);
    vec3 nightResult = nightAmbient + cityGlow;

    // Blend day and night
    vec3 color = mix(nightResult, litDay, dayFactor);

    // ── Realistic atmospheric scattering at the terminator ──
    float scatterGlow = exp(-pow(NdotL / 0.25, 2.0));
    float terrainBright = dot(dayColor, vec3(0.299, 0.587, 0.114));
    scatterGlow *= 0.25 + terrainBright * 0.45;
    color += vec3(0.40, 0.14, 0.03) * scatterGlow * 0.35;

    // Add specular highlight
    color += vec3(spec);

    gl_FragColor = vec4(color, 1.0);
  }
`;

// ── CLOUD SHADER ───────────────────────────────────────────────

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
    // Softer, wider threshold for diffused hazy quality
    cloudAlpha = smoothstep(0.04, 0.80, cloudAlpha);

    // Clouds are lit by the sun on the day side, dark on night side
    float brightness = 0.04 + 0.96 * light;
    vec3 cloudColor = vec3(brightness);

    // Warm terminator scattering on clouds (sunset/sunrise tint)
    float cloudScatter = exp(-pow(NdotL / 0.22, 2.0)) * 0.4;
    cloudColor += vec3(0.35, 0.12, 0.02) * cloudScatter;

    // Very subtle cool tint on deep night side
    cloudColor += vec3(0.006, 0.010, 0.020) * (1.0 - light);

    gl_FragColor = vec4(cloudColor, cloudAlpha * 0.28);
  }
`;

// ── ATMOSPHERE SHADER (outer glow) ─────────────────────────────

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

    // Ultra-tight Fresnel — only at the very edge
    float rim = 1.0 - max(dot(V, N), 0.0);
    float intensity = pow(rim, 6.0);

    // Minimal sun-direction bias
    float sunFacing = max(dot(N, L), 0.0);
    intensity *= 0.6 + 0.4 * sunFacing;

    // Very subtle shimmer
    float shimmer = 1.0 + sin(uTime * 0.3) * 0.015;
    intensity *= shimmer;

    // Desaturated cool rim (less blue halo)
    vec3 rimColor = vec3(0.45, 0.6, 0.85);
    vec3 col = mix(rimColor, vec3(0.85, 0.9, 0.95), pow(rim, 8.0) * 0.4);

    gl_FragColor = vec4(col, intensity * 0.10);
  }
`;

// ── ARC TRAVELING PULSE SHADER ─────────────────────────────────

const arcVertexShader = /* glsl */ `
  attribute float aLineDistance;
  varying float vLineDistance;
  varying vec3 vNormalW;

  void main() {
    vLineDistance = aLineDistance;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

const arcFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOffset;
  uniform float uHasPulse;
  uniform vec3 uColor;

  varying float vLineDistance;
  varying vec3 vNormalW;

  void main() {
    // Base line: very subtle and premium
    float baseLine = 0.10;

    // Traveling pulse: only on selected routes
    float pulse = 0.0;
    if (uHasPulse > 0.5) {
      float pulsePos = fract(uTime * 0.06 + uOffset);
      float dist = abs(vLineDistance - pulsePos);
      dist = min(dist, 1.0 - dist); // wrap around
      // Smooth, elegant pulse
      pulse = exp(-dist * dist * 140.0) * 0.55;
    }

    // Combine
    float alpha = baseLine + pulse;
    vec3 color = mix(uColor * 0.4, vec3(1.0), pulse * 0.6);

    gl_FragColor = vec4(color, alpha);
  }
`;

// ── DENSE STARFIELD SHADER ────────────────────────────────

const starfieldVertShader = /* glsl */ `
  attribute float aSize;
  attribute float aBrightness;
  attribute vec3 aStarColor;
  varying float vBrightness;
  varying vec3 vStarColor;

  void main() {
    vBrightness = aBrightness;
    vStarColor = aStarColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (250.0 / -mvPosition.z);
    gl_PointSize = max(gl_PointSize, 0.5);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const starfieldFragShader = /* glsl */ `
  uniform float uTime;
  varying float vBrightness;
  varying vec3 vStarColor;

  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    if (dist > 0.5) discard;

    // Soft round point with glow
    float alpha = smoothstep(0.5, 0.0, dist);
    alpha = pow(alpha, 1.5);

    // Subtle twinkle per star (phase from brightness hash)
    float twinkle = 0.8 + 0.2 * sin(uTime * 1.2 + vBrightness * 100.0);
    alpha *= vBrightness * twinkle;

    gl_FragColor = vec4(vStarColor, alpha);
  }
`;

// ── NEBULA / COSMIC DUST SHADER ──────────────────────────

const nebulaVertShader = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const nebulaFragShader = /* glsl */ `
  varying vec3 vWorldPos;

  float hash(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldPos);

    // Multiple noise layers for rich, subtle nebula
    float n1 = fbm(dir * 3.0 + vec3(0.0, 0.5, 1.0));
    float n2 = fbm(dir * 2.5 + vec3(5.0, 2.0, 0.0));
    float n3 = fbm(dir * 4.0 + vec3(10.0, 0.0, 5.0));

    // Deep indigo base
    vec3 col = vec3(0.07, 0.03, 0.16) * n1;

    // Cyan-blue accent
    col += vec3(0.03, 0.09, 0.17) * n2;

    // Subtle violet dust
    col += vec3(0.05, 0.015, 0.09) * n3;

    // Subtle glow near center (where Earth sits)
    float centerDist = length(dir.xz);
    float centerGlow = exp(-centerDist * 0.7) * 0.05;
    col += vec3(0.02, 0.06, 0.12) * centerGlow;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// ── Sub-Components ─────────────────────────────────────────────

function EarthMesh() {
  const dayMap = useSafeTexture('/textures/earth-blue-marble.jpg', [30, 60, 120]);
  const nightMap = useSafeTexture('/textures/earth-night-nasa.png', [0, 0, 0]);
  const bumpMap = useSafeTexture('/textures/earth-topology.png', [128, 128, 128]);

  // Enable maximum texture quality — consistent from every angle
  const { gl } = useThree();
  const maxAniso = gl.capabilities.getMaxAnisotropy();
  const textures = [dayMap, nightMap, bumpMap];
  textures.forEach(t => {
    t.anisotropy = maxAniso;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
  });

  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uDayMap:   { value: dayMap },
    uNightMap: { value: nightMap },
    uBumpMap:  { value: bumpMap },
    uSunDir:   { value: LIGHT_DIR.clone() },
    uTime:     { value: 0 },
  }), [dayMap, nightMap, bumpMap]);

  useFrame(({ clock, camera }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
      // Camera-tracking sun: visible hemisphere stays consistently lit during rotation
      _tmpSunDir.copy(camera.position).normalize().applyAxisAngle(_yAxis, _sunOffset);
      matRef.current.uniforms.uSunDir.value.copy(_tmpSunDir);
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
  // eslint-disable-next-line react-hooks/immutability -- Three.js Texture.anisotropy is a mutable property
  cloudMap.anisotropy = gl.capabilities.getMaxAnisotropy();

  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uCloudMap: { value: cloudMap },
    uSunDir:   { value: LIGHT_DIR.clone() },
  }), [cloudMap]);

  const meshRef = useRef<THREE.Mesh>(null);

  // Clouds rotate slightly slower than Earth for realism
  useFrame(({ clock, camera }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = clock.getElapsedTime() * 0.003;
    }
    if (matRef.current) {
      // Camera-tracking sun: consistent cloud lighting during rotation
      _tmpSunDir.copy(camera.position).normalize().applyAxisAngle(_yAxis, _sunOffset);
      matRef.current.uniforms.uSunDir.value.copy(_tmpSunDir);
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

// ── CITY LIGHTS LAYER (additive, night-side only) ──────────────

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

    // City light detection — warm yellow-white clustered dots
    float luminance = dot(nightColor, vec3(0.299, 0.587, 0.114));
    float cityMask = smoothstep(0.025, 0.14, luminance);

    // Warm yellow-white glow: #FFDA8A to #FFE9B0
    // R:G:B ratio ≈ 1.0 : 0.856 : 0.533
    vec3 cityGlow = nightColor * vec3(4.5, 3.85, 2.4);

    // Multi-zone visibility:
    // 1. Night side: full strength
    float nightVis = 1.0 - smoothstep(-0.3, 0.05, NdotL);
    // 2. Terminator zone: strong warm glow
    float termVis = exp(-pow(NdotL / 0.20, 2.0)) * 0.65;
    // 3. Day side: very subtle overlay visible across landmasses
    float dayVis = smoothstep(0.05, 0.45, NdotL) * 0.055;

    float visibility = clamp(nightVis + termVis + dayVis, 0.0, 1.0);

    gl_FragColor = vec4(cityGlow * cityMask * visibility, cityMask * visibility * 0.85);
  }
`;

function CityLightsMesh() {
  const nightMap = useSafeTexture('/textures/earth-night-nasa.png', [0, 0, 0]);
  const { gl } = useThree();
  // eslint-disable-next-line react-hooks/immutability -- Three.js Texture.anisotropy is a mutable property
  nightMap.anisotropy = gl.capabilities.getMaxAnisotropy();

  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uNightMap: { value: nightMap },
    uSunDir:   { value: LIGHT_DIR.clone() },
  }), [nightMap]);

  useFrame(({ camera }) => {
    if (matRef.current) {
      // Camera-tracking sun: consistent city light visibility during rotation
      _tmpSunDir.copy(camera.position).normalize().applyAxisAngle(_yAxis, _sunOffset);
      matRef.current.uniforms.uSunDir.value.copy(_tmpSunDir);
    }
  });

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
    uSunDir: { value: LIGHT_DIR.clone() },
    uTime:   { value: 0 },
  }), []);

  useFrame(({ clock, camera }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
      // Camera-tracking sun: consistent atmosphere during rotation
      _tmpSunDir.copy(camera.position).normalize().applyAxisAngle(_yAxis, _sunOffset);
      matRef.current.uniforms.uSunDir.value.copy(_tmpSunDir);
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

    // Add aLineDistance attribute for pulse shader
    const posAttr = tubeGeo.getAttribute('position');
    const lineDist = new Float32Array(posAttr.count);
    const total = tubeGeo.drawRange.count || posAttr.count;

    // Calculate cumulative distance along the tube
    const tmpVec = new THREE.Vector3();
    let prevPos = new THREE.Vector3(posAttr.getX(0), posAttr.getY(0), posAttr.getZ(0));
    let cumDist = 0;

    for (let i = 0; i < posAttr.count; i++) {
      tmpVec.set(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      cumDist += prevPos.distanceTo(tmpVec);
      prevPos.copy(tmpVec);
      lineDist[i] = i / (posAttr.count - 1); // normalized 0→1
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

/** Glowing node point with soft pulse */
function NodePoint({
  position,
  index,
}: {
  position: THREE.Vector3;
  index: number;
}) {
  const coreRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  const pos = useMemo(
    () => position.clone().multiplyScalar(R * 1.003),
    [position],
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const phase = index * 1.7;
    const pulse = 0.7 + Math.sin(t * 1.8 + phase) * 0.3;

    if (coreRef.current) {
      coreRef.current.scale.setScalar(pulse);
      (coreRef.current.material as THREE.MeshBasicMaterial).opacity = 0.85 + Math.sin(t * 1.8 + phase) * 0.15;
    }
    if (glowRef.current) {
      const s = pulse * 2.2;
      glowRef.current.scale.setScalar(s);
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.08 + Math.sin(t * 1.8 + phase) * 0.04;
    }
  });

  return (
    <group position={pos}>
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.022, 8, 8]} />
        <meshBasicMaterial color="#F7FBFF" transparent opacity={0.9} />
      </mesh>
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.022, 8, 8]} />
        <meshBasicMaterial
          color={CYAN}
          transparent
          opacity={0.12}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/** Network layer: arcs + nodes */
function NetworkLayer() {
  // Clean city data — remove duplicates
  const cities = useMemo(() => {
    const raw = [
      { lat: 40.7,  lng: -74.0 },   // 0  New York
      { lat: 51.5,  lng: -0.1 },    // 1  London
      { lat: 25.2,  lng: 55.3 },    // 2  Dubai
      { lat: 1.3,   lng: 103.8 },   // 3  Singapore
      { lat: 35.7,  lng: 139.7 },   // 4  Tokyo
      { lat: -33.9, lng: 151.2 },   // 5  Sydney
      { lat: -23.5, lng: -46.6 },   // 6  São Paulo
      { lat: 6.5,   lng: 3.4 },     // 7  Lagos
      { lat: -1.3,  lng: 36.8 },    // 8  Nairobi
      { lat: 30.0,  lng: 31.2 },    // 9  Cairo
      { lat: 19.1,  lng: 72.9 },    // 10 Mumbai
      { lat: 31.2,  lng: 121.5 },   // 11 Shanghai
      { lat: 43.7,  lng: -79.4 },   // 12 Toronto
      { lat: 50.1,  lng: 8.7 },     // 13 Frankfurt
      { lat: -26.2, lng: 28.0 },    // 14 Johannesburg
      { lat: 24.7,  lng: 46.7 },    // 15 Riyadh
      { lat: -33.9, lng: 18.4 },    // 16 Cape Town
      { lat: 41.0,  lng: 29.0 },    // 17 Istanbul
      { lat: -6.2,  lng: 106.8 },   // 18 Jakarta
      { lat: 19.4,  lng: -99.1 },   // 19 Mexico City
      { lat: 37.6,  lng: 127.0 },   // 20 Seoul
      { lat: 22.3,  lng: 114.2 },   // 21 Hong Kong
      { lat: 13.8,  lng: 100.5 },   // 22 Bangkok
      { lat: 48.9,  lng: 2.35 },    // 23 Paris
      { lat: -34.6, lng: -58.4 },   // 24 Buenos Aires
      { lat: 33.9,  lng: -118.4 },  // 25 Los Angeles
      { lat: 55.8,  lng: 37.6 },    // 26 Moscow
      { lat: 28.6,  lng: 77.2 },    // 27 New Delhi
      { lat: -37.8, lng: 145.0 },   // 28 Melbourne
      { lat: 52.4,  lng: 4.9 },     // 29 Amsterdam
      { lat: 47.4,  lng: 8.5 },     // 30 Zurich
      { lat: 32.1,  lng: 34.8 },    // 31 Tel Aviv
      { lat: 41.9,  lng: -87.6 },   // 32 Chicago
      { lat: 25.8,  lng: -80.2 },   // 33 Miami
      { lat: 25.3,  lng: 51.5 },    // 34 Doha
    ];
    return raw;
  }, []);

  const connections: [number, number, number, number][] = useMemo(() => [
    [0, 1,   0.55, 1],  // New York → London        ★ pulse
    [0, 12,  0.25, 0],  // New York → Toronto
    [0, 19,  0.3,  0],  // New York → Mexico City
    [0, 25,  0.2,  0],  // New York → Los Angeles
    [1, 13,  0.2,  0],  // London → Frankfurt
    [1, 23,  0.15, 0],  // London → Paris
    [1, 17,  0.35, 0],  // London → Istanbul
    [1, 9,   0.45, 1],  // London → Cairo           ★ pulse
    [1, 26,  0.6,  1],  // London → Moscow          ★ pulse
    [2, 15,  0.2,  0],  // Dubai → Riyadh
    [2, 10,  0.5,  1],  // Dubai → Mumbai           ★ pulse
    [2, 27,  0.45, 1],  // Dubai → New Delhi        ★ pulse
    [2, 3,   0.65, 1],  // Dubai → Singapore        ★ pulse
    [2, 17,  0.3,  0],  // Dubai → Istanbul
    [3, 4,   0.5,  1],  // Singapore → Tokyo        ★ pulse
    [3, 18,  0.25, 0],  // Singapore → Jakarta
    [3, 21,  0.35, 0],  // Singapore → Hong Kong
    [3, 22,  0.3,  0],  // Singapore → Bangkok
    [4, 11,  0.3,  0],  // Tokyo → Shanghai
    [4, 20,  0.25, 0],  // Tokyo → Seoul
    [4, 5,   0.7,  1],  // Tokyo → Sydney           ★ pulse
    [4, 28,  0.65, 1],  // Tokyo → Melbourne        ★ pulse
    [6, 0,   0.6,  1],  // São Paulo → New York     ★ pulse
    [6, 24,  0.35, 0],  // São Paulo → Buenos Aires
    [7, 9,   0.3,  0],  // Lagos → Cairo
    [7, 8,   0.35, 0],  // Lagos → Nairobi
    [8, 2,   0.55, 1],  // Nairobi → Dubai          ★ pulse
    [9, 17,  0.3,  0],  // Cairo → Istanbul
    [9, 16,  0.45, 0],  // Cairo → Cape Town
    [10, 3,  0.45, 0],  // Mumbai → Singapore
    [11, 21, 0.25, 0],  // Shanghai → Hong Kong
    [13, 2,   0.6,  1],  // Frankfurt → Dubai        ★ pulse
    [14, 16, 0.2,  0],  // Johannesburg → Cape Town
    [14, 7,  0.4,  0],  // Johannesburg → Lagos
    [19, 6,  0.55, 1],  // Mexico City → São Paulo  ★ pulse
    // ── Additional premium connections ──
    [29, 13, 0.15, 0],  // Amsterdam → Frankfurt
    [29, 23, 0.15, 0],  // Amsterdam → Paris
    [30, 13, 0.18, 0],  // Zurich → Frankfurt
    [30, 29, 0.18, 0],  // Zurich → Amsterdam
    [31, 9,  0.35, 0],  // Tel Aviv → Cairo
    [31, 2,  0.25, 0],  // Tel Aviv → Dubai
    [32, 0,  0.4,  0],  // Chicago → New York
    [32, 12, 0.3,  0],  // Chicago → Toronto
    [33, 0,  0.35, 1],  // Miami → New York         ★ pulse
    [33, 6,  0.65, 1],  // Miami → São Paulo        ★ pulse
    [34, 2,  0.2,  0],  // Doha → Dubai
    [34, 15, 0.18, 0],  // Doha → Riyadh
    [23, 29, 0.15, 0],  // Paris → Amsterdam
    [20, 11, 0.3,  0],  // Seoul → Shanghai
    [27, 10, 0.25, 0],  // New Delhi → Mumbai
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

/** Camera rig: smooth parallax */
function CameraRig() {
  useFrame(({ camera, pointer }: RootState) => {
    const targetX = pointer.x * 0.08;
    const targetY = 0.1 + pointer.y * 0.02;
    camera.position.x += (targetX - camera.position.x) * 0.015;
    camera.position.y += (targetY - camera.position.y) * 0.015;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

// ── ORBITAL SATELLITES ──────────────────────────────────────

const SAT_CONFIGS = [
  { radius: 3.2, speed: 0.25, inclination: 0.45, phase: 0 },
  { radius: 3.6, speed: 0.18, inclination: -0.35, phase: 2.1 },
  { radius: 4.0, speed: 0.12, inclination: 0.7, phase: 4.5 },
] as const;

function Satellite({ radius, speed, inclination, phase }: {
  radius: number; speed: number; inclination: number; phase: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const cosI = Math.cos(inclination);
  const sinI = Math.sin(inclination);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * speed + phase;
    if (ref.current) ref.current.position.set(
      Math.cos(t) * radius,
      Math.sin(t) * radius * sinI,
      Math.sin(t) * radius * cosI,
    );
  });

  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[0.016, 8, 8]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.12} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

function OrbitRing({ radius, inclination }: { radius: number; inclination: number }) {
  const lineObj = useMemo(() => {
    const cosI = Math.cos(inclination);
    const sinI = Math.sin(inclination);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius * sinI, Math.sin(a) * radius * cosI));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(CYAN), transparent: true, opacity: 0.06, depthWrite: false });
    return new THREE.Line(geo, mat);
  }, [radius, inclination]);
  return <primitive object={lineObj} />;
}

// ── DISTANT SUN GLOW ──────────────────────────────────────────

const sunGlowFrag = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float d = distance(vUv, vec2(0.5));
    float intensity = exp(-d * d * 6.0) * 0.10;
    vec3 col = mix(vec3(1.0, 0.96, 0.88), vec3(1.0, 0.7, 0.4), d * 0.8);
    gl_FragColor = vec4(col, intensity);
  }
`;

function SunGlow() {
  return (
    <mesh position={[-25, 8, -35]}>
      <planeGeometry args={[30, 30]} />
      <shaderMaterial vertexShader={atmoVertexShader} fragmentShader={sunGlowFrag} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

// ── SHOOTING STARS ─────────────────────────────────────────────

function ShootingStar({ speed, phase, radius }: { speed: number; phase: number; radius: number }) {
  const ref = useRef<THREE.Line>(null);

  const { geometry } = useMemo(() => {
    const segs = 16;
    const pos = new Float32Array((segs + 1) * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setDrawRange(0, segs + 1);
    return { geometry: geo };
  }, []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const cycle = 8 + phase * 2;
    const t = ((clock.getElapsedTime() * speed + phase) % cycle) / cycle;
    const visible = t < 0.15;
    ref.current.visible = visible;
    if (!visible) return;

    const posAttr = ref.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    const angle = phase * 7.3;
    const dirX = Math.cos(angle);
    const dirZ = Math.sin(angle);
    const startY = 8 + phase * 12;
    const headT = t / 0.15;
    const trailLen = 2.5;

    for (let i = 0; i <= 16; i++) {
      const p = i / 16;
      const dist = headT * trailLen - p * trailLen;
      posAttr.setXYZ(
        i,
        dirX * radius + dist * dirX * 0.4,
        startY - dist * 0.6,
        dirZ * radius - 20 - dist * 0.3,
      );
    }
    posAttr.needsUpdate = true;
  });

  return (
    <line ref={ref} geometry={geometry}>
      <lineBasicMaterial color="#ffffff" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
    </line>
  );
}

// ── DENSE STARFIELD ───────────────────────────────────────

function DenseStarfield() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const count = 20000;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const brightnesses = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      // Random position on sphere shell (radius 30–85)
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 30 + Math.random() * 55;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      // Size distribution: many small, some medium, few bright
      const sizeRand = Math.random();
      if (sizeRand > 0.997) {
        sizes[i] = 3.5 + Math.random() * 2.5;
        brightnesses[i] = 0.9 + Math.random() * 0.1;
      } else if (sizeRand > 0.98) {
        sizes[i] = 2.0 + Math.random() * 1.2;
        brightnesses[i] = 0.6 + Math.random() * 0.3;
      } else if (sizeRand > 0.9) {
        sizes[i] = 1.0 + Math.random() * 0.8;
        brightnesses[i] = 0.4 + Math.random() * 0.25;
      } else {
        sizes[i] = 0.5 + Math.random() * 0.5;
        brightnesses[i] = 0.3 + Math.random() * 0.2;
      }

      // Color temperature: mostly white, some blue-white, some warm
      const temp = Math.random();
      if (temp > 0.88) {
        colors[i * 3] = 0.75 + Math.random() * 0.15;
        colors[i * 3 + 1] = 0.82 + Math.random() * 0.12;
        colors[i * 3 + 2] = 1.0;
      } else if (temp > 0.78) {
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 0.85 + Math.random() * 0.1;
        colors[i * 3 + 2] = 0.65 + Math.random() * 0.15;
      } else {
        const w = 0.88 + Math.random() * 0.12;
        colors[i * 3] = w;
        colors[i * 3 + 1] = w;
        colors[i * 3 + 2] = w;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aBrightness', new THREE.BufferAttribute(brightnesses, 1));
    geo.setAttribute('aStarColor', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame(({ clock }) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = clock.getElapsedTime();
  });

  return (
    <points geometry={geometry}>
      <shaderMaterial
        ref={matRef}
        vertexShader={starfieldVertShader}
        fragmentShader={starfieldFragShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ── NEBULA / COSMIC DUST BACKGROUND ───────────────────────

function NebulaBackground() {
  return (
    <mesh>
      <sphereGeometry args={[95, 32, 32]} />
      <shaderMaterial
        vertexShader={nebulaVertShader}
        fragmentShader={nebulaFragShader}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

// ── BRIGHT STARS WITH DIFFRACTION SPIKES ──────────────────

const BRIGHT_STAR_DATA = [
  { pos: [-28, 18, -48] as [number, number, number], size: 5.0, speed: 1.2 },
  { pos: [22, 22, -42] as [number, number, number], size: 4.0, speed: 0.8 },
  { pos: [-32, -12, -38] as [number, number, number], size: 3.5, speed: 1.5 },
  { pos: [38, 6, -52] as [number, number, number], size: 4.5, speed: 1.0 },
  { pos: [-12, -22, -55] as [number, number, number], size: 3.2, speed: 1.8 },
  { pos: [8, 28, -58] as [number, number, number], size: 3.5, speed: 0.9 },
  { pos: [-42, 10, -32] as [number, number, number], size: 3.0, speed: 1.3 },
  { pos: [30, -18, -45] as [number, number, number], size: 4.2, speed: 1.1 },
  { pos: [-18, 30, -35] as [number, number, number], size: 3.8, speed: 1.6 },
  { pos: [45, -5, -40] as [number, number, number], size: 3.0, speed: 0.7 },
];

let _spikeTex: THREE.CanvasTexture | null = null;

function getSpikeTexture(): THREE.CanvasTexture {
  if (_spikeTex) return _spikeTex;

  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const cx = s / 2;
  const cy = s / 2;

  // Core radial glow
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.03, 'rgba(230,240,255,0.95)');
  grad.addColorStop(0.12, 'rgba(180,210,255,0.35)');
  grad.addColorStop(0.4, 'rgba(120,160,255,0.06)');
  grad.addColorStop(1, 'rgba(60,100,200,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Cross-shaped diffraction spikes
  ctx.globalCompositeOperation = 'lighter';

  // Vertical spike
  const vg = ctx.createLinearGradient(cx, 0, cx, s);
  vg.addColorStop(0, 'rgba(140,170,255,0)');
  vg.addColorStop(0.3, 'rgba(170,200,255,0.15)');
  vg.addColorStop(0.5, 'rgba(255,255,255,0.7)');
  vg.addColorStop(0.7, 'rgba(170,200,255,0.15)');
  vg.addColorStop(1, 'rgba(140,170,255,0)');
  ctx.fillStyle = vg;
  ctx.fillRect(cx - 2.5, 0, 5, s);

  // Horizontal spike
  const hg = ctx.createLinearGradient(0, cy, s, cy);
  hg.addColorStop(0, 'rgba(140,170,255,0)');
  hg.addColorStop(0.3, 'rgba(170,200,255,0.15)');
  hg.addColorStop(0.5, 'rgba(255,255,255,0.7)');
  hg.addColorStop(0.7, 'rgba(170,200,255,0.15)');
  hg.addColorStop(1, 'rgba(140,170,255,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, cy - 2.5, s, 5);

  _spikeTex = new THREE.CanvasTexture(canvas);
  return _spikeTex;
}

function BrightStar({ pos, size, speed }: { pos: [number, number, number]; size: number; speed: number }) {
  const spriteRef = useRef<THREE.Sprite>(null);
  const tex = useMemo(() => getSpikeTexture(), []);

  useFrame(({ clock }) => {
    if (!spriteRef.current) return;
    const t = clock.getElapsedTime() * speed;
    const twinkle = 0.6 + 0.4 * Math.sin(t * 2.5);
    (spriteRef.current.material as THREE.SpriteMaterial).opacity = twinkle;
    const s = size * (0.9 + 0.1 * Math.sin(t * 1.5));
    spriteRef.current.scale.set(s, s, 1);
  });

  return (
    <sprite ref={spriteRef} position={pos} scale={[size, size, 1]}>
      <spriteMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={1} />
    </sprite>
  );
}

function BrightStarField() {
  return (
    <group>
      {BRIGHT_STAR_DATA.map((s, i) => (
        <BrightStar key={i} pos={s.pos} size={s.size} speed={s.speed} />
      ))}
    </group>
  );
}

/** Master scene */
function Scene({ autoRotateSpeed }: { autoRotateSpeed: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const angle = useRef(-0.4);

  useFrame(({ pointer }, delta) => {
    if (!groupRef.current) return;

    // Continuous smooth rotation — uses actual frame delta for consistent speed
    angle.current += ROT_SPEED * autoRotateSpeed * delta;

    // Subtle tilt from mouse
    const targetTiltX = pointer.y * 0.05;
    const targetTiltZ = pointer.x * -0.015;

    groupRef.current.rotation.x += (targetTiltX - groupRef.current.rotation.x) * 0.012;
    groupRef.current.rotation.z += (targetTiltZ - groupRef.current.rotation.z) * 0.012;
    groupRef.current.rotation.y = angle.current;

    // Floating motion (very subtle)
    groupRef.current.position.y = Math.sin(angle.current * 1.5) * 0.015;
  });

  return (
    <>
      {/* Lighting — matches shader LIGHT_DIR (-1.5, 0.5, -0.5) */}
      <directionalLight
        position={[-7.5, 2.5, -2.5]}
        intensity={2.2}
        color="#F7FBFF"
      />
      <ambientLight intensity={0.04} color="#223344" />

      <group ref={groupRef} rotation={[0.08, -0.4, 0]}>
        <EarthMesh />
        <CityLightsMesh />
        <CloudMesh />
        <NetworkLayer />
        <AtmosphereMesh />
      </group>

      {/* Space background — nebula, dense starfield, bright stars */}
      <NebulaBackground />
      <DenseStarfield />
      <BrightStarField />

      {/* Background space elements */}
      <SunGlow />
      {SAT_CONFIGS.map((s, i) => (
        <group key={i}>
          <OrbitRing radius={s.radius} inclination={s.inclination} />
          <Satellite radius={s.radius} speed={s.speed} inclination={s.inclination} phase={s.phase} />
        </group>
      ))}
      <ShootingStar speed={1} phase={0} radius={18} />
      <ShootingStar speed={0.7} phase={3} radius={22} />
      <ShootingStar speed={1.3} phase={6} radius={15} />

      <CameraRig />
    </>
  );
}

// ── Main Export ────────────────────────────────────────────────

function PremiumGlobe({ className, autoRotateSpeed = 1.0 }: PremiumGlobeProps) {
  return (
    <div className={className} style={{ background: 'transparent' }}>
      <Canvas
        dpr={[1, 1]}
        frameloop="always"
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
        style={{ background: 'transparent' }}
        camera={{ position: [0, 0.1, 9.0], fov: 46, near: 0.1, far: 200 }}
      >
        <Scene autoRotateSpeed={autoRotateSpeed} />
      </Canvas>
    </div>
  );
}