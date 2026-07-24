'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * LazySection — wraps a heavy section and only mounts it when
 * it enters (or is about to enter) the viewport.
 * This prevents multiple WebGL contexts from initializing at once.
 */
export function LazySection({
  children,
  rootMargin = '200px',
  className = '',
}: {
  children: ReactNode;
  rootMargin?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div ref={ref} className={className}>
      {visible ? children : null}
    </div>
  );
}
