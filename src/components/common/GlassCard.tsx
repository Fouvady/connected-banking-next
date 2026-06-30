'use client';

import { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hoverEffect?: boolean;
}

export default function GlassCard({
  children,
  className = '',
  hoverEffect = true,
}: GlassCardProps) {
  if (!hoverEffect) {
    return (
      <div className={`glass rounded-2xl p-6 ${className}`}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={`glass rounded-2xl p-6 group cursor-default transition-colors duration-300 hover:border-foreground/[0.12] ${className}`}
    >
      {children}
    </motion.div>
  );
}