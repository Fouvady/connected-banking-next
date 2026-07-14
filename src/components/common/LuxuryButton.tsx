'use client';

import { ReactNode, MouseEventHandler } from 'react';
import { motion } from 'framer-motion';
import { useNavigation } from '@/store/navigation';
import { GradientButton } from '@/components/ui/gradient-button';
import type { PageName } from '@/types';

interface LuxuryButtonProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
  href?: string;
}

const variantMap: Record<string, 'default' | 'variant'> = {
  primary: 'variant',
  secondary: 'default',
  outline: 'default',
};

export default function LuxuryButton({
  children,
  variant = 'primary',
  size = 'md',
  onClick,
  className = '',
  href,
}: LuxuryButtonProps) {
  const { navigate } = useNavigation();

  const handleClick: MouseEventHandler<HTMLButtonElement> = (e) => {
    if (href) {
      navigate(href as PageName);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    onClick?.(e);
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.15 }}
    >
      <GradientButton
        variant={variantMap[variant]}
        size={size}
        className={className}
        onClick={handleClick}
      >
        {children}
      </GradientButton>
    </motion.div>
  );
}