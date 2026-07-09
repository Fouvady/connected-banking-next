'use client';

import { motion, useMotionValue, useSpring } from 'framer-motion';
import { sponsors } from '@/lib/data';
import { useScrollReveal } from '@/hooks/use-animations';
import { SponsorLogo } from './SponsorLogos';
import dynamic from 'next/dynamic';
import { useRef, useCallback } from 'react';

const LightPillar = dynamic(() => import('@/components/ui/LightPillar'), {
  ssr: false,
});

const EASE = [0.22, 1, 0.36, 1] as const;

// ── Marquee Row — same structure, premium glass polish ──

function MarqueeRow({ tierSponsors, direction = 'normal', size = 'base' }: {
  tierSponsors: typeof sponsors;
  direction?: 'normal' | 'reverse';
  size?: 'lg' | 'base' | 'sm' | 'xs';
}) {
  const doubled = [...tierSponsors, ...tierSponsors];

  const sizeStyles: Record<string, string> = {
    lg: 'px-12 py-7',
    base: 'px-9 py-5',
    sm: 'px-7 py-4',
    xs: 'px-5 py-3',
  };

  const logoScale: Record<string, string> = {
    lg: 'scale-110',
    base: 'scale-100',
    sm: 'scale-[0.92]',
    xs: 'scale-[0.85]',
  };

  const borderBrightness: Record<string, string> = {
    lg: 'border-[rgba(255,255,255,0.09)]',
    base: 'border-[rgba(255,255,255,0.06)]',
    sm: 'border-[rgba(255,255,255,0.05)]',
    xs: 'border-[rgba(255,255,255,0.04)]',
  };

  return (
    <div className="overflow-hidden mb-8 [contain:layout_style]">
      <div
        className="flex gap-4 w-max [backface-visibility:hidden]"
        style={{
          animation: `marquee ${tierSponsors.length * 4}s linear infinite`,
          animationDirection: direction,
          willChange: 'transform',
        }}
      >
        {doubled.map((s, i) => (
          <div
            key={`${s.id}-${i}`}
            className={`
              group shrink-0 flex items-center justify-center
              rounded-[18px] whitespace-nowrap select-none relative
              ${sizeStyles[size]}
              ${borderBrightness[size]}
              transition-all duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)]
            `}
            style={{
              background: 'rgba(10,16,24,0.65)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              boxShadow: '0 12px 40px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.05)',
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget;
              el.style.borderColor = 'rgba(34,211,238,0.35)';
              el.style.boxShadow = '0 0 30px rgba(34,211,238,0.12), 0 12px 40px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.08)';
              el.style.transform = 'translateY(-4px) scale(1.02)';
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget;
              el.style.borderColor = '';
              el.style.boxShadow = '0 12px 40px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.05)';
              el.style.transform = '';
            }}
          >
            {/* Subtle glass reflection shimmer on hover */}
            <div
              className="absolute inset-0 rounded-[18px] opacity-0 group-hover:opacity-100 transition-opacity duration-[650ms] pointer-events-none"
              style={{
                background: 'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, transparent 50%, rgba(34,211,238,0.02) 100%)',
              }}
            />
            <div className={`opacity-75 group-hover:opacity-100 transition-opacity duration-[650ms] relative z-[1] ${logoScale[size]}`}>
              <SponsorLogo name={s.name} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Section — identical structure, enterprise polish ──

export default function SponsorsMarquee() {
  const { ref, isVisible } = useScrollReveal(0.1);
  const containerRef = useRef<HTMLDivElement>(null);

  // Subtle mouse parallax
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const springX = useSpring(mx, { stiffness: 80, damping: 30, mass: 0.5 });
  const springY = useSpring(my, { stiffness: 80, damping: 30, mass: 0.5 });

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    mx.set(x * 3);
    my.set(y * 2);
  }, [mx, my]);

  const handleMouseLeave = useCallback(() => {
    mx.set(0);
    my.set(0);
  }, [mx, my]);

  const gold = sponsors.filter((s) => s.tier === 'gold');
  const silver = sponsors.filter((s) => s.tier === 'silver');
  const bronze = sponsors.filter((s) => s.tier === 'bronze');
  const partners = sponsors.filter((s) => s.tier === 'partner');

  const tiers = [
    { label: 'Gold Sponsors', items: gold, size: 'lg' as const },
    { label: 'Silver Sponsors', items: silver, size: 'base' as const },
    { label: 'Bronze Sponsors', items: bronze, size: 'sm' as const },
    { label: 'Partners', items: partners, size: 'xs' as const },
  ];

  return (
    <section
      id="sponsors"
      className="relative px-4 overflow-hidden"
      style={{ paddingTop: '8rem', paddingBottom: '11rem', background: '#050608' }}
      ref={ref}
    >
      {/* ── Ambient aurora — nearly invisible luxury atmosphere ── */}
      <div
        className="pointer-events-none absolute left-0 right-0 bottom-0 z-0"
        style={{ top: '-10%', height: '160%', opacity: 0.05, filter: 'blur(250px) saturate(0.4)' }}
      >
        <LightPillar
          topColor="#22D3EE"
          bottomColor="#67E8F9"
          intensity={0.08}
          rotationSpeed={0.15}
          glowAmount={0.001}
          pillarWidth={5.3}
          pillarHeight={0.6}
          noiseIntensity={0}
          pillarRotation={90}
          interactive={false}
          mixBlendMode="screen"
          quality="low"
        />
      </div>

      <div className="section-divider max-w-[90rem] mx-auto mb-20 relative z-10" />

      <motion.div
        ref={containerRef}
        className="max-w-[90rem] mx-auto relative z-10"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ x: springX, y: springY }}
      >
        {/* ── Subtitle ── */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9, ease: EASE }}
          className="text-center mb-5"
          style={{
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.35em',
            color: '#67E8F9',
            opacity: 0.9,
            textTransform: 'uppercase',
            fontFamily: 'var(--font-geist, "Inter", system-ui, sans-serif)',
            textRendering: 'optimizeLegibility',
          }}
        >
          Trusted By The Best
        </motion.p>

        {/* ── Heading ── */}
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9, delay: 0.08, ease: EASE }}
          className="gradient-text text-center mb-18"
          style={{
            fontWeight: 900,
            letterSpacing: '-0.05em',
            fontSize: 'clamp(2rem, 4.5vw, 3.05rem)',
            lineHeight: 1.05,
            color: '#F8FAFC',
            fontFamily: 'var(--font-geist, var(--font-sora, "Sora"), system-ui, sans-serif)',
            textRendering: 'optimizeLegibility',
          }}
        >
          Our Sponsors & Partners
        </motion.h2>

        {/* ── Tier rows ── */}
        {tiers.map((tier, i) => (
          <motion.div
            key={tier.label}
            initial={{ opacity: 0, y: 20 }}
            animate={isVisible ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.9, delay: 0.24 + i * 0.08, ease: EASE }}
          >
            {/* Category title with cyan divider */}
            <div className="flex flex-col items-center mb-7">
              <p
                className="uppercase"
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.30em',
                  color: 'rgba(103,232,249,0.85)',
                  fontFamily: 'var(--font-geist, "Inter", system-ui, sans-serif)',
                  textRendering: 'optimizeLegibility',
                }}
              >
                {tier.label}
              </p>
              <div
                className="mt-2"
                style={{
                  width: '24px',
                  height: '1px',
                  background: 'rgba(103,232,249,0.4)',
                }}
              />
            </div>
            <MarqueeRow
              tierSponsors={tier.items}
              direction={i % 2 === 0 ? 'normal' : 'reverse'}
              size={tier.size}
            />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}