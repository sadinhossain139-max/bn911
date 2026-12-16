"use client";

import * as React from "react";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";

import { EmptyInboxState } from "@/components/common/EmptyInboxState";
import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { IS_LIVE_API, claimRebate, getRebateSummary } from "@/lib/api";
import type { RebateSummary } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

interface RebateRowConfig {
  label: string;
  value: string;
  pillGradient: string;
  edgeColor: string;
  valueColor: string;
}

export default function RebatePage() {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const setBalance = useAppStore((s) => s.setBalance);

  const [tab, setTab] = React.useState<"my" | "history">("my");
  const [summary, setSummary] = React.useState<RebateSummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [claiming, setClaiming] = React.useState(false);

  const loadRebate = React.useCallback(async () => {
    if (IS_LIVE_API && !isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getRebateSummary();
      setSummary(data);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  React.useEffect(() => {
    void loadRebate();
  }, [loadRebate]);

  const handleClaim = async () => {
    if (!summary?.canClaim || claiming) return;
    setClaiming(true);
    try {
      const res = await claimRebate();
      setBalance(res.balance);
      setSummary(res.summary);
      toast({
        title: "রিবেট ক্লেইম সম্পন্ন!",
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "ক্লেইম ব্যর্থ",
        description:
          err instanceof Error ? err.message : "রিবেট ক্লেইম করা যায়নি।",
        variant: "danger",
      });
    } finally {
      setClaiming(false);
    }
  };

  const todayDisplay =
    summary?.date ?? new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

  const rows: RebateRowConfig[] = [
    {
      label: "Date",
      value: todayDisplay,
      pillGradient: "from-[#FB7185] to-[#F472B6]",
      edgeColor: "bg-[#FDBA74]",
      valueColor: "text-[#F97316]",
    },
    {
      label: "Slot",
      value: (summary?.slotBDT ?? 0).toFixed(2),
      pillGradient: "from-[#6366F1] to-[#818CF8]",
      edgeColor: "bg-[#60A5FA]",
      valueColor: "text-[#F97316]",
    },
    {
      label: "Live",
      value: (summary?.liveBDT ?? 0).toFixed(2),
      pillGradient: "from-[#E879F9] to-[#C084FC]",
      edgeColor: "bg-[#D8B4FE]",
      valueColor: "text-[#F97316]",
    },
    {
      label: "Sports",
      value: (summary?.sportsBDT ?? 0).toFixed(2),
      pillGradient: "from-[#14B8A6] to-[#2DD4BF]",
      edgeColor: "bg-[#34D399]",
      valueColor: "text-[#F97316]",
    },
    {
      label: "Poker",
      value: (summary?.pokerBDT ?? 0).toFixed(2),
      pillGradient: "from-[#F472B6] to-[#FB7185]",
      edgeColor: "bg-[#F472B6]",
      valueColor: "text-[#F97316]",
    },
    {
      label: "Fish",
      value: (summary?.fishBDT ?? 0).toFixed(2),
      pillGradient: "from-[#FB7185] to-[#F43F5E]",
      edgeColor: "bg-[#FDA4AF]",
      valueColor: "text-[#F97316]",
    },
    {
      label: "Total",
      value: (summary?.totalBDT ?? 0).toFixed(2),
      pillGradient: "from-[#6366F1] to-[#4F46E5]",
      edgeColor: "bg-[#60A5FA]",
      valueColor: "text-[#F97316]",
    },
  ];

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F5F7FA] text-slate-900">
      <SubpageHeader title="Rebate" backHref="/profile" />

      {/* 2-Tab Bar */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-2xl grid-cols-2">
          <button
            type="button"
            onClick={() => setTab("my")}
            className={cn(
              "relative py-3 text-sm font-bold transition-colors",
              tab === "my" ? "text-[#2D8CF0]" : "text-slate-700"
            )}
          >
            My Rebates
            {tab === "my" ? (
              <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#2D8CF0]" />
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={cn(
              "relative py-3 text-sm font-bold transition-colors",
              tab === "history" ? "text-[#2D8CF0]" : "text-slate-700"
            )}
          >
            Rebate History
            {tab === "history" ? (
              <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#2D8CF0]" />
            ) : null}
          </button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-2xl flex-1 p-3.5 pb-28">
        {tab === "my" ? (
          <div className="space-y-3">
            {summary ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  {summary.vipTier} টিয়ার • {summary.rebateRatePercent.toFixed(2)}% দৈনিক
                  রিবেট
                </span>
                <span className="font-semibold text-emerald-700">
                  সব গেমে প্রযোজ্য
                </span>
              </div>
            ) : null}

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 7 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {rows.map((row) => (
                  <div
                    key={row.label}
                    className="relative flex h-12 items-center justify-between overflow-hidden rounded-xl bg-white pr-5 shadow-[0_2px_10px_rgba(15,23,42,0.05)]"
                  >
                    <div
                      className={cn(
                        "flex h-full w-28 shrink-0 items-center justify-center rounded-l-xl bg-gradient-to-r text-sm font-semibold text-white shadow-sm",
                        row.pillGradient
                      )}
                    >
                      {row.label}
                    </div>
                    <span
                      className={cn(
                        "font-numeric text-base font-semibold tracking-tight",
                        row.valueColor
                      )}
                    >
                      {row.value}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn("absolute bottom-1 right-0 top-1 w-1.5 rounded-l-full", row.edgeColor)}
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="pt-5">
              <button
                type="button"
                disabled={!summary?.canClaim || claiming}
                onClick={() => void handleClaim()}
                className={cn(
                  "flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold tracking-wide shadow-sm transition-all",
                  summary?.canClaim
                    ? "bg-gradient-to-r from-[#0B4F4C] to-[#0E6D67] text-[#F5B82E] shadow-md hover:brightness-105 active:scale-[0.99]"
                    : "cursor-not-allowed bg-[#D1D5DB] text-white"
                )}
              >
                {claiming ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Claiming...
                  </>
                ) : summary?.canClaim ? (
                  `Claim ${formatBDT(summary.totalBDT)}`
                ) : (
                  "Claim"
                )}
              </button>
            </div>
          </div>
        ) : loading ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : !summary || summary.history.length === 0 ? (
          <EmptyInboxState
            label="No data"
            subtitle="কোনো রিবেট ক্লেইম হিস্ট্রি এখনো তৈরি হয়নি।"
          />
        ) : (
          <div className="space-y-2.5">
            {summary.history.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-numeric text-xs font-bold text-slate-600">
                    {item.rebateDate}
                  </span>
                  <span className="font-numeric text-sm font-extrabold text-[#F97316]">
                    +{formatBDT(item.totalBDT)}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-1.5 text-center text-[10px] text-slate-500">
                  <div className="rounded bg-slate-50 py-1">
                    Slot <strong className="block text-slate-800">{item.slotBDT.toFixed(2)}</strong>
                  </div>
                  <div className="rounded bg-slate-50 py-1">
                    Live <strong className="block text-slate-800">{item.liveBDT.toFixed(2)}</strong>
                  </div>
                  <div className="rounded bg-slate-50 py-1">
                    Sports <strong className="block text-slate-800">{item.sportsBDT.toFixed(2)}</strong>
                  </div>
                  <div className="rounded bg-slate-50 py-1">
                    Poker <strong className="block text-slate-800">{item.pokerBDT.toFixed(2)}</strong>
                  </div>
                  <div className="rounded bg-slate-50 py-1">
                    Fish <strong className="block text-slate-800">{item.fishBDT.toFixed(2)}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom GMT + 6 Reminder Strip */}
      <div className="fixed inset-x-0 bottom-[60px] z-20 flex items-center justify-center gap-2 border-t border-[#FECDD3] bg-[#FFF1F2] px-4 py-2 text-xs font-semibold text-[#EF4444] lg:bottom-0">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Reminder: The data above is based on GMT + 6</span>
      </div>
    </div>
  );
}
