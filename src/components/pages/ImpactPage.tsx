'use client';

import { motion } from 'framer-motion';
import { ArrowRight, Globe, Users, Award, TrendingUp, Calendar, Handshake } from 'lucide-react';
import { useNavigation } from '@/store/navigation';
import { useShaderBackground } from '@/hooks/use-shader-background';
import { useCountUp } from '@/hooks/use-animations';
import { stats, regions } from '@/lib/data';

// ── Stat icons mapping ──
const statIcons = [Globe, Users, Calendar, Award, Handshake, TrendingUp];

// ── Animated stat card ──
function StatCard({ stat, index }: { stat: typeof stats[0]; index: number }) {
  const { count, ref } = useCountUp(stat.value, 2800);
  const Icon = statIcons[index % statIcons.length];

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.7,
        delay: 0.6 + index * 0.1,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative"
    >
      <div className="relative px-6 py-8 rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/[0.08] hover:border-white/[0.15] transition-all duration-500 hover:bg-white/[0.06]">
        {/* Glow effect */}
        <div className="absolute -inset-px rounded-2xl bg-gradient-to-b from-white/[0.08] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10" />

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400/20 to-orange-500/20 flex items-center justify-center">
            <Icon className="w-5 h-5 text-amber-300" />
          </div>
          <span className="text-xs uppercase tracking-[0.2em] text-white/40 font-medium">
            {stat.label}
          </span>
        </div>

        <div className="text-5xl md:text-6xl lg:text-7xl font-extralight text-white mb-2 tabular-nums">
          {count}
          <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-red-400 bg-clip-text text-transparent">
            {stat.suffix}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

// ── Region highlight row ──
function RegionHighlights() {
  const totalDelegates = regions.reduce((sum, r) => sum + r.totalDelegates, 0);
  const totalPastEvents = regions.reduce((sum, r) => sum + r.pastEvents, 0);
  const nextEvent = [...regions].sort(
    (a, b) => new Date(a.upcomingEvent?.date || '2099').getTime() - new Date(b.upcomingEvent?.date || '2099').getTime()
  )[0];

  const highlights = [
    {
      value: `${regions.length} Regions`,
      desc: 'Spanning Africa & the Middle East',
      icon: Globe,
    },
    {
      value: `${totalDelegates.toLocaleString()}+`,
      desc: 'Total delegates across all events',
      icon: Users,
    },
    {
      value: `${totalPastEvents} Events`,
      desc: 'Successfully completed summits',
      icon: Calendar,
    },
    {
      value: nextEvent?.city || 'Cairo',
      desc: `Next: ${nextEvent?.upcomingEvent?.date ? new Date(nextEvent.upcomingEvent.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '2026'}`,
      icon: TrendingUp,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {highlights.map((item, i) => (
        <motion.div
          key={item.value}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.4 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="text-center py-4 px-3"
        >
          <div className="w-12 h-12 rounded-full bg-white/[0.06] border border-white/[0.08] flex items-center justify-center mx-auto mb-3">
            <item.icon className="w-5 h-5 text-white/60" />
          </div>
          <div className="text-lg md:text-xl font-semibold text-white/90 mb-1">
            {item.value}
          </div>
          <div className="text-xs text-white/40 leading-relaxed">
            {item.desc}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export default function ImpactPage() {
  const navigate = useNavigation((s) => s.navigate);
  const canvasRef = useShaderBackground();

  return (
    <div className="relative w-full min-h-screen bg-black">
      {/* ── WebGL2 Shader Background ── */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full object-contain touch-none"
        style={{ background: 'black' }}
      />

      {/* ── Content Layer ── */}
      <div className="relative z-10 min-h-screen">
        {/* ── Hero Section ── */}
        <section className="min-h-screen flex flex-col items-center justify-center px-4 pt-20">
          {/* Trust Badge */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="mb-8"
          >
            <div className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-amber-500/[0.08] backdrop-blur-xl border border-amber-400/20">
              <div className="flex gap-1">
                {['🟡', '🟠', '🔴'].map((icon, i) => (
                  <span key={i} className="text-sm">{icon}</span>
                ))}
              </div>
              <span className="text-sm font-medium text-amber-100/90">
                Africa &amp; Middle East&apos;s #1 Banking Summit Series
              </span>
            </div>
          </motion.div>

          {/* Main Heading */}
          <div className="text-center max-w-5xl mx-auto mb-6">
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="text-5xl md:text-7xl lg:text-[5.5rem] font-bold leading-[1.05] tracking-tight"
            >
              <span className="bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-300 bg-clip-text text-transparent">
                Our Impact
              </span>
              <br />
              <span className="bg-gradient-to-r from-yellow-300 via-orange-400 to-red-400 bg-clip-text text-transparent">
                By The Numbers
              </span>
            </motion.h1>
          </div>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-lg md:text-xl lg:text-2xl text-white/70 font-light leading-relaxed max-w-3xl mx-auto mb-10 text-center"
          >
            Measurable results across 8 regions, connecting banking leaders,
            driving innovation, and shaping the future of financial services.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col sm:flex-row gap-4 mb-16"
          >
            <button
              onClick={() => navigate('register')}
              className="group px-8 py-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black rounded-full font-semibold text-lg transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-amber-500/25 flex items-center gap-2"
            >
              Register Now
              <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
            <button
              onClick={() => navigate('events')}
              className="px-8 py-4 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.12] hover:border-white/[0.2] text-white rounded-full font-semibold text-lg transition-all duration-300 hover:scale-105 backdrop-blur-sm"
            >
              View Events
            </button>
          </motion.div>

          {/* Scroll Indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 1 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
          >
            <span className="text-[10px] uppercase tracking-[0.3em] text-white/30">
              Scroll to explore
            </span>
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              className="w-5 h-8 rounded-full border border-white/20 flex items-start justify-center pt-1.5"
            >
              <div className="w-1 h-2 rounded-full bg-white/40" />
            </motion.div>
          </motion.div>
        </section>

        {/* ── Stats Grid Section ── */}
        <section className="relative py-24 md:py-32 px-4">
          {/* Top fade */}
          <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-black to-transparent pointer-events-none" />

          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.7 }}
              className="text-center mb-16"
            >
              <p className="text-xs uppercase tracking-[0.3em] text-white/40 mb-4">
                Measured Across All Summits
              </p>
              <h2 className="text-3xl md:text-5xl font-extralight text-white/90 tracking-tight">
                Building{' '}
                <span className="bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent font-normal">
                  Real Impact
                </span>
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {stats.map((stat, i) => (
                <StatCard key={stat.label} stat={stat} index={i} />
              ))}
            </div>
          </div>
        </section>

        {/* ── Region Highlights Section ── */}
        <section className="relative py-24 md:py-32 px-4">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.7 }}
              className="text-center mb-16"
            >
              <p className="text-xs uppercase tracking-[0.3em] text-white/40 mb-4">
                Regional Reach
              </p>
              <h2 className="text-3xl md:text-5xl font-extralight text-white/90 tracking-tight">
                Across{' '}
                <span className="bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent font-normal">
                  Africa &amp; the Middle East
                </span>
              </h2>
            </motion.div>

            <RegionHighlights />
          </div>
        </section>

        {/* ── Bottom CTA Section ── */}
        <section className="relative py-32 px-4">
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent pointer-events-none" />

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.7 }}
            className="max-w-3xl mx-auto text-center"
          >
            <h2 className="text-3xl md:text-5xl font-extralight text-white/90 tracking-tight mb-6">
              Ready to{' '}
              <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-red-400 bg-clip-text text-transparent font-normal">
                Make Your Impact?
              </span>
            </h2>
            <p className="text-white/50 text-lg mb-10 max-w-xl mx-auto">
              Join 5,000+ delegates and 300+ speakers at the region&apos;s most
              influential banking technology summit series.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('register')}
                className="group px-8 py-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black rounded-full font-semibold text-lg transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-amber-500/25 flex items-center justify-center gap-2"
              >
                Secure Your Spot
                <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => navigate('contact')}
                className="px-8 py-4 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.12] hover:border-white/[0.2] text-white rounded-full font-semibold text-lg transition-all duration-300 hover:scale-105 backdrop-blur-sm"
              >
                Contact Us
              </button>
            </div>
          </motion.div>
        </section>

        {/* Bottom spacer for footer */}
        <div className="h-8" />
      </div>
    </div>
  );
}