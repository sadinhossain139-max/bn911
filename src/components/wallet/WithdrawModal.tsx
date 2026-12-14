"use client";

import * as React from "react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import { createWithdraw, setWithdrawPassword } from "@/lib/api";
import type { MfsMethod } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const MIN_WITHDRAW_BDT = 500;

export interface WithdrawModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function WithdrawModal({
  open,
  onClose,
  onSuccess,
}: WithdrawModalProps) {
  const balance = useAppStore((state) => state.balance);
  const setBalance = useAppStore((state) => state.setBalance);
  const user = useAppStore((state) => state.user);
  const setUser = useAppStore((state) => state.setUser);

  // Step 0: First-time Withdrawal Password Setup state
  const [newPin, setNewPin] = React.useState("");
  const [confirmPin, setConfirmPin] = React.useState("");
  const [showPin, setShowPin] = React.useState(false);
  const [pinError, setPinError] = React.useState<string | null>(null);
  const [savingPin, setSavingPin] = React.useState(false);

  // Step 1: Withdraw Form state
  const [method, setMethod] = React.useState<MfsMethod>("bkash");
  const [amountInput, setAmountInput] = React.useState<string>("500");
  const [accountRef, setAccountRef] = React.useState<string>("");
  const [withdrawPassword, setWithdrawPasswordInput] = React.useState<string>("");
  const [showWithdrawPw, setShowWithdrawPw] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<{
    amount?: string;
    accountRef?: string;
    withdrawPassword?: string;
  }>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const hasWithdrawPassword = Boolean(user?.hasWithdrawPassword);

  React.useEffect(() => {
    if (!open) {
      setFieldErrors({});
      setSubmitError(null);
      setPinError(null);
      setNewPin("");
      setConfirmPin("");
      setWithdrawPasswordInput("");
      setShowPin(false);
      setShowWithdrawPw(false);
    }
  }, [open]);

  const handleSetMax = () => {
    const maxVal = Math.floor(balance.availableBDT);
    setAmountInput(String(maxVal));
    setFieldErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const handleSetupPin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedNew = newPin.trim();
    const cleanedConfirm = confirmPin.trim();

    if (cleanedNew.length < 4 || cleanedNew.length > 20) {
      setPinError("উত্তোলন পাসওয়ার্ড ৪ থেকে ২০ অক্ষরের মধ্যে হতে হবে।");
      return;
    }
    if (cleanedNew !== cleanedConfirm) {
      setPinError("নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মেলেনি।");
      return;
    }

    setPinError(null);
    setSavingPin(true);
    try {
      await setWithdrawPassword({
        newPassword: cleanedNew,
        confirmPassword: cleanedConfirm,
      });
      if (user) {
        setUser({ ...user, hasWithdrawPassword: true });
      }
      setWithdrawPasswordInput(cleanedNew);
      setNewPin("");
      setConfirmPin("");
      toast({
        title: "উত্তোলন পাসওয়ার্ড সেট হয়েছে",
        description: "এখন আপনি bKash বা Nagad-এ উত্তোলন রিকোয়েস্ট দিতে পারবেন।",
        variant: "success",
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "উত্তোলন পাসওয়ার্ড সেট করা যায়নি।";
      setPinError(msg);
      toast({
        title: "পাসওয়ার্ড সেট ব্যর্থ",
        description: msg,
        variant: "danger",
      });
    } finally {
      setSavingPin(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const amountBDT = Number(amountInput);
    const nextErrors: {
      amount?: string;
      accountRef?: string;
      withdrawPassword?: string;
    } = {};

    if (!Number.isFinite(amountBDT) || amountBDT < MIN_WITHDRAW_BDT) {
      nextErrors.amount = `ন্যূনতম উত্তোলন ${formatBDT(MIN_WITHDRAW_BDT, { decimals: 0 })}।`;
    } else if (amountBDT > balance.availableBDT) {
      nextErrors.amount = `উত্তোলনযোগ্য ব্যালেন্সের চেয়ে বেশি (${formatBDT(balance.availableBDT)})।`;
    }

    if (accountRef.trim().length < 4) {
      nextErrors.accountRef = `সঠিক ${method === "bkash" ? "bKash" : "Nagad"} রিসিভার নম্বর দিন।`;
    }

    if (withdrawPassword.trim().length < 4) {
      nextErrors.withdrawPassword = "আপনার উত্তোলন পাসওয়ার্ড লিখুন।";
    }

    setFieldErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await createWithdraw({
        amountBDT,
        method,
        accountRef: accountRef.trim(),
        withdrawPassword: withdrawPassword.trim(),
      });

      setBalance(res.balance);
      onSuccess?.();

      toast({
        title: "উত্তোলন রিকোয়েস্ট জমা হয়েছে",
        description: `${formatBDT(res.transaction.amountBDT)} (${method === "bkash" ? "bKash" : "Nagad"}) — Ref: ${res.transaction.reference}`,
        variant: "success",
      });

      setAmountInput("500");
      setAccountRef("");
      setWithdrawPasswordInput("");
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to submit withdrawal.";
      if (message.includes("WITHDRAW_PASSWORD_NOT_SET") && user) {
        setUser({ ...user, hasWithdrawPassword: false });
      }
      setSubmitError(message);
      toast({
        title: "উত্তোলন ব্যর্থ হয়েছে",
        description: message,
        variant: "danger",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const needsKycNotice =
    user?.kycStatus === "unverified" || user?.kycStatus === "pending";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        !hasWithdrawPassword
          ? "প্রথমে উত্তোলন পাসওয়ার্ড সেট করুন"
          : "উত্তোলন করুন (bKash / Nagad)"
      }
      description={
        !hasWithdrawPassword
          ? "আপনার অ্যাকাউন্টের নিরাপত্তার জন্য টাকা উত্তোলনের আগে একটি ৪-৬ সংখ্যার উত্তোলন পাসওয়ার্ড সেট করুন।"
          : "আপনার অ্যাভেইলেবল BDT ব্যালেন্স থেকে সরাসরি bKash বা Nagad-এ উত্তোলন রিকোয়েস্ট দিন।"
      }
      footer={
        !hasWithdrawPassword ? (
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onClose}
              disabled={savingPin}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="bn911-withdraw-pin-setup-form"
              variant="primary"
              size="md"
              disabled={savingPin}
            >
              {savingPin ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  সংরক্ষণ হচ্ছে...
                </>
              ) : (
                "পাসওয়ার্ড সেট করুন ও এগিয়ে যান"
              )}
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="bn911-withdraw-form"
              variant="primary"
              size="md"
              disabled={submitting || balance.availableBDT < MIN_WITHDRAW_BDT}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  সাবমিট হচ্ছে...
                </>
              ) : (
                "উত্তোলন রিকোয়েস্ট দিন"
              )}
            </Button>
          </div>
        )
      }
    >
      {!hasWithdrawPassword ? (
        <form
          id="bn911-withdraw-pin-setup-form"
          onSubmit={handleSetupPin}
          noValidate
          className="space-y-4"
        >
          <div className="flex items-start gap-3 rounded-card border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              প্রতিটি উত্তোলনের সময় এই পাসওয়ার্ডটি প্রয়োজন হবে। সহজে অনুমান করা যায় না এমন ৪-৬ সংখ্যার পিন বা পাসওয়ার্ড ব্যবহার করুন।
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setup-withdraw-pin"
              className="block text-xs font-semibold text-foreground"
            >
              নতুন উত্তোলন পাসওয়ার্ড
            </label>
            <div className="relative">
              <Input
                id="setup-withdraw-pin"
                type={showPin ? "text" : "password"}
                inputMode="numeric"
                autoComplete="new-password"
                placeholder="৪-৬ সংখ্যার পাসওয়ার্ড লিখুন"
                value={newPin}
                onChange={(e) => {
                  setNewPin(e.target.value);
                  setPinError(null);
                }}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPin ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setup-withdraw-pin-confirm"
              className="block text-xs font-semibold text-foreground"
            >
              পাসওয়ার্ড নিশ্চিত করুন
            </label>
            <Input
              id="setup-withdraw-pin-confirm"
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              autoComplete="new-password"
              placeholder="আবার একই পাসওয়ার্ড লিখুন"
              value={confirmPin}
              onChange={(e) => {
                setConfirmPin(e.target.value);
                setPinError(null);
              }}
            />
          </div>

          {pinError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-btn border border-danger/35 bg-danger/10 px-3 py-2.5 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{pinError}</span>
            </div>
          ) : null}
        </form>
      ) : (
        <form
          id="bn911-withdraw-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          {/* Available balance summary */}
          <div className="flex items-center justify-between gap-3 rounded-btn border border-border bg-secondary/70 px-3.5 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                উত্তোলনযোগ্য ব্যালেন্স
              </p>
              <p className="font-numeric mt-0.5 text-lg font-bold text-primary">
                {formatBDT(balance.availableBDT)}
              </p>
            </div>
            <p className="max-w-[170px] text-right text-[11px] leading-snug text-muted-foreground">
              বোনাস ({formatBDT(balance.bonusBDT, { decimals: 0 })}) ওয়েজারিং শেষ না হওয়া পর্যন্ত উত্তোলনযোগ্য নয়।
            </p>
          </div>

          {/* KYC notice */}
          {needsKycNotice ? (
            <div className="flex items-start gap-2.5 rounded-btn border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-foreground">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-gold"
                aria-hidden="true"
              />
              <span>
                KYC স্ট্যাটাস:{" "}
                <strong className="capitalize text-gold">{user?.kycStatus}</strong>।
                বড় অ্যামাউন্ট উত্তোলনের আগে ভেরিফিকেশন প্রয়োজন হতে পারে।
              </span>
            </div>
          ) : null}

          {/* Strictly bKash & Nagad Only */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              পেমেন্ট মেথড নির্বাচন করুন (bKash / Nagad)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMethod("bkash")}
                aria-pressed={method === "bkash"}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-btn border-2 px-3 py-3 text-sm font-bold transition-all",
                  method === "bkash"
                    ? "border-[#E2136E] bg-[#E2136E]/10 text-[#E2136E] shadow-sm"
                    : "border-border bg-card text-foreground hover:border-[#E2136E]/40"
                )}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E2136E] text-[11px] font-extrabold text-white">
                  b
                </span>
                <span>bKash</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod("nagad")}
                aria-pressed={method === "nagad"}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-btn border-2 px-3 py-3 text-sm font-bold transition-all",
                  method === "nagad"
                    ? "border-[#F6921E] bg-[#F6921E]/10 text-[#D97706] shadow-sm"
                    : "border-border bg-card text-foreground hover:border-[#F6921E]/40"
                )}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F6921E] text-[11px] font-extrabold text-white">
                  ন
                </span>
                <span>Nagad</span>
              </button>
            </div>
          </div>

          {/* Amount + Max button */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="withdraw-amount"
                className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                উত্তোলন অ্যামাউন্ট (BDT ৳)
              </label>
              <button
                type="button"
                onClick={handleSetMax}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Max ({formatBDT(Math.floor(balance.availableBDT), { decimals: 0 })})
              </button>
            </div>
            <div className="relative">
              <span
                aria-hidden="true"
                className="font-numeric pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-primary"
              >
                ৳
              </span>
              <Input
                id="withdraw-amount"
                type="number"
                inputMode="numeric"
                min={MIN_WITHDRAW_BDT}
                max={Math.floor(balance.availableBDT)}
                step={50}
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, amount: undefined }));
                }}
                error={Boolean(fieldErrors.amount)}
                className="font-numeric pl-8 font-semibold"
              />
            </div>
            {fieldErrors.amount ? (
              <p role="alert" className="text-xs text-danger">
                {fieldErrors.amount}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                ন্যূনতম উত্তোলন: {formatBDT(MIN_WITHDRAW_BDT, { decimals: 0 })}
              </p>
            )}
          </div>

          {/* Destination receiver number */}
          <div className="space-y-1.5">
            <label
              htmlFor="withdraw-ref"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              রিসিভার {method === "bkash" ? "bKash" : "Nagad"} নম্বর
            </label>
            <Input
              id="withdraw-ref"
              type="tel"
              placeholder={method === "bkash" ? "017XXXXXXXX" : "018XXXXXXXX"}
              value={accountRef}
              onChange={(e) => {
                setAccountRef(e.target.value);
                setFieldErrors((prev) => ({ ...prev, accountRef: undefined }));
              }}
              error={Boolean(fieldErrors.accountRef)}
            />
            {fieldErrors.accountRef ? (
              <p role="alert" className="text-xs text-danger">
                {fieldErrors.accountRef}
              </p>
            ) : null}
          </div>

          {/* Required Withdrawal Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="withdraw-password"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              <KeyRound className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              উত্তোলন পাসওয়ার্ড
            </label>
            <div className="relative">
              <Input
                id="withdraw-password"
                type={showWithdrawPw ? "text" : "password"}
                autoComplete="current-password"
                placeholder="আপনার উত্তোলন পাসওয়ার্ড লিখুন"
                value={withdrawPassword}
                onChange={(e) => {
                  setWithdrawPasswordInput(e.target.value);
                  setFieldErrors((prev) => ({
                    ...prev,
                    withdrawPassword: undefined,
                  }));
                  setSubmitError(null);
                }}
                error={Boolean(fieldErrors.withdrawPassword)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowWithdrawPw((prev) => !prev)}
                aria-label={showWithdrawPw ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showWithdrawPw ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.withdrawPassword ? (
              <p role="alert" className="text-xs text-danger">
                {fieldErrors.withdrawPassword}
              </p>
            ) : null}
          </div>

          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-btn border border-danger/35 bg-danger/10 px-3 py-2.5 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          ) : null}
        </form>
      )}
    </Modal>
  );
}
