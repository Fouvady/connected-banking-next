"use client";

import { useRef } from "react";
import { useHeroShader } from "@/hooks/use-hero-shader";

export function HeroShader({ children }: { children?: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { canvasRef, isVisible } = useHeroShader(containerRef);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full"
      style={{ contain: "layout style paint" }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full touch-none"
        style={{
          background: "#000810",
          opacity: isVisible ? 1 : 0,
          transition: "opacity 2s cubic-bezier(0.22, 1, 0.36, 1)",
          willChange: "opacity",
        }}
      />
      {children}
    </div>
  );
}