import { create } from "zustand";

interface UIState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  activeChatUserId: string | null;
  openChat: (userId: string) => void;
  closeChat: () => void;

  notificationsOpen: boolean;
  toggleNotifications: () => void;
  closeNotifications: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  activeChatUserId: null,
  openChat: (userId) => set({ activeChatUserId: userId, notificationsOpen: false }),
  closeChat: () => set({ activeChatUserId: null }),

  notificationsOpen: false,
  toggleNotifications: () => set((s) => ({ notificationsOpen: !s.notificationsOpen, activeChatUserId: null })),
  closeNotifications: () => set({ notificationsOpen: false }),
}));
