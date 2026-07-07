'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { navLinks } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import type { PageName } from '@/types';

/** Section IDs that the scroll-spy observer watches */
const SCROLL_SECTIONS = ['hero', 'events', 'regions', 'speakers', 'sponsors', 'gallery'];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('hero');
  const { currentPage, navigate } = useNavigation();
  const observerRef = useRef<IntersectionObserver | null>(null);

  // ── Track scroll position for blur effect (rAF throttled) ──
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          setScrolled(window.scrollY > 20);
          ticking = false;
        });
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // ── Scroll-spy IntersectionObserver ──
  useEffect(() => {
    // Only run scroll-spy when on the homepage
    if (currentPage !== 'home') {
      observerRef.current?.disconnect();
      return;
    }

    const handleIntersect = (entries: IntersectionObserverEntry[]) => {
      // Find the topmost visible section
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

      if (visible.length > 0) {
        setActiveSection(visible[0].target.id);
      }
    };

    observerRef.current = new IntersectionObserver(handleIntersect, {
      rootMargin: '-10% 0px -60% 0px',
      threshold: 0,
    });

    /** Determine which section is currently in the viewport by scroll position */
    const computeInitialSection = () => {
      const viewMid = window.scrollY + window.innerHeight * 0.25;
      let active = 'hero';
      for (const id of SCROLL_SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= viewMid) {
          active = id;
        }
      }
      setActiveSection(active);
    };

    // Delay to let AnimatePresence page transition complete
    const timer = setTimeout(() => {
      SCROLL_SECTIONS.forEach((id) => {
        const el = document.getElementById(id);
        if (el) observerRef.current?.observe(el);
      });
      computeInitialSection();
    }, 500);

    return () => {
      clearTimeout(timer);
      observerRef.current?.disconnect();
    };
  }, [currentPage]);

  // ── Lock body scroll when mobile menu is open ──
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  /** Scroll to a section on the homepage, or navigate to a separate page */
  const handleNav = useCallback(
    (link: (typeof navLinks)[number]) => {
      if (link.sectionId) {
        // If not on homepage, navigate there first
        if (currentPage !== 'home') {
          navigate('home');
          // After page transition, scroll to section
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              const el = document.getElementById(link.sectionId!);
              el?.scrollIntoView({ behavior: 'smooth' });
            });
          });
        } else {
          const el = document.getElementById(link.sectionId);
          el?.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        // No sectionId → navigate to separate page (e.g. Contact, Register)
        navigate(link.page as PageName);
      }
      setMobileOpen(false);
    },
    [currentPage, navigate]
  );

  /** Determine if a nav link is the active one */
  const isActive = useCallback(
    (link: (typeof navLinks)[number]) => {
      if (currentPage !== 'home') return false;
      if (link.sectionId === 'hero') {
        // "Home" is active when at the very top (hero section) or when no other section is detected
        return activeSection === 'hero' || activeSection === '';
      }
      return activeSection === link.sectionId;
    },
    [currentPage, activeSection]
  );

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,backdrop-filter,border-color] duration-300 will-change-[background-color,backdrop-filter] ${
          scrolled
            ? 'bg-white/70 dark:bg-black/60 backdrop-blur-md border-b border-black/5 dark:border-white/5'
            : 'bg-transparent'
        }`}
      >
        <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 sm:px-8 lg:px-12">
          {/* ── Logo ── */}
          <button
            onClick={() => {
              if (currentPage !== 'home') {
                navigate('home');
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="flex flex-col gap-0.5 group"
          >
            <span className="text-xl font-bold tracking-[0.25em] text-foreground transition-colors group-hover:text-blue-400">
              CBS
            </span>
            <span className="hidden sm:block text-[9px] font-medium tracking-[0.3em] uppercase text-muted-foreground">
              Connected Banking Summit
            </span>
          </button>

          {/* ── Desktop Links ── */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const active = isActive(link);
              return (
                <button
                  key={link.page}
                  onClick={() => handleNav(link)}
                  className={`relative px-4 py-2 text-sm font-medium tracking-wide transition-colors duration-300 rounded-full ${
                    active
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="navbar-active"
                      className="absolute inset-0 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/10 dark:border-white/10"
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 30,
                      }}
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </button>
              );
            })}
          </div>

          {/* ── Register CTA ── */}
          <div className="hidden lg:flex items-center">
            <button
              onClick={() => {
                navigate('register');
              }}
              className="btn-luxury btn-primary-luxury px-6 py-2.5 text-sm font-medium"
            >
              Register Now
            </button>
          </div>

          {/* ── Mobile Hamburger ── */}
          <div className="flex lg:hidden items-center">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="relative z-50 flex h-10 w-10 items-center justify-center rounded-xl"
              aria-label="Toggle menu"
            >
              <AnimatePresence mode="wait">
                {mobileOpen ? (
                  <motion.span
                    key="close"
                    initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
                    transition={{ duration: 0.2 }}
                  >
                    <X size={22} strokeWidth={1.5} />
                  </motion.span>
                ) : (
                  <motion.span
                    key="menu"
                    initial={{ opacity: 0, rotate: 90, scale: 0.5 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: -90, scale: 0.5 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Menu size={22} strokeWidth={1.5} />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </nav>
      </motion.header>

      {/* ── Mobile Slide-in Panel ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 z-40 bg-black/40 dark:bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileOpen(false)}
            />

            {/* Panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{
                type: 'spring',
                damping: 30,
                stiffness: 300,
              }}
              className="fixed top-0 right-0 bottom-0 z-40 w-[300px] glass-strong lg:hidden flex flex-col"
            >
              {/* Panel header spacer */}
              <div className="h-20" />

              {/* Navigation Links */}
              <div className="flex-1 flex flex-col gap-1 px-4 pt-4 overflow-y-auto">
                {navLinks.map((link, i) => {
                  const active = isActive(link);
                  return (
                    <motion.button
                      key={link.page}
                      initial={{ opacity: 0, x: 30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.05 * i,
                        duration: 0.35,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      onClick={() => handleNav(link)}
                      className={`w-full text-left px-5 py-3.5 rounded-xl text-base font-medium transition-all duration-300 ${
                        active
                          ? 'bg-black/[0.06] dark:bg-white/[0.08] text-foreground border border-black/10 dark:border-white/10'
                          : 'text-muted-foreground hover:text-foreground hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      {link.label}
                    </motion.button>
                  );
                })}
              </div>

              {/* Register CTA in panel */}
              <div className="p-6 border-t border-black/5 dark:border-white/5">
                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.35 }}
                  onClick={() => {
                    navigate('register');
                    setMobileOpen(false);
                  }}
                  className="btn-luxury btn-primary-luxury w-full py-3 text-sm font-medium"
                >
                  Register Now
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}