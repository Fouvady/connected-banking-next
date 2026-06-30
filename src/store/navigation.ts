import { create } from 'zustand';
import type { PageName } from '@/types';

interface NavigationState {
  currentPage: PageName;
  previousPage: PageName;
  isTransitioning: boolean;
  navigate: (page: PageName) => void;
  goBack: () => void;
}

export const useNavigation = create<NavigationState>((set) => ({
  currentPage: 'home',
  previousPage: 'home',
  isTransitioning: false,
  navigate: (page: PageName) =>
    set((state) => ({
      previousPage: state.currentPage,
      currentPage: page,
      isTransitioning: true,
    })),
  goBack: () =>
    set((state) => ({
      currentPage: state.previousPage,
      previousPage: state.currentPage,
      isTransitioning: true,
    })),
}));