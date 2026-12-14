"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Image as ImageIcon,
  LayoutDashboard,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
  Trash2,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";

import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  approveTransaction,
  createBanner,
  createNotice,
  createPaymentChannel,
  deleteBanner,
  deleteNotice,
  deletePaymentChannel,
  getAdminBanners,
  getAdminNotices,
  getAdminOverview,
  getAdminPaymentChannels,
  getAdminTransactions,
  getAdminUsers,
  IS_LIVE_API,
  rejectTransaction,
  updateBanner,
  updateNotice,
  updatePaymentChannel,
} from "@/lib/api";
import type {
  AdminOverview,
  AdminTransaction,
  AdminUser,
  HeroBanner,
  MfsMethod,
  PaymentChannel,
  PaymentChannelAccountType,
  SiteNotice,
  TransactionStatus,
  TransactionType,
} from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

type AdminTab = "overview" | "transactions" | "channels" | "cms" | "users";

export default function AdminPanelPage() {
  const user = useAppStore((state) => state.user);
  const authHydrating = useAppStore((state) => state.authHydrating);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );

  const canAccess = !IS_LIVE_API || Boolean(user?.isAdmin);

  const [activeTab, setActiveTab] = React.useState<AdminTab>("overview");
  const [refreshing, setRefreshing] = React.useState(false);

  // Overview
  const [overview, setOverview] = React.useState<AdminOverview | null>(null);

  // Transactions
  const [txStatusFilter, setTxStatusFilter] = React.useState<
    TransactionStatus | "all"
  >("pending");
  const [txTypeFilter, setTxTypeFilter] = React.useState<
    TransactionType | "all"
  >("all");
  const [transactions, setTransactions] = React.useState<AdminTransaction[]>([]);
  const [txLoading, setTxLoading] = React.useState(false);
  const [rejectTarget, setRejectTarget] = React.useState<AdminTransaction | null>(
    null
  );
  const [rejectReason, setRejectReason] = React.useState("");
  const [actionBusyId, setActionBusyId] = React.useState<string | null>(null);

  // Payment Channels
  const [channels, setChannels] = React.useState<PaymentChannel[]>([]);
  const [chMethod, setChMethod] = React.useState<MfsMethod>("bkash");
  const [chLabel, setChLabel] = React.useState("");
  const [chNumber, setChNumber] = React.useState("");
  const [chType, setChType] =
    React.useState<PaymentChannelAccountType>("personal");
  const [chInstruction, setChInstruction] = React.useState(
    "এই নম্বরে Send Money করে নিচে আপনার নম্বর ও TrxID সাবমিট করুন।"
  );
  const [chMin, setChMin] = React.useState("200");
  const [chMax, setChMax] = React.useState("100000");

  // CMS Notices & Banners
  const [notices, setNotices] = React.useState<SiteNotice[]>([]);
  const [noticeTitle, setNoticeTitle] = React.useState("");
  const [noticeBody, setNoticeBody] = React.useState("");
  const [noticeBadge, setNoticeBadge] = React.useState("জরুরি নোটিশ");
  const [noticeImage, setNoticeImage] = React.useState("");
  const [noticeCtaLabel, setNoticeCtaLabel] = React.useState("");
  const [noticeCtaHref, setNoticeCtaHref] = React.useState("/promotions");

  const [banners, setBanners] = React.useState<HeroBanner[]>([]);
  const [bannerTitle, setBannerTitle] = React.useState("");
  const [bannerSubtitle, setBannerSubtitle] = React.useState("");
  const [bannerImage, setBannerImage] = React.useState("");
  const [bannerHref, setBannerHref] = React.useState("/promotions");

  // Users
  const [userSearch, setUserSearch] = React.useState("");
  const [users, setUsers] = React.useState<AdminUser[]>([]);
  const [usersLoading, setUsersLoading] = React.useState(false);

  const loadOverview = React.useCallback(async () => {
    try {
      setOverview(await getAdminOverview());
    } catch {
      // handled in UI
    }
  }, []);

  const loadTransactions = React.useCallback(async () => {
    setTxLoading(true);
    try {
      const res = await getAdminTransactions({
        type: txTypeFilter,
        status: txStatusFilter,
        page: 1,
        pageSize: 30,
      });
      setTransactions(res.items);
    } catch (err) {
      toast({
        title: "Failed to load transactions",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "danger",
      });
    } finally {
      setTxLoading(false);
    }
  }, [txTypeFilter, txStatusFilter]);

  const loadChannels = React.useCallback(async () => {
    try {
      setChannels(await getAdminPaymentChannels());
    } catch {
      // ignore
    }
  }, []);

  const loadCms = React.useCallback(async () => {
    try {
      const [n, b] = await Promise.all([getAdminNotices(), getAdminBanners()]);
      setNotices(n);
      setBanners(b);
    } catch {
      // ignore
    }
  }, []);

  const loadUsers = React.useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await getAdminUsers({ search: userSearch, page: 1, pageSize: 30 });
      setUsers(res.items);
    } catch {
      // ignore
    } finally {
      setUsersLoading(false);
    }
  }, [userSearch]);

  const refreshAll = React.useCallback(async () => {
    if (!canAccess) return;
    setRefreshing(true);
    await Promise.all([
      loadOverview(),
      loadTransactions(),
      loadChannels(),
      loadCms(),
      loadUsers(),
    ]);
    setRefreshing(false);
  }, [canAccess, loadOverview, loadTransactions, loadChannels, loadCms, loadUsers]);

  React.useEffect(() => {
    if (authHydrating || !canAccess) return;
    void refreshAll();
  }, [authHydrating, canAccess, refreshAll]);

  React.useEffect(() => {
    if (authHydrating || !canAccess) return;
    void loadTransactions();
  }, [txStatusFilter, txTypeFilter, authHydrating, canAccess, loadTransactions]);

  const handleApproveTx = async (tx: AdminTransaction) => {
    setActionBusyId(tx.id);
    try {
      await approveTransaction(tx.id, "Approved via BN911 Admin");
      toast({
        title: "Transaction Approved",
        description: `${tx.reference} (${formatBDT(tx.amountBDT)}) approved.`,
        variant: "success",
      });
      await Promise.all([loadTransactions(), loadOverview()]);
      void syncBalanceFromServer().catch(() => undefined);
    } catch (err) {
      toast({
        title: "Approval failed",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "danger",
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmRejectTx = async () => {
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 3) {
      toast({
        title: "Reason required",
        description: "Enter at least 3 characters explaining the rejection.",
        variant: "danger",
      });
      return;
    }
    setActionBusyId(rejectTarget.id);
    try {
      await rejectTransaction(rejectTarget.id, rejectReason.trim());
      toast({
        title: "Transaction Rejected",
        description: `${rejectTarget.reference} marked as failed.`,
        variant: "info",
      });
      setRejectTarget(null);
      setRejectReason("");
      await Promise.all([loadTransactions(), loadOverview()]);
    } catch (err) {
      toast({
        title: "Rejection failed",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "danger",
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chLabel.trim() || !chNumber.trim()) {
      toast({
        title: "Missing fields",
        description: "Label and account number are required.",
        variant: "danger",
      });
      return;
    }
    try {
      await createPaymentChannel({
        method: chMethod,
        label: chLabel.trim(),
        accountNumber: chNumber.trim(),
        accountType: chType,
        instructionBn: chInstruction.trim(),
        minDepositBDT: Number(chMin) || 200,
        maxDepositBDT: Number(chMax) || 100000,
        isActive: true,
        sortOrder: channels.length + 1,
      });
      setChLabel("");
      setChNumber("");
      toast({ title: "Payment channel added", variant: "success" });
      await Promise.all([loadChannels(), loadOverview()]);
    } catch (err) {
      toast({
        title: "Failed to add channel",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "danger",
      });
    }
  };

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    try {
      await createNotice({
        title: noticeTitle.trim(),
        body: noticeBody.trim(),
        badge: noticeBadge.trim() || null,
        imageUrl: noticeImage.trim() || null,
        ctaLabel: noticeCtaLabel.trim() || null,
        ctaHref: noticeCtaHref.trim() || null,
        isActive: true,
        sortOrder: notices.length + 1,
      });
      setNoticeTitle("");
      setNoticeBody("");
      setNoticeImage("");
      toast({ title: "Notice published", variant: "success" });
      await Promise.all([loadCms(), loadOverview()]);
    } catch (err) {
      toast({
        title: "Failed to create notice",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "danger",
      });
    }
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerTitle.trim() || !bannerImage.trim()) return;
    try {
      await createBanner({
        title: bannerTitle.trim(),
        subtitle: bannerSubtitle.trim() || null,
        imageUrl: bannerImage.trim(),
        ctaHref: bannerHref.trim() || "/promotions",
        isActive: true,
        sortOrder: banners.length + 1,
      });
      setBannerTitle("");
      setBannerSubtitle("");
      setBannerImage("");
      toast({ title: "Hero banner added", variant: "success" });
      await Promise.all([loadCms(), loadOverview()]);
    } catch (err) {
      toast({
        title: "Failed to create banner",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "danger",
      });
    }
  };

  if (authHydrating) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (!canAccess) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-xl font-bold text-foreground">
          Admin Access Required
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This area is restricted to authorized BN911 administrators. Sign in
          with your admin account to manage payments, notices, and banners.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/">
            <Button variant="outline" size="md">
              Back to Lobby
            </Button>
          </Link>
          <Link href="/auth/login">
            <Button variant="primary" size="md">
              Sign In
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ElementType }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "transactions", label: "Deposits & Withdrawals", icon: Wallet },
    { id: "channels", label: "bKash / Nagad Numbers", icon: Smartphone },
    { id: "cms", label: "Notices & Banners", icon: Megaphone },
    { id: "users", label: "Users", icon: Users },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="cyan">BN911 Admin</Badge>
            {!IS_LIVE_API ? <Badge variant="gold">Mock Preview</Badge> : null}
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground">
            Operations &amp; CMS Dashboard
          </h1>
        </div>

        <Button
          variant="secondary"
          size="sm"
          disabled={refreshing}
          onClick={() => void refreshAll()}
        >
          <RefreshCw
            className={cn("h-4 w-4", refreshing && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      {/* Tab Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-btn border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Users
              </p>
              <p className="font-numeric mt-2 text-2xl font-bold text-foreground">
                {overview?.totalUsers ?? 0}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Pending Deposits
              </p>
              <p className="font-numeric mt-2 text-2xl font-bold text-primary">
                {overview?.pendingDepositsCount ?? 0}
              </p>
              <p className="font-numeric mt-1 text-xs text-muted-foreground">
                {formatBDT(overview?.pendingDepositsBDT ?? 0, { decimals: 0 })}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Pending Withdrawals
              </p>
              <p className="font-numeric mt-2 text-2xl font-bold text-gold">
                {overview?.pendingWithdrawalsCount ?? 0}
              </p>
              <p className="font-numeric mt-1 text-xs text-muted-foreground">
                {formatBDT(overview?.pendingWithdrawalsBDT ?? 0, { decimals: 0 })}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Active CMS Items
              </p>
              <p className="font-numeric mt-2 text-sm font-semibold text-foreground">
                {overview?.activePaymentChannelsCount ?? 0} Channels •{" "}
                {overview?.activeNoticesCount ?? 0} Notices •{" "}
                {overview?.activeBannersCount ?? 0} Banners
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 2: DEPOSITS & WITHDRAWALS */}
      {activeTab === "transactions" ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">
              Manual Deposit &amp; Withdrawal Queue
            </CardTitle>
            <div className="flex flex-wrap gap-2">
              {(["pending", "completed", "failed", "all"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTxStatusFilter(st)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold capitalize",
                    txStatusFilter === st
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-secondary text-muted-foreground"
                  )}
                >
                  {st}
                </button>
              ))}
              {(["all", "deposit", "withdraw"] as const).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setTxTypeFilter(tp)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold capitalize",
                    txTypeFilter === tp
                      ? "border-gold bg-gold text-gold-foreground"
                      : "border-border bg-card text-muted-foreground"
                  )}
                >
                  {tp}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent>
            {txLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : transactions.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No transactions match the selected filters.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                      <th className="pb-2.5 pr-3">Player</th>
                      <th className="pb-2.5 pr-3">Type / Method</th>
                      <th className="pb-2.5 pr-3">Amount</th>
                      <th className="pb-2.5 pr-3">Sender / TrxID</th>
                      <th className="pb-2.5 pr-3">Status</th>
                      <th className="pb-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-foreground">
                            {tx.username}
                          </p>
                          <p className="font-numeric text-[11px] text-muted-foreground">
                            {tx.userPhone}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <span className="font-semibold capitalize text-foreground">
                            {tx.type}
                          </span>
                          {tx.method ? (
                            <Badge variant="muted" className="ml-1.5 uppercase text-[10px]">
                              {tx.method}
                            </Badge>
                          ) : null}
                        </td>
                        <td className="font-numeric py-3 pr-3 font-bold text-primary">
                          {formatBDT(tx.amountBDT)}
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-numeric text-xs text-foreground">
                            {tx.senderAccount || "—"}
                          </p>
                          {tx.externalTrxId ? (
                            <p className="font-numeric text-[11px] font-bold text-amber-700">
                              TrxID: {tx.externalTrxId}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-3 pr-3">
                          <StatusBadge status={tx.status} />
                        </td>
                        <td className="py-3 text-right">
                          {tx.status === "pending" ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={actionBusyId === tx.id}
                                onClick={() => void handleApproveTx(tx)}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={actionBusyId === tx.id}
                                onClick={() => {
                                  setRejectTarget(tx);
                                  setRejectReason("");
                                }}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="font-numeric text-[11px] text-muted-foreground">
                              {tx.reference}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* TAB 3: PAYMENT NUMBERS (bKash & Nagad ONLY) */}
      {activeTab === "channels" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Add bKash / Nagad Number</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateChannel} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setChMethod("bkash")}
                    className={cn(
                      "rounded-btn border-2 py-2 text-xs font-bold",
                      chMethod === "bkash"
                        ? "border-[#E2136E] bg-[#E2136E]/10 text-[#E2136E]"
                        : "border-border bg-card text-muted-foreground"
                    )}
                  >
                    bKash
                  </button>
                  <button
                    type="button"
                    onClick={() => setChMethod("nagad")}
                    className={cn(
                      "rounded-btn border-2 py-2 text-xs font-bold",
                      chMethod === "nagad"
                        ? "border-[#F6921E] bg-[#F6921E]/10 text-[#D97706]"
                        : "border-border bg-card text-muted-foreground"
                    )}
                  >
                    Nagad
                  </button>
                </div>

                <Input
                  placeholder="Label (e.g. bKash Personal #1)"
                  value={chLabel}
                  onChange={(e) => setChLabel(e.target.value)}
                  required
                />
                <Input
                  placeholder="Account Number (e.g. 01700-000001)"
                  value={chNumber}
                  onChange={(e) => setChNumber(e.target.value)}
                  required
                />

                <div className="grid grid-cols-3 gap-2">
                  {(["personal", "agent", "merchant"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setChType(t)}
                      className={cn(
                        "rounded-btn border py-1.5 text-xs font-semibold capitalize",
                        chType === t
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground"
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="Min BDT"
                    value={chMin}
                    onChange={(e) => setChMin(e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Max BDT"
                    value={chMax}
                    onChange={(e) => setChMax(e.target.value)}
                  />
                </div>

                <textarea
                  rows={2}
                  value={chInstruction}
                  onChange={(e) => setChInstruction(e.target.value)}
                  placeholder="Bangla deposit instruction"
                  className="w-full rounded-btn border border-border bg-card px-3 py-2 text-xs text-foreground"
                />

                <Button type="submit" variant="primary" size="md" className="w-full">
                  <Plus className="h-4 w-4" />
                  Save Payment Channel
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                Active &amp; Saved Channels ({channels.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {channels.map((ch) => (
                <div
                  key={ch.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-btn border border-border bg-secondary/50 p-3.5"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={ch.method === "bkash" ? "danger" : "gold"}
                        className="uppercase text-[10px]"
                      >
                        {ch.method}
                      </Badge>
                      <span className="font-display text-sm font-bold text-foreground">
                        {ch.label}
                      </span>
                      <Badge variant={ch.isActive ? "success" : "muted"}>
                        {ch.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="font-numeric text-sm font-bold text-primary">
                      {ch.accountNumber} ({ch.accountType})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {ch.instructionBn}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void updatePaymentChannel(ch.id, {
                          isActive: !ch.isActive,
                        }).then(() => loadChannels())
                      }
                    >
                      {ch.isActive ? "Disable" : "Enable"}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        void deletePaymentChannel(ch.id).then(() =>
                          loadChannels()
                        )
                      }
                      aria-label={`Delete ${ch.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 4: NOTICE BOARD & HERO BANNERS */}
      {activeTab === "cms" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Site Notices */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Megaphone className="h-4 w-4 text-primary" />
                Startup Notice Board ({notices.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleCreateNotice} className="space-y-2.5">
                <Input
                  placeholder="Notice Title"
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  required
                />
                <textarea
                  rows={3}
                  placeholder="Notice body (Bangla or English)"
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  required
                  className="w-full rounded-btn border border-border bg-card px-3 py-2 text-xs text-foreground"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Badge (e.g. জরুরি নোটিশ)"
                    value={noticeBadge}
                    onChange={(e) => setNoticeBadge(e.target.value)}
                  />
                  <Input
                    placeholder="Image URL (optional)"
                    value={noticeImage}
                    onChange={(e) => setNoticeImage(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="CTA Label (optional)"
                    value={noticeCtaLabel}
                    onChange={(e) => setNoticeCtaLabel(e.target.value)}
                  />
                  <Input
                    placeholder="CTA Link (/promotions)"
                    value={noticeCtaHref}
                    onChange={(e) => setNoticeCtaHref(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="primary" size="sm" className="w-full">
                  <Plus className="h-4 w-4" />
                  Add Notice
                </Button>
              </form>

              <div className="space-y-2 border-t border-border pt-3">
                {notices.map((n) => (
                  <div
                    key={n.id}
                    className="flex items-start justify-between gap-2 rounded-btn border border-border bg-secondary/50 p-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-xs font-bold text-foreground">
                        {n.title}
                      </p>
                      <p className="line-clamp-2 text-[11px] text-muted-foreground">
                        {n.body}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void updateNotice(n.id, {
                            isActive: !n.isActive,
                          }).then(() => loadCms())
                        }
                      >
                        {n.isActive ? "Active" : "Hidden"}
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() =>
                          void deleteNotice(n.id).then(() => loadCms())
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Hero Banners */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ImageIcon className="h-4 w-4 text-primary" />
                Homepage Hero Slider Banners ({banners.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleCreateBanner} className="space-y-2.5">
                <Input
                  placeholder="Banner Title"
                  value={bannerTitle}
                  onChange={(e) => setBannerTitle(e.target.value)}
                  required
                />
                <Input
                  placeholder="Subtitle (optional)"
                  value={bannerSubtitle}
                  onChange={(e) => setBannerSubtitle(e.target.value)}
                />
                <Input
                  placeholder="Image URL (https://... or /assets/...)"
                  value={bannerImage}
                  onChange={(e) => setBannerImage(e.target.value)}
                  required
                />
                <Input
                  placeholder="Click Destination (/promotions)"
                  value={bannerHref}
                  onChange={(e) => setBannerHref(e.target.value)}
                />
                <Button type="submit" variant="primary" size="sm" className="w-full">
                  <Plus className="h-4 w-4" />
                  Add Hero Banner
                </Button>
              </form>

              <div className="space-y-2 border-t border-border pt-3">
                {banners.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-start justify-between gap-2 rounded-btn border border-border bg-secondary/50 p-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-xs font-bold text-foreground">
                        {b.title}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {b.imageUrl} → {b.ctaHref}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void updateBanner(b.id, {
                            isActive: !b.isActive,
                          }).then(() => loadCms())
                        }
                      >
                        {b.isActive ? "Active" : "Hidden"}
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() =>
                          void deleteBanner(b.id).then(() => loadCms())
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 5: USERS */}
      {activeTab === "users" ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">Registered Players</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search username, email, phone..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-60 pl-9"
                />
              </div>
              <Button size="sm" variant="secondary" onClick={() => void loadUsers()}>
                Search
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                      <th className="pb-2.5 pr-3">User</th>
                      <th className="pb-2.5 pr-3">Phone</th>
                      <th className="pb-2.5 pr-3">Available BDT</th>
                      <th className="pb-2.5 pr-3">VIP</th>
                      <th className="pb-2.5">KYC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-foreground">
                            {u.username}{" "}
                            {u.isAdmin ? (
                              <Badge variant="cyan" className="ml-1 text-[10px]">
                                Admin
                              </Badge>
                            ) : null}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {u.email || "—"}
                          </p>
                        </td>
                        <td className="font-numeric py-3 pr-3 text-xs text-muted-foreground">
                          {u.phone}
                        </td>
                        <td className="font-numeric py-3 pr-3 font-bold text-primary">
                          {formatBDT(u.availableBDT)}
                        </td>
                        <td className="py-3 pr-3">
                          <Badge variant="gold">{u.vipTier}</Badge>
                        </td>
                        <td className="py-3">
                          <Badge
                            variant={
                              u.kycStatus === "verified"
                                ? "success"
                                : u.kycStatus === "pending"
                                  ? "gold"
                                  : "muted"
                            }
                            className="capitalize"
                          >
                            {u.kycStatus}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Reject Transaction Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject ${rejectTarget?.reference ?? ""}`}
        description="Enter a clear reason shown to the player. Rejected withdrawals automatically refund to the player's wallet."
      >
        <div className="space-y-4">
          <Input
            placeholder="e.g. TrxID not found in bKash statement"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={Boolean(actionBusyId)}
              onClick={() => void handleConfirmRejectTx()}
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
