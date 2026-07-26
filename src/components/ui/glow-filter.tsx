/**
 * GlowFilter — globally available SVG filter definition.
 * Mount once in layout.tsx; reference via `filter: url(#glow-cbs)`.
 *
 * Toned-down multi-layer cyan/blue glow for clean, premium illumination.
 * Tighter blur radii + lower opacities than the original illuminated-hero.
 */
export function GlowFilter() {
  return (
    <svg
      className="absolute h-0 w-0"
      aria-hidden="true"
      width="0"
      height="0"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <filter
          id="glow-cbs"
          colorInterpolationFilters="sRGB"
          x="-50%"
          y="-150%"
          width="200%"
          height="400%"
        >
          {/* Tight inner glow — sharp definition */}
          <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="b1" />
          {/* Mid glow — soft halo */}
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b2" />
          {/* Outer glow — wide atmospheric */}
          <feGaussianBlur in="SourceGraphic" stdDeviation="16" result="b3" />

          {/* Layer 1: Sharp white-cyan edge */}
          <feColorMatrix in="b1" result="l1c" type="matrix"
            values="0.85 0 0 0 0.10
                    0 0.95 0 0 0.05
                    0 0 1.00 0 0
                    0 0 0 0.55 0" />
          <feOffset in="l1c" result="l1" dx="0" dy="0" />

          {/* Layer 2: Mid cyan halo */}
          <feColorMatrix in="b2" result="l2c" type="matrix"
            values="0.40 0 0 0 0
                    0 0.80 0 0 0
                    0 0 1.00 0 0
                    0 0 0 0.45 0" />
          <feOffset in="l2c" result="l2" dx="0" dy="2" />

          {/* Layer 3: Wide atmospheric blue bloom */}
          <feColorMatrix in="b3" result="l3c" type="matrix"
            values="0.20 0 0 0 0
                    0 0.45 0 0 0
                    0 0 0.85 0 0
                    0 0 0 0.30 0" />
          <feOffset in="l3c" result="l3" dx="0" dy="6" />

          <feMerge>
            <feMergeNode in="l3" />
            <feMergeNode in="l2" />
            <feMergeNode in="l1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}
