import { create } from "zustand";

type ViewMode = "list" | "kanban";

interface TicketStore {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  filters: {
    status?: string;
    priority?: string;
    assignee_id?: string;
  };
  setFilter: (key: string, value: string | undefined) => void;
  clearFilters: () => void;
}

export const useTicketStore = create<TicketStore>((set) => ({
  viewMode: "list",
  setViewMode: (mode) => set({ viewMode: mode }),
  filters: {},
  setFilter: (key, value) =>
    set((state) => ({
      filters: { ...state.filters, [key]: value },
    })),
  clearFilters: () => set({ filters: {} }),
}));