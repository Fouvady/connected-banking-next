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

  // ── Track scroll position for glass effect (rAF throttled) ──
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
    if (currentPage !== 'home') {
      observerRef.current?.disconnect();
      return;
    }

    const handleIntersect = (entries: IntersectionObserverEntry[]) => {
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

  const handleNav = useCallback(
    (link: (typeof navLinks)[number]) => {
      if (link.sectionId) {
        if (currentPage !== 'home') {
          navigate('home');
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
        navigate(link.page as PageName);
      }
      setMobileOpen(false);
    },
    [currentPage, navigate]
  );

  const isActive = useCallback(
    (link: (typeof navLinks)[number]) => {
      if (currentPage !== 'home') return false;
      if (link.sectionId === 'hero') {
        return activeSection === 'hero' || activeSection === '';
      }
      return activeSection === link.sectionId;
    },
    [currentPage, activeSection]
  );

  return (
    <>
      {/* ── Floating Glass Navbar ── */}
      <motion.header
        initial={{ opacity: 0, y: -12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        style={{ position: 'fixed', top: 24, left: 'max(20px, 2.5vw)', right: 'max(20px, 2.5vw)' }}
        className={`z-50 rounded-[20px] h-[76px] will-change-[background-color,backdrop-filter,box-shadow] ${
          scrolled
            ? 'glass-navbar glass-navbar--scrolled'
            : 'glass-navbar'
        }`}
      >
        <nav className="relative z-10 h-full mx-auto flex items-center justify-between px-7 sm:px-9 lg:px-12 max-w-[1440px]">
          {/* ── Logo ── */}
          <button
            onClick={() => {
              if (currentPage !== 'home') {
                navigate('home');
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="nav-logo flex flex-col gap-[6px] cursor-pointer bg-transparent border-none outline-none"
          >
            <span className="text-[26px] font-bold tracking-[0.32em] text-white leading-none">
              CBS
            </span>
            <span className="hidden sm:block text-[8.5px] font-medium tracking-[0.38em] uppercase text-white/30 leading-none mt-0.5">
              Connected Banking Summit
            </span>
          </button>

          {/* ── Desktop Links ── */}
          <div className="hidden lg:flex items-center gap-[44px]">
            {navLinks.map((link) => {
              const active = isActive(link);
              return (
                <button
                  key={link.page}
                  onClick={() => handleNav(link)}
                  className={`nav-link relative py-[7px] px-[14px] cursor-pointer bg-transparent border-none outline-none ${
                    active ? 'text-white' : ''
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="nav-active-pill absolute inset-0"
                      transition={{
                        type: 'spring',
                        stiffness: 400,
                        damping: 32,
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
              onClick={() => navigate('register')}
              className="nav-cta"
            >
              Register Now
            </button>
          </div>

          {/* ── Mobile Hamburger ── */}
          <div className="flex lg:hidden items-center">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="relative z-50 flex h-10 w-10 items-center justify-center rounded-[12px] text-white/60 hover:text-white/90 transition-colors duration-300 bg-transparent border-none outline-none"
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
                    <X size={20} strokeWidth={1.5} />
                  </motion.span>
                ) : (
                  <motion.span
                    key="menu"
                    initial={{ opacity: 0, rotate: 90, scale: 0.5 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: -90, scale: 0.5 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Menu size={20} strokeWidth={1.5} />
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
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileOpen(false)}
            />

            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{
                type: 'spring',
                damping: 30,
                stiffness: 300,
              }}
              className="fixed top-0 right-0 bottom-0 z-40 w-[300px] glass-mobile-panel lg:hidden flex flex-col"
            >
              <div className="h-[76px]" />

              <div className="flex-1 flex flex-col gap-1 px-4 pt-6 overflow-y-auto">
                {navLinks.map((link, i) => {
                  const active = isActive(link);
                  return (
                    <motion.button
                      key={link.page}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.04 * i,
                        duration: 0.35,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      onClick={() => handleNav(link)}
                      className={`w-full text-left px-5 py-3.5 rounded-[12px] text-[15px] font-medium tracking-[0.2px] transition-all duration-300 cursor-pointer border-none outline-none ${
                        active
                          ? 'text-white bg-white/[0.06]'
                          : 'text-white/50 hover:text-white/90 hover:bg-white/[0.03]'
                      }`}
                      style={active ? { boxShadow: 'inset 0 0 0 1px rgba(110,231,255,0.08)' } : undefined}
                    >
                      {link.label}
                    </motion.button>
                  );
                })}
              </div>

              <div className="p-6 border-t border-white/[0.05]">
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35, duration: 0.35 }}
                >
                  <button
                    className="nav-cta w-full"
                    onClick={() => {
                      navigate('register');
                      setMobileOpen(false);
                    }}
                  >
                    Register Now
                  </button>
                </motion.div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}