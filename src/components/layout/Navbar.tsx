'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { navLinks } from '@/lib/data';
import { useNavigation } from '@/store/navigation';
import type { PageName } from '@/types';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { currentPage, navigate } = useNavigation();
  const { theme, setTheme } = useTheme();

  // ── Prevent hydration mismatch for theme icon ──
  useEffect(() => { setMounted(true); }, []); // eslint-disable-line react-hooks/set-state-in-effect

  // ── Track scroll position for blur effect ──
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
    (page: string) => {
      navigate(page as PageName);
      setMobileOpen(false);
    },
    [navigate]
  );

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? 'bg-white/70 dark:bg-black/60 backdrop-blur-xl border-b border-black/5 dark:border-white/5'
            : 'bg-transparent'
        }`}
      >
        <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 sm:px-8 lg:px-12">
          {/* ── Logo ── */}
          <button
            onClick={() => handleNav('home')}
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
              const isActive = currentPage === link.page;
              return (
                <button
                  key={link.page}
                  onClick={() => handleNav(link.page)}
                  className={`relative px-4 py-2 text-sm font-medium tracking-wide transition-colors duration-300 rounded-full ${
                    isActive
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {isActive && (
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

          {/* ── Theme Toggle + Register CTA ── */}
          <div className="hidden lg:flex items-center gap-3">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="relative w-10 h-10 rounded-full flex items-center justify-center transition-colors duration-300 hover:bg-white/[0.06] dark:hover:bg-white/[0.06] border border-black/10 dark:border-white/10"
              aria-label="Toggle theme"
            >
              {mounted && (
                <>
                  <Sun
                    className={`absolute w-4 h-4 text-amber-500 transition-all duration-300 ${
                      theme === 'dark' ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100'
                    }`}
                  />
                  <Moon
                    className={`absolute w-4 h-4 text-blue-400 transition-all duration-300 ${
                      theme === 'dark' ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-0'
                    }`}
                  />
                </>
              )}
            </button>
            <button
              onClick={() => handleNav('register')}
              className="btn-luxury btn-primary-luxury px-6 py-2.5 text-sm font-medium"
            >
              Register Now
            </button>
          </div>

          {/* ── Mobile Hamburger ── */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="relative w-10 h-10 rounded-full flex items-center justify-center transition-colors duration-300 hover:bg-white/[0.06] border border-black/10 dark:border-white/10"
              aria-label="Toggle theme"
            >
              {mounted && (
                <>
                  <Sun
                    className={`absolute w-4 h-4 text-amber-500 transition-all duration-300 ${
                      theme === 'dark' ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100'
                    }`}
                  />
                  <Moon
                    className={`absolute w-4 h-4 text-blue-400 transition-all duration-300 ${
                      theme === 'dark' ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-0'
                    }`}
                  />
                </>
              )}
            </button>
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
                  const isActive = currentPage === link.page;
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
                      onClick={() => handleNav(link.page)}
                      className={`w-full text-left px-5 py-3.5 rounded-xl text-base font-medium transition-all duration-300 ${
                        isActive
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
                  onClick={() => handleNav('register')}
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