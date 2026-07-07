/* eslint-disable react-hooks/refs */
'use client';

import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture, Html } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════
interface LocationData {
  name: string;
  lat: number;
  lng: number;
  tagline: string;
  events: number;
  delegates: number;
}

interface ConnectionDef {
  from: string;
  to: string;
}

// ═══════════════════════════════════════════════════════════════
// DATA — 8 CBS Markets
// ═══════════════════════════════════════════════════════════════
const LOCATIONS: LocationData[] = [
  { name: 'Kenya', lat: -1.2921, lng: 36.8219, tagline: 'Silicon Savannah — Where Mobile Money Began', events: 3, delegates: 2100 },
  { name: 'Ghana', lat: 5.6037, lng: -0.1870, tagline: 'West Africa\'s Fastest-Growing Fintech Hub', events: 2, delegates: 1400 },
  { name: 'Johannesburg', lat: -26.2041, lng: 28.0473, tagline: 'The Gateway to Southern African Banking', events: 3, delegates: 2500 },
  { name: 'Ethiopia', lat: 9.0222, lng: 38.7469, tagline: 'Africa\'s Next Banking Frontier', events: 1, delegates: 600 },
  { name: 'Riyadh', lat: 24.7136, lng: 46.6753, tagline: 'The Capital of Gulf Banking Innovation', events: 2, delegates: 1800 },
  { name: 'Muscat', lat: 23.5880, lng: 58.3829, tagline: 'Oman\'s Strategic Finance Corridor', events: 1, delegates: 500 },
  { name: 'Turkey', lat: 41.0082, lng: 28.9784, tagline: 'Bridging Europe and the Middle East', events: 2, delegates: 1600 },
  { name: 'Egypt', lat: 30.0444, lng: 31.2357, tagline: 'The Gateway to African Banking Innovation', events: 4, delegates: 3200 },
];

const CONNECTIONS: ConnectionDef[] = [
  { from: 'Egypt', to: 'Riyadh' },
  { from: 'Riyadh', to: 'Muscat' },
  { from: 'Kenya', to: 'Ethiopia' },
  { from: 'Kenya', to: 'Johannesburg' },
  { from: 'Turkey', to: 'Egypt' },
  { from: 'Ghana', to: 'Kenya' },
];

const RIBBON_PATHS: [number, number][][] = [
  [[35, -5], [33, 2], [32, 10], [31, 20], [30, 31], [35, 36], [41, 29]],
  [[-1, 37], [-3, 39], [-8, 40], [-15, 37], [-22, 32], [-26, 28]],
  [[5.5, -0.2], [8, 2], [13, 6], [16, 16], [15, 25], [20, 33]],
  [[41, 29], [36, 36], [33, 44], [29, 47], [25, 47], [24, 55], [23.5, 58.5]],
  [[5.5, -0.2], [6.5, 3.4], [4, 9], [0, 10], [-4, 15], [-12, 20]],
  [[-26, 28], [-20, 28], [-15, 28], [-10, 33], [-5, 36], [-1, 37]],
];

// ═══════════════════════════════════════════════════════════════
// GLSL SHADERS
// ═══════════════════════════════════════════════════════════════

const earthVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const earthFragmentShader = /* glsl */ `
  uniform sampler2D dayTexture;
  uniform sampler2D nightTexture;
  uniform sampler2D bumpTexture;
  uniform sampler2D specularTexture;
  uniform vec3 uSunDirection;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  void main() {
    vec3 normal = normalize(vNormal);
    vec3 sunDir = normalize(uSunDirection);
    float bumpVal = texture2D(bumpTexture, vUv).r;
    vec3 perturbedNormal = normal + (dFdx(vUv).y * dFdy(bumpVal) - dFdy(vUv).y * dFdx(bumpVal)) * 0.8;
    perturbedNormal = normalize(perturbedNormal);
    float NdotL = dot(perturbedNormal, sunDir);
    float dayFactor = smoothstep(-0.12, 0.28, NdotL);
    vec4 dayColor = texture2D(dayTexture, vUv);
    float diffuse = max(NdotL, 0.0);
    vec3 litDay = dayColor.rgb * (0.12 + 0.88 * diffuse);
    float specMap = texture2D(specularTexture, vUv).r;
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 halfDir = normalize(sunDir + viewDir);
    float spec = pow(max(dot(perturbedNormal, halfDir), 0.0), 96.0) * specMap;
    litDay += vec3(0.35, 0.55, 0.85) * spec * 0.5 * dayFactor;
    vec4 nightColor = texture2D(nightTexture, vUv);
    float nightFactor = pow(1.0 - dayFactor, 1.5);
    vec3 litNight = nightColor.rgb * 2.0 * nightFactor;
    vec3 color = litDay + litNight + dayColor.rgb * 0.015;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const atmosphereVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPosition = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const atmosphereFragmentShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float rim = 1.0 - max(dot(vNormal, viewDir), 0.0);
    float intensity = pow(rim, 4.5) * 1.4;
    vec3 color = mix(vec3(0.08, 0.35, 0.85), vec3(0.15, 0.55, 1.0), rim);
    gl_FragColor = vec4(color, intensity * 0.55);
  }
`;

const ribbonVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ribbonFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uSeed;
  varying vec2 vUv;
  float hash(float n) { return fract(sin(n) * 43758.5453123); }
  float noise1D(float x) {
    float i = floor(x);
    float f = fract(x);
    float u = f * f * (3.0 - 2.0 * f);
    return mix(hash(i + uSeed), hash(i + 1.0 + uSeed), u);
  }
  void main() {
    float t = vUv.x;
    float r = vUv.y;
    float flow = fract(t * 4.0 - uTime * uSpeed + uSeed * 10.0);
    float pulse = smoothstep(0.0, 0.15, flow) * smoothstep(0.7, 0.35, flow);
    float n = noise1D(t * 25.0 + uTime * 0.2) * 0.6 + 0.4;
    float n2 = noise1D(t * 12.0 - uTime * 0.15 + 50.0) * 0.4 + 0.6;
    n *= n2;
    float crossFade = pow(1.0 - smoothstep(0.0, 0.5, abs(r)), 1.5);
    vec3 blue = vec3(0.12, 0.42, 0.95);
    vec3 white = vec3(0.7, 0.88, 1.0);
    vec3 color = mix(blue, white, pulse * 0.85) * n;
    float alpha = pulse * crossFade * 0.35 * n;
    gl_FragColor = vec4(color * 1.5, alpha);
  }
`;

const arcVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const arcFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uSeed;
  varying vec2 vUv;
  void main() {
    float t = vUv.x;
    float r = vUv.y;
    float pulse = fract(t * 2.0 - uTime * uSpeed + uSeed * 5.0);
    float brightness = smoothstep(0.0, 0.12, pulse) * smoothstep(0.35, 0.1, pulse);
    float crossFade = pow(1.0 - smoothstep(0.0, 0.5, abs(r)), 1.3);
    float base = 0.08;
    vec3 color = vec3(0.18, 0.5, 1.0);
    float alpha = (base + brightness * 0.7) * crossFade * 0.45;
    gl_FragColor = vec4(color * 1.3, alpha);
  }
`;

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════

const R = 1;

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function isValidVec3(v: THREE.Vector3): boolean {
  return v && isFinite(v.x) && isFinite(v.y) && isFinite(v.z)
    && (v.x !== 0 || v.y !== 0 || v.z !== 0);
}

function slerpVec3(v1: THREE.Vector3, v2: THREE.Vector3, t: number): THREE.Vector3 {
  const a = v1.clone().normalize();
  const b = v2.clone().normalize();
  const dot = Math.min(1, Math.max(-1, a.dot(b)));
  const omega = Math.acos(dot);
  if (omega < 0.001) return a.clone().lerp(b, t).normalize().multiplyScalar(R);
  const sinO = Math.sin(omega);
  // Guard against antipodal points (omega ≈ π) where sinO → 0
  if (sinO < 0.001) {
    // Pick an orthogonal axis and rotate 90° at t
    const ortho = new THREE.Vector3(1, 0, 0);
    if (Math.abs(a.dot(ortho)) > 0.9) ortho.set(0, 1, 0);
    const mid = a.clone().add(b).normalize();
    return mid.clone().lerp(b, t).normalize().multiplyScalar(R);
  }
  const sa = Math.sin((1 - t) * omega) / sinO;
  const sb = Math.sin(t * omega) / sinO;
  return a.clone().multiplyScalar(sa).add(b.clone().multiplyScalar(sb)).normalize().multiplyScalar(R);
}

function pathToPoints(waypoints: [number, number][], altitude: number, segsPerLeg = 40): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = latLngToVec3(waypoints[i][0], waypoints[i][1], 1);
    const b = latLngToVec3(waypoints[i + 1][0], waypoints[i + 1][1], 1);
    if (!isValidVec3(a) || !isValidVec3(b)) continue;
    for (let j = 0; j < segsPerLeg; j++) {
      const t = j / segsPerLeg;
      const slerped = slerpVec3(a, b, t);
      if (!isValidVec3(slerped)) continue;
      const p = slerped.normalize().multiplyScalar(R + altitude + 0.004 * Math.sin(Math.PI * t));
      if (isValidVec3(p)) pts.push(p);
    }
  }
  const last = latLngToVec3(waypoints[waypoints.length - 1][0], waypoints[waypoints.length - 1][1], R + altitude);
  if (isValidVec3(last)) pts.push(last);
  return pts;
}

function greatCirclePoints(
  lat1: number, lng1: number, lat2: number, lng2: number, alt: number, n = 80,
): THREE.Vector3[] {
  const a = latLngToVec3(lat1, lng1, 1);
  const b = latLngToVec3(lat2, lng2, 1);
  if (!isValidVec3(a) || !isValidVec3(b)) return [];
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const slerped = slerpVec3(a, b, t);
    if (!isValidVec3(slerped)) continue;
    const p = slerped.normalize().multiplyScalar(R + alt + 0.015 * Math.sin(Math.PI * t));
    if (isValidVec3(p)) pts.push(p);
  }
  return pts;
}

// ═══════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════

// ─── Earth (Day/Night custom shader) ───────────────────
function EarthMesh() {
  const meshRef = useRef<THREE.Mesh>(null);
  const uTimeRef = useRef(0);
  const [dayMap, nightMap, bumpMap, specMap] = useTexture([
    '/textures/earth-blue-marble.jpg',
    '/textures/earth-night.jpg',
    '/textures/earth-topology.png',
    '/textures/earth-water.png',
  ]);

  const uniformsRef = useRef({
    dayTexture: { value: dayMap },
    nightTexture: { value: nightMap },
    bumpTexture: { value: bumpMap },
    specularTexture: { value: specMap },
    uSunDirection: { value: new THREE.Vector3(5, 3, 5).normalize() },
    uTime: { value: 0 },
  });

  // Keep texture refs in sync when loaded
  useEffect(() => {
    uniformsRef.current.dayTexture.value = dayMap;
    uniformsRef.current.nightTexture.value = nightMap;
    uniformsRef.current.bumpTexture.value = bumpMap;
    uniformsRef.current.specularTexture.value = specMap;
  }, [dayMap, nightMap, bumpMap, specMap]);

  useFrame((_, delta) => {
    uTimeRef.current += delta;
    uniformsRef.current.uTime.value = uTimeRef.current;
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[R, 128, 128]} />
      <shaderMaterial
        vertexShader={earthVertexShader}
        fragmentShader={earthFragmentShader}
        uniforms={uniformsRef.current}
      />
    </mesh>
  );
}

// ─── Atmosphere (Fresnel glow) ────────────────────────
function AtmosphereGlow() {
  return (
    <mesh>
      <sphereGeometry args={[R * 1.16, 64, 64]} />
      <shaderMaterial
        vertexShader={atmosphereVertexShader}
        fragmentShader={atmosphereFragmentShader}
        transparent
        side={THREE.BackSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

// ─── Cloud Layer ──────────────────────────────────────
function CloudLayer() {
  const ref = useRef<THREE.Mesh>(null);
  const [cloudMap] = useTexture(['/textures/earth-clouds.png']);

  useFrame(() => {
    if (ref.current) {
      ref.current.rotation.y += 0.00006;
    }
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[R * 1.006, 64, 64]} />
      <meshBasicMaterial
        map={cloudMap}
        transparent
        opacity={0.12}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

// ─── Single Light Ribbon ──────────────────────────────
function LightRibbon({ path, speed, seed }: { path: THREE.Vector3[]; speed: number; seed: number }) {
  const uTimeRef = useRef(0);

  const { curve, tubeGeo } = useMemo(() => {
    // Validate: need at least 4 valid, distinct points
    const valid = path.filter(isValidVec3);
    if (valid.length < 4) return { curve: null as unknown as THREE.CatmullRomCurve3, tubeGeo: null as unknown as THREE.TubeGeometry };
    // Deduplicate near-duplicate points
    const deduped = [valid[0]];
    for (let i = 1; i < valid.length; i++) {
      if (valid[i].distanceTo(deduped[deduped.length - 1]) > 0.0001) {
        deduped.push(valid[i]);
      }
    }
    if (deduped.length < 4) return { curve: null as unknown as THREE.CatmullRomCurve3, tubeGeo: null as unknown as THREE.TubeGeometry };
    try {
      const c = new THREE.CatmullRomCurve3(deduped, false, 'catmullrom', 0.5);
      const g = new THREE.TubeGeometry(c, Math.min(deduped.length, 200), 0.006, 6, false);
      return { curve: c, tubeGeo: g };
    } catch {
      return { curve: null as unknown as THREE.CatmullRomCurve3, tubeGeo: null as unknown as THREE.TubeGeometry };
    }
  }, [path]);

  const uniformsRef = useRef({
    uTime: { value: 0 },
    uSpeed: { value: speed },
    uSeed: { value: seed },
  });

  useFrame((_, delta) => {
    uTimeRef.current += delta;
    uniformsRef.current.uTime.value = uTimeRef.current;
  });

  if (!curve || !tubeGeo) return null;

  return (
    <mesh geometry={tubeGeo}>
      <shaderMaterial
        vertexShader={ribbonVertexShader}
        fragmentShader={ribbonFragmentShader}
        uniforms={uniformsRef.current}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ─── All Flowing Ribbons ─────────────────────────────
function FlowingRibbons() {
  const ribbons = useMemo(() => {
    return RIBBON_PATHS.map((wp, i) => ({
      points: pathToPoints(wp, 0.008, 35),
      speed: 0.06 + i * 0.012,
      seed: i * 3.7,
      key: `ribbon-${i}`,
    }));
  }, []);

  return (
    <group>
      {ribbons.map((r) => (
        <LightRibbon key={r.key} path={r.points} speed={r.speed} seed={r.seed} />
      ))}
    </group>
  );
}

// ─── Connection Arc ───────────────────────────────────
function ConnectionArc({
  lat1, lng1, lat2, lng2, seed,
}: { lat1: number; lng1: number; lat2: number; lng2: number; seed: number }) {
  const uTimeRef = useRef(0);

  const { curve, tubeGeo } = useMemo(() => {
    const pts = greatCirclePoints(lat1, lng1, lat2, lng2, 0.012, 80);
    if (pts.length < 4) return { curve: null as unknown as THREE.CatmullRomCurve3, tubeGeo: null as unknown as THREE.TubeGeometry };
    try {
      const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
      const g = new THREE.TubeGeometry(c, Math.min(pts.length, 100), 0.004, 5, false);
      return { curve: c, tubeGeo: g };
    } catch {
      return { curve: null as unknown as THREE.CatmullRomCurve3, tubeGeo: null as unknown as THREE.TubeGeometry };
    }
  }, [lat1, lng1, lat2, lng2]);

  const uniformsRef = useRef({
    uTime: { value: 0 },
    uSpeed: { value: 0.12 + seed * 0.02 },
    uSeed: { value: seed },
  });

  useFrame((_, delta) => {
    uTimeRef.current += delta;
    uniformsRef.current.uTime.value = uTimeRef.current;
  });

  if (!curve || !tubeGeo) return null;

  return (
    <mesh geometry={tubeGeo}>
      <shaderMaterial
        vertexShader={arcVertexShader}
        fragmentShader={arcFragmentShader}
        uniforms={uniformsRef.current}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ─── All Connection Arcs ──────────────────────────────
function ConnectionArcs() {
  const locMap = useMemo(() => {
    const m = new Map<string, LocationData>();
    LOCATIONS.forEach((l) => m.set(l.name, l));
    return m;
  }, []);

  return (
    <group>
      {CONNECTIONS.map((c, i) => {
        const a = locMap.get(c.from);
        const b = locMap.get(c.to);
        if (!a || !b) return null;
        return (
          <ConnectionArc
            key={`arc-${c.from}-${c.to}`}
            lat1={a.lat} lng1={a.lng}
            lat2={b.lat} lng2={b.lng}
            seed={i * 2.3}
          />
        );
      })}
    </group>
  );
}

// ─── Single Location Marker + Radar Ring ──────────────
function LocationMarker({
  location, isHovered, onHover, onUnhover,
}: {
  location: LocationData;
  isHovered: boolean;
  onHover: () => void;
  onUnhover: () => void;
}) {
  const markerRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const pos = useMemo(() => latLngToVec3(location.lat, location.lng, R + 0.003), [location]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (markerRef.current) {
      const s = isHovered ? 1.8 : 1.0 + 0.15 * Math.sin(t * 2 + location.lat);
      markerRef.current.scale.setScalar(s);
    }
    if (ringRef.current) {
      const cycle = (t * 0.6 + location.lng * 0.01) % 2.5;
      const ringScale = 1 + cycle * 4;
      const ringOpacity = Math.max(0, 1 - cycle / 2.5) * (isHovered ? 0.7 : 0.35);
      ringRef.current.scale.setScalar(ringScale);
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = ringOpacity;
    }
  });

  return (
    <group position={pos}>
      <mesh
        ref={markerRef}
        onPointerEnter={(e) => { e.stopPropagation(); onHover(); }}
        onPointerLeave={(e) => { e.stopPropagation(); onUnhover(); }}
      >
        <sphereGeometry args={[0.012, 16, 16]} />
        <meshBasicMaterial color="#3b9eff" />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.022, 16, 16]} />
        <meshBasicMaterial color="#3b9eff" transparent opacity={isHovered ? 0.4 : 0.15} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={ringRef} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.015, 0.025, 48]} />
        <meshBasicMaterial color="#3b9eff" transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      {isHovered && (
        <Html distanceFactor={8} style={{ pointerEvents: 'none' }} position={[0, 0.08, 0]}>
          <div
            style={{
              background: 'rgba(10, 15, 30, 0.75)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(59, 158, 255, 0.25)',
              borderRadius: '12px',
              padding: '14px 18px',
              color: '#f0f4ff',
              fontSize: '13px',
              lineHeight: 1.5,
              whiteSpace: 'nowrap',
              boxShadow: '0 8px 32px rgba(0, 40, 120, 0.3), inset 0 1px 0 rgba(255,255,255,0.06)',
              transform: 'translateX(-50%)',
              minWidth: '180px',
            }}
          >
            <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '4px', color: '#fff' }}>
              {location.name}
            </div>
            <div style={{ color: 'rgba(180, 210, 255, 0.8)', fontSize: '11px', marginBottom: '10px' }}>
              {location.tagline}
            </div>
            <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: 'rgba(160, 200, 255, 0.7)' }}>
              <span><strong style={{ color: '#5eaaff' }}>{location.events}</strong> Events</span>
              <span><strong style={{ color: '#5eaaff' }}>{location.delegates.toLocaleString()}</strong> Delegates</span>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

// ─── All Markers ──────────────────────────────────────
function GlobeMarkers({ onHoverChange }: { onHoverChange: (name: string | null) => void }) {
  const [hovered, setHovered] = useState<string | null>(null);

  const handleHover = useCallback((name: string) => {
    setHovered(name);
    onHoverChange(name);
  }, [onHoverChange]);

  const handleUnhover = useCallback(() => {
    setHovered(null);
    onHoverChange(null);
  }, [onHoverChange]);

  return (
    <group>
      {LOCATIONS.map((loc) => (
        <LocationMarker
          key={loc.name}
          location={loc}
          isHovered={hovered === loc.name}
          onHover={() => handleHover(loc.name)}
          onUnhover={handleUnhover}
        />
      ))}
    </group>
  );
}

// ─── Scene Controller (rotation, inertia, auto-rotate) ─
function SceneController({ globeRef, onCursorChange }: { globeRef: React.RefObject<THREE.Group | null>; onCursorChange: (c: string) => void }) {
  const gl = useThree();
  const isDragging = useRef(false);
  const prevMouse = useRef({ x: 0, y: 0 });
  const velocity = useRef({ x: 0, y: 0 });
  const autoRotateActive = useRef(true);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hoveredMarkerRef = useRef<string | null>(null);

  const setCursor = useCallback((cursor: string) => {
    onCursorChange(cursor);
  }, [onCursorChange]);

  const onPointerDown = useCallback((e: PointerEvent) => {
    if (hoveredMarkerRef.current) return;
    isDragging.current = true;
    prevMouse.current = { x: e.clientX, y: e.clientY };
    velocity.current = { x: 0, y: 0 };
    autoRotateActive.current = false;
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    setCursor('grabbing');
  }, [setCursor]);

  const onPointerMove = useCallback((e: PointerEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - prevMouse.current.x;
    const dy = e.clientY - prevMouse.current.y;
    velocity.current = { x: dx * 0.004, y: dy * 0.004 };
    prevMouse.current = { x: e.clientX, y: e.clientY };
  }, []);

  const onPointerUp = useCallback(() => {
    isDragging.current = false;
    setCursor('grab');
    resumeTimer.current = setTimeout(() => { autoRotateActive.current = true; }, 3000);
  }, [setCursor]);

  useEffect(() => {
    const el = (gl as unknown as { domElement: HTMLCanvasElement }).domElement;
    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [(gl as unknown as { domElement: HTMLCanvasElement }).domElement, onPointerDown, onPointerMove, onPointerUp]);

  useFrame(() => {
    const globe = globeRef.current;
    if (!globe) return;

    if (isDragging.current) {
      globe.rotation.y += velocity.current.x;
      globe.rotation.x = Math.max(-0.6, Math.min(0.6, globe.rotation.x + velocity.current.y));
    } else {
      globe.rotation.y += velocity.current.x;
      globe.rotation.x += velocity.current.y;
      globe.rotation.x = Math.max(-0.6, Math.min(0.6, globe.rotation.x));
      velocity.current.x *= 0.94;
      velocity.current.y *= 0.94;
      if (Math.abs(velocity.current.x) < 0.00001) velocity.current.x = 0;
      if (Math.abs(velocity.current.y) < 0.00001) velocity.current.y = 0;
      if (autoRotateActive.current) {
        globe.rotation.y += 0.00078;
      }
    }
  });

  return (
    <GlobeMarkers onHoverChange={(name) => { hoveredMarkerRef.current = name; }} />
  );
}

// ─── Scene (lights, post-processing, composition) ─────
function Scene({ globeRef, onCursorChange }: { globeRef: React.RefObject<THREE.Group | null>; onCursorChange: (c: string) => void }) {
  return (
    <>
      <ambientLight intensity={0.06} color="#b0c4ff" />
      <directionalLight position={[5, 3, 5]} intensity={2.0} color="#fff5e8" />
      <directionalLight position={[-3, -1, -3]} intensity={0.4} color="#4488cc" />
      <directionalLight position={[0, 5, 0]} intensity={0.3} color="#aaccff" />

      <group ref={globeRef} rotation-y={-0.35}>
        <EarthMesh />
        <AtmosphereGlow />
        <CloudLayer />
        <FlowingRibbons />
        <ConnectionArcs />
        <SceneController globeRef={globeRef} onCursorChange={onCursorChange} />
      </group>

      <EffectComposer>
        <Bloom intensity={1.4} luminanceThreshold={0.35} luminanceSmoothing={0.9} mipmapBlur />
      </EffectComposer>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// MAIN EXPORT
// ═══════════════════════════════════════════════════════════════
export default function PremiumGlobe() {
  const globeRef = useRef<THREE.Group | null>(null);
  const [cursor, setCursor] = useState('grab');

  return (
    <div className="w-full h-full" style={{ cursor, touchAction: 'none' }}>
      <Canvas
        camera={{ position: [0, 0, 2.8], fov: 45, near: 0.1, far: 100 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
        }}
        dpr={[1, 2]}
        style={{ background: 'transparent' }}
      >
        <Scene globeRef={globeRef} onCursorChange={setCursor} />
      </Canvas>
    </div>
  );
}