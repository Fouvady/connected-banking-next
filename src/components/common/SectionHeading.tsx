'use client';

import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useScrollReveal } from '@/hooks/use-animations';

interface SectionHeadingProps {
  label?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  className?: string;
  children?: ReactNode;
}

export default function SectionHeading({
  label,
  title,
  description,
  align = 'center',
  className = '',
  children,
}: SectionHeadingProps) {
  const { ref, isVisible } = useScrollReveal(0.2);

  const alignment = align === 'center' ? 'text-center items-center' : 'text-left items-start';

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`flex flex-col ${alignment} gap-4 mb-12 md:mb-16 ${className}`}
    >
      {label && (
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-muted-foreground">
          {label}
        </span>
      )}
      <h2 className="text-4xl md:text-5xl lg:text-6xl font-light leading-tight gradient-text">
        {title}
      </h2>
      {description && (
        <p
          className={`text-muted-foreground text-base md:text-lg leading-relaxed ${
            align === 'center' ? 'max-w-2xl mx-auto' : 'max-w-2xl'
          }`}
        >
          {description}
        </p>
      )}
      {children}
    </motion.div>
  );
}