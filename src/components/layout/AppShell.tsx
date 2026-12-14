"use client";

import * as React from "react";

import { AIAssistantWidget } from "@/components/ai/AIAssistantWidget";
import { Footer } from "@/components/layout/Footer";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { NoticeBoardModal } from "@/components/lobby/NoticeBoardModal";
import { SurpriseBonusFab } from "@/components/lobby/SurpriseBonusFab";
import { Toaster } from "@/components/ui/toast";
import { DepositModal } from "@/components/wallet/DepositModal";
import {
  clearAuthTokens,
  getMe,
  getNotifications,
  getResponsibleGamingSettings,
  getStoredAccessToken,
  IS_LIVE_API,
} from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";

export interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const depositModalOpen = useAppStore((state) => state.depositModalOpen);
  const setDepositModalOpen = useAppStore((state) => state.setDepositModalOpen);
  const initSessionTimer = useAppStore((state) => state.initSessionTimer);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );
  const setUser = useAppStore((state) => state.setUser);
  const setAuthHydrating = useAppStore((state) => state.setAuthHydrating);
  const setNotifications = useAppStore((state) => state.setNotifications);
  const setRgSettings = useAppStore((state) => state.setRgSettings);

  React.useEffect(() => {
    void useAppStore.persist.rehydrate();
    initSessionTimer();

    if (!IS_LIVE_API) {
      setAuthHydrating(false);
      void syncBalanceFromServer();
      return;
    }

    const token = getStoredAccessToken();
    if (!token) {
      setUser(null);
      setAuthHydrating(false);
      return;
    }

    let active = true;
    setAuthHydrating(true);
    void (async () => {
      try {
        const profile = await getMe();
        if (!active) return;
        setUser(profile);
        const [, notifs, rg] = await Promise.all([
          syncBalanceFromServer().catch(() => null),
          getNotifications().catch(() => null),
          getResponsibleGamingSettings().catch(() => null),
        ]);
        if (!active) return;
        if (notifs) setNotifications(notifs);
        if (rg) setRgSettings(rg);
      } catch {
        clearAuthTokens();
        if (active) setUser(null);
      } finally {
        if (active) setAuthHydrating(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [
    initSessionTimer,
    syncBalanceFromServer,
    setUser,
    setAuthHydrating,
    setNotifications,
    setRgSettings,
  ]);

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-background text-foreground">
      <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

      <div className="flex min-h-[calc(100vh-3.5rem)] w-full max-w-full flex-1 sm:min-h-[calc(100vh-4rem)]">
        <Sidebar />

        <div className="flex min-w-0 max-w-full flex-1 flex-col overflow-x-clip">
          <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-3.5 sm:px-5 sm:py-6 lg:px-8">
            {children}
          </main>
          <Footer />
        </div>
      </div>

      <MobileTabBar
        drawerOpen={mobileMenuOpen}
        onOpenDrawer={() => setMobileMenuOpen(true)}
        onCloseDrawer={() => setMobileMenuOpen(false)}
      />

      <DepositModal
        open={depositModalOpen}
        onClose={() => setDepositModalOpen(false)}
      />

      <NoticeBoardModal />

      <SurpriseBonusFab />

      <Toaster />

      <AIAssistantWidget />
    </div>
  );
}
