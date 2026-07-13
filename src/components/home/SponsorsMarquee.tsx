'use client';

import { motion } from 'framer-motion';
import { sponsors } from '@/lib/data';
import { useScrollReveal } from '@/hooks/use-animations';
import { SponsorLogo } from './SponsorLogos';

const EASE = [0.22, 1, 0.36, 1] as const;

// ── Marquee Row ──
function MarqueeRow({
  items,
  tier,
  direction = 'normal',
  speed = 30,
}: {
  items: typeof sponsors;
  tier: string;
  direction?: 'normal' | 'reverse';
  speed?: number;
}) {
  // Triple the items so the loop never visibly ends
  const tripled = [...items, ...items, ...items];

  return (
    <div className="overflow-hidden [contain:layout_style]">
      <div
        className="flex gap-3 w-max [backface-visibility:hidden]"
        style={{
          animation: `marquee ${speed}s linear infinite`,
          animationDirection: direction,
          willChange: 'transform',
        }}
      >
        {tripled.map((s, i) => (
          <div
            key={`${s.id}-${i}`}
            className="group shrink-0 flex items-center rounded-xl px-5 py-3 whitespace-nowrap select-none relative"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.07)',
              boxShadow: '0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)',
              transition: 'all 500ms cubic-bezier(0.22,1,0.36,1)',
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget;
              el.style.borderColor = 'rgba(34,211,238,0.3)';
              el.style.boxShadow = '0 0 20px rgba(34,211,238,0.08), 0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.06)';
              el.style.transform = 'translateY(-2px) scale(1.02)';
              el.style.background = 'rgba(255,255,255,0.07)';
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget;
              el.style.borderColor = 'rgba(255,255,255,0.07)';
              el.style.boxShadow = '0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)';
              el.style.transform = '';
              el.style.background = 'rgba(255,255,255,0.04)';
            }}
          >
            <SponsorLogo name={s.name} domain={s.domain} tier={tier} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Section ──
export default function SponsorsMarquee() {
  const { ref, isVisible } = useScrollReveal(0.05);

  const gold = sponsors.filter((s) => s.tier === 'gold');
  const silver = sponsors.filter((s) => s.tier === 'silver');
  const bronze = sponsors.filter((s) => s.tier === 'bronze');
  const partners = sponsors.filter((s) => s.tier === 'partner');

  const tiers = [
    { label: 'Gold Sponsors', key: 'gold', items: gold, speed: 120, direction: 'normal' as const },
    { label: 'Silver Sponsors', key: 'silver', items: silver, speed: 140, direction: 'reverse' as const },
    { label: 'Bronze Sponsors', key: 'bronze', items: bronze, speed: 160, direction: 'normal' as const },
    { label: 'Partners', key: 'partner', items: partners, speed: 180, direction: 'reverse' as const },
  ];

  return (
    <section
      id="sponsors"
      ref={ref}
      style={{ paddingTop: '6rem', paddingBottom: '8rem', background: '#000000' }}
      className="relative overflow-hidden"
    >
      <div className="section-divider max-w-[90rem] mx-auto mb-16 relative z-10" />

      <div className="max-w-[90rem] mx-auto relative z-10">
        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, ease: EASE }}
          className="text-center mb-4"
          style={{
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.35em',
            color: '#67E8F9',
            opacity: 0.9,
            textTransform: 'uppercase',
            fontFamily: 'var(--font-geist, "Inter", system-ui, sans-serif)',
          }}
        >
          Trusted By The Best
        </motion.p>

        {/* Heading */}
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
          className="gradient-text text-center mb-14"
          style={{
            fontWeight: 900,
            letterSpacing: '-0.05em',
            fontSize: 'clamp(2rem, 4.5vw, 3rem)',
            lineHeight: 1.05,
            color: '#F8FAFC',
            fontFamily: 'var(--font-geist, var(--font-sora, "Sora"), system-ui, sans-serif)',
          }}
        >
          Our Sponsors & Partners
        </motion.h2>

        {/* Tier rows */}
        {tiers.map((tier, i) => (
          <motion.div
            key={tier.label}
            initial={{ opacity: 0, y: 16 }}
            animate={isVisible ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.2 + i * 0.08, ease: EASE }}
            className="mb-8"
          >
            <div className="flex flex-col items-center mb-5">
              <p
                className="uppercase"
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.30em',
                  color: 'rgba(103,232,249,0.85)',
                  fontFamily: 'var(--font-geist, "Inter", system-ui, sans-serif)',
                }}
              >
                {tier.label}
              </p>
              <div
                className="mt-2"
                style={{ width: '24px', height: '1px', background: 'rgba(103,232,249,0.4)' }}
              />
            </div>
            <MarqueeRow
              items={tier.items}
              tier={tier.key}
              direction={tier.direction}
              speed={tier.speed}
            />
          </motion.div>
        ))}
      </div>
    </section>
  );
}