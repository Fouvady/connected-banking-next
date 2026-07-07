"use client";

import { useEffect, useRef } from "react";

// ── Optimized GLSL 300 es fragment shader by @atzedent (reduced iterations) ──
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
 * High-performance full-screen WebGL2 shader hook.
 * Optimized: fbm 3 iters, main loop 8 iters, 0.4 DPR, frame limiter.
 */
export function useShaderBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GLState | null>(null);
  const animationRef = useRef<number>(0);
  const mountedRef = useRef(true);
  const scaleRef = useRef(1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    mountedRef.current = true;

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    function compileShader(type: number, source: string): WebGLShader | null {
      const shader = gl!.createShader(type);
      if (!shader) return null;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
        console.error("Shader compile error:", gl!.getShaderInfoLog(shader));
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
      console.error("Program link error:", gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.useProgram(program);

    const vertices = new Float32Array([-1, 1, -1, -1, 1, 1, 1, -1]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniforms: Uniforms = {
      resolution: gl.getUniformLocation(program, "resolution"),
      time: gl.getUniformLocation(program, "time"),
      move: gl.getUniformLocation(program, "move"),
    };

    // Minimal pointer tracking
    const pointerState = { active: false, moves: [0, 0] as number[] };

    const onPointerDown = () => { pointerState.active = true; };
    const onPointerUp = () => { pointerState.active = false; pointerState.moves = [0, 0]; };
    const onPointerLeave = () => { pointerState.active = false; };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointerState.active) return;
      pointerState.moves = [
        pointerState.moves[0] + e.movementX * 0.5,
        pointerState.moves[1] + e.movementY * 0.5,
      ];
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("pointermove", onPointerMove);

    const resize = () => {
      if (!canvas || !mountedRef.current) return;
      const dpr = Math.max(1, 0.4 * window.devicePixelRatio);
      scaleRef.current = dpr;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      gl!.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    stateRef.current = { gl, program, buffer, uniforms };

    // Frame limiter
    const FRAME_INTERVAL = 1000 / 60;
    let lastFrame = 0;

    const render = (now: number) => {
      if (!mountedRef.current) return;

      if (now - lastFrame < FRAME_INTERVAL * 0.85) {
        animationRef.current = requestAnimationFrame(render);
        return;
      }
      lastFrame = now;

      const s = stateRef.current;
      if (!s) return;
      const { gl: g, program: p, uniforms: u } = s;
      if (g.getProgramParameter(p, g.DELETE_STATUS)) return;

      g.clearColor(0, 0, 0, 1);
      g.clear(g.COLOR_BUFFER_BIT);
      g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, buffer);

      g.uniform2f(u.resolution, canvas.width, canvas.height);
      g.uniform1f(u.time, now * 0.001);
      g.uniform2f(u.move, pointerState.moves[0], pointerState.moves[1]);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);

      animationRef.current = requestAnimationFrame(render);
    };

    animationRef.current = requestAnimationFrame(render);

    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(animationRef.current);

      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointermove", onPointerMove);

      if (stateRef.current) {
        const { gl: g, program: p, buffer: b } = stateRef.current;
        g.deleteProgram(p);
        g.deleteBuffer(b);
      }
      stateRef.current = null;
    };
  }, []);

  return canvasRef;
}