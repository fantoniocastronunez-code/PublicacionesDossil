import { create } from 'zustand';

export const useAssistantStore = create((set) => ({
  isOpen: false,
  pendingPrompt: null,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  setOpen: (val) => set({ isOpen: Boolean(val) }),
  ask: (prompt) => set({ isOpen: true, pendingPrompt: String(prompt || '').trim() || null }),
  clearPendingPrompt: () => set({ pendingPrompt: null }),
}));
