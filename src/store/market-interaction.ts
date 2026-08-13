import { create } from 'zustand';

/**
 * Shared state for bidirectional globe ↔ market card interaction.
 * - Cards write hoveredRegion when user hovers a card
 * - Globe reads hoveredRegion to highlight the matching marker
 * - Globe writes hoveredRegion when user hovers a globe marker
 * - Cards read hoveredRegion to highlight the matching card
 */

interface MarketInteractionState {
  /** Index of the currently hovered region (0-7), or null */
  hoveredRegionIndex: number | null;
  /** Index of the currently selected/active region, or null */
  selectedRegionIndex: number | null;
  /** Source of the hover: 'card' or 'globe' */
  hoverSource: 'card' | 'globe' | null;

  setHoveredRegion: (index: number | null, source?: 'card' | 'globe') => void;
  setSelectedRegion: (index: number | null) => void;
}

export const useMarketInteraction = create<MarketInteractionState>((set) => ({
  hoveredRegionIndex: null,
  selectedRegionIndex: null,
  hoverSource: null,

  setHoveredRegion: (index, source = 'card') =>
    set({
      hoveredRegionIndex: index,
      hoverSource: index !== null ? source : null,
    }),

  setSelectedRegion: (index) =>
    set({ selectedRegionIndex: index }),
}));

/* ═══════════════════════════════════════════════════════════════════
   Globe ↔ Region Mapping

   Globe markers: 0=London, 1=Dubai, 2=Riyadh, 3=Nairobi,
                 4=Johannesburg, 5=Lagos, 6=Cairo, 7=Mumbai, 8=Tel Aviv
   Regions:      0=Egypt, 1=Kenya, 2=Ethiopia, 3=Ghana,
                 4=SouthAfrica, 5=Oman, 6=SaudiArabia, 7=Turkey
   ═══════════════════════════════════════════════════════════════════ */

/** Region index → Globe marker index (undefined if no marker) */
export const REGION_TO_GLOBE_MARKER: Record<number, number | undefined> = {
  0: 6, // Egypt → Cairo
  1: 3, // Kenya → Nairobi
  4: 4, // South Africa → Johannesburg
  6: 2, // Saudi Arabia → Riyadh
};

/** Globe marker index → Region index (undefined if no match) */
export const GLOBE_MARKER_TO_REGION: Record<number, number | undefined> = {
  2: 6, // Riyadh → Saudi Arabia
  3: 1, // Nairobi → Kenya
  4: 4, // Johannesburg → South Africa
  6: 0, // Cairo → Egypt
};
