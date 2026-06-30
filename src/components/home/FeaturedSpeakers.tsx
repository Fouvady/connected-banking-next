'use client';

import { motion } from 'framer-motion';
import { Linkedin, Twitter, MapPin } from 'lucide-react';
import Image from 'next/image';
import { speakers } from '@/lib/data';
import { useScrollReveal } from '@/hooks/use-animations';

const featuredSpeakers = speakers.filter((s) => s.featured);

export default function FeaturedSpeakers() {
  const { ref, isVisible } = useScrollReveal(0.1);

  return (
    <section className="relative py-32 px-4" ref={ref}>
      <div className="section-divider max-w-7xl mx-auto mb-32" />
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-20"
        >
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
            World-Class Speakers
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-extralight gradient-text mb-6">
            Featured Speakers
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Industry leaders shaping the future of banking
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredSpeakers.map((speaker, i) => (
            <motion.div
              key={speaker.id}
              initial={{ opacity: 0, y: 30 }}
              animate={isVisible ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              whileHover={{ y: -8 }}
              className="group glass rounded-2xl p-6 text-center relative overflow-hidden"
            >
              <div className="relative w-24 h-24 mx-auto mb-5">
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-blue-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl scale-125" />
                <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-foreground/10 group-hover:border-blue-400/30 transition-colors duration-500">
                  <Image
                    src={speaker.photo}
                    alt={speaker.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              </div>

              <h3 className="text-lg font-medium text-foreground mb-1">{speaker.name}</h3>
              <p className="text-sm text-muted-foreground mb-1">{speaker.title}</p>
              <p className="text-sm text-blue-400/70 mb-2">{speaker.company}</p>
              <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground mb-4">
                <MapPin className="w-3 h-3" />
                <span>{speaker.country}</span>
              </div>

              <div className="flex justify-center gap-3 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500">
                {speaker.social.linkedin && (
                  <a href={speaker.social.linkedin} className="w-8 h-8 rounded-full glass flex items-center justify-center hover:bg-foreground/10 transition-colors">
                    <Linkedin className="w-3.5 h-3.5 text-muted-foreground" />
                  </a>
                )}
                {speaker.social.twitter && (
                  <a href={speaker.social.twitter} className="w-8 h-8 rounded-full glass flex items-center justify-center hover:bg-foreground/10 transition-colors">
                    <Twitter className="w-3.5 h-3.5 text-muted-foreground" />
                  </a>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}