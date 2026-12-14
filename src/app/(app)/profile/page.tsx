"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowLeft,
  ArrowUpCircle,
  CheckCheck,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Coins,
  Copy,
  Crown,
  Download,
  Eye,
  EyeOff,
  Gift,
  Headphones,
  History,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  MessageSquarePlus,
  Pencil,
  ReceiptText,
  RefreshCw,
  Shield,
  ShieldCheck,
  Target,
  TrendingUp,
  User as UserIcon,
  UserCheck,
  UserPlus,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  IS_LIVE_API,
  getBetHistory,
  getNotifications,
  setWithdrawPassword,
  updateProfile,
} from "@/lib/api";
import type { BetHistoryItem, BetHistoryResponse } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

function formatJoinedDate(iso: string | undefined): string {
  if (!iso) return "2026-01-01";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "2026-01-01";
  return d.toISOString().slice(0, 10);
}

function getInitials(name: string | undefined): string {
  if (!name) return "BN";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function ProfileMemberCenterPage() {
  const router = useRouter();

  const user = useAppStore((state) => state.user);
  const setUser = useAppStore((state) => state.setUser);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const authHydrating = useAppStore((state) => state.authHydrating);
  const balance = useAppStore((state) => state.balance);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );
  const signOut = useAppStore((state) => state.signOut);
  const setDepositModalOpen = useAppStore((state) => state.setDepositModalOpen);
  const setWithdrawModalOpen = useAppStore(
    (state) => state.setWithdrawModalOpen
  );
  const setAppDownloadModalOpen = useAppStore(
    (state) => state.setAppDownloadModalOpen
  );
  const notifications = useAppStore((state) => state.notifications);
  const setNotifications = useAppStore((state) => state.setNotifications);
  const markNotificationRead = useAppStore(
    (state) => state.markNotificationRead
  );
  const markAllNotificationsRead = useAppStore(
    (state) => state.markAllNotificationsRead
  );

  const [refreshingBal, setRefreshingBal] = React.useState(false);

  // Personal Info Edit Modal State
  const [editModalOpen, setEditModalOpen] = React.useState(false);
  const [editName, setEditName] = React.useState("");
  const [editEmail, setEditEmail] = React.useState("");
  const [editError, setEditError] = React.useState<string | null>(null);
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Withdraw PIN Modal State
  const [pinModalOpen, setPinModalOpen] = React.useState(false);
  const [currentPin, setCurrentPin] = React.useState("");
  const [newPin, setNewPin] = React.useState("");
  const [confirmPin, setConfirmPin] = React.useState("");
  const [showPins, setShowPins] = React.useState(false);
  const [pinError, setPinError] = React.useState<string | null>(null);
  const [savingPin, setSavingPin] = React.useState(false);

  // Bet History & P&L Modal State
  const [betHistoryOpen, setBetHistoryOpen] = React.useState(false);
  const [pnlModalOpen, setPnlModalOpen] = React.useState(false);
  const [betTypeFilter, setBetTypeFilter] = React.useState<
    "all" | "bet" | "win" | "rollback"
  >("all");
  const [betPage, setBetPage] = React.useState(1);
  const [betData, setBetData] = React.useState<BetHistoryResponse | null>(null);
  const [loadingBets, setLoadingBets] = React.useState(false);

  // Internal Message / Notifications Modal State
  const [messagesOpen, setMessagesOpen] = React.useState(false);

  const unreadCount = React.useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const loadBetData = React.useCallback(
    async (page = 1, type: "all" | "bet" | "win" | "rollback" = "all") => {
      setLoadingBets(true);
      try {
        const res = await getBetHistory({ page, pageSize: 10, type });
        setBetData(res);
      } catch {
        setBetData(null);
      } finally {
        setLoadingBets(false);
      }
    },
    []
  );

  React.useEffect(() => {
    if (!betHistoryOpen) return;
    void loadBetData(betPage, betTypeFilter);
  }, [betHistoryOpen, betPage, betTypeFilter, loadBetData]);

  const handleOpenPnlModal = () => {
    setPnlModalOpen(true);
    void loadBetData(1, "all");
  };

  const handleOpenMessages = () => {
    setMessagesOpen(true);
    if (IS_LIVE_API && isAuthenticated) {
      void getNotifications()
        .then((remote) => {
          if (remote) setNotifications(remote);
        })
        .catch(() => undefined);
    }
  };

  const handleRefreshBalance = async () => {
    setRefreshingBal(true);
    try {
      await syncBalanceFromServer();
      toast({
        title: "ব্যালেন্স আপডেট করা হয়েছে",
        variant: "success",
      });
    } finally {
      setTimeout(() => setRefreshingBal(false), 300);
    }
  };

  const accountId = user?.accountNumber || user?.username || "BN911";

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(accountId);
      toast({
        title: `অ্যাকাউন্ট আইডি (${accountId}) কপি করা হয়েছে`,
        variant: "success",
      });
    } catch {
      toast({
        title: "কপি করা যায়নি",
        variant: "danger",
      });
    }
  };

  const openEditProfileModal = () => {
    setEditName(user?.displayName || "");
    setEditEmail(user?.email || "");
    setEditError(null);
    setEditModalOpen(true);
  };

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedName = editName.trim();
    const cleanedEmail = editEmail.trim();
    if (cleanedName.length < 2) {
      setEditError("ডিসপ্লে নাম কমপক্ষে ২ অক্ষরের হতে হবে।");
      return;
    }
    setEditError(null);
    setSavingProfile(true);
    try {
      const updated = await updateProfile({
        displayName: cleanedName,
        email: cleanedEmail || undefined,
      });
      setUser(updated);
      toast({
        title: "প্রোফাইল তথ্য সংরক্ষিত হয়েছে",
        variant: "success",
      });
      setEditModalOpen(false);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "তথ্য আপডেট করা যায়নি।"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const openWithdrawPinModal = () => {
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setShowPins(false);
    setPinError(null);
    setPinModalOpen(true);
  };

  const handleSaveWithdrawPin = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    const cleanedNew = newPin.trim();
    const cleanedConfirm = confirmPin.trim();
    const hasExisting = Boolean(user?.hasWithdrawPassword);

    if (hasExisting && !currentPin.trim()) {
      setPinError("বর্তমান উত্তোলন পাসওয়ার্ড লিখুন।");
      return;
    }
    if (cleanedNew.length < 4 || cleanedNew.length > 20) {
      setPinError("নতুন উত্তোলন পাসওয়ার্ড ৪ থেকে ২০ অক্ষরের মধ্যে হতে হবে।");
      return;
    }
    if (cleanedNew !== cleanedConfirm) {
      setPinError("নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মেলেনি।");
      return;
    }

    setPinError(null);
    setSavingPin(true);
    try {
      await setWithdrawPassword({
        currentPassword: hasExisting ? currentPin.trim() : undefined,
        newPassword: cleanedNew,
        confirmPassword: cleanedConfirm,
      });
      if (user) {
        setUser({ ...user, hasWithdrawPassword: true });
      }
      toast({
        title: "উত্তোলন পাসওয়ার্ড সংরক্ষিত হয়েছে",
        description: "এখন থেকে উত্তোলনের সময় এই পাসওয়ার্ডটি ব্যবহৃত হবে।",
        variant: "success",
      });
      setPinModalOpen(false);
    } catch (err) {
      setPinError(
        err instanceof Error ? err.message : "পাসওয়ার্ড আপডেট করা যায়নি।"
      );
    } finally {
      setSavingPin(false);
    }
  };

  const handleSignOut = () => {
    signOut();
    router.push("/auth/login");
  };

  const hasPin = Boolean(user?.hasWithdrawPassword);

  if (authHydrating) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-3 py-4">
        <Skeleton className="h-44 w-full rounded-2xl bg-slate-200" />
        <Skeleton className="h-48 w-full rounded-2xl bg-slate-200" />
        <Skeleton className="h-64 w-full rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto max-w-xl pb-8">
        <div className="rounded-b-[28px] bg-gradient-to-b from-[#1A2E2B] to-[#0E3A37] px-4 pb-16 pt-3 text-white lg:rounded-2xl lg:pt-4">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              aria-label="Back to home"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <h1 className="text-base font-extrabold tracking-wide">
              My Account
            </h1>
            <span className="w-9" />
          </div>
        </div>

        <div className="-mt-10 mx-3 rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center shadow-md sm:mx-0">
          <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#F5E0B8] bg-[#FDF4E3] text-[#C88A20]">
            <UserIcon className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-extrabold text-[#111827]">
            BN911 মেম্বার সেন্টার
          </h2>
          <p className="mt-1 text-xs text-[#6B7280]">
            আপনার অ্যাকাউন্ট ব্যালেন্স, ডিপোজিট, উত্তোলন এবং রিওয়ার্ড দেখতে লগইন করুন।
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <Link href="/auth/login" className="flex-1">
              <Button variant="primary" size="lg" className="w-full">
                <LogIn className="h-4 w-4" aria-hidden="true" />
                লগইন করুন
              </Button>
            </Link>
            <Link href="/auth/register" className="flex-1">
              <Button variant="outline" size="lg" className="w-full">
                রেজিস্টার করুন
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  type MemberTile = {
    label: string;
    icon: LucideIcon;
    href?: string;
    onClick?: () => void;
    badge?: string | number | null;
  };

  const memberTiles: MemberTile[] = [
    {
      label: "My Rewards",
      icon: Gift,
      href: "/rewards",
      badge: 2,
    },
    {
      label: "Bet History",
      icon: History,
      onClick: () => {
        setBetPage(1);
        setBetHistoryOpen(true);
      },
    },
    {
      label: "Profit & Loss",
      icon: TrendingUp,
      onClick: handleOpenPnlModal,
    },
    {
      label: "Deposit Record",
      icon: ArrowDownCircle,
      href: "/wallet?type=deposit",
    },
    {
      label: "Withdrawal Record",
      icon: ArrowUpCircle,
      href: "/wallet?type=withdraw",
    },
    {
      label: "Transaction History",
      icon: ReceiptText,
      href: "/wallet",
    },
    {
      label: "My Account",
      icon: UserCheck,
      onClick: openEditProfileModal,
    },
    {
      label: "Security Center",
      icon: ShieldCheck,
      onClick: openWithdrawPinModal,
    },
    {
      label: "Invite Friends",
      icon: UserPlus,
      href: "/referral",
    },
    {
      label: "Mission",
      icon: Target,
      href: "/promotions",
      badge: 1,
    },
    {
      label: "Rebate",
      icon: Coins,
      href: "/vip",
    },
    {
      label: "Internal Message",
      icon: Mail,
      onClick: handleOpenMessages,
      badge: unreadCount > 0 ? unreadCount : null,
    },
    {
      label: "Suggestion",
      icon: MessageSquarePlus,
      href: "/support",
    },
    {
      label: "Download APP",
      icon: Download,
      onClick: () => setAppDownloadModalOpen(true),
    },
    {
      label: "Customer Service",
      icon: Headphones,
      href: "/support",
    },
    {
      label: "Logout",
      icon: LogOut,
      onClick: handleSignOut,
    },
  ];

  return (
    <div className="mx-auto max-w-2xl bg-white pb-8">
      {/* Dark Bronze-Emerald Curved Header Backdrop */}
      <div className="relative overflow-hidden rounded-b-[26px] bg-gradient-to-b from-[#2A2622] to-[#1A2D2B] px-4 pb-24 pt-3 text-white lg:rounded-2xl lg:pt-4">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 -top-8 h-32 w-32 rounded-full bg-[#C68A1E]/15 blur-2xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 top-0 h-28 w-28 rounded-full bg-emerald-400/10 blur-2xl"
        />
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            aria-label="Back to home"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <h1 className="text-base font-extrabold tracking-wide text-white">
            My Account
          </h1>
          <span className="w-9" aria-hidden="true" />
        </div>
      </div>

      {/* Floating Frosted Silver/Pearl VIP Member Card */}
      <div className="relative -mt-20 mx-3 overflow-hidden rounded-2xl border border-white/90 bg-gradient-to-br from-[#F6F8FB] via-[#E6ECF2] to-[#D4DFE8] p-4 shadow-[0_8px_24px_rgba(15,23,42,0.12)] sm:mx-0">
        {/* Embossed silver medal/crown watermark */}
        <Crown
          className="pointer-events-none absolute right-3 top-6 h-28 w-28 text-slate-500/10"
          aria-hidden="true"
        />

        {/* Top-right crimson Sign In > ribbon button */}
        <Link
          href="/rewards?tab=checkin"
          className="absolute right-0 top-0 inline-flex items-center gap-1.5 rounded-bl-2xl rounded-tr-2xl bg-gradient-to-r from-[#EF4444] to-[#B91C1C] px-3.5 py-1.5 text-[11px] font-extrabold text-white shadow-md transition-transform hover:scale-[1.02]"
        >
          <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign In</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>

        {/* Avatar & Member Info */}
        <div className="mt-2 flex items-center gap-3.5 pr-12">
          <div className="flex h-[66px] w-[66px] shrink-0 items-center justify-center rounded-full border-[3px] border-white bg-gradient-to-br from-[#0E3A37] to-[#1A2E2B] text-lg font-black text-white shadow-md">
            {getInitials(user.displayName || user.username)}
          </div>

          <div className="min-w-0 space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#64748B] to-[#334155] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white shadow-sm">
              <Crown className="h-2.5 w-2.5 text-slate-200" aria-hidden="true" />
              {user.vipTier?.toUpperCase() || "VIP0"}
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate font-mono text-sm font-black text-[#111827]">
                {accountId}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                aria-label="Copy Account ID"
                className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-700 hover:bg-white/70"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <span className="truncate font-medium">
                Nickname: {user.displayName}
              </span>
              <button
                type="button"
                onClick={openEditProfileModal}
                aria-label="Edit Nickname"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-600 hover:bg-white/80 hover:text-[#111827]"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            <p className="text-[11px] font-medium text-slate-500">
              Joined: {formatJoinedDate(user.joinedAt)}
            </p>
          </div>
        </div>

        {/* Balance Row */}
        <div className="mt-3.5 flex items-center justify-between pt-2">
          <span className="font-mono text-[22px] font-black tracking-tight text-[#1E293B] tabular-nums">
            {formatBDT(balance.availableBDT)}
          </span>
          <button
            type="button"
            onClick={handleRefreshBalance}
            aria-label="Refresh balance"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-white/70 hover:text-slate-800"
          >
            <RefreshCw
              className={cn("h-4 w-4", refreshingBal && "animate-spin")}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* 3 Glossy White 3D Pill Buttons */}
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setDepositModalOpen(true)}
            className="flex items-center justify-center rounded-full border border-white/95 bg-gradient-to-b from-white to-[#F1F5F9] px-2 py-2 text-xs font-extrabold text-[#1E293B] shadow-[0_3px_8px_rgba(15,23,42,0.1)] transition-transform active:scale-[0.98]"
          >
            Deposit
          </button>

          <button
            type="button"
            onClick={() => setWithdrawModalOpen(true)}
            className="flex items-center justify-center rounded-full border border-white/95 bg-gradient-to-b from-white to-[#F1F5F9] px-2 py-2 text-xs font-extrabold text-[#1E293B] shadow-[0_3px_8px_rgba(15,23,42,0.1)] transition-transform active:scale-[0.98]"
          >
            Withdrawal
          </button>

          <button
            type="button"
            onClick={openWithdrawPinModal}
            className="flex items-center justify-center rounded-full border border-white/95 bg-gradient-to-b from-white to-[#F1F5F9] px-2 py-2 text-xs font-extrabold text-[#1E293B] shadow-[0_3px_8px_rgba(15,23,42,0.1)] transition-transform active:scale-[0.98]"
          >
            <span className="truncate">Withdraw PIN</span>
          </button>
        </div>
      </div>

      {/* Admin Panel Shortcut (Admin Only) */}
      {user.isAdmin ? (
        <div className="mx-3 mt-3 sm:mx-0">
          <Link
            href="/admin"
            className="flex items-center justify-between rounded-xl bg-gradient-to-r from-[#064E3B] to-[#047857] px-4 py-3 text-white shadow-sm transition-opacity hover:opacity-95"
          >
            <div className="flex items-center gap-2.5">
              <Shield className="h-5 w-5 text-[#FFD15C]" aria-hidden="true" />
              <div>
                <p className="text-xs font-extrabold">
                  Open Admin Panel (/admin)
                </p>
                <p className="text-[10.5px] text-emerald-100">
                  ডিপোজিট/উত্তোলন অনুমোদন ও CMS পরিচালনা
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#FFD15C]" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {/* Pure White Member Center Canvas + 4x4 52px Champagne-Gold Icon Grid */}
      <section className="mt-4 bg-white px-4 pb-4 pt-2 sm:rounded-2xl sm:border sm:border-[#E5E7EB] sm:p-5 sm:shadow-sm">
        <div className="relative mb-5 flex items-center justify-between">
          <div className="relative z-10 inline-flex items-center rounded-full bg-[#E5E7EB] px-3.5 py-1 text-xs font-bold text-[#374151]">
            Member Center
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#E5E7EB]"
          />
          <span className="relative z-10 bg-white pl-2 text-[11px] font-medium text-[#6B7280]">
            {user.phone}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-x-2 gap-y-5">
          {memberTiles.map((tile) => {
            const Icon = tile.icon;
            const inner = (
              <>
                <span className="relative flex h-[52px] w-[52px] items-center justify-center rounded-full border border-[#F5E4C3] bg-[#FDF5E4] text-[#C6953B] transition-transform group-hover:scale-105">
                  <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                  {tile.badge !== undefined && tile.badge !== null ? (
                    <span className="font-numeric absolute -right-0.5 -top-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold leading-none text-white shadow-sm">
                      {tile.badge}
                    </span>
                  ) : null}
                </span>
                <span className="line-clamp-2 text-center text-[11px] font-medium leading-tight text-[#374151]">
                  {tile.label}
                </span>
              </>
            );

            if (tile.href) {
              return (
                <Link
                  key={tile.label}
                  href={tile.href}
                  className="group flex flex-col items-center gap-1.5 rounded-lg p-1 transition-colors hover:bg-slate-50"
                >
                  {inner}
                </Link>
              );
            }

            return (
              <button
                key={tile.label}
                type="button"
                onClick={tile.onClick}
                className="group flex flex-col items-center gap-1.5 rounded-lg p-1 transition-colors hover:bg-slate-50"
              >
                {inner}
              </button>
            );
          })}
        </div>
      </section>

      {/* Personal Info Edit Modal */}
      <Modal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="ব্যক্তিগত তথ্য আপডেট করুন"
        description="আপনার ডিসপ্লে নাম (Nickname) বা ইমেইল পরিবর্তন করুন।"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setEditModalOpen(false)}
              disabled={savingProfile}
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              form="bn911-edit-profile-form"
              variant="primary"
              size="md"
              disabled={savingProfile}
            >
              {savingProfile ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  সংরক্ষণ হচ্ছে...
                </>
              ) : (
                "সংরক্ষণ করুন"
              )}
            </Button>
          </div>
        }
      >
        <form
          id="bn911-edit-profile-form"
          onSubmit={handleSaveProfile}
          noValidate
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="member-display-name"
              className="block text-xs font-semibold text-foreground"
            >
              ডিসপ্লে নাম (Nickname)
            </label>
            <Input
              id="member-display-name"
              type="text"
              value={editName}
              onChange={(e) => {
                setEditName(e.target.value);
                setEditError(null);
              }}
              placeholder="আপনার নাম লিখুন"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="member-email"
              className="block text-xs font-semibold text-foreground"
            >
              ইমেইল (ঐচ্ছিক)
            </label>
            <Input
              id="member-email"
              type="email"
              value={editEmail}
              onChange={(e) => {
                setEditEmail(e.target.value);
                setEditError(null);
              }}
              placeholder="name@example.com"
            />
          </div>

          {editError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-btn border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{editError}</span>
            </div>
          ) : null}
        </form>
      </Modal>

      {/* Set / Change Withdrawal Password Modal */}
      <Modal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title={
          hasPin
            ? "উত্তোলন পাসওয়ার্ড পরিবর্তন করুন"
            : "উত্তোলন পাসওয়ার্ড সেট করুন"
        }
        description="আপনার BDT উত্তোলনের নিরাপত্তার জন্য ৪-২০ অক্ষরের একটি গোপন পাসওয়ার্ড সংরক্ষণ করুন।"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setPinModalOpen(false)}
              disabled={savingPin}
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              form="bn911-profile-pin-form"
              variant="primary"
              size="md"
              disabled={savingPin}
            >
              {savingPin ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  সংরক্ষণ হচ্ছে...
                </>
              ) : (
                "পাসওয়ার্ড সংরক্ষণ করুন"
              )}
            </Button>
          </div>
        }
      >
        <form
          id="bn911-profile-pin-form"
          onSubmit={handleSaveWithdrawPin}
          noValidate
          className="space-y-4"
        >
          {hasPin ? (
            <div className="space-y-1.5">
              <label
                htmlFor="profile-current-pin"
                className="block text-xs font-semibold text-foreground"
              >
                বর্তমান উত্তোলন পাসওয়ার্ড
              </label>
              <Input
                id="profile-current-pin"
                type={showPins ? "text" : "password"}
                autoComplete="current-password"
                value={currentPin}
                onChange={(e) => {
                  setCurrentPin(e.target.value);
                  setPinError(null);
                }}
                placeholder="বর্তমান পাসওয়ার্ড লিখুন"
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="profile-new-pin"
              className="block text-xs font-semibold text-foreground"
            >
              নতুন উত্তোলন পাসওয়ার্ড
            </label>
            <div className="relative">
              <Input
                id="profile-new-pin"
                type={showPins ? "text" : "password"}
                autoComplete="new-password"
                value={newPin}
                onChange={(e) => {
                  setNewPin(e.target.value);
                  setPinError(null);
                }}
                placeholder="৪-৬ সংখ্যার পাসওয়ার্ড লিখুন"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPins((prev) => !prev)}
                aria-label={showPins ? "Hide passwords" : "Show passwords"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPins ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-confirm-pin"
              className="block text-xs font-semibold text-foreground"
            >
              পাসওয়ার্ড নিশ্চিত করুন
            </label>
            <Input
              id="profile-confirm-pin"
              type={showPins ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPin}
              onChange={(e) => {
                setConfirmPin(e.target.value);
                setPinError(null);
              }}
              placeholder="আবার নতুন পাসওয়ার্ড লিখুন"
            />
          </div>

          {pinError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-btn border border-danger/35 bg-danger/10 px-3 py-2.5 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{pinError}</span>
            </div>
          ) : null}
        </form>
      </Modal>

      {/* Bet History Modal */}
      <Modal
        open={betHistoryOpen}
        onClose={() => setBetHistoryOpen(false)}
        title="বেট হিস্টোরি (Bet History)"
        description="আপনার সাম্প্রতিক গেম ওয়েজার ও জয়ের লেনদেনসমূহ।"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(["all", "bet", "win"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setBetTypeFilter(tab);
                  setBetPage(1);
                }}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-bold capitalize transition-colors",
                  betTypeFilter === tab
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-white text-muted-foreground hover:text-foreground"
                )}
              >
                {tab === "all" ? "সব" : tab === "bet" ? "বেট" : "জয়"}
              </button>
            ))}
          </div>

          {loadingBets ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : !betData || betData.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
              এখনো কোনো বেট হিস্টোরি পাওয়া যায়নি।
            </div>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {betData.items.map((item: BetHistoryItem) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-slate-50 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-foreground">
                      {item.gameSlug
                        ? item.gameSlug.replace(/-/g, " ").toUpperCase()
                        : item.type.toUpperCase()}
                    </p>
                    <p className="text-[10.5px] text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString()} • {item.reference}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={cn(
                        "font-mono text-xs font-black tabular-nums",
                        item.type === "win" ? "text-emerald-600" : "text-slate-900"
                      )}
                    >
                      {item.type === "win" ? "+" : "-"}
                      {formatBDT(item.amountBDT)}
                    </p>
                    <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {betData && betData.totalPages > 1 ? (
            <div className="flex items-center justify-between pt-2 text-xs">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={betPage <= 1 || loadingBets}
                onClick={() => setBetPage((p) => Math.max(1, p - 1))}
              >
                পূর্ববর্তী
              </Button>
              <span className="text-muted-foreground">
                পৃষ্ঠা {betPage} / {betData.totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={betPage >= betData.totalPages || loadingBets}
                onClick={() => setBetPage((p) => p + 1)}
              >
                পরবর্তী
              </Button>
            </div>
          ) : null}
        </div>
      </Modal>

      {/* Profit & Loss Summary Modal */}
      <Modal
        open={pnlModalOpen}
        onClose={() => setPnlModalOpen(false)}
        title="লাভ ও ক্ষতি সারাংশ (Profit & Loss)"
        description="আপনার অ্যাকাউন্টের মোট বেট ও জয়ের হিসাব।"
      >
        {loadingBets ? (
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-slate-50 p-3">
                <p className="text-[11px] font-semibold text-muted-foreground">
                  মোট বেট সংখ্যা
                </p>
                <p className="mt-1 font-mono text-lg font-black text-foreground">
                  {betData?.totalBetsCount ?? 0}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-slate-50 p-3">
                <p className="text-[11px] font-semibold text-muted-foreground">
                  মোট ওয়েজার
                </p>
                <p className="mt-1 font-mono text-lg font-black text-foreground">
                  {formatBDT(betData?.totalWageredBDT ?? 0)}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-[11px] font-semibold text-emerald-700">
                  মোট জয় (Won)
                </p>
                <p className="mt-1 font-mono text-lg font-black text-emerald-700">
                  {formatBDT(betData?.totalWonBDT ?? 0)}
                </p>
              </div>
              <div className="rounded-xl border border-[#F5E0B8] bg-[#FDF4E3] p-3">
                <p className="text-[11px] font-semibold text-[#9A6712]">
                  নিট ফলাফল (Net P&L)
                </p>
                <p
                  className={cn(
                    "mt-1 font-mono text-lg font-black",
                    (betData?.totalWonBDT ?? 0) -
                      (betData?.totalWageredBDT ?? 0) >=
                      0
                      ? "text-emerald-700"
                      : "text-rose-600"
                  )}
                >
                  {formatBDT(
                    (betData?.totalWonBDT ?? 0) - (betData?.totalWageredBDT ?? 0),
                    { showSign: true }
                  )}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              বিস্তারিত ডিপোজিট ও উত্তোলন রেকর্ড দেখতে Transaction History ব্যবহার করুন।
            </p>
          </div>
        )}
      </Modal>

      {/* Internal Message / Notifications Modal */}
      <Modal
        open={messagesOpen}
        onClose={() => setMessagesOpen(false)}
        title="ইনবক্স ও নোটিফিকেশন (Internal Message)"
        footer={
          notifications.length > 0 ? (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={markAllNotificationsRead}
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                সবগুলো পঠিত চিহ্নিত করুন
              </Button>
            </div>
          ) : undefined
        }
      >
        {notifications.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            আপনার ইনবক্সে কোনো নতুন বার্তা নেই।
          </div>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {notifications.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => markNotificationRead(item.id)}
                className={cn(
                  "w-full rounded-xl border p-3 text-left transition-colors",
                  item.read
                    ? "border-border bg-white opacity-80"
                    : "border-emerald-200 bg-emerald-50/70"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-foreground">
                    {item.title}
                  </p>
                  {!item.read ? (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                  ) : null}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {item.message}
                </p>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
