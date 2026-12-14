"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { createDeposit, getPaymentChannels } from "@/lib/api";
import type { MfsMethod, PaymentChannel } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const QUICK_AMOUNTS = [200, 500, 1000, 2000, 5000];
const DEFAULT_MIN_DEPOSIT = 200;
const DEFAULT_MAX_DEPOSIT = 100000;

export interface DepositModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function DepositModal({ open, onClose, onSuccess }: DepositModalProps) {
  const setBalance = useAppStore((state) => state.setBalance);
  const rgSettings = useAppStore((state) => state.rgSettings);

  const [method, setMethod] = React.useState<MfsMethod>("bkash");
  const [channels, setChannels] = React.useState<PaymentChannel[]>([]);
  const [loadingChannels, setLoadingChannels] = React.useState(false);
  const [selectedChannelId, setSelectedChannelId] = React.useState<string>("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const [amountInput, setAmountInput] = React.useState<string>("500");
  const [senderAccount, setSenderAccount] = React.useState<string>("");
  const [trxId, setTrxId] = React.useState<string>("");
  const [fieldErrors, setFieldErrors] = React.useState<{
    amount?: string;
    senderAccount?: string;
    trxId?: string;
  }>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const isSelfExcluded = React.useMemo(() => {
    if (!rgSettings.selfExcludedUntil) return false;
    const ts = Date.parse(rgSettings.selfExcludedUntil);
    return Number.isFinite(ts) && ts > Date.now();
  }, [rgSettings.selfExcludedUntil]);

  // Fetch active Admin-managed bKash & Nagad channels whenever modal opens
  React.useEffect(() => {
    if (!open) {
      setFieldErrors({});
      setSubmitError(null);
      return;
    }

    let active = true;
    setLoadingChannels(true);
    void getPaymentChannels()
      .then((items) => {
        if (!active) return;
        setChannels(items);
      })
      .catch(() => {
        if (active) setChannels([]);
      })
      .finally(() => {
        if (active) setLoadingChannels(false);
      });

    return () => {
      active = false;
    };
  }, [open]);

  const methodChannels = React.useMemo(
    () => channels.filter((c) => c.method === method),
    [channels, method]
  );

  const activeChannel = React.useMemo(() => {
    if (methodChannels.length === 0) return null;
    return (
      methodChannels.find((c) => c.id === selectedChannelId) ?? methodChannels[0]
    );
  }, [methodChannels, selectedChannelId]);

  React.useEffect(() => {
    if (methodChannels.length > 0 && !methodChannels.some((c) => c.id === selectedChannelId)) {
      setSelectedChannelId(methodChannels[0].id);
    }
  }, [methodChannels, selectedChannelId]);

  const minDeposit = activeChannel?.minDepositBDT ?? DEFAULT_MIN_DEPOSIT;
  const maxDeposit = activeChannel?.maxDepositBDT ?? DEFAULT_MAX_DEPOSIT;

  const handleCopyNumber = async (channel: PaymentChannel) => {
    try {
      await navigator.clipboard.writeText(channel.accountNumber);
      setCopiedId(channel.id);
      toast({
        title: "নম্বর কপি হয়েছে",
        description: `${channel.label}: ${channel.accountNumber}`,
        variant: "success",
        durationMs: 2200,
      });
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast({
        title: "Copy failed",
        description: channel.accountNumber,
        variant: "info",
      });
    }
  };

  const resetForm = React.useCallback(() => {
    setAmountInput("500");
    setSenderAccount("");
    setTrxId("");
    setFieldErrors({});
    setSubmitError(null);
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSelfExcluded) return;

    const amountBDT = Number(amountInput);
    const nextErrors: {
      amount?: string;
      senderAccount?: string;
      trxId?: string;
    } = {};

    if (!Number.isFinite(amountBDT) || amountBDT < minDeposit) {
      nextErrors.amount = `Minimum deposit is ${formatBDT(minDeposit, { decimals: 0 })}.`;
    } else if (amountBDT > maxDeposit) {
      nextErrors.amount = `Maximum single deposit is ${formatBDT(maxDeposit, { decimals: 0 })}.`;
    }

    if (senderAccount.trim().length < 4) {
      nextErrors.senderAccount = `আপনার ${method === "bkash" ? "bKash" : "Nagad"} প্রেরক নম্বর দিন।`;
    }

    if (trxId.trim().length < 4) {
      nextErrors.trxId = "সঠিক Transaction ID (TrxID) দিন।";
    }

    setFieldErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await createDeposit({
        amountBDT,
        method,
        channelId: activeChannel?.id,
        senderAccount: senderAccount.trim(),
        accountRef: senderAccount.trim(),
        trxId: trxId.trim(),
      });

      setBalance(res.balance);
      onSuccess?.();

      toast({
        title: "ডিপোজিট রিকোয়েস্ট জমা হয়েছে",
        description:
          "আপনার ডিপোজিট রিকোয়েস্ট জমা হয়েছে। এডমিন যাচাই করে দ্রুত ব্যালেন্স যোগ করে দেবেন।",
        variant: "success",
        durationMs: 5000,
      });

      resetForm();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to submit deposit request.";
      setSubmitError(message);
      toast({
        title: "ডিপোজিট ব্যর্থ হয়েছে",
        description: message,
        variant: "danger",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ডিপোজিট করুন (bKash / Nagad)"
      description="নিচের অফিসিয়াল নম্বরে টাকা পাঠিয়ে আপনার নম্বর ও TrxID সাবমিট করুন।"
      footer={
        isSelfExcluded ? undefined : (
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
              form="bn911-deposit-form"
              variant="primary"
              size="md"
              disabled={submitting || !activeChannel}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  সাবমিট হচ্ছে...
                </>
              ) : (
                `ডিপোজিট সাবমিট (${formatBDT(Number(amountInput) || 0, { decimals: 0 })})`
              )}
            </Button>
          </div>
        )
      }
    >
      {isSelfExcluded ? (
        <div className="rg-calm-theme space-y-4 rounded-card border border-border bg-card p-5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-secondary text-primary">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="font-display text-base font-semibold text-foreground">
              Deposits Paused During Self-Exclusion
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Your account currently has an active self-exclusion period.
              Deposits cannot be submitted while this safeguard is enabled.
            </p>
          </div>
          <div className="flex justify-center gap-2 pt-1">
            <Link href="/responsible-gaming" onClick={onClose}>
              <Button variant="secondary" size="sm">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Responsible Gaming
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : (
        <form id="bn911-deposit-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Strictly bKash & Nagad Only */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              পেমেন্ট মেথড নির্বাচন করুন (BDT ৳)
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

          {/* Admin-managed receiving channel box */}
          {loadingChannels ? (
            <Skeleton className="h-28 w-full rounded-card" />
          ) : activeChannel ? (
            <div
              className={cn(
                "space-y-2.5 rounded-card border p-3.5",
                method === "bkash"
                  ? "border-[#E2136E]/30 bg-[#E2136E]/[0.04]"
                  : "border-[#F6921E]/35 bg-[#F6921E]/[0.05]"
              )}
            >
              {methodChannels.length > 1 ? (
                <div className="flex flex-wrap gap-1.5">
                  {methodChannels.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setSelectedChannelId(ch.id)}
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
                        activeChannel.id === ch.id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground"
                      )}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-foreground">
                      {activeChannel.label}
                    </span>
                    <Badge variant="muted" className="capitalize text-[10px]">
                      {activeChannel.accountType}
                    </Badge>
                  </div>
                  <p className="font-numeric mt-1 text-lg font-extrabold tracking-tight text-foreground">
                    {activeChannel.accountNumber}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleCopyNumber(activeChannel)}
                >
                  {copiedId === activeChannel.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-success" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Number
                    </>
                  )}
                </Button>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                {activeChannel.instructionBn}
              </p>
            </div>
          ) : (
            <div className="rounded-card border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              বর্তমানে সক্রিয় {method === "bkash" ? "bKash" : "Nagad"} নম্বর পাওয়া যায়নি। অনুগ্রহ করে অন্য মেথড বেছে নিন বা সাপোর্টে যোগাযোগ করুন।
            </div>
          )}

          {/* Quick Amount Presets + Custom Input */}
          <div className="space-y-2">
            <label
              htmlFor="deposit-amount"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              ডিপোজিট অ্যামাউন্ট (BDT ৳)
            </label>

            <div className="grid grid-cols-5 gap-1.5">
              {QUICK_AMOUNTS.map((preset) => {
                const active = Number(amountInput) === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setAmountInput(String(preset));
                      setFieldErrors((prev) => ({ ...prev, amount: undefined }));
                    }}
                    className={cn(
                      "font-numeric rounded-btn border py-1.5 text-xs font-bold transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-card text-foreground hover:border-primary/40"
                    )}
                  >
                    {formatBDT(preset, { decimals: 0 })}
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <span
                aria-hidden="true"
                className="font-numeric pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-primary"
              >
                ৳
              </span>
              <Input
                id="deposit-amount"
                type="number"
                inputMode="numeric"
                min={minDeposit}
                max={maxDeposit}
                step={50}
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, amount: undefined }));
                }}
                error={Boolean(fieldErrors.amount)}
                aria-describedby={
                  fieldErrors.amount ? "deposit-amount-error" : undefined
                }
                className="font-numeric pl-8 font-semibold"
              />
            </div>

            {fieldErrors.amount ? (
              <p
                id="deposit-amount-error"
                role="alert"
                className="text-xs text-danger"
              >
                {fieldErrors.amount}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                সীমা: {formatBDT(minDeposit, { decimals: 0 })} –{" "}
                {formatBDT(maxDeposit, { decimals: 0 })}
              </p>
            )}
          </div>

          {/* Sender Number */}
          <div className="space-y-1.5">
            <label
              htmlFor="deposit-sender"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              আপনার {method === "bkash" ? "bKash" : "Nagad"} নম্বর (Sender)
            </label>
            <Input
              id="deposit-sender"
              type="tel"
              placeholder={method === "bkash" ? "017XXXXXXXX" : "018XXXXXXXX"}
              value={senderAccount}
              onChange={(e) => {
                setSenderAccount(e.target.value);
                setFieldErrors((prev) => ({ ...prev, senderAccount: undefined }));
              }}
              error={Boolean(fieldErrors.senderAccount)}
            />
            {fieldErrors.senderAccount ? (
              <p role="alert" className="text-xs text-danger">
                {fieldErrors.senderAccount}
              </p>
            ) : null}
          </div>

          {/* Transaction ID (TrxID) */}
          <div className="space-y-1.5">
            <label
              htmlFor="deposit-trxid"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Transaction ID (TrxID)
            </label>
            <Input
              id="deposit-trxid"
              type="text"
              placeholder="উদাহরণ: BKA8X9K2M1"
              value={trxId}
              onChange={(e) => {
                setTrxId(e.target.value);
                setFieldErrors((prev) => ({ ...prev, trxId: undefined }));
              }}
              error={Boolean(fieldErrors.trxId)}
              className="font-numeric uppercase"
            />
            {fieldErrors.trxId ? (
              <p role="alert" className="text-xs text-danger">
                {fieldErrors.trxId}
              </p>
            ) : null}
          </div>

          {/* Responsible Gaming Daily Limit Awareness */}
          {rgSettings.dailyDepositLimitBDT !== null ? (
            <div className="flex items-start justify-between gap-3 rounded-btn border border-border bg-secondary/70 px-3 py-2.5 text-xs text-muted-foreground">
              <div className="flex items-start gap-2">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-600"
                  aria-hidden="true"
                />
                <span>
                  Active daily deposit limit:{" "}
                  <strong className="font-numeric text-foreground">
                    {formatBDT(rgSettings.dailyDepositLimitBDT, { decimals: 0 })}
                  </strong>
                </span>
              </div>
              <Link
                href="/responsible-gaming"
                onClick={onClose}
                className="shrink-0 font-medium text-primary hover:underline"
              >
                Adjust
              </Link>
            </div>
          ) : null}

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
