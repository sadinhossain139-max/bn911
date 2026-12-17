"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Gift,
  Loader2,
  Lock,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  claimDailyCheckIn,
  claimRebate,
  claimPromotion,
  getDailyCheckInStatus,
  getRebateSummary,
  getPersonalReport,
  getPromotions,
} from "@/lib/api";
import type {
  DailyCheckInStatus,
  PersonalReportResponse,
  Promotion,
  RebateSummary,
} from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

type RewardStatusTab = "claimable" | "active" | "completed" | "expired";

interface RewardTaskItem {
  id: string;
  title: string;
  category: string;
  status: RewardStatusTab;
  statusReason?: string;
  rewardBDT: number;
  requiredDepositBDT: number;
  currentDepositBDT: number;
  requiredTurnoverBDT: number;
  currentTurnoverBDT: number;
  wageringMultiplier: string;
  eligibleGames: string;
  expiresLabel: string;
  description: string;
  rules: string[];
  claimKind?: "checkin" | "rebate" | "promo";
  promoSlug?: string;
  claimedAtLabel?: string;
}

function clampPercent(current: number, target: number): number {
  if (target <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((current / target) * 100)));
}

function formatDateShort(iso: string | undefined): string {
  if (!iso) return "Limited Time";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function RewardCenterModal() {
  const open = useAppStore((state) => state.luckyWheelOpen);
  const setOpen = useAppStore((state) => state.setLuckyWheelOpen);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const setBalance = useAppStore((state) => state.setBalance);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );

  const [activeTab, setActiveTab] = React.useState<RewardStatusTab>("claimable");
  const [loading, setLoading] = React.useState(false);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [claimingId, setClaimingId] = React.useState<string | null>(null);
  const [claimedLocalIds, setClaimedLocalIds] = React.useState<string[]>([]);

  const [checkIn, setCheckIn] = React.useState<DailyCheckInStatus | null>(null);
  const [rebate, setRebate] = React.useState<RebateSummary | null>(null);
  const [report, setReport] = React.useState<PersonalReportResponse | null>(null);
  const [promotions, setPromotions] = React.useState<Promotion[]>([]);

  const loadRewardData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [promosRes, checkInRes, rebateRes, reportRes] = await Promise.all([
        getPromotions().catch(() => [] as Promotion[]),
        isAuthenticated
          ? getDailyCheckInStatus().catch(() => null)
          : Promise.resolve(null),
        isAuthenticated
          ? getRebateSummary().catch(() => null)
          : Promise.resolve(null),
        isAuthenticated
          ? getPersonalReport({ range: "7d" }).catch(() => null)
          : Promise.resolve(null),
      ]);
      setPromotions(promosRes);
      setCheckIn(checkInRes);
      setRebate(rebateRes);
      setReport(reportRes);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  React.useEffect(() => {
    if (!open) return;
    void loadRewardData();
  }, [open, loadRewardData]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  const rewards = React.useMemo<RewardTaskItem[]>(() => {
    const items: RewardTaskItem[] = [];
    const todayDeposit = checkIn?.todayDepositBDT ?? 0;
    const todayWager = checkIn?.todayWagerBDT ?? 0;
    const weekDeposit = Math.max(todayDeposit, report?.depositBDT ?? 0);
    const weekWager = Math.max(todayWager, report?.validBetBDT ?? 0);

    // 1. Daily Sign-In Reward (Today's Day Tier)
    const nextDay = checkIn?.nextDay ?? 1;
    const todayTier =
      checkIn?.days.find((d) => d.day === nextDay) ?? {
        day: 1,
        label: "Day 1",
        rewardBDT: 5,
        minDepositBDT: 100,
        minWagerBDT: 0,
        requirementText: "আজকে অন্তত ৳১০০ সম্পন্ন ডিপোজিট করুন",
        status: "incomplete" as const,
      };
    const isCheckInDone =
      Boolean(checkIn?.checkedInToday) || claimedLocalIds.includes("task-daily-checkin");
    const isCheckInClaimable =
      !isCheckInDone &&
      Boolean(checkIn?.canCheckInToday) &&
      todayDeposit >= todayTier.minDepositBDT &&
      todayWager >= todayTier.minWagerBDT;

    items.push({
      id: "task-daily-checkin",
      title: `Daily Sign-In Bonus (${todayTier.label})`,
      category: "Sign-In",
      status: isCheckInDone
        ? "completed"
        : isCheckInClaimable
          ? "claimable"
          : "active",
      rewardBDT: todayTier.rewardBDT,
      requiredDepositBDT: todayTier.minDepositBDT,
      currentDepositBDT: todayDeposit,
      requiredTurnoverBDT: todayTier.minWagerBDT,
      currentTurnoverBDT: todayWager,
      wageringMultiplier: "1x",
      eligibleGames: "All Slots, Crash & Live Casino",
      expiresLabel: "Resets daily 00:00 (GMT+6)",
      description: todayTier.requirementText,
      rules: [
        `ন্যূনতম ডিপোজিট প্রয়োজন: ৳${todayTier.minDepositBDT}`,
        todayTier.minWagerBDT > 0
          ? `ন্যূনতম টার্নওভার (কভারেজ) প্রয়োজন: ৳${todayTier.minWagerBDT}`
          : "আজকের দিনের জন্য কোনো অতিরিক্ত টার্নওভার শর্ত নেই।",
        "শর্ত ১০০% পূরণ হলেই সাথে সাথে Claim বাটনে ক্লিক করে বোনাস সংগ্রহ করুন।",
      ],
      claimKind: "checkin",
      claimedAtLabel: isCheckInDone ? "Claimed Today" : undefined,
    });

    // 2. Daily Instant Rebate Reward
    const rebateAmount = rebate?.totalBDT ?? 0;
    const rebateReady = Boolean(rebate?.canClaim && rebateAmount >= 1);
    const rebateDone = claimedLocalIds.includes("task-daily-rebate");
    items.push({
      id: "task-daily-rebate",
      title: "Daily Instant Turnover Rebate",
      category: "Rebate",
      status: rebateDone
        ? "completed"
        : rebateReady
          ? "claimable"
          : "active",
      rewardBDT: rebateAmount > 0 ? rebateAmount : 25,
      requiredDepositBDT: 0,
      currentDepositBDT: weekDeposit,
      requiredTurnoverBDT: rebateReady ? Math.max(100, todayWager) : 500,
      currentTurnoverBDT: todayWager,
      wageringMultiplier: "1x",
      eligibleGames: "Slots, Live Casino, Crash & Sports",
      expiresLabel: "Daily Settlement (GMT+6)",
      description:
        "প্রতিদিনের বৈধ বেটিং টার্নওভারের উপর অটোমেটিক ক্যাশব্যাক রিবেট সংগ্রহ করুন।",
      rules: [
        "ন্যূনতম ৳১.০০ রিবেট জমলেই সরাসরি মেইন ওয়ালেটে ক্লেইম করা যাবে।",
        "সকল গেম ক্যাটাগরির বৈধ টার্নওভার রিবেটে গণনা করা হয়।",
      ],
      claimKind: "rebate",
      claimedAtLabel: rebateDone ? "Claimed Today" : undefined,
    });

    // 3. Weekly Turnover Coverage Milestone
    const weeklyMilestoneDone = claimedLocalIds.includes("task-weekly-turnover");
    const weeklyReady = !weeklyMilestoneDone && weekDeposit >= 500 && weekWager >= 2000;
    items.push({
      id: "task-weekly-turnover",
      title: "Weekly Active Player Coverage Bonus",
      category: "Mission",
      status: weeklyMilestoneDone
        ? "completed"
        : weeklyReady
          ? "claimable"
          : "active",
      rewardBDT: 150,
      requiredDepositBDT: 500,
      currentDepositBDT: weekDeposit,
      requiredTurnoverBDT: 2000,
      currentTurnoverBDT: weekWager,
      wageringMultiplier: "3x",
      eligibleGames: "Slots & Crash Games",
      expiresLabel: "Ends Sunday 23:59 (GMT+6)",
      description:
        "সপ্তাহে ৳৫০০ ডিপোজিট এবং ৳২,০০০ টার্নওভার কভারেজ সম্পন্ন করে ৳১৫০ বোনাস জিতুন।",
      rules: [
        "মোট সাপ্তাহিক ডিপোজিট কমপক্ষে ৳৫০০ হতে হবে।",
        "মোট সাপ্তাহিক টার্নওভার (কভারেজ) কমপক্ষে ৳২,০০০ হতে হবে।",
        "ক্লেইম করার পর ৩x ওয়েজারিং সম্পন্ন করে উত্তোলন করা যাবে।",
      ],
      claimKind: "promo",
      promoSlug: promotions[0]?.slug ?? "welcome-100-bdt",
      claimedAtLabel: weeklyMilestoneDone ? "Claimed This Week" : undefined,
    });

    // 4. Live Promotions mapped into Active / Claimable / Completed
    for (const promo of promotions.slice(0, 3)) {
      const pid = `promo-${promo.slug}`;
      const isClaimed = claimedLocalIds.includes(pid);
      const minDep = Math.max(100, promo.minDepositBDT || 100);
      const multMatch = promo.wageringRequirement.match(/(\d+)/);
      const mult = multMatch ? Number(multMatch[1]) : 5;
      const targetTurnover = minDep * Math.min(mult, 15);
      const ready =
        !isClaimed && weekDeposit >= minDep && weekWager >= targetTurnover;

      items.push({
        id: pid,
        title: promo.title,
        category: promo.category.toUpperCase(),
        status: isClaimed ? "completed" : ready ? "claimable" : "active",
        rewardBDT: minDep,
        requiredDepositBDT: minDep,
        currentDepositBDT: weekDeposit,
        requiredTurnoverBDT: targetTurnover,
        currentTurnoverBDT: weekWager,
        wageringMultiplier: promo.wageringRequirement,
        eligibleGames: "All Eligible BN911 Games",
        expiresLabel: `Valid until ${formatDateShort(promo.expiresAt)}`,
        description: promo.summary,
        rules:
          promo.terms.length > 0
            ? promo.terms
            : [
                `ন্যূনতম ডিপোজিট: ৳${minDep}`,
                `টার্নওভার কভারেজ: ${promo.wageringRequirement}`,
              ],
        claimKind: "promo",
        promoSlug: promo.slug,
        claimedAtLabel: isClaimed ? "Opted In" : undefined,
      });
    }

    // 5. Previously Claimed Check-In Days -> Completed Tab
    if (checkIn) {
      for (const day of checkIn.days) {
        if (day.status === "claimed") {
          items.push({
            id: `claimed-day-${day.day}`,
            title: `7-Day Sign-In Reward (${day.label})`,
            category: "Sign-In",
            status: "completed",
            rewardBDT: day.rewardBDT,
            requiredDepositBDT: day.minDepositBDT,
            currentDepositBDT: day.minDepositBDT,
            requiredTurnoverBDT: day.minWagerBDT,
            currentTurnoverBDT: day.minWagerBDT,
            wageringMultiplier: "1x",
            eligibleGames: "All BN911 Games",
            expiresLabel: "Completed",
            description: day.requirementText,
            rules: ["এই রিওয়ার্ডটি সফলভাবে আপনার মেইন ওয়ালেটে যুক্ত হয়েছে।"],
            claimedAtLabel: "Completed",
          });
        }
      }
    }

    // 6. Expired / Deactivated Rewards (Transparency & History)
    items.push(
      {
        id: "expired-weekend-reload",
        title: "Weekend Flash 50% Reload Bonus",
        category: "Expired",
        status: "expired",
        statusReason: "Expired",
        rewardBDT: 500,
        requiredDepositBDT: 1000,
        currentDepositBDT: 0,
        requiredTurnoverBDT: 5000,
        currentTurnoverBDT: 0,
        wageringMultiplier: "5x",
        eligibleGames: "Slots & Live Casino",
        expiresLabel: "Expired • Last Weekend",
        description:
          "সাপ্তাহিক ফ্ল্যাশ রিলোড অফারের সময়সীমা শেষ হয়ে গেছে। নতুন অফার Active ট্যাবে দেখুন।",
        rules: [
          "এই অফারটি শুধুমাত্র নির্ধারিত উইকএন্ড সময়ের জন্য সক্রিয় ছিল।",
        ],
      },
      {
        id: "deactivated-launch-gift",
        title: "Early Launch Welcome Voucher",
        category: "Deactivated",
        status: "expired",
        statusReason: "Deactivated",
        rewardBDT: 200,
        requiredDepositBDT: 300,
        currentDepositBDT: 0,
        requiredTurnoverBDT: 900,
        currentTurnoverBDT: 0,
        wageringMultiplier: "3x",
        eligibleGames: "All Slots",
        expiresLabel: "Deactivated by Campaign End",
        description:
          "এই ক্যাম্পেইনটি সমাপ্ত হওয়ায় বর্তমানে নিষ্ক্রিয় (Deactivated) রয়েছে।",
        rules: ["ক্যাম্পেইন সময়সীমা শেষ হওয়ায় ভাউচারটি বন্ধ করা হয়েছে।"],
      }
    );

    return items;
  }, [checkIn, rebate, report, promotions, claimedLocalIds]);

  const counts = React.useMemo(() => {
    const map: Record<RewardStatusTab, number> = {
      claimable: 0,
      active: 0,
      completed: 0,
      expired: 0,
    };
    for (const r of rewards) {
      map[r.status] += 1;
    }
    return map;
  }, [rewards]);

  // Auto-select Active tab when opening if Claimable has 0 items
  React.useEffect(() => {
    if (!open || loading) return;
    if (activeTab === "claimable" && counts.claimable === 0 && counts.active > 0) {
      setActiveTab("active");
    }
  }, [open, loading, counts.claimable, counts.active, activeTab]);

  const visibleRewards = React.useMemo(
    () => rewards.filter((r) => r.status === activeTab),
    [rewards, activeTab]
  );

  const handleClaimReward = async (item: RewardTaskItem) => {
    if (!isAuthenticated) {
      toast({
        title: "লগইন প্রয়োজন",
        description: "রিওয়ার্ড ক্লেইম করতে অনুগ্রহ করে লগইন করুন।",
        variant: "danger",
      });
      return;
    }
    if (claimingId) return;
    setClaimingId(item.id);
    try {
      if (item.claimKind === "checkin") {
        const res = await claimDailyCheckIn();
        setBalance(res.balance);
        setCheckIn(res.status);
        setClaimedLocalIds((prev) => [...prev, item.id]);
        toast({
          title: "রিওয়ার্ড ক্লেইম সম্পন্ন!",
          description: res.message,
          variant: "success",
        });
      } else if (item.claimKind === "rebate") {
        const res = await claimRebate();
        setBalance(res.balance);
        setRebate(res.summary);
        setClaimedLocalIds((prev) => [...prev, item.id]);
        toast({
          title: "রিবেট ক্লেইম সম্পন্ন!",
          description: res.message,
          variant: "success",
        });
      } else if (item.claimKind === "promo" && item.promoSlug) {
        await claimPromotion(item.promoSlug);
        await syncBalanceFromServer();
        setClaimedLocalIds((prev) => [...prev, item.id]);
        toast({
          title: "বোনাস ক্লেইম সম্পন্ন!",
          description: `${item.title} আপনার অ্যাকাউন্টে যুক্ত হয়েছে।`,
          variant: "success",
        });
      }
    } catch (err) {
      toast({
        title: "ক্লেইম সম্পন্ন হয়নি",
        description:
          err instanceof Error
            ? err.message
            : "প্রয়োজনীয় ডিপোজিট বা টার্নওভার শর্ত এখনো পূর্ণ হয়নি।",
        variant: "danger",
      });
    } finally {
      setClaimingId(null);
    }
  };

  const tabs: Array<{
    key: RewardStatusTab;
    label: string;
    count: number;
    badgeTone: string;
  }> = [
    {
      key: "claimable",
      label: "Claimable",
      count: counts.claimable,
      badgeTone: "bg-emerald-500 text-white",
    },
    {
      key: "active",
      label: "Active",
      count: counts.active,
      badgeTone: "bg-amber-500 text-white",
    },
    {
      key: "completed",
      label: "Completed",
      count: counts.completed,
      badgeTone: "bg-teal-600 text-white",
    },
    {
      key: "expired",
      label: "Expired",
      count: counts.expired,
      badgeTone: "bg-slate-400 text-white",
    },
  ];

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="BN911 Reward Center"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="clean-white-theme relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#F5F7FA] text-slate-900 shadow-2xl sm:rounded-2xl"
          >
            {/* Emerald-Gold Header */}
            <div className="relative bg-gradient-to-r from-[#063B39] via-[#0A534E] to-[#063B39] px-4 pb-4 pt-4 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFD84D] to-[#E59E0B] text-[#063634] shadow">
                    <Gift className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-black tracking-wide text-white">
                      BN911 Reward Center
                    </h2>
                    <p className="text-[11px] text-[#A7D8D1]">
                      ডিপোজিট, টার্নওভার কভারেজ ও ক্লেইমযোগ্য বোনাস ট্র্যাকার
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Reward Center"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* 4 Live Status Summary Counters */}
              <div className="mt-3.5 grid grid-cols-4 gap-2">
                <div className="rounded-xl bg-white/10 px-2 py-2 text-center backdrop-blur-sm">
                  <p className="font-numeric text-lg font-black text-[#4ADE80]">
                    {counts.claimable}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-100">
                    Claimable
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-2 py-2 text-center backdrop-blur-sm">
                  <p className="font-numeric text-lg font-black text-[#FFD15C]">
                    {counts.active}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-100">
                    Active
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-2 py-2 text-center backdrop-blur-sm">
                  <p className="font-numeric text-lg font-black text-[#5EEAD4]">
                    {counts.completed}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-100">
                    Completed
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-2 py-2 text-center backdrop-blur-sm">
                  <p className="font-numeric text-lg font-black text-slate-300">
                    {counts.expired}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-100">
                    Expired
                  </p>
                </div>
              </div>
            </div>

            {/* Filter Tabs */}
            <div
              role="tablist"
              aria-label="Reward status tabs"
              className="grid grid-cols-4 gap-1 border-b border-slate-200 bg-white p-2"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-extrabold transition-colors",
                      isActive
                        ? "bg-[#063B39] text-[#FFD15C] shadow-sm"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    <span className="truncate">{tab.label}</span>
                    <span
                      className={cn(
                        "font-numeric inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9.5px] font-black",
                        isActive ? "bg-[#F5B82E] text-[#063634]" : tab.badgeTone
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Rewards List */}
            <div className="flex-1 space-y-3 overflow-y-auto p-3.5 scrollbar-thin">
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-36 w-full rounded-2xl bg-white" />
                  ))}
                </div>
              ) : visibleRewards.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
                  <Sparkles
                    className="h-8 w-8 text-slate-300"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-sm font-bold text-slate-700">
                    এই ট্যাবে কোনো রিওয়ার্ড নেই
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Active ট্যাবে গিয়ে ডিপোজিট ও টার্নওভার সম্পন্ন করে নতুন রিওয়ার্ড আনলক করুন।
                  </p>
                </div>
              ) : (
                visibleRewards.map((item) => {
                  const depPct = clampPercent(
                    item.currentDepositBDT,
                    item.requiredDepositBDT
                  );
                  const turnPct = clampPercent(
                    item.currentTurnoverBDT,
                    item.requiredTurnoverBDT
                  );
                  const overallPct =
                    item.requiredDepositBDT > 0 && item.requiredTurnoverBDT > 0
                      ? Math.round((depPct + turnPct) / 2)
                      : item.requiredDepositBDT > 0
                        ? depPct
                        : turnPct;

                  const depositShort = Math.max(
                    0,
                    item.requiredDepositBDT - item.currentDepositBDT
                  );
                  const turnoverShort = Math.max(
                    0,
                    item.requiredTurnoverBDT - item.currentTurnoverBDT
                  );
                  const isExpanded = expandedId === item.id;

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow",
                        item.status === "claimable"
                          ? "border-emerald-300 ring-1 ring-emerald-200/70"
                          : item.status === "expired"
                            ? "border-slate-200 opacity-80"
                            : "border-slate-200"
                      )}
                    >
                      <div className="p-3.5">
                        {/* Card Top Row */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-md bg-[#FDF4E3] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#B45309]">
                                {item.category}
                              </span>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold",
                                  item.status === "claimable"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : item.status === "active"
                                      ? "bg-amber-100 text-amber-800"
                                      : item.status === "completed"
                                        ? "bg-teal-100 text-teal-800"
                                        : "bg-slate-200 text-slate-600"
                                )}
                              >
                                {item.status === "claimable"
                                  ? "Ready to Claim"
                                  : item.status === "active"
                                    ? `In Progress (${overallPct}%)`
                                    : item.status === "completed"
                                      ? "Completed"
                                      : item.statusReason || "Expired"}
                              </span>
                            </div>
                            <h3 className="text-sm font-extrabold leading-snug text-slate-900">
                              {item.title}
                            </h3>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="font-numeric text-base font-black text-emerald-700">
                              {formatBDT(item.rewardBDT)}
                            </p>
                            <p className="text-[10px] font-semibold text-slate-400">
                              Wagering {item.wageringMultiplier}
                            </p>
                          </div>
                        </div>

                        {/* Deposit & Turnover Coverage Progress Bars */}
                        {item.status !== "expired" ? (
                          <div className="mt-3 space-y-2.5 rounded-xl bg-slate-50 p-2.5">
                            {item.requiredDepositBDT > 0 ? (
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                                    <Wallet
                                      className="h-3.5 w-3.5 text-emerald-600"
                                      aria-hidden="true"
                                    />
                                    Deposit Required
                                  </span>
                                  <span className="font-numeric font-bold text-slate-800">
                                    {formatBDT(
                                      Math.min(
                                        item.currentDepositBDT,
                                        item.requiredDepositBDT
                                      ),
                                      { decimals: 0 }
                                    )}{" "}
                                    /{" "}
                                    {formatBDT(item.requiredDepositBDT, {
                                      decimals: 0,
                                    })}{" "}
                                    ({depPct}%)
                                  </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                  <div
                                    className={cn(
                                      "h-full rounded-full transition-all duration-500",
                                      depPct >= 100
                                        ? "bg-emerald-500"
                                        : "bg-gradient-to-r from-amber-400 to-orange-500"
                                    )}
                                    style={{ width: `${depPct}%` }}
                                  />
                                </div>
                              </div>
                            ) : null}

                            {item.requiredTurnoverBDT > 0 ? (
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                                    <TrendingUp
                                      className="h-3.5 w-3.5 text-blue-600"
                                      aria-hidden="true"
                                    />
                                    Turnover Coverage
                                  </span>
                                  <span className="font-numeric font-bold text-slate-800">
                                    {formatBDT(
                                      Math.min(
                                        item.currentTurnoverBDT,
                                        item.requiredTurnoverBDT
                                      ),
                                      { decimals: 0 }
                                    )}{" "}
                                    /{" "}
                                    {formatBDT(item.requiredTurnoverBDT, {
                                      decimals: 0,
                                    })}{" "}
                                    ({turnPct}%)
                                  </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                  <div
                                    className={cn(
                                      "h-full rounded-full transition-all duration-500",
                                      turnPct >= 100
                                        ? "bg-emerald-500"
                                        : "bg-gradient-to-r from-blue-500 to-teal-500"
                                    )}
                                    style={{ width: `${turnPct}%` }}
                                  />
                                </div>
                              </div>
                            ) : null}
                          </div>
                        ) : null}

                        {/* Footer Row: Expiry + Details Toggle + Claim/Action CTA */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : item.id)
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900"
                          >
                            <span>Reward Details</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                          </button>

                          {item.status === "claimable" ? (
                            <button
                              type="button"
                              disabled={claimingId === item.id}
                              onClick={() => void handleClaimReward(item)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-md transition-transform hover:brightness-105 active:scale-95 disabled:opacity-60"
                            >
                              {claimingId === item.id ? (
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>Claim {formatBDT(item.rewardBDT)}</span>
                            </button>
                          ) : item.status === "active" ? (
                            depositShort > 0 ? (
                              <Link
                                href="/deposit"
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#D97706] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm hover:brightness-105"
                              >
                                <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  Deposit ৳{Math.ceil(depositShort)}
                                </span>
                              </Link>
                            ) : (
                              <Link
                                href="/"
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 rounded-full bg-[#063B39] px-3.5 py-1.5 text-xs font-extrabold text-[#FFD15C] shadow-sm hover:brightness-110"
                              >
                                <TrendingUp
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  Play (৳{Math.ceil(turnoverShort)} left)
                                </span>
                              </Link>
                            )
                          ) : item.status === "completed" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-700">
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              {item.claimedAtLabel ?? "Claimed"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-500">
                              {item.statusReason === "Deactivated" ? (
                                <Lock className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <XCircle className="h-3 w-3" aria-hidden="true" />
                              )}
                              {item.statusReason || "Expired"}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Expandable Reward Details Panel */}
                      {isExpanded ? (
                        <div className="border-t border-slate-100 bg-slate-50/90 px-3.5 py-3 text-xs text-slate-700">
                          <p className="font-medium text-slate-800">
                            {item.description}
                          </p>

                          <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                            <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                              <span className="block text-slate-400">
                                Deposit Needed
                              </span>
                              <strong className="font-numeric text-slate-900">
                                {item.requiredDepositBDT > 0
                                  ? formatBDT(item.requiredDepositBDT)
                                  : "No Minimum"}
                              </strong>
                            </div>
                            <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                              <span className="block text-slate-400">
                                Turnover Coverage
                              </span>
                              <strong className="font-numeric text-slate-900">
                                {item.requiredTurnoverBDT > 0
                                  ? `${formatBDT(item.requiredTurnoverBDT)} (${item.wageringMultiplier})`
                                  : `Wagering ${item.wageringMultiplier}`}
                              </strong>
                            </div>
                            <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                              <span className="block text-slate-400">
                                Eligible Games
                              </span>
                              <strong className="text-slate-900">
                                {item.eligibleGames}
                              </strong>
                            </div>
                            <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                              <span className="inline-flex items-center gap-1 text-slate-400">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                Validity
                              </span>
                              <strong className="block text-slate-900">
                                {item.expiresLabel}
                              </strong>
                            </div>
                          </div>

                          <ul className="mt-2.5 space-y-1 text-[11px] text-slate-600">
                            {item.rules.map((rule, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-600" />
                                <span>{rule}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
