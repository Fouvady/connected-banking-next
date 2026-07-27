'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Linkedin, Twitter, MapPin, Star, Mic } from 'lucide-react';
import { GlowOrbs } from '@/components/ui/glow-orbs';
import { speakers } from '@/lib/data';

export default function SpeakersPage() {
  const [query, setQuery] = useState('');

  const filteredSpeakers = useMemo(() => {
    if (!query.trim()) return speakers;
    const q = query.toLowerCase();
    return speakers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.company.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="min-h-screen">
      {/* ─── Hero ─── */}
      <section className="relative pt-32 pb-16 px-6 overflow-hidden bg-black">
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
            <Mic className="w-4 h-4 text-[#6EE7FF]" />
            <span>{speakers.length} World-Class Speakers</span>
          </motion.div>
          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl illuminated-hero-text mb-6">
            Our Speakers
          </h1>
          <p className="text-lg sm:text-xl text-white/60 max-w-3xl mx-auto leading-relaxed">
            Central bank governors, CEOs, and innovation leaders shaping the future of banking.
          </p>
        </motion.div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Search Bar ─── */}
      <section className="py-8 px-6">
        <div className="max-w-2xl mx-auto">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, company, or country..."
              className="w-full pl-12 pr-4 py-4 rounded-2xl glass border border-foreground/5 bg-foreground/[0.02] text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm"
            />
          </div>
          <div className="text-center mt-3 text-sm text-muted-foreground/50">
            {filteredSpeakers.length} speaker{filteredSpeakers.length !== 1 ? 's' : ''} found
          </div>
        </div>
      </section>

      {/* ─── Speakers Grid ─── */}
      <section className="pb-20 px-6">
        <div className="max-w-[90rem] mx-auto">
          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredSpeakers.map((speaker, i) => (
                <motion.div
                  key={speaker.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{
                    delay: i * 0.04,
                    duration: 0.5,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="glass rounded-2xl overflow-hidden group hover:glow transition-shadow duration-500"
                >
                  {/* Photo */}
                  <div className="relative h-72 overflow-hidden">
                    <img
                      src={speaker.photo}
                      alt={speaker.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                    {speaker.featured && (
                      <div className="absolute top-4 right-4">
                        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-400/20 backdrop-blur-md">
                          <Star className="w-3 h-3 text-amber-400" />
                          <span className="text-xs text-amber-400 font-medium">Featured</span>
                        </div>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-4">
                      <p className="text-white/70 text-sm leading-relaxed line-clamp-3">{speaker.bio}</p>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-5">
                    <h3 className="text-lg font-bold text-foreground group-hover:text-blue-400 transition-colors duration-300">
                      {speaker.name}
                    </h3>
                    <p className="text-blue-400/80 text-sm mt-0.5">{speaker.title}</p>
                    <p className="text-muted-foreground text-sm mt-1">{speaker.company}</p>

                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-foreground/5">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground/70">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{speaker.country}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-400/10 text-blue-400 border border-blue-400/20 capitalize">
                        {speaker.region}
                      </span>
                    </div>

                    <div className="flex gap-3 mt-4">
                      {speaker.social.linkedin && (
                        <a
                          href={speaker.social.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 rounded-lg glass flex items-center justify-center text-muted-foreground/50 hover:text-blue-400 hover:bg-blue-400/10 transition-all duration-300"
                        >
                          <Linkedin className="w-4 h-4" />
                        </a>
                      )}
                      {speaker.social.twitter && (
                        <a
                          href={speaker.social.twitter}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 rounded-lg glass flex items-center justify-center text-muted-foreground/50 hover:text-blue-400 hover:bg-blue-400/10 transition-all duration-300"
                        >
                          <Twitter className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>

          {filteredSpeakers.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <Search className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-muted-foreground/50 text-lg">No speakers match your search.</p>
            </motion.div>
          )}
        </div>
      </section>
    </div>
  );
}