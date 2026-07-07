'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import * as THREE from 'three';
import { MapPin } from 'lucide-react';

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
  highlightedRegion?: string | null;
  onRegionHover?: (slug: string) => void;
  onRegionLeave?: () => void;
}

/* ═══════════════════════════════════════════════════════════════
   DATA — 8 CBS markets + connections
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
  { from: 'egypt', to: 'ethiopia' },
  { from: 'egypt', to: 'ghana' },
  { from: 'egypt', to: 'turkey' },
  { from: 'kenya', to: 'ethiopia' },
  { from: 'kenya', to: 'johannesburg' },
  { from: 'kenya', to: 'oman' },
  { from: 'ghana', to: 'johannesburg' },
  { from: 'turkey', to: 'riyadh' },
  { from: 'oman', to: 'riyadh' },
];

/* ═══════════════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════════════ */

const GLOBE_RADIUS = 2;
const CAMERA_DISTANCE = 5.0;
const AUTO_ROTATION_SPEED = (2 * Math.PI) / 150; // 150s per revolution
const IDLE_RESUME_DELAY = 3;
const FLOW_PARTICLES_PER_CONNECTION = 220;
const AMBIENT_PARTICLE_COUNT = 900;
const STAR_COUNT = 350;
const ARC_LINE_POINTS = 128; // High-point-count arc trail lines

/* ═══════════════════════════════════════════════════════════════
   GLSL: SIMPLEX 3D NOISE (Ashima Arts)
   ═══════════════════════════════════════════════════════════════ */

const SIMPLEX_NOISE_GLSL = /* glsl */ `
vec3 mod289v3(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289v4(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289v4(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289v3(i);
  vec4 p=permute(permute(permute(
    i.z+vec4(0.0,i1.z,i2.z,1.0))
    +i.y+vec4(0.0,i1.y,i2.y,1.0))
    +i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */

function latLngToVec3(lat: number, lng: number, r: number): THREE.Vector3 {
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  return new THREE.Vector3(
    r * Math.cos(lngRad) * Math.cos(latRad),
    r * Math.sin(latRad),
    -r * Math.sin(lngRad) * Math.cos(latRad),
  );
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function getBySlug(slug: string): GlobeLocation | undefined {
  return CBS_LOCATIONS.find((l) => l.slug === slug);
}

/** Create a CatmullRom curve between two cities arcing above the surface */
function createFlowCurve(from: GlobeLocation, to: GlobeLocation, seed: number): THREE.CatmullRomCurve3 {
  const start = latLngToVec3(from.lat, from.lng, GLOBE_RADIUS * 1.004);
  const end = latLngToVec3(to.lat, to.lng, GLOBE_RADIUS * 1.004);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const dist = start.distanceTo(end);
  const arcHeight = GLOBE_RADIUS + dist * 0.22;
  mid.normalize().multiplyScalar(arcHeight);

  // Add organic variation via seed
  const angle = Math.atan2(mid.z, mid.x);
  const noise = Math.sin(seed * 7.31) * 0.2;
  mid.applyAxisAngle(new THREE.Vector3(0, 1, 0), noise);
  mid.normalize().multiplyScalar(arcHeight);

  return new THREE.CatmullRomCurve3([start, mid, end]);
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
  const [activeLabel, setActiveLabel] = useState<{
    slug: string;
    name: string;
    country: string;
    x: number;
    y: number;
  } | null>(null);

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const frameIdRef = useRef(0);

  // Camera / drag state
  const cam = useRef({
    lat: 10,
    lng: 20,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartLat: 0,
    dragStartLng: 0,
    velocityX: 0,
    velocityY: 0,
    prevPointerX: 0,
    prevPointerY: 0,
    prevPointerTime: 0,
    lastInteractionTime: 0,
    // Highlight blend
    highlightLat: 0,
    highlightLng: 0,
    highlightBlend: 0,
  });

  /* ═══════════════════════════════════════════════════════════
     MAIN SETUP EFFECT
     ═══════════════════════════════════════════════════════════ */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;

    /* ──────────── Renderer ──────────── */
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    /* ──────────── Scene ──────────── */
    const scene = new THREE.Scene();

    /* ──────────── Camera ──────────── */
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 200);
    camera.position.set(0, 0, CAMERA_DISTANCE);
    cameraRef.current = camera;

    /* ──────────── Post-processing (async) ──────────── */
    let composer: InstanceType<typeof import('postprocessing')['EffectComposer']> | null = null;

    const initPostProcessing = async () => {
      try {
        const pp = await import('postprocessing');
        const { EffectComposer, RenderPass, BloomEffect, EffectPass, VignetteEffect } = pp;
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));

        const bloom = new BloomEffect({
          intensity: 1.0,
          luminanceThreshold: 0.4,
          luminanceSmoothing: 0.4,
          mipmapBlur: true,
        });
        composer.addPass(new EffectPass(camera, bloom));

        const vignette = new VignetteEffect({ offset: 0.35, darkness: 0.3 });
        composer.addPass(new EffectPass(camera, vignette));
      } catch (e) {
        console.warn('Postprocessing unavailable, using direct render:', e);
      }
    };
    initPostProcessing();

    /* ──────────── Cinematic Lighting ──────────── */
    const sunDir = new THREE.Vector3(0.7, 0.3, 0.6).normalize();

    const ambientLight = new THREE.AmbientLight(0x0a1628, 0.5);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffeedd, 1.2);
    sunLight.position.copy(sunDir.clone().multiplyScalar(12));
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x2244aa, 0.6);
    rimLight.position.set(-5, -2, -6);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x112244, 0.3);
    fillLight.position.set(0, 5, -3);
    scene.add(fillLight);

    const pointLight = new THREE.PointLight(0x3366cc, 0.4, 15);
    pointLight.position.set(-3, 2, 4);
    scene.add(pointLight);

    /* ═══════════════════════════════════════════════════════
       STAR FIELD — subtle tiny particles
       ═══════════════════════════════════════════════════════ */
    const starPositions = new Float32Array(STAR_COUNT * 3);
    const starSizes = new Float32Array(STAR_COUNT);
    for (let i = 0; i < STAR_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 35 + Math.random() * 25;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);
      starSizes[i] = 0.2 + Math.random() * 0.6;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    const starMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: renderer.getPixelRatio() },
      },
      vertexShader: `
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vOpacity;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.0);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=aSize*uPixelRatio*(120.0/-mv.z);
          float twinkle=sin(uTime*1.2+position.x*6.0+position.y*4.0)*0.3+0.7;
          vOpacity=twinkle*0.35;
        }
      `,
      fragmentShader: `
        varying float vOpacity;
        void main(){
          float d=length(gl_PointCoord-0.5);
          if(d>0.5)discard;
          float a=smoothstep(0.5,0.02,d)*vOpacity;
          gl_FragColor=vec4(0.75,0.82,1.0,a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    /* ═══════════════════════════════════════════════════════
       PBR EARTH — multi-texture physically based (BRIGHTER)
       ═══════════════════════════════════════════════════════ */
    // Default 1x1 black texture for unloaded texture uniforms
    const defaultTex = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat,
    );
    defaultTex.needsUpdate = true;

    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 128, 128);
    const earthMat = new THREE.ShaderMaterial({
      uniforms: {
        uDayMap: { value: defaultTex },
        uNightMap: { value: defaultTex },
        uCloudMap: { value: defaultTex },
        uBumpMap: { value: defaultTex },
        uSunDir: { value: sunDir },
        uCloudOffset: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vWorldPos;
        void main(){
          vUv=uv;
          vNormal=normalize(normalMatrix*normal);
          vec4 mv=modelViewMatrix*vec4(position,1.0);
          vViewPos=mv.xyz;
          vWorldPos=(modelMatrix*vec4(position,1.0)).xyz;
          gl_Position=projectionMatrix*mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uDayMap;
        uniform sampler2D uNightMap;
        uniform sampler2D uCloudMap;
        uniform sampler2D uBumpMap;
        uniform vec3 uSunDir;
        uniform float uCloudOffset;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vWorldPos;

        void main(){
          vec3 n=normalize(vNormal);
          vec3 viewDir=normalize(-vViewPos);
          vec3 sunDir=normalize(uSunDir);

          // Bump mapping for terrain
          vec2 bUv=vUv;
          float bCenter=texture2D(uBumpMap,bUv).r;
          float bRight=texture2D(uBumpMap,bUv+vec2(0.001,0.0)).r;
          float bUp=texture2D(uBumpMap,bUv+vec2(0.0,0.001)).r;
          vec3 bumpNormal=normalize(n+vec3((bCenter-bRight)*2.0,(bCenter-bUp)*2.0,0.0));
          n=mix(n,bumpNormal,0.35);

          // Sun lighting
          float NdotL=dot(n,sunDir);
          float diffuse=max(0.0,NdotL);
          float wrap=max(0.0,(NdotL+0.15)/1.15);

          // Day/night blend
          float dayFactor=smoothstep(-0.12,0.35,NdotL);

          // Sample textures
          vec3 dayColor=texture2D(uDayMap,vUv).rgb;
          vec3 nightColor=texture2D(uNightMap,vUv).rgb;

          // Ocean detection
          float blue=dayColor.b;
          float red=dayColor.r;
          float green=dayColor.g;
          float lum=dot(dayColor,vec3(0.299,0.587,0.114));
          float ocean=smoothstep(0.12,0.32,blue-max(red,green)*0.55);
          ocean*=smoothstep(0.04,0.09,lum);

          // Brighter Earth: land and ocean color multipliers
          vec3 landCol=dayColor*vec3(0.85,0.88,0.95);
          vec3 oceanCol=dayColor*vec3(0.12,0.28,0.5);
          vec3 surfaceColor=mix(landCol,oceanCol,ocean);

          // Brighter day lighting: 0.1 + wrap * 0.92
          vec3 dayLit=surfaceColor*(0.1+wrap*0.92);

          // Stronger specular on oceans: 0.8 (was 0.5)
          vec3 halfDir=normalize(sunDir+viewDir);
          float spec=pow(max(0.0,dot(n,halfDir)),150.0);
          dayLit+=vec3(0.15,0.3,0.6)*spec*ocean*0.8;

          // Secondary specular (broader, subtle)
          float spec2=pow(max(0.0,dot(n,halfDir)),30.0);
          dayLit+=vec3(0.06,0.12,0.25)*spec2*ocean*0.2;

          // Night side with warm golden city lights — intensity 1.5
          vec3 nightLit=nightColor*vec3(1.1,0.88,0.5)*1.5;

          // Blend day/night
          vec3 surface=mix(nightLit,dayLit,dayFactor);

          // Clouds
          vec2 cloudUv=vec2(vUv.x+uCloudOffset,vUv.y);
          float cloudAlpha=texture2D(uCloudMap,cloudUv).r;
          vec3 cloudCol=vec3(1.0)*(0.15+wrap*0.7);
          float cloudVis=cloudAlpha*0.35*(0.2+dayFactor*0.8);
          surface=mix(surface,cloudCol,cloudVis);

          // Fresnel rim atmosphere
          float fresnel=1.0-max(0.0,dot(viewDir,n));
          fresnel=pow(fresnel,3.2);
          surface+=vec3(0.08,0.28,0.75)*fresnel*0.45;

          // Subtle terminator transition (warm tint at day/night boundary)
          float terminator=1.0-smoothstep(0.0,0.25,abs(NdotL));
          surface+=vec3(0.15,0.06,0.02)*terminator*0.15;

          gl_FragColor=vec4(surface,1.0);
        }
      `,
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earth);

    // Load Earth textures
    const texLoader = new THREE.TextureLoader();
    texLoader.crossOrigin = 'anonymous';

    texLoader.load(
      'https://unpkg.com/three-globe@2.31.1/example/img/earth-blue-marble.jpg',
      (tex) => { tex.colorSpace = THREE.SRGBColorSpace; earthMat.uniforms.uDayMap.value = tex; },
      undefined,
      () => { /* fallback: shader renders dark navy */ },
    );
    texLoader.load(
      'https://unpkg.com/three-globe@2.31.1/example/img/earth-night.jpg',
      (tex) => { tex.colorSpace = THREE.SRGBColorSpace; earthMat.uniforms.uNightMap.value = tex; },
      undefined,
      () => {},
    );
    texLoader.load(
      'https://unpkg.com/three-globe@2.31.1/example/img/earth-clouds.png',
      (tex) => { earthMat.uniforms.uCloudMap.value = tex; },
      undefined,
      () => {},
    );
    texLoader.load(
      'https://unpkg.com/three-globe@2.31.1/example/img/earth-topology.png',
      (tex) => { earthMat.uniforms.uBumpMap.value = tex; },
      undefined,
      () => {},
    );

    /* ═══════════════════════════════════════════════════════
       ATMOSPHERE — 3 layers (DRAMATICALLY STRONGER)
       ═══════════════════════════════════════════════════════ */

    // Layer 1: Thin blue atmosphere (front-face Fresnel) — opacity 0.55 (was 0.3)
    const atmosInnerGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.008, 80, 80);
    const atmosInnerMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main(){
          vNormal=normalize(normalMatrix*normal);
          vec4 mv=modelViewMatrix*vec4(position,1.0);
          vViewPos=mv.xyz;
          gl_Position=projectionMatrix*mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main(){
          vec3 vd=normalize(-vViewPos);
          float f=1.0-max(0.0,dot(vd,normalize(vNormal)));
          f=pow(f,3.8);
          float breathe=sin(uTime*0.4)*0.08+1.0;
          vec3 col=mix(vec3(0.06,0.2,0.6),vec3(0.15,0.45,1.0),f);
          gl_FragColor=vec4(col,f*0.85*breathe);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Mesh(atmosInnerGeo, atmosInnerMat));

    // Layer 2: Volumetric halo (back-face) — opacity 0.55, more vivid (was 0.35)
    const atmosMidGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.04, 64, 64);
    const atmosMidMat = new THREE.ShaderMaterial({
      uniforms: { uCamPos: { value: camera.position } },
      vertexShader: `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main(){
          vec4 wp=modelMatrix*vec4(position,1.0);
          vWorldPos=wp.xyz;
          vWorldNormal=normalize(mat3(modelMatrix)*normal);
          gl_Position=projectionMatrix*viewMatrix*wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uCamPos;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main(){
          vec3 vd=normalize(uCamPos-vWorldPos);
          float f=1.0-max(0.0,dot(vd,vWorldNormal));
          f=pow(f,2.2);
          vec3 col=mix(vec3(0.1,0.35,0.85),vec3(0.35,0.7,1.0),f);
          gl_FragColor=vec4(col,f*0.8);
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(atmosMidGeo, atmosMidMat));

    // Layer 3: Outer bloom glow — opacity 0.4, radius 1.18 (was 0.22, 1.14)
    const atmosOuterGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.22, 48, 48);
    const atmosOuterMat = new THREE.ShaderMaterial({
      uniforms: { uCamPos: { value: camera.position } },
      vertexShader: `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main(){
          vec4 wp=modelMatrix*vec4(position,1.0);
          vWorldPos=wp.xyz;
          vWorldNormal=normalize(mat3(modelMatrix)*normal);
          gl_Position=projectionMatrix*viewMatrix*wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uCamPos;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main(){
          vec3 vd=normalize(uCamPos-vWorldPos);
          float f=1.0-max(0.0,dot(vd,vWorldNormal));
          f=pow(f,2.8);
          vec3 col=mix(vec3(0.06,0.18,0.6),vec3(0.2,0.5,1.0),f);
          gl_FragColor=vec4(col,f*0.6);
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(atmosOuterGeo, atmosOuterMat));

    /* ═══════════════════════════════════════════════════════
       PREMIUM PULSE BEACONS (MORE DRAMATIC)
       ═══════════════════════════════════════════════════════ */
    const markersGroup = new THREE.Group();
    scene.add(markersGroup);

    const markerMeshes = new Map<string, THREE.Mesh>();
    const pulseRings = new Map<string, THREE.Mesh[]>();
    const spriteMap = new Map<string, THREE.Sprite>();
    const spriteMapOuter = new Map<string, THREE.Sprite>(); // Second, larger halo sprite
    const lightColumns = new Map<string, THREE.Mesh>();

    // Shared geometries — larger for more drama
    const coreGeo = new THREE.SphereGeometry(0.04, 14, 14);
    const ringGeo = new THREE.RingGeometry(0.06, 0.10, 32);
    const columnGeo = new THREE.CylinderGeometry(0.004, 0.012, 0.5, 8);

    // Glow sprite texture (white core → electric blue → transparent)
    const sprCanvas = document.createElement('canvas');
    sprCanvas.width = 128;
    sprCanvas.height = 128;
    const sprCtx = sprCanvas.getContext('2d')!;
    const sprGrad = sprCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    sprGrad.addColorStop(0, 'rgba(255,255,255,1)');
    sprGrad.addColorStop(0.08, 'rgba(180,220,255,0.9)');
    sprGrad.addColorStop(0.2, 'rgba(80,160,255,0.5)');
    sprGrad.addColorStop(0.45, 'rgba(30,100,255,0.15)');
    sprGrad.addColorStop(1, 'rgba(10,50,200,0)');
    sprCtx.fillStyle = sprGrad;
    sprCtx.fillRect(0, 0, 128, 128);
    const sprTex = new THREE.CanvasTexture(sprCanvas);

    // Light column shader material
    const columnMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying float vHeight;
        void main(){
          // CylinderGeometry UV.y maps 0→bottom, 1→top
          vHeight=uv.y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying float vHeight;
        void main(){
          float fade=pow(1.0-vHeight,2.0);
          float pulse=sin(uTime*3.0+vHeight*6.28)*0.15+0.85;
          float alpha=fade*0.55*pulse;
          vec3 col=mix(vec3(0.6,0.85,1.0),vec3(0.15,0.4,1.0),vHeight);
          gl_FragColor=vec4(col,alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    for (const loc of CBS_LOCATIONS) {
      const pos = latLngToVec3(loc.lat, loc.lng, GLOBE_RADIUS * 1.003);
      const normal = pos.clone().normalize();

      // White core dot
      const dotMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        depthWrite: false,
        transparent: true,
        opacity: 0,
      });
      const dot = new THREE.Mesh(coreGeo, dotMat);
      dot.position.copy(pos);
      dot.userData = { slug: loc.slug };
      dot.scale.setScalar(0);
      markersGroup.add(dot);
      markerMeshes.set(loc.slug, dot);

      // Electric blue ring
      const rMat = new THREE.MeshBasicMaterial({
        color: 0x3399ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, rMat);
      ring.position.copy(pos.clone().add(normal.clone().multiplyScalar(0.002)));
      ring.lookAt(pos.clone().multiplyScalar(2));
      ring.scale.setScalar(0);
      markersGroup.add(ring);

      // Pulse rings (3 staggered for richer effect, slightly larger)
      const rings: THREE.Mesh[] = [ring];
      for (let j = 0; j < 3; j++) {
        const pMat = new THREE.MeshBasicMaterial({
          color: 0x2288ff,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const pRing = new THREE.Mesh(ringGeo, pMat);
        pRing.position.copy(pos);
        pRing.lookAt(pos.clone().multiplyScalar(2));
        markersGroup.add(pRing);
        rings.push(pRing);
      }
      pulseRings.set(loc.slug, rings);

      // Primary glow sprite (scale 0.35 initial, 0.6 highlighted)
      const spMat = new THREE.SpriteMaterial({
        map: sprTex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        opacity: 0,
      });
      const sp = new THREE.Sprite(spMat);
      sp.position.copy(pos.clone().add(normal.clone().multiplyScalar(0.015)));
      sp.scale.set(0.5, 0.5, 1);
      markersGroup.add(sp);
      spriteMap.set(loc.slug, sp);

      // Secondary, larger, fainter glow sprite for dramatic halo (scale 0.55, opacity 0.2)
      const spOuterMat = new THREE.SpriteMaterial({
        map: sprTex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        opacity: 0,
      });
      const spOuter = new THREE.Sprite(spOuterMat);
      spOuter.position.copy(pos.clone().add(normal.clone().multiplyScalar(0.015)));
      spOuter.scale.set(0.55, 0.55, 1);
      markersGroup.add(spOuter);
      spriteMapOuter.set(loc.slug, spOuter);

      // Vertical light column (height 0.4, base radius 0.008)
      const col = new THREE.Mesh(columnGeo, columnMat);
      const colPos = pos.clone().add(normal.clone().multiplyScalar(0.2));
      col.position.copy(colPos);
      col.lookAt(colPos.clone().add(normal));
      col.rotateX(Math.PI / 2);
      col.visible = false;
      markersGroup.add(col);
      lightColumns.set(loc.slug, col);
    }

    /* ═══════════════════════════════════════════════════════
       FLOW LINE PARTICLE SYSTEM
       ═══════════════════════════════════════════════════════ */
    const flowCurves: THREE.CatmullRomCurve3[] = [];
    const curveConnections: { from: string; to: string }[] = [];

    for (let ci = 0; ci < CONNECTIONS.length; ci++) {
      const conn = CONNECTIONS[ci];
      const fLoc = getBySlug(conn.from);
      const tLoc = getBySlug(conn.to);
      if (!fLoc || !tLoc) continue;
      flowCurves.push(createFlowCurve(fLoc, tLoc, ci));
      curveConnections.push(conn);
    }

    const totalFlowParticles = flowCurves.length * FLOW_PARTICLES_PER_CONNECTION;
    const totalParticles = totalFlowParticles + AMBIENT_PARTICLE_COUNT;

    const flowPositions = new Float32Array(totalParticles * 3);
    const flowSizes = new Float32Array(totalParticles);
    const flowAlphas = new Float32Array(totalParticles);
    const flowSpeeds = new Float32Array(totalParticles);
    const flowPhases = new Float32Array(totalParticles);
    const flowSides = new Float32Array(totalParticles);

    // Initialize flow particles
    for (let ci = 0; ci < flowCurves.length; ci++) {
      for (let pi = 0; pi < FLOW_PARTICLES_PER_CONNECTION; pi++) {
        const idx = ci * FLOW_PARTICLES_PER_CONNECTION + pi;
        flowSpeeds[idx] = 0.3 + Math.random() * 1.2;
        flowPhases[idx] = Math.random();
        flowSides[idx] = (Math.random() - 0.5) * 2.0;
        // Size: larger at center of stream
        const centerFactor = 1.0 - Math.abs(flowSides[idx]);
        flowSizes[idx] = (0.6 + Math.random() * 1.4) * (0.5 + centerFactor * 0.5);
        // Base alpha: 0.4 + centerFactor * 0.6
        flowAlphas[idx] = 0.4 + centerFactor * 0.6;
      }
    }

    // Initialize ambient particles
    for (let i = 0; i < AMBIENT_PARTICLE_COUNT; i++) {
      const idx = totalFlowParticles + i;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const r = GLOBE_RADIUS * 1.005;
      flowPositions[idx * 3] = r * Math.sin(ph) * Math.cos(th);
      flowPositions[idx * 3 + 1] = r * Math.cos(ph);
      flowPositions[idx * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      flowSpeeds[idx] = 0.05 + Math.random() * 0.15;
      flowPhases[idx] = Math.random() * Math.PI * 2;
      flowSides[idx] = 0;
      flowSizes[idx] = 0.3 + Math.random() * 0.7;
      flowAlphas[idx] = 0.1 + Math.random() * 0.15;
    }

    const flowGeo = new THREE.BufferGeometry();
    flowGeo.setAttribute('position', new THREE.BufferAttribute(flowPositions, 3));
    flowGeo.setAttribute('aSize', new THREE.BufferAttribute(flowSizes, 1));
    flowGeo.setAttribute('aAlpha', new THREE.BufferAttribute(flowAlphas, 1));

    const flowMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: renderer.getPixelRatio() },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aAlpha;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.0);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=max(1.0, aSize*uPixelRatio*(120.0/-mv.z));
          vAlpha=aAlpha;
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main(){
          float d=length(gl_PointCoord-0.5);
          if(d>0.5)discard;
          float glow=exp(-d*d*10.0);
          float softEdge=smoothstep(0.5,0.05,d);
          float core=exp(-d*d*25.0);
          // White center, electric blue edge
          vec3 white=vec3(1.0,1.0,1.0);
          vec3 blue=vec3(0.25,0.55,1.0);
          vec3 col=mix(blue,white,core);
          float alpha=softEdge*vAlpha*1.0+glow*vAlpha*0.5;
          gl_FragColor=vec4(col,alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const flowPoints = new THREE.Points(flowGeo, flowMat);
    scene.add(flowPoints);

    // Store flow curve index mapping for highlight
    const flowCurveHighlight = new Float32Array(flowCurves.length).fill(0);

    /* ═══════════════════════════════════════════════════════
       GLOWING ARC TRAIL LINES (SIGNATURE VISUAL)
       ═══════════════════════════════════════════════════════ */
    const arcLinesGroup = new THREE.Group();
    scene.add(arcLinesGroup);

    const arcLineMaterials: THREE.ShaderMaterial[] = [];
    const arcLineGeometries: THREE.BufferGeometry[] = [];

    for (let ci = 0; ci < flowCurves.length; ci++) {
      const curve = flowCurves[ci];
      const conn = curveConnections[ci];

      // Sample 128+ points along the curve
      const curvePoints = curve.getPoints(ARC_LINE_POINTS);
      const positions = new Float32Array((ARC_LINE_POINTS + 1) * 3);
      const progressArr = new Float32Array(ARC_LINE_POINTS + 1);

      for (let i = 0; i <= ARC_LINE_POINTS; i++) {
        const pt = curvePoints[Math.min(i, curvePoints.length - 1)];
        positions[i * 3] = pt.x;
        positions[i * 3 + 1] = pt.y;
        positions[i * 3 + 2] = pt.z;
        progressArr[i] = i / ARC_LINE_POINTS;
      }

      const arcGeo = new THREE.BufferGeometry();
      arcGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      arcGeo.setAttribute('aProgress', new THREE.BufferAttribute(progressArr, 1));

      const arcMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 1.0 },
          uHighlight: { value: 0.0 },
        },
        vertexShader: `
          attribute float aProgress;
          varying float vProgress;
          void main(){
            vProgress = aProgress;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uOpacity;
          uniform float uHighlight;
          varying float vProgress;
          void main() {
            // 3 traveling pulses
            float p1 = fract(vProgress * 2.5 - uTime * 0.35);
            float p2 = fract(vProgress * 2.5 - uTime * 0.35 + 0.33);
            float p3 = fract(vProgress * 2.5 - uTime * 0.35 + 0.66);
            float pulse = smoothstep(0.0, 0.06, p1) * smoothstep(0.2, 0.06, p1);
            pulse += smoothstep(0.0, 0.06, p2) * smoothstep(0.2, 0.06, p2);
            pulse += smoothstep(0.0, 0.06, p3) * smoothstep(0.2, 0.06, p3);

            float base = 0.12 + uHighlight * 0.25;
            float alpha = base + pulse * (0.7 + uHighlight * 0.3);
            alpha *= uOpacity;

            vec3 col = mix(vec3(0.2, 0.5, 1.0), vec3(0.7, 0.9, 1.0), pulse);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const arcLine = new THREE.Line(arcGeo, arcMat);
      arcLinesGroup.add(arcLine);

      arcLineMaterials.push(arcMat);
      arcLineGeometries.push(arcGeo);
    }

    /* ═══════════════════════════════════════════════════════
       RAYCASTER
       ═══════════════════════════════════════════════════════ */
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    /* ═══════════════════════════════════════════════════════
       VISIBILITY OBSERVER
       ═══════════════════════════════════════════════════════ */
    let isVisible = true;
    let revealStartTime = -1;

    const observer = new IntersectionObserver(
      ([e]) => {
        isVisible = e.isIntersecting;
        if (isVisible && revealStartTime < 0) revealStartTime = performance.now();
      },
      { threshold: 0.02 },
    );
    observer.observe(container);
    if (isVisible) revealStartTime = performance.now();

    /* ═══════════════════════════════════════════════════════
       ANIMATION LOOP
       ═══════════════════════════════════════════════════════ */
    let prevTime = performance.now();
    const upVec = new THREE.Vector3(0, 1, 0);
    const tmpVec = new THREE.Vector3();

    const animate = () => {
      frameIdRef.current = requestAnimationFrame(animate);
      if (!isVisible) return;

      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.1);
      prevTime = now;
      const c = cam.current;
      const time = now / 1000;

      /* ── 1. Camera: auto-rotation + drag + inertia + highlight ── */
      const hasInertia = Math.abs(c.velocityX) > 0.2 || Math.abs(c.velocityY) > 0.2;

      if (c.isDragging) {
        c.lastInteractionTime = now;
      } else if (hasInertia) {
        c.lat = Math.max(-55, Math.min(65, c.lat + c.velocityY * dt));
        c.lng = c.lng + c.velocityX * dt;
        c.velocityX *= Math.pow(0.025, dt);
        c.velocityY *= Math.pow(0.025, dt);
        c.lastInteractionTime = now;
      } else {
        // Auto-rotate after idle
        const idle = (now - c.lastInteractionTime) / 1000;
        if (idle > IDLE_RESUME_DELAY) {
          c.lng += AUTO_ROTATION_SPEED * dt;
        }
      }

      // Highlight blend
      if (highlightedRegion) {
        c.highlightBlend = Math.min(1, c.highlightBlend + dt * 3.5);
      } else {
        c.highlightBlend = Math.max(0, c.highlightBlend - dt * 2.5);
      }

      // Compute target camera position
      const autoTarget = latLngToVec3(c.lat, c.lng, CAMERA_DISTANCE);
      let targetPos = autoTarget;

      if (c.highlightBlend > 0) {
        const hlTarget = latLngToVec3(c.highlightLat, c.highlightLng, CAMERA_DISTANCE);
        targetPos.lerpVectors(autoTarget, hlTarget, c.highlightBlend);
      }

      // Smooth camera movement
      const lerpF = 1 - Math.pow(0.015, dt);
      const currentPos = new THREE.Vector3().copy(camera.position).normalize().multiplyScalar(CAMERA_DISTANCE);
      currentPos.lerp(targetPos, lerpF);
      camera.position.copy(currentPos);
      camera.lookAt(0, 0, 0);

      // Update atmosphere camera uniforms
      atmosMidMat.uniforms.uCamPos.value.copy(camera.position);
      atmosOuterMat.uniforms.uCamPos.value.copy(camera.position);

      /* ── 2. Earth uniforms ── */
      earthMat.uniforms.uCloudOffset.value += dt * 0.003;
      earthMat.uniforms.uTime.value = time;
      atmosInnerMat.uniforms.uTime.value = time;

      /* ── 3. Stars ── */
      starMat.uniforms.uTime.value = time;

      /* ── 4. Update flow particles ── */
      const posAttr = flowGeo.getAttribute('position') as THREE.BufferAttribute;
      const posArr = posAttr.array as Float32Array;

      for (let ci = 0; ci < flowCurves.length; ci++) {
        const curve = flowCurves[ci];
        const conn = curveConnections[ci];
        const isHL = highlightedRegion === conn.from || highlightedRegion === conn.to;

        // Smooth highlight transition
        const target = isHL ? 1.0 : 0.0;
        flowCurveHighlight[ci] += (target - flowCurveHighlight[ci]) * dt * 5;

        for (let pi = 0; pi < FLOW_PARTICLES_PER_CONNECTION; pi++) {
          const idx = ci * FLOW_PARTICLES_PER_CONNECTION + pi;
          const speed = flowSpeeds[idx];
          const phase = flowPhases[idx];
          const side = flowSides[idx];

          // Animate progress
          const progress = (time * speed * 0.04 + phase) % 1.0;

          // Get position on curve
          const curvePos = curve.getPoint(progress);

          // Get tangent for perpendicular offset
          const tangent = curve.getTangent(progress);
          tmpVec.set(0, 1, 0);
          if (Math.abs(tangent.y) > 0.95) tmpVec.set(1, 0, 0);
          const bitangent = new THREE.Vector3().crossVectors(tangent, tmpVec).normalize();

          // Side offset (creates stream width)
          const sideOffset = side * 0.018;

          // Noise displacement for organic feel
          const nx = Math.sin(curvePos.x * 5.0 + time * 0.4 + phase * 6.28) *
                     Math.cos(curvePos.y * 4.0 + time * 0.3) * 0.008;
          const ny = Math.cos(curvePos.y * 6.0 + time * 0.5) *
                     Math.sin(curvePos.z * 3.0 + time * 0.35) * 0.008;
          const nz = Math.sin(curvePos.z * 4.5 + time * 0.45 + phase * 3.14) *
                     Math.cos(curvePos.x * 3.5 + time * 0.25) * 0.008;

          // Final position
          posArr[idx * 3] = curvePos.x + bitangent.x * sideOffset + nx;
          posArr[idx * 3 + 1] = curvePos.y + bitangent.y * sideOffset + ny;
          posArr[idx * 3 + 2] = curvePos.z + bitangent.z * sideOffset + nz;
        }
      }

      // Ambient particles: slow drift
      for (let i = 0; i < AMBIENT_PARTICLE_COUNT; i++) {
        const idx = totalFlowParticles + i;
        const phase = flowPhases[idx];
        const speed = flowSpeeds[idx];

        // Slight orbital drift
        const x = posArr[idx * 3];
        const y = posArr[idx * 3 + 1];
        const z = posArr[idx * 3 + 2];

        // Rotate slowly around Y axis
        const angle = speed * dt * 0.05;
        posArr[idx * 3] = x * Math.cos(angle) - z * Math.sin(angle);
        posArr[idx * 3 + 2] = x * Math.sin(angle) + z * Math.cos(angle);

        // Subtle vertical oscillation
        posArr[idx * 3 + 1] += Math.sin(time * speed * 2 + phase) * dt * 0.002;

        // Keep on surface
        tmpVec.set(posArr[idx * 3], posArr[idx * 3 + 1], posArr[idx * 3 + 2]);
        tmpVec.normalize().multiplyScalar(GLOBE_RADIUS * 1.005);
        posArr[idx * 3] = tmpVec.x;
        posArr[idx * 3 + 1] = tmpVec.y;
        posArr[idx * 3 + 2] = tmpVec.z;
      }

      posAttr.needsUpdate = true;

      // Update flow material highlight
      flowMat.uniforms.uTime.value = time;

      /* ── 5. Arc trail lines: update time + highlight uniforms ── */
      for (let ci = 0; ci < flowCurves.length; ci++) {
        const conn = curveConnections[ci];
        const isHL = highlightedRegion === conn.from || highlightedRegion === conn.to;
        const mat = arcLineMaterials[ci];
        mat.uniforms.uTime.value = time;
        // Smooth highlight for arc lines
        const hlTarget = isHL ? 1.0 : 0.0;
        const currentHL = mat.uniforms.uHighlight.value as number;
        mat.uniforms.uHighlight.value = currentHL + (hlTarget - currentHL) * dt * 5;
      }

      /* ── 6. Entrance animation ── */
      if (revealStartTime >= 0) {
        const age = (now - revealStartTime) / 1000;

        // Markers: appear 0.8s after visible, staggered
        for (let i = 0; i < CBS_LOCATIONS.length; i++) {
          const loc = CBS_LOCATIONS[i];
          const mStart = 0.8 + i * 0.12;
          const mEnd = mStart + 0.5;
          const mT = smoothstep((age - mStart) / (mEnd - mStart));

          const dot = markerMeshes.get(loc.slug);
          if (dot) {
            dot.scale.setScalar(mT);
            (dot.material as THREE.MeshBasicMaterial).opacity = mT;
          }
          const sp = spriteMap.get(loc.slug);
          if (sp) (sp.material as THREE.SpriteMaterial).opacity = mT * 0.55;
          // Outer halo sprite appears with inner
          const spOuter = spriteMapOuter.get(loc.slug);
          if (spOuter) (spOuter.material as THREE.SpriteMaterial).opacity = mT * 0.2;
          const rings = pulseRings.get(loc.slug);
          if (rings) {
            const baseRing = rings[0];
            if (baseRing) {
              baseRing.scale.setScalar(mT);
              (baseRing.material as THREE.MeshBasicMaterial).opacity = mT * 0.7;
            }
          }
          const col = lightColumns.get(loc.slug);
          if (col) col.visible = age > mEnd + 0.3;
        }

        // Flow particles + arc trails: appear after markers
        const flowStart = 0.8 + CBS_LOCATIONS.length * 0.12 + 0.3;
        const flowT = smoothstep((age - flowStart) / 1.2);
        flowMat.opacity = flowT;

        // Arc trail lines: fade in over 1.5s, starting same time as flow particles
        const arcFadeT = smoothstep((age - flowStart) / 1.5);
        for (let ci = 0; ci < arcLineMaterials.length; ci++) {
          arcLineMaterials[ci].uniforms.uOpacity.value = arcFadeT;
        }
      }

      /* ── 7. Marker pulse animation ── */
      columnMat.uniforms.uTime.value = time;

      for (const loc of CBS_LOCATIONS) {
        const isHL =
          highlightedRegion === loc.slug ||
          (activeLabel && activeLabel.slug === loc.slug);

        // Pulse rings (indices 1-3 are the expanding ones)
        const rings = pulseRings.get(loc.slug);
        if (rings) {
          for (let j = 1; j < rings.length; j++) {
            const ring = rings[j];
            const bScale = isHL ? 1.5 : 1;
            const bOp = isHL ? 0.75 : 0.5;
            const phase = (time * 0.5 + j * 0.33) % 1;
            ring.scale.set(bScale * (1 + phase * 2.5), bScale * (1 + phase * 2.5), 1);
            (ring.material as THREE.MeshBasicMaterial).opacity =
              bOp * (1 - phase) * (1 - phase);
          }

          // Base ring highlight
          const baseRing = rings[0];
          if (baseRing && revealStartTime >= 0) {
            const age = (now - revealStartTime) / 1000;
            const mEnd = 0.8 + CBS_LOCATIONS.indexOf(loc) * 0.12 + 0.5;
            if (age > mEnd) {
              const mat = baseRing.material as THREE.MeshBasicMaterial;
              mat.color.set(isHL ? 0x66bbff : 0x3399ff);
              mat.opacity = isHL ? 1.0 : 0.7;
              baseRing.scale.setScalar(isHL ? 1.4 : 1);
            }
          }
        }

        // Dot highlight
        const dot = markerMeshes.get(loc.slug);
        if (dot && revealStartTime >= 0) {
          const age = (now - revealStartTime) / 1000;
          const mEnd = 0.8 + CBS_LOCATIONS.indexOf(loc) * 0.12 + 0.5;
          if (age > mEnd) {
            const mat = dot.material as THREE.MeshBasicMaterial;
            mat.color.set(isHL ? 0xffffff : 0xe8f0ff);
            dot.scale.setScalar(isHL ? 1.6 : 1);
          }
        }

        // Primary sprite highlight
        const sp = spriteMap.get(loc.slug);
        if (sp) {
          const sz = isHL ? 0.8 : 0.5;
          sp.scale.lerp(new THREE.Vector3(sz, sz, 1), dt * 8);
          if (revealStartTime >= 0) {
            const age = (now - revealStartTime) / 1000;
            const mEnd = 0.8 + CBS_LOCATIONS.indexOf(loc) * 0.12 + 0.5;
            if (age > mEnd) {
              (sp.material as THREE.SpriteMaterial).opacity = isHL ? 1 : 0.55;
            }
          }
        }

        // Outer halo sprite — larger, fainter
        const spOuter = spriteMapOuter.get(loc.slug);
        if (spOuter) {
          const szOuter = isHL ? 1.1 : 0.75;
          spOuter.scale.lerp(new THREE.Vector3(szOuter, szOuter, 1), dt * 8);
          if (revealStartTime >= 0) {
            const age = (now - revealStartTime) / 1000;
            const mEnd = 0.8 + CBS_LOCATIONS.indexOf(loc) * 0.12 + 0.5;
            if (age > mEnd) {
              (spOuter.material as THREE.SpriteMaterial).opacity = isHL ? 0.35 : 0.2;
            }
          }
        }

        // Light column visibility
        const col = lightColumns.get(loc.slug);
        if (col && col.visible) {
          col.scale.setScalar(isHL ? 1.3 : 0.8);
        }
      }

      /* ── 8. Render ── */
      if (composer) {
        composer.render(dt);
      } else {
        renderer.render(scene, camera);
      }
    };

    frameIdRef.current = requestAnimationFrame(animate);

    /* ═══════════════════════════════════════════════════════
       EVENT HANDLERS
       ═══════════════════════════════════════════════════════ */
    const onPointerDown = (e: PointerEvent) => {
      const c = cam.current;
      c.isDragging = true;
      c.dragStartX = e.clientX;
      c.dragStartY = e.clientY;
      c.dragStartLat = c.lat;
      c.dragStartLng = c.lng;
      c.velocityX = 0;
      c.velocityY = 0;
      c.prevPointerX = e.clientX;
      c.prevPointerY = e.clientY;
      c.prevPointerTime = performance.now();
      c.lastInteractionTime = performance.now();
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const cc = cam.current;
      if (!cc.isDragging) {
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(Array.from(markerMeshes.values()));
        if (hits.length > 0) {
          const slug = hits[0].object.userData.slug as string;
          const loc = getBySlug(slug);
          if (loc) {
            onRegionHover?.(slug);
            const pos3 = hits[0].object.position.clone().project(camera);
            const hw = container.clientWidth / 2;
            const hh = container.clientHeight / 2;
            setActiveLabel({
              slug,
              name: loc.name,
              country: loc.country,
              x: pos3.x * hw + hw,
              y: -pos3.y * hh + hh,
            });
            renderer.domElement.style.cursor = 'pointer';
          }
        } else {
          onRegionLeave?.();
          setActiveLabel(null);
          if (!cc.isDragging) renderer.domElement.style.cursor = 'grab';
        }
      }

      if (!cc.isDragging) return;

      const now2 = performance.now();
      const dt2 = Math.max(1, now2 - cc.prevPointerTime);
      cc.velocityX = ((e.clientX - cc.prevPointerX) / dt2) * 16;
      cc.velocityY = ((e.clientY - cc.prevPointerY) / dt2) * 16;
      cc.prevPointerX = e.clientX;
      cc.prevPointerY = e.clientY;
      cc.prevPointerTime = now2;

      const dx = e.clientX - cc.dragStartX;
      const dy = e.clientY - cc.dragStartY;
      const sensitivity = 0.1;
      cc.lat = Math.max(-55, Math.min(65, cc.dragStartLat + dy * sensitivity));
      cc.lng = cc.dragStartLng - dx * sensitivity;
    };

    const onPointerUp = () => {
      const c = cam.current;
      if (c.isDragging) {
        c.isDragging = false;
        c.lastInteractionTime = performance.now();
        c.velocityX = Math.max(-10, Math.min(10, c.velocityX));
        c.velocityY = Math.max(-10, Math.min(10, c.velocityY));
      }
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.style.cursor = 'grab';

    /* ──────────── Resize ──────────── */
    const onResize = () => {
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (nw === 0 || nh === 0) return;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      starMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      flowMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      if (composer) composer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    /* ──────────── Cleanup ──────────── */
    return () => {
      cancelAnimationFrame(frameIdRef.current);
      observer.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);

      defaultTex.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      atmosInnerGeo.dispose();
      atmosInnerMat.dispose();
      atmosMidGeo.dispose();
      atmosMidMat.dispose();
      atmosOuterGeo.dispose();
      atmosOuterMat.dispose();
      flowGeo.dispose();
      flowMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      coreGeo.dispose();
      ringGeo.dispose();
      columnGeo.dispose();
      columnMat.dispose();
      sprTex.dispose();

      // Dispose arc trail line resources
      for (let i = 0; i < arcLineGeometries.length; i++) {
        arcLineGeometries[i].dispose();
        arcLineMaterials[i].dispose();
      }

      markerMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      pulseRings.forEach((rs) => rs.forEach((r) => (r.material as THREE.Material).dispose()));
      spriteMap.forEach((s) => (s.material as THREE.Material).dispose());
      spriteMapOuter.forEach((s) => (s.material as THREE.Material).dispose());
      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  /* ── Respond to highlightedRegion prop ──────────── */
  useEffect(() => {
    if (!highlightedRegion) return;
    const loc = getBySlug(highlightedRegion);
    if (!loc) return;

    cam.current.highlightLat = loc.lat;
    cam.current.highlightLng = loc.lng;

    const camera = cameraRef.current;
    const renderer = rendererRef.current;
    const container = containerRef.current;
    if (camera && renderer && container) {
      const pos3 = latLngToVec3(loc.lat, loc.lng, GLOBE_RADIUS);
      pos3.project(camera);
      const hw = container.clientWidth / 2;
      const hh = container.clientHeight / 2;
      setActiveLabel({
        slug: loc.slug,
        name: loc.name,
        country: loc.country,
        x: pos3.x * hw + hw,
        y: -pos3.y * hh + hh,
      });
    }

    return () => {
      setActiveLabel(null);
    };
  }, [highlightedRegion]);

  /* ═══════════════════════════════════════════════════════════════
     JSX — Globe + floating glassmorphism labels
     ═══════════════════════════════════════════════════════════════ */
  return (
    <div className={`relative ${className || ''}`}>
      <div ref={containerRef} className="w-full h-full" />

      <AnimatePresence>
        {activeLabel && (
          <motion.div
            key={activeLabel.slug}
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="pointer-events-none absolute z-20"
            style={{
              left: `${activeLabel.x}px`,
              top: `${activeLabel.y}px`,
              transform: 'translate(-50%, calc(-100% - 18px))',
            }}
          >
            {/* Connector line */}
            <div className="absolute left-1/2 -translate-x-1/2 top-full w-px h-4 bg-gradient-to-b from-blue-400/50 to-transparent" />
            <div className="rounded-xl backdrop-blur-xl bg-[#0a1628]/85 border border-blue-400/20 shadow-[0_0_24px_rgba(59,130,246,0.12),0_8px_32px_rgba(0,0,0,0.5)] px-4 py-2.5 text-center whitespace-nowrap">
              <div className="flex items-center justify-center gap-1.5 mb-0.5">
                <MapPin className="w-3 h-3 text-blue-400" />
                <span className="text-sm font-semibold text-white/95">
                  {activeLabel.name}
                </span>
              </div>
              <p className="text-[11px] text-blue-300/70 leading-tight">
                {activeLabel.country}
              </p>
              <p className="text-[9px] text-blue-400/40 mt-0.5 tracking-wide uppercase">
                Connected Banking Summit
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}