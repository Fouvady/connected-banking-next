'use client';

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

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
}

export default function LineWaves({
  speed = 0.3,
  innerLineCount = 24,
  outerLineCount = 28,
  warpIntensity = 1.0,
  rotation = -45,
  edgeFadeWidth = 0.25,
  colorCycleSpeed = 1.0,
  brightness = 0.2,
  color1 = '#003bff',
  color2 = '#06B6D4',
  color3 = '#e6e1eb',
  enableMouseInteraction = true,
  mouseInfluence = 2.0,
}: LineWavesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const animationIdRef = useRef<number | null>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    mountedRef.current = true;

    const rgb1 = hexToRgb(color1);
    const rgb2 = hexToRgb(color2);
    const rgb3 = hexToRgb(color3);

    // Handle mouse
    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseRef.current.x = (e.clientX - rect.left) / rect.width;
      mouseRef.current.y = (e.clientY - rect.top) / rect.height;
    };
    if (enableMouseInteraction) {
      container.addEventListener('mousemove', onMouseMove);
    }

    // Create canvas
    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) return;

    const vertSrc = `
      attribute vec2 aPosition;
      void main() {
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision highp float;

      uniform vec2 uResolution;
      uniform float uTime;
      uniform float uSpeed;
      uniform float uInnerLines;
      uniform float uOuterLines;
      uniform float uWarp;
      uniform float uRotation;
      uniform float uEdgeFade;
      uniform float uColorCycle;
      uniform float uBrightness;
      uniform vec3 uColor1;
      uniform vec3 uColor2;
      uniform vec3 uColor3;
      uniform vec2 uMouse;
      uniform float uMouseInfluence;
      uniform float uMouseEnabled;

      #define PI 3.14159265359
      #define TAU 6.28318530718

      float hash(float n) { return fract(sin(n) * 43758.5453); }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n = i.x + i.y * 57.0;
        return mix(
          mix(hash(n), hash(n + 1.0), f.x),
          mix(hash(n + 57.0), hash(n + 58.0), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        vec2 shift = vec2(100.0);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.0 + shift;
          a *= 0.5;
        }
        return v;
      }

      // Anti-aliased line: returns 0..1 intensity for distance d from line center,
      // with given half-width
      float aaline(float d, float halfW) {
        return 1.0 - smoothstep(0.0, halfW, abs(d));
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - uResolution.xy) / min(uResolution.x, uResolution.y);

        // Apply rotation
        float rad = uRotation * PI / 180.0;
        float cs = cos(rad), sn = sin(rad);
        uv = mat2(cs, -sn, sn, cs) * uv;

        float t = uTime * uSpeed;

        // Mouse influence
        vec2 mouse = (uMouse * 2.0 - 1.0);
        mouse.x *= uResolution.x / uResolution.y;
        float mRad = uRotation * PI / 180.0;
        mouse = mat2(cos(mRad), -sin(mRad), sin(mRad), cos(mRad)) * mouse;
        float mDist = length(uv - mouse);
        float mWarp = uMouseEnabled * uMouseInfluence * 0.12 * smoothstep(0.5, 0.0, mDist);

        // Edge fade
        float absY = abs(uv.y);
        float fadeEdge = smoothstep(1.0, 1.0 - uEdgeFade, absY);

        // Vignette
        float vignette = 1.0 - dot(uv * 0.45, uv * 0.45);
        vignette = smoothstep(0.0, 0.6, vignette);

        // Line count based on distance from center
        float lineCount = mix(uOuterLines, uInnerLines, fadeEdge);

        // Warped field coordinates
        vec2 field = uv;
        field.x += mWarp * (uv.x - mouse.x);
        field.y += mWarp * (uv.y - mouse.y) * 0.5;

        // FBM warp for organic flow
        float n1 = fbm(vec2(field.x * 1.5 + t * 0.15, field.y * 2.0 + t * 0.08));
        float n2 = fbm(vec2(field.x * 2.0 - t * 0.1, field.y * 1.5 + t * 0.12));
        field.x += (n1 - 0.5) * uWarp * 0.25;
        field.y += (n2 - 0.5) * uWarp * 0.06;

        // Scaled Y for line repetition
        float scaledY = field.y * lineCount;

        // ─── Compute line intensity ───
        float totalIntensity = 0.0;

        // Main flowing lines
        for (int layer = 0; layer < 3; layer++) {
          float fl = float(layer);
          float phase = fl * 1.7 + t * (0.3 + fl * 0.2);
          float freq = 1.0 + fl * 0.3;

          // Distance from nearest line center
          float lineY = scaledY * freq + fl * 3.14;
          float d = abs(fract(lineY + 0.5) - 0.5); // 0 at center, 0.5 at edge

          // Wave distortion along the line
          float wave = sin(field.x * (3.0 + fl * 2.0) + phase) * 0.08
                     + sin(field.x * (1.5 + fl) - phase * 0.7) * 0.04;
          d -= wave;

          // Anti-aliased line with varying width
          float lw = 0.018 + 0.008 * sin(field.x * 2.0 + t * 0.5 + fl);
          float lineVal = aaline(d, lw);

          // Each layer has different opacity
          float layerAlpha = (0.7 - fl * 0.2) * uBrightness * 4.0;
          totalIntensity += lineVal * layerAlpha;
        }

        // Subtle grid/structure lines (thinner, less bright)
        float gridD = abs(fract(scaledY + 0.5) - 0.5);
        float gridLine = aaline(gridD, 0.005) * 0.15 * uBrightness * 3.0;
        totalIntensity += gridLine;

        // Glow around lines
        float glow = totalIntensity * totalIntensity * 1.5;
        totalIntensity += glow;

        // Color cycling
        float cycleT = t * uColorCycle * 0.12;
        float colorMix = sin(cycleT + field.x * 0.3 + field.y * 0.2) * 0.5 + 0.5;

        // Three-color blend
        vec3 col;
        if (colorMix < 0.5) {
          col = mix(uColor1, uColor2, colorMix * 2.0);
        } else {
          col = mix(uColor2, uColor3, (colorMix - 0.5) * 2.0);
        }

        // Add slight color variation along X
        float xShift = sin(field.x * 1.5 + t * 0.1) * 0.15;
        col = mix(col, uColor2, xShift);

        // Final composite
        float alpha = totalIntensity * fadeEdge * vignette;
        // Boost minimum visibility for brightness
        alpha = clamp(alpha, 0.0, 1.0);

        gl_FragColor = vec4(col * alpha, alpha);
      }
    `;

    function createShader(type: number, source: string): WebGLShader | null {
      const shader = gl!.createShader(type);
      if (!shader) return null;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
        console.error('LineWaves shader error:', gl!.getShaderInfoLog(shader));
        gl!.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vertShader = createShader(gl.VERTEX_SHADER, vertSrc);
    const fragShader = createShader(gl.FRAGMENT_SHADER, fragSrc);
    if (!vertShader || !fragShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('LineWaves link error:', gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Full-screen quad
    const vertices = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const aPosition = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    // Uniforms
    const uResolution = gl.getUniformLocation(program, 'uResolution');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uSpeed = gl.getUniformLocation(program, 'uSpeed');
    const uInnerLines = gl.getUniformLocation(program, 'uInnerLines');
    const uOuterLines = gl.getUniformLocation(program, 'uOuterLines');
    const uWarp = gl.getUniformLocation(program, 'uWarp');
    const uRotation = gl.getUniformLocation(program, 'uRotation');
    const uEdgeFade = gl.getUniformLocation(program, 'uEdgeFade');
    const uColorCycle = gl.getUniformLocation(program, 'uColorCycle');
    const uBrightness = gl.getUniformLocation(program, 'uBrightness');
    const uColor1 = gl.getUniformLocation(program, 'uColor1');
    const uColor2 = gl.getUniformLocation(program, 'uColor2');
    const uColor3 = gl.getUniformLocation(program, 'uColor3');
    const uMouse = gl.getUniformLocation(program, 'uMouse');
    const uMouseInfluence = gl.getUniformLocation(program, 'uMouseInfluence');
    const uMouseEnabled = gl.getUniformLocation(program, 'uMouseEnabled');

    gl.uniform1f(uSpeed, speed);
    gl.uniform1f(uInnerLines, innerLineCount);
    gl.uniform1f(uOuterLines, outerLineCount);
    gl.uniform1f(uWarp, warpIntensity);
    gl.uniform1f(uRotation, rotation);
    gl.uniform1f(uEdgeFade, edgeFadeWidth);
    gl.uniform1f(uColorCycle, colorCycleSpeed);
    gl.uniform1f(uBrightness, brightness);
    gl.uniform3f(uColor1, rgb1[0], rgb1[1], rgb1[2]);
    gl.uniform3f(uColor2, rgb2[0], rgb2[1], rgb2[2]);
    gl.uniform3f(uColor3, rgb3[0], rgb3[1], rgb3[2]);
    gl.uniform1f(uMouseInfluence, mouseInfluence);
    gl.uniform1f(uMouseEnabled, enableMouseInteraction ? 1.0 : 0.0);

    let time = 0;

    const onResize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      gl!.viewport(0, 0, canvas.width, canvas.height);
      gl!.uniform2f(uResolution!, canvas.width, canvas.height);
    };

    onResize();
    window.addEventListener('resize', onResize);

    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => { isVisible = entry.isIntersecting; },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const animate = () => {
      if (!mountedRef.current) return;
      animationIdRef.current = requestAnimationFrame(animate);
      if (!isVisible) return;

      time += 0.016;
      gl!.uniform1f(uTime!, time);
      gl!.uniform2f(uMouse!, mouseRef.current.x, mouseRef.current.y);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    };

    animate();

    return () => {
      mountedRef.current = false;
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
        animationIdRef.current = null;
      }
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      if (enableMouseInteraction) {
        container.removeEventListener('mousemove', onMouseMove);
      }
      gl!.deleteProgram(program);
      gl!.deleteShader(vertShader);
      gl!.deleteShader(fragShader);
      gl!.deleteBuffer(buffer);
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, [speed, innerLineCount, outerLineCount, warpIntensity, rotation, edgeFadeWidth, colorCycleSpeed, brightness, color1, color2, color3, enableMouseInteraction, mouseInfluence]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
    />
  );
}