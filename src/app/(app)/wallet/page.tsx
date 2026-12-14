"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Dices,
  Eye,
  EyeOff,
  Gift,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trophy,
  Wallet,
} from "lucide-react";

import {
  DataTable,
  type DataTableColumn,
} from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { WithdrawModal } from "@/components/wallet/WithdrawModal";
import { getTransactions } from "@/lib/api";
import type {
  PaymentMethod,
  Transaction,
  TransactionStatus,
  TransactionType,
} from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const METHOD_LABELS: Record<PaymentMethod, string> = {
  bkash: "bKash",
  nagad: "Nagad",
  rocket: "Rocket",
  bank: "Bank",
  card: "Card",
  crypto: "Crypto",
};

const TYPE_OPTIONS: Array<{ value: TransactionType | "all"; label: string }> = [
  { value: "all", label: "সব ধরন" },
  { value: "deposit", label: "ডিপোজিট" },
  { value: "withdraw", label: "উত্তোলন" },
  { value: "bet", label: "বেট" },
  { value: "win", label: "জয়" },
  { value: "bonus", label: "বোনাস" },
];

const STATUS_OPTIONS: Array<{
  value: TransactionStatus | "all";
  label: string;
}> = [
  { value: "all", label: "সব স্ট্যাটাস" },
  { value: "completed", label: "সম্পন্ন" },
  { value: "pending", label: "অপেক্ষমাণ" },
  { value: "processing", label: "প্রসেসিং" },
  { value: "failed", label: "ব্যর্থ" },
];

function TypeCell({ type }: { type: TransactionType }) {
  switch (type) {
    case "deposit":
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-success">
          <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
          ডিপোজিট
        </span>
      );
    case "withdraw":
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          উত্তোলন
        </span>
      );
    case "win":
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-primary">
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          জয়
        </span>
      );
    case "bonus":
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-gold">
          <Gift className="h-3.5 w-3.5" aria-hidden="true" />
          বোনাস
        </span>
      );
    case "bet":
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
          <Dices className="h-3.5 w-3.5" aria-hidden="true" />
          বেট
        </span>
      );
  }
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

function WalletContent() {
  const searchParams = useSearchParams();

  const balance = useAppStore((state) => state.balance);
  const hideBalance = useAppStore((state) => state.hideBalance);
  const toggleHideBalance = useAppStore((state) => state.toggleHideBalance);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );
  const setDepositModalOpen = useAppStore((state) => state.setDepositModalOpen);
  const user = useAppStore((state) => state.user);
  const setKycStatus = useAppStore((state) => state.setKycStatus);

  const [withdrawOpen, setWithdrawOpen] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);

  const [typeFilter, setTypeFilter] = React.useState<TransactionType | "all">(
    "all"
  );
  const [statusFilter, setStatusFilter] = React.useState<
    TransactionStatus | "all"
  >("all");
  const [page, setPage] = React.useState(1);

  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [totalTx, setTotalTx] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [loadingTx, setLoadingTx] = React.useState(true);
  const [ledgerVersion, setLedgerVersion] = React.useState(0);

  // Handle ?tab=deposit / ?tab=withdraw and ?type=deposit / ?type=withdraw deep links cleanly
  React.useEffect(() => {
    const tab = searchParams.get("tab");
    const typeParam = searchParams.get("type");
    if (tab === "deposit") {
      setDepositModalOpen(true);
    } else if (tab === "withdraw") {
      setWithdrawOpen(true);
    }
    if (typeParam === "deposit" || typeParam === "withdraw") {
      setTypeFilter(typeParam);
      setPage(1);
    }
  }, [searchParams, setDepositModalOpen]);

  // Reset to page 1 when filters change
  React.useEffect(() => {
    setPage(1);
  }, [typeFilter, statusFilter]);

  // Auto-refresh ledger page 1 whenever balance.lastSyncedAt updates (e.g. from global DepositModal)
  React.useEffect(() => {
    setPage(1);
    setLedgerVersion((v) => v + 1);
  }, [balance.lastSyncedAt]);

  // Fetch paginated transactions
  React.useEffect(() => {
    let active = true;
    setLoadingTx(true);

    // Production note: this maps to an indexed PostgreSQL pagination query
    // scoped to the authenticated player's immutable ledger.
    void getTransactions({
      type: typeFilter,
      status: statusFilter,
      page,
      pageSize: 10,
    }).then((res) => {
      if (!active) return;
      setTransactions(res.items);
      setTotalTx(res.total);
      setTotalPages(res.totalPages);
      setLoadingTx(false);
    });

    return () => {
      active = false;
    };
  }, [typeFilter, statusFilter, page, ledgerVersion]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await syncBalanceFromServer();
    setLedgerVersion((v) => v + 1);
    setRefreshing(false);
    toast({
      title: "Wallet synced",
      description: "Latest BDT balance and transaction ledger loaded.",
      variant: "info",
      durationMs: 2200,
    });
  };

  const handleStartKyc = () => {
    setKycStatus("pending");
    toast({
      title: "KYC verification submitted",
      description:
        "Your demo identity verification is now under review (24–48h).",
      variant: "info",
    });
  };

  const handleResetFilters = () => {
    setTypeFilter("all");
    setStatusFilter("all");
    setPage(1);
  };

  const hasActiveFilters = typeFilter !== "all" || statusFilter !== "all";

  const columns: DataTableColumn<Transaction>[] = React.useMemo(
    () => [
      {
        key: "createdAt",
        header: "তারিখ ও সময়",
        cell: (tx) => (
          <span className="font-numeric text-xs text-muted-foreground">
            {formatDateTime(tx.createdAt)}
          </span>
        ),
      },
      {
        key: "type",
        header: "ধরন",
        cell: (tx) => <TypeCell type={tx.type} />,
      },
      {
        key: "method",
        header: "মেথড / নোট",
        cell: (tx) => (
          <div className="flex items-center gap-2">
            {tx.method ? (
              <Badge variant="outline" className="text-[11px]">
                {METHOD_LABELS[tx.method]}
              </Badge>
            ) : null}
            <span className="max-w-[220px] truncate text-xs text-muted-foreground">
              {tx.note ?? "—"}
            </span>
          </div>
        ),
      },
      {
        key: "reference",
        header: "রেফারেন্স",
        cell: (tx) => (
          <code className="rounded bg-elevated px-2 py-0.5 font-mono text-[11px] text-foreground/85">
            {tx.reference}
          </code>
        ),
      },
      {
        key: "amountBDT",
        header: "পরিমাণ (BDT)",
        headerClassName: "text-right",
        className: "text-right",
        cell: (tx) => {
          const isCredit =
            tx.type === "deposit" || tx.type === "win" || tx.type === "bonus";
          return (
            <span
              className={cn(
                "font-numeric font-semibold",
                isCredit ? "text-success" : "text-foreground"
              )}
            >
              {isCredit ? "+" : "-"}
              {formatBDT(tx.amountBDT)}
            </span>
          );
        },
      },
      {
        key: "status",
        header: "স্ট্যাটাস",
        headerClassName: "text-right",
        className: "text-right",
        cell: (tx) => <StatusBadge status={tx.status} />,
      },
    ],
    []
  );

  const mask = (amount: number) =>
    hideBalance ? "৳ ••••••" : formatBDT(amount);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            ওয়ালেট ও লেনদেন
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="cyan" className="gap-1">
              <Wallet className="h-3 w-3" aria-hidden="true" />
              সার্ভার-সিঙ্ক সিমলেস ওয়ালেট (BDT)
            </Badge>
            <span className="font-numeric inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              সিঙ্কড {formatDateTime(balance.lastSyncedAt)}
            </span>
            <button
              type="button"
              onClick={() => void handleManualRefresh()}
              disabled={refreshing}
              aria-label="ব্যালেন্স রিফ্রেশ করুন"
              className="inline-flex items-center gap-1 rounded-btn px-2 py-0.5 text-xs font-medium text-primary transition-colors hover:bg-elevated"
            >
              <RefreshCw
                className={cn("h-3 w-3", refreshing && "animate-spin")}
                aria-hidden="true"
              />
              রিফ্রেশ
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="primary"
            size="md"
            onClick={() => setDepositModalOpen(true)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            ডিপোজিট
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={() => setWithdrawOpen(true)}
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            উত্তোলন
          </Button>
        </div>
      </div>

      {/* KYC Status Banner */}
      {user ? (
        user.kycStatus === "unverified" ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-card border border-primary/35 bg-primary/10 px-4 py-3.5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    পরিচয় যাচাই (KYC) সম্পন্ন করুন
                  </p>
                  <StatusBadge status="unverified" />
                </div>
                <p className="text-xs text-muted-foreground">
                  বড় অ্যামাউন্ট ও দ্রুত BDT উত্তোলনের জন্য আপনার NID বা পাসপোর্ট যাচাই করুন।
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={handleStartKyc}
              className="shrink-0"
            >
              ভেরিফিকেশন শুরু করুন
            </Button>
          </div>
        ) : user.kycStatus === "pending" ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-gold/30 bg-gold/10 px-4 py-3 text-xs">
            <div className="flex items-center gap-2.5">
              <StatusBadge status="pending" />
              <span className="text-foreground">
                আপনার পরিচয়পত্র যাচাইয়ের অধীনে রয়েছে। সাধারণত{" "}
                <strong className="font-semibold">২৪–৪৮ ঘণ্টার</strong> মধ্যে অনুমোদন সম্পন্ন হয়।
              </span>
            </div>
            <Link
              href="/support"
              className="font-medium text-gold hover:underline"
            >
              সাপোর্টে যোগাযোগ করুন
            </Link>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-card border border-success/30 bg-success/10 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="h-4 w-4 text-success"
                aria-hidden="true"
              />
              <span className="font-medium text-foreground">
                পরিচয় ভেরিফাইড — সম্পূর্ণ BDT উত্তোলন সীমা চালু আছে।
              </span>
            </div>
            <StatusBadge status="verified" />
          </div>
        )
      ) : null}

      {/* 3-Column Balance Summary Cards */}
      <section
        aria-label="ওয়ালেট ব্যালেন্স"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        {/* Available Balance */}
        <Card className="border-primary/35 bg-gradient-to-br from-primary/15 via-card to-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                উপলব্ধ ব্যালেন্স
              </span>
              <button
                type="button"
                onClick={toggleHideBalance}
                aria-label={
                  hideBalance ? "ব্যালেন্স দেখুন" : "ব্যালেন্স লুকান"
                }
                aria-pressed={hideBalance}
                className="inline-flex h-7 w-7 items-center justify-center rounded-btn border border-border bg-elevated/80 text-muted-foreground transition-colors hover:text-foreground"
              >
                {hideBalance ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="font-numeric mt-2 text-3xl font-bold tracking-tight text-foreground">
              {mask(balance.availableBDT)}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              খেলা ও উত্তোলনের জন্য প্রস্তুত
            </p>
          </CardContent>
        </Card>

        {/* Bonus Balance */}
        <Card className="border-gold/35 bg-gradient-to-br from-gold/15 via-card to-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gold">
                বোনাস ব্যালেন্স
              </span>
              <Gift className="h-4 w-4 text-gold" aria-hidden="true" />
            </div>
            <p className="font-numeric mt-2 text-3xl font-bold tracking-tight text-gold">
              {mask(balance.bonusBDT)}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>প্রমোশন ওয়েজারিং প্রযোজ্য</span>
              <Link
                href="/promotions"
                className="shrink-0 font-medium text-gold hover:underline"
              >
                প্রমোশন দেখুন
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Locked / In-Play Balance */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                লকড / ইন-প্লে
              </span>
              <Lock
                className="h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <p className="font-numeric mt-2 text-3xl font-bold tracking-tight text-foreground">
              {mask(balance.lockedBDT)}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              চলমান গেম রাউন্ড চলাকালীন হোল্ড করা ব্যালেন্স
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Paginated Transaction History Ledger */}
      <section aria-label="লেনদেন ইতিহাস" className="space-y-4">
        <div className="flex flex-col justify-between gap-3 rounded-card border border-border bg-card/80 p-3.5 sm:flex-row sm:items-center sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="tx-type-filter" className="sr-only">
              ধরন অনুযায়ী ফিল্টার
            </label>
            <select
              id="tx-type-filter"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as TransactionType | "all")
              }
              className="h-9 rounded-btn border border-border bg-elevated px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <label htmlFor="tx-status-filter" className="sr-only">
              স্ট্যাটাস অনুযায়ী ফিল্টার
            </label>
            <select
              id="tx-status-filter"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as TransactionStatus | "all")
              }
              className="h-9 rounded-btn border border-border bg-elevated px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {hasActiveFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-9 px-2.5 text-xs text-primary hover:text-primary"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                ফিল্টার রিসেট
              </Button>
            ) : null}
          </div>

          <p className="font-numeric text-xs text-muted-foreground">
            {loadingTx
              ? "লেনদেন লোড হচ্ছে..."
              : `মোট ${totalTx} টি লেনদেন`}
          </p>
        </div>

        <DataTable<Transaction>
          columns={columns}
          data={transactions}
          rowKey={(tx) => tx.id}
          loading={loadingTx}
          skeletonRows={8}
          emptyTitle="কোনো লেনদেন পাওয়া যায়নি"
          emptyDescription="ফিল্টার পরিবর্তন করুন অথবা নতুন ডিপোজিট করলে এখানে দেখতে পাবেন।"
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </section>

      <WithdrawModal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        onSuccess={() => {
          setPage(1);
          setLedgerVersion((v) => v + 1);
        }}
      />
    </div>
  );
}

function WalletFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Skeleton className="h-32 w-full rounded-card" />
        <Skeleton className="h-32 w-full rounded-card" />
        <Skeleton className="h-32 w-full rounded-card" />
      </div>
      <Skeleton className="h-80 w-full rounded-card" />
    </div>
  );
}

export default function WalletPage() {
  return (
    <React.Suspense fallback={<WalletFallback />}>
      <WalletContent />
    </React.Suspense>
  );
}
