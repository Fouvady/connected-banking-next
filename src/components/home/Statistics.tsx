'use client';

import { motion } from 'framer-motion';
import { stats } from '@/lib/data';
import { useCountUp } from '@/hooks/use-animations';
import { useScrollReveal } from '@/hooks/use-animations';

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
    <section className="relative py-32 px-4" ref={ref}>
      <div className="section-divider max-w-7xl mx-auto mb-32" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-950/5 to-transparent pointer-events-none" />
      <div className="relative max-w-7xl mx-auto">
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