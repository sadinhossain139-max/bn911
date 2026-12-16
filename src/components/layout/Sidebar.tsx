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
  Sparkles,
  Trophy,
  Tv,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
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
    title: "গেমস",
    items: [
      { label: "হোম", href: "/", icon: Home },
      { label: "ক্যাসিনো", href: "/?category=casino", icon: Spade, category: "casino" },
      { label: "স্লটস", href: "/?category=slots", icon: Dices, category: "slots" },
      {
        label: "লাইভ ক্যাসিনো",
        href: "/?category=live-casino",
        icon: Tv,
        category: "live-casino",
      },
      { label: "ক্র্যাশ / Aviator", href: "/crash", icon: Flame },
      { label: "স্পোর্টস", href: "/?category=sports", icon: Trophy, category: "sports" },
    ],
  },
  {
    title: "রিওয়ার্ড ও ওয়ালেট",
    items: [
      { label: "ওয়ালেট", href: "/wallet", icon: Wallet },
      { label: "মাই রিওয়ার্ডস", href: "/rewards", icon: Sparkles, accent: "gold" },
      { label: "প্রমোশন", href: "/promotions", icon: Gift },
      { label: "রেফারেল", href: "/referral", icon: Users },
      { label: "ভিআইপি ক্লাব", href: "/vip", icon: Crown, accent: "gold" },
    ],
  },
  {
    title: "নিরাপত্তা ও অ্যাকাউন্ট",
    items: [
      { label: "প্রোফাইল", href: "/profile", icon: User },
      {
        label: "দায়িত্বশীল গেমিং",
        href: "/responsible-gaming",
        icon: ShieldCheck,
        accent: "calm",
      },
      { label: "সাপোর্ট", href: "/support", icon: Headphones },
      {
        label: "অ্যাডমিন প্যানেল",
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
                        ? "bg-gold/15 text-gold ring-1 ring-inset ring-gold/40"
                        : item.accent === "calm"
                          ? "bg-secondary text-foreground ring-1 ring-inset ring-border"
                          : "bg-primary/15 text-primary ring-1 ring-inset ring-primary/35"
                      : item.accent === "gold"
                        ? "text-gold hover:bg-gold/10"
                        : item.accent === "admin"
                          ? "text-primary hover:bg-primary/10"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      item.accent === "gold" && "text-gold",
                      item.accent === "calm" && !active && "text-teal-500",
                      item.accent === "admin" && "text-primary"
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
          "flex h-14 items-center border-b border-border/80 px-3",
          sidebarCollapsed ? "justify-center" : "justify-between"
        )}
      >
        {!sidebarCollapsed ? (
          <Link
            href="/"
            className="group flex min-w-0 items-center gap-2.5 rounded-btn py-1"
            aria-label="BN911 Home"
          >
            <span className="bn-logo-glow flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-transform group-hover:scale-105">
              <AssetImage
                src={CUSTOM_ASSETS.SITE_LOGO}
                alt="BN911"
                width={36}
                height={36}
                eager
                className="h-full w-full object-cover"
                fallback={
                  <span className="font-display text-xs font-black text-[#F5B82E]">
                    BN
                  </span>
                }
              />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="font-display text-sm font-black tracking-tight text-foreground">
                BN<span className="text-primary">911</span>
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                BDT ৳ Portal
              </p>
            </div>
          </Link>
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
