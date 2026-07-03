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

    const c1 = hexToRgb(color1);
    const c2 = hexToRgb(color2);
    const c3 = hexToRgb(color3);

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

    // Vertex shader
    const vertSrc = `
      attribute vec2 aPosition;
      void main() {
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `;

    // Fragment shader - flowing line waves effect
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

      // Smooth noise
      float hash(float n) { return fract(sin(n) * 43758.5453123); }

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
        float f = 0.0;
        f += 0.5000 * noise(p); p *= 2.01;
        f += 0.2500 * noise(p); p *= 2.02;
        f += 0.1250 * noise(p); p *= 2.03;
        f += 0.0625 * noise(p);
        return f / 0.9375;
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - uResolution.xy) / min(uResolution.x, uResolution.y);

        // Apply rotation
        float rad = uRotation * PI / 180.0;
        float c = cos(rad);
        float s = sin(rad);
        uv = mat2(c, -s, s, c) * uv;

        float t = uTime * uSpeed;

        // Mouse influence - warp space near mouse
        vec2 mouse = (uMouse * 2.0 - 1.0);
        mouse.x *= uResolution.x / uResolution.y;
        float mouseRad = uRotation * PI / 180.0;
        mouse = mat2(cos(mouseRad), -sin(mouseRad), sin(mouseRad), cos(mouseRad)) * mouse;
        float mouseDist = length(uv - mouse);
        float mouseWarp = uMouseEnabled * uMouseInfluence * 0.15 * smoothstep(0.6, 0.0, mouseDist);

        // Edge fade mask
        float absY = abs(uv.y);
        float fadeEdge = smoothstep(1.0, 1.0 - uEdgeFade, absY);

        // Dynamic line count - more lines in center, fewer at edges
        float lineCount = mix(uOuterLines, uInnerLines, fadeEdge);

        // Create flowing field
        vec2 field = uv;

        // Apply mouse warp
        field.x += mouseWarp * (uv.x - mouse.x);
        field.y += mouseWarp * (uv.y - mouse.y) * 0.5;

        // Warped coordinates with noise
        float warp = fbm(vec2(field.x * 2.0 + t * 0.3, field.y * 1.5 + t * 0.1));
        field.x += (warp - 0.5) * uWarp * 0.3;
        field.y += (warp - 0.5) * uWarp * 0.08;

        // Scaled Y for line repetition
        float scaledY = field.y * lineCount;

        // Line pattern using multiple harmonics
        float linePattern = 0.0;
        for (int i = 1; i <= 3; i++) {
          float fi = float(i);
          float wave = sin(scaledY * TAU / fi + t * fi * 0.5 + field.x * 2.0 * fi);
          float ridge = pow(abs(wave), 16.0 / fi);
          linePattern += ridge * (0.5 / fi);
        }

        // Additional fine detail lines
        float fineLines = sin(scaledY * TAU * 3.0 + t * 1.5) * 0.5 + 0.5;
        fineLines = pow(fineLines, 8.0) * 0.15;
        linePattern += fineLines;

        // Color cycling
        float cycleT = t * uColorCycle * 0.15;
        float colorMix = sin(cycleT + field.x * 0.5 + field.y * 0.3) * 0.5 + 0.5;

        // Three-color blend
        vec3 col;
        if (colorMix < 0.5) {
          col = mix(uColor1, uColor2, colorMix * 2.0);
        } else {
          col = mix(uColor2, uColor3, (colorMix - 0.5) * 2.0);
        }

        // Apply pattern and brightness
        float alpha = linePattern * uBrightness * fadeEdge;

        // Add subtle glow on the lines
        float glow = linePattern * linePattern * 0.3;
        col += vec3(glow);

        // Vignette
        float vignette = 1.0 - dot(uv * 0.5, uv * 0.5);
        vignette = smoothstep(0.0, 0.5, vignette);
        alpha *= vignette;

        gl_FragColor = vec4(col * alpha, alpha);
      }
    `;

    function createShader(type: number, source: string): WebGLShader | null {
      const shader = gl!.createShader(type);
      if (!shader) return null;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
        console.error('LineWaves shader compile error:', gl!.getShaderInfoLog(shader));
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
      console.error('LineWaves program link error:', gl.getProgramInfoLog(program));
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

    // Set static uniforms
    gl.uniform1f(uSpeed, speed);
    gl.uniform1f(uInnerLines, innerLineCount);
    gl.uniform1f(uOuterLines, outerLineCount);
    gl.uniform1f(uWarp, warpIntensity);
    gl.uniform1f(uRotation, rotation);
    gl.uniform1f(uEdgeFade, edgeFadeWidth);
    gl.uniform1f(uColorCycle, colorCycleSpeed);
    gl.uniform1f(uBrightness, brightness);
    gl.uniform3f(uColor1, c1[0], c1[1], c1[2]);
    gl.uniform3f(uColor2, c2[0], c2[1], c2[2]);
    gl.uniform3f(uColor3, c3[0], c3[1], c3[2]);
    gl.uniform1f(uMouseInfluence, mouseInfluence);
    gl.uniform1f(uMouseEnabled, enableMouseInteraction ? 1.0 : 0.0);

    let time = 0;

    // Handle resize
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

    // Pause when off-screen
    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => { isVisible = entry.isIntersecting; },
      { threshold: 0.05 }
    );
    observer.observe(container);

    // Animation loop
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

    // Cleanup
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