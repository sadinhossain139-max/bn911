"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Coins,
  Copy,
  Crown,
  Flame,
  Gamepad2,
  Gift,
  Info,
  Loader2,
  Lock,
  Pencil,
  RefreshCw,
  UserPlus,
  Wallet,
} from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  claimDailyCheckIn,
  getDailyCheckInStatus,
  getVipTiers,
  updateProfile,
} from "@/lib/api";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import type {
  CheckInDayTier,
  DailyCheckInStatus,
  VipTier,
} from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const GUEST_CHECKIN_PREVIEW_DAYS: CheckInDayTier[] = [
  {
    day: 1,
    label: "Day 1",
    rewardBDT: 5,
    minDepositBDT: 100,
    minWagerBDT: 0,
    requirementText: "আজকে অন্তত ৳১০০ সম্পন্ন ডিপোজিট করুন",
    status: "incomplete",
  },
  {
    day: 2,
    label: "Day 2",
    rewardBDT: 10,
    minDepositBDT: 150,
    minWagerBDT: 200,
    requirementText: "আজকে অন্তত ৳১৫০ ডিপোজিট ও ৳২০০ ওয়েজার করুন",
    status: "locked",
  },
  {
    day: 3,
    label: "Day 3",
    rewardBDT: 20,
    minDepositBDT: 200,
    minWagerBDT: 400,
    requirementText: "আজকে অন্তত ৳২০০ ডিপোজিট ও ৳৪০০ ওয়েজার করুন",
    status: "locked",
  },
  {
    day: 4,
    label: "Day 4",
    rewardBDT: 30,
    minDepositBDT: 300,
    minWagerBDT: 600,
    requirementText: "আজকে অন্তত ৳৩০০ ডিপোজিট ও ৳৬০০ ওয়েজার করুন",
    status: "locked",
  },
  {
    day: 5,
    label: "Day 5",
    rewardBDT: 50,
    minDepositBDT: 500,
    minWagerBDT: 1000,
    requirementText: "আজকে অন্তত ৳৫০০ ডিপোজিট ও ৳১,০০০ ওয়েজার করুন",
    status: "locked",
  },
  {
    day: 6,
    label: "Day 6",
    rewardBDT: 80,
    minDepositBDT: 800,
    minWagerBDT: 1500,
    requirementText: "আজকে অন্তত ৳৮০০ ডিপোজিট ও ৳১,৫০০ ওয়েজার করুন",
    status: "locked",
  },
  {
    day: 7,
    label: "Day 7",
    rewardBDT: 150,
    minDepositBDT: 1000,
    minWagerBDT: 2500,
    requirementText: "মেগা ডে ৭! আজকে ৳১,০০০ ডিপোজিট ও ৳২,৫০০ ওয়েজার করুন",
    status: "locked",
  },
];

export default function RewardsHubPage() {
  const user = useAppStore((state) => state.user);
  const setUser = useAppStore((state) => state.setUser);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const balance = useAppStore((state) => state.balance);
  const setBalance = useAppStore((state) => state.setBalance);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );
  const setLuckyWheelOpen = useAppStore((state) => state.setLuckyWheelOpen);
  const setDepositModalOpen = useAppStore((state) => state.setDepositModalOpen);

  const [refreshingBal, setRefreshingBal] = React.useState(false);
  const [checkInOpen, setCheckInOpen] = React.useState(false);
  const [rescueOpen, setRescueOpen] = React.useState(false);
  const [vipTiers, setVipTiers] = React.useState<VipTier[]>([]);

  const [checkInStatus, setCheckInStatus] =
    React.useState<DailyCheckInStatus | null>(null);
  const [loadingCheckIn, setLoadingCheckIn] = React.useState(false);
  const [claimingCheckIn, setClaimingCheckIn] = React.useState(false);
  const [inspectedDay, setInspectedDay] = React.useState<number | null>(null);

  const [editOpen, setEditOpen] = React.useState(false);
  const [editName, setEditName] = React.useState("");
  const [editError, setEditError] = React.useState<string | null>(null);
  const [savingName, setSavingName] = React.useState(false);

  // Open daily check-in automatically when navigated via ?tab=checkin
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "checkin") {
      setCheckInOpen(true);
    }
  }, []);

  const loadCheckInStatus = React.useCallback(async () => {
    if (!isAuthenticated) {
      setCheckInStatus(null);
      return;
    }
    setLoadingCheckIn(true);
    try {
      const status = await getDailyCheckInStatus();
      setCheckInStatus(status);
      setInspectedDay(status.nextDay);
    } catch {
      // Leave current checkInStatus intact if offline error
    } finally {
      setLoadingCheckIn(false);
    }
  }, [isAuthenticated]);

  // Fetch check-in status on auth/balance updates + modal opens
  React.useEffect(() => {
    void loadCheckInStatus();
  }, [loadCheckInStatus, balance.availableBDT, checkInOpen]);

  // Load VIP tiers for Rescue Fund modal
  React.useEffect(() => {
    getVipTiers()
      .then((tiers) => setVipTiers(tiers))
      .catch(() => undefined);
  }, []);

  const handleRefreshBalance = async () => {
    setRefreshingBal(true);
    try {
      await syncBalanceFromServer();
      await loadCheckInStatus();
      toast({
        title: "ব্যালেন্স ও ডেইলি স্ট্যাটাস আপডেট হয়েছে",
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
        title: `আইডি (${accountId}) কপি করা হয়েছে`,
        variant: "success",
      });
    } catch {
      toast({
        title: "কপি করা যায়নি",
        variant: "danger",
      });
    }
  };

  const openEditName = () => {
    setEditName(user?.displayName || "");
    setEditError(null);
    setEditOpen(true);
  };

  const handleSaveName = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = editName.trim();
    if (cleaned.length < 2) {
      setEditError("ডিসপ্লে নাম কমপক্ষে ২ অক্ষরের হতে হবে।");
      return;
    }
    setEditError(null);
    setSavingName(true);
    try {
      const updated = await updateProfile({ displayName: cleaned });
      setUser(updated);
      toast({
        title: "ডিসপ্লে নাম আপডেট হয়েছে",
        variant: "success",
      });
      setEditOpen(false);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "নাম আপডেট করা যায়নি।"
      );
    } finally {
      setSavingName(false);
    }
  };

  const handleClaimDailyCheckIn = async () => {
    if (claimingCheckIn) return;
    setClaimingCheckIn(true);
    try {
      const res = await claimDailyCheckIn();
      setBalance(res.balance);
      setCheckInStatus(res.status);
      setInspectedDay(res.claimedDay);
      toast({
        title: `Day ${res.claimedDay} সাইন-ইন সম্পন্ন!`,
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "সাইন-ইন সম্পন্ন হয়নি",
        description:
          err instanceof Error
            ? err.message
            : "আজকের সাইন-ইন শর্ত এখনো পূরণ হয়নি।",
        variant: "danger",
      });
      void loadCheckInStatus();
    } finally {
      setClaimingCheckIn(false);
    }
  };

  const vipProgress = Math.max(0, Math.min(100, user?.vipProgressPercent ?? 0));

  const displayedDays = checkInStatus?.days ?? GUEST_CHECKIN_PREVIEW_DAYS;
  const activeInspectDayObj =
    displayedDays.find(
      (d) => d.day === (inspectedDay ?? checkInStatus?.nextDay ?? 1)
    ) ?? displayedDays[0];

  const reqDeposit = checkInStatus?.requiredDepositBDT ?? 100;
  const todayDeposit = checkInStatus?.todayDepositBDT ?? 0;
  const depositPct = Math.min(
    100,
    reqDeposit > 0 ? Math.round((todayDeposit / reqDeposit) * 100) : 100
  );

  const reqWager = checkInStatus?.requiredWagerBDT ?? 0;
  const todayWager = checkInStatus?.todayWagerBDT ?? 0;
  const wagerPct = Math.min(
    100,
    reqWager > 0 ? Math.round((todayWager / reqWager) * 100) : 100
  );

  const nextDayTier =
    displayedDays.find((d) => d.day === (checkInStatus?.nextDay ?? 1)) ??
    displayedDays[0];

  const showSignInTileBadge = Boolean(
    isAuthenticated && checkInStatus && !checkInStatus.checkedInToday
  );

  return (
    <div className="mx-auto max-w-2xl bg-white pb-8">
      {/* Vibrant Coral-Orange Header with Decorative Glows & REWARD Watermark */}
      <div className="relative overflow-hidden rounded-b-[28px] bg-gradient-to-b from-[#FF8C61] via-[#F96B42] to-[#E8452C] px-4 pb-24 pt-3 text-white lg:rounded-2xl lg:pt-4">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 -top-8 h-32 w-32 rounded-full bg-white/15 blur-xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 bottom-6 h-28 w-28 rounded-full bg-amber-300/20 blur-xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-10 select-none text-center text-[52px] font-black tracking-widest text-white/15"
        >
          REWARD
        </span>

        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/profile"
            aria-label="Back to My Account"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#FFE047] transition-colors hover:bg-white/15"
          >
            <ChevronLeft className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
          </Link>
          <h1 className="text-base font-extrabold tracking-wide text-[#FFE047]">
            My Rewards
          </h1>
          <span className="w-9" aria-hidden="true" />
        </div>
      </div>

      {/* Floating Frosted Silver VIP Card */}
      <div className="relative -mt-16 mx-3 overflow-hidden rounded-2xl border border-white/90 bg-gradient-to-br from-[#F6F8FB] via-[#E6ECF2] to-[#D4DFE8] p-4 shadow-lg sm:mx-0">
        <Crown
          className="pointer-events-none absolute right-2 top-8 h-28 w-28 text-slate-500/10"
          aria-hidden="true"
        />

        {/* Top-right crimson Sign In > ribbon opening Check-In Modal */}
        <button
          type="button"
          onClick={() => setCheckInOpen(true)}
          className="absolute right-0 top-0 inline-flex items-center gap-1.5 rounded-bl-2xl rounded-tr-2xl bg-gradient-to-r from-[#EF4444] to-[#B91C1C] px-3.5 py-1.5 text-[11px] font-extrabold text-white shadow-md transition-transform hover:scale-[1.02]"
        >
          <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign In</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {isAuthenticated && user ? (
          <>
            <div className="mt-2 flex items-center gap-3 pr-14">
              <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full border-2 border-[#F5B82E] bg-gradient-to-br from-[#F97316] to-[#EA580C] text-base font-black text-white shadow">
                {(user.displayName || user.username).slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-mono text-sm font-black text-[#111827]">
                    {accountId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    aria-label="Copy Account ID"
                    className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-700 hover:bg-white/80"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-xs font-medium text-slate-600">
                    Nickname: {user.displayName}
                  </p>
                  <button
                    type="button"
                    onClick={openEditName}
                    aria-label="Edit Nickname"
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-600 hover:bg-white/80 hover:text-[#111827]"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  <span className="font-mono text-lg font-black text-[#1E293B] tabular-nums">
                    {formatBDT(balance.availableBDT)}
                  </span>
                  <button
                    type="button"
                    onClick={handleRefreshBalance}
                    aria-label="Refresh balance"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-white/70 hover:text-slate-800"
                  >
                    <RefreshCw
                      className={cn("h-4 w-4", refreshingBal && "animate-spin")}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-3.5 space-y-1.5 border-t border-slate-300/60 pt-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-slate-500">
                  <Crown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {user.vipTier}
                </span>
                <Link
                  href="/vip"
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-slate-950"
                >
                  <span>Benefits</span>
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-800 text-white">
                    <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </Link>
              </div>

              <div className="flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-300/80">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#F59E0B] transition-all duration-300"
                    style={{ width: `${vipProgress}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] font-bold text-slate-500">
                  {vipProgress}%
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-md">
                <AssetImage
                  src={CUSTOM_ASSETS.SITE_LOGO}
                  alt="BN911 Rewards"
                  width={48}
                  height={48}
                  eager
                  className="h-full w-full object-cover"
                  fallback={<Crown className="h-6 w-6 text-amber-500" />}
                />
              </span>
              <div>
                <p className="text-sm font-extrabold text-[#111827]">
                  BN911 রিওয়ার্ড ক্লাব
                </p>
                <p className="text-xs text-slate-600">
                  ৭-দিনের ডেইলি সাইন-ইন ও VIP ক্যাশব্যাক পেতে লগইন করুন।
                </p>
              </div>
            </div>
            <Link href="/auth/login">
              <Button variant="primary" size="sm">
                লগইন
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* 2x2 Vibrant Centered Gradient Tiles */}
      <section className="mx-3 mt-5 grid grid-cols-2 gap-3.5 sm:mx-0">
        {/* 1. Bonus -> Lucky Spin Wheel */}
        <button
          type="button"
          onClick={() => setLuckyWheelOpen(true)}
          className="relative flex min-h-[144px] flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-br from-[#3EE58E] to-[#1EC87B] p-4 text-center text-white shadow-md transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full bg-white/15"
          />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#1EC87B] shadow-sm">
            <Gift className="h-7 w-7" aria-hidden="true" />
            <span className="font-numeric absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[11px] font-black text-white shadow">
              2
            </span>
          </span>
          <span className="text-sm font-extrabold tracking-wide">Bonus</span>
        </button>

        {/* 2. Sign In -> 7-Day Daily Check-In Modal (Deposit + Wager Verified) */}
        <button
          type="button"
          onClick={() => setCheckInOpen(true)}
          className="relative flex min-h-[144px] flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-br from-[#49B5FF] to-[#3B7BFF] p-4 text-center text-white shadow-md transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-4 -bottom-4 h-16 w-16 rounded-full bg-white/15"
          />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#3B7BFF] shadow-sm">
            <CalendarCheck2 className="h-7 w-7" aria-hidden="true" />
            {showSignInTileBadge ? (
              <span
                className={cn(
                  "font-numeric absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-black text-white shadow",
                  checkInStatus?.canCheckInToday
                    ? "bg-[#10B981]"
                    : "bg-[#EF4444]"
                )}
              >
                {checkInStatus?.canCheckInToday ? "✓" : "!"}
              </span>
            ) : null}
          </span>
          <div className="space-y-0.5">
            <span className="block text-sm font-extrabold tracking-wide">
              Sign In
            </span>
            {isAuthenticated && checkInStatus ? (
              <span className="block text-[10.5px] font-semibold text-blue-100">
                {checkInStatus.checkedInToday
                  ? `স্ট্রিক: ${checkInStatus.currentStreak}/7 সম্পন্ন`
                  : `Day ${checkInStatus.nextDay} • ৳${nextDayTier.minDepositBDT}+`}
              </span>
            ) : (
              <span className="block text-[10.5px] font-semibold text-blue-100">
                দৈনিক ৳১০০+ ডিপোজিট
              </span>
            )}
          </div>
        </button>

        {/* 3. Rescue fund -> VIP Cashback Modal */}
        <button
          type="button"
          onClick={() => setRescueOpen(true)}
          className="relative flex min-h-[144px] flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-br from-[#FFCE29] to-[#FF9B3D] p-4 text-center text-white shadow-md transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-4 -bottom-4 h-16 w-16 rounded-full bg-white/15"
          />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#F59E0B] shadow-sm">
            <Coins className="h-7 w-7" aria-hidden="true" />
          </span>
          <span className="text-sm font-extrabold tracking-wide">
            Rescue fund
          </span>
        </button>

        {/* 4. Invite Friends -> /referral */}
        <Link
          href="/referral"
          className="relative flex min-h-[144px] flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-br from-[#FA897B] to-[#D9386A] p-4 text-center text-white shadow-md transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-4 -top-4 h-16 w-16 rounded-full bg-white/15"
          />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#E14A70] shadow-sm">
            <UserPlus className="h-7 w-7" aria-hidden="true" />
          </span>
          <span className="text-sm font-extrabold tracking-wide">
            Invite Friends
          </span>
        </Link>
      </section>

      {/* Server-Enforced 7-Day Progressive Daily Check-In Modal */}
      <Modal
        open={checkInOpen}
        onClose={() => setCheckInOpen(false)}
        title="৭-দিনের ডেইলি সাইন-ইন (Daily Check-In)"
        description="প্রতিদিন ন্যূনতম ডিপোজিট ও ওয়েজার শর্ত পূরণ করে টানা ৭ দিন BDT বোনাস সংগ্রহ করুন।"
        footer={
          <div className="flex w-full flex-col gap-2">
            {!isAuthenticated ? (
              <Link
                href="/auth/login"
                onClick={() => setCheckInOpen(false)}
                className="w-full"
              >
                <Button variant="primary" size="lg" className="w-full">
                  সাইন-ইন করতে লগইন করুন
                </Button>
              </Link>
            ) : checkInStatus?.checkedInToday ? (
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled
                className="w-full border border-emerald-200 bg-emerald-50 font-bold text-emerald-700 opacity-100"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                আজকের সাইন-ইন সম্পন্ন ✓
              </Button>
            ) : checkInStatus && checkInStatus.depositRemainingBDT > 0 ? (
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() => {
                  setCheckInOpen(false);
                  setDepositModalOpen(true);
                }}
                className="w-full"
              >
                <Wallet className="h-4 w-4" aria-hidden="true" />
                {formatBDT(checkInStatus.depositRemainingBDT, { decimals: 0 })}+ ডিপোজিট করুন
              </Button>
            ) : checkInStatus && checkInStatus.wagerRemainingBDT > 0 ? (
              <Link
                href="/"
                onClick={() => setCheckInOpen(false)}
                className="w-full"
              >
                <Button variant="gold" size="lg" className="w-full">
                  <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                  লবিতে গিয়ে {formatBDT(checkInStatus.wagerRemainingBDT, { decimals: 0 })} বেট করুন
                </Button>
              </Link>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="lg"
                disabled={claimingCheckIn || loadingCheckIn || !checkInStatus?.canCheckInToday}
                onClick={handleClaimDailyCheckIn}
                className="w-full bg-gradient-to-r from-[#059669] to-[#10B981] font-extrabold shadow-md"
              >
                {claimingCheckIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    বোনাস যোগ হচ্ছে...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Day {nextDayTier.day} সাইন-ইন ও {formatBDT(nextDayTier.rewardBDT, { decimals: 0 })} সংগ্রহ করুন
                  </>
                )}
              </Button>
            )}
          </div>
        }
      >
        <div className="space-y-3.5">
          {/* Streak Header Bar */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-white">
                <Flame className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-amber-950">
                  বর্তমান স্ট্রিক: {checkInStatus?.currentStreak ?? 0} / 7 দিন
                </p>
                <p className="text-[10.5px] text-amber-800">
                  পরবর্তী লক্ষ্য: Day {checkInStatus?.nextDay ?? 1} ({formatBDT(nextDayTier.rewardBDT, { decimals: 0 })} বোনাস)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadCheckInStatus()}
              disabled={loadingCheckIn || !isAuthenticated}
              aria-label="Refresh check-in status"
              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
            >
              {loadingCheckIn ? "লোড হচ্ছে..." : "রিফ্রেশ"}
            </button>
          </div>

          {checkInStatus?.streakResetNotice ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                গতকাল সাইন-ইন মিস হওয়ায় আপনার ৭-দিনের স্ট্রিক রিসেট হয়ে আবার Day 1 থেকে শুরু হয়েছে।
              </span>
            </div>
          ) : null}

          {/* Today's Real-Time Requirement Progress */}
          {isAuthenticated ? (
            loadingCheckIn && !checkInStatus ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-36 w-full rounded-xl" />
              </div>
            ) : (
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900">
                    আজকের শর্ত অগ্রগতি (Day {checkInStatus?.nextDay ?? 1})
                  </span>
                  {checkInStatus?.checkedInToday ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                      সম্পন্ন ✓
                    </span>
                  ) : null}
                </div>

                {/* Deposit Requirement Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-700">
                      আজকের সম্পন্ন ডিপোজিট
                    </span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatBDT(todayDeposit, { decimals: 0 })} /{" "}
                      {formatBDT(reqDeposit, { decimals: 0 })}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        depositPct >= 100 ? "bg-emerald-500" : "bg-blue-500"
                      )}
                      style={{ width: `${depositPct}%` }}
                    />
                  </div>
                </div>

                {/* Wager Requirement Bar (Days 2-7) */}
                {reqWager > 0 ? (
                  <div className="space-y-1 pt-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-700">
                        আজকের গেম ওয়েজার / বেট
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {formatBDT(todayWager, { decimals: 0 })} /{" "}
                        {formatBDT(reqWager, { decimals: 0 })}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-300",
                          wagerPct >= 100 ? "bg-emerald-500" : "bg-amber-500"
                        )}
                        style={{ width: `${wagerPct}%` }}
                      />
                    </div>
                  </div>
                ) : null}

                {checkInStatus?.blockingReason && !checkInStatus.checkedInToday ? (
                  <p className="text-[11px] font-medium leading-relaxed text-rose-700">
                    {checkInStatus.blockingReason}
                  </p>
                ) : null}
              </div>
            )
          ) : null}

          {/* 7-Day Progressive Tier Cards */}
          <div className="grid grid-cols-3 gap-2">
            {displayedDays.map((tier) => {
              const isDay7 = tier.day === 7;
              const isSelected = activeInspectDayObj.day === tier.day;
              const isClaimed = tier.status === "claimed";
              const isClaimable = tier.status === "claimable";
              const isIncomplete = tier.status === "incomplete";

              return (
                <button
                  key={tier.day}
                  type="button"
                  onClick={() => setInspectedDay(tier.day)}
                  className={cn(
                    "relative flex flex-col items-center justify-between rounded-xl border p-2.5 text-center transition-all",
                    isDay7 && "col-span-3 flex-row justify-between px-4 py-3 text-left",
                    isClaimed
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : isClaimable
                        ? "border-emerald-500 bg-emerald-50/90 text-emerald-900 ring-2 ring-emerald-300"
                        : isIncomplete
                          ? "border-blue-400 bg-blue-50/80 text-blue-950"
                          : isDay7
                            ? "border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-950"
                            : "border-slate-200 bg-slate-50 text-slate-600",
                    isSelected && "ring-2 ring-offset-1 ring-amber-400"
                  )}
                >
                  <div className={cn(isDay7 && "flex items-center gap-3")}>
                    <div>
                      <span className="block text-[10px] font-extrabold uppercase tracking-wide">
                        {tier.label} {isDay7 ? "• MEGA" : ""}
                      </span>
                      <span className="mt-0.5 block font-mono text-sm font-black">
                        +{formatBDT(tier.rewardBDT, { decimals: 0 })}
                      </span>
                    </div>

                    <div
                      className={cn(
                        "mt-1.5 flex flex-wrap justify-center gap-1",
                        isDay7 && "mt-0 justify-start"
                      )}
                    >
                      <span className="rounded bg-white/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                        Dep {formatBDT(tier.minDepositBDT, { decimals: 0 })}+
                      </span>
                      {tier.minWagerBDT > 0 ? (
                        <span className="rounded bg-white/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                          Bet {formatBDT(tier.minWagerBDT, { decimals: 0 })}+
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <span
                    className={cn(
                      "mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold",
                      isDay7 && "mt-0",
                      isClaimed
                        ? "bg-emerald-600 text-white"
                        : isClaimable
                          ? "bg-emerald-600 text-white"
                          : isIncomplete
                            ? "bg-blue-600 text-white"
                            : "bg-slate-200 text-slate-600"
                    )}
                  >
                    {isClaimed ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Done
                      </>
                    ) : isClaimable ? (
                      "Ready"
                    ) : isIncomplete ? (
                      "Today"
                    ) : (
                      <>
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                        Lock
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Day Requirement Rule Preview */}
          <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" aria-hidden="true" />
            <span>
              <strong>{activeInspectDayObj.label}:</strong>{" "}
              {activeInspectDayObj.requirementText} (পুরস্কার:{" "}
              {formatBDT(activeInspectDayObj.rewardBDT, { decimals: 0 })})। টানা কোনো দিন মিস করলে স্ট্রিক Day 1-এ ফিরে যাবে।
            </span>
          </div>
        </div>
      </Modal>

      {/* Rescue Fund / VIP Cashback Breakdown Modal */}
      <Modal
        open={rescueOpen}
        onClose={() => setRescueOpen(false)}
        title="রেসকিউ ফান্ড ও VIP ক্যাশব্যাক"
        description="আপনার VIP লেভেল অনুযায়ী সাপ্তাহিক ক্যাশব্যাক ও রিবেট সুবিধা।"
        footer={
          <div className="flex justify-end">
            <Link href="/vip" onClick={() => setRescueOpen(false)}>
              <Button variant="primary" size="md">
                সব VIP লেভেল দেখুন
              </Button>
            </Link>
          </div>
        }
      >
        <div className="space-y-3">
          {vipTiers.length === 0 ? (
            <div className="rounded-xl border border-border bg-slate-50 p-4 text-center text-xs text-muted-foreground">
              VIP ক্যাশব্যাক তালিকা দেখতে VIP পেজে যান।
            </div>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {vipTiers.map((tier) => {
                const isCurrent =
                  user?.vipTier?.toLowerCase() === tier.name.toLowerCase();
                return (
                  <div
                    key={tier.name}
                    className={cn(
                      "flex items-center justify-between rounded-xl border p-3",
                      isCurrent
                        ? "border-amber-400 bg-amber-50/70"
                        : "border-border bg-slate-50"
                    )}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-foreground">
                          {tier.name}
                        </span>
                        {isCurrent ? (
                          <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[9px] font-black text-white">
                            আপনার লেভেল
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        ন্যূনতম ওয়েজার: {formatBDT(tier.minWagerBDT)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-black text-amber-600">
                        {tier.cashbackPercent}% ক্যাশব্যাক
                      </p>
                      <p className="text-[10.5px] font-semibold text-muted-foreground">
                        সাপ্তাহিক বোনাস: {formatBDT(tier.weeklyBonusBDT)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Modal>

      {/* Edit Nickname Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="ডিসপ্লে নাম পরিবর্তন করুন"
        description="আপনার রিওয়ার্ড ও মেম্বার কার্ডের নাম আপডেট করুন।"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setEditOpen(false)}
              disabled={savingName}
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              form="bn911-rewards-edit-name-form"
              variant="primary"
              size="md"
              disabled={savingName}
            >
              {savingName ? (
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
          id="bn911-rewards-edit-name-form"
          onSubmit={handleSaveName}
          noValidate
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="rewards-display-name"
              className="block text-xs font-semibold text-foreground"
            >
              ডিসপ্লে নাম (Nickname)
            </label>
            <Input
              id="rewards-display-name"
              type="text"
              value={editName}
              onChange={(e) => {
                setEditName(e.target.value);
                setEditError(null);
              }}
              placeholder="আপনার নাম লিখুন"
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
    </div>
  );
}
