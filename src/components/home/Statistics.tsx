'use client';

import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { stats } from '@/lib/data';
import { useCountUp } from '@/hooks/use-animations';
import { useScrollReveal } from '@/hooks/use-animations';

const MagicRings = dynamic(
  () => import('@/components/ui/MagicRings'),
  { ssr: false }
);

function StatItem({ stat, index }: { stat: typeof stats[0]; index: number }) {
  const { count, ref } = useCountUp(stat.value, 2500);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, delay: index * 0.1 }}
      className="text-center py-8"
    >
      <div className="text-5xl md:text-6xl lg:text-7xl font-extralight text-foreground mb-3">
        {count}
        <span className="gradient-text-accent">{stat.suffix}</span>
      </div>
      <p className="text-xs md:text-sm uppercase tracking-[0.25em] text-muted-foreground">
        {stat.label}
      </p>
    </motion.div>
  );
}

export default function Statistics() {
  const { ref, isVisible } = useScrollReveal(0.1);

  return (
    <section className="relative py-32 px-4 overflow-hidden" ref={ref}>
      {/* MagicRings background effect */}
      <div className="absolute inset-0 z-0">
        <MagicRings
          color="#c19fe1"
          colorTwo="#719fe7"
          ringCount={10}
          speed={1.4}
          attenuation={10}
          lineThickness={2}
          baseRadius={0.35}
          radiusStep={0.1}
          scaleRate={0.1}
          opacity={0.35}
          blur={1}
          noiseAmount={0.1}
          rotation={0}
          ringGap={1.5}
          fadeIn={0.7}
          fadeOut={0.5}
          followMouse
          mouseInfluence={0.2}
          hoverScale={1.2}
          parallax={0.05}
          clickBurst
        />
      </div>

      {/* Radial vignette overlay to focus the center */}
      <div className="absolute inset-0 z-[1] pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_30%,hsl(var(--background))_75%)]" />

      <div className="section-divider max-w-7xl mx-auto mb-32 relative z-10 pointer-events-none" />

      <div className="relative z-10 max-w-5xl mx-auto pointer-events-none">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
            Our Impact
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-extralight gradient-text">
            By The Numbers
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-8">
          {stats.map((stat, i) => (
            <StatItem key={stat.label} stat={stat} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}