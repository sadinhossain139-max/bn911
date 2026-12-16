"use client";

import * as React from "react";
import { AlertCircle, Calendar, CheckCircle2 } from "lucide-react";

import { EmptyInboxState } from "@/components/common/EmptyInboxState";
import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { IS_LIVE_API, getPersonalReport } from "@/lib/api";
import type { PersonalReportResponse } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

type ReportRange = "today" | "yesterday" | "7d";

function formatRangePill(range: ReportRange): string {
  const nowBd = new Date(Date.now() + 6 * 3600 * 1000);
  const fmt = (d: Date) =>
    `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCDate()).padStart(2, "0")}`;

  if (range === "yesterday") {
    const y = new Date(nowBd.getTime() - 86400000);
    return `${fmt(y)} - ${fmt(y)}`;
  }
  if (range === "7d") {
    const s = new Date(nowBd.getTime() - 6 * 86400000);
    return `${fmt(s)} - ${fmt(nowBd)}`;
  }
  return `${fmt(nowBd)} - ${fmt(nowBd)}`;
}

export default function PersonalReportPage() {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const [range, setRange] = React.useState<ReportRange>("today");
  const [report, setReport] = React.useState<PersonalReportResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadReport = React.useCallback(async () => {
    if (IS_LIVE_API && !isAuthenticated) {
      setReport(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await getPersonalReport({ range });
      setReport(res);
    } catch {
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, range]);

  React.useEffect(() => {
    void loadReport();
  }, [loadReport]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-white text-slate-900">
      <SubpageHeader title="Personal Report" backHref="/profile" />

      {/* Top Filter Chips Bar */}
      <div className="border-b border-slate-100 bg-white px-3 py-2.5">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
          {(
            [
              { key: "today", label: "Today" },
              { key: "yesterday", label: "Yesterday" },
              { key: "7d", label: "7-days" },
            ] as const
          ).map((item) => {
            const active = range === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setRange(item.key)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors",
                  active
                    ? "bg-[#2D8CF0] text-white shadow-sm"
                    : "border border-[#93C5FD] bg-white text-[#2D8CF0] hover:bg-blue-50"
                )}
              >
                {active ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : null}
                {item.label}
              </button>
            );
          })}

          <span className="font-numeric inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#93C5FD] bg-white px-3 text-xs font-semibold text-[#2D8CF0]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {formatRangePill(range)}
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto w-full max-w-3xl flex-1 px-3 py-4 pb-28">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : !report || !report.hasData ? (
          <EmptyInboxState
            label="No data"
            subtitle="নির্বাচিত সময়ে আপনার কোনো সম্পন্ন ডিপোজিট, বেট বা বোনাস রেকর্ড নেই।"
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Deposit</p>
                <p className="font-numeric mt-1 text-base font-extrabold text-emerald-600">
                  {formatBDT(report.depositBDT)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Withdraw</p>
                <p className="font-numeric mt-1 text-base font-extrabold text-slate-900">
                  {formatBDT(report.withdrawBDT)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Valid Bet</p>
                <p className="font-numeric mt-1 text-base font-extrabold text-blue-600">
                  {formatBDT(report.validBetBDT)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Total Win</p>
                <p className="font-numeric mt-1 text-base font-extrabold text-amber-600">
                  {formatBDT(report.winBDT)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  Bonus & Rebate
                </p>
                <p className="font-numeric mt-1 text-base font-extrabold text-purple-600">
                  {formatBDT(report.bonusBDT)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  Net Profit & Loss
                </p>
                <p
                  className={cn(
                    "font-numeric mt-1 text-base font-extrabold",
                    report.netProfitBDT >= 0 ? "text-emerald-600" : "text-rose-600"
                  )}
                >
                  {report.netProfitBDT >= 0 ? "+" : ""}
                  {formatBDT(report.netProfitBDT)}
                </p>
              </div>
            </div>

            {report.dailyRows.length > 0 ? (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700">
                  দৈনিক সারসংক্ষেপ ({report.dailyRows.length} দিন)
                </div>
                <div className="divide-y divide-slate-100">
                  {report.dailyRows.map((row) => (
                    <div
                      key={row.date}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-numeric font-bold text-slate-800">
                        {row.date}
                      </span>
                      <div className="font-numeric flex items-center gap-3 text-[11px] text-slate-600">
                        <span>Dep: {formatBDT(row.depositBDT)}</span>
                        <span>Bet: {formatBDT(row.validBetBDT)}</span>
                        <span
                          className={cn(
                            "font-bold",
                            row.netProfitBDT >= 0
                              ? "text-emerald-600"
                              : "text-rose-600"
                          )}
                        >
                          P&L: {row.netProfitBDT >= 0 ? "+" : ""}
                          {formatBDT(row.netProfitBDT)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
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
