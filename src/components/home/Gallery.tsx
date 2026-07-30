'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useNavigation } from '@/store/navigation';
import { GradientButton } from '@/components/ui/gradient-button';
import {
  ContainerScroll,
  ContainerSticky,
  GalleryContainer,
  GalleryCol,
  ContainerStagger,
  ContainerAnimated,
} from '@/components/ui/animated-gallery';

// Summit-themed gallery images organized in 3 columns
const IMAGES_COL_1 = [
  'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=900&auto=format&fit=crop&q=60',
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

export default function Gallery() {
  const navigate = useNavigation((s) => s.navigate);

  return (
    <section id="gallery" className="relative">
      <div className="section-divider max-w-7xl mx-auto mb-32" />

      {/* Header — blur-in staggered */}
      <ContainerStagger className="relative z-[9999] -mb-12 place-self-center px-6 pb-4 text-center">
        <ContainerAnimated>
          <motion.div
            initial={{ opacity: 0.4 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
          >
            <p className="section-label mb-4">
              Relive The Moments
            </p>
          </motion.div>
        </ContainerAnimated>
        <ContainerAnimated>
          <motion.div
            initial={{ opacity: 0.4 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl lg:text-6xl editorial-heading mb-6">
              Gallery
            </h2>
          </motion.div>
        </ContainerAnimated>
        <ContainerAnimated>
          <motion.div
            initial={{ opacity: 0.4 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
          >
            <p className="body-text-lg max-w-xl mx-auto">
              Moments from our past events across the region
            </p>
          </motion.div>
        </ContainerAnimated>
      </ContainerStagger>

      {/* Ambient glow behind gallery */}
      <div
        className="pointer-events-none absolute z-10 h-[70vh] w-full [contain:layout_style]"
        style={{
          background:
            'linear-gradient(to right, rgba(110,231,255,0.15), rgba(110,231,255,0.08), rgba(110,231,255,0.15))',
          filter: 'blur(84px)',
          mixBlendMode: 'screen',
        }}
      />

      {/* ── 3D Scroll-Driven Gallery ── */}
      <ContainerScroll className="relative h-[350vh]">
        <ContainerSticky className="h-svh px-4 md:px-12">
          <GalleryContainer className="p-2">
            <GalleryCol yRange={['-10%', '2%']} className="-mt-2">
              {IMAGES_COL_1.map((imageUrl, index) => (
                <div
                  key={index}
                  className="glow-border rounded-lg overflow-hidden"
                  style={{ '--glow-bg': '#0a0a0a' } as React.CSSProperties}
                >
                  <img
                    className="aspect-video block h-auto max-h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                    sizes="(max-width: 768px) 100vw, 33vw"
                    src={imageUrl}
                    alt={`Summit moment ${index + 1}`}
                  />
                </div>
              ))}
            </GalleryCol>
            <GalleryCol className="mt-[-50%]" yRange={['15%', '5%']}>
              {IMAGES_COL_2.map((imageUrl, index) => (
                <div
                  key={index}
                  className="glow-border rounded-lg overflow-hidden"
                  style={{ '--glow-bg': '#0a0a0a' } as React.CSSProperties}
                >
                  <img
                    className="aspect-video block h-auto max-h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                    sizes="(max-width: 768px) 100vw, 33vw"
                    src={imageUrl}
                    alt={`Summit moment ${index + 5}`}
                  />
                </div>
              ))}
            </GalleryCol>
            <GalleryCol yRange={['-10%', '2%']} className="-mt-2">
              {IMAGES_COL_3.map((imageUrl, index) => (
                <div
                  key={index}
                  className="glow-border rounded-lg overflow-hidden"
                  style={{ '--glow-bg': '#0a0a0a' } as React.CSSProperties}
                >
                  <img
                    className="aspect-video block h-auto max-h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                    sizes="(max-width: 768px) 100vw, 33vw"
                    src={imageUrl}
                    alt={`Summit moment ${index + 9}`}
                  />
                </div>
              ))}
            </GalleryCol>
          </GalleryContainer>
        </ContainerSticky>
      </ContainerScroll>

      {/* View All CTA */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.8 }}
        className="relative z-20 text-center py-16"
      >
        <GradientButton
          variant="variant"
          onClick={() => navigate('gallery')}
          className="inline-flex items-center gap-2 px-8 py-3"
        >
          View Full Gallery
          <ArrowRight className="w-4 h-4" />
        </GradientButton>
      </motion.div>
    </section>
  );
}