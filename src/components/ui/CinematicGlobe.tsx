'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/* ──────────────────────────────────────────────────────────────
   CinematicGlobe  –  hyper-realistic Three.js Earth with
   network arcs, atmospheric Fresnel glow, city lights, clouds,
   and a sparse star-field.
   ────────────────────────────────────────────────────────────── */

// ── City coordinates (lat, lng) ──────────────────────────────
const CITIES: [number, number][] = [
  [30.04, 31.24],    // Cairo
  [25.20, 55.27],    // Dubai
  [-26.20, 28.05],   // Johannesburg
  [6.52, 3.38],      // Lagos
  [-1.29, 36.82],    // Nairobi
  [24.71, 46.68],    // Riyadh
  [33.57, -7.59],    // Casablanca
  [5.60, -0.19],     // Accra
  [40.71, -74.01],   // New York
  [51.51, -0.13],    // London
  [1.35, 103.82],    // Singapore
  [19.08, 72.88],    // Mumbai
  [24.45, 54.38],    // Abu Dhabi
  [-1.94, 29.87],    // Kigali
  [9.01, 38.76],     // Addis Ababa
];

// Connection pairs (index into CITIES) – ~20 intentional links
const CONNECTIONS: [number, number][] = [
  [0, 1],  [0, 5],  [0, 9],  [1, 5],
  [1, 11], [1, 10], [2, 4],  [2, 3],
  [3, 7],  [4, 14], [6, 9],  [8, 0],
  [8, 9],  [12, 1], [13, 4], [0, 7],
];

// ── Texture CDN (three-globe package on unpkg) ───────────────
const TEX = {
  day:   'https://unpkg.com/three-globe@2.31.1/example/img/earth-day.jpg',
  night: 'https://unpkg.com/three-globe@2.31.1/example/img/earth-night.jpg',
  cloud: 'https://unpkg.com/three-globe@2.31.1/example/img/earth-clouds.png',
  bump:  'https://unpkg.com/three-globe@2.31.1/example/img/earth-topology.png',
} as const;

// ── GLSL Shaders ─────────────────────────────────────────────

const earthVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const earthFrag = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D bumpMap;
  uniform vec3 uSunDir;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    // Sample textures
    vec3 day   = texture2D(dayMap, vUv).rgb;
    vec3 night = texture2D(nightMap, vUv).rgb;

    // Simple bump perturbation
    float b = texture2D(bumpMap, vUv).r;
    N = normalize(N + (b - 0.5) * 0.04);

    // Day / night blend
    float NdotL = dot(N, L);
    float dayFactor = smoothstep(-0.12, 0.28, NdotL);

    // Diffuse
    float diff = max(NdotL, 0.0) * 0.85 + 0.15;

    // Specular (ocean shine)
    float spec = pow(max(dot(N, H), 0.0), 80.0) * 0.35 * dayFactor;

    // Combine
    vec3 color = mix(night * 1.4, day * diff, dayFactor) + vec3(spec);

    // Atmospheric rim darkening
    float rim = 1.0 - max(dot(V, N), 0.0);
    color = mix(color, color * 0.25, pow(rim, 4.0) * 0.45);

    // Slight warm tint on city-lights side
    color += night * vec3(1.0, 0.85, 0.55) * (1.0 - dayFactor) * 0.3;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const cloudVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const cloudFrag = /* glsl */ `
  uniform sampler2D cloudMap;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);

    float c = texture2D(cloudMap, vUv).r;

    // Fade clouds at limb
    float rim = 1.0 - max(dot(V, N), 0.0);
    float edgeFade = 1.0 - pow(rim, 2.5);

    gl_FragColor = vec4(vec3(1.0), c * 0.35 * edgeFade);
  }
`;

const atmoVert = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const atmoFrag = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    float rim = 1.0 - max(dot(V, N), 0.0);
    float intensity = pow(rim, 3.0);
    // #6EE7FF
    vec3 col = vec3(0.433, 0.906, 1.0);
    gl_FragColor = vec4(col, intensity * 0.45);
  }
`;

// ── Helpers ──────────────────────────────────────────────────

function latLngToVec3(lat: number, lng: number, r: number): THREE.Vector3 {
  const phi   = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
     r * Math.cos(phi),
     r * Math.sin(phi) * Math.sin(theta),
  );
}

function greatCircleArc(
  from: [number, number],
  to: [number, number],
  radius: number,
  segments = 64,
): THREE.Vector3[] {
  const start = latLngToVec3(from[0], from[1], radius);
  const end   = latLngToVec3(to[0], to[1], radius);

  const angle = start.angleTo(end);
  const arcH  = angle * radius * 0.12; // proportional elevation

  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    // Slerp
    const pt = new THREE.Vector3().copy(start).lerp(end, t).normalize();
    // Lift
    const lift = Math.sin(t * Math.PI) * arcH;
    pt.multiplyScalar(radius + lift);
    pts.push(pt);
  }
  return pts;
}

function createStarfield(count: number): THREE.Points {
  const positions = new Float32Array(count * 3);
  const sizes     = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    // Random point on a large sphere shell
    const theta = Math.random() * Math.PI * 2;
    const phi   = Math.acos(2 * Math.random() - 1);
    const r     = 80 + Math.random() * 120;
    positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
    sizes[i] = 0.5 + Math.random() * 1.5;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.12,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });

  return new THREE.Points(geo, mat);
}

// ── Component ────────────────────────────────────────────────

interface CinematicGlobeProps {
  className?: string;
}

export default function CinematicGlobe({ className = '' }: CinematicGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef     = useRef<number>(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ── Renderer ──
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x05070A, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // ── Scene & Camera ──
    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
    camera.position.set(0, 0.4, 2.8);
    camera.lookAt(0, 0, 0);

    // ── Lights ──
    const sun = new THREE.DirectionalLight(0xfff8f0, 1.8);
    sun.position.set(5, 3, 2); // upper-left as per reference
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0x1a2a4a, 0.35));

    // Sun direction uniform (normalised world-space)
    const sunDir = new THREE.Vector3(5, 3, 2).normalize();

    // ── Texture loader ──
    const loader = new THREE.TextureLoader();
    const load = (url: string) =>
      new Promise<THREE.Texture>((resolve) => {
        loader.load(url, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          resolve(tex);
        });
      });

    // ── Build scene once textures are ready ──
    let destroyed = false;
    const RADIUS = 1;

    (async () => {
      const [dayTex, nightTex, cloudTex, bumpTex] = await Promise.all([
        load(TEX.day),
        load(TEX.night),
        load(TEX.cloud),
        load(TEX.bump),
      ]);

      if (destroyed) return;

      // ── Earth ──
      const earthGeo = new THREE.SphereGeometry(RADIUS, 96, 64);
      const earthMat = new THREE.ShaderMaterial({
        vertexShader: earthVert,
        fragmentShader: earthFrag,
        uniforms: {
          dayMap:   { value: dayTex },
          nightMap: { value: nightTex },
          bumpMap:  { value: bumpTex },
          uSunDir:  { value: sunDir },
        },
      });
      const earth = new THREE.Mesh(earthGeo, earthMat);

      // ── Clouds ──
      const cloudGeo = new THREE.SphereGeometry(RADIUS * 1.006, 80, 48);
      const cloudMat = new THREE.ShaderMaterial({
        vertexShader: cloudVert,
        fragmentShader: cloudFrag,
        uniforms: { cloudMap: { value: cloudTex } },
        transparent: true,
        depthWrite: false,
      });
      const clouds = new THREE.Mesh(cloudGeo, cloudMat);

      // ── Atmosphere (Fresnel rim) ──
      const atmoGeo = new THREE.SphereGeometry(RADIUS * 1.18, 64, 40);
      const atmoMat = new THREE.ShaderMaterial({
        vertexShader: atmoVert,
        fragmentShader: atmoFrag,
        transparent: true,
        side: THREE.BackSide,
        depthWrite: false,
      });
      const atmosphere = new THREE.Mesh(atmoGeo, atmoMat);

      // ── Globe group ──
      const globeGroup = new THREE.Group();
      globeGroup.add(earth, clouds, atmosphere);

      // Rotate to show Americas initially (matching reference)
      globeGroup.rotation.y = -0.3;

      scene.add(globeGroup);

      // ── Network arcs ──
      const arcGroup = new THREE.Group();
      const arcColor = new THREE.Color(0x6ee7ff);

      CONNECTIONS.forEach(([a, b]) => {
        const from = CITIES[a];
        const to   = CITIES[b];
        if (!from || !to) return;

        const pts = greatCircleArc(from, to, RADIUS, 64);
        const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);

        // Core line
        const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.003, 6, false);
        const tubeMat = new THREE.MeshBasicMaterial({
          color: arcColor,
          transparent: true,
          opacity: 0.85,
        });
        arcGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

        // Glow line (wider, dimmer)
        const glowGeo = new THREE.TubeGeometry(curve, 48, 0.012, 6, false);
        const glowMat = new THREE.MeshBasicMaterial({
          color: arcColor,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        });
        arcGroup.add(new THREE.Mesh(glowGeo, glowMat));
      });

      // ── Node dots ──
      const nodeGeo = new THREE.SphereGeometry(0.012, 12, 12);
      const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

      // Deduplicate nodes
      const nodePositions = new Set<string>();
      CITIES.forEach(([lat, lng]) => {
        const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
        if (nodePositions.has(key)) return;
        nodePositions.add(key);

        const pos = latLngToVec3(lat, lng, RADIUS * 1.005);
        const node = new THREE.Mesh(nodeGeo, nodeMat.clone());
        node.position.copy(pos);

        // Node glow
        const haloGeo = new THREE.SphereGeometry(0.028, 12, 12);
        const haloMat = new THREE.MeshBasicMaterial({
          color: 0x6ee7ff,
          transparent: true,
          opacity: 0.25,
          depthWrite: false,
        });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.position.copy(pos);

        arcGroup.add(node, halo);
      });

      globeGroup.add(arcGroup);

      // ── Starfield ──
      const stars = createStarfield(1800);
      scene.add(stars);

      // ── Resize handler ──
      const onResize = () => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      onResize();
      const ro = new ResizeObserver(onResize);
      ro.observe(container);

      // ── Animation loop ──
      const clock = new THREE.Clock();
      let mouseX = 0;
      let mouseY = 0;

      const onMouse = (e: MouseEvent) => {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('mousemove', onMouse);

      const tick = () => {
        if (destroyed) return;
        frameRef.current = requestAnimationFrame(tick);

        const t = clock.getElapsedTime();

        // Slow earth rotation
        earth.rotation.y   += 0.0008;
        clouds.rotation.y  += 0.001; // clouds slightly faster

        // Subtle mouse parallax on the globe group
        globeGroup.rotation.x += (mouseY * 0.08 - globeGroup.rotation.x) * 0.02;
        const targetY = -0.3 + mouseX * 0.06;
        globeGroup.rotation.y += (targetY - globeGroup.rotation.y) * 0.02;

        // Slow star rotation
        stars.rotation.y = t * 0.005;

        renderer.render(scene, camera);
      };
      tick();

      // ── Cleanup ──
      return () => {
        destroyed = true;
        cancelAnimationFrame(frameRef.current);
        ro.disconnect();
        window.removeEventListener('mousemove', onMouse);
        renderer.dispose();
        earthGeo.dispose();
        earthMat.dispose();
        cloudGeo.dispose();
        cloudMat.dispose();
        atmoGeo.dispose();
        atmoMat.dispose();
        nodeGeo.dispose();
        dayTex.dispose();
        nightTex.dispose();
        cloudTex.dispose();
        bumpTex.dispose();
        arcGroup.traverse((child) => {
          if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
          if ((child as THREE.Mesh).material) {
            const mat = (child as THREE.Mesh).material as THREE.Material;
            mat.dispose();
          }
        });
        if (renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
      };
    })();

    return () => {
      destroyed = true;
      cancelAnimationFrame(frameRef.current);
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full ${className}`}
      style={{ background: '#05070A' }}
    />
  );
}