'use client';

import { ReactNode, MouseEventHandler } from 'react';
import { motion } from 'framer-motion';
import { useNavigation } from '@/store/navigation';
import type { PageName } from '@/types';

interface LuxuryButtonProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  onClick?: MouseEventHandler<HTMLDivElement>;
  className?: string;
  href?: string;
}

const sizeClasses: Record<string, string> = {
  sm: 'px-5 py-2 text-xs',
  md: 'px-7 py-3 text-sm',
  lg: 'px-9 py-4 text-base',
};

const variantClasses: Record<string, string> = {
  primary: 'btn-primary-luxury',
  secondary: '',
  outline: 'bg-transparent border-foreground/20 hover:border-foreground/40',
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

  const handleClick: MouseEventHandler<HTMLDivElement> = (e) => {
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
      className={`btn-luxury inline-flex items-center justify-center gap-2 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick(e as unknown as React.MouseEvent<HTMLDivElement>);
        }
      }}
    >
      {children}
    </motion.div>
  );
}