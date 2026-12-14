"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  Crown,
  Headphones,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const isEmeraldRoute =
    pathname === "/" ||
    pathname.startsWith("/promotions") ||
    pathname.startsWith("/referral") ||
    pathname.startsWith("/vip");

  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const authHydrating = useAppStore((state) => state.authHydrating);
  const user = useAppStore((state) => state.user);
  const balance = useAppStore((state) => state.balance);
  const hideBalance = useAppStore((state) => state.hideBalance);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );
  const signOut = useAppStore((state) => state.signOut);
  const globalSearch = useAppStore((state) => state.globalSearch);
  const setGlobalSearch = useAppStore((state) => state.setGlobalSearch);
  const setDepositModalOpen = useAppStore((state) => state.setDepositModalOpen);
  const notifications = useAppStore((state) => state.notifications);
  const markNotificationRead = useAppStore(
    (state) => state.markNotificationRead
  );
  const markAllNotificationsRead = useAppStore(
    (state) => state.markAllNotificationsRead
  );

  const [notifOpen, setNotifOpen] = React.useState(false);
  const [avatarOpen, setAvatarOpen] = React.useState(false);
  const [refreshingBalance, setRefreshingBalance] = React.useState(false);

  const notifRef = React.useRef<HTMLDivElement>(null);
  const avatarRef = React.useRef<HTMLDivElement>(null);

  const unreadCount = React.useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (avatarRef.current && !avatarRef.current.contains(target)) {
        setAvatarOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNotifOpen(false);
        setAvatarOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setGlobalSearch(value);
    if (value.trim().length > 0 && pathname !== "/") {
      router.push("/");
    }
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pathname !== "/") {
      router.push("/");
    }
  };

  const handleRefreshBalance = async (
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (refreshingBalance) return;
    setRefreshingBalance(true);
    try {
      await syncBalanceFromServer();
    } catch {
      // ignore transient refresh failure
    } finally {
      setRefreshingBalance(false);
    }
  };

  const handleSignOut = () => {
    setAvatarOpen(false);
    signOut();
    router.push("/auth/login");
  };

  const initials = user?.displayName
    ? user.displayName
        .split(/\s+/)
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "BN";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full max-w-full border-b backdrop-blur-md",
        isEmeraldRoute
          ? "border-[#146E67] bg-[#0B534E]/95 text-white shadow-md shadow-black/20"
          : "border-border bg-card/95 text-foreground shadow-sm"
      )}
    >
      <div className="mx-auto flex h-[52px] max-w-7xl items-center justify-between gap-1.5 px-2.5 sm:h-16 sm:gap-2.5 sm:px-4 lg:px-6">
        {/* Left: Clean Hamburger Trigger + Gold Metallic BN911 Wordmark */}
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className={cn(
              "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-btn transition-colors lg:hidden",
              isEmeraldRoute
                ? "text-white hover:text-[#FFD15C]"
                : "border border-border bg-secondary text-foreground hover:border-primary/40 hover:text-primary"
            )}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <Link
            href="/"
            className="group flex shrink-0 items-center gap-1.5 rounded-btn py-1 focus-visible:outline-none sm:gap-2"
            aria-label="BN911 Home"
          >
            <span
              className={cn(
                "relative hidden h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full shadow-sm transition-transform group-hover:scale-105 sm:flex sm:h-9 sm:w-9",
                isEmeraldRoute
                  ? "border border-[#F5B82E]/60 bg-[#042624]"
                  : "bg-primary text-primary-foreground shadow-primary/25"
              )}
            >
              <AssetImage
                src={CUSTOM_ASSETS.SITE_LOGO}
                alt="BN911"
                width={36}
                height={36}
                eager
                className="h-full w-full object-cover"
                fallback={
                  <>
                    <Shield className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                    <Zap
                      className="absolute h-2 w-2 fill-amber-300 text-amber-300 sm:h-2.5 sm:w-2.5"
                      aria-hidden="true"
                    />
                  </>
                }
              />
            </span>

            <span className="flex items-center gap-1.5 font-display tracking-tight">
              <span
                className={cn(
                  "text-xl font-black tracking-tight sm:text-2xl",
                  isEmeraldRoute
                    ? "bg-gradient-to-b from-[#FFF199] via-[#FFD15C] to-[#F59E0B] bg-clip-text text-transparent"
                    : "text-foreground"
                )}
              >
                BN<span className={isEmeraldRoute ? "" : "text-primary"}>911</span>
              </span>
              {isEmeraldRoute ? (
                <>
                  <span className="h-4 w-[1.5px] bg-white/40" aria-hidden="true" />
                  <span className="text-xs font-extrabold tracking-widest text-[#2EE6B8] sm:text-sm">
                    BD
                  </span>
                </>
              ) : null}
            </span>
          </Link>
        </div>

        {/* Center: Desktop Global Search */}
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="hidden max-w-md flex-1 md:block"
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={globalSearch}
              onChange={handleSearchChange}
              placeholder="গেম, প্রোভাইডার, স্লট বা ক্র্যাশ খুঁজুন..."
              aria-label="গেম ও প্রোভাইডার খুঁজুন"
              className={cn(
                "pl-9 pr-8",
                isEmeraldRoute
                  ? "border-[#126B64] bg-[#042D2B] text-white placeholder:text-[#A7D8D1]/70"
                  : "bg-secondary/70"
              )}
            />
            {globalSearch ? (
              <button
                type="button"
                onClick={() => setGlobalSearch("")}
                aria-label="সার্চ মুছুন"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </form>

        {/* Right: Hydrating OR Authenticated Avatar + Balance Pill OR Login/Register */}
        {authHydrating ? (
          <div
            className="flex shrink-0 items-center gap-1.5"
            aria-label="অ্যাকাউন্ট লোড হচ্ছে"
          >
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
        ) : isAuthenticated && user ? (
          <div className="flex min-w-0 shrink-0 items-center gap-2">
            {/* Mobile Avatar (taps straight to /profile) */}
            <Link
              href="/profile"
              aria-label="My Account"
              className={cn(
                "inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-2 font-display text-xs font-extrabold shadow-sm lg:hidden",
                isEmeraldRoute
                  ? "border-[#F5B82E] bg-gradient-to-br from-[#0E5D57] to-[#042D2B] text-[#FFD15C]"
                  : "border-primary/30 bg-primary/15 text-primary"
              )}
            >
              {initials}
            </Link>

            {/* Dark Inset Balance Pill with Mint-Teal Value & Refresh */}
            <div
              className={cn(
                "inline-flex h-8 max-w-[144px] items-center gap-1.5 rounded-lg border px-2.5 sm:h-9 sm:max-w-none sm:px-3",
                isEmeraldRoute
                  ? "border-[#126B64] bg-[#042D2B] text-[#2EE6B8]"
                  : "border-border bg-secondary text-foreground"
              )}
            >
              <Link
                href="/wallet"
                aria-label="Open BDT Wallet"
                className="flex min-w-0 items-center text-xs font-bold sm:text-sm"
              >
                <span
                  className={cn(
                    "font-numeric truncate tracking-tight",
                    isEmeraldRoute ? "text-[#2EE6B8]" : "text-primary"
                  )}
                >
                  {hideBalance ? "৳ ••••" : formatBDT(balance.availableBDT)}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleRefreshBalance}
                aria-label="Refresh BDT balance"
                title="Refresh balance"
                className={cn(
                  "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded transition-colors",
                  isEmeraldRoute
                    ? "text-[#7AB8B0] hover:text-[#2EE6B8]"
                    : "text-primary hover:bg-primary/10"
                )}
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", refreshingBalance && "animate-spin")}
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Desktop-only Deposit Button */}
            <Button
              variant="primary"
              size="sm"
              onClick={() => setDepositModalOpen(true)}
              aria-label="ডিপোজিট করুন"
              className="hidden h-9 shrink-0 rounded-full px-3.5 lg:inline-flex"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>ডিপোজিট</span>
            </Button>

            {/* Desktop Notification Bell */}
            <div ref={notifRef} className="relative hidden shrink-0 lg:block">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setAvatarOpen(false);
                }}
                aria-label={`নোটিফিকেশন (${unreadCount} টি অপঠিত)`}
                aria-expanded={notifOpen}
                aria-haspopup="true"
                className={cn(
                  "relative inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
                  isEmeraldRoute
                    ? "border-[#0F5E59] bg-[#0A4B47] text-[#A7D8D1] hover:border-[#F5B82E] hover:text-white"
                    : "border-border bg-secondary text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 ? (
                  <span className="font-numeric absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              {notifOpen ? (
                <div
                  role="dialog"
                  aria-label="নোটিফিকেশন"
                  className="clean-white-theme absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-card border border-border bg-card text-foreground shadow-xl shadow-slate-900/20"
                >
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <span className="font-display text-sm font-semibold text-foreground">
                      নোটিফিকেশন
                    </span>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        সব পঠিত করুন
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        সব দেখা হয়েছে
                      </span>
                    )}
                  </div>

                  <div className="max-h-80 divide-y divide-border/70 overflow-y-auto scrollbar-thin">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                        এখনো কোনো নোটিফিকেশন নেই।
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => markNotificationRead(item.id)}
                          className={cn(
                            "flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-secondary/70",
                            !item.read && "bg-primary/5"
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                              item.read ? "bg-border" : "bg-primary"
                            )}
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="text-xs font-semibold text-foreground">
                              {item.title}
                            </p>
                            <p className="line-clamp-2 text-xs text-muted-foreground">
                              {item.message}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Desktop Avatar Menu Popover */}
            <div ref={avatarRef} className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => {
                  setAvatarOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="প্লেয়ার মেনু খুলুন"
                aria-expanded={avatarOpen}
                aria-haspopup="menu"
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-full border px-2.5 text-sm font-semibold transition-colors",
                  isEmeraldRoute
                    ? "border-[#0F5E59] bg-[#0A4B47] text-white hover:border-[#F5B82E]"
                    : "border-border bg-secondary text-foreground hover:border-primary/40"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full font-display text-xs font-bold",
                    isEmeraldRoute
                      ? "bg-[#F5B82E] text-[#042E2C]"
                      : "bg-primary/15 text-primary"
                  )}
                >
                  {initials}
                </span>
                <span className="hidden max-w-[96px] truncate xl:inline">
                  {user.username}
                </span>
              </button>

              {avatarOpen ? (
                <div
                  role="menu"
                  aria-label="অ্যাকাউন্ট মেনু"
                  className="clean-white-theme absolute right-0 mt-2 w-64 overflow-hidden rounded-card border border-border bg-card text-foreground shadow-xl shadow-slate-900/20"
                >
                  <div className="border-b border-border px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-display text-sm font-semibold text-foreground">
                        {user.displayName}
                      </p>
                      <Badge variant="gold" className="shrink-0">
                        <Crown className="h-3 w-3" aria-hidden="true" />
                        {user.vipTier}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      @{user.username}
                    </p>
                  </div>

                  <div className="p-1.5">
                    <Link
                      href="/profile"
                      role="menuitem"
                      onClick={() => setAvatarOpen(false)}
                      className="flex items-center gap-2.5 rounded-btn px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                    >
                      <User className="h-4 w-4 text-primary" aria-hidden="true" />
                      Member Center
                    </Link>
                    <Link
                      href="/rewards"
                      role="menuitem"
                      onClick={() => setAvatarOpen(false)}
                      className="flex items-center gap-2.5 rounded-btn px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                    >
                      <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
                      My Rewards
                    </Link>
                    {user.isAdmin ? (
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setAvatarOpen(false)}
                        className="flex items-center gap-2.5 rounded-btn bg-emerald-50 px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-emerald-100/80"
                      >
                        <Settings className="h-4 w-4 text-primary" aria-hidden="true" />
                        অ্যাডমিন প্যানেল
                      </Link>
                    ) : null}
                    <Link
                      href="/wallet"
                      role="menuitem"
                      onClick={() => setAvatarOpen(false)}
                      className="flex items-center gap-2.5 rounded-btn px-3 py-2 text-sm text-foreground transition-colors hover:bg-secondary"
                    >
                      <Wallet className="h-4 w-4 text-primary" aria-hidden="true" />
                      ওয়ালেট
                    </Link>
                    <Link
                      href="/referral"
                      role="menuitem"
                      onClick={() => setAvatarOpen(false)}
                      className="flex items-center gap-2.5 rounded-btn px-3 py-2 text-sm text-foreground transition-colors hover:bg-secondary"
                    >
                      <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                      রেফার ও আয়
                    </Link>
                    <Link
                      href="/vip"
                      role="menuitem"
                      onClick={() => setAvatarOpen(false)}
                      className="flex items-center gap-2.5 rounded-btn px-3 py-2 text-sm text-foreground transition-colors hover:bg-secondary"
                    >
                      <Crown className="h-4 w-4 text-gold" aria-hidden="true" />
                      ভিআইপি ক্লাব
                    </Link>
                    <Link
                      href="/responsible-gaming"
                      role="menuitem"
                      onClick={() => setAvatarOpen(false)}
                      className="flex items-center gap-2.5 rounded-btn px-3 py-2 text-sm text-foreground transition-colors hover:bg-secondary"
                    >
                      <ShieldCheck
                        className="h-4 w-4 text-teal-600"
                        aria-hidden="true"
                      />
                      দায়িত্বশীল গেমিং
                    </Link>
                    <Link
                      href="/support"
                      role="menuitem"
                      onClick={() => setAvatarOpen(false)}
                      className="flex items-center gap-2.5 rounded-btn px-3 py-2 text-sm text-foreground transition-colors hover:bg-secondary"
                    >
                      <Headphones
                        className="h-4 w-4 text-muted-foreground"
                        aria-hidden="true"
                      />
                      সাপোর্ট
                    </Link>
                  </div>

                  <div className="border-t border-border p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-btn px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger/10"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      সাইন আউট
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/auth/login"
              className={cn(
                "inline-flex h-8 items-center justify-center rounded-full border px-3 text-xs font-semibold transition-colors sm:h-9 sm:px-4 sm:text-sm",
                isEmeraldRoute
                  ? "border-[#0F5E59] bg-[#0A4B47] text-white hover:border-[#F5B82E]"
                  : "border-border bg-secondary text-foreground hover:bg-muted"
              )}
            >
              Login
            </Link>
            <Link
              href="/auth/register"
              className={cn(
                "inline-flex h-8 items-center justify-center rounded-full px-3 text-xs font-extrabold shadow-sm transition-transform active:scale-95 sm:h-9 sm:px-4 sm:text-sm",
                isEmeraldRoute
                  ? "bg-gradient-to-r from-[#F5B82E] to-[#FFD15C] text-[#042E2C] hover:brightness-105"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              )}
            >
              Register
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
