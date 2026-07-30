import React from 'react';

/**
 * GlowOrbs — animated background glow orbs for hero sections.
 * Renders two soft radial-gradient orbs (top + bottom) that fade in.
 *
 * Usage: place inside a `relative` container.
 */
export const GlowOrbs = React.memo(function GlowOrbs({
  className = '',
  topColor = 'rgba(110, 231, 255, 0.45)',
  bottomColor = 'rgba(99, 102, 241, 0.35)',
}: {
  className?: string;
  topColor?: string;
  bottomColor?: string;
}) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden z-0 ${className}`}>
      <div
        className="absolute left-1/2 top-0 h-[70vh] w-[70vh] -translate-x-1/2 -translate-y-1/3 rounded-full blur-[100px] animate-[onloadbgt_1.2s_ease-in-out_forwards]"
        style={{ background: `radial-gradient(circle, ${topColor} 0%, transparent 70%)`, opacity: 0.9 }}
      />
      <div
        className="absolute left-1/2 bottom-0 h-[55vh] w-[55vh] -translate-x-1/2 translate-y-1/3 rounded-full blur-[100px] animate-[onloadbgb_1.2s_ease-in-out_forwards]"
        style={{ background: `radial-gradient(circle, ${bottomColor} 0%, transparent 70%)`, opacity: 0.8 }}
      />
    </div>
  );
});
