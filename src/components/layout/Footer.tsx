'use client';

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Twitter,
  Linkedin,
  Instagram,
  Youtube,
  Send,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { navLinks, events } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import { GradientButton } from '@/components/ui/gradient-button';
import { BorderBeamPanel } from '@/components/ui/border-beam-panel';
import type { PageName } from '@/types';
import { useScrollReveal } from '@/hooks/use-animations';

const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

const socialLinks = [
  { icon: Twitter, href: '#', label: 'Twitter' },
  { icon: Linkedin, href: '#', label: 'LinkedIn' },
  { icon: Instagram, href: '#', label: 'Instagram' },
  { icon: Youtube, href: '#', label: 'YouTube' },
];

const legalLinks = [
  { label: 'Privacy Policy', page: 'home' },
  { label: 'Terms of Service', page: 'home' },
  { label: 'Cookie Policy', page: 'home' },
];

export default function Footer() {
  const { navigate } = useNavigation();
  const { ref, isVisible } = useScrollReveal(0.05);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const upcomingEvents = events.slice(0, 4);

  const handleNav = (page: string) => {
    navigate(page as PageName);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubscribe = () => {
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 4000);
    }
  };

  return (
    <footer className="relative mt-auto" ref={ref}>
      {/* Top divider */}
      <div className="section-divider" />

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate={isVisible ? 'visible' : 'hidden'}
        className="bg-black/80 backdrop-blur-sm"
      >
        {/* ── Newsletter Banner ── */}
        <motion.div
          variants={fadeUp}
          className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 pt-16 pb-8"
        >
          <BorderBeamPanel
            beams={2}
            thickness={1.5}
            radius={16}
            glow
            className="p-0 overflow-hidden"
            seed={42}
          >
            <div className="p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-center md:text-left">
                <h3 className="text-xl md:text-2xl font-semibold illuminated-section-heading">
                  Stay Updated
                </h3>
                <p className="text-[#C6D0E0] text-sm mt-1 max-w-md">
                  Subscribe for exclusive speaker announcements, early-bird
                  offers, and summit updates.
                </p>
              </div>
              <div className="flex w-full md:w-auto gap-3">
                <div className="relative flex-1 md:w-72">
                  <Mail
                    size={16}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSubscribe()}
                    placeholder="Enter your email"
                    className="w-full pl-11 pr-4 py-3 bg-white/[0.04] border border-white/10 rounded-full text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#6EE7FF]/50 focus:ring-1 focus:ring-[#6EE7FF]/20 transition-all"
                  />
                </div>
                <GradientButton
                  onClick={handleSubscribe}
                  className="px-6 py-3 text-sm font-medium flex items-center gap-2 shrink-0"
                >
                  {subscribed ? (
                    'Subscribed ✓'
                  ) : (
                      <>
                        Subscribe <Send size={14} />
                      </>
                    )}
                </GradientButton>
              </div>
            </div>
          </BorderBeamPanel>
        </motion.div>

        {/* ── Main Footer Grid ── */}
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-12 md:py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8">
            {/* Brand Column */}
            <motion.div variants={fadeUp} className="sm:col-span-2 lg:col-span-1">
              <button onClick={() => handleNav('home')} className="group">
                <span className="text-2xl font-bold tracking-[0.25em] text-white group-hover:text-[#6EE7FF] transition-colors nav-logo-typography">
                  CBS
                </span>
              </button>
              <p className="mt-4 text-sm text-[#C6D0E0] leading-relaxed max-w-xs">
                Connecting Financial Leaders Across Africa and the Middle East
              </p>

              {/* Social Icons */}
              <div className="flex items-center gap-3 mt-6">
                {socialLinks.map(({ icon: Icon, href, label }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.04] border border-white/[0.06] text-neutral-400 hover:text-[#6EE7FF] hover:bg-white/[0.08] hover:border-white/10 transition-all duration-300"
                  >
                    <Icon size={16} strokeWidth={1.5} />
                  </a>
                ))}
              </div>
            </motion.div>

            {/* Quick Links */}
            <motion.div variants={fadeUp}>
              <h4 className="section-label mb-5">
                Quick Links
              </h4>
              <ul className="space-y-3">
                {navLinks.slice(0, 6).map((link) => (
                  <li key={link.page}>
                    <button
                      onClick={() => handleNav(link.page)}
                      className="text-sm text-neutral-400 hover:text-[#6EE7FF] transition-colors duration-200"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Events */}
            <motion.div variants={fadeUp}>
              <h4 className="section-label mb-5">
                Events
              </h4>
              <div className="space-y-2.5">
                {upcomingEvents.map((event, i) => (
                  <BorderBeamPanel
                    key={event.id}
                    beams={1}
                    thickness={1}
                    radius={10}
                    glow
                    className="p-0 overflow-hidden cursor-pointer group"
                    seed={i * 11 + 7}
                  >
                    <button
                      onClick={() => handleNav('events')}
                      className="w-full text-left px-3.5 py-2.5 flex flex-col gap-0.5 transition-colors"
                    >
                      <span className="text-sm text-neutral-400 group-hover:text-[#6EE7FF] transition-colors duration-200 line-clamp-2 leading-snug">
                        {event.title}
                      </span>
                      <span className="text-xs text-neutral-600 group-hover:text-neutral-500 transition-colors">
                        {event.city}, {event.country}
                      </span>
                    </button>
                  </BorderBeamPanel>
                ))}
              </div>
            </motion.div>

            {/* Contact */}
            <motion.div variants={fadeUp}>
              <h4 className="section-label mb-5">
                Contact
              </h4>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <Mail
                    size={16}
                    className="mt-0.5 text-neutral-500 shrink-0"
                  />
                  <span className="text-sm text-neutral-400">
                    info@connectedbankingsummit.com
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Phone
                    size={16}
                    className="mt-0.5 text-neutral-500 shrink-0"
                  />
                  <span className="text-sm text-neutral-400">
                    +971 4 123 4567
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin
                    size={16}
                    className="mt-0.5 text-neutral-500 shrink-0"
                  />
                  <span className="text-sm text-neutral-400">
                    Dubai International Financial Centre
                    <br />
                    Dubai, United Arab Emirates
                  </span>
                </li>
              </ul>
            </motion.div>

            {/* Legal */}
            <motion.div variants={fadeUp}>
              <h4 className="section-label mb-5">
                Legal
              </h4>
              <ul className="space-y-3">
                {legalLinks.map((link) => (
                  <li key={link.label}>
                    <button
                      onClick={() => handleNav(link.page)}
                      className="text-sm text-neutral-400 hover:text-[#6EE7FF] transition-colors duration-200"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>

        {/* ── Bottom Bar ── */}
        <motion.div
          variants={fadeUp}
          className="border-t border-white/5"
        >
          <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-neutral-500">
              © {new Date().getFullYear()} Connected Banking Summit. All rights reserved.
            </p>
            <p className="text-xs text-neutral-600">
              Designed with precision for financial leaders.
            </p>
          </div>
        </motion.div>
      </motion.div>
    </footer>
  );
}