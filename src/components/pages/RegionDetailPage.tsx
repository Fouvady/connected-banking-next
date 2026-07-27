'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Award,
  Plus,
  X,
  Mail,
  Phone,
  Building2,
  Camera,
  ArrowRight,
  Sparkles,
  Globe,
  Timer,
  Star,
  Ticket,
} from 'lucide-react';
import { useNavigation } from '@/store/navigation';
import { regions, defaultAgenda, defaultFAQ, speakers, sponsors, galleryItems } from '@/lib/data';
import { useScrollReveal, useCountUp } from '@/hooks/use-animations';
import { GradientButton } from '@/components/ui/gradient-button';
import { GlowOrbs } from '@/components/ui/glow-orbs';
import type { AgendaItem, GalleryItem } from '@/types';

// ─── Countdown State ─────────────────────────
interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calcTimeLeft(targetDate: string): TimeLeft {
  const now = new Date().getTime();
  const target = new Date(targetDate).getTime();
  const diff = Math.max(0, target - now);

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

// ─── Agenda Type Colors ──────────────────────
const agendaColors: Record<AgendaItem['type'], { dot: string; text: string; badge: string; badgeText: string }> = {
  keynote: { dot: 'bg-blue-500', text: 'text-blue-400', badge: 'bg-blue-500/15 border-blue-500/30', badgeText: 'text-blue-400' },
  panel: { dot: 'bg-foreground', text: 'text-foreground', badge: 'bg-foreground/10 border-foreground/20', badgeText: 'text-foreground/80' },
  workshop: { dot: 'bg-purple-500', text: 'text-purple-400', badge: 'bg-purple-500/15 border-purple-500/30', badgeText: 'text-purple-400' },
  break: { dot: 'bg-neutral-500', text: 'text-neutral-400', badge: 'bg-neutral-500/10 border-neutral-500/20', badgeText: 'text-neutral-500' },
  networking: { dot: 'bg-emerald-500', text: 'text-emerald-400', badge: 'bg-emerald-500/15 border-emerald-500/30', badgeText: 'text-emerald-400' },
  ceremony: { dot: 'bg-amber-500', text: 'text-amber-400', badge: 'bg-amber-500/15 border-amber-500/30', badgeText: 'text-amber-400' },
};

// ─── Fade-up variant ─────────────────────────
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: i * 0.08 },
  }),
};

// ─── Format Date Helper ──────────────────────
function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

// ─── Main Component ──────────────────────────
interface RegionDetailPageProps {
  slug: string;
}

export default function RegionDetailPage({ slug }: RegionDetailPageProps) {
  const { navigate } = useNavigation();
  const region = regions.find((r) => r.slug === slug);

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    region?.upcomingEvent ? calcTimeLeft(region.upcomingEvent.date) : { days: 0, hours: 0, minutes: 0, seconds: 0 }
  );
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  // Countdown
  useEffect(() => {
    if (!region?.upcomingEvent) return;
    const timer = setInterval(() => {
      setTimeLeft(calcTimeLeft(region.upcomingEvent.date));
    }, 1000);
    return () => clearInterval(timer);
  }, [region?.upcomingEvent]);

  // Close lightbox on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Derived data
  const regionSpeakers = useMemo(() => speakers.filter((s) => s.region === slug), [slug]);
  const displaySponsors = useMemo(() => sponsors.slice(0, 6), []);
  const displayGallery = useMemo(() => galleryItems.slice(0, 6), []);
  const registrationPercent = region?.upcomingEvent
    ? Math.round((region.upcomingEvent.registered / region.upcomingEvent.capacity) * 100)
    : 0;

  // ─── Not Found ───────────────────────────
  if (!region) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-5xl md:text-7xl font-extralight illuminated-hero-text mb-4">Region Not Found</h1>
          <p className="text-muted-foreground/70 text-lg mb-8">
            The region you&apos;re looking for doesn&apos;t exist.
          </p>
          <GradientButton
            onClick={() => navigate('regions')}
            className="inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </GradientButton>
        </motion.div>
      </div>
    );
  }

  const event = region.upcomingEvent;

  return (
    <div className="min-h-screen">
      {/* ═══════════════════════════════════════════
          1. HERO SECTION
      ═══════════════════════════════════════════ */}
      <section className="relative min-h-[70vh] flex items-center justify-center overflow-hidden">
        <GlowOrbs />
        {/* Background Image */}
        <div className="absolute inset-0">
          <Image
            src={region.heroImage}
            alt={region.country}
            fill
            unoptimized
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent" />
        </div>

        {/* Content */}
        <div className="relative z-10 text-center px-6 max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <GradientButton asChild size="sm" className="inline-flex items-center gap-2 mb-10">
              <motion.button
                onClick={() => navigate('regions')}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Regions
              </motion.button>
            </GradientButton>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="text-sm sm:text-base tracking-[0.25em] uppercase text-blue-400/80 mb-6"
            >
              {region.city}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="text-6xl md:text-8xl font-extralight illuminated-hero-text tracking-tight mb-6"
            >
              {region.country}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="text-xl sm:text-2xl md:text-3xl text-white/50 font-light max-w-2xl mx-auto leading-relaxed"
            >
              {region.tagline}
            </motion.p>
          </motion.div>
        </div>

        {/* Bottom Fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent" />
      </section>

      {/* ═══════════════════════════════════════════
          2. COUNTDOWN TIMER
      ═══════════════════════════════════════════ */}
      {event && (
        <section className="py-12 md:py-16 px-6">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6 }}
              className="text-center mb-8"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-muted-foreground mb-4">
                <Timer className="w-4 h-4 text-blue-400" />
                <span>Countdown to {region.city} Summit</span>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="grid grid-cols-4 gap-3 sm:gap-4 md:gap-6"
            >
              {([
                { value: timeLeft.days, label: 'Days' },
                { value: timeLeft.hours, label: 'Hours' },
                { value: timeLeft.minutes, label: 'Minutes' },
                { value: timeLeft.seconds, label: 'Seconds' },
              ] as const).map((unit, i) => (
                <motion.div
                  key={unit.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.5, delay: 0.1 * i }}
                  className="glass rounded-2xl p-4 sm:p-6 text-center"
                >
                  <div className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extralight illuminated-section-heading tabular-nums">
                    {String(unit.value).padStart(2, '0')}
                  </div>
                  <div className="text-xs sm:text-sm text-muted-foreground/70 mt-2 tracking-wider uppercase">
                    {unit.label}
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>
      )}

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ═══════════════════════════════════════════
          3. EVENT DETAILS
      ═══════════════════════════════════════════ */}
      {event && (
        <section className="py-16 md:py-24 px-6">
          <div className="max-w-5xl mx-auto">
            <EventDetailsSection event={event} registrationPercent={registrationPercent} />
          </div>
        </section>
      )}

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ═══════════════════════════════════════════
          4. ABOUT THE REGION
      ═══════════════════════════════════════════ */}
      <section className="py-16 md:py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <AboutRegionSection region={region} />
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ═══════════════════════════════════════════
          5. AGENDA TIMELINE
      ═══════════════════════════════════════════ */}
      <section className="py-16 md:py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <AgendaTimelineSection />
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ═══════════════════════════════════════════
          6. FEATURED SPEAKERS
      ═══════════════════════════════════════════ */}
      <section className="py-16 md:py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <FeaturedSpeakersSection regionSpeakers={regionSpeakers} regionName={region.name} />
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ═══════════════════════════════════════════
          7. SPONSORS
      ═══════════════════════════════════════════ */}
      <section className="py-16 md:py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <SponsorsSection displaySponsors={displaySponsors} />
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ═══════════════════════════════════════════
          8. GALLERY PREVIEW
      ═══════════════════════════════════════════ */}
      <section className="py-16 md:py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <GalleryPreviewSection
            items={displayGallery}
            onOpen={setLightboxItem}
          />
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ═══════════════════════════════════════════
          9. FAQ ACCORDION
      ═══════════════════════════════════════════ */}
      <section className="py-16 md:py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <FAQAccordionSection
            faqs={defaultFAQ}
            openFAQ={openFAQ}
            onToggle={setOpenFAQ}
          />
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ═══════════════════════════════════════════
          10. CONTACT SECTION
      ═══════════════════════════════════════════ */}
      <section className="py-16 md:py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <ContactSection />
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          LIGHTBOX OVERLAY
      ═══════════════════════════════════════════ */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-6"
            onClick={() => setLightboxItem(null)}
          >
            <button
              onClick={() => setLightboxItem(null)}
              className="absolute top-6 right-6 w-10 h-10 rounded-full glass flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer z-10"
              aria-label="Close lightbox"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
              className="relative max-w-4xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden">
                <Image
                  src={lightboxItem.src}
                  alt={lightboxItem.alt}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <p className="text-center text-white/50 text-sm mt-4">{lightboxItem.alt}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// SUB-SECTIONS
// ═══════════════════════════════════════════════════

// ─── 3. Event Details ────────────────────────
function EventDetailsSection({ event, registrationPercent }: { event: NonNullable<ReturnType<typeof regions.find>['upcomingEvent']>; registrationPercent: number }) {
  const { navigate } = useNavigation();
  const { ref, isVisible } = useScrollReveal(0.1);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="glass rounded-2xl p-6 sm:p-8 md:p-10"
    >
      <div className="flex items-center gap-2 mb-6">
        <Star className="w-5 h-5 text-blue-400" />
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-blue-400">Upcoming Event</span>
      </div>

      <h2 className="text-2xl sm:text-3xl md:text-4xl font-light text-foreground mb-6 leading-tight">
        {event.title}
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <div className="flex items-start gap-3">
          <Calendar className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-muted-foreground/70 text-xs uppercase tracking-wider mb-1">Date</p>
            <p className="text-foreground/80 text-sm sm:text-base">{formatDate(event.date)} — {formatDate(event.endDate)}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <MapPin className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-muted-foreground/70 text-xs uppercase tracking-wider mb-1">Venue</p>
            <p className="text-foreground/80 text-sm sm:text-base">{event.venue}</p>
          </div>
        </div>
        <div className="flex items-start gap-3 sm:col-span-2">
          <Sparkles className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-muted-foreground/70 text-xs uppercase tracking-wider mb-1">Theme</p>
            <p className="text-foreground/80 text-sm sm:text-base">{event.theme}</p>
          </div>
        </div>
      </div>

      <p className="text-muted-foreground/70 text-sm leading-relaxed mb-8">{event.description}</p>

      {/* Registration Progress */}
      <div className="mb-8">
        <div className="flex justify-between text-xs text-muted-foreground/70 mb-2">
          <span>{event.registered} registered</span>
          <span>{event.capacity} capacity</span>
        </div>
        <div className="w-full h-2 rounded-full bg-foreground/5">
          <motion.div
            initial={{ width: 0 }}
            animate={isVisible ? { width: `${registrationPercent}%` } : { width: 0 }}
            transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-400"
          />
        </div>
        <div className="text-right mt-1.5">
          <span className={`text-xs font-medium ${registrationPercent > 80 ? 'text-amber-400' : 'text-blue-400'}`}>
            {registrationPercent}% filled
          </span>
        </div>
      </div>

      <GradientButton
        onClick={() => navigate('register')}
        className="inline-flex items-center gap-2"
      >
        <Ticket className="w-4 h-4" />
        Register Now
        <ArrowRight className="w-4 h-4" />
      </GradientButton>
    </motion.div>
  );
}

// ─── 4. About the Region ─────────────────────
function AboutRegionSection({ region }: { region: NonNullable<ReturnType<typeof regions.find>> }) {
  const { ref: refEvents, isVisible: visEvents, count: countEvents } = useCountUp(region.pastEvents, 2000);
  const { ref: refDelegates, isVisible: visDelegates, count: countDelegates } = useCountUp(region.totalDelegates, 2500);

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-12"
      >
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-neutral-500 block mb-4">About the Region</span>
        <h2 className="text-4xl md:text-5xl font-light leading-tight illuminated-section-heading mb-6">
          Banking in {region.country}
        </h2>
      </motion.div>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="text-muted-foreground text-base md:text-lg leading-relaxed mb-12 max-w-4xl"
      >
        {region.description}
      </motion.p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <motion.div
          ref={refEvents}
          initial={{ opacity: 0, y: 20 }}
          animate={visEvents ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="glass rounded-2xl p-6 sm:p-8 flex items-center gap-5"
        >
          <div className="w-14 h-14 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <div className="text-3xl md:text-4xl font-extralight illuminated-section-heading">
              {countEvents}+
            </div>
            <p className="text-muted-foreground/70 text-sm mt-1">Past Events Hosted</p>
          </div>
        </motion.div>

        <motion.div
          ref={refDelegates}
          initial={{ opacity: 0, y: 20 }}
          animate={visDelegates ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="glass rounded-2xl p-6 sm:p-8 flex items-center gap-5"
        >
          <div className="w-14 h-14 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <div className="text-3xl md:text-4xl font-extralight illuminated-section-heading">
              {countDelegates.toLocaleString()}+
            </div>
            <p className="text-muted-foreground/70 text-sm mt-1">Total Delegates</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

// ─── 5. Agenda Timeline ──────────────────────
function AgendaTimelineSection() {
  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-12"
      >
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-neutral-500 block mb-4">Summit Programme</span>
        <h2 className="text-4xl md:text-5xl font-light leading-tight illuminated-section-heading">
          Event Agenda
        </h2>
      </motion.div>

      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-[27px] sm:left-[59px] top-0 bottom-0 w-px bg-gradient-to-b from-blue-500/40 via-foreground/10 to-transparent" />

        <div className="space-y-4">
          {defaultAgenda.map((item, i) => {
            const colors = agendaColors[item.type];
            return (
              <motion.div
                key={`${item.time}-${i}`}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                className="relative flex gap-4 sm:gap-8 group"
              >
                {/* Time - left side */}
                <div className="w-14 sm:w-20 shrink-0 text-right">
                  <span className="text-sm sm:text-base font-light text-muted-foreground tabular-nums">
                    {item.time}
                  </span>
                </div>

                {/* Dot */}
                <div className="relative z-10 flex items-start justify-center w-2.5 shrink-0 pt-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${colors.dot} ring-4 ring-black`} />
                </div>

                {/* Content - right side */}
                <div className="flex-1 pb-2">
                  <div className="glass rounded-xl p-4 sm:p-5 group-hover:bg-foreground/[0.04] transition-colors duration-300">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className={`text-xs px-2.5 py-0.5 rounded-full border ${colors.badge} ${colors.badgeText} capitalize`}>
                        {item.type}
                      </span>
                      {item.speaker && (
                        <span className="text-xs text-muted-foreground/50">{item.speaker}</span>
                      )}
                    </div>
                    <h3 className={`text-sm sm:text-base font-medium ${colors.text} mb-1`}>
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/35 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── 6. Featured Speakers ────────────────────
function FeaturedSpeakersSection({ regionSpeakers, regionName }: { regionSpeakers: typeof speakers; regionName: string }) {
  const { navigate } = useNavigation();

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-12"
      >
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-neutral-500 block mb-4">Speakers</span>
        <h2 className="text-4xl md:text-5xl font-light leading-tight illuminated-section-heading">
          Featured Speakers
        </h2>
        <p className="text-neutral-400 text-base mt-4 max-w-2xl">
          Industry leaders speaking at the {regionName} summit.
        </p>
      </motion.div>

      {regionSpeakers.length === 0 ? (
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          className="text-muted-foreground/50 text-center py-12"
        >
          Speakers for this region will be announced soon.
        </motion.p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {regionSpeakers.map((speaker, i) => (
            <motion.div
              key={speaker.id}
              custom={i}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="glass rounded-2xl overflow-hidden group"
            >
              {/* Photo */}
              <div className="relative h-64 overflow-hidden">
                <Image
                  src={speaker.photo}
                  alt={speaker.name}
                  fill
                  unoptimized
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                {speaker.featured && (
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[10px] font-semibold tracking-wider uppercase">
                    Featured
                  </div>
                )}
                {/* Name overlay */}
                <div className="absolute bottom-4 left-4 right-4">
                  <h3 className="text-lg font-semibold text-white">{speaker.name}</h3>
                </div>
              </div>

              {/* Info */}
              <div className="p-5">
                <p className="text-blue-400 text-sm font-medium mb-1">{speaker.title}</p>
                <p className="text-muted-foreground/70 text-sm">{speaker.company}</p>
                <p className="text-muted-foreground/50 text-xs mt-3 line-clamp-2">{speaker.bio}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ delay: 0.4 }}
        className="text-center mt-10"
      >
        <GradientButton
          variant="variant"
          onClick={() => navigate('speakers')}
          className="inline-flex items-center gap-2 text-sm"
        >
          View All Speakers
          <ArrowRight className="w-4 h-4" />
        </GradientButton>
      </motion.div>
    </div>
  );
}

// ─── 7. Sponsors ─────────────────────────────
function SponsorsSection({ displaySponsors }: { displaySponsors: typeof sponsors }) {
  const tierOrder: Record<string, number> = { gold: 0, silver: 1, bronze: 2, partner: 3 };
  const tierColors: Record<string, string> = {
    gold: 'text-amber-400 border-amber-500/30',
    silver: 'text-neutral-300 border-neutral-400/30',
    bronze: 'text-orange-300 border-orange-400/30',
    partner: 'text-blue-400 border-blue-500/30',
  };

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-12"
      >
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-neutral-500 block mb-4">Partners</span>
        <h2 className="text-4xl md:text-5xl font-light leading-tight illuminated-section-heading">
          Our Sponsors
        </h2>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {displaySponsors
          .sort((a, b) => tierOrder[a.tier] - tierOrder[b.tier])
          .map((sponsor, i) => (
            <motion.div
              key={sponsor.id}
              custom={i}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="glass rounded-xl p-5 sm:p-6 text-center group hover:bg-foreground/[0.04] transition-colors duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-foreground/5 flex items-center justify-center mx-auto mb-3">
                <Globe className="w-5 h-5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
              </div>
              <h3 className="text-sm font-semibold text-foreground/80 mb-1">{sponsor.name}</h3>
              <span className={`inline-block text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-full border ${tierColors[sponsor.tier]}`}>
                {sponsor.tier}
              </span>
              <p className="text-muted-foreground/50 text-xs mt-2">{sponsor.description}</p>
            </motion.div>
          ))}
      </div>
    </div>
  );
}

// ─── 8. Gallery Preview ──────────────────────
function GalleryPreviewSection({ items, onOpen }: { items: GalleryItem[]; onOpen: (item: GalleryItem) => void }) {
  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-12"
      >
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-neutral-500 block mb-4">Visual Highlights</span>
        <h2 className="text-4xl md:text-5xl font-light leading-tight illuminated-section-heading">
          Gallery
        </h2>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        {items.map((item, i) => (
          <motion.div
            key={item.id}
            custom={i}
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="relative aspect-[4/3] rounded-xl overflow-hidden group cursor-pointer"
            onClick={() => onOpen(item)}
          >
            <Image
              src={item.src}
              alt={item.alt}
              fill
              unoptimized
              className="object-cover transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-300 flex items-center justify-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                whileHover={{ opacity: 1, scale: 1 }}
                className="opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              >
                <Camera className="w-8 h-8 text-white" />
              </motion.div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <p className="text-white/80 text-xs truncate">{item.alt}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── 9. FAQ Accordion ────────────────────────
function FAQAccordionSection({
  faqs,
  openFAQ,
  onToggle,
}: {
  faqs: typeof defaultFAQ;
  openFAQ: number | null;
  onToggle: (index: number | null) => void;
}) {
  const handleToggle = useCallback(
    (index: number) => {
      onToggle(openFAQ === index ? null : index);
    },
    [openFAQ, onToggle]
  );

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-12"
      >
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-neutral-500 block mb-4">Information</span>
        <h2 className="text-4xl md:text-5xl font-light leading-tight illuminated-section-heading">
          Frequently Asked Questions
        </h2>
      </motion.div>

      <div className="space-y-3">
        {faqs.map((faq, i) => {
          const isOpen = openFAQ === i;
          return (
            <motion.div
              key={i}
              custom={i}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="glass rounded-xl overflow-hidden"
            >
              <button
                onClick={() => handleToggle(i)}
                className="w-full flex items-center justify-between gap-4 p-5 sm:p-6 text-left cursor-pointer group"
                aria-expanded={isOpen}
              >
                <span className="text-sm sm:text-base font-medium text-foreground/80 group-hover:text-foreground transition-colors">
                  {faq.question}
                </span>
                <motion.div
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: 0.25 }}
                  className="shrink-0 w-7 h-7 rounded-full bg-foreground/5 flex items-center justify-center"
                >
                  <Plus className="w-4 h-4 text-muted-foreground" />
                </motion.div>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 sm:px-6 pb-5 sm:pb-6">
                      <p className="text-sm text-muted-foreground/70 leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── 10. Contact Section ─────────────────────
function ContactSection() {
  const { navigate } = useNavigation();

  const contactItems = [
    { icon: Mail, label: 'Email', value: 'summit@connectedbanking.com', href: 'mailto:summit@connectedbanking.com' },
    { icon: Phone, label: 'Phone', value: '+971 4 123 4567', href: 'tel:+97141234567' },
    { icon: Building2, label: 'Office', value: 'DIFC, Dubai, UAE', href: undefined },
  ];

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-12"
      >
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-neutral-500 block mb-4">Get in Touch</span>
        <h2 className="text-4xl md:text-5xl font-light leading-tight illuminated-section-heading">
          Contact Us
        </h2>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="glass rounded-2xl p-6 sm:p-8 md:p-10"
      >
        <div className="space-y-6 mb-10">
          {contactItems.map((item, i) => (
            <motion.div
              key={item.label}
              custom={i}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="flex items-center gap-4"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-muted-foreground/50 text-xs uppercase tracking-wider mb-0.5">{item.label}</p>
                {item.href ? (
                  <a
                    href={item.href}
                    className="text-foreground/70 text-sm hover:text-foreground transition-colors"
                  >
                    {item.value}
                  </a>
                ) : (
                  <p className="text-foreground/70 text-sm">{item.value}</p>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        <GradientButton
          onClick={() => navigate('register')}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2"
        >
          <Ticket className="w-4 h-4" />
          Register for This Event
          <ArrowRight className="w-4 h-4" />
        </GradientButton>
      </motion.div>
    </div>
  );
}