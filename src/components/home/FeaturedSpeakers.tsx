'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { speakers } from '@/lib/data';
import { useScrollReveal } from '@/hooks/use-animations';
import { CometCard } from '@/components/ui/comet-card';

const featuredSpeakers = speakers.filter((s) => s.featured);

export default function FeaturedSpeakers() {
  const { ref, isVisible } = useScrollReveal(0.1);

  return (
    <section id="speakers" className="relative py-32 px-4" ref={ref}>
      <div className="section-divider max-w-7xl mx-auto mb-32" />
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
          animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-20"
        >
          <p className="section-label mb-4">
            World-Class Speakers
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-[-0.04em] gradient-text mb-6">
            Featured Speakers
          </h2>
          <p className="text-base md:text-[22px] text-[#C6D0E0] max-w-xl mx-auto">
            Industry leaders shaping the future of banking
          </p>
        </motion.div>

        <div className="flex flex-wrap justify-center gap-6 md:gap-8 lg:gap-10">
          {featuredSpeakers.map((speaker, i) => (
            <motion.div
              key={speaker.id}
              initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
              animate={isVisible ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
              transition={{ duration: 0.7, delay: i * 0.12 }}
            >
              <CometCard className="my-6 md:my-10">
                <div
                  className="group flex w-72 sm:w-80 cursor-pointer flex-col items-stretch rounded-[16px] border border-foreground/[0.06] bg-[#141414] p-2 sm:p-2.5 glow-border"
                  style={{
                    transformStyle: 'preserve-3d',
                    '--glow-bg': '#141414',
                  } as React.CSSProperties}
                >
                  {/* Photo */}
                  <div className="mx-1.5 sm:mx-2 flex-1">
                    <div className="relative mt-1 sm:mt-2 aspect-[3/4] w-full">
                      <Image
                        loading="lazy"
                        className="absolute inset-0 h-full w-full rounded-[12px] bg-[#0a0a0a] object-cover grayscale group-hover:grayscale-0 transition-[filter] duration-700"
                        alt={speaker.name}
                        src={speaker.photo}
                        fill
                        unoptimized
                        style={{
                          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Info bar */}
                  <div className="mt-2 sm:mt-2.5 flex flex-shrink-0 items-center justify-between px-4 py-3 sm:px-5 sm:py-3.5">
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold card-title leading-tight">
                        {speaker.name}
                      </span>
                      <span className="card-description mt-0.5 leading-tight">
                        {speaker.title}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground/50 font-mono uppercase">
                      {speaker.country}
                    </span>
                  </div>
                </div>
              </CometCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}