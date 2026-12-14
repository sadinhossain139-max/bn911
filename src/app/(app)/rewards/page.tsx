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
  Gift,
  Loader2,
  Pencil,
  RefreshCw,
  UserPlus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import { getVipTiers, updateProfile } from "@/lib/api";
import type { VipTier } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const CHECKIN_REWARDS = [
  { day: 1, label: "Day 1", rewardBDT: 5 },
  { day: 2, label: "Day 2", rewardBDT: 10 },
  { day: 3, label: "Day 3", rewardBDT: 15 },
  { day: 4, label: "Day 4", rewardBDT: 25 },
  { day: 5, label: "Day 5", rewardBDT: 40 },
  { day: 6, label: "Day 6", rewardBDT: 60 },
  { day: 7, label: "Day 7", rewardBDT: 100 },
];

export default function RewardsHubPage() {
  const user = useAppStore((state) => state.user);
  const setUser = useAppStore((state) => state.setUser);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const balance = useAppStore((state) => state.balance);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );
  const setLuckyWheelOpen = useAppStore((state) => state.setLuckyWheelOpen);

  const [refreshingBal, setRefreshingBal] = React.useState(false);
  const [checkInOpen, setCheckInOpen] = React.useState(false);
  const [rescueOpen, setRescueOpen] = React.useState(false);
  const [vipTiers, setVipTiers] = React.useState<VipTier[]>([]);
  const [checkedDays, setCheckedDays] = React.useState<number[]>([]);
  const [editOpen, setEditOpen] = React.useState(false);
  const [editName, setEditName] = React.useState("");
  const [editError, setEditError] = React.useState<string | null>(null);
  const [savingName, setSavingName] = React.useState(false);

  const checkInStorageKey = React.useMemo(
    () => `bn911_daily_checkin_${user?.id || "guest"}`,
    [user?.id]
  );

  // Open daily check-in automatically when navigated via ?tab=checkin
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "checkin") {
      setCheckInOpen(true);
    }
  }, []);

  // Load saved check-in progress + VIP tiers for Rescue Fund breakdown
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(checkInStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as number[];
          if (Array.isArray(parsed)) setCheckedDays(parsed);
        }
      } catch {
        // Ignore storage errors
      }
    }

    getVipTiers()
      .then((tiers) => setVipTiers(tiers))
      .catch(() => undefined);
  }, [checkInStorageKey]);

  const handleRefreshBalance = async () => {
    setRefreshingBal(true);
    try {
      await syncBalanceFromServer();
      toast({
        title: "ব্যালেন্স রিফ্রেশ করা হয়েছে",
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

  const handleDailyCheckIn = (dayNum: number) => {
    if (checkedDays.includes(dayNum)) return;
    const next = [...checkedDays, dayNum];
    setCheckedDays(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(checkInStorageKey, JSON.stringify(next));
    }
    toast({
      title: `Day ${dayNum} চেক-ইন সম্পন্ন!`,
      description: "রিওয়ার্ড এন্ট্রি রেকর্ড হয়েছে (শর্তাবলী প্রযোজ্য)।",
      variant: "success",
    });
  };

  const vipProgress = Math.max(0, Math.min(100, user?.vipProgressPercent ?? 0));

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
        {/* Embossed ribbon watermark */}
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
          <div className="mt-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-extrabold text-[#111827]">
                BN911 রিওয়ার্ড ক্লাব
              </p>
              <p className="text-xs text-slate-600">
                স্পিন, ডেইলি চেক-ইন ও VIP ক্যাশব্যাক আনলক করতে লগইন করুন।
              </p>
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

        {/* 2. Sign In -> 7-Day Daily Check-In Modal */}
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
          </span>
          <span className="text-sm font-extrabold tracking-wide">Sign In</span>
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

      {/* 7-Day Daily Check-In Modal */}
      <Modal
        open={checkInOpen}
        onClose={() => setCheckInOpen(false)}
        title="৭-দিনের ডেইলি চেক-ইন (Sign In)"
        description="টানা ৭ দিন চেক-ইন করে বিশেষ প্রোমোশনাল রিওয়ার্ডের সুযোগ নিন (প্রোমো শর্তাবলী প্রযোজ্য)।"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-2">
            {CHECKIN_REWARDS.map((item) => {
              const claimed = checkedDays.includes(item.day);
              const nextAvailable =
                item.day === checkedDays.length + 1 && !claimed;
              return (
                <button
                  key={item.day}
                  type="button"
                  disabled={claimed || !nextAvailable}
                  onClick={() => handleDailyCheckIn(item.day)}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition-all",
                    item.day === 7 && "col-span-2",
                    claimed
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : nextAvailable
                        ? "border-blue-400 bg-blue-50 text-blue-700 ring-2 ring-blue-200 hover:bg-blue-100"
                        : "border-border bg-slate-50 text-muted-foreground opacity-75"
                  )}
                >
                  <span className="text-[10px] font-bold">{item.label}</span>
                  <span className="mt-1 font-mono text-sm font-black">
                    {formatBDT(item.rewardBDT)}
                  </span>
                  <span className="mt-1 inline-flex items-center gap-0.5 text-[9.5px] font-bold">
                    {claimed ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Done
                      </>
                    ) : nextAvailable ? (
                      "Check In"
                    ) : (
                      "Locked"
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-muted-foreground">
            ডেইলি চেক-ইন বোনাস প্রোমোশনাল নিয়ম ও ওয়েজারিং শর্তসাপেক্ষ। ১৮+ প্লেয়ারদের জন্য।
          </p>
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
