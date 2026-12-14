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
  Search,
  Settings,
  Shield,
  ShieldCheck,
  User,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { WalletChip } from "@/components/wallet/WalletChip";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const authHydrating = useAppStore((state) => state.authHydrating);
  const user = useAppStore((state) => state.user);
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

  const handleDepositClick = () => {
    setDepositModalOpen(true);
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
    <header className="sticky top-0 z-40 w-full max-w-full border-b border-border bg-card/95 shadow-sm backdrop-blur-md">
      <div className="flex h-14 items-center justify-between gap-1.5 px-2.5 sm:h-16 sm:gap-2.5 sm:px-4 lg:px-6">
        {/* Left: mobile menu + brand mark */}
        <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-btn border border-border bg-secondary text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:h-10 sm:w-10 lg:hidden"
          >
            <Menu className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
          </button>

          <Link
            href="/"
            className="group flex shrink-0 items-center gap-1.5 rounded-btn py-1 focus-visible:outline-none sm:gap-2"
            aria-label="BN911 Home"
          >
            <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-btn bg-primary text-primary-foreground shadow-sm shadow-primary/25 transition-transform group-hover:scale-105 sm:h-9 sm:w-9">
              <Shield className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              <Zap
                className="absolute h-2 w-2 fill-amber-300 text-amber-300 sm:h-2.5 sm:w-2.5"
                aria-hidden="true"
              />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-foreground sm:text-xl">
              BN<span className="text-primary">911</span>
            </span>
          </Link>
        </div>

        {/* Center: global search */}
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
              className="bg-secondary/70 pl-9 pr-8"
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

        {/* Right: hydrating skeleton OR wallet/deposit/notifications/avatar OR auth actions */}
        {authHydrating ? (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2" aria-label="অ্যাকাউন্ট লোড হচ্ছে">
            <Skeleton className="h-8 w-24 rounded-btn sm:h-10 sm:w-28" />
            <Skeleton className="h-8 w-8 rounded-btn sm:h-10 sm:w-10" />
          </div>
        ) : isAuthenticated && user ? (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <WalletChip />

            <Button
              variant="primary"
              size="md"
              onClick={handleDepositClick}
              aria-label="ডিপোজিট করুন"
              className="h-8 w-8 shrink-0 p-0 sm:h-10 sm:w-auto sm:px-4"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">ডিপোজিট</span>
            </Button>

            {/* Notification Bell Popover */}
            <div ref={notifRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setAvatarOpen(false);
                }}
                aria-label={`নোটিফিকেশন (${unreadCount} টি অপঠিত)`}
                aria-expanded={notifOpen}
                aria-haspopup="true"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-btn border border-border bg-secondary text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground sm:h-10 sm:w-10"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 ? (
                  <span className="font-numeric absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              {notifOpen ? (
                <div
                  role="dialog"
                  aria-label="নোটিফিকেশন"
                  className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-card border border-border bg-card shadow-xl shadow-slate-900/10"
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

            {/* Avatar Menu Popover (desktop only — mobile uses Profile tab in MobileTabBar) */}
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
                className="inline-flex h-10 items-center gap-2 rounded-btn border border-border bg-secondary px-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 sm:px-2.5"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 font-display text-xs font-bold text-primary">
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
                  className="absolute right-0 mt-2 w-64 overflow-hidden rounded-card border border-border bg-card shadow-xl shadow-slate-900/10"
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
                      আমার প্রোফাইল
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
            <Link href="/auth/login">
              <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs sm:h-10 sm:px-4 sm:text-sm">
                লগইন
              </Button>
            </Link>
            <Link href="/auth/register">
              <Button variant="primary" size="sm" className="h-8 px-2.5 text-xs sm:h-10 sm:px-4 sm:text-sm">
                সাইন আপ
              </Button>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
