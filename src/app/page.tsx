'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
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
// Page components — dynamic imports for code splitting
import dynamic from 'next/dynamic';

const AboutPage = dynamic(() => import('@/components/pages/AboutPage'));
const EventsPage = dynamic(() => import('@/components/pages/EventsPage'));
const RegionsPage = dynamic(() => import('@/components/pages/RegionsPage'));
const SponsorsPage = dynamic(() => import('@/components/pages/SponsorsPage'));
const SpeakersPage = dynamic(() => import('@/components/pages/SpeakersPage'));
const GalleryPage = dynamic(() => import('@/components/pages/GalleryPage'));
const ContactPage = dynamic(() => import('@/components/pages/ContactPage'));
const RegisterPage = dynamic(() => import('@/components/pages/RegisterPage'));
const RegionDetailPage = dynamic(() => import('@/components/pages/RegionDetailPage'));

const LoadingScreen = dynamic(
  () => import('@/components/common/LoadingScreen'),
  { ssr: false }
);
import { regions, navLinks } from '@/lib/data';
import type { PageName } from '@/types';

/** Section IDs that scroll on the homepage rather than navigating */
const SECTION_IDS = new Set(
  navLinks.filter((l) => l.sectionId).map((l) => l.sectionId!)
);

const regionSlugs = new Set(regions.map((r) => r.slug));

/** Memoized homepage — avoids recreating JSX tree on every render */
function HomePageSections() {
  return useMemo(() => (
    <>
      <Hero />
      <UpcomingEvents />
      <GlobalPresence />
      <Statistics />
      <FeaturedSpeakers />
      <SponsorsMarquee />
      <Gallery />
      <Testimonials />
    </>
  ), []);
}

function PageContent() {
  const currentPage = useNavigation((s) => s.currentPage);
  const homeSections = useMemo(() => <HomePageSections />, []);

  const pageComponent = useMemo(() => {
    switch (currentPage) {
      case 'home':
        return homeSections;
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
        if (regionSlugs.has(currentPage)) {
          return <RegionDetailPage slug={currentPage} />;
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
  }, [currentPage, homeSections]);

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
        {pageComponent}
      </motion.main>
    </AnimatePresence>
  );
}

export default function HomePage() {
  const [showLoader, setShowLoader] = useState(true);
  const currentPage = useNavigation((s) => s.currentPage);

  const handleLoadComplete = useCallback(() => {
    setShowLoader(false);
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
        if (useNavigation.getState().currentPage !== 'home') {
          navigate('home');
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
    <div style={{ background: '#000000', minHeight: '100vh' }}>
      {showLoader && <LoadingScreen onComplete={handleLoadComplete} />}
      {!showLoader && (
        <>
          <Navbar />
          <PageContent />
          <Footer />
        </>
      )}
    </div>
  );
}