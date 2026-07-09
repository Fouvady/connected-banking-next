'use client';

/* ═══════════════════════════════════════════════════════════════════
   PremiumGlobe — Enterprise-grade cinematic 3D Earth.
   Custom PBR shader blends Blue Marble (day) with city lights (night).
   Traveling pulse arcs, cloud layer, multi-layer atmosphere, bloom.
   ═══════════════════════════════════════════════════════════════════ */

import { useRef, useMemo } from 'react';
import { Canvas, useFrame, useLoader, useThree, type RootState } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';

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

    // OCEAN: Premium midnight navy — deepen, darken, enrich
    vec3 oceanColor = dayColor * vec3(0.15, 0.22, 0.58) + vec3(0.003, 0.008, 0.035);

    // LAND: Warm goldish-bronze palette — aggressive warm shift with texture preservation
    // Detect vegetation by green dominance over red
    float greenContent = smoothstep(0.0, 0.05, dayColor.g - dayColor.r * 0.85);
    // Base warm shift: boost reds, suppress blues, keep greens moderate
    vec3 landBase = dayColor * vec3(1.45, 1.05, 0.40);
    // Desert: add extra gold/copper warmth
    vec3 desertWarm = landBase + vec3(0.06, 0.03, 0.0);
    // Vegetated: olive-gold — slightly less warm than desert
    vec3 vegWarm = landBase * vec3(0.95, 0.92, 0.85);
    vec3 landColor = mix(desertWarm, vegWarm, greenContent);

    // Blend ocean/land, then restore ice to original
    vec3 gradedColor = mix(landColor, oceanColor, oceanFactor);
    dayColor = mix(gradedColor, dayColor, iceMask);

    // ── Sahara-only UV-region darkening (~30%) ──
    // Sahara: ~15°N–35°N, 20°W–40°E  →  u 0.44–0.61, v 0.31–0.42
    // Arabian: ~15°N–30°N, 35°E–60°E →  u 0.60–0.67, v 0.33–0.42
    float saharaU = smoothstep(0.42, 0.48, vUv.x) * (1.0 - smoothstep(0.62, 0.68, vUv.x));
    float saharaV = smoothstep(0.29, 0.34, vUv.y) * (1.0 - smoothstep(0.40, 0.46, vUv.y));
    float saharaMask = saharaU * saharaV;
    dayColor *= 1.0 - saharaMask * 0.30;

    // ── North America ~15% sunlight reduction (UV-region mask) ──
    float naU = smoothstep(0.02, 0.08, vUv.x) * (1.0 - smoothstep(0.34, 0.40, vUv.x));
    float naV = smoothstep(0.08, 0.14, vUv.y) * (1.0 - smoothstep(0.40, 0.46, vUv.y));
    dayColor *= 1.0 - (naU * naV) * 0.15;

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
    cloudAlpha = smoothstep(0.15, 0.6, cloudAlpha);

    // Clouds are lit by the sun on the day side, dark on night side
    float brightness = 0.04 + 0.96 * light;
    vec3 cloudColor = vec3(brightness);

    // Warm terminator scattering on clouds (sunset/sunrise tint)
    float cloudScatter = exp(-pow(NdotL / 0.22, 2.0)) * 0.4;
    cloudColor += vec3(0.35, 0.12, 0.02) * cloudScatter;

    // Very subtle cool tint on deep night side
    cloudColor += vec3(0.006, 0.010, 0.020) * (1.0 - light);

    gl_FragColor = vec4(cloudColor, cloudAlpha * 0.45);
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

// ── Sub-Components ─────────────────────────────────────────────

function EarthMesh() {
  const dayMap = useLoader(THREE.TextureLoader, '/textures/earth-blue-marble.jpg');
  const nightMap = useLoader(THREE.TextureLoader, '/textures/earth-night-nasa.png');
  const bumpMap = useLoader(THREE.TextureLoader, '/textures/earth-topology.png');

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
      const sunDir = camera.position.clone().normalize().applyAxisAngle(_yAxis, _sunOffset);
      matRef.current.uniforms.uSunDir.value.copy(sunDir);
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[R, 256, 256]} />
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
  const cloudMap = useLoader(THREE.TextureLoader, '/textures/earth-clouds.png');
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
      const sunDir = camera.position.clone().normalize().applyAxisAngle(_yAxis, _sunOffset);
      matRef.current.uniforms.uSunDir.value.copy(sunDir);
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[CLOUD_R, 96, 96]} />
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

    // Only show on the dark side
    float nightFactor = 1.0 - smoothstep(-0.2, 0.15, NdotL);

    vec3 nightColor = texture2D(uNightMap, vUv).rgb;

    // Boost warm city lights — higher definition for financial centers
    vec3 boosted = nightColor * vec3(5.5, 4.2, 2.0);

    // Tighter threshold for cleaner definition (less noise, sharper cities)
    float luminance = dot(nightColor, vec3(0.299, 0.587, 0.114));
    float mask = smoothstep(0.04, 0.14, luminance);

    gl_FragColor = vec4(boosted * mask * nightFactor, mask * nightFactor * 0.9);
  }
`;

function CityLightsMesh() {
  const nightMap = useLoader(THREE.TextureLoader, '/textures/earth-night-nasa.png');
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
      const sunDir = camera.position.clone().normalize().applyAxisAngle(_yAxis, _sunOffset);
      matRef.current.uniforms.uSunDir.value.copy(sunDir);
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[R * 1.002, 256, 256]} />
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
      const sunDir = camera.position.clone().normalize().applyAxisAngle(_yAxis, _sunOffset);
      matRef.current.uniforms.uSunDir.value.copy(sunDir);
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[ATMO_RIM, 96, 96]} />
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
    const tubeGeo = new THREE.TubeGeometry(curve, 120, 0.0012, 4, false);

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
        <sphereGeometry args={[0.022, 12, 12]} />
        <meshBasicMaterial color="#F7FBFF" transparent opacity={0.9} />
      </mesh>
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.022, 12, 12]} />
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

/** Master scene */
function Scene({ autoRotateSpeed }: { autoRotateSpeed: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const angle = useRef(-0.4);

  useFrame(({ pointer }) => {
    if (!groupRef.current) return;

    // Continuous smooth rotation
    angle.current += ROT_SPEED * autoRotateSpeed * 0.016;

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

      {/* Stars (not inside rotating group) */}
      <Stars
        radius={60}
        depth={100}
        count={1500}
        factor={0.25}
        saturation={0}
        fade
        speed={0.2}
      />

      <CameraRig />
    </>
  );
}

// ── Main Export ────────────────────────────────────────────────

function PremiumGlobe({ className, autoRotateSpeed = 1.0 }: PremiumGlobeProps) {
  return (
    <div className={className} style={{ background: 'transparent' }}>
      <Canvas
        dpr={[1, 2]}
        gl={{
          antialias: true,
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