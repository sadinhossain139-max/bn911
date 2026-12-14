"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Dices,
  Eye,
  EyeOff,
  Headphones,
  History,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  Phone,
  RefreshCw,
  Settings,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { WithdrawModal } from "@/components/wallet/WithdrawModal";
import {
  getBetHistory,
  setWithdrawPassword,
  updateProfile,
} from "@/lib/api";
import type { BetHistoryResponse } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const KYC_BADGE_MAP = {
  verified: { label: "Verified", variant: "success" as const },
  pending: { label: "Pending", variant: "gold" as const },
  unverified: { label: "Unverified", variant: "muted" as const },
};

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function ProfilePage() {
  const router = useRouter();

  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const authHydrating = useAppStore((state) => state.authHydrating);
  const user = useAppStore((state) => state.user);
  const setUser = useAppStore((state) => state.setUser);
  const signOut = useAppStore((state) => state.signOut);

  const balance = useAppStore((state) => state.balance);
  const hideBalance = useAppStore((state) => state.hideBalance);
  const toggleHideBalance = useAppStore((state) => state.toggleHideBalance);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );
  const setDepositModalOpen = useAppStore((state) => state.setDepositModalOpen);

  // Hero actions state
  const [copiedId, setCopiedId] = React.useState(false);
  const [refreshingBalance, setRefreshingBalance] = React.useState(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = React.useState(false);

  // Personal Info Modal state
  const [infoModalOpen, setInfoModalOpen] = React.useState(false);
  const [editDisplayName, setEditDisplayName] = React.useState("");
  const [editEmail, setEditEmail] = React.useState("");
  const [infoError, setInfoError] = React.useState<string | null>(null);
  const [savingInfo, setSavingInfo] = React.useState(false);

  // Withdraw Password Modal state
  const [pinModalOpen, setPinModalOpen] = React.useState(false);
  const [currentPin, setCurrentPin] = React.useState("");
  const [newPin, setNewPin] = React.useState("");
  const [confirmPin, setConfirmPin] = React.useState("");
  const [showPins, setShowPins] = React.useState(false);
  const [pinError, setPinError] = React.useState<string | null>(null);
  const [savingPin, setSavingPin] = React.useState(false);

  // Bet History panel state
  const [showBetHistory, setShowBetHistory] = React.useState(false);
  const [betHistoryType, setBetHistoryType] = React.useState<
    "all" | "bet" | "win" | "rollback"
  >("all");
  const [betHistoryPage, setBetHistoryPage] = React.useState(1);
  const [betHistory, setBetHistory] = React.useState<BetHistoryResponse | null>(
    null
  );
  const [loadingBets, setLoadingBets] = React.useState(false);
  const betHistoryRef = React.useRef<HTMLDivElement>(null);

  const fetchBetHistory = React.useCallback(
    async (page: number, type: "all" | "bet" | "win" | "rollback") => {
      setLoadingBets(true);
      try {
        const res = await getBetHistory({ page, pageSize: 10, type });
        setBetHistory(res);
      } catch (err) {
        toast({
          title: "বেট হিস্টোরি লোড ব্যর্থ",
          description:
            err instanceof Error ? err.message : "আবার চেষ্টা করুন।",
          variant: "danger",
        });
      } finally {
        setLoadingBets(false);
      }
    },
    []
  );

  React.useEffect(() => {
    if (showBetHistory && isAuthenticated) {
      void fetchBetHistory(betHistoryPage, betHistoryType);
    }
  }, [showBetHistory, isAuthenticated, betHistoryPage, betHistoryType, fetchBetHistory]);

  const handleOpenBetHistory = () => {
    setShowBetHistory(true);
    window.setTimeout(() => {
      betHistoryRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 60);
  };

  const handleCopyAccountId = async () => {
    const accountId = user?.accountNumber || user?.id.slice(0, 8) || "91100000";
    try {
      await navigator.clipboard.writeText(accountId);
      setCopiedId(true);
      toast({
        title: "অ্যাকাউন্ট আইডি কপি হয়েছে",
        description: `আইডি: ${accountId}`,
        variant: "success",
        durationMs: 2200,
      });
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast({
        title: "অ্যাকাউন্ট আইডি",
        description: accountId,
        variant: "info",
      });
    }
  };

  const handleRefreshBalance = async () => {
    if (refreshingBalance) return;
    setRefreshingBalance(true);
    try {
      await syncBalanceFromServer();
      toast({
        title: "ব্যালেন্স আপডেট হয়েছে",
        variant: "success",
        durationMs: 1800,
      });
    } catch {
      toast({
        title: "ব্যালেন্স রিফ্রেশ ব্যর্থ",
        description: "অনুগ্রহ করে আবার চেষ্টা করুন।",
        variant: "danger",
      });
    } finally {
      setRefreshingBalance(false);
    }
  };

  const openPersonalInfoModal = () => {
    if (!user) return;
    setEditDisplayName(user.displayName);
    setEditEmail(user.email);
    setInfoError(null);
    setInfoModalOpen(true);
  };

  const handleSavePersonalInfo = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    const trimmedName = editDisplayName.trim();
    const trimmedEmail = editEmail.trim().toLowerCase();

    if (trimmedName.length < 2 || trimmedName.length > 60) {
      setInfoError("নাম ২ থেকে ৬০ অক্ষরের মধ্যে হতে হবে।");
      return;
    }
    if (!trimmedEmail.includes("@")) {
      setInfoError("সঠিক ইমেইল ঠিকানা দিন।");
      return;
    }

    setInfoError(null);
    setSavingInfo(true);
    try {
      const updated = await updateProfile({
        displayName: trimmedName,
        email: trimmedEmail,
      });
      setUser(updated);
      toast({
        title: "ব্যক্তিগত তথ্য আপডেট হয়েছে",
        variant: "success",
      });
      setInfoModalOpen(false);
    } catch (err) {
      setInfoError(
        err instanceof Error ? err.message : "তথ্য আপডেট করা যায়নি।"
      );
    } finally {
      setSavingInfo(false);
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

  if (authHydrating) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 pb-20 lg:pb-6">
        <Skeleton className="h-56 w-full rounded-card" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 rounded-card" />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto max-w-md py-8 pb-24 lg:pb-10">
        <Card className="border-border bg-card shadow-sm">
          <CardContent className="flex flex-col items-center space-y-4 p-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-primary">
              <UserIcon className="h-7 w-7" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h1 className="font-display text-xl font-bold text-foreground">
                আপনার BN911 প্রোফাইল
              </h1>
              <p className="text-sm text-muted-foreground">
                ব্যালেন্স, ডিপোজিট, উত্তোলন পাসওয়ার্ড এবং বেট হিস্টোরি দেখতে লগইন করুন।
              </p>
            </div>
            <div className="flex w-full flex-col gap-2.5 pt-2">
              <Link href="/auth/login" className="w-full">
                <Button variant="primary" size="lg" className="w-full">
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  লগইন করুন
                </Button>
              </Link>
              <Link href="/auth/register" className="w-full">
                <Button variant="outline" size="lg" className="w-full">
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  নতুন অ্যাকাউন্ট তৈরি করুন
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const initials = user.displayName
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const kycMeta = KYC_BADGE_MAP[user.kycStatus] ?? KYC_BADGE_MAP.unverified;
  const accountIdDisplay = user.accountNumber || "91100000";
  const hasPin = Boolean(user.hasWithdrawPassword);

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-24 lg:pb-8">
      {/* 1. Top Hero Account Card */}
      <section
        aria-label="Player account summary"
        className="relative overflow-hidden rounded-card border border-emerald-700/30 bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-900 p-4 text-white shadow-lg shadow-emerald-900/15 sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-amber-400/15 blur-2xl"
        />

        {/* User identity header */}
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-white/30 bg-white/15 font-display text-base font-extrabold text-white shadow-sm sm:h-14 sm:w-14 sm:text-lg">
              {initials}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-display text-base font-bold text-white sm:text-lg">
                  {user.displayName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                  <Crown className="h-3 w-3 text-amber-300" aria-hidden="true" />
                  {user.vipTier}
                </span>
              </div>
              <p className="truncate text-xs text-emerald-100/85">
                @{user.username}
              </p>
            </div>
          </div>

          <Badge
            variant={kycMeta.variant}
            className="shrink-0 border-white/25 bg-white/95 text-[10px] font-bold"
          >
            KYC: {kycMeta.label}
          </Badge>
        </div>

        {/* Account ID & Phone rows */}
        <div className="relative mt-3.5 flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 backdrop-blur-sm">
            <span className="text-emerald-100/90">আইডি:</span>
            <span className="font-numeric font-bold tracking-wide text-white">
              {accountIdDisplay}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyAccountId()}
              aria-label="Copy account ID"
              className="ml-0.5 inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white transition-colors hover:bg-white/30"
            >
              {copiedId ? (
                <>
                  <Check className="h-3 w-3" aria-hidden="true" />
                  কপিড
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  কপি
                </>
              )}
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 backdrop-blur-sm">
            <Phone className="h-3 w-3 text-emerald-200" aria-hidden="true" />
            <span className="font-numeric font-medium text-white">
              {user.phone}
            </span>
          </div>
        </div>

        {/* Balance Strip */}
        <div className="relative mt-4 rounded-card border border-white/15 bg-black/20 p-3.5 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-emerald-100/85">
                মোট উপলব্ধ ব্যালেন্স (BDT)
              </p>
              <p className="font-numeric mt-0.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {hideBalance ? "৳ ••••••" : formatBDT(balance.availableBDT)}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleHideBalance}
                aria-label={hideBalance ? "Show balance" : "Hide balance"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                {hideBalance ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleRefreshBalance()}
                disabled={refreshingBalance}
                aria-label="Refresh balance"
                className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-60"
              >
                <RefreshCw
                  className={cn("h-4 w-4", refreshingBalance && "animate-spin")}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Primary Action Row: Deposit & Withdraw */}
          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDepositModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-btn bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 shadow-sm transition-transform hover:bg-emerald-50 active:scale-[0.98]"
            >
              <ArrowDownCircle className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              ডিপোজিট
            </button>
            <button
              type="button"
              onClick={() => setWithdrawModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-btn bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-transform hover:bg-amber-300 active:scale-[0.98]"
            >
              <ArrowUpCircle className="h-4 w-4 text-slate-900" aria-hidden="true" />
              উত্তোলন
            </button>
          </div>
        </div>
      </section>

      {/* 2. Admin Panel Banner (strictly admin only) */}
      {user.isAdmin ? (
        <Link
          href="/admin"
          className="flex items-center justify-between gap-3 rounded-card border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-900 shadow-sm transition-colors hover:bg-emerald-100/80"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-btn bg-primary text-white">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-emerald-950">
                Admin Panel
              </p>
              <p className="text-xs text-emerald-800">
                ডিপোজিট/উইথড্র অনুমোদন, পেমেন্ট নম্বর ও নোটিশ ম্যানেজ করুন
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        </Link>
      ) : null}

      {/* 3. Quick Action Grid (2x4 Bangladeshi Portal Menu) */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold text-foreground">
            কুইক মেনু
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {/* 1. Personal Info */}
            <button
              type="button"
              onClick={openPersonalInfoModal}
              className="flex flex-col items-center justify-center gap-2 rounded-card border border-border bg-secondary/40 p-3.5 text-center transition-colors hover:border-primary/40 hover:bg-emerald-50/50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-primary">
                <UserIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-foreground">
                ব্যক্তিগত তথ্য
              </span>
            </button>

            {/* 2. Withdraw Password */}
            <button
              type="button"
              onClick={openWithdrawPinModal}
              className="relative flex flex-col items-center justify-center gap-1.5 rounded-card border border-border bg-secondary/40 p-3.5 text-center transition-colors hover:border-primary/40 hover:bg-emerald-50/50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-foreground">
                উত্তোলন পাসওয়ার্ড
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-bold",
                  hasPin
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-800"
                )}
              >
                {hasPin ? "সেট করা আছে" : "সেট করুন"}
              </span>
            </button>

            {/* 3. Bet History */}
            <button
              type="button"
              onClick={handleOpenBetHistory}
              className={cn(
                "flex flex-col items-center justify-center gap-2 rounded-card border p-3.5 text-center transition-colors",
                showBetHistory
                  ? "border-primary bg-emerald-50/70"
                  : "border-border bg-secondary/40 hover:border-primary/40 hover:bg-emerald-50/50"
              )}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                <Dices className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-foreground">
                বেট হিস্টোরি
              </span>
            </button>

            {/* 4. Transaction Record */}
            <Link
              href="/wallet"
              className="flex flex-col items-center justify-center gap-2 rounded-card border border-border bg-secondary/40 p-3.5 text-center transition-colors hover:border-primary/40 hover:bg-emerald-50/50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-foreground">
                লেনদেন রেকর্ড
              </span>
            </Link>

            {/* 5. VIP Club */}
            <Link
              href="/vip"
              className="flex flex-col items-center justify-center gap-2 rounded-card border border-border bg-secondary/40 p-3.5 text-center transition-colors hover:border-amber-300 hover:bg-amber-50/50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-gold">
                <Crown className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-foreground">
                ভিআইপি ক্লাব
              </span>
            </Link>

            {/* 6. Referral */}
            <Link
              href="/referral"
              className="flex flex-col items-center justify-center gap-2 rounded-card border border-border bg-secondary/40 p-3.5 text-center transition-colors hover:border-primary/40 hover:bg-emerald-50/50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-foreground">
                রেফারেল
              </span>
            </Link>

            {/* 7. Responsible Gaming */}
            <Link
              href="/responsible-gaming"
              className="flex flex-col items-center justify-center gap-2 rounded-card border border-border bg-secondary/40 p-3.5 text-center transition-colors hover:border-teal-400/50 hover:bg-teal-50/50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-foreground">
                দায়িত্বশীল গেমিং
              </span>
            </Link>

            {/* 8. Support */}
            <Link
              href="/support"
              className="flex flex-col items-center justify-center gap-2 rounded-card border border-border bg-secondary/40 p-3.5 text-center transition-colors hover:border-primary/40 hover:bg-emerald-50/50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                <Headphones className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-foreground">
                সাপোর্ট
              </span>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* 4. Bet History Section (opened from Quick Menu) */}
      {showBetHistory ? (
        <div ref={betHistoryRef}>
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-primary" aria-hidden="true" />
                <CardTitle className="text-base font-bold text-foreground">
                  বেট হিস্টোরি
                </CardTitle>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowBetHistory(false)}
              >
                লুকান
              </Button>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-btn border border-border bg-secondary/50 p-2.5 text-center">
                  <p className="text-[11px] text-muted-foreground">মোট বেট</p>
                  <p className="font-numeric mt-0.5 text-sm font-bold text-foreground sm:text-base">
                    {betHistory?.totalBetsCount ?? 0}
                  </p>
                </div>
                <div className="rounded-btn border border-border bg-secondary/50 p-2.5 text-center">
                  <p className="text-[11px] text-muted-foreground">মোট ওয়েজার</p>
                  <p className="font-numeric mt-0.5 text-sm font-bold text-foreground sm:text-base">
                    {formatBDT(betHistory?.totalWageredBDT ?? 0, { decimals: 0 })}
                  </p>
                </div>
                <div className="rounded-btn border border-border bg-emerald-50/70 p-2.5 text-center">
                  <p className="text-[11px] text-emerald-700">মোট জয়</p>
                  <p className="font-numeric mt-0.5 text-sm font-bold text-primary sm:text-base">
                    {formatBDT(betHistory?.totalWonBDT ?? 0, { decimals: 0 })}
                  </p>
                </div>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { value: "all", label: "সব" },
                    { value: "bet", label: "বেট" },
                    { value: "win", label: "জয়" },
                    { value: "rollback", label: "রিফান্ড" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => {
                      setBetHistoryType(tab.value);
                      setBetHistoryPage(1);
                    }}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      betHistoryType === tab.value
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* List */}
              {loadingBets ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-14 w-full rounded-btn" />
                  ))}
                </div>
              ) : !betHistory || betHistory.items.length === 0 ? (
                <p className="rounded-btn border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
                  এখনো কোনো বেট রেকর্ড পাওয়া যায়নি।
                </p>
              ) : (
                <div className="divide-y divide-border rounded-btn border border-border">
                  {betHistory.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              item.type === "win"
                                ? "success"
                                : item.type === "rollback"
                                  ? "gold"
                                  : "muted"
                            }
                            className="text-[10px] uppercase"
                          >
                            {item.type}
                          </Badge>
                          <span className="truncate text-xs font-semibold capitalize text-foreground">
                            {item.gameSlug?.replace(/-/g, " ") || "Casino Game"}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {formatDateTime(item.createdAt)} • {item.reference}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "font-numeric shrink-0 text-sm font-bold",
                          item.type === "win" || item.type === "rollback"
                            ? "text-success"
                            : "text-foreground"
                        )}
                      >
                        {item.type === "win" || item.type === "rollback"
                          ? "+"
                          : "-"}
                        {formatBDT(item.amountBDT)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {betHistory && betHistory.totalPages > 1 ? (
                <div className="flex items-center justify-between pt-1 text-xs">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={betHistoryPage <= 1 || loadingBets}
                    onClick={() => setBetHistoryPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    পূর্ববর্তী
                  </Button>
                  <span className="font-numeric text-muted-foreground">
                    পৃষ্ঠা {betHistory.page} / {betHistory.totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      betHistoryPage >= betHistory.totalPages || loadingBets
                    }
                    onClick={() =>
                      setBetHistoryPage((p) =>
                        Math.min(betHistory.totalPages, p + 1)
                      )
                    }
                  >
                    পরবর্তী
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* 5. Sign Out Button */}
      <Button
        type="button"
        variant="outline"
        size="lg"
        onClick={handleSignOut}
        className="w-full border-danger/30 bg-card text-danger hover:bg-danger/10"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        সাইন আউট
      </Button>

      {/* Personal Info Edit Modal */}
      <Modal
        open={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        title="ব্যক্তিগত তথ্য আপডেট করুন"
        description="আপনার প্রোফাইলের নাম এবং ইমেইল ঠিকানা পরিবর্তন করুন।"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setInfoModalOpen(false)}
              disabled={savingInfo}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="bn911-personal-info-form"
              variant="primary"
              size="md"
              disabled={savingInfo}
            >
              {savingInfo ? (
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
          id="bn911-personal-info-form"
          onSubmit={handleSavePersonalInfo}
          noValidate
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="profile-display-name"
              className="block text-xs font-semibold text-foreground"
            >
              ডিসপ্লে নাম (Display Name)
            </label>
            <Input
              id="profile-display-name"
              type="text"
              value={editDisplayName}
              onChange={(e) => {
                setEditDisplayName(e.target.value);
                setInfoError(null);
              }}
              placeholder="আপনার পুরো নাম"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-email"
              className="block text-xs font-semibold text-foreground"
            >
              ইমেইল ঠিকানা (Email)
            </label>
            <Input
              id="profile-email"
              type="email"
              value={editEmail}
              onChange={(e) => {
                setEditEmail(e.target.value);
                setInfoError(null);
              }}
              placeholder="you@example.com"
            />
          </div>

          <div className="rounded-btn border border-border bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
            মোবাইল নম্বর (<span className="font-numeric font-semibold text-foreground">{user.phone}</span>) পরিবর্তনের জন্য সাপোর্টে যোগাযোগ করুন।
          </div>

          {infoError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-btn border border-danger/35 bg-danger/10 px-3 py-2.5 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{infoError}</span>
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
              Cancel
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

      {/* Withdraw Modal (with automatic first-time PIN setup guard) */}
      <WithdrawModal
        open={withdrawModalOpen}
        onClose={() => setWithdrawModalOpen(false)}
      />
    </div>
  );
}
