"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

// ── GLSL 300 es — "Golden Network Flow" shader ──
// Flowing golden light streams across a deep dark canvas with subtle network connections.
// Optimized for 60fps with low iteration counts and DPR cap.
const FRAGMENT_SHADER = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 resolution;
uniform float time;
uniform vec2 move;

#define T time
#define R resolution
#define MN min(R.x, R.y)
#define PI 3.14159265

// ── Hash / Noise ──
float hash21(vec2 p) {
  p = fract(p * vec2(443.897, 397.297));
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1,0)), u.x),
    mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = 2.0 * m * p;
    a *= 0.5;
  }
  return v;
}

// ── Smooth line distance ──
float sdLine(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

void main(void) {
  vec2 uv = (gl_FragCoord.xy - 0.5 * R) / MN;
  vec2 st = uv * 1.5 + move * 0.0002;

  // ── Deep dark background with subtle gradient ──
  vec3 col = vec3(0.005, 0.008, 0.025); // deep navy-black

  // ── Subtle vignette ──
  float vig = 1.0 - 0.4 * dot(uv, uv);
  col *= vig;

  // ── Flow field ──
  float t = T * 0.15;
  vec2 flow = vec2(
    fbm(st * 1.2 + vec2(t, -t * 0.7)),
    fbm(st * 1.2 + vec2(-t * 0.5, t * 0.3) + 100.0)
  );

  // ── Golden light streams (3 layers) ──
  for (float i = 0.0; i < 3.0; i++) {
    vec2 p = st * (1.5 + i * 0.3) + flow * (0.4 + i * 0.15);
    float n = fbm(p + i * 3.14);

    // Create ribbon-like streams
    float stream = sin(n * 8.0 + T * (0.3 + i * 0.1)) * 0.5 + 0.5;
    stream = pow(stream, 3.0);

    // Gold color palette per layer
    vec3 goldColor;
    if (i < 1.0) goldColor = vec3(0.85, 0.6, 0.1);   // amber
    else if (i < 2.0) goldColor = vec3(0.95, 0.75, 0.2); // gold
    else goldColor = vec3(0.3, 0.5, 0.7);                 // cool blue accent

    float intensity = stream * (0.12 - i * 0.03);
    col += goldColor * intensity * vig;
  }

  // ── Network connection lines ──
  float connections = 0.0;
  for (float i = 0.0; i < 6.0; i++) {
    vec2 center = vec2(
      sin(T * 0.2 + i * 1.047) * 0.8,
      cos(T * 0.15 + i * 1.2) * 0.5
    );
    float d = length(uv - center);
    float glow = 0.003 / (d * d + 0.01);
    connections += glow * 0.0003;

    // Lines between nearby nodes
    for (float j = i + 1.0; j < 6.0; j++) {
      vec2 center2 = vec2(
        sin(T * 0.2 + j * 1.047) * 0.8,
        cos(T * 0.15 + j * 1.2) * 0.5
      );
      float lineDist = sdLine(uv, center, center2);
      float lineLen = length(center2 - center);
      if (lineLen < 1.2) {
        float lineGlow = 0.0004 / (lineDist * lineDist + 0.002);
        connections += lineGlow * 0.15;
      }
    }
  }
  col += vec3(0.2, 0.4, 0.7) * connections * vig;

  // ── Subtle grid pattern ──
  vec2 grid = abs(fract(st * 3.0) - 0.5);
  float gridLine = min(grid.x, grid.y);
  float gridGlow = smoothstep(0.02, 0.0, gridLine) * 0.03;
  col += vec3(0.15, 0.2, 0.35) * gridGlow;

  // ── Sparkle particles ──
  for (float i = 0.0; i < 8.0; i++) {
    vec2 sparkPos = vec2(
      sin(i * 2.39 + T * 0.3) * cos(i * 1.7 + T * 0.1) * 1.2,
      cos(i * 3.14 + T * 0.2) * sin(i * 0.8 + T * 0.15) * 0.7
    );
    float d = length(uv - sparkPos);
    float sparkle = 0.0002 / (d * d + 0.001);
    float flicker = sin(T * 3.0 + i * 5.0) * 0.5 + 0.5;
    col += vec3(1.0, 0.85, 0.5) * sparkle * flicker * 0.3 * vig;
  }

  // ── Center radial glow (subtle) ──
  float radial = exp(-2.5 * dot(uv, uv));
  col += vec3(0.05, 0.03, 0.01) * radial;

  // ── Tone mapping ──
  col = col / (col + 0.8);
  col = pow(col, vec3(0.95));

  O = vec4(col, 1.0);
}`;

const VERTEX_SHADER = `#version 300 es
precision highp float;
in vec4 position;
void main(){ gl_Position = position; }`;

interface Uniforms {
  resolution: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  move: WebGLUniformLocation | null;
}

interface GLState {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  buffer: WebGLBuffer;
  uniforms: Uniforms;
}

/**
 * Hero shader hook — "Golden Network Flow"
 * - Full-screen immersive WebGL2 shader
 * - Pauses when off-screen (GPU-friendly)
 * - 0.35x DPR for buttery 60fps
 * - Mouse parallax interaction
 */
export function useHeroShader(containerRef: RefObject<HTMLDivElement | null>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GLState | null>(null);
  const animRef = useRef<number>(0);
  const mountedRef = useRef(true);
  const visibleRef = useRef(false);

  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    mountedRef.current = true;

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    // ── Compile shader helper ──
    function compileShader(type: number, source: string): WebGLShader | null {
      const shader = gl!.createShader(type);
      if (!shader) return null;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
        console.error("Hero shader compile error:", gl!.getShaderInfoLog(shader));
        gl!.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Hero shader link error:", gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.useProgram(program);

    // ── Full-screen quad ──
    const vertices = new Float32Array([-1, 1, -1, -1, 1, 1, 1, -1]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const positionLoc = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

    const uniforms: Uniforms = {
      resolution: gl.getUniformLocation(program, "resolution"),
      time: gl.getUniformLocation(program, "time"),
      move: gl.getUniformLocation(program, "move"),
    };

    // ── Mouse tracking (smooth) ──
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.targetX = (e.clientX - rect.left - rect.width / 2) * 0.5;
      pointer.targetY = (e.clientY - rect.top - rect.height / 2) * 0.5;
    };

    container.addEventListener("pointermove", onPointerMove, { passive: true });

    // ── Resize handler (0.35 DPR) ──
    const resize = () => {
      if (!canvas || !mountedRef.current) return;
      const dpr = Math.max(1, 0.35 * window.devicePixelRatio);
      const w = container.clientWidth;
      const h = container.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      gl!.viewport(0, 0, canvas.width, canvas.height);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    stateRef.current = { gl, program, buffer, uniforms };

    // ── Render loop with frame rate limiting ──
    const FRAME_INTERVAL = 1000 / 60;
    let lastFrameTime = 0;

    const render = (now: number) => {
      if (!mountedRef.current) return;
      if (!visibleRef.current) return;

      const s = stateRef.current;
      if (!s) return;
      const { gl: g, program: p, uniforms: u, buffer: b } = s;
      if (g.getProgramParameter(p, g.DELETE_STATUS)) return;

      // Frame rate limit
      if (now - lastFrameTime < FRAME_INTERVAL * 0.85) {
        animRef.current = requestAnimationFrame(render);
        return;
      }
      lastFrameTime = now;

      // Smooth pointer interpolation
      pointer.x += (pointer.targetX - pointer.x) * 0.05;
      pointer.y += (pointer.targetY - pointer.y) * 0.05;

      g.clearColor(0, 0, 0, 1);
      g.clear(g.COLOR_BUFFER_BIT);
      g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, b);

      g.uniform2f(u.resolution, canvas.width, canvas.height);
      g.uniform1f(u.time, now * 0.001);
      g.uniform2f(u.move, pointer.x, pointer.y);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);

      animRef.current = requestAnimationFrame(render);
    };

    // ── Visibility observer (pre-warm 200px) ──
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const wasVisible = visibleRef.current;
          visibleRef.current = entry.isIntersecting;
          if (entry.isIntersecting && !wasVisible) {
            setIsVisible(true);
            lastFrameTime = 0;
            animRef.current = requestAnimationFrame(render);
          } else if (!entry.isIntersecting && wasVisible) {
            cancelAnimationFrame(animRef.current);
          }
        });
      },
      { rootMargin: "200px 0px" }
    );
    visibilityObserver.observe(container);

    // ── Cleanup ──
    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(animRef.current);
      container.removeEventListener("pointermove", onPointerMove);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      if (stateRef.current) {
        const { gl: g, program: p, buffer: b } = stateRef.current;
        g.deleteProgram(p);
        g.deleteBuffer(b);
      }
      stateRef.current = null;
    };
  }, [containerRef]);

  return { canvasRef, isVisible };
}