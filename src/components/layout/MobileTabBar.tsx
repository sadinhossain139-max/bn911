"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Dices,
  Flame,
  Home,
  Menu,
  Shield,
  ShieldCheck,
  Wallet,
  X,
  Zap,
} from "lucide-react";

import {
  isNavItemActive,
  NAV_GROUPS,
} from "@/components/layout/Sidebar";
import { cn } from "@/lib/utils";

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
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get("category");

  const tabs = [
    {
      label: "Home",
      href: "/",
      icon: Home,
      active: pathname === "/" && (!category || category === "all"),
    },
    {
      label: "Slots",
      href: "/?category=slots",
      icon: Dices,
      active: pathname === "/" && category === "slots",
    },
    {
      label: "Crash",
      href: "/crash",
      icon: Flame,
      active: pathname === "/crash" || pathname.startsWith("/crash/"),
    },
    {
      label: "Wallet",
      href: "/wallet",
      icon: Wallet,
      active: pathname === "/wallet" || pathname.startsWith("/wallet/"),
    },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md lg:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-1 rounded-btn py-1.5 text-[11px] font-medium transition-colors",
                tab.active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open full menu"
          aria-expanded={drawerOpen}
          className={cn(
            "flex flex-col items-center justify-center gap-1 rounded-btn py-1.5 text-[11px] font-medium transition-colors",
            drawerOpen
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}

function MobileDrawerLinks({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get("category");

  return (
    <nav aria-label="Mobile menu links" className="flex-1 space-y-5 overflow-y-auto px-4 py-4 scrollbar-thin">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
            {group.title}
          </p>
          {group.items.map((item) => {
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
                      ? "bg-gold/15 text-gold ring-1 ring-inset ring-gold/35"
                      : "bg-primary/15 text-primary ring-1 ring-inset ring-primary/35"
                    : item.accent === "gold"
                      ? "text-gold/90 hover:bg-gold/10"
                      : "text-muted-foreground hover:bg-elevated hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function MobileTabBar({
  drawerOpen,
  onOpenDrawer,
  onCloseDrawer,
}: MobileTabBarProps) {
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
            aria-label="BN911 navigation menu"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={onCloseDrawer}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-card shadow-2xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-4">
                <Link
                  href="/"
                  onClick={onCloseDrawer}
                  className="flex items-center gap-2.5"
                >
                  <span className="relative flex h-8 w-8 items-center justify-center rounded-btn border border-primary/40 bg-primary/15 text-primary">
                    <Shield className="h-4 w-4" aria-hidden="true" />
                    <Zap
                      className="absolute h-2 w-2 fill-primary text-primary"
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
                  className="inline-flex h-8 w-8 items-center justify-center rounded-btn text-muted-foreground hover:bg-elevated hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <React.Suspense fallback={null}>
                <MobileDrawerLinks onClose={onCloseDrawer} />
              </React.Suspense>

              <div className="border-t border-border p-4">
                <Link
                  href="/responsible-gaming"
                  onClick={onCloseDrawer}
                  className="flex items-center gap-2.5 rounded-btn border border-border bg-elevated px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-teal-500/40"
                >
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-teal-400"
                    aria-hidden="true"
                  />
                  <span>Play Safely • Set BDT Limits</span>
                </Link>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
