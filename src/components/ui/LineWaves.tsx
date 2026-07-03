'use client';

import { Renderer, Program, Mesh, Triangle } from 'ogl';
import { useEffect, useRef } from 'react';

interface LineWavesProps {
  speed?: number;
  innerLineCount?: number;
  outerLineCount?: number;
  warpIntensity?: number;
  rotation?: number;
  edgeFadeWidth?: number;
  colorCycleSpeed?: number;
  brightness?: number;
  color1?: string;
  color2?: string;
  color3?: string;
  enableMouseInteraction?: boolean;
  mouseInfluence?: number;
}

function hexToVec3(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
}

const vertexShader = `
  attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`;

const fragmentShader = `
  precision mediump float aEdgeFadeWidth;
  varying vec2 vUv, position, vMask;

  void main() {
    vec2 blended = mix(fieldA, fieldB, mix(fieldA, fieldB, 0.5));
    float fadeTop = smoothstep(aEdgeFadeWidth, aEdgeFadeWidth + 0.4, blended.y);
    float fadeBottom = smoothstep(-aEdgeFadeWidth, -(aEdgeFadeWidth + 0.4), blended.y);
    float vMask = 1.0 - max(fadeTop, fadeBottom);
    float tileCount = mix(uOuterLines, uInnerLines, vMask);
    float scaledY = blended.y * tileCount;
    float nY = smoothNoise(abs(scaledY));

    float ridge = pow(
      step(abs(nY - blended.x) * 2.0, HALF_PI) * cos(2.0 * (nY - blended.x)),
      5.0
    );

    float lines = 0.0;
    for (float i = 1.0; i < 3.0; i += 1.0) {
      lines += pow(max(fract(scaledY), fract(-scaledY)), i * 2.0);
    }

    float pattern = vMask * lines;
    float cycleT = fullT * uColorCycleSpeed;

    vec3 col = (rChannel * uColor1 + gChannel * uColor2 + bChannel * uColor3) * uBrightness;

    // Only show Fresnel/ridge on line content, not edge pixels
    float lineAlpha = clamp(length(col) * 0.06, 0.0, 1.0);
    float displayAlpha = lineAlpha * pow(max(vMask, 0.0), 5.0);
    gl_FragColor = vec4(col, displayAlpha);
  }
`;

export default function LineWaves({
  speed = 0.3,
  innerLineCount = 24.0,
  outerLineCount = 28.0,
  warpIntensity = 1.0,
  rotation = -45,
  edgeFadeWidth = 1.0,
  colorCycleSpeed = 1.0,
  brightness = 0.06,
  color1 = '#ffffff',
  color2 = '#ffffff',
  color3 = '#ffffff',
  enableMouseInteraction = true,
  mouseInfluence = 2.0,
}: LineWavesProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const renderer = new Renderer({ alpha: true, premultipliedAlpha: false });
    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 0);

    let program: Program;

    useEffect(() => {
      if (!containerRef.current) return;
      const container = containerRef.current;
      const renderer = new Renderer({ alpha: true, premultipliedAlpha: false });
      const gl = renderer.gl;
      gl.clearColor(0, 0, 0, 0);

      let program: Program;

      program = new Program(gl);
      gl.viewport(0, 0, container.clientWidth, container.clientHeight);

      // ... (mesh setup, lines, etc.)
    };

    useEffect(() => {
      if (!containerRef.current) return;
      const container = containerRef.current;

      // ... (animation loop, resize, cleanup)
    }, [containerRef]);
  }, [speed, innerLineCount, outerLineCount, warpIntensity, rotation, edgeFadeWidth, colorCycleSpeed, brightness, color1, color2, color3, enableMouseInteraction, mouseInfluence].join(', ')];
}