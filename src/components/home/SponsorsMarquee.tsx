'use client';

import { motion } from 'framer-motion';
import { sponsors } from '@/lib/data';
import { useScrollReveal } from '@/hooks/use-animations';
import dynamic from 'next/dynamic';

const LightPillar = dynamic(() => import('@/components/ui/LightPillar'), {
  ssr: false,
});

// ── Premium easing ─────────────────────────────────────────
const EASE = [0.22, 1, 0.36, 1] as const;

// ── Sponsor Logo Card ──────────────────────────────────────
function SponsorCard({ name, index }: { name: string; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.9,
        delay: index * 0.08,
        ease: EASE,
      }}
      className="shrink-0 select-none"
    >
      <div
        className="
          group relative flex items-center justify-center
          px-8 py-5 min-w-[200px]
          rounded-[18px]
          bg-[#0A1118]/80
          border border-white/[0.08]
          backdrop-blur-[18px]
          transition-all duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]
          hover:border-[rgba(34,211,238,0.45)]
          hover:shadow-[0_8px_32px_rgba(34,211,238,0.18)]
          hover:-translate-y-1
          cursor-default
        "
      >
        {/* Inner subtle gradient on hover */}
        <div className="absolute inset-0 rounded-[18px] bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-[600ms]" />
        <span
          className="
            relative z-10 text-[15px] font-semibold tracking-[-0.01em]
            text-white/75 whitespace-nowrap
            transition-all duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]
            group-hover:text-white group-hover:scale-[1.03]
            [text-rendering:optimizeLegibility]
          "
          style={{ fontFamily: 'var(--font-inter, "Inter", system-ui, sans-serif)' }}
        >
          {name}
        </span>
      </div>
    </motion.div>
  );
}

// ── Tier Row with marquee ──────────────────────────────────
function TierRow({ label, items, direction, rowIndex }: {
  label: string;
  items: typeof sponsors;
  direction: 'normal' | 'reverse';
  rowIndex: number;
}) {
  const doubled = [...items, ...items];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.9,
        delay: 0.3 + rowIndex * 0.12,
        ease: EASE,
      }}
    >
      {/* Tier label */}
      <p
        className="
          text-center mb-7
          text-[11px] font-semibold uppercase
          tracking-[0.28em]
          text-[#7DD3FC]
          [text-rendering:optimizeLegibility]
        "
        style={{ fontFamily: 'var(--font-inter, "Inter", system-ui, sans-serif)' }}
      >
        {label}
      </p>

      {/* Marquee track */}
      <div className="overflow-hidden mb-14 [contain:layout_style]">
        <div
          className="flex gap-4 w-max [backface-visibility:hidden]"
          style={{
            animation: `marquee ${items.length * 5}s linear infinite`,
            animationDirection: direction,
            willChange: 'transform',
          }}
        >
          {doubled.map((s, i) => (
            <SponsorCard key={`${s.id}-${i}`} name={s.name} index={i} />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ── Main Section ───────────────────────────────────────────
export default function SponsorsMarquee() {
  const { ref, isVisible } = useScrollReveal(0.05);

  const gold = sponsors.filter((s) => s.tier === 'gold');
  const silver = sponsors.filter((s) => s.tier === 'silver');
  const bronze = sponsors.filter((s) => s.tier === 'bronze');
  const partners = sponsors.filter((s) => s.tier === 'partner');

  const tiers = [
    { label: 'Gold Sponsors', items: gold, direction: 'normal' as const },
    { label: 'Silver Sponsors', items: silver, direction: 'reverse' as const },
    { label: 'Bronze Sponsors', items: bronze, direction: 'normal' as const },
    { label: 'Partners', items: partners, direction: 'reverse' as const },
  ];

  return (
    <section
      id="sponsors"
      className="relative py-44 px-4 overflow-hidden"
      style={{ background: '#040608' }}
      ref={ref}
    >
      {/* ── Ambient cyan aurora — subtle, elegant ── */}
      <div
        className="pointer-events-none absolute left-0 right-0 bottom-0 z-0"
        style={{
          top: '-10%',
          height: '160%',
          opacity: 0.18,
          filter: 'blur(40px) saturate(0.6)',
        }}
      >
        <LightPillar
          topColor="#22D3EE"
          bottomColor="#67E8F9"
          intensity={0.44}
          rotationSpeed={0.5}
          glowAmount={0.003}
          pillarWidth={5.3}
          pillarHeight={0.6}
          noiseIntensity={0}
          pillarRotation={90}
          interactive={false}
          mixBlendMode="screen"
          quality="low"
        />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-5xl mx-auto">
        {/* ── Section divider ── */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0 }}
          animate={isVisible ? { opacity: 1, scaleX: 1 } : {}}
          transition={{ duration: 1.2, ease: EASE }}
          className="mx-auto mb-36 h-px w-24 bg-gradient-to-r from-transparent via-[#22D3EE]/40 to-transparent"
        />

        {/* ── Heading block ── */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9, ease: EASE }}
          className="text-center mb-28"
        >
          {/* Small label */}
          <p
            className="
              mb-5
              text-[11px] font-semibold uppercase
              tracking-[0.28em]
              text-[#7DD3FC]
              [text-rendering:optimizeLegibility]
            "
            style={{ fontFamily: 'var(--font-inter, "Inter", system-ui, sans-serif)' }}
          >
            Trusted By The Best
          </p>

          {/* Main heading */}
          <h2
            className="
              text-[2.75rem] sm:text-6xl md:text-7xl
              font-extrabold
              tracking-[-0.03em]
              leading-[1.0]
              text-[#F8FAFC]
              [text-rendering:optimizeLegibility]
            "
            style={{ fontFamily: 'var(--font-sora, "Sora", system-ui, sans-serif)' }}
          >
            Our Sponsors & Partners
          </h2>
        </motion.div>

        {/* ── Tier rows ── */}
        {tiers.map((tier, i) => (
          <TierRow
            key={tier.label}
            label={tier.label}
            items={tier.items}
            direction={tier.direction}
            rowIndex={i}
          />
        ))}
      </div>
    </section>
  );
}