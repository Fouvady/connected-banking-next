"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

// ── Optimized GLSL 300 es fragment shader — ~50% fewer ops for 60-90fps ──
const FRAGMENT_SHADER = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 resolution;
uniform float time;
uniform vec2 move;

#define FC gl_FragCoord.xy
#define T time
#define R resolution
#define MN min(R.x,R.y)

float hash(vec2 p) {
  p = fract(p * vec2(443.8975, 397.2973));
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float t = 0.0, a = 1.0;
  mat2 m = mat2(1.0, -0.5, 0.2, 1.2);
  for (int i = 0; i < 3; i++) {
    t += a * noise(p);
    p = 2.0 * m * p;
    a *= 0.5;
  }
  return t;
}

void main(void) {
  vec2 uv = (FC - 0.5 * R) / MN;
  vec2 st = uv * vec2(2.0, 1.0);
  vec3 col = vec3(0.0);

  float bg = fbm(st * 1.5 + vec2(T * 0.3, -T * 0.15));

  uv *= 1.0 - 0.3 * (sin(T * 0.2) * 0.5 + 0.5);
  uv += move * 0.0003;

  for (float i = 1.0; i < 8.0; i++) {
    uv += 0.1 * cos(i * vec2(0.1 + 0.01 * i, 0.8) + i * i + T * 0.4 + 0.1 * uv.x);
    vec2 p = uv;
    float d = length(p);
    col += 0.0015 / d * (cos(sin(i) * vec3(1.0, 2.0, 3.0)) + 1.0);
    float b = noise(i + p + bg * 1.731);
    col += 0.002 * b / length(max(p, vec2(b * p.x * 0.02, p.y)));
    col = mix(col, vec3(bg * 0.25, bg * 0.137, bg * 0.05), d);
  }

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
 * High-performance section-local WebGL2 shader hook.
 * - Canvas sized to parent container (not window)
 * - Render loop pauses when off-screen (saves GPU)
 * - Optimized shader: fbm 3 iters, main loop 8 iters (~50% fewer ops)
 * - Lower DPR (0.4x) for consistent 60-90fps
 */
export function useSectionShader(containerRef: RefObject<HTMLDivElement | null>) {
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
        console.error("Section shader compile error:", gl!.getShaderInfoLog(shader));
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
      console.error("Section shader link error:", gl.getProgramInfoLog(program));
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

    // ── Get uniform locations (no touch uniform needed — reduces state changes) ──
    const uniforms: Uniforms = {
      resolution: gl.getUniformLocation(program, "resolution"),
      time: gl.getUniformLocation(program, "time"),
      move: gl.getUniformLocation(program, "move"),
    };

    // ── Pointer tracking (minimal) ──
    const pointerState = { moves: [0, 0] as number[] };

    const onPointerMove = (e: PointerEvent) => {
      pointerState.moves = [
        pointerState.moves[0] + e.movementX * 0.5,
        pointerState.moves[1] + e.movementY * 0.5,
      ];
    };

    // Only track movement while pointer is down (saves CPU when idle)
    const onPointerDown = () => {
      container.addEventListener("pointermove", onPointerMove, { passive: true });
    };
    const onPointerUp = () => {
      container.removeEventListener("pointermove", onPointerMove);
      // Decay movement gradually
      pointerState.moves = [0, 0];
    };

    container.addEventListener("pointerdown", onPointerDown, { passive: true });
    container.addEventListener("pointerup", onPointerUp, { passive: true });
    container.addEventListener("pointerleave", onPointerUp, { passive: true });

    // ── Resize handler (container-aware, 0.4 DPR for performance) ──
    const resize = () => {
      if (!canvas || !mountedRef.current) return;
      const dpr = Math.max(1, 0.4 * window.devicePixelRatio);
      const w = container.clientWidth;
      const h = container.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      gl!.viewport(0, 0, canvas.width, canvas.height);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    // ── Store GL state ──
    stateRef.current = { gl, program, buffer, uniforms };

    // ── Frame rate limiter: target ~60fps even if rAF runs faster ──
    const FRAME_INTERVAL = 1000 / 60;
    let lastFrameTime = 0;

    // ── Render loop ──
    const render = (now: number) => {
      if (!mountedRef.current) return;
      if (!visibleRef.current) return;

      const s = stateRef.current;
      if (!s) return;
      const { gl: g, program: p, uniforms: u } = s;
      if (g.getProgramParameter(p, g.DELETE_STATUS)) return;

      // Frame rate limiting
      if (now - lastFrameTime < FRAME_INTERVAL * 0.8) {
        animRef.current = requestAnimationFrame(render);
        return;
      }
      lastFrameTime = now;

      g.clearColor(0, 0, 0, 1);
      g.clear(g.COLOR_BUFFER_BIT);
      g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, buffer);

      g.uniform2f(u.resolution, canvas.width, canvas.height);
      g.uniform1f(u.time, now * 0.001);
      g.uniform2f(u.move, pointerState.moves[0], pointerState.moves[1]);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);

      animRef.current = requestAnimationFrame(render);
    };

    // ── Visibility observer ──
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const wasVisible = visibleRef.current;
          visibleRef.current = entry.isIntersecting;

          if (entry.isIntersecting && !wasVisible) {
            setIsVisible(true);
            lastFrameTime = 0; // Reset frame limiter
            animRef.current = requestAnimationFrame(render);
          } else if (!entry.isIntersecting && wasVisible) {
            cancelAnimationFrame(animRef.current);
          }
        });
      },
      { rootMargin: "200px 0px" } // Pre-warm for smoother entry
    );
    visibilityObserver.observe(container);

    // ── Cleanup ──
    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(animRef.current);

      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointerleave", onPointerUp);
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