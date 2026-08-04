'use client';

import { useState, useEffect, useRef, useCallback, startTransition } from 'react';
import { createPortal } from 'react-dom';
import { motion, useMotionValue, useSpring } from 'framer-motion';

type CursorTheme =
  | 'Original Invert'
  | 'Monochrome'
  | 'Neon Pink'
  | 'Cyber Blue'
  | 'Sunset'
  | 'Forest'
  | 'Ocean';

interface MagicBlendCursorProps {
  /** Preset visual theme */
  theme?: CursorTheme;
  /** Base opacity (0-1) */
  opacity?: number;
  /** Scale multiplier when hovering clickable elements */
  hoverScale?: number;
  /** Spring damping (lower = bouncier) */
  damping?: number;
  /** Spring stiffness (higher = snappier) */
  stiffness?: number;
  /** Spring mass */
  mass?: number;
  /** Cursor diameter in px */
  size?: number;
  /** Hide on touch devices */
  hideOnTouch?: boolean;
}

interface ThemeConfig {
  color: string;
  backdropFilter: string;
  mixBlendMode: string;
  borderColor?: string;
  borderWidth?: number;
}

const THEMES: Record<CursorTheme, ThemeConfig> = {
  'Original Invert': {
    color: '#FFFFFF',
    backdropFilter: 'none',
    mixBlendMode: 'difference',
  },
  Monochrome: {
    color: 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'invert(100%) grayscale(100%) contrast(1.2)',
    mixBlendMode: 'normal',
  },
  Sunset: {
    color: 'rgba(255, 107, 53, 0.7)',
    backdropFilter: 'invert(100%) grayscale(100%) contrast(1.2)',
    mixBlendMode: 'normal',
  },
  Forest: {
    color: 'rgba(46, 204, 113, 0.6)',
    backdropFilter: 'invert(100%) grayscale(100%) contrast(1.2)',
    mixBlendMode: 'normal',
  },
  Ocean: {
    color: 'rgba(52, 152, 219, 0.6)',
    backdropFilter: 'invert(100%) grayscale(100%) contrast(1.2)',
    mixBlendMode: 'normal',
  },
  'Neon Pink': {
    color: 'rgba(255, 0, 255, 0.6)',
    backdropFilter: 'invert(100%) grayscale(100%) contrast(1.2)',
    mixBlendMode: 'normal',
  },
  'Cyber Blue': {
    color: 'rgba(0, 229, 255, 0.6)',
    backdropFilter: 'invert(100%) grayscale(100%) contrast(1.2)',
    mixBlendMode: 'normal',
    borderColor: 'rgba(0, 229, 255, 0.3)',
    borderWidth: 1,
  },
};

/** Detect if device has a coarse pointer (touch) */
function useIsTouchDevice(hideOnTouch: boolean): boolean {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    if (!hideOnTouch) return;
    const mql = window.matchMedia('(pointer: coarse)');
    const update = () => setIsTouch(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, [hideOnTouch]);

  return isTouch;
}

/**
 * MagicBlendCursor — Fluid physics-driven cursor with blend mode effects.
 *
 * Replaces the default pointer with a circle that:
 * - Trails the mouse via Framer Motion springs
 * - Inverts/applies themed filters to content beneath it
 * - Grows on hover over clickable elements
 * - Rendered via React Portal to avoid z-index conflicts
 */
export function MagicBlendCursor({
  theme = 'Original Invert',
  opacity = 1,
  hoverScale = 1.5,
  damping = 28,
  stiffness = 280,
  mass = 0.5,
  size = 100,
  hideOnTouch = true,
}: MagicBlendCursorProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const isTouch = useIsTouchDevice(hideOnTouch);

  const mouseX = useMotionValue(-1000);
  const mouseY = useMotionValue(-1000);

  const springConfig = { damping, stiffness, mass };
  const springX = useSpring(mouseX, springConfig);
  const springY = useSpring(mouseY, springConfig);

  const themeConfig = THEMES[theme];

  // Mouse tracking + hover detection
  useEffect(() => {
    if (isTouch) return;

    const updateMousePosition = (e: MouseEvent) => {
      mouseX.set(e.clientX - size / 2);
      mouseY.set(e.clientY - size / 2);

      if (!visible) {
        setVisible(true);
      }
    };

    const checkHoverState = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      const isClickable =
        target.tagName === 'A' ||
        target.tagName === 'BUTTON' ||
        target.closest('a') !== null ||
        target.closest('button') !== null ||
        target.closest('[role="button"]') !== null ||
        target.closest('[role="link"]') !== null ||
        window.getComputedStyle(target).cursor === 'pointer';

      startTransition(() => {
        setIsHovered(isClickable);
      });
    };

    const handleMouseLeave = () => {
      setVisible(false);
    };

    const handleMouseEnter = () => {
      setVisible(true);
    };

    window.addEventListener('mousemove', updateMousePosition, { passive: true });
    window.addEventListener('mouseover', checkHoverState, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    document.documentElement.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      window.removeEventListener('mousemove', updateMousePosition);
      window.removeEventListener('mouseover', checkHoverState);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      document.documentElement.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [isTouch, mouseX, mouseY, size, visible]);

  // Hide native cursor globally when component is active
  useEffect(() => {
    if (isTouch) return;

    const style = document.createElement('style');
    style.textContent = `
      *, *::before, *::after {
        cursor: none !important;
      }
      @media (pointer: coarse) {
        *, *::before, *::after {
          cursor: auto !important;
        }
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, [isTouch]);

  // Don't render on touch devices
  if (isTouch) return null;

  const cursorElement = (
    <motion.div
      animate={{
        scale: isHovered ? hoverScale : 1,
        opacity: visible ? opacity : 0,
      }}
      transition={{
        scale: { type: 'spring', damping: 20, stiffness: 300 },
        opacity: { duration: 0.2 },
      }}
      style={{
        x: springX,
        y: springY,
        position: 'fixed',
        top: 0,
        left: 0,
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: themeConfig.color,
        mixBlendMode: themeConfig.mixBlendMode as React.CSSProperties['mixBlendMode'],
        backdropFilter:
          themeConfig.backdropFilter !== 'none'
            ? themeConfig.backdropFilter
            : undefined,
        WebkitBackdropFilter:
          themeConfig.backdropFilter !== 'none'
            ? themeConfig.backdropFilter
            : undefined,
        pointerEvents: 'none',
        zIndex: 999999,
        willChange: 'transform',
        borderColor: themeConfig.borderColor,
        borderWidth: themeConfig.borderWidth,
        borderStyle: themeConfig.borderWidth ? 'solid' : 'none',
        boxShadow:
          theme === 'Cyber Blue'
            ? '0 0 40px rgba(0, 229, 255, 0.15), 0 0 80px rgba(0, 229, 255, 0.05)'
            : theme === 'Neon Pink'
            ? '0 0 40px rgba(255, 0, 255, 0.15)'
            : theme === 'Original Invert'
            ? '0 0 60px rgba(255,255,255,0.08)'
            : undefined,
      }}
    />
  );

  return createPortal(cursorElement, document.body);
}
