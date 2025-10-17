// stores/blogStore.ts
// A tiny Zustand store to share UI-only state across components.

import { create } from "zustand";

type BlogState = {
  selectedCategoryId: string | null;
  setSelectedCategoryId: (id: string | null) => void;
  editingPostId: string | null;
  setEditingPostId: (id: string | null) => void;
  isCategoryManagerOpen: boolean;
  setCategoryManagerOpen: (open: boolean) => void;
};

export const useBlogStore = create<BlogState>((set) => ({
  selectedCategoryId: null,
  setSelectedCategoryId: (id) => set({ selectedCategoryId: id }),
  editingPostId: null,
  setEditingPostId: (id) => set({ editingPostId: id }),
  isCategoryManagerOpen: false,
  setCategoryManagerOpen: (open) => set({ isCategoryManagerOpen: open }),
}));
