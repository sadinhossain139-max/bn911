"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import { AIAssistantWidget } from "@/components/ai/AIAssistantWidget";
import { Footer } from "@/components/layout/Footer";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { AppDownloadModal } from "@/components/lobby/AppDownloadModal";
import { AppDownloadStrip } from "@/components/lobby/AppDownloadStrip";
import { NoticeBoardModal } from "@/components/lobby/NoticeBoardModal";
import { NotificationSystemOverlay } from "@/components/lobby/NotificationSystemOverlay";
import { SurpriseBonusFab } from "@/components/lobby/SurpriseBonusFab";
import { RewardCenterModal } from "@/components/rewards/RewardCenterModal";
import { Toaster } from "@/components/ui/toast";
import { DepositModal } from "@/components/wallet/DepositModal";
import { WithdrawModal } from "@/components/wallet/WithdrawModal";
import {
  clearAuthTokens,
  getMe,
  getNotifications,
  getResponsibleGamingSettings,
  getStoredAccessToken,
  IS_LIVE_API,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const isFullScreenGame =
    pathname.startsWith("/game/") ||
    pathname === "/crash" ||
    pathname.startsWith("/crash/");

  const isEmeraldRoute =
    pathname === "/" ||
    pathname.startsWith("/promotions") ||
    pathname.startsWith("/vip");

  const isRgRoute = pathname.startsWith("/responsible-gaming");
  const isDedicatedSubpage =
    pathname === "/deposit" ||
    pathname === "/withdraw" ||
    pathname === "/rebate" ||
    pathname === "/wallet" ||
    pathname === "/account" ||
    pathname === "/report" ||
    pathname === "/security" ||
    pathname === "/referral" ||
    pathname === "/checkin";

  const hasCustomMobileHeader =
    pathname === "/profile" || pathname === "/rewards" || isDedicatedSubpage;

  const depositModalOpen = useAppStore((state) => state.depositModalOpen);
  const setDepositModalOpen = useAppStore((state) => state.setDepositModalOpen);
  const withdrawModalOpen = useAppStore((state) => state.withdrawModalOpen);
  const setWithdrawModalOpen = useAppStore(
    (state) => state.setWithdrawModalOpen
  );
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

  if (isFullScreenGame) {
    return (
      <div className="min-h-[100dvh] w-full bg-black text-white">
        {children}
        <Toaster />
      </div>
    );
  }

  const themeClass = isRgRoute
    ? "rg-calm-theme"
    : isEmeraldRoute
      ? "emerald-lobby-theme"
      : "clean-white-theme";

  return (
    <div
      className={cn(
        themeClass,
        "flex min-h-[100dvh] w-full max-w-full flex-col overflow-x-clip bg-background text-foreground"
      )}
    >
      {pathname === "/" ? <AppDownloadStrip /> : null}

      <div className={cn(hasCustomMobileHeader && "hidden lg:block")}>
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
      </div>

      <div className="flex min-h-[calc(100dvh-3.5rem)] w-full max-w-full flex-1 sm:min-h-[calc(100dvh-4rem)]">
        <Sidebar />

        <div className="flex min-w-0 max-w-full flex-1 flex-col overflow-x-clip">
          <main
            className={cn(
              "mx-auto w-full max-w-7xl flex-1",
              hasCustomMobileHeader
                ? "px-0 py-0 lg:px-8 lg:py-6"
                : "px-3 py-3 sm:px-5 sm:py-6 lg:px-8"
            )}
          >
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

      <WithdrawModal
        open={withdrawModalOpen}
        onClose={() => setWithdrawModalOpen(false)}
      />

      <AppDownloadModal />

      {!isRgRoute ? (
        <>
          <NoticeBoardModal />
          <NotificationSystemOverlay />
          {!isDedicatedSubpage ? <SurpriseBonusFab /> : null}
          <RewardCenterModal />
        </>
      ) : null}

      <Toaster />

      {!isDedicatedSubpage ? <AIAssistantWidget /> : null}
    </div>
  );
}
