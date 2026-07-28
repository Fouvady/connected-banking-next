'use client';

import { motion } from 'framer-motion';
import { Calendar, MapPin, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { events } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import { useScrollReveal } from '@/hooks/use-animations';
import { GlowOrbs } from '@/components/ui/glow-orbs';

export default function UpcomingEvents() {
  const navigate = useNavigation((s) => s.navigate);
  const { ref, isVisible } = useScrollReveal(0.1);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <section id="events" className="relative py-32 px-4 overflow-hidden" ref={ref}
      style={{ background: 'linear-gradient(to bottom, transparent 0%, #000000 12%)' }}
    >
      <GlowOrbs className="opacity-50" />
      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
          animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-20"
        >
          <p className="section-label mb-4">
            Mark Your Calendar
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl illuminated-section-heading mb-6">
            Upcoming Events
          </h2>
          <p className="body-text-lg max-w-xl mx-auto">
            Premium banking summits across Africa and the Middle East
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event, i) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
              animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
              transition={{ duration: 0.6, delay: i * 0.15 }}
              whileHover={{ y: -8 }}
              className="group glass glow-border rounded-2xl overflow-hidden transition-all duration-500 hover:shadow-2xl hover:shadow-blue-500/5"
            >
              <div className="relative h-48 overflow-hidden">
                <Image
                  src={event.image}
                  alt={event.title}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                  unoptimized
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="flex items-center gap-2 text-xs text-white/70">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{formatDate(event.date)} — {formatDate(event.endDate)}</span>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="flex items-center gap-2 text-xs text-[#6EE7FF]/80 mb-3">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{event.city}, {event.country}</span>
                </div>
                <h3 className="text-lg font-semibold card-title mb-2 line-clamp-2">
                  {event.title}
                </h3>
                <p className="card-description line-clamp-2 mb-4">
                  {event.theme}
                </p>
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                    <span>{event.registered} registered</span>
                    <span>{event.capacity} capacity</span>
                  </div>
                  <div className="w-full h-1 bg-foreground/5 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#6EE7FF] to-[#8FDFFF] rounded-full"
                      initial={{ width: 0 }}
                      animate={isVisible ? { width: `${(event.registered / event.capacity) * 100}%` } : {}}
                      transition={{ duration: 1.5, delay: i * 0.15 + 0.5 }}
                    />
                  </div>
                </div>
                <button
                  onClick={() => navigate('register')}
                  className="flex items-center gap-2 text-sm text-[#6EE7FF] hover:text-[#8FDFFF] transition-colors group/btn"
                >
                  Register Now
                  <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}