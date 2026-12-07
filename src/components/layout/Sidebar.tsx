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
  ShieldCheck,
  Spade,
  Trophy,
  Tv,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  category?: string;
  accent?: "gold" | "calm";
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
    title: "Rewards",
    items: [
      { label: "Promotions", href: "/promotions", icon: Gift },
      { label: "VIP", href: "/vip", icon: Crown, accent: "gold" },
    ],
  },
  {
    title: "Safety",
    items: [
      {
        label: "Responsible Gaming",
        href: "/responsible-gaming",
        icon: ShieldCheck,
        accent: "calm",
      },
      { label: "Support", href: "/support", icon: Headphones },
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

  return (
    <nav aria-label="Primary navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4 scrollbar-thin">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="space-y-1">
          {!collapsed ? (
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              {group.title}
            </p>
          ) : (
            <div className="mx-auto my-2 h-px w-6 bg-border/80" aria-hidden="true" />
          )}

          {group.items.map((item) => {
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
                      ? "bg-gold/15 text-gold ring-1 ring-inset ring-gold/35"
                      : item.accent === "calm"
                        ? "bg-elevated text-foreground ring-1 ring-inset ring-border"
                        : "bg-primary/15 text-primary ring-1 ring-inset ring-primary/35"
                    : item.accent === "gold"
                      ? "text-gold/90 hover:bg-gold/10 hover:text-gold"
                      : "text-muted-foreground hover:bg-elevated hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    item.accent === "gold" && "text-gold",
                    item.accent === "calm" && !active && "text-teal-400/80"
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
      ))}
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
            "h-9 rounded-btn bg-elevated/60",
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
        "hidden shrink-0 flex-col border-r border-border bg-card/95 transition-[width] duration-200 lg:flex",
        sidebarCollapsed ? "w-[72px]" : "w-[240px]"
      )}
    >
      <div
        className={cn(
          "flex h-12 items-center border-b border-border/70 px-3",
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
          className="inline-flex h-8 w-8 items-center justify-center rounded-btn text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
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
