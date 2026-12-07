"use client";

import * as React from "react";

import { AIAssistantWidget } from "@/components/ai/AIAssistantWidget";
import { Footer } from "@/components/layout/Footer";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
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
  const setNotifications = useAppStore((state) => state.setNotifications);
  const setRgSettings = useAppStore((state) => state.setRgSettings);

  React.useEffect(() => {
    void useAppStore.persist.rehydrate();
    initSessionTimer();

    if (!IS_LIVE_API) {
      void syncBalanceFromServer();
      return;
    }

    const token = getStoredAccessToken();
    if (!token) {
      setUser(null);
      return;
    }

    let active = true;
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
      }
    })();

    return () => {
      active = false;
    };
  }, [initSessionTimer, syncBalanceFromServer, setUser, setNotifications, setRgSettings]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

      <div className="flex min-h-[calc(100vh-4rem)] flex-1">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8">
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

      <Toaster />

      <AIAssistantWidget />
    </div>
  );
}
