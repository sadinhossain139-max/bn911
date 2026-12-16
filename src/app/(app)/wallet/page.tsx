"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  Copy,
  RefreshCw,
} from "lucide-react";

import { EmptyInboxState } from "@/components/common/EmptyInboxState";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { IS_LIVE_API, getTransactions } from "@/lib/api";
import type { Transaction, TransactionType } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

type DateRangeKey = "today" | "yesterday" | "7d" | "30d" | "all";

const TYPE_OPTIONS: Array<{ value: TransactionType | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "deposit", label: "Deposit" },
  { value: "withdraw", label: "Withdraw" },
  { value: "bonus", label: "Bonus" },
  { value: "bet", label: "Bet" },
  { value: "win", label: "Win" },
];

const TYPE_LABELS_BN: Record<TransactionType, string> = {
  deposit: "ডিপোজিট",
  withdraw: "উত্তোলন",
  bet: "বেট",
  win: "জয়",
  bonus: "বোনাস",
};

function formatRangeBadge(range: DateRangeKey): string {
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
  if (range === "30d") {
    const s = new Date(nowBd.getTime() - 29 * 86400000);
    return `${fmt(s)} - ${fmt(nowBd)}`;
  }
  if (range === "all") {
    return "All Dates";
  }
  return `${fmt(nowBd)} - ${fmt(nowBd)}`;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function WalletHistoryContent() {
  const searchParams = useSearchParams();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const balance = useAppStore((s) => s.balance);
  const syncBalanceFromServer = useAppStore((s) => s.syncBalanceFromServer);

  const [typeFilter, setTypeFilter] = React.useState<TransactionType | "all">(
    "all"
  );
  const [rangeFilter, setRangeFilter] = React.useState<DateRangeKey>("today");
  const [dateMenuOpen, setDateMenuOpen] = React.useState(false);
  const [page, setPage] = React.useState(1);

  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [totalTx, setTotalTx] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);

  React.useEffect(() => {
    const typeParam = searchParams.get("type");
    if (
      typeParam === "deposit" ||
      typeParam === "withdraw" ||
      typeParam === "bonus" ||
      typeParam === "bet" ||
      typeParam === "win"
    ) {
      setTypeFilter(typeParam);
      setRangeFilter("all");
      setPage(1);
    }
  }, [searchParams]);

  const loadLedger = React.useCallback(async () => {
    if (IS_LIVE_API && !isAuthenticated) {
      setTransactions([]);
      setTotalTx(0);
      setTotalPages(1);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await getTransactions({
        type: typeFilter,
        range: rangeFilter,
        page,
        pageSize: 15,
      });
      setTransactions(res.items);
      setTotalTx(res.total);
      setTotalPages(res.totalPages);
    } catch {
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, typeFilter, rangeFilter, page]);

  React.useEffect(() => {
    void loadLedger();
  }, [loadLedger, balance.lastSyncedAt]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([syncBalanceFromServer(), loadLedger()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleCopyRef = async (ref: string) => {
    try {
      await navigator.clipboard.writeText(ref);
      toast({ title: "রেফারেন্স কপি হয়েছে", description: ref, variant: "success" });
    } catch {
      toast({ title: "Reference", description: ref, variant: "info" });
    }
  };

  const cycleRange = () => {
    setDateMenuOpen((prev) => !prev);
  };

  return (
    <div className="min-h-[100dvh] bg-white pb-24 text-slate-900">
      <SubpageHeader
        title="Transaction History"
        backHref="/profile"
        rightSlot={
          <button
            type="button"
            onClick={() => void handleRefresh()}
            aria-label="Refresh transactions"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#F5B82E] hover:bg-white/10"
          >
            <RefreshCw
              className={cn("h-4 w-4", refreshing && "animate-spin")}
              aria-hidden="true"
            />
          </button>
        }
      />

      {/* Top Filter Chips Bar */}
      <div className="border-b border-slate-100 bg-white px-3 py-2.5">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
          <div className="relative">
            <select
              aria-label="Filter transaction type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as TransactionType | "all");
                setPage(1);
              }}
              className="h-8 appearance-none rounded-lg bg-[#EEF1F5] pl-3 pr-7 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setRangeFilter("today");
              setPage(1);
              setDateMenuOpen(false);
            }}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors",
              rangeFilter === "today"
                ? "bg-[#2D8CF0] text-white shadow-sm"
                : "bg-[#EEF1F5] text-slate-700 hover:bg-slate-200"
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Today
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={cycleRange}
              className={cn(
                "font-numeric inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                rangeFilter !== "today"
                  ? "bg-[#2D8CF0]/10 text-[#2D8CF0] ring-1 ring-[#2D8CF0]/30"
                  : "bg-[#EEF1F5] text-slate-600"
              )}
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formatRangeBadge(rangeFilter)}
            </button>

            {dateMenuOpen ? (
              <div className="absolute left-0 top-10 z-30 w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                {(
                  [
                    { key: "today", label: "Today" },
                    { key: "yesterday", label: "Yesterday" },
                    { key: "7d", label: "Last 7 Days" },
                    { key: "30d", label: "Last 30 Days" },
                    { key: "all", label: "All History" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setRangeFilter(item.key);
                      setPage(1);
                      setDateMenuOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold",
                      rangeFilter === item.key
                        ? "bg-[#2D8CF0]/10 text-[#2D8CF0]"
                        : "text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <Link
              href="/deposit"
              className="rounded-lg bg-[#0B4F4C] px-2.5 py-1 text-[11px] font-bold text-[#F5B82E]"
            >
              + Deposit
            </Link>
            <Link
              href="/withdraw"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700"
            >
              Withdraw
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-3xl px-3 py-4">
        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="space-y-3">
            <EmptyInboxState
              label="No data"
              subtitle={
                rangeFilter === "today"
                  ? "আজকে এখনো কোনো লেনদেন হয়নি — উপরে তারিখ পরিবর্তন করে পূর্বের রেকর্ড দেখতে পারেন।"
                  : "নির্বাচিত ফিল্টারে কোনো লেনদেন পাওয়া যায়নি।"
              }
            />
            {rangeFilter !== "all" ? (
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRangeFilter("all");
                    setPage(1);
                  }}
                >
                  সকল লেনদেন দেখুন
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-2.5">
            {transactions.map((tx) => {
              const isCredit =
                tx.type === "deposit" || tx.type === "win" || tx.type === "bonus";
              return (
                <div
                  key={tx.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-900">
                          {TYPE_LABELS_BN[tx.type]}
                        </span>
                        {tx.method ? (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                            {tx.method}
                          </span>
                        ) : null}
                        <StatusBadge status={tx.status} />
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyRef(tx.reference)}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                      >
                        <span className="font-numeric">{tx.reference}</span>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p
                        className={cn(
                          "font-numeric text-sm font-extrabold",
                          isCredit ? "text-emerald-600" : "text-slate-900"
                        )}
                      >
                        {isCredit ? "+" : "-"}
                        {formatBDT(tx.amountBDT)}
                      </p>
                      <p className="text-[10.5px] text-slate-400">
                        {formatDateTime(tx.createdAt)}
                      </p>
                    </div>
                  </div>

                  {tx.note || tx.externalTrxId ? (
                    <p className="mt-2 truncate border-t border-slate-100 pt-1.5 text-[11px] text-slate-500">
                      {tx.note}
                    </p>
                  ) : null}
                </div>
              );
            })}

            {totalPages > 1 ? (
              <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                <span>
                  মোট {totalTx}টি • পৃষ্ঠা {page}/{totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

export default function WalletPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-[100dvh] bg-white p-4">
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      }
    >
      <WalletHistoryContent />
    </React.Suspense>
  );
}
