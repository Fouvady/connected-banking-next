'use client';

import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three/webgpu';
import {
  abs,
  blendScreen,
  float,
  mod,
  mx_cell_noise_float,
  oneMinus,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  pass,
  mix,
  add,
} from 'three/tsl';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';

const TEXTUREMAP = 'https://i.postimg.cc/XYwvXN8D/img-4.png';
const DEPTHMAP = 'https://i.postimg.cc/2SHKQh2q/raw-4.webp';
const TEX_W = 300;
const TEX_H = 300;

/* ── Vanilla Three.js WebGPU scene (no R3F) ── */
function initScene(container: HTMLDivElement) {
  const w = container.clientWidth;
  const h = container.clientHeight;

  // Renderer
  const renderer = new THREE.WebGPURenderer({ antialias: false, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  // Scene & Camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);
  camera.position.z = 0.01; // Close enough to fill the plane

  // Load textures
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');

  let rawMap: THREE.Texture;
  let depthMap: THREE.Texture;
  let material: THREE.MeshBasicNodeMaterial;
  let mesh: THREE.Mesh;
  let uPointer: ReturnType<typeof uniform>;
  let uProgress: ReturnType<typeof uniform>;
  let postProcessing: THREE.PostProcessing;
  let uScanProgress: ReturnType<typeof uniform>;
  let ready = false;
  let opacity = 0;

  // Build scene once textures load
  const buildPromise = Promise.all([
    loader.loadAsync(TEXTUREMAP),
    loader.loadAsync(DEPTHMAP),
  ]).then(([colorTex, depthTex]) => {
    rawMap = colorTex;
    depthMap = depthTex;

    // Uniforms
    uPointer = uniform(new THREE.Vector2(0));
    uProgress = uniform(0);

    // Shader graph
    const tDepth = texture(depthMap);
    const tMap = texture(rawMap, uv().add(tDepth.r.mul(uPointer).mul(0.01)));

    const aspect = float(TEX_W).div(TEX_H);
    const tUv = vec2(uv().x.mul(aspect), uv().y);
    const tiling = vec2(120.0);
    const tiled = mod(tUv.mul(tiling), 2.0).sub(1.0);
    const bright = mx_cell_noise_float(tUv.mul(tiling).div(2));
    const dot = float(smoothstep(0.5, 0.49, float(tiled.length()))).mul(bright);

    const flow = oneMinus(smoothstep(0, 0.02, abs(tDepth.sub(uProgress))));
    const mask = dot.mul(flow).mul(vec3(1, 5, 10)); // Blue dots

    material = new THREE.MeshBasicNodeMaterial({
      colorNode: blendScreen(tMap, mask),
      transparent: true,
      opacity: 0,
    });

    // Scale plane to fill viewport
    const planeW = 2 * Math.tan((camera.fov * Math.PI) / 360) * (w / h);
    const planeH = 2 * Math.tan((camera.fov * Math.PI) / 360);
    const scale = Math.max(planeW, planeH) * 1.1;

    mesh = new THREE.Mesh(new THREE.PlaneGeometry(scale, scale), material);
    scene.add(mesh);

    // Post-processing: bloom + blue scan line
    uScanProgress = uniform(0);
    const scenePass = pass(scene, camera);
    const sceneColor = scenePass.getTextureNode('output');
    const bloomPass = bloom(sceneColor, 0.6, 0.4, 0.8);

    const scanLine = smoothstep(0, float(0.06), abs(uv().y.sub(float(uScanProgress.value))));
    const blueOverlay = vec3(0.15, 0.55, 1).mul(oneMinus(scanLine)).mul(0.5);
    const withScan = mix(sceneColor, add(sceneColor, blueOverlay), smoothstep(0.85, 1.0, oneMinus(scanLine)));

    postProcessing = new THREE.PostProcessing(renderer as any);
    postProcessing.outputNode = withScan.add(bloomPass);

    ready = true;
  });

  // Mouse tracking
  const pointer = new THREE.Vector2(0, 0);
  const onPointerMove = (e: PointerEvent) => {
    const rect = container.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };
  container.addEventListener('pointermove', onPointerMove);

  // Animation loop
  let rafId = 0;
  let startTime = 0;

  const animate = (time: number) => {
    rafId = requestAnimationFrame(animate);
    if (!startTime) startTime = time;
    const elapsed = (time - startTime) * 0.001;

    if (!ready) return;

    // Update uniforms
    const scanVal = Math.sin(elapsed * 0.4) * 0.5 + 0.5;
    uProgress.value = scanVal;
    uScanProgress.value = scanVal;
    uPointer.value = pointer;

    // Smooth opacity fade-in
    if (opacity < 0.999) {
      opacity += (1 - opacity) * 0.04;
      material.opacity = opacity;
    }

    postProcessing.renderAsync();
  };

  buildPromise.then(() => {
    rafId = requestAnimationFrame(animate);
  });

  // Resize handler
  const onResize = () => {
    const nw = container.clientWidth;
    const nh = container.clientHeight;
    if (nw === 0 || nh === 0) return;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };
  const resizeObs = new ResizeObserver(onResize);
  resizeObs.observe(container);

  // Cleanup
  return () => {
    cancelAnimationFrame(rafId);
    container.removeEventListener('pointermove', onPointerMove);
    resizeObs.disconnect();
    renderer.dispose();
    container.removeChild(renderer.domElement);
    rawMap?.dispose();
    depthMap?.dispose();
    material?.dispose();
  };
}

/* ── React wrapper ── */
const FuturisticCanvasInner = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const cleanup = initScene(containerRef.current);
    return cleanup;
  }, []);

  return <div ref={containerRef} className="w-full h-full" />;
};

/* ── Error Boundary ── */
interface EBProps {
  children: ReactNode;
  fallback: ReactNode;
}
interface EBState {
  hasError: boolean;
}
class FuturisticErrorBoundary extends Component<EBProps, EBState> {
  constructor(props: EBProps) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: Error, info: ErrorInfo) {
    console.warn('[HeroFuturistic] Error boundary caught:', err.message, info.componentStack);
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/* ── Fallback content ── */
const FallbackContent = () => (
  <div className="absolute inset-0">
    <img
      src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1400&q=80"
      alt="Connected Banking Summit"
      className="w-full h-full object-cover"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
    <div className="absolute inset-0 bg-gradient-to-r from-blue-900/20 to-transparent" />
  </div>
);

/* ── Main export ── */
export default function HeroFuturistic() {
  const [gpuOk] = useState<boolean | null>(
    () => (typeof navigator !== 'undefined' ? !!navigator.gpu : null),
  );

  if (gpuOk === null) {
    return <div className="absolute inset-0 bg-black animate-pulse" />;
  }

  if (!gpuOk) {
    return <FallbackContent />;
  }

  return (
    <FuturisticErrorBoundary fallback={<FallbackContent />}>
      <div className="absolute inset-0">
        <FuturisticCanvasInner />
      </div>
    </FuturisticErrorBoundary>
  );
}