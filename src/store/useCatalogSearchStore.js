import { create } from 'zustand';

export const useCatalogSearchStore = create((set) => ({
  searchTerm: '',
  setSearchTerm: (value) => set({ searchTerm: value }),
  clearSearch: () => set({ searchTerm: '' }),
}));
