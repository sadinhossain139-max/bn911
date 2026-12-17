"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  CalendarCheck2,
  Coins,
  Crown,
  Dices,
  Download,
  Flame,
  FolderHeart,
  Gamepad2,
  Gem,
  Gift,
  Headphones,
  Home,
  LogOut,
  Rocket,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  Target,
  Trophy,
  Tv,
  Users,
  X,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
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

interface DrawerTile {
  label: string;
  href?: string;
  icon: LucideIcon;
  tone: "coral" | "gold" | "teal" | "emerald";
  onClick?: () => void;
}

function MobileDrawerLinks({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const isAdmin = useAppStore((state) => Boolean(state.user?.isAdmin));
  const setAppDownloadModalOpen = useAppStore(
    (state) => state.setAppDownloadModalOpen
  );

  const tiles: DrawerTile[] = [
    { label: "Hot Games", href: "/", icon: Flame, tone: "coral" },
    { label: "Invite friends", href: "/referral", icon: Users, tone: "teal" },
    { label: "Favorites", href: "/?favorites=1", icon: FolderHeart, tone: "coral" },
    { label: "Promotion", href: "/promotions", icon: Gift, tone: "gold" },
    { label: "Slots", href: "/?category=slots", icon: Dices, tone: "coral" },
    { label: "My Rewards", href: "/rewards", icon: Award, tone: "gold" },
    { label: "Live Casino", href: "/?category=live-casino", icon: Tv, tone: "coral" },
    { label: "My Rebates", href: "/rebate", icon: Coins, tone: "gold" },
    { label: "Sports", href: "/?category=sports", icon: Trophy, tone: "coral" },
    { label: "VIP", href: "/vip", icon: Gem, tone: "gold" },
    { label: "Crash", href: "/crash", icon: Rocket, tone: "coral" },
    { label: "Sign In", href: "/checkin", icon: CalendarCheck2, tone: "gold" },
    { label: "Mission", href: "/promotions", icon: Target, tone: "gold" },
    { label: "Support", href: "/support", icon: Headphones, tone: "teal" },
    { label: "Arcade", href: "/?category=slots", icon: Gamepad2, tone: "coral" },
    {
      label: "APP Download",
      icon: Download,
      tone: "emerald",
      onClick: () => {
        onClose();
        setAppDownloadModalOpen(true);
      },
    },
  ];

  const toneClasses: Record<DrawerTile["tone"], string> = {
    coral: "text-[#D97762]",
    gold: "text-[#D4A43A]",
    teal: "text-[#2EE6B8]",
    emerald: "text-[#34D399]",
  };

  return (
    <nav
      aria-label="Mobile menu links"
      className="flex-1 overflow-y-auto px-3 py-3 scrollbar-thin"
    >
      <div className="grid grid-cols-2 gap-2.5">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          const active = Boolean(tile.href && pathname === tile.href);
          const cardClass = cn(
            "flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center transition-all active:scale-[0.97]",
            active
              ? "border-[#F5B82E]/80 bg-[#074441] shadow-md"
              : "border-[#0F5E59]/70 bg-[#04302E] hover:border-[#2EE6B8]/50 hover:bg-[#063E3B]"
          );

          if (tile.onClick) {
            return (
              <button
                key={tile.label}
                type="button"
                onClick={tile.onClick}
                className={cardClass}
              >
                <Icon
                  className={cn("h-6 w-6", toneClasses[tile.tone])}
                  aria-hidden="true"
                />
                <span className="text-xs font-bold leading-tight text-[#E6F7F5]">
                  {tile.label}
                </span>
              </button>
            );
          }

          return (
            <Link
              key={tile.label}
              href={tile.href ?? "/"}
              onClick={onClose}
              className={cardClass}
            >
              <Icon
                className={cn("h-6 w-6", toneClasses[tile.tone])}
                aria-hidden="true"
              />
              <span className="text-xs font-bold leading-tight text-[#E6F7F5]">
                {tile.label}
              </span>
            </Link>
          );
        })}
      </div>

      {isAdmin ? (
        <Link
          href="/admin"
          onClick={onClose}
          className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-[#F5B82E]/60 bg-[#0A4B47] px-3 py-2.5 text-xs font-extrabold text-[#FFD15C] shadow-sm"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
          <span>Admin Panel (/admin)</span>
        </Link>
      ) : null}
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
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className="relative z-10 flex h-full w-[82vw] max-w-[310px] flex-col border-r border-[#126861] bg-[#063836] text-white shadow-2xl"
            >
              <div className="flex h-14 items-center justify-between border-b border-[#0F5E59] px-4">
                <Link
                  href="/"
                  onClick={onCloseDrawer}
                  className="flex items-center gap-2"
                >
                  <span className="bn-logo-glow relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl text-white">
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
                  <span className="font-display text-lg font-black tracking-tight text-white">
                    BN<span className="text-[#F5B82E]">911</span>
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={onCloseDrawer}
                  aria-label="Close navigation drawer"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#A7D8D1] transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {isAuthenticated && user ? (
                <div className="border-b border-[#0F5E59] bg-[#042D2B] px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-white">
                        {user.displayName}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[#A7D8D1]">
                        ID: {user.accountNumber || user.username}
                      </p>
                    </div>
                    <Badge variant="gold" className="shrink-0">
                      <Crown className="h-3 w-3" aria-hidden="true" />
                      {user.vipTier}
                    </Badge>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between rounded-lg border border-[#126861] bg-[#063836] px-3 py-1.5 text-xs">
                    <span className="text-[#A7D8D1]">ব্যালেন্স (BDT)</span>
                    <span className="font-numeric font-extrabold text-[#F5C451]">
                      {formatBDT(balance.availableBDT)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 border-b border-[#0F5E59] bg-[#042D2B] p-3">
                  <Link href="/auth/login" onClick={onCloseDrawer}>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full border-[#2EE6B8]/50 bg-transparent text-white hover:bg-white/10"
                    >
                      Login
                    </Button>
                  </Link>
                  <Link href="/auth/register" onClick={onCloseDrawer}>
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full bg-gradient-to-b from-[#FFE066] to-[#E59E0B] font-extrabold text-[#111827]"
                    >
                      Register
                    </Button>
                  </Link>
                </div>
              )}

              <React.Suspense fallback={null}>
                <MobileDrawerLinks onClose={onCloseDrawer} />
              </React.Suspense>

              <div className="space-y-2.5 border-t border-[#0F5E59] bg-[#042D2B] p-3">
                <div className="flex items-center justify-between text-xs text-[#A7D8D1]">
                  <Link
                    href="/responsible-gaming"
                    onClick={onCloseDrawer}
                    className="inline-flex items-center gap-1.5 hover:text-white"
                  >
                    <ShieldCheck
                      className="h-4 w-4 text-[#2EE6B8]"
                      aria-hidden="true"
                    />
                    দায়িত্বশীল গেমিং
                  </Link>
                  <Badge variant="danger" className="font-numeric font-bold">
                    ১৮+
                  </Badge>
                </div>

                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 py-2 text-xs font-bold text-rose-200 transition-colors hover:bg-rose-500/20"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    সাইন আউট
                  </button>
                ) : null}
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
