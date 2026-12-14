"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Crown,
  Gem,
  Gift,
  Home,
  LogOut,
  Share2,
  Shield,
  ShieldCheck,
  X,
  Zap,
} from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import {
  isNavItemActive,
  NAV_GROUPS,
} from "@/components/layout/Sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export interface MobileTabBarProps {
  drawerOpen: boolean;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
}

function MobileTabsInner() {
  const pathname = usePathname();
  const notifications = useAppStore((state) => state.notifications);

  const unreadCount = React.useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const homeActive = pathname === "/";
  const promoActive =
    pathname === "/promotions" || pathname.startsWith("/promotions/");
  const inviteActive =
    pathname === "/referral" || pathname.startsWith("/referral/");
  const rewardActive =
    pathname === "/rewards" || pathname.startsWith("/rewards/");
  const memberActive =
    pathname === "/profile" || pathname.startsWith("/profile/");

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 rounded-t-[22px] border-t border-[#1A7D74]/60 bg-gradient-to-b from-[#0B544F] to-[#042B29] text-[#66D9CE] shadow-[0_-6px_24px_rgba(2,24,23,0.5)] backdrop-blur-md lg:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center px-1">
        {/* 1. Home */}
        <Link
          href="/"
          aria-current={homeActive ? "page" : undefined}
          className={cn(
            "relative flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors",
            homeActive ? "text-[#F5B82E]" : "text-[#66D9CE] hover:text-white"
          )}
        >
          <Home className="h-5 w-5" aria-hidden="true" />
          <span>Home</span>
          {homeActive ? (
            <span className="mt-0.5 h-[2.5px] w-9 rounded-full bg-[#F5B82E]" />
          ) : (
            <span className="mt-0.5 h-[2.5px] w-9" aria-hidden="true" />
          )}
        </Link>

        {/* 2. Promotion */}
        <Link
          href="/promotions"
          aria-current={promoActive ? "page" : undefined}
          className={cn(
            "relative flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors",
            promoActive ? "text-[#F5B82E]" : "text-[#66D9CE] hover:text-white"
          )}
        >
          <Gift className="h-5 w-5" aria-hidden="true" />
          <span>Promotion</span>
          {promoActive ? (
            <span className="mt-0.5 h-[2.5px] w-9 rounded-full bg-[#F5B82E]" />
          ) : (
            <span className="mt-0.5 h-[2.5px] w-9" aria-hidden="true" />
          )}
        </Link>

        {/* 3. Invite (Elevated glowing aqua-mint circular center tab) */}
        <div className="flex items-center justify-center">
          <Link
            href="/referral"
            aria-current={inviteActive ? "page" : undefined}
            aria-label="Invite Friends"
            className="-mt-5 flex flex-col items-center justify-center gap-0.5 focus-visible:outline-none"
          >
            <span
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#A7F3D0]/70 bg-gradient-to-br from-[#76FCE7] via-[#2EE6B8] to-[#0D9488] text-[#042E2C] shadow-[0_0_20px_rgba(46,230,184,0.65)] transition-transform active:scale-95",
                inviteActive && "ring-2 ring-[#F5B82E]"
              )}
            >
              <Share2 className="h-5 w-5 stroke-[2.2]" aria-hidden="true" />
            </span>
            <span
              className={cn(
                "text-[11px] font-bold",
                inviteActive ? "text-[#F5B82E]" : "text-[#66D9CE]"
              )}
            >
              Invite
            </span>
          </Link>
        </div>

        {/* 4. Reward (with red unread badge) */}
        <Link
          href="/rewards"
          aria-current={rewardActive ? "page" : undefined}
          className={cn(
            "relative flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors",
            rewardActive ? "text-[#F5B82E]" : "text-[#66D9CE] hover:text-white"
          )}
        >
          <span className="relative inline-flex">
            <Award className="h-5 w-5" aria-hidden="true" />
            {unreadCount > 0 ? (
              <span className="font-numeric absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-none text-white shadow">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </span>
          <span>Reward</span>
          {rewardActive ? (
            <span className="mt-0.5 h-[2.5px] w-9 rounded-full bg-[#F5B82E]" />
          ) : (
            <span className="mt-0.5 h-[2.5px] w-9" aria-hidden="true" />
          )}
        </Link>

        {/* 5. Member (direct link to White Member Center /profile) */}
        <Link
          href="/profile"
          aria-current={memberActive ? "page" : undefined}
          className={cn(
            "relative flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors",
            memberActive ? "text-[#F5B82E]" : "text-[#66D9CE] hover:text-white"
          )}
        >
          <Gem className="h-5 w-5" aria-hidden="true" />
          <span>Member</span>
          {memberActive ? (
            <span className="mt-0.5 h-[2.5px] w-9 rounded-full bg-[#F5B82E]" />
          ) : (
            <span className="mt-0.5 h-[2.5px] w-9" aria-hidden="true" />
          )}
        </Link>
      </div>
    </nav>
  );
}

function MobileDrawerLinks({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const isAdmin = useAppStore((state) => Boolean(state.user?.isAdmin));

  return (
    <nav
      aria-label="Mobile menu links"
      className="flex-1 space-y-5 overflow-y-auto px-4 py-4 scrollbar-thin"
    >
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.adminOnly || isAdmin
        );
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.title} className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.title}
            </p>
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item, pathname, null);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-btn px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? item.accent === "gold"
                        ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-300"
                        : "bg-primary/10 text-primary ring-1 ring-inset ring-primary/30"
                      : item.accent === "gold"
                        ? "text-amber-700 hover:bg-amber-50"
                        : item.accent === "admin"
                          ? "bg-emerald-50/70 font-semibold text-emerald-700 hover:bg-emerald-100/70"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

export function MobileTabBar({
  drawerOpen,
  onCloseDrawer,
}: MobileTabBarProps) {
  const router = useRouter();
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const user = useAppStore((state) => state.user);
  const balance = useAppStore((state) => state.balance);
  const signOut = useAppStore((state) => state.signOut);

  React.useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseDrawer();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen, onCloseDrawer]);

  const handleSignOut = () => {
    onCloseDrawer();
    signOut();
    router.push("/auth/login");
  };

  return (
    <>
      <MobileTabsInner />

      <AnimatePresence>
        {drawerOpen ? (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="BN911 Navigation Drawer"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={onCloseDrawer}
              className="fixed inset-0 bg-slate-900/55 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className="clean-white-theme relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-border bg-card text-foreground shadow-2xl"
            >
              <div className="flex h-14 items-center justify-between border-b border-border px-4">
                <Link
                  href="/"
                  onClick={onCloseDrawer}
                  className="flex items-center gap-2"
                >
                  <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary text-primary-foreground shadow-sm">
                    <AssetImage
                      src={CUSTOM_ASSETS.SITE_LOGO}
                      alt="BN911"
                      width={32}
                      height={32}
                      eager
                      className="h-full w-full object-cover"
                      fallback={
                        <>
                          <Shield className="h-4 w-4" aria-hidden="true" />
                          <Zap
                            className="absolute h-2 w-2 fill-amber-300 text-amber-300"
                            aria-hidden="true"
                          />
                        </>
                      }
                    />
                  </span>
                  <span className="font-display text-lg font-bold tracking-tight text-foreground">
                    BN<span className="text-primary">911</span>
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={onCloseDrawer}
                  aria-label="Close navigation drawer"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-btn text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {isAuthenticated && user ? (
                <div className="border-b border-border bg-secondary/70 px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-foreground">
                        {user.displayName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        @{user.username}
                      </p>
                    </div>
                    <Badge variant="gold" className="shrink-0">
                      <Crown className="h-3 w-3" aria-hidden="true" />
                      {user.vipTier}
                    </Badge>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-btn border border-border bg-card px-3 py-2 text-xs">
                    <span className="text-muted-foreground">ব্যালেন্স (BDT)</span>
                    <span className="font-numeric font-bold text-primary">
                      {formatBDT(balance.availableBDT)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 border-b border-border bg-secondary/60 p-4">
                  <Link href="/auth/login" onClick={onCloseDrawer}>
                    <Button variant="outline" size="sm" className="w-full">
                      Login
                    </Button>
                  </Link>
                  <Link href="/auth/register" onClick={onCloseDrawer}>
                    <Button variant="primary" size="sm" className="w-full">
                      Register
                    </Button>
                  </Link>
                </div>
              )}

              <React.Suspense fallback={null}>
                <MobileDrawerLinks onClose={onCloseDrawer} />
              </React.Suspense>

              <div className="space-y-3 border-t border-border p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck
                      className="h-4 w-4 text-teal-600"
                      aria-hidden="true"
                    />
                    দায়িত্বশীল গেমিং
                  </span>
                  <Badge variant="danger" className="font-numeric font-bold">
                    ১৮+
                  </Badge>
                </div>

                {isAuthenticated ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSignOut}
                    className="w-full text-danger hover:border-danger/40 hover:bg-danger/10"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    সাইন আউট
                  </Button>
                ) : null}
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
