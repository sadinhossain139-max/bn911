"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Dices,
  Flame,
  Gift,
  Headphones,
  Home,
  Settings,
  ShieldCheck,
  Spade,
  Trophy,
  Tv,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  category?: string;
  accent?: "gold" | "calm" | "admin";
  adminOnly?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Games",
    items: [
      { label: "Home", href: "/", icon: Home },
      { label: "Casino", href: "/?category=casino", icon: Spade, category: "casino" },
      { label: "Slots", href: "/?category=slots", icon: Dices, category: "slots" },
      {
        label: "Live Casino",
        href: "/?category=live-casino",
        icon: Tv,
        category: "live-casino",
      },
      { label: "Crash / Aviator", href: "/crash", icon: Flame },
      { label: "Sports", href: "/?category=sports", icon: Trophy, category: "sports" },
    ],
  },
  {
    title: "Rewards & Wallet",
    items: [
      { label: "Wallet", href: "/wallet", icon: Wallet },
      { label: "Promotions", href: "/promotions", icon: Gift },
      { label: "Referral", href: "/referral", icon: Users },
      { label: "VIP Club", href: "/vip", icon: Crown, accent: "gold" },
    ],
  },
  {
    title: "Safety & Account",
    items: [
      { label: "Profile", href: "/profile", icon: User },
      {
        label: "Responsible Gaming",
        href: "/responsible-gaming",
        icon: ShieldCheck,
        accent: "calm",
      },
      { label: "Support", href: "/support", icon: Headphones },
      {
        label: "Admin Panel",
        href: "/admin",
        icon: Settings,
        accent: "admin",
        adminOnly: true,
      },
    ],
  },
];

export function isNavItemActive(
  item: NavItem,
  pathname: string,
  categoryParam: string | null
): boolean {
  if (item.category) {
    return pathname === "/" && categoryParam === item.category;
  }
  if (item.href === "/") {
    return pathname === "/" && (!categoryParam || categoryParam === "all");
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function SidebarNavContent({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category");
  const isAdmin = useAppStore((state) => Boolean(state.user?.isAdmin));

  return (
    <nav
      aria-label="Primary navigation"
      className="flex-1 space-y-5 overflow-y-auto px-3 py-4 scrollbar-thin"
    >
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.adminOnly || isAdmin
        );
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.title} className="space-y-1">
            {!collapsed ? (
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.title}
              </p>
            ) : (
              <div
                className="mx-auto my-2 h-px w-6 bg-border"
                aria-hidden="true"
              />
            )}

            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item, pathname, categoryParam);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-btn px-3 py-2.5 text-sm font-medium transition-colors",
                    collapsed && "justify-center px-0",
                    active
                      ? item.accent === "gold"
                        ? "bg-amber-50 text-gold ring-1 ring-inset ring-amber-300"
                        : item.accent === "calm"
                          ? "bg-secondary text-foreground ring-1 ring-inset ring-border"
                          : "bg-primary/10 text-primary ring-1 ring-inset ring-primary/30"
                      : item.accent === "gold"
                        ? "text-gold hover:bg-amber-50"
                        : item.accent === "admin"
                          ? "text-emerald-700 hover:bg-emerald-50"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      item.accent === "gold" && "text-gold",
                      item.accent === "calm" && !active && "text-teal-600",
                      item.accent === "admin" && "text-emerald-700"
                    )}
                    aria-hidden="true"
                  />
                  {!collapsed ? (
                    <span className="truncate">{item.label}</span>
                  ) : (
                    <span className="sr-only">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

function SidebarFallback({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex-1 space-y-2 px-3 py-4">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "h-9 rounded-btn bg-secondary",
            collapsed ? "mx-auto w-10" : "w-full"
          )}
        />
      ))}
    </div>
  );
}

export function Sidebar() {
  const sidebarCollapsed = useAppStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useAppStore((state) => state.toggleSidebar);

  return (
    <aside
      aria-label="Sidebar navigation"
      className={cn(
        "hidden shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 lg:flex",
        sidebarCollapsed ? "w-[72px]" : "w-[240px]"
      )}
    >
      <div
        className={cn(
          "flex h-12 items-center border-b border-border/80 px-3",
          sidebarCollapsed ? "justify-center" : "justify-between"
        )}
      >
        {!sidebarCollapsed ? (
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Navigation
          </span>
        ) : null}

        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!sidebarCollapsed}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="inline-flex h-8 w-8 items-center justify-center rounded-btn text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <React.Suspense fallback={<SidebarFallback collapsed={sidebarCollapsed} />}>
        <SidebarNavContent collapsed={sidebarCollapsed} />
      </React.Suspense>
    </aside>
  );
}
