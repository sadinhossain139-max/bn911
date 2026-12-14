"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import {
  getBalance,
  IS_LIVE_API,
  logout,
  markAllNotificationsReadRemote,
  markNotificationReadRemote,
} from "@/lib/api";
import {
  DEFAULT_DEMO_USER,
  INITIAL_NOTIFICATIONS,
  INITIAL_RG_SETTINGS,
  INITIAL_WALLET_BALANCE,
} from "@/lib/mock-data";
import type {
  KycStatus,
  NotificationItem,
  ResponsibleGamingSettings,
  UserProfile,
  WalletBalance,
} from "@/lib/types";

export interface SignInPayload {
  username?: string;
  displayName?: string;
  email?: string | null;
  phone?: string;
  accountNumber?: string;
  kycStatus?: KycStatus;
  isAgeVerified?: boolean;
}

interface PersistedPreferences {
  hideBalance: boolean;
  favorites: string[];
  recentlyPlayed: string[];
  sidebarCollapsed: boolean;
}

const ZERO_BALANCE: WalletBalance = {
  availableBDT: 0,
  bonusBDT: 0,
  lockedBDT: 0,
  currency: "BDT",
  lastSyncedAt: "",
};

export interface AppStoreState extends PersistedPreferences {
  // Auth
  isAuthenticated: boolean;
  authHydrating: boolean;
  setAuthHydrating: (hydrating: boolean) => void;
  user: UserProfile | null;
  signIn: (payload?: SignInPayload) => void;
  setUser: (user: UserProfile | null) => void;
  signOut: () => void;
  setKycStatus: (status: KycStatus) => void;

  // Seamless Wallet Mirror
  balance: WalletBalance;
  toggleHideBalance: () => void;
  setBalance: (balance: WalletBalance) => void;
  syncBalanceFromServer: () => Promise<WalletBalance>;

  // Discovery & UX
  toggleFavorite: (slug: string) => void;
  addRecentlyPlayed: (slug: string) => void;
  toggleSidebar: () => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;

  // Global Overlays & Signals
  depositModalOpen: boolean;
  setDepositModalOpen: (open: boolean) => void;
  withdrawModalOpen: boolean;
  setWithdrawModalOpen: (open: boolean) => void;
  appDownloadModalOpen: boolean;
  setAppDownloadModalOpen: (open: boolean) => void;
  luckyWheelOpen: boolean;
  setLuckyWheelOpen: (open: boolean) => void;
  aiWidgetOpen: boolean;
  setAiWidgetOpen: (open: boolean) => void;
  noticeBoardOpen: boolean;
  setNoticeBoardOpen: (open: boolean) => void;

  // Notifications
  notifications: NotificationItem[];
  setNotifications: (items: NotificationItem[]) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Responsible Gaming
  rgSettings: ResponsibleGamingSettings;
  setRgSettings: (settings: ResponsibleGamingSettings) => void;
  sessionStartedAt: number;
  initSessionTimer: () => void;
}

const MAX_RECENTLY_PLAYED = 10;

export const useAppStore = create<AppStoreState>()(
  persist(
    (set, get) => ({
      // Auth — ZERO mock flash in live mode!
      isAuthenticated: !IS_LIVE_API,
      authHydrating: IS_LIVE_API,
      setAuthHydrating: (authHydrating) => set({ authHydrating }),
      user: IS_LIVE_API
        ? null
        : {
            ...DEFAULT_DEMO_USER,
            isAdmin: true,
            referralCode: "BN911PRO",
            accountNumber: "91148291",
            hasWithdrawPassword: false,
          },
      signIn: (payload) => {
        if (
          !payload ||
          (!payload.username &&
            !payload.email &&
            !payload.displayName &&
            !payload.phone &&
            !payload.accountNumber)
        ) {
          set({
            isAuthenticated: true,
            user: {
              ...DEFAULT_DEMO_USER,
              isAdmin: true,
              referralCode: "BN911PRO",
              accountNumber: "91148291",
              hasWithdrawPassword: false,
            },
          });
          return;
        }

        const now = new Date().toISOString();
        const accountNumber = payload.accountNumber?.trim() || "91148291";
        const username =
          payload.username?.trim() ||
          payload.email?.split("@")[0]?.trim() ||
          (payload.accountNumber ? `BN${accountNumber}` : "") ||
          `BN${accountNumber}`;

        set({
          isAuthenticated: true,
          user: {
            ...DEFAULT_DEMO_USER,
            isAdmin: !IS_LIVE_API,
            referralCode: "BN911PRO",
            accountNumber,
            hasWithdrawPassword: false,
            username,
            displayName:
              payload.displayName?.trim() ||
              (payload.username?.trim()
                ? payload.username.trim()
                : `Player ${accountNumber.slice(-4)}`),
            email: payload.email === undefined ? null : payload.email,
            phone: payload.phone?.trim() || DEFAULT_DEMO_USER.phone,
            kycStatus: payload.kycStatus ?? DEFAULT_DEMO_USER.kycStatus,
            isAgeVerified:
              payload.isAgeVerified ?? DEFAULT_DEMO_USER.isAgeVerified,
            joinedAt: now,
          },
        });
      },
      setUser: (user) =>
        set({
          isAuthenticated: Boolean(user),
          user: user ? { ...user } : null,
        }),
      signOut: () => {
        if (IS_LIVE_API) {
          void logout();
        }
        set({
          isAuthenticated: false,
          user: null,
          balance: { ...ZERO_BALANCE },
          notifications: [],
          depositModalOpen: false,
          withdrawModalOpen: false,
        });
      },
      setKycStatus: (kycStatus) =>
        set((state) => ({
          user: state.user ? { ...state.user, kycStatus } : null,
        })),

      // Seamless Wallet Mirror — strictly ৳0.00 initial state in live mode
      balance: IS_LIVE_API ? { ...ZERO_BALANCE } : { ...INITIAL_WALLET_BALANCE },
      hideBalance: false,
      toggleHideBalance: () =>
        set((state) => ({ hideBalance: !state.hideBalance })),
      setBalance: (balance) => set({ balance: { ...balance } }),
      syncBalanceFromServer: async () => {
        const latest = await getBalance();
        set({ balance: latest });
        return latest;
      },

      // Discovery & UX
      favorites: IS_LIVE_API ? [] : ["super-ace", "aviator"],
      toggleFavorite: (slug) =>
        set((state) => {
          const exists = state.favorites.includes(slug);
          return {
            favorites: exists
              ? state.favorites.filter((item) => item !== slug)
              : [slug, ...state.favorites],
          };
        }),
      recentlyPlayed: [],
      addRecentlyPlayed: (slug) =>
        set((state) => {
          const deduped = state.recentlyPlayed.filter((item) => item !== slug);
          return {
            recentlyPlayed: [slug, ...deduped].slice(0, MAX_RECENTLY_PLAYED),
          };
        }),
      sidebarCollapsed: false,
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      globalSearch: "",
      setGlobalSearch: (q) => set({ globalSearch: q }),

      // Global Overlays & Signals
      depositModalOpen: false,
      setDepositModalOpen: (open) => set({ depositModalOpen: open }),
      withdrawModalOpen: false,
      setWithdrawModalOpen: (open) => set({ withdrawModalOpen: open }),
      appDownloadModalOpen: false,
      setAppDownloadModalOpen: (open) => set({ appDownloadModalOpen: open }),
      luckyWheelOpen: false,
      setLuckyWheelOpen: (open) => set({ luckyWheelOpen: open }),
      aiWidgetOpen: false,
      setAiWidgetOpen: (open) => set({ aiWidgetOpen: open }),
      noticeBoardOpen: false,
      setNoticeBoardOpen: (open) => set({ noticeBoardOpen: open }),

      // Notifications
      notifications: IS_LIVE_API
        ? []
        : INITIAL_NOTIFICATIONS.map((item) => ({ ...item })),
      setNotifications: (items) =>
        set({ notifications: items.map((item) => ({ ...item })) }),
      markNotificationRead: (id) => {
        if (IS_LIVE_API) {
          void markNotificationReadRemote(id).catch(() => undefined);
        }
        set((state) => ({
          notifications: state.notifications.map((item) =>
            item.id === id ? { ...item, read: true } : item
          ),
        }));
      },
      markAllNotificationsRead: () => {
        if (IS_LIVE_API) {
          void markAllNotificationsReadRemote().catch(() => undefined);
        }
        set((state) => ({
          notifications: state.notifications.map((item) => ({
            ...item,
            read: true,
          })),
        }));
      },

      // Responsible Gaming
      rgSettings: { ...INITIAL_RG_SETTINGS },
      setRgSettings: (settings) => set({ rgSettings: { ...settings } }),
      sessionStartedAt: 0,
      initSessionTimer: () => {
        if (get().sessionStartedAt === 0) {
          set({ sessionStartedAt: Date.now() });
        }
      },
    }),
    {
      name: "bn911-ui-preferences",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state): PersistedPreferences => ({
        hideBalance: state.hideBalance,
        favorites: state.favorites,
        recentlyPlayed: state.recentlyPlayed,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
