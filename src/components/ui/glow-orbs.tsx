/**
 * GlowOrbs — animated background glow orbs for hero sections.
 * Renders two soft radial-gradient orbs (top + bottom) that fade in.
 *
 * Usage: place inside a `relative` container.
 */
export function GlowOrbs({
  className = '',
  topColor = 'rgba(110, 231, 255, 0.30)',
  bottomColor = 'rgba(99, 102, 241, 0.20)',
}: {
  className?: string;
  topColor?: string;
  bottomColor?: string;
}) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div
        className="absolute left-1/2 top-0 h-[60vh] w-[60vh] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50 blur-[80px] animate-[onloadbgt_1.2s_ease-in-out_forwards]"
        style={{ background: `radial-gradient(circle, ${topColor} 0%, transparent 70%)` }}
      />
      <div
        className="absolute left-1/2 bottom-0 h-[50vh] w-[50vh] -translate-x-1/2 translate-y-1/2 rounded-full opacity-40 blur-[80px] animate-[onloadbgb_1.2s_ease-in-out_forwards]"
        style={{ background: `radial-gradient(circle, ${bottomColor} 0%, transparent 70%)` }}
      />
    </div>
  );
}
