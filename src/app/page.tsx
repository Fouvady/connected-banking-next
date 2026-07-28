'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigation } from '@/store/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { GradientButton } from '@/components/ui/gradient-button';
import { LazySection } from '@/components/ui/lazy-section';

// Homepage sections — above-fold loads immediately
import Hero from '@/components/home/Hero';
import UpcomingEvents from '@/components/home/UpcomingEvents';

// Below-fold sections — wrapped in LazySection for deferred mounting
import dynamic from 'next/dynamic';

const GlobalPresence = dynamic(() => import('@/components/home/GlobalPresence'));
const Statistics = dynamic(() => import('@/components/home/Statistics'));
const FeaturedSpeakers = dynamic(() => import('@/components/home/FeaturedSpeakers'));
const SponsorsMarquee = dynamic(() => import('@/components/home/SponsorsMarquee'));
const Gallery = dynamic(() => import('@/components/home/Gallery'));
const Testimonials = dynamic(() => import('@/components/home/Testimonials'));

// Page components — dynamic imports for code splitting
const AboutPage = dynamic(() => import('@/components/pages/AboutPage'));
const EventsPage = dynamic(() => import('@/components/pages/EventsPage'));
const RegionsPage = dynamic(() => import('@/components/pages/RegionsPage'));
const SponsorsPage = dynamic(() => import('@/components/pages/SponsorsPage'));
const SpeakersPage = dynamic(() => import('@/components/pages/SpeakersPage'));
const GalleryPage = dynamic(() => import('@/components/pages/GalleryPage'));
const ContactPage = dynamic(() => import('@/components/pages/ContactPage'));
const RegisterPage = dynamic(() => import('@/components/pages/RegisterPage'));
const RegionDetailPage = dynamic(() => import('@/components/pages/RegionDetailPage'));
const ImpactPage = dynamic(() => import('@/components/pages/ImpactPage'));

const LoadingScreen = dynamic(
  () => import('@/components/common/LoadingScreen'),
  { ssr: false }
);
import { regions, navLinks } from '@/lib/data';

// Global LineWaves background — single WebGL instance for all pages
const GlobalLineWaves = dynamic(
  () => import('@/components/ui/LineWaves').catch((err) => {
    console.error('[Global] Failed to load LineWaves:', err);
    return { default: () => null };
  }),
  { ssr: false, loading: () => null }
);
import type { PageName } from '@/types';

/** Section IDs that scroll on the homepage rather than navigating */
const SECTION_IDS = new Set(
  navLinks.filter((l) => l.sectionId).map((l) => l.sectionId!)
);

const regionSlugs = new Set(regions.map((r) => r.slug));

/** Memoized homepage — avoids recreating JSX tree on every render.
    Below-fold sections wrapped in LazySection to defer WebGL mounting. */
function HomePageSections() {
  return useMemo(() => (
    <>
      <Hero />
      <UpcomingEvents />
      <LazySection rootMargin="300px">
        <GlobalPresence />
      </LazySection>
      <LazySection rootMargin="300px">
        <Statistics />
      </LazySection>
      <LazySection rootMargin="200px">
        <FeaturedSpeakers />
      </LazySection>
      <LazySection rootMargin="200px">
        <SponsorsMarquee />
      </LazySection>
      <LazySection rootMargin="300px">
        <Gallery />
      </LazySection>
      <LazySection rootMargin="200px">
        <Testimonials />
      </LazySection>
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
      case 'impact':
        return <ImpactPage />;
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
              <GradientButton onClick={() => useNavigation.getState().navigate('home')}>
                Go Home
              </GradientButton>
            </div>
          </div>
        );
    }
  }, [currentPage, homeSections]);

  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={currentPage}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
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
      window.scrollTo({ top: 0, behavior: 'auto' });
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
          {/* Global LineWaves — cyan/blue diagonal wave lines on ALL pages */}
          <div className="fixed inset-0 z-0 opacity-40 pointer-events-none">
            <GlobalLineWaves
              speed={0.12}
              innerLineCount={10}
              outerLineCount={12}
              warpIntensity={0.4}
              rotation={-45}
              edgeFadeWidth={0.5}
              colorCycleSpeed={0.3}
              brightness={0.35}
              color1="#003bff"
              color2="#6EE7FF"
              color3="#e6e1eb"
              enableMouseInteraction={true}
              mouseInfluence={0.8}
            />
          </div>
          <Navbar />
          <div className="relative z-[1]">
            <PageContent />
            <Footer />
          </div>
        </>
      )}
    </div>
  );
}
