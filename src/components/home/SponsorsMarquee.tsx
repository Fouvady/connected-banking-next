'use client';

import { motion } from 'framer-motion';
import { sponsors } from '@/lib/data';
import { useScrollReveal } from '@/hooks/use-animations';
import dynamic from 'next/dynamic';

const LightPillar = dynamic(() => import('@/components/ui/LightPillar'), {
  ssr: false,
});

function MarqueeRow({ tierSponsors, direction = 'normal', size = 'base' }: {
  tierSponsors: typeof sponsors;
  direction?: 'normal' | 'reverse';
  size?: 'lg' | 'base' | 'sm';
}) {
  const doubled = [...tierSponsors, ...tierSponsors];
  const sizeClasses = {
    lg: 'px-8 py-5 text-xl font-medium',
    base: 'px-6 py-4 text-base',
    sm: 'px-5 py-3 text-sm',
  };

  return (
    <div className="overflow-hidden mb-6 [contain:layout_style]">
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
            className={`glass rounded-xl ${sizeClasses[size]} whitespace-nowrap text-foreground/90 hover:text-foreground transition-colors duration-300 select-none border border-white/[0.08] hover:border-[#6EE7FF]/30`}
          >
            {s.name}
          </div>
        ))}
      </div>
    </div>
  );
}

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
    <section id="sponsors" className="relative py-32 px-4" ref={ref}>
      {/* Light Pillar background — shifted down, extended from bottom */}
      <div className="pointer-events-none absolute left-0 right-0 bottom-0 z-0" style={{ top: '-10%', height: '160%' }}>
        <LightPillar
          topColor="#6EE7FF"
          bottomColor="#8FDFFF"
          intensity={1.1}
          rotationSpeed={2}
          glowAmount={0.005}
          pillarWidth={5.3}
          pillarHeight={0.6}
          noiseIntensity={0}
          pillarRotation={90}
          interactive={false}
          mixBlendMode="normal"
          quality="medium"
        />
      </div>

      <div className="section-divider max-w-7xl mx-auto mb-32 relative z-10" />
      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
          animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-20"
        >
          <p className="section-label mb-4">
            Trusted By The Best
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-[-0.04em] gradient-text mb-6">
            Our Sponsors & Partners
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, filter: 'blur(10px)' }}
          animate={isVisible ? { opacity: 1, filter: 'blur(0px)' } : {}}
          transition={{ duration: 1, delay: 0.3 }}
          className="space-y-8"
        >
          {tiers.map((tier, i) => (
            <div key={tier.label}>
              <p className="text-sm uppercase tracking-[0.2em] text-[#6EE7FF]/80 mb-4 text-center font-medium">
                {tier.label}
              </p>
              <MarqueeRow
                tierSponsors={tier.items}
                direction={i % 2 === 0 ? 'normal' : 'reverse'}
                size={tier.size}
              />
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}