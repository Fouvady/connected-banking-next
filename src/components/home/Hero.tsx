'use client';

import { useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import dynamic from 'next/dynamic';
import { GradientButton } from '@/components/ui/gradient-button';
import { useNavigation } from '@/store/navigation';
import { ContainerScroll } from '@/components/ui/container-scroll-animation';
import { ShaderAnimation } from '@/components/ui/shader-animation';

const LineWaves = dynamic(() => import('@/components/ui/LineWaves').catch((err) => {
  console.error('[Hero] Failed to load LineWaves:', err);
  return { default: () => null };
}), {
  ssr: false,
  loading: () => null,
});

export default function Hero() {
  const navigate = useNavigation((s) => s.navigate);
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotate, setRotate] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;  // -0.5 to 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setRotate({ x: -y * 10, y: x * 10 });  // max ±10deg
  }, []);

  const handleMouseLeave = useCallback(() => {
    setRotate({ x: 0, y: 0 });
    setIsHovering(false);
  }, []);

  const handleMouseEnter = useCallback(() => {
    setIsHovering(true);
  }, []);

  return (
    <section id="hero" className="relative overflow-hidden">
      {/* ── Part 1: LineWaves Background + Glass Card Hero ── */}
      <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black">
        {/* Subtle radial gradient fallback (visible if LineWaves fails) */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse 80% 60% at 50% 45%, rgba(0,59,255,0.08) 0%, rgba(110,231,255,0.04) 40%, transparent 70%)',
          }}
        />
        <div className="absolute inset-0 z-0">
          <LineWaves
            speed={0.3}
            innerLineCount={24}
            outerLineCount={28}
            warpIntensity={1.0}
            rotation={-45}
            edgeFadeWidth={0.25}
            colorCycleSpeed={1.0}
            brightness={0.2}
            color1="#003bff"
            color2="#6EE7FF"
            color3="#e6e1eb"
            enableMouseInteraction={true}
            mouseInfluence={2.0}
          />
        </div>

        {/* Dark overlay for contrast */}
        <div
          className="absolute inset-0 z-[5] pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0.10) 40%, transparent 70%)',
          }}
        />

        {/* Glass Card Hero */}
        <div className="relative z-10 flex flex-col items-center px-5 py-20">
          <div className="glass-card-wrapper">
            <motion.div
              initial={{ opacity: 0, y: 60, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                delay: 0.2,
                duration: 0.9,
                ease: [0.22, 1, 0.36, 1],
              }}
              ref={cardRef}
              className="glass-card"
              onMouseMove={handleMouseMove}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              style={{
                transform: `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)`,
                transition: isHovering ? 'box-shadow 0.15s ease-out' : 'transform 0.5s ease-out, box-shadow 0.15s ease-out',
              }}
            >
              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.7, ease: 'easeOut' }}
                className="text-[44px] sm:text-[60px] md:text-[80px] lg:text-[96px] xl:text-[110px] glass-headline text-center"
              >
                CONNECTED
                <br />
                <span className="glass-headline--light">BANKING</span>
                <br />
                SUMMIT
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8, duration: 0.6, ease: 'easeOut' }}
                className="glass-headline__subtitle text-[17px] md:text-[20px] max-w-[560px] mx-auto mt-10 text-center md:whitespace-nowrap"
              >
                Africa &amp; Middle East&apos;s Premier Banking Event
              </motion.p>
            </motion.div>
          </div>
        </div>

        {/* Bottom scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 1 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-10"
        >
          <span className="text-xs uppercase tracking-widest text-white/25">
            Scroll to explore
          </span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown className="w-5 h-5 text-white/15" />
          </motion.div>
        </motion.div>
      </div>

      {/* ── Part 2: Container Scroll Animation ── */}
      <div className="relative">
        <ContainerScroll
          titleComponent={
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <p className="section-label mb-5">
                Connecting Financial Leaders Across the Region
              </p>
              <h2 className="text-3xl md:text-5xl lg:text-6xl editorial-heading leading-[1.05]">
                The Future of
                <br />
                Banking is Connected
              </h2>
            </motion.div>
          }
        >
          <div className="relative w-full h-full rounded-xl overflow-hidden bg-black">
            <img
              src="/hero-tablet-bg.png"
              alt="Connected Banking Summit"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-900/20 to-transparent" />

            {/* Overlay content */}
            <div className="absolute inset-0 flex flex-col justify-end p-5 md:p-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-2 h-2 rounded-full bg-[#6EE7FF] animate-pulse" />
                <span className="text-xs uppercase tracking-widest text-[#6EE7FF]/80">
                  Live Across 8 Regions
                </span>
              </div>
              <h3 className="text-lg md:text-2xl font-light text-white mb-1.5">
                5,000+ Delegates · 300+ Speakers · 200+ Sponsors
              </h3>
              <p className="text-xs md:text-base text-white/50 max-w-lg">
                Join Africa &amp; the Middle East&apos;s most prestigious banking technology summit series.
              </p>
            </div>

            {/* Floating stats inside card */}
            <div className="absolute top-4 right-4 md:top-6 md:right-6 flex flex-col gap-1.5">
              {[
                { value: '80+', label: 'Countries' },
                { value: '50+', label: 'Events' },
                { value: '2026', label: 'Season' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="glass rounded-lg px-2.5 py-1.5 text-right"
                >
                  <div className="text-base md:text-lg font-semibold text-foreground">{stat.value}</div>
                  <div className="text-[9px] md:text-[10px] uppercase tracking-widest text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </ContainerScroll>

        {/* CTA Buttons */}
        <div className="relative z-10 -mt-48 md:-mt-36 mb-16 flex justify-center px-5">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex items-center gap-7"
          >
            <GradientButton
              onClick={() => navigate('events')}
            >
              Explore Events
            </GradientButton>
            <GradientButton
              variant="variant"
              onClick={() => navigate('sponsors')}
            >
              Become a Sponsor
            </GradientButton>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 1 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-10"
        >
          <span className="text-xs uppercase tracking-widest text-muted-foreground/50">
            Scroll to explore
          </span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown className="w-5 h-5 text-muted-foreground/40" />
          </motion.div>
        </motion.div>
      </div>

      {/* ── Part 3: Shader Lines Background ── */}
      <div className="relative h-[600px] md:h-[800px] overflow-hidden bg-black">
        <ShaderAnimation />
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-6">
          <motion.p
            initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="section-label text-xs md:text-sm mb-5"
          >
            Redefining Financial Services
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 40, filter: 'blur(10px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 1, delay: 0.4 }}
            className="text-4xl md:text-6xl lg:text-7xl editorial-heading leading-[1.05] max-w-4xl"
          >
            Where Innovation
            <br />
            <span style={{ color: 'rgba(110, 231, 255, 0.7)' }}>
              Meets Banking
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="body-text-lg text-white/40 text-base md:text-lg max-w-xl mx-auto mt-6"
          >
            Discover cutting-edge technologies, forge strategic partnerships,
            and shape the future of financial services across the region.
          </motion.p>
        </div>
      </div>
    </section>
  );
}