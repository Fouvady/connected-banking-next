'use client';

import { useState, useEffect, useCallback } from 'react';
import { useNavigation } from '@/store/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

// Homepage sections
import Hero from '@/components/home/Hero';
import GlobalPresence from '@/components/home/GlobalPresence';
import UpcomingEvents from '@/components/home/UpcomingEvents';
import Statistics from '@/components/home/Statistics';
import FeaturedSpeakers from '@/components/home/FeaturedSpeakers';
import SponsorsMarquee from '@/components/home/SponsorsMarquee';
import Gallery from '@/components/home/Gallery';
import Testimonials from '@/components/home/Testimonials';
import Newsletter from '@/components/home/Newsletter';

// Page components
import AboutPage from '@/components/pages/AboutPage';
import EventsPage from '@/components/pages/EventsPage';
import RegionsPage from '@/components/pages/RegionsPage';
import SponsorsPage from '@/components/pages/SponsorsPage';
import SpeakersPage from '@/components/pages/SpeakersPage';
import GalleryPage from '@/components/pages/GalleryPage';
import ContactPage from '@/components/pages/ContactPage';
import RegisterPage from '@/components/pages/RegisterPage';
import RegionDetailPage from '@/components/pages/RegionDetailPage';

import dynamic from 'next/dynamic';
import { regions, navLinks } from '@/lib/data';

/** Section IDs that scroll on the homepage rather than navigating */
const SECTION_IDS = new Set(
  navLinks.filter((l) => l.sectionId).map((l) => l.sectionId!)
);

const LoadingScreen = dynamic(
  () => import('@/components/common/LoadingScreen'),
  { ssr: false }
);
import type { PageName } from '@/types';

const regionSlugs = new Set(regions.map((r) => r.slug));

function getComponent(page: PageName) {
  switch (page) {
    case 'home':
      return (
        <>
          <Hero />
          <GlobalPresence />
          <UpcomingEvents />
          <Statistics />
          <FeaturedSpeakers />
          <SponsorsMarquee />
          <Gallery />
          <Testimonials />
          <Newsletter />
        </>
      );
    case 'about':
      return <AboutPage />;
    case 'events':
      return <EventsPage />;
    case 'regions':
      return <RegionsPage />;
    case 'sponsors':
      return <SponsorsPage />;
    case 'speakers':
      return <SpeakersPage />;
    case 'gallery':
      return <GalleryPage />;
    case 'contact':
      return <ContactPage />;
    case 'register':
      return <RegisterPage />;
    default:
      if (regionSlugs.has(page)) {
        return <RegionDetailPage slug={page} />;
      }
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-6xl font-extralight gradient-text mb-4">404</h1>
            <p className="text-neutral-400 mb-8">Page not found</p>
            <button
              onClick={() => useNavigation.getState().navigate('home')}
              className="btn-luxury btn-primary-luxury px-8 py-3"
            >
              Go Home
            </button>
          </div>
        </div>
      );
  }
}

function PageContent() {
  const currentPage = useNavigation((s) => s.currentPage);
  const component = getComponent(currentPage);

  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={currentPage}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        className="flex-1"
      >
        {component}
      </motion.main>
    </AnimatePresence>
  );
}

export default function HomePage() {
  const [showLoader, setShowLoader] = useState(true);
  const currentPage = useNavigation((s) => s.currentPage);

  const handleLoadComplete = useCallback(() => {
    setShowLoader(false);
    sessionStorage.setItem('cbs-loaded', '1');
  }, []);

  // Skip loader if already shown this session
  useEffect(() => {
    const alreadyLoaded = sessionStorage.getItem('cbs-loaded');
    if (alreadyLoaded) {
      const id = requestAnimationFrame(() => setShowLoader(false));
      return () => cancelAnimationFrame(id);
    }
  }, []);

  // Scroll to top on page change (skip homepage — scroll-spy handles it)
  useEffect(() => {
    if (currentPage !== 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentPage]);

  // Handle browser back/forward via hash
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace('#', '') || 'home';
      const { navigate } = useNavigation.getState();

      if (SECTION_IDS.has(hash)) {
        // Homepage section → navigate to home, then scroll to section
        if (useNavigation.getState().currentPage !== 'home') {
          navigate('home');
          // After the page transition renders, scroll to the section
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
            });
          });
        } else {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        navigate(hash);
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  // Update hash on navigation
  useEffect(() => {
    if (currentPage === 'home') {
      history.replaceState(null, '', window.location.pathname);
    } else {
      history.replaceState(null, '', `#${currentPage}`);
    }
  }, [currentPage]);

  return (
    <div className="noise-overlay">
      {showLoader && <LoadingScreen onComplete={handleLoadComplete} />}
      <Navbar />
      <PageContent />
      <Footer />
    </div>
  );
}