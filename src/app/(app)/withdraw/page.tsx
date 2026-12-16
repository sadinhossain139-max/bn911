"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  IS_LIVE_API,
  createBoundEWallet,
  createWithdraw,
  deleteBoundEWallet,
  getBoundEWallets,
  getMe,
  setWithdrawPassword,
} from "@/lib/api";
import type { EWalletListResponse, MfsMethod, UserEWallet } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

function WithdrawContent() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const balance = useAppStore((s) => s.balance);
  const setBalance = useAppStore((s) => s.setBalance);
  const syncBalanceFromServer = useAppStore((s) => s.syncBalanceFromServer);

  const [method, setMethod] = React.useState<MfsMethod>("nagad");
  const [ewalletData, setEwalletData] = React.useState<EWalletListResponse | null>(
    null
  );
  const [loadingWallets, setLoadingWallets] = React.useState(true);
  const [selectedWalletId, setSelectedWalletId] = React.useState<string>("");

  const [amountInput, setAmountInput] = React.useState<string>("");
  const [txPassword, setTxPassword] = React.useState<string>("");
  const [showTxPassword, setShowTxPassword] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Link E-Wallet Modal
  const [linkModalOpen, setLinkModalOpen] = React.useState(false);
  const [newAccountNumber, setNewAccountNumber] = React.useState("");
  const [newAccountName, setNewAccountName] = React.useState("");
  const [linkingWallet, setLinkingWallet] = React.useState(false);
  const [linkError, setLinkError] = React.useState<string | null>(null);

  // First-time Transaction Password Modal
  const [pinModalOpen, setPinModalOpen] = React.useState(false);
  const [newPin, setNewPin] = React.useState("");
  const [confirmPin, setConfirmPin] = React.useState("");
  const [savingPin, setSavingPin] = React.useState(false);
  const [pinError, setPinError] = React.useState<string | null>(null);

  const loadWallets = React.useCallback(async () => {
    if (IS_LIVE_API && !isAuthenticated) {
      setLoadingWallets(false);
      return;
    }
    setLoadingWallets(true);
    try {
      const res = await getBoundEWallets();
      setEwalletData(res);
    } catch {
      setEwalletData(null);
    } finally {
      setLoadingWallets(false);
    }
  }, [isAuthenticated]);

  React.useEffect(() => {
    void loadWallets();
  }, [loadWallets]);

  const methodWallets = React.useMemo<UserEWallet[]>(
    () => (ewalletData?.items ?? []).filter((w) => w.method === method),
    [ewalletData, method]
  );

  React.useEffect(() => {
    if (methodWallets.length === 0) {
      setSelectedWalletId("");
    } else if (!methodWallets.some((w) => w.id === selectedWalletId)) {
      const def = methodWallets.find((w) => w.isDefault) ?? methodWallets[0];
      setSelectedWalletId(def.id);
    }
  }, [methodWallets, selectedWalletId]);

  const handleRefreshBalance = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await syncBalanceFromServer();
      toast({
        title: "ব্যালেন্স আপডেট হয়েছে",
        variant: "success",
        durationMs: 1800,
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleLinkWallet = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLinkError(null);
    if (IS_LIVE_API && !isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    setLinkingWallet(true);
    try {
      const created = await createBoundEWallet({
        method,
        accountNumber: newAccountNumber.trim(),
        accountName: newAccountName.trim(),
      });
      setNewAccountNumber("");
      setNewAccountName("");
      setLinkModalOpen(false);
      setSelectedWalletId(created.id);
      await loadWallets();
      const updatedUser = await getMe().catch(() => null);
      if (updatedUser) setUser(updatedUser);
      toast({
        title: "ই-ওয়ালেট লিংক হয়েছে",
        description: `${method === "nagad" ? "Nagad" : "bKash"}: ${created.accountNumber}`,
        variant: "success",
      });
    } catch (err) {
      setLinkError(
        err instanceof Error ? err.message : "ই-ওয়ালেট লিংক করা যায়নি।"
      );
    } finally {
      setLinkingWallet(false);
    }
  };

  const handleDeleteWallet = async (walletId: string) => {
    try {
      await deleteBoundEWallet(walletId);
      await loadWallets();
      const updatedUser = await getMe().catch(() => null);
      if (updatedUser) setUser(updatedUser);
      toast({ title: "ই-ওয়ালেট মুছে ফেলা হয়েছে", variant: "info" });
    } catch (err) {
      toast({
        title: "মুছতে সমস্যা হয়েছে",
        description: err instanceof Error ? err.message : "আবার চেষ্টা করুন",
        variant: "danger",
      });
    }
  };

  const handleSavePin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPinError(null);
    if (newPin.trim().length < 4 || newPin.trim().length > 20) {
      setPinError("ট্রানজেকশন পাসওয়ার্ড ৪ থেকে ২০ অক্ষরের হতে হবে।");
      return;
    }
    if (newPin.trim() !== confirmPin.trim()) {
      setPinError("পাসওয়ার্ড দুটি মেলেনি।");
      return;
    }
    setSavingPin(true);
    try {
      await setWithdrawPassword({
        newPassword: newPin.trim(),
        confirmPassword: confirmPin.trim(),
      });
      setTxPassword(newPin.trim());
      setPinModalOpen(false);
      setNewPin("");
      setConfirmPin("");
      const updatedUser = await getMe().catch(() => null);
      if (updatedUser) setUser(updatedUser);
      else if (user) setUser({ ...user, hasWithdrawPassword: true });
      toast({
        title: "ট্রানজেকশন পাসওয়ার্ড সেট হয়েছে",
        variant: "success",
      });
    } catch (err) {
      setPinError(
        err instanceof Error ? err.message : "পাসওয়ার্ড সংরক্ষণ করা যায়নি।"
      );
    } finally {
      setSavingPin(false);
    }
  };

  const amountBDT = Number(amountInput);
  const canSubmit =
    methodWallets.length > 0 &&
    Boolean(selectedWalletId) &&
    Number.isFinite(amountBDT) &&
    amountBDT >= 100 &&
    amountBDT <= 20000 &&
    txPassword.trim().length >= 4 &&
    !submitting;

  const handleSubmitWithdraw = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    if (IS_LIVE_API && !isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    if (!user?.hasWithdrawPassword) {
      setPinModalOpen(true);
      return;
    }
    if (!selectedWalletId) {
      setErrorMsg("অনুগ্রহ করে প্রথমে একটি ই-ওয়ালেট লিংক ও নির্বাচন করুন।");
      return;
    }
    if (!Number.isFinite(amountBDT) || amountBDT < 100 || amountBDT > 20000) {
      setErrorMsg("উত্তোলনের পরিমাণ অবশ্যই ৳১০০ থেকে ৳২০,০০০-এর মধ্যে হতে হবে।");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createWithdraw({
        amountBDT,
        method,
        ewalletId: selectedWalletId,
        withdrawPassword: txPassword.trim(),
      });
      setBalance(res.balance);
      setAmountInput("");
      setTxPassword("");
      await loadWallets();
      toast({
        title: "উত্তোলন রিকোয়েস্ট সম্পন্ন!",
        description: `${formatBDT(amountBDT)} উত্তোলনের অনুরোধ প্রক্রিয়াধীন রয়েছে।`,
        variant: "success",
      });
      router.push("/wallet?type=withdraw");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "উত্তোলন রিকোয়েস্ট ব্যর্থ হয়েছে।";
      if (msg.includes("WITHDRAW_PASSWORD_NOT_SET")) {
        setPinModalOpen(true);
      } else {
        setErrorMsg(msg);
      }
      toast({ title: "উত্তোলন ব্যর্থ", description: msg, variant: "danger" });
    } finally {
      setSubmitting(false);
    }
  };

  const dailyLimitCount = ewalletData?.dailyWithdrawLimitCount ?? 99;
  const remainingCount = ewalletData?.remainingWithdrawCountToday ?? 99;
  const methodLabel = method === "nagad" ? "Nagad" : "bKash";

  return (
    <div className="min-h-[100dvh] bg-white pb-24 text-slate-900">
      <SubpageHeader
        title="Withdrawal"
        backHref="/profile"
        rightHref="/wallet?type=withdraw"
        rightIcon={<FileText className="h-5 w-5" aria-hidden="true" />}
        rightAriaLabel="Withdrawal History"
      />

      {/* Method Tabs */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-2xl grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setMethod("nagad");
              setErrorMsg(null);
            }}
            className={cn(
              "relative flex items-center justify-center gap-2 py-3 text-sm font-extrabold transition-colors",
              method === "nagad" ? "text-[#EF4444]" : "text-slate-600"
            )}
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-[#F97316] to-[#EA580C] text-[11px] font-black text-white">
              ন
            </span>
            <span>Nagad</span>
            {method === "nagad" ? (
              <span className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-[#EF4444]" />
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => {
              setMethod("bkash");
              setErrorMsg(null);
            }}
            className={cn(
              "relative flex items-center justify-center gap-2 py-3 text-sm font-extrabold transition-colors",
              method === "bkash" ? "text-[#D91B5C]" : "text-slate-600"
            )}
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-[#EC4899] to-[#BE185D] text-[11px] font-black text-white">
              b
            </span>
            <span>bKash</span>
            {method === "bkash" ? (
              <span className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-[#D91B5C]" />
            ) : null}
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-2xl space-y-5 p-4">
        {/* Bound E-Wallets Area */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">
              Bound {methodLabel} ({methodWallets.length}/5)
            </h2>
            {methodWallets.length > 0 && methodWallets.length < 5 ? (
              <button
                type="button"
                onClick={() => {
                  setLinkError(null);
                  setLinkModalOpen(true);
                }}
                aria-label={`Add ${methodLabel} e-wallet`}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-[#EF4444] px-3 text-xs font-bold text-white shadow-sm transition-transform active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Wallet
              </button>
            ) : null}
          </div>

          {loadingWallets ? (
            <Skeleton className="h-36 w-full rounded-2xl" />
          ) : methodWallets.length === 0 ? (
            <div className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-10 text-center">
              <div className="mb-2 flex h-16 w-24 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-300 shadow-sm">
                <CreditCard className="h-9 w-9" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-slate-400">
                No E-Wallet linked yet
              </p>

              <button
                type="button"
                onClick={() => {
                  if (IS_LIVE_API && !isAuthenticated) {
                    router.push("/auth/login");
                    return;
                  }
                  setLinkError(null);
                  setLinkModalOpen(true);
                }}
                aria-label={`Link ${methodLabel} wallet`}
                className="absolute bottom-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#EF4444] text-white shadow-lg transition-transform hover:brightness-105 active:scale-95"
              >
                <Plus className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {methodWallets.map((w) => {
                const selected = w.id === selectedWalletId;
                return (
                  <div
                    key={w.id}
                    onClick={() => setSelectedWalletId(w.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        setSelectedWalletId(w.id);
                      }
                    }}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition-all",
                      selected
                        ? "border-[#0B4F4C] bg-emerald-50/40 ring-1 ring-[#0B4F4C]/30"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-black text-white",
                          w.method === "nagad"
                            ? "bg-gradient-to-br from-[#F97316] to-[#EA580C]"
                            : "bg-gradient-to-br from-[#EC4899] to-[#BE185D]"
                        )}
                      >
                        {w.method === "nagad" ? "ন" : "b"}
                      </span>
                      <div className="min-w-0">
                        <p className="font-numeric truncate text-sm font-extrabold text-slate-900">
                          {w.accountNumber}
                        </p>
                        <p className="truncate text-xs font-medium text-slate-500">
                          {w.accountName}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {selected ? (
                        <CheckCircle2
                          className="h-5 w-5 text-[#0B4F4C]"
                          aria-hidden="true"
                        />
                      ) : null}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteWallet(w.id);
                        }}
                        aria-label={`Remove ${w.accountNumber}`}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Withdrawal Rules & Balance Summary */}
        <section className="space-y-3 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-5 text-xs text-slate-400">
            <span>Withdrawal time:</span>
            <span className="font-semibold text-slate-500">24 hours</span>
          </div>

          <p className="text-xs leading-relaxed text-slate-400">
            উত্তোলনের জন্য আবেদন করার আগে, অনুগ্রহ করে আপনার {methodLabel.toUpperCase()}{" "}
            ওয়ালেটের DKYC যাচাইকরণ সম্পন্ন করুন এবং পর্যাপ্ত লেনদেনের সীমা নিশ্চিত
            করুন, যাতে উত্তোলনে বিলম্ব বা ব্যর্থতা না হয়।
          </p>

          <div className="space-y-1 text-xs leading-relaxed text-slate-600">
            <p>
              Daily withdrawal{" "}
              <span className="font-numeric font-bold">{dailyLimitCount}</span>{" "}
              (Times), Remaining withdrawal{" "}
              <span className="font-numeric font-bold">{remainingCount}</span>{" "}
              (Times)
            </p>
            <p className="font-medium text-slate-800">
              Main Wallet :{" "}
              <span className="font-numeric font-bold">
                ৳ {balance.availableBDT.toFixed(2)}
              </span>
            </p>
            <p className="font-medium text-slate-800">
              Available Amount :{" "}
              <span className="font-numeric font-bold">
                ৳ {balance.availableBDT.toFixed(2)}
              </span>
            </p>
          </div>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={handleRefreshBalance}
              className="inline-flex items-center gap-2 rounded-full bg-[#DCEBFF] px-5 py-2 text-xs font-bold text-[#2563EB] transition-colors hover:bg-[#CBE0FF]"
            >
              <RefreshCw
                className={cn("h-4 w-4", refreshing && "animate-spin")}
                aria-hidden="true"
              />
              Refresh Balance
            </button>
          </div>
        </section>

        {/* Set Transaction Password reminder if unset */}
        {user && !user.hasWithdrawPassword ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span className="font-semibold">
                প্রথম উত্তোলনের আগে Transaction Password সেট করুন।
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className="shrink-0 rounded-lg bg-amber-600 px-3 py-1 font-bold text-white"
            >
              Set PIN
            </button>
          </div>
        ) : null}

        {/* Withdrawal Form */}
        <form onSubmit={handleSubmitWithdraw} className="space-y-3 pt-1">
          <p className="text-xs font-bold text-slate-700">Withdrawal Amount:</p>

          <div className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5">
            <span className="w-24 shrink-0 text-xs font-bold text-slate-800">
              Amount
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={100}
              max={20000}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="100 ~ 20,000"
              className="font-numeric w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5">
            <span className="w-24 shrink-0 text-xs font-bold leading-tight text-slate-800">
              Transaction Password
            </span>
            <input
              type={showTxPassword ? "text" : "password"}
              value={txPassword}
              onChange={(e) => {
                setTxPassword(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Transaction Password"
              className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowTxPassword((v) => !v)}
              aria-label={showTxPassword ? "Hide password" : "Show password"}
              className="text-slate-400 hover:text-slate-700"
            >
              {showTxPassword ? (
                <Eye className="h-4 w-4" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {errorMsg ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={!canSubmit}
            className={cn(
              "mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold tracking-wide transition-all",
              canSubmit
                ? "bg-gradient-to-r from-[#0B4F4C] to-[#0E6D67] text-[#F5B82E] shadow-md hover:brightness-105"
                : "cursor-not-allowed bg-[#D1D5DB] text-white"
            )}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Submitting...
              </>
            ) : (
              "Submit"
            )}
          </button>

          <p className="text-center text-[11px] text-slate-500">
            নিরাপত্তা সেটিংস পরিবর্তন করতে{" "}
            <Link href="/security" className="font-semibold text-[#0B4F4C] underline">
              Security Center
            </Link>{" "}
            ভিজিট করুন।
          </p>
        </form>
      </div>

      {/* Link E-Wallet Modal */}
      <Modal
        open={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
        title={`নতুন ${methodLabel} ওয়ালেট লিংক করুন`}
        description={`সর্বোচ্চ ৫টি ${methodLabel} ওয়ালেট অ্যাকাউন্ট লিংক করা যাবে।`}
      >
        <form onSubmit={handleLinkWallet} className="space-y-3">
          <div>
            <label
              htmlFor="ew-number"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              {methodLabel} নম্বর
            </label>
            <Input
              id="ew-number"
              type="tel"
              inputMode="tel"
              value={newAccountNumber}
              onChange={(e) => setNewAccountNumber(e.target.value)}
              placeholder="01XXXXXXXXX"
              required
            />
          </div>

          <div>
            <label
              htmlFor="ew-name"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              অ্যাকাউন্ট হোল্ডারের নাম
            </label>
            <Input
              id="ew-name"
              type="text"
              value={newAccountName}
              onChange={(e) => setNewAccountName(e.target.value)}
              placeholder="আপনার পূর্ণ নাম লিখুন"
              required
            />
          </div>

          {linkError ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {linkError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLinkModalOpen(false)}
            >
              বাতিল
            </Button>
            <Button type="submit" variant="primary" disabled={linkingWallet}>
              {linkingWallet ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  সংযুক্ত হচ্ছে...
                </>
              ) : (
                "লিংক করুন"
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* First-Time Transaction Password Setup Modal */}
      <Modal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title="Transaction Password সেট করুন"
        description="উত্তোলন নিরাপদ রাখতে ৪-২০ অক্ষরের একটি পিন/পাসওয়ার্ড দিন।"
      >
        <form onSubmit={handleSavePin} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              নতুন Transaction Password
            </label>
            <Input
              type="password"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="৪ থেকে ২০ অক্ষর"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              পাসওয়ার্ড নিশ্চিত করুন
            </label>
            <Input
              type="password"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              placeholder="আবার লিখুন"
              required
            />
          </div>

          {pinError ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {pinError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPinModalOpen(false)}
            >
              বাতিল
            </Button>
            <Button type="submit" variant="primary" disabled={savingPin}>
              {savingPin ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function WithdrawPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-[100dvh] bg-white p-4">
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      }
    >
      <WithdrawContent />
    </React.Suspense>
  );
}
