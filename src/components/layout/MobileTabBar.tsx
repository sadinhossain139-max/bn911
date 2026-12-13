"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Crown,
  Gift,
  Home,
  LogOut,
  Plus,
  Settings,
  Shield,
  ShieldCheck,
  User as UserIcon,
  Users,
  X,
  Zap,
} from "lucide-react";

import {
  isNavItemActive,
  NAV_GROUPS,
} from "@/components/layout/Sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export interface MobileTabBarProps {
  drawerOpen: boolean;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
}

function MobileTabsInner({
  onOpenDrawer,
  drawerOpen,
}: {
  onOpenDrawer: () => void;
  drawerOpen: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get("category");

  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const setDepositModalOpen = useAppStore((state) => state.setDepositModalOpen);

  const handleDepositTap = () => {
    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    setDepositModalOpen(true);
  };

  const homeActive = pathname === "/" && (!category || category === "all");
  const promoActive =
    pathname === "/promotions" || pathname.startsWith("/promotions/");
  const referralActive =
    pathname === "/referral" || pathname.startsWith("/referral/");

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-md lg:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center px-1">
        {/* 1. Home */}
        <Link
          href="/"
          aria-current={homeActive ? "page" : undefined}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 rounded-btn py-1.5 text-[11px] font-semibold transition-colors",
            homeActive
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Home className="h-5 w-5" aria-hidden="true" />
          <span>Home</span>
        </Link>

        {/* 2. Promo */}
        <Link
          href="/promotions"
          aria-current={promoActive ? "page" : undefined}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 rounded-btn py-1.5 text-[11px] font-semibold transition-colors",
            promoActive
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Gift className="h-5 w-5" aria-hidden="true" />
          <span>Promo</span>
        </Link>

        {/* 3. Center Highlighted Deposit Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={handleDepositTap}
            aria-label="Deposit BDT"
            className="-mt-4 flex flex-col items-center justify-center gap-0.5 focus-visible:outline-none"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-card bg-gradient-to-br from-emerald-500 via-emerald-600 to-amber-500 text-white shadow-lg shadow-emerald-600/30 transition-transform active:scale-95">
              <Plus className="h-6 w-6 stroke-[2.6]" aria-hidden="true" />
            </span>
            <span className="text-[11px] font-bold text-primary">Deposit</span>
          </button>
        </div>

        {/* 4. Referral */}
        <Link
          href="/referral"
          aria-current={referralActive ? "page" : undefined}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 rounded-btn py-1.5 text-[11px] font-semibold transition-colors",
            referralActive
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Users className="h-5 w-5" aria-hidden="true" />
          <span>Referral</span>
        </Link>

        {/* 5. Profile (opens Account/Menu drawer) */}
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open profile and account menu"
          aria-expanded={drawerOpen}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 rounded-btn py-1.5 text-[11px] font-semibold transition-colors",
            drawerOpen
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <UserIcon className="h-5 w-5" aria-hidden="true" />
          <span>Profile</span>
        </button>
      </div>
    </nav>
  );
}

function MobileDrawerLinks({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get("category");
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
              const active = isNavItemActive(item, pathname, category);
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
                        ? "bg-amber-50 text-gold ring-1 ring-inset ring-amber-300"
                        : "bg-primary/10 text-primary ring-1 ring-inset ring-primary/30"
                      : item.accent === "gold"
                        ? "text-gold hover:bg-amber-50"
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
  onOpenDrawer,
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
      <React.Suspense fallback={null}>
        <MobileTabsInner
          onOpenDrawer={onOpenDrawer}
          drawerOpen={drawerOpen}
        />
      </React.Suspense>

      <AnimatePresence>
        {drawerOpen ? (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="BN911 account and navigation menu"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={onCloseDrawer}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-card shadow-2xl"
            >
              {/* Brand header */}
              <div className="flex h-16 items-center justify-between border-b border-border px-4">
                <Link
                  href="/"
                  onClick={onCloseDrawer}
                  className="flex items-center gap-2.5"
                >
                  <span className="relative flex h-8 w-8 items-center justify-center rounded-btn bg-primary text-primary-foreground">
                    <Shield className="h-4 w-4" aria-hidden="true" />
                    <Zap
                      className="absolute h-2 w-2 fill-amber-300 text-amber-300"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="font-display text-lg font-bold text-foreground">
                    BN<span className="text-primary">911</span>
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={onCloseDrawer}
                  aria-label="Close menu"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-btn text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Player Summary Card */}
              <div className="border-b border-border bg-secondary/50 p-4">
                {isAuthenticated && user ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-foreground">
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
                    <div className="flex items-center justify-between rounded-btn border border-border bg-card px-3 py-2 text-xs">
                      <span className="text-muted-foreground">BDT Balance</span>
                      <span className="font-numeric font-bold text-primary">
                        {formatBDT(balance.availableBDT)}
                      </span>
                    </div>
                    {user.isAdmin ? (
                      <Link
                        href="/admin"
                        onClick={onCloseDrawer}
                        className="flex items-center justify-center gap-1.5 rounded-btn bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-sm"
                      >
                        <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                        Open Admin Panel
                      </Link>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Link
                      href="/auth/login"
                      onClick={onCloseDrawer}
                      className="flex-1"
                    >
                      <Button variant="outline" size="sm" className="w-full">
                        Log In
                      </Button>
                    </Link>
                    <Link
                      href="/auth/register"
                      onClick={onCloseDrawer}
                      className="flex-1"
                    >
                      <Button variant="primary" size="sm" className="w-full">
                        Sign Up
                      </Button>
                    </Link>
                  </div>
                )}
              </div>

              <React.Suspense fallback={null}>
                <MobileDrawerLinks onClose={onCloseDrawer} />
              </React.Suspense>

              <div className="space-y-2 border-t border-border p-4">
                <Link
                  href="/responsible-gaming"
                  onClick={onCloseDrawer}
                  className="flex items-center gap-2.5 rounded-btn border border-border bg-secondary px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-teal-600/40"
                >
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-teal-600"
                    aria-hidden="true"
                  />
                  <span>Play Safely • Set BDT Limits</span>
                </Link>

                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center justify-center gap-2 rounded-btn border border-danger/25 bg-danger/5 px-3 py-2 text-xs font-semibold text-danger transition-colors hover:bg-danger/10"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign Out
                  </button>
                ) : null}
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
