'use client';

import { motion } from 'framer-motion';
import { Globe, MapPin, Users, Calendar, ArrowRight } from 'lucide-react';
import { useNavigation } from '@/store/navigation';
import { GradientButton } from '@/components/ui/gradient-button';
import { GlowOrbs } from '@/components/ui/glow-orbs';
import { regions } from '@/lib/data';
import type { RegionSlug } from '@/types';

export default function RegionsPage() {
  const { navigate } = useNavigation();

  const totalDelegates = regions.reduce((sum, r) => sum + r.totalDelegates, 0);
  const totalPastEvents = regions.reduce((sum, r) => sum + r.pastEvents, 0);

  return (
    <div className="min-h-screen">
      {/* ─── Hero ─── */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden bg-black">
        <GlowOrbs />
        <div className="absolute inset-0 z-[2] pointer-events-none" style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(0,0,0,0.45) 0%, transparent 70%)' }} />
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-5xl mx-auto text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-muted-foreground mb-8"
          >
            <Globe className="w-4 h-4 text-[#6EE7FF]" />
            <span>8 Regions Across Africa &amp; The Middle East</span>
          </motion.div>
          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl illuminated-hero-text mb-6">
            Our Regions
          </h1>
          <p className="text-lg sm:text-xl text-white/60 max-w-3xl mx-auto leading-relaxed">
            From Cairo to Istanbul, we bring world-class banking summits to the
            world&apos;s most dynamic financial markets.
          </p>
        </motion.div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Aggregate Stats ─── */}
      <section className="py-12 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: '8', label: 'Regions' },
            { value: `${totalPastEvents}+`, label: 'Past Events' },
            { value: `${totalDelegates.toLocaleString()}+`, label: 'Total Delegates' },
            { value: '80+', label: 'Countries Represented' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="text-center"
            >
              <div className="text-3xl sm:text-4xl font-bold gradient-text-accent">{stat.value}</div>
              <div className="text-muted-foreground/70 text-sm mt-1">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Region Cards Grid ─── */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold illuminated-section-heading mb-4">Explore Each Market</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Click on any region to discover its unique banking landscape and upcoming events.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6">
            {regions.map((region, i) => (
              <motion.div
                key={region.id}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: i * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="group relative rounded-2xl overflow-hidden cursor-pointer"
                style={{ minHeight: '420px' }}
                onClick={() => navigate(region.slug as RegionSlug)}
              >
                <div className="absolute inset-0">
                  <img
                    src={region.heroImage}
                    alt={region.name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-black/20" />
                </div>

                <div className="relative z-10 h-full flex flex-col justify-end p-6">
                  <div className="flex gap-4 mb-4">
                    <div className="flex items-center gap-1.5 text-xs text-white/50">
                      <Calendar className="w-3.5 h-3.5 text-blue-400" />
                      <span>{region.pastEvents} events</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-white/50">
                      <Users className="w-3.5 h-3.5 text-blue-400" />
                      <span>{region.totalDelegates.toLocaleString()} delegates</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-white/40 text-sm mb-2">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{region.city}, {region.country}</span>
                  </div>

                  <h3 className="text-2xl font-bold text-white mb-2">{region.name}</h3>
                  <p className="text-blue-400 text-sm font-medium mb-3">{region.tagline}</p>

                  <motion.div
                    className="flex items-center gap-2 text-sm text-white/60 group-hover:text-blue-400 transition-colors duration-300"
                    whileHover={{ x: 4 }}
                  >
                    <span>Explore</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── CTA ─── */}
      <section className="py-20 px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7 }}
          className="max-w-3xl mx-auto text-center"
        >
          <h2 className="text-3xl sm:text-4xl font-bold illuminated-section-heading mb-4">Can&apos;t Decide?</h2>
          <p className="text-muted-foreground mb-8 text-lg">
            Many of our delegates attend multiple events. Contact our team for
            personalized recommendations based on your goals.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <GradientButton
              variant="variant"
              onClick={() => navigate('contact')}
              className="inline-flex items-center justify-center gap-2 px-8 py-4"
            >
              Contact Us
            </GradientButton>
            <GradientButton
              onClick={() => navigate('register')}
              className="inline-flex items-center justify-center gap-2 px-8 py-4"
            >
              Register Now
              <ArrowRight className="w-5 h-5" />
            </GradientButton>
          </div>
        </motion.div>
      </section>
    </div>
  );
}