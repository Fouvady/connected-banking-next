"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";

export function ShaderAnimation() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const mountedRef = useRef(true);
  const animationIdRef = useRef<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    mountedRef.current = true;

    // Determine color intensity based on theme
    const isDark = resolvedTheme === "dark";
    const colorIntensity = isDark ? 1.0 : 0.6;

    // Create canvas
    const canvas = document.createElement("canvas");
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false });
    if (!gl) return;

    // Vertex shader
    const vertSrc = `
      attribute vec2 aPosition;
      void main() {
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `;

    // Fragment shader
    const fragSrc = `
      precision highp float;
      uniform vec2 uResolution;
      uniform float uTime;
      uniform float uColorIntensity;
      uniform vec3 uColor1;
      uniform vec3 uColor2;
      uniform vec3 uColor3;

      float random(float x) {
        return fract(sin(x) * 1e4);
      }

      void main(void) {
        vec2 uv = (gl_FragCoord.xy * 2.0 - uResolution.xy) / min(uResolution.x, uResolution.y);

        // Scale ring range to cover full screen width on any aspect ratio
        float aspectScale = max(uResolution.x, uResolution.y) / min(uResolution.x, uResolution.y);

        vec2 fMosaicScal = vec2(4.0, 2.0);
        vec2 vScreenSize = vec2(256.0, 256.0);
        uv.x = floor(uv.x * vScreenSize.x / fMosaicScal.x) / (vScreenSize.x / fMosaicScal.x);
        uv.y = floor(uv.y * vScreenSize.y / fMosaicScal.y) / (vScreenSize.y / fMosaicScal.y);

        float t = uTime * 0.06 + random(uv.x) * 0.4;
        float lineWidth = 0.0008;

        vec3 color = vec3(0.0);
        for (int j = 0; j < 3; j++) {
          for (int i = 0; i < 5; i++) {
            color[j] += lineWidth * float(i * i) / abs(
              fract(t - 0.01 * float(j) + float(i) * 0.01) * aspectScale - length(uv)
            );
          }
        }

        // Tint with the blue/cyan/lavender palette
        vec3 tinted = color.r * uColor1 + color.g * uColor2 + color.b * uColor3;
        tinted *= uColorIntensity;

        gl_FragColor = vec4(tinted, 1.0);
      }
    `;

    function createShader(type: number, source: string): WebGLShader | null {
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

    const vertShader = createShader(gl.VERTEX_SHADER, vertSrc);
    const fragShader = createShader(gl.FRAGMENT_SHADER, fragSrc);
    if (!vertShader || !fragShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Full-screen quad vertices
    const vertices = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const aPosition = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    // Uniforms
    const uResolution = gl.getUniformLocation(program, "uResolution");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uColorIntensity = gl.getUniformLocation(program, "uColorIntensity");
    const uColor1 = gl.getUniformLocation(program, "uColor1");
    const uColor2 = gl.getUniformLocation(program, "uColor2");
    const uColor3 = gl.getUniformLocation(program, "uColor3");
    gl.uniform1f(uColorIntensity, colorIntensity);
    // Same palette as Hero LineWaves: #003bff, #06B6D4, #e6e1eb
    gl.uniform3f(uColor1, 0.0, 0.231, 1.0);     // #003bff
    gl.uniform3f(uColor2, 0.024, 0.714, 0.831);   // #06B6D4
    gl.uniform3f(uColor3, 0.902, 0.882, 0.922);   // #e6e1eb

    let time = 1.0;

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
    window.addEventListener("resize", onResize);

    // Pause animation when off-screen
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
      time += 0.05;
      gl!.uniform1f(uTime!, time);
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
      window.removeEventListener("resize", onResize);
      gl!.deleteProgram(program);
      gl!.deleteShader(vertShader);
      gl!.deleteShader(fragShader);
      gl!.deleteBuffer(buffer);
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, [resolvedTheme]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full absolute"
    />
  );
}
