'use client';

import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import { regions } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import { useScrollReveal } from '@/hooks/use-animations';

export default function GlobalPresence() {
  const navigate = useNavigation((s) => s.navigate);
  const { ref, isVisible } = useScrollReveal(0.1);

  return (
    <section className="relative py-32 px-4" ref={ref}>
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-20"
        >
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
            Where We Connect
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-extralight gradient-text mb-6">
            Global Presence
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Across 8 strategic markets spanning Africa and the Middle East
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {regions.map((region, i) => (
            <motion.div
              key={region.id}
              initial={{ opacity: 0, y: 30 }}
              animate={isVisible ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              whileHover={{ y: -8 }}
              onClick={() => navigate(region.slug)}
              className="group relative glass rounded-2xl p-6 md:p-8 cursor-pointer overflow-hidden transition-all duration-500 hover:border-foreground/15"
            >
              {/* Hover glow */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/0 to-blue-500/0 group-hover:from-blue-500/5 group-hover:to-transparent transition-all duration-500 rounded-2xl" />

              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-4">
                  <MapPin className="w-4 h-4 text-blue-400/70" />
                  <span className="text-xs uppercase tracking-widest text-muted-foreground">
                    {region.city}
                  </span>
                </div>
                <h3 className="text-2xl md:text-3xl font-light text-foreground mb-3">
                  {region.name}
                </h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                  {region.tagline}
                </p>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <span>{region.pastEvents} Events</span>
                  <span>·</span>
                  <span>{region.totalDelegates.toLocaleString()} Delegates</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}