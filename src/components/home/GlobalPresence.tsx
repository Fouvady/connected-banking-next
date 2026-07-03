'use client';

import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { MapPin } from 'lucide-react';
import { regions } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import { useScrollReveal } from '@/hooks/use-animations';

const World = dynamic(
  () => import('@/components/ui/globe').then((m) => m.World),
  { ssr: false }
);

// ── Globe Configuration ─────────────────────
const globeConfig = {
  pointSize: 0.06,
  globeColor: '#062056',
  showAtmosphere: true,
  atmosphereColor: '#FFFFFF',
  atmosphereAltitude: 0.1,
  ambientLight: '#38bdf8',
  autoRotate: true,
  autoRotateSpeed: 0.5,
  initialPosition: { lat: 20, lng: 30 } as { lat: number; lng: number },
};

// ── Arc Data connecting 8 CBS regions ───────
const colors = ['#06b6d4', '#3b82f6', '#8b5cf6', '#06b6d4', '#3b82f6', '#8b5cf6', '#06b6d4', '#3b82f6'];

const cbsArcs = [
  // Cairo hub connections
  { order: 1, startLat: 30.0444, startLng: 31.2357, endLat: -1.2921, endLng: 36.8219, arcAlt: 0.3, color: colors[0] },
  { order: 1, startLat: 30.0444, startLng: 31.2357, endLat: 9.0222, endLng: 38.7469, arcAlt: 0.2, color: colors[1] },
  { order: 2, startLat: 30.0444, startLng: 31.2357, endLat: 5.6037, endLng: -0.1870, arcAlt: 0.5, color: colors[2] },
  { order: 2, startLat: 30.0444, startLng: 31.2357, endLat: -26.2041, endLng: 28.0473, arcAlt: 0.6, color: colors[3] },
  { order: 3, startLat: 30.0444, startLng: 31.2357, endLat: 23.5880, endLng: 58.3829, arcAlt: 0.3, color: colors[4] },
  { order: 3, startLat: 30.0444, startLng: 31.2357, endLat: 24.7136, endLng: 46.6753, arcAlt: 0.25, color: colors[5] },
  { order: 4, startLat: 30.0444, startLng: 31.2357, endLat: 41.0082, endLng: 28.9784, arcAlt: 0.2, color: colors[6] },
  // East Africa connections
  { order: 4, startLat: -1.2921, startLng: 36.8219, endLat: 9.0222, endLng: 38.7469, arcAlt: 0.1, color: colors[7] },
  { order: 5, startLat: -1.2921, startLng: 36.8219, endLat: -26.2041, endLng: 28.0473, arcAlt: 0.5, color: colors[0] },
  { order: 5, startLat: -1.2921, startLng: 36.8219, endLat: 5.6037, endLng: -0.1870, arcAlt: 0.4, color: colors[1] },
  // Middle East connections
  { order: 6, startLat: 24.7136, startLng: 46.6753, endLat: 23.5880, endLng: 58.3829, arcAlt: 0.15, color: colors[2] },
  { order: 6, startLat: 24.7136, startLng: 46.6753, endLat: 41.0082, endLng: 28.9784, arcAlt: 0.3, color: colors[3] },
  { order: 7, startLat: 23.5880, startLng: 58.3829, endLat: 41.0082, endLng: 28.9784, arcAlt: 0.4, color: colors[4] },
  // West Africa connection
  { order: 7, startLat: 5.6037, startLng: -0.1870, endLat: 30.0444, endLng: 31.2357, arcAlt: 0.5, color: colors[5] },
  // Southern Africa to East Africa
  { order: 8, startLat: -26.2041, startLng: 28.0473, endLat: 9.0222, endLng: 38.7469, arcAlt: 0.5, color: colors[6] },
  // Istanbul to Accra
  { order: 8, startLat: 41.0082, startLng: 28.9784, endLat: 5.6037, endLng: -0.1870, arcAlt: 0.6, color: colors[7] },
  // Muscat to Nairobi
  { order: 9, startLat: 23.5880, startLng: 58.3829, endLat: -1.2921, endLng: 36.8219, arcAlt: 0.5, color: colors[0] },
  // Riyadh to Addis Ababa
  { order: 9, startLat: 24.7136, startLng: 46.6753, endLat: 9.0222, endLng: 38.7469, arcAlt: 0.3, color: colors[1] },
  // Johannesburg to Accra
  { order: 10, startLat: -26.2041, startLng: 28.0473, endLat: 5.6037, endLng: -0.1870, arcAlt: 0.6, color: colors[2] },
  // Riyadh to Cairo (return)
  { order: 10, startLat: 24.7136, startLng: 46.6753, endLat: 30.0444, endLng: 31.2357, arcAlt: 0.2, color: colors[3] },
];

export default function GlobalPresence() {
  const navigate = useNavigation((s) => s.navigate);
  const { ref, isVisible } = useScrollReveal(0.1);

  return (
    <section id="regions" className="relative w-full overflow-hidden" ref={ref}>
      {/* ── Globe Section ────────────────── */}
      <div className="relative w-full h-[500px] sm:h-[600px] md:h-[700px] lg:h-[800px]">
        {/* Title overlay */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="absolute top-8 left-0 right-0 z-20 text-center pointer-events-none"
        >
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-3">
            Where We Connect
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extralight gradient-text mb-4">
            Global Presence
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-xl mx-auto px-4">
            Across 8 strategic markets spanning Africa and the Middle East
          </p>
        </motion.div>

        {/* Globe canvas */}
        <div className="absolute inset-0 z-10">
          <World data={cbsArcs} globeConfig={globeConfig} />
        </div>

        {/* Bottom fade to blend into cards */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent z-20 pointer-events-none" />
      </div>

      {/* ── Region Cards ─────────────────── */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 pb-32 -mt-12">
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