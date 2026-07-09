'use client';

import { motion } from 'framer-motion';
import { sponsors } from '@/lib/data';
import { useScrollReveal } from '@/hooks/use-animations';
import { SponsorLogo } from './SponsorLogos';
import dynamic from 'next/dynamic';

const LightPillar = dynamic(() => import('@/components/ui/LightPillar'), {
  ssr: false,
});

const EASE = [0.22, 1, 0.36, 1] as const;

// ── Marquee Row — same structure as original, polished cards ──

function MarqueeRow({ tierSponsors, direction = 'normal', size = 'base' }: {
  tierSponsors: typeof sponsors;
  direction?: 'normal' | 'reverse';
  size?: 'lg' | 'base' | 'sm';
}) {
  const doubled = [...tierSponsors, ...tierSponsors];

  // Gold 12% larger, Bronze/Partners smaller
  const sizeStyles: Record<string, string> = {
    lg: 'px-10 py-6',   // Gold — premium size
    base: 'px-8 py-5',  // Silver
    sm: 'px-6 py-4',    // Bronze / Partners
  };

  const logoScale: Record<string, string> = {
    lg: 'scale-110',
    base: 'scale-100',
    sm: 'scale-90',
  };

  return (
    <div className="overflow-hidden mb-7 [contain:layout_style]">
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
              rounded-[18px] whitespace-nowrap select-none
              ${sizeStyles[size]}
              bg-[rgba(255,255,255,0.02)]
              border border-[rgba(255,255,255,0.05)]
              backdrop-blur-[20px]
              transition-all duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)]
              hover:border-[rgba(34,211,238,0.35)]
              hover:shadow-[0_0_30px_rgba(34,211,238,0.12)]
              hover:-translate-y-1 hover:scale-[1.02]
            `}
          >
            <div className={`opacity-75 group-hover:opacity-100 transition-opacity duration-[650ms] ${logoScale[size]}`}>
              <SponsorLogo name={s.name} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Section — original structure, premium polish ───────

export default function SponsorsMarquee() {
  const { ref, isVisible } = useScrollReveal(0.1);

  const gold = sponsors.filter((s) => s.tier === 'gold');
  const silver = sponsors.filter((s) => s.tier === 'silver');
  const bronze = sponsors.filter((s) => s.tier === 'bronze');
  const partners = sponsors.filter((s) => s.tier === 'partner');

  const tiers = [
    { label: 'Gold Sponsors', items: gold, size: 'lg' as const },
    { label: 'Silver Sponsors', items: silver, size: 'base' as const },
    { label: 'Bronze Sponsors', items: bronze, size: 'sm' as const },
    { label: 'Partners', items: partners, size: 'sm' as const },
  ];

  return (
    <section id="sponsors" className="relative px-4 overflow-hidden" style={{ paddingTop: '8rem', paddingBottom: '10rem', background: '#050608' }} ref={ref}>
      {/* ── Ambient aurora — almost invisible ── */}
      <div
        className="pointer-events-none absolute left-0 right-0 bottom-0 z-0"
        style={{ top: '-10%', height: '160%', opacity: 0.08, filter: 'blur(60px) saturate(0.5)' }}
      >
        <LightPillar
          topColor="#22D3EE"
          bottomColor="#67E8F9"
          intensity={0.11}
          rotationSpeed={0.3}
          glowAmount={0.002}
          pillarWidth={5.3}
          pillarHeight={0.6}
          noiseIntensity={0}
          pillarRotation={90}
          interactive={false}
          mixBlendMode="screen"
          quality="low"
        />
      </div>

      <div className="section-divider max-w-7xl mx-auto mb-40 relative z-10" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* ── Heading block ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9, ease: EASE }}
          className="text-center mb-28"
        >
          <p
            className="mb-5"
            style={{
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.35em',
              color: '#67E8F9',
              opacity: 0.9,
              textTransform: 'uppercase',
              fontFamily: 'var(--font-inter, "Inter", system-ui, sans-serif)',
              textRendering: 'optimizeLegibility',
            }}
          >
            Trusted By The Best
          </p>
          <h2
            className="gradient-text"
            style={{
              fontWeight: 900,
              letterSpacing: '-0.04em',
              fontSize: 'clamp(2.2rem, 5vw, 3.4rem)',
              lineHeight: 1.0,
              fontFamily: 'var(--font-sora, "Sora", system-ui, sans-serif)',
              textRendering: 'optimizeLegibility',
            }}
          >
            Our Sponsors & Partners
          </h2>
        </motion.div>

        {/* ── Tier rows ── */}
        {tiers.map((tier, i) => (
          <motion.div
            key={tier.label}
            initial={{ opacity: 0, y: 24 }}
            animate={isVisible ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.9, delay: 0.2 + i * 0.08, ease: EASE }}
          >
            <p
              className="text-center mb-7 uppercase"
              style={{
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.22em',
                color: '#94A3B8',
                fontFamily: 'var(--font-inter, "Inter", system-ui, sans-serif)',
                textRendering: 'optimizeLegibility',
              }}
            >
              {tier.label}
            </p>
            <MarqueeRow
              tierSponsors={tier.items}
              direction={i % 2 === 0 ? 'normal' : 'reverse'}
              size={tier.size}
            />
          </motion.div>
        ))}
      </div>
    </section>
  );
}