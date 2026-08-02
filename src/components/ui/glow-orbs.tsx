import React from 'react';

/**
 * GlowOrbs — animated background glow orbs for hero sections.
 * Renders two soft radial-gradient orbs (top + bottom) that fade in.
 *
 * The wrapper div handles X centering via Tailwind's translate,
 * while the inner div's animation uses the CSS translate property
 * for Y-only slide-in without conflicting with the centering.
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
      {/* Top orb — wrapper centers horizontally, inner div animates Y */}
      <div className="absolute left-1/2 top-0 -translate-x-1/2">
        <div
          className="h-[70vh] w-[70vh] rounded-full blur-[100px] animate-[onloadbgt_1.2s_ease-in-out_forwards]"
          style={{ background: `radial-gradient(circle, ${topColor} 0%, transparent 70%)`, opacity: 0.9 }}
        />
      </div>
      {/* Bottom orb — wrapper centers horizontally, inner div animates Y */}
      <div className="absolute left-1/2 bottom-0 -translate-x-1/2">
        <div
          className="h-[55vh] w-[55vh] rounded-full blur-[100px] animate-[onloadbgb_1.2s_ease-in-out_forwards]"
          style={{ background: `radial-gradient(circle, ${bottomColor} 0%, transparent 70%)`, opacity: 0.8 }}
        />
      </div>
    </div>
  );
});
