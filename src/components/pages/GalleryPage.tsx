'use client';

import { motion } from 'framer-motion';
import { Camera, ArrowLeft } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useNavigation } from '@/store/navigation';
import { GradientButton } from '@/components/ui/gradient-button';
import { GlowOrbs } from '@/components/ui/glow-orbs';
import {
  ContainerScroll,
  ContainerSticky,
  GalleryContainer,
  GalleryCol,
  ContainerStagger,
  ContainerAnimated,
} from '@/components/ui/animated-gallery';

const FloatingCardGallery = dynamic(() => import('@/components/ui/floating-card-gallery'), {
  ssr: false,
});

// Summit-themed gallery images organized in 3 columns
const IMAGES_COL_1 = [
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1560439514-4e9645039924?w=800&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=60',
];

const IMAGES_COL_2 = [
  'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1505236858219-8359eb29e329?w=800&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1591115765373-5207764f72e7?w=800&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800&auto=format&fit=crop&q=60',
];

const IMAGES_COL_3 = [
  'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=800&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1587825140708-dfaf18c4b138?w=800&auto=format&fit=crop&q=60',
];

const highlightCards = [
  {
    title: 'Opening Keynote — Nairobi',
    description: 'The future of digital banking in East Africa, featuring central bank governors.',
    fullDescription: 'The opening keynote at our Nairobi summit brought together central bank governors from Kenya, Tanzania, Uganda, and Rwanda to discuss the future of digital banking infrastructure in East Africa. The session highlighted cross-border payment innovations and regulatory frameworks driving financial inclusion.',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&auto=format&fit=crop&q=80',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    author: 'James Mwangi',
    category: 'Keynote',
    tags: ['Digital Banking', 'East Africa', 'Policy', 'Keynote'],
  },
  {
    title: 'Fintech Innovation Showcase',
    description: 'Groundbreaking fintech solutions transforming financial services across Africa.',
    fullDescription: 'Our annual innovation showcase featured 24 fintech startups demonstrating cutting-edge solutions in mobile payments, blockchain-based identity verification, AI-driven credit scoring, and embedded finance platforms. Three companies secured strategic partnerships with major banking institutions during the event.',
    image: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=600&auto=format&fit=crop&q=80',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    author: 'Amina Osman',
    category: 'Innovation',
    tags: ['Fintech', 'Startups', 'Innovation', 'Partnerships'],
  },
  {
    title: 'Regulatory Roundtable — Dubai',
    description: 'Central bank leaders discuss harmonized regulatory frameworks for the Middle East.',
    fullDescription: 'Senior regulators from the UAE, Saudi Arabia, Bahrain, and Oman convened in Dubai for an intimate roundtable discussion on creating harmonized regulatory frameworks for digital banking. The session produced a joint communique on open banking standards and digital currency pilots across the Gulf Cooperation Council.',
    image: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=600&auto=format&fit=crop&q=80',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
    author: 'Ahmed Al-Rashid',
    category: 'Regulation',
    tags: ['Regulation', 'Middle East', 'Open Banking', 'Policy'],
  },
  {
    title: 'Women in Banking Leadership',
    description: 'Celebrating and empowering women leaders reshaping Africa\'s financial landscape.',
    fullDescription: 'This landmark panel brought together 12 women CEOs and managing directors from leading banks across Africa and the Middle East. The discussion focused on breaking barriers in traditionally male-dominated leadership roles, mentoring the next generation, and the unique perspective women bring to digital transformation in banking.',
    image: 'https://images.unsplash.com/photo-1573455494060-c5595004fb6c?w=600&auto=format&fit=crop&q=80',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&auto=format&fit=crop&q=80',
    author: 'Fatima Al-Zahra',
    category: 'Leadership',
    tags: ['Women in Banking', 'Leadership', 'Diversity', 'Africa'],
  },
  {
    title: 'Cross-Border Payments Summit',
    description: 'Advancing instant cross-border payment infrastructure across 80+ countries.',
    fullDescription: 'The cross-border payments summit brought together payment network operators, correspondent banks, and central bank officials to chart the path toward instant, low-cost cross-border payments. Key announcements included new bilateral payment corridor agreements and the expansion of real-time gross settlement system interconnections.',
    image: 'https://images.unsplash.com/photo-1560439514-4e9645039924?w=600&auto=format&fit=crop&q=80',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    author: 'David Osei',
    category: 'Payments',
    tags: ['Cross-Border', 'Payments', 'Infrastructure', 'Settlement'],
  },
  {
    title: 'AI & Machine Learning in Finance',
    description: 'Practical applications of artificial intelligence transforming banking operations.',
    fullDescription: 'This technical deep-dive session showcased real-world AI implementations across African and Middle Eastern banks. Presentations covered fraud detection systems achieving 99.7% accuracy, AI-powered customer service handling 60% of routine inquiries, and machine learning models optimizing lending decisions for underserved populations.',
    image: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=600&auto=format&fit=crop&q=80',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80',
    author: 'Priya Sharma',
    category: 'Technology',
    tags: ['AI', 'Machine Learning', 'Fraud Detection', 'Automation'],
  },
];

export default function GalleryPage() {
  const navigate = useNavigation((s) => s.navigate);

  return (
    <div className="relative bg-background">
      <GlowOrbs />
      {/* Header Section - blur-in staggered */}
      <ContainerStagger className="relative z-[9999] -mb-12 place-self-center px-6 pt-32 pb-4 text-center">
        <ContainerAnimated>
          <button
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-white transition-colors mb-6 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </button>
        </ContainerAnimated>

        <ContainerAnimated>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-muted-foreground mb-6">
            <Camera className="w-4 h-4 text-cyan-400" />
            <span>12 Moments Captured</span>
          </div>
        </ContainerAnimated>

        <ContainerAnimated>
          <h1 className="text-4xl md:text-5xl lg:text-6xl illuminated-hero-text mb-4">
            Gallery
          </h1>
        </ContainerAnimated>

        <ContainerAnimated>
          <h2 className="text-3xl md:text-4xl font-extralight tracking-tight text-white mb-2 illuminated-section-heading">
            Relive The
          </h2>
        </ContainerAnimated>

        <ContainerAnimated>
          <h2 className="text-3xl md:text-4xl font-extralight tracking-tight mb-6 illuminated-section-heading">
            <span className="illuminated-hero-text--accent text-3xl md:text-4xl font-extralight tracking-tight mb-2">Summit Moments</span>
          </h2>
        </ContainerAnimated>

        <ContainerAnimated className="my-4">
          <p className="leading-normal tracking-tight text-muted-foreground text-sm md:text-base">
            Scroll to explore highlights from our events across
            <br className="hidden md:block" />{' '}
            Africa &amp; the Middle East — conferences, keynotes &amp; celebrations.
          </p>
        </ContainerAnimated>

        <ContainerAnimated className="flex justify-center gap-3 mt-6">
          <GradientButton
            className="gap-2 px-6 py-2.5 text-sm"
            onClick={() => navigate('register')}
          >
            <Camera className="size-4" />
            Register for Next Event
          </GradientButton>
          <GradientButton
            variant="variant" className="px-6 py-2.5 text-sm" onClick={() => navigate('events')}
          >
            View Events
          </GradientButton>
        </ContainerAnimated>
      </ContainerStagger>

      {/* Ambient glow behind gallery */}
      <div
        className="pointer-events-none absolute z-10 h-[70vh] w-full [contain:layout_style]"
        style={{
          background: 'linear-gradient(to right, rgba(6,182,212,0.15), rgba(37,99,235,0.15), rgba(6,182,212,0.15))',
          filter: 'blur(84px)',
          mixBlendMode: 'screen',
        }}
      />

      {/* ── Part 1: 3D Scroll-Driven Gallery ── */}
      <ContainerScroll className="relative h-[350vh]">
        <ContainerSticky className="h-svh px-4 md:px-12">
          <GalleryContainer className="p-2">
            <GalleryCol yRange={['-10%', '2%']} className="-mt-2">
              {IMAGES_COL_1.map((imageUrl, index) => (
                <img
                  key={index}
                  className="aspect-video block h-auto max-h-full w-full rounded-md object-cover shadow-2xl"
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  src={imageUrl}
                  alt={`Summit moment ${index + 1}`}
                />
              ))}
            </GalleryCol>
            <GalleryCol className="mt-[-50%]" yRange={['15%', '5%']}>
              {IMAGES_COL_2.map((imageUrl, index) => (
                <img
                  key={index}
                  className="aspect-video block h-auto max-h-full w-full rounded-md object-cover shadow-2xl"
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  src={imageUrl}
                  alt={`Summit moment ${index + 5}`}
                />
              ))}
            </GalleryCol>
            <GalleryCol yRange={['-10%', '2%']} className="-mt-2">
              {IMAGES_COL_3.map((imageUrl, index) => (
                <img
                  key={index}
                  className="aspect-video block h-auto max-h-full w-full rounded-md object-cover shadow-2xl"
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  src={imageUrl}
                  alt={`Summit moment ${index + 9}`}
                />
              ))}
            </GalleryCol>
          </GalleryContainer>
        </ContainerSticky>
      </ContainerScroll>

      {/* ── Part 2: Floating Card Gallery — Summit Highlights ── */}
      <div className="relative">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="text-center pt-24 pb-8"
          >
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
              Featured Highlights
            </p>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-extralight tracking-tight illuminated-section-heading mb-4">
              Summit Spotlight
            </h2>
            <p className="text-muted-foreground text-sm md:text-base max-w-xl mx-auto">
              Key moments and breakthrough sessions from our most impactful events
            </p>
          </motion.div>
        </div>

        <FloatingCardGallery
          cards={highlightCards}
          accentColor="rgba(6, 182, 212, 0.5)"
          maxCards={6}
        />
      </div>

      {/* Bottom CTA */}
      <div className="relative py-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="max-w-xl mx-auto px-6"
        >
          <h3 className="text-2xl md:text-3xl font-extralight tracking-tight mb-4 illuminated-section-heading">
            Be Part of the <span className="illuminated-hero-text--accent">Next Chapter</span>
          </h3>
          <p className="text-muted-foreground text-sm mb-8">
            Register for our upcoming summits and experience these moments firsthand.
          </p>
          <div className="flex justify-center gap-3">
            <GradientButton
              className="gap-2 px-6 py-2.5 text-sm"
              onClick={() => navigate('register')}
            >
              Register Now
            </GradientButton>
            <GradientButton variant="variant" size="sm" onClick={() => navigate('contact')}>
              Get in Touch
            </GradientButton>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
