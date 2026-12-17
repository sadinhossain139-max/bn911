"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  HelpCircle,
  Loader2,
  LogIn,
  RefreshCw,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { claimDailyCheckIn, getDailyCheckInStatus } from "@/lib/api";
import type { CheckInDayTier, DailyCheckInStatus } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const GUEST_PREVIEW_DAYS: CheckInDayTier[] = [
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

function getInitials(name: string | undefined): string {
  if (!name) return "BN";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function CashStackArt({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 88 68"
      className={cn(
        "drop-shadow-[0_4px_6px_rgba(15,23,42,0.16)]",
        compact ? "h-12 w-12" : "h-14 w-16"
      )}
      aria-hidden="true"
    >
      {/* Bottom stack */}
      <path
        d="M8 46 L52 34 L80 46 L36 58 Z"
        fill="#4D7C46"
        stroke="#365B31"
        strokeWidth="1.2"
      />
      <path
        d="M8 46 L36 58 L36 63 L8 51 Z"
        fill="#3B6335"
      />
      <path
        d="M36 58 L80 46 L80 51 L36 63 Z"
        fill="#2F522B"
      />
      {/* Middle stack */}
      <path
        d="M10 35 L54 23 L82 35 L38 47 Z"
        fill="#669B5C"
        stroke="#3F6939"
        strokeWidth="1.2"
      />
      <path d="M10 35 L38 47 L38 52 L10 40 Z" fill="#4D7C46" />
      <path d="M38 47 L82 35 L82 40 L38 52 Z" fill="#3C6537" />
      {/* Top bill */}
      <path
        d="M12 24 L56 12 L84 24 L40 36 Z"
        fill="#84BC79"
        stroke="#487542"
        strokeWidth="1.2"
      />
      <path d="M12 24 L40 36 L40 41 L12 29 Z" fill="#5D9154" />
      <path d="M40 36 L84 24 L84 29 L40 41 Z" fill="#497743" />
      {/* Center oval emblem */}
      <ellipse
        cx="48"
        cy="24"
        rx="10"
        ry="5.5"
        transform="rotate(-14 48 24)"
        fill="#A9D99F"
        stroke="#4D7C46"
        strokeWidth="1"
      />
      {/* Paper currency strap */}
      <path
        d="M36 17 L46 14 L74 26 L64 29 Z"
        fill="#F8E7B9"
        stroke="#D4A94E"
        strokeWidth="1"
      />
      <path
        d="M64 29 L74 26 L74 49 L64 52 Z"
        fill="#E5C885"
        stroke="#C4973D"
        strokeWidth="0.9"
      />
    </svg>
  );
}

function RedEnvelopeArt() {
  return (
    <svg
      viewBox="0 0 46 56"
      className="h-12 w-10 drop-shadow-[0_4px_6px_rgba(220,38,38,0.28)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bn-red-env" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF4D4D" />
          <stop offset="100%" stopColor="#C81E1E" />
        </linearGradient>
      </defs>
      <rect x="3" y="4" width="40" height="48" rx="7" fill="url(#bn-red-env)" />
      <path
        d="M3 16 Q23 28 43 16 L43 10 Q43 4 37 4 L9 4 Q3 4 3 10 Z"
        fill="#EF4444"
        stroke="#FCD34D"
        strokeWidth="1.2"
      />
      <circle cx="23" cy="23" r="6.5" fill="#FDE047" stroke="#D97706" strokeWidth="1.4" />
      <text
        x="23"
        y="26"
        textAnchor="middle"
        fontSize="8"
        fontWeight="900"
        fill="#B45309"
      >
        ৳
      </text>
    </svg>
  );
}

function GoldenEggArt() {
  return (
    <svg
      viewBox="0 0 56 58"
      className="h-12 w-11 drop-shadow-[0_4px_6px_rgba(217,119,6,0.3)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="bn-gold-egg" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF7C2" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
      </defs>
      <path
        d="M25 10 C14 10 8 27 8 38 C8 48 15 54 25 54 C35 54 42 48 42 38 C42 27 36 10 25 10 Z"
        fill="url(#bn-gold-egg)"
      />
      {/* Red gift ribbon */}
      <path
        d="M9 36 Q25 42 41 36 L41 41 Q25 47 9 41 Z"
        fill="#EF4444"
      />
      <circle cx="25" cy="40" r="3.5" fill="#DC2626" />
      {/* Mini wooden mallet */}
      <rect
        x="38"
        y="8"
        width="13"
        height="8"
        rx="2.5"
        transform="rotate(28 44 12)"
        fill="#92400E"
      />
      <rect
        x="36"
        y="16"
        width="3.5"
        height="16"
        rx="1.5"
        transform="rotate(28 38 24)"
        fill="#B45309"
      />
    </svg>
  );
}

function GiftCoinsIcon() {
  return (
    <svg viewBox="0 0 64 56" className="h-12 w-14 shrink-0" aria-hidden="true">
      <rect x="14" y="20" width="32" height="26" rx="5" fill="#F472B6" />
      <rect x="12" y="15" width="36" height="8" rx="3" fill="#EC4899" />
      <rect x="27" y="15" width="6" height="31" fill="#FDE047" />
      <path
        d="M30 15 C24 8 18 11 22 15 M30 15 C36 8 42 11 38 15"
        stroke="#EF4444"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <ellipse cx="14" cy="46" rx="7" ry="3.5" fill="#F59E0B" />
      <ellipse cx="14" cy="42" rx="7" ry="3.5" fill="#FBBF24" />
      <ellipse cx="48" cy="46" rx="7" ry="3.5" fill="#F59E0B" />
      <ellipse cx="48" cy="42" rx="7" ry="3.5" fill="#FBBF24" />
      <ellipse cx="48" cy="38" rx="7" ry="3.5" fill="#FDE047" />
    </svg>
  );
}

export default function DailyCheckInPage() {
  const user = useAppStore((state) => state.user);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const authHydrating = useAppStore((state) => state.authHydrating);
  const balance = useAppStore((state) => state.balance);
  const setBalance = useAppStore((state) => state.setBalance);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );

  const [status, setStatus] = React.useState<DailyCheckInStatus | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [claiming, setClaiming] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [rulesOpen, setRulesOpen] = React.useState(false);
  const [selectedDay, setSelectedDay] = React.useState<CheckInDayTier | null>(
    null
  );

  const loadStatus = React.useCallback(async () => {
    if (!isAuthenticated) {
      setStatus(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await getDailyCheckInStatus();
      setStatus(res);
    } catch {
      // Keep previous status if offline
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  React.useEffect(() => {
    void loadStatus();
  }, [loadStatus, balance.availableBDT]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await syncBalanceFromServer();
      await loadStatus();
    } finally {
      setTimeout(() => setRefreshing(false), 300);
    }
  };

  const days = status?.days ?? GUEST_PREVIEW_DAYS;
  const activeDayNumber = status?.nextDay ?? 1;
  const todayRule =
    days.find((d) => d.day === activeDayNumber) ?? days[0];

  const handleDayAction = async (day: CheckInDayTier) => {
    if (!isAuthenticated) {
      toast({
        title: "লগইন প্রয়োজন",
        description: "দৈনিক সাইন-ইন বোনাস ক্লেইম করতে অনুগ্রহ করে লগইন করুন।",
        variant: "danger",
      });
      return;
    }

    if (day.status === "claimed") {
      toast({
        title: `${day.label} ইতিমধ্যে ক্লেইম হয়েছে`,
        description: `আপনি ${formatBDT(day.rewardBDT)} বোনাস সংগ্রহ করেছেন।`,
        variant: "success",
      });
      return;
    }

    if (day.status === "locked") {
      setSelectedDay(day);
      return;
    }

    if (day.status === "incomplete") {
      setSelectedDay(day);
      return;
    }

    if (claiming) return;
    setClaiming(true);
    try {
      const res = await claimDailyCheckIn();
      setBalance(res.balance);
      setStatus(res.status);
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
            : "আজকের ন্যূনতম ডিপোজিট শর্ত পূরণ হয়নি।",
        variant: "danger",
      });
    } finally {
      setClaiming(false);
    }
  };

  const accountId = user?.accountNumber || user?.username || "BN911";
  const streakCount = status?.currentStreak ?? 0;
  const totalBonusBDT = status
    ? status.days
        .filter((d) => d.status === "claimed")
        .reduce((sum, d) => sum + d.rewardBDT, 0)
    : 0;
  const checkedInToday = Boolean(status?.checkedInToday);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-2xl bg-[#EEF1F5] pb-24 lg:min-h-0 lg:bg-transparent lg:pb-10">
      {/* Top Emerald Header matching Sign In design */}
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between bg-[#063B39] px-3 text-[#F5C451] shadow-sm lg:rounded-t-2xl">
        <Link
          href="/profile"
          aria-label="Back to member center"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#F5C451] transition-colors hover:bg-white/10"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
        <h1 className="font-display text-base font-extrabold tracking-wide text-[#F5C451]">
          Sign In
        </h1>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          aria-label="Refresh check-in status"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#F5C451] transition-colors hover:bg-white/10"
        >
          <RefreshCw
            className={cn("h-4 w-4", refreshing && "animate-spin")}
            aria-hidden="true"
          />
        </button>
      </header>

      {/* Warm Golden-Orange Hero Header */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#E5B828] via-[#EE9F36] to-[#E65C4B] px-4 pb-14 pt-4 text-white">
        {/* Decorative soft translucent circles */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-6 top-8 h-16 w-16 rounded-full bg-white/15"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-48 top-2 h-9 w-9 rounded-full bg-white/20"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-6 right-10 h-20 w-24 rounded-full bg-white/15"
        />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-full border-[3px] border-[#60A5FA] bg-gradient-to-br from-[#0E3A37] to-[#1A2E2B] text-xl font-black text-white shadow-lg">
            {isAuthenticated ? getInitials(user?.displayName || user?.username) : "BN"}
          </div>

          <div className="min-w-0 space-y-1">
            <p className="truncate font-mono text-sm font-bold text-white/95">
              {isAuthenticated ? accountId : "Guest Member"}
            </p>
            <p className="font-mono text-2xl font-black tracking-tight text-white tabular-nums drop-shadow-sm">
              {isAuthenticated ? formatBDT(balance.availableBDT) : "৳ 0.00"}
            </p>
            {!isAuthenticated ? (
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm hover:bg-white/30"
              >
                <LogIn className="h-3 w-3" aria-hidden="true" />
                লগইন করে সাইন-ইন করুন
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {/* Floating White 2-Column Stats Card */}
      <section className="relative z-20 mx-3 -mt-8 grid grid-cols-2 divide-x divide-slate-200 rounded-2xl bg-white py-4 shadow-[0_6px_20px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col items-center justify-center px-2">
          <span className="font-numeric text-2xl font-black text-[#1D63DC]">
            {streakCount}
          </span>
          <span className="mt-0.5 text-xs font-medium text-slate-500">
            Last sign in
          </span>
        </div>
        <div className="flex flex-col items-center justify-center px-2">
          <span className="font-numeric text-2xl font-black text-[#DC2626]">
            {totalBonusBDT > 0 ? totalBonusBDT.toFixed(0) : "0"}
          </span>
          <span className="mt-0.5 text-xs font-medium text-slate-500">
            Sign in total bonus
          </span>
        </div>
      </section>

      {/* White Growth Plan Card */}
      <section className="mx-3 mt-3 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-center text-base font-bold text-[#1D63DC]">
          নতুন সদস্য বৃদ্ধির পরিকল্পনা
        </h2>

        <div className="mt-3.5 flex items-center gap-3">
          <GiftCoinsIcon />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-extrabold text-[#C81E1E]">
              নতুন সদস্য বৃদ্ধির পরিকল্পনা
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={cn(
                  "text-xs font-bold",
                  checkedInToday ? "text-emerald-600" : "text-[#7F1D1D]"
                )}
              >
                {checkedInToday
                  ? "Checked in today ✓"
                  : "Not checked in today"}
              </span>
              <button
                type="button"
                onClick={() => setRulesOpen(true)}
                aria-label="Check-in rules"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#7F1D1D] text-white transition-transform hover:scale-105"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Cream Minimum Deposit Requirement Box */}
        <div className="mt-3.5 rounded-xl bg-[#EFECE6] px-4 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#57534E]">
                Minimum deposit amount:
              </p>
              <p className="font-numeric mt-1 text-base font-extrabold text-[#DC2626]">
                ৳ {(todayRule?.minDepositBDT ?? 100).toFixed(2)}
              </p>
              {todayRule && todayRule.minWagerBDT > 0 ? (
                <p className="mt-1 text-[11px] font-medium text-[#78716C]">
                  Required wager today: ৳ {todayRule.minWagerBDT.toFixed(2)}
                </p>
              ) : null}
            </div>

            {isAuthenticated && status && !checkedInToday ? (
              <div className="text-right">
                <p className="text-[11px] font-medium text-[#57534E]">
                  Today&apos;s deposit
                </p>
                <p
                  className={cn(
                    "font-numeric text-xs font-extrabold",
                    status.todayDepositBDT >= (todayRule?.minDepositBDT ?? 100)
                      ? "text-emerald-600"
                      : "text-[#DC2626]"
                  )}
                >
                  {formatBDT(status.todayDepositBDT)}
                </p>
                {status.todayDepositBDT < (todayRule?.minDepositBDT ?? 100) ? (
                  <Link
                    href="/deposit"
                    className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#E5482E] px-2.5 py-1 text-[10.5px] font-bold text-white shadow-sm hover:bg-[#DC2626]"
                  >
                    <Wallet className="h-3 w-3" aria-hidden="true" />
                    Deposit
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* 3-Column Day 1 to Day 7 Sign-In Cards */}
      <section className="mx-3 mt-3">
        {authHydrating || (isAuthenticated && loading && !status) ? (
          <div className="grid grid-cols-3 gap-2.5">
            {Array.from({ length: 7 }).map((_, idx) => (
              <Skeleton
                key={idx}
                className="h-44 w-full rounded-xl bg-white"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {days.map((day) => {
              const isClaimed = day.status === "claimed";
              const isClaimable = day.status === "claimable";
              const isTodayIncomplete = day.status === "incomplete";
              const isActiveButton = isClaimable || isTodayIncomplete;
              const isDay3 = day.day === 3;
              const isDay7 = day.day === 7;

              return (
                <div
                  key={day.day}
                  className="flex flex-col overflow-hidden rounded-xl border border-[#E2DFD5] bg-[#F4F2EC] shadow-sm"
                >
                  {/* Royal Blue Day Header */}
                  <div className="bg-[#1D63DC] py-1.5 text-center text-xs font-extrabold tracking-wide text-white">
                    {day.label}
                  </div>

                  {/* Sunburst Cream Artwork Center */}
                  <div
                    className="relative flex min-h-[76px] items-center justify-center px-1.5 pt-2.5"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 50% 45%, rgba(254, 240, 199, 0.9) 0%, rgba(244, 242, 236, 0.4) 72%)",
                    }}
                  >
                    {isDay3 ? (
                      <div className="flex items-center justify-center gap-0.5">
                        <CashStackArt compact />
                        <RedEnvelopeArt />
                      </div>
                    ) : isDay7 ? (
                      <div className="flex items-center justify-center gap-0.5">
                        <CashStackArt compact />
                        <GoldenEggArt />
                      </div>
                    ) : (
                      <CashStackArt />
                    )}
                  </div>

                  {/* Bonus Row & Extra Perk */}
                  <div className="flex flex-1 flex-col justify-between px-2 pb-2.5 pt-1">
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-slate-600">Bonus</span>
                        <span className="font-numeric font-extrabold text-slate-800">
                          ৳ {day.rewardBDT.toFixed(2)}
                        </span>
                      </div>
                      {isDay3 ? (
                        <p className="truncate text-[10.5px] font-bold text-slate-700">
                          Red envelope
                        </p>
                      ) : isDay7 ? (
                        <p className="truncate text-[10.5px] font-bold text-slate-700">
                          Golden Egg
                        </p>
                      ) : (
                        <p className="truncate text-[10px] text-slate-400">
                          Min ৳{day.minDepositBDT}
                        </p>
                      )}
                    </div>

                    {/* Action Button */}
                    <button
                      type="button"
                      disabled={claiming}
                      onClick={() => void handleDayAction(day)}
                      className={cn(
                        "mt-2.5 flex w-full items-center justify-center gap-1 rounded-full py-1.5 text-[11.5px] font-extrabold transition-transform active:scale-[0.97]",
                        isClaimed
                          ? "bg-emerald-600 text-white"
                          : isActiveButton
                            ? "bg-[#E5482E] text-white shadow-sm hover:bg-[#DC2626]"
                            : "bg-[#B8BCC4] text-white hover:bg-[#9CA3AF]"
                      )}
                    >
                      {claiming && isClaimable ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : isClaimed ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>Signed</span>
                        </>
                      ) : (
                        <span>Sign In</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Rules Modal */}
      <Modal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        title="৭-দিনের সাইন-ইন নিয়মাবলী (BN911)"
        description="প্রতিদিনের ডিপোজিট ও ওয়েজার শর্ত পূরণ করে ধারাবাহিক বোনাস সংগ্রহ করুন।"
      >
        <div className="space-y-2.5 text-xs text-slate-700">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <ul className="space-y-1.5">
              {days.map((d) => (
                <li
                  key={d.day}
                  className="flex items-center justify-between gap-2 border-b border-slate-200/70 pb-1 last:border-0 last:pb-0"
                >
                  <span className="font-bold text-slate-900">{d.label}</span>
                  <span className="text-slate-600">
                    ডিপোজিট ৳{d.minDepositBDT}
                    {d.minWagerBDT > 0 ? ` • ওয়েজার ৳${d.minWagerBDT}` : ""}
                  </span>
                  <span className="font-numeric font-extrabold text-emerald-700">
                    +৳{d.rewardBDT}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500">
            • প্রতিটি দিনের সাইন-ইন বাংলাদেশ সময় (GMT+6) অনুযায়ী গণনা করা হয়।
            <br />• দিন ১ থেকে দিন ৭ পর্যন্ত ধারাবাহিকভাবে সাইন-ইন করলে বোনাস বৃদ্ধি পায় এবং দিন ৭-এ স্পেশাল গোল্ডেন এগ বোনাস আনলক হয়।
          </p>
        </div>
      </Modal>

      {/* Day Requirement / Deposit Prompt Modal */}
      <Modal
        open={Boolean(selectedDay)}
        onClose={() => setSelectedDay(null)}
        title={selectedDay ? `${selectedDay.label} শর্তাবলী` : "শর্তাবলী"}
        description={
          selectedDay
            ? `বোনাস: ৳${selectedDay.rewardBDT.toFixed(2)}`
            : undefined
        }
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedDay(null)}
            >
              বন্ধ করুন
            </Button>
            {selectedDay?.status === "incomplete" ? (
              <Link href="/deposit" onClick={() => setSelectedDay(null)}>
                <Button type="button" variant="primary" size="sm">
                  এখনই ডিপোজিট করুন
                </Button>
              </Link>
            ) : null}
          </div>
        }
      >
        {selectedDay ? (
          <div className="space-y-3 text-xs text-slate-700">
            <p className="rounded-xl bg-[#FDF5E4] px-3 py-2.5 font-semibold text-[#9A6712]">
              {selectedDay.requirementText}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">ন্যূনতম ডিপোজিট</p>
                <p className="font-numeric mt-0.5 text-sm font-black text-slate-900">
                  {formatBDT(selectedDay.minDepositBDT)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">ন্যূনতম ওয়েজার</p>
                <p className="font-numeric mt-0.5 text-sm font-black text-slate-900">
                  {selectedDay.minWagerBDT > 0
                    ? formatBDT(selectedDay.minWagerBDT)
                    : "কোনো শর্ত নেই"}
                </p>
              </div>
            </div>
            {status && selectedDay.status === "incomplete" ? (
              <p className="text-[11px] text-slate-500">
                আজকের সম্পন্ন ডিপোজিট:{" "}
                <strong className="text-slate-800">
                  {formatBDT(status.todayDepositBDT)}
                </strong>{" "}
                • আজকের ওয়েজার:{" "}
                <strong className="text-slate-800">
                  {formatBDT(status.todayWagerBDT)}
                </strong>
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
