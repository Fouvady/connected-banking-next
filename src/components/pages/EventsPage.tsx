'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { Calendar, MapPin, Users, ArrowRight, Sparkles } from 'lucide-react';
import { useNavigation } from '@/store/navigation';
import { GradientButton } from '@/components/ui/gradient-button';
import { GlowOrbs } from '@/components/ui/glow-orbs';
import { events } from '@/lib/data';

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function EventsPage() {
  const { navigate } = useNavigation();

  const tabs = ['All', 'Upcoming'] as const;
  const [activeTab, setActiveTab] = useState<string>('All');

  const filteredEvents = useMemo(() => {
    if (activeTab === 'All') return events;
    if (activeTab === 'Upcoming') return events.filter((e) => e.status === 'upcoming');
    return events;
  }, [activeTab]);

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
            <Sparkles className="w-4 h-4 text-[#6EE7FF]" />
            <span>{events.length} Upcoming Events Across 8 Regions</span>
          </motion.div>
          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl illuminated-hero-text mb-6">
            Our Events
          </h1>
          <p className="text-lg sm:text-xl text-white/60 max-w-3xl mx-auto leading-relaxed">
            Explore our calendar of premium banking summits across Africa and the Middle East.
            Each event is curated for maximum impact and networking.
          </p>
        </motion.div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Filter Tabs ─── */}
      <section className="py-8 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ${
                  activeTab === tab
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    : 'glass text-muted-foreground hover:text-foreground/80 hover:bg-foreground/5'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Events Grid ─── */}
      <section className="pb-20 px-6">
        <div className="max-w-[90rem] mx-auto">
          <LayoutGroup>
            <motion.div layout className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <AnimatePresence mode="popLayout">
                {filteredEvents.map((event) => {
                  const progress = Math.round((event.registered / event.capacity) * 100);
                  return (
                    <motion.div
                      key={event.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="glass rounded-2xl overflow-hidden group"
                    >
                      {/* Image */}
                      <div className="relative h-56 sm:h-64 overflow-hidden">
                        <img
                          src={event.image}
                          alt={event.title}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                        <div className="absolute top-4 left-4">
                          <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-500/20 text-blue-400 border border-blue-500/30 backdrop-blur-md">
                            {event.status === 'upcoming' ? 'Upcoming' : event.status}
                          </span>
                        </div>
                        <div className="absolute bottom-4 left-4 right-4">
                          <h3 className="text-xl sm:text-2xl font-bold text-white mb-1">{event.title}</h3>
                          <p className="text-blue-400 text-sm font-medium">{event.theme}</p>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-6">
                        <div className="flex flex-wrap gap-4 mb-5 text-sm text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-blue-400" />
                            <span>{formatDate(event.date)} — {formatDate(event.endDate)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-blue-400" />
                            <span>{event.venue}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-muted-foreground/50" />
                            <span>{event.city}, {event.country}</span>
                          </div>
                        </div>

                        <p className="text-muted-foreground/70 text-sm leading-relaxed mb-5">{event.description}</p>

                        {/* Progress bar */}
                        <div className="mb-5">
                          <div className="flex justify-between text-xs text-muted-foreground/70 mb-2">
                            <span>{event.registered} registered</span>
                            <span>{event.capacity} capacity</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-foreground/5">
                            <motion.div
                              initial={{ width: 0 }}
                              whileInView={{ width: `${progress}%` }}
                              viewport={{ once: true, amount: 0.2 }}
                              transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
                              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-400"
                            />
                          </div>
                          <div className="text-right mt-1">
                            <span className={`text-xs font-medium ${progress > 80 ? 'text-amber-400' : 'text-blue-400'}`}>
                              {progress}% filled
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground/70">
                            <Users className="w-4 h-4" />
                            <span>{event.capacity - event.registered} spots remaining</span>
                          </div>
                          <GradientButton
                            size="sm"
                            onClick={() => navigate('register')}
                            className="inline-flex items-center gap-2"
                          >
                            Register
                            <ArrowRight className="w-4 h-4" />
                          </GradientButton>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          </LayoutGroup>

          {filteredEvents.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <p className="text-muted-foreground/50 text-lg">No events found for this filter.</p>
            </motion.div>
          )}
        </div>
      </section>
    </div>
  );
}