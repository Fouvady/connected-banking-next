"use client";
import React, { useRef, useEffect, useState, memo } from "react";
import {
  useScroll,
  useTransform,
  motion,
  MotionValue,
  useSpring,
} from "framer-motion";

export const ContainerScroll = ({
  titleComponent,
  children,
  footer,
}: {
  titleComponent: string | React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)');
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  const scaleDimensions = () => (isMobile ? [0.7, 0.8, 0.9] : [1.4, 1.05, 1]);

  const rawRotate = useTransform(scrollYProgress, [0.08, 0.3, 0.6, 1], [55, 20, 5, 0]);
  const rawScale = useTransform(scrollYProgress, [0.08, 0.45, 1], scaleDimensions());
  const rawTranslate = useTransform(scrollYProgress, [0.08, 0.45, 1], [120, 0, -40]);

  // Smooth springs — dramatic 3D feel
  const springCfg = { stiffness: 100, damping: 30, mass: 0.8 };
  const rotate = useSpring(rawRotate, springCfg);
  const scale = useSpring(rawScale, springCfg);
  const translate = useSpring(rawTranslate, springCfg);

  // Opacity: fade in as it approaches, stay full, fade slightly at end
  const opacity = useTransform(scrollYProgress, [0, 0.08, 0.85, 1], [0, 1, 1, 0.7]);

  // Glow intensity based on scroll
  const glowIntensity = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0.2, 0.8, 1, 0.5]);

  return (
    <div
      className="h-[50rem] md:h-[64rem] flex items-center justify-center relative p-2 md:p-8"
      ref={containerRef}
    >
      <div
        className="py-10 md:py-20 w-full relative"
        style={{ perspective: "1200px" }}
      >
        <Header translate={translate} titleComponent={titleComponent} />
        <Card
          rotate={rotate}
          scale={scale}
          translate={translate}
          opacity={opacity}
          glowIntensity={glowIntensity}
          footer={footer}
        >
          {children}
        </Card>
      </div>
    </div>
  );
};

interface HeaderProps {
  translate: MotionValue<number>;
  titleComponent: React.ReactNode;
}

export const Header = memo(function Header({ translate, titleComponent }: HeaderProps) {
  const opacity = useTransform(translate, [60, 20, 0, -20], [0, 0.6, 1, 0.6]);
  return (
    <motion.div
      style={{ translateY: translate, opacity }}
      className="max-w-7xl mx-auto text-center mb-8 md:mb-12"
    >
      {titleComponent}
    </motion.div>
  );
});

interface CardProps {
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
  translate: MotionValue<number>;
  opacity: MotionValue<number>;
  glowIntensity: MotionValue<number>;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Card = memo(function Card({ rotate, scale, translate, opacity, glowIntensity, children, footer }: CardProps) {
  return (
    <motion.div
      style={{
        rotateX: rotate,
        scale,
        translateY: translate,
        opacity,
        transformStyle: "preserve-3d",
        transformOrigin: "center top",
      }}
      className="max-w-6xl mx-auto w-full relative"
    >
      {/* Outer glow that intensifies on scroll */}
      <motion.div
        style={{ opacity: glowIntensity }}
        className="absolute -inset-4 rounded-[36px] bg-gradient-to-br from-[#6EE7FF]/15 via-[#8B5CF6]/10 to-[#EC4899]/10 blur-2xl pointer-events-none"
      />

      {/* Main tablet body */}
      <motion.div
        style={{
          boxShadow:
            "0 0 #0000004d, 0 9px 20px #0000004a, 0 37px 37px #00000042, 0 84px 50px #00000026, 0 149px 60px #0000000a, 0 233px 65px #00000003",
          "--glow-bg": "#0a0a0a",
        } as React.CSSProperties}
        className="relative h-[32rem] md:h-[44rem] w-full rounded-[28px] border border-white/[0.08] bg-[#0a0a0a] shadow-2xl flex flex-col overflow-hidden glow-border"
      >
        {/* Screen reflection overlay — top edge highlight */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent z-20 pointer-events-none" />

        {/* Top bezel */}
        <div className="relative z-10 flex-shrink-0 flex items-center justify-center py-2.5 md:py-3 bg-[#0a0a0a]">
          {/* Camera dot */}
          <div className="w-1.5 h-1.5 rounded-full bg-white/10 ring-1 ring-white/5" />
        </div>

        {/* Screen area */}
        <div className="flex-1 min-h-0 mx-2 md:mx-3 mb-2 md:mb-3 rounded-xl overflow-hidden bg-[#111111]">
          {children}
        </div>

        {/* Bottom bezel — home indicator */}
        <div className="flex-shrink-0 flex items-center justify-center py-3 md:py-4 bg-[#0a0a0a]">
          <div className="w-20 md:w-28 h-1 rounded-full bg-white/[0.08]" />
        </div>

        {footer && (
          <div className="mt-auto pb-4 px-4 md:pb-6 md:px-10 flex-shrink-0">
            {footer}
          </div>
        )}
      </motion.div>

      {/* Reflection/highlight on the screen surface */}
      <motion.div
        style={{ opacity: glowIntensity }}
        className="absolute top-3 left-3 right-3 md:top-4 md:left-4 md:right-4 h-24 md:h-32 rounded-t-2xl bg-gradient-to-b from-white/[0.03] to-transparent pointer-events-none z-30"
      />
    </motion.div>
  );
});