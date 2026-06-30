'use client';

import React, { useRef } from 'react';
import { useScroll, useTransform, motion, MotionValue } from 'framer-motion';
import { useTheme } from 'next-themes';
import { useState, useEffect } from 'react';

export const ContainerScroll = ({
  titleComponent,
  children,
}: {
  titleComponent: React.ReactNode;
  children: React.ReactNode;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => { setMounted(true); }, []); // eslint-disable-line react-hooks/set-state-in-effect

  React.useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const rotate = useTransform(
    scrollYProgress,
    [0, 0.6, 1],
    [25, 4, 0],
  );
  const scale = useTransform(
    scrollYProgress,
    [0, 0.6, 1],
    isMobile ? [0.75, 0.95, 1] : [1.08, 1.02, 1],
  );
  const titleY = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    [0, -80, -200],
  );
  const titleOpacity = useTransform(
    scrollYProgress,
    [0, 0.4, 0.7],
    [1, 0.6, 0],
  );
  const cardOpacity = useTransform(
    scrollYProgress,
    [0, 0.05],
    [0, 1],
  );

  return (
    <div
      className="h-[50rem] md:h-[68rem] flex items-center justify-center relative p-2 md:p-12 lg:p-20"
      ref={containerRef}
    >
      <div
        className="py-6 md:py-32 w-full relative"
        style={{ perspective: '1200px' }}
      >
        <Header translate={titleY} opacity={titleOpacity} titleComponent={titleComponent} />
        <Card rotate={rotate} scale={scale} opacity={cardOpacity} isDark={isDark}>
          {children}
        </Card>
      </div>
    </div>
  );
};

const Header = ({
  translate,
  opacity,
  titleComponent,
}: {
  translate: MotionValue<number>;
  opacity: MotionValue<number>;
  titleComponent: React.ReactNode;
}) => {
  return (
    <motion.div
      style={{ translateY: translate, opacity }}
      className="max-w-5xl mx-auto text-center mb-8 md:mb-12"
    >
      {titleComponent}
    </motion.div>
  );
};

const Card = ({
  rotate,
  scale,
  opacity,
  isDark,
  children,
}: {
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
  opacity: MotionValue<number>;
  isDark: boolean;
  children: React.ReactNode;
}) => {
  return (
    <motion.div
      style={{
        rotateX: rotate,
        scale,
        opacity,
        willChange: 'transform, opacity',
      }}
      className={`max-w-5xl -mt-6 md:-mt-10 mx-auto h-[24rem] md:h-[36rem] w-full rounded-[28px] shadow-2xl p-1.5 md:p-4 ${
        isDark
          ? 'border border-white/[0.08] bg-[#0a0a0a]'
          : 'border border-black/[0.08] bg-white'
      }`}
    >
      <div
        className={`h-full w-full overflow-hidden rounded-[22px] md:rounded-[22px] relative ${
          isDark ? 'bg-[#111111]' : 'bg-neutral-100'
        }`}
      >
        {children}
      </div>
    </motion.div>
  );
};