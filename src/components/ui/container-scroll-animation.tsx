'use client';

import React, { useRef } from 'react';
import { useScroll, useTransform, motion, MotionValue } from 'framer-motion';

export const ContainerScroll = ({
  titleComponent,
  children,
}: {
  titleComponent: React.ReactNode;
  children: React.ReactNode;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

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
        <Card rotate={rotate} scale={scale} opacity={cardOpacity}>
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
  children,
}: {
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
  opacity: MotionValue<number>;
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
      className="max-w-5xl -mt-6 md:-mt-10 mx-auto h-[24rem] md:h-[36rem] w-full border border-black/10 dark:border-white/10 p-1.5 md:p-4 bg-white dark:bg-[#0a0a0a] rounded-[28px] shadow-2xl"
    >
      <div className="h-full w-full overflow-hidden rounded-[22px] bg-neutral-100 dark:bg-[#111111] md:rounded-[22px] relative">
        {children}
      </div>
    </motion.div>
  );
};