"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  Coins,
  CreditCard,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import { createDeposit } from "@/lib/api";
import type { PaymentMethod } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

interface PaymentMethodMeta {
  value: PaymentMethod;
  label: string;
  group: "mfs" | "other";
  refLabel: string;
  refPlaceholder: string;
  hint: string;
}

const PAYMENT_METHODS: PaymentMethodMeta[] = [
  {
    value: "bkash",
    label: "bKash",
    group: "mfs",
    refLabel: "bKash Wallet Number",
    refPlaceholder: "017XXXXXXXX",
    hint: "Instant BDT mobile wallet deposit",
  },
  {
    value: "nagad",
    label: "Nagad",
    group: "mfs",
    refLabel: "Nagad Wallet Number",
    refPlaceholder: "018XXXXXXXX",
    hint: "Instant BDT mobile wallet deposit",
  },
  {
    value: "rocket",
    label: "Rocket",
    group: "mfs",
    refLabel: "Rocket Account Number",
    refPlaceholder: "019XXXXXXXX",
    hint: "Instant BDT mobile wallet deposit",
  },
  {
    value: "bank",
    label: "Bank Transfer",
    group: "other",
    refLabel: "Bank Account / Reference",
    refPlaceholder: "DBBL / City Bank Ref #",
    hint: "Local Bangladesh bank transfer",
  },
  {
    value: "card",
    label: "Card",
    group: "other",
    refLabel: "Card Last 4 / Holder Name",
    refPlaceholder: "4242 — Rafiqul Islam",
    hint: "Visa / Mastercard (settled in BDT)",
  },
  {
    value: "crypto",
    label: "Crypto (USDT → BDT)",
    group: "other",
    refLabel: "TRC-20 / BEP-20 Tx Reference",
    refPlaceholder: "TX9a8f...31c2",
    hint: "Auto-converted to BDT at credit",
  },
];

const QUICK_AMOUNTS = [500, 1000, 2500, 5000, 10000];
const MIN_DEPOSIT_BDT = 200;
const MAX_DEPOSIT_BDT = 100000;

function MethodIcon({ method }: { method: PaymentMethod }) {
  switch (method) {
    case "bkash":
    case "nagad":
    case "rocket":
      return <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "bank":
      return <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "card":
      return <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "crypto":
      return <Coins className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

export interface DepositModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function DepositModal({ open, onClose, onSuccess }: DepositModalProps) {
  const setBalance = useAppStore((state) => state.setBalance);
  const rgSettings = useAppStore((state) => state.rgSettings);

  const [method, setMethod] = React.useState<PaymentMethod>("bkash");
  const [amountInput, setAmountInput] = React.useState<string>("1000");
  const [accountRef, setAccountRef] = React.useState<string>("");
  const [fieldErrors, setFieldErrors] = React.useState<{
    amount?: string;
    accountRef?: string;
  }>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const isSelfExcluded = React.useMemo(() => {
    if (!rgSettings.selfExcludedUntil) return false;
    const ts = Date.parse(rgSettings.selfExcludedUntil);
    return Number.isFinite(ts) && ts > Date.now();
  }, [rgSettings.selfExcludedUntil]);

  const activeMeta =
    PAYMENT_METHODS.find((m) => m.value === method) ?? PAYMENT_METHODS[0];
  const mfsMethods = PAYMENT_METHODS.filter((m) => m.group === "mfs");
  const otherMethods = PAYMENT_METHODS.filter((m) => m.group === "other");

  const resetForm = React.useCallback(() => {
    setAmountInput("1000");
    setAccountRef("");
    setFieldErrors({});
    setSubmitError(null);
  }, []);

  React.useEffect(() => {
    if (!open) {
      setFieldErrors({});
      setSubmitError(null);
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSelfExcluded) return;

    const amountBDT = Number(amountInput);
    const nextErrors: { amount?: string; accountRef?: string } = {};

    if (!Number.isFinite(amountBDT) || amountBDT < MIN_DEPOSIT_BDT) {
      nextErrors.amount = `Minimum deposit is ${formatBDT(MIN_DEPOSIT_BDT, { decimals: 0 })}.`;
    } else if (amountBDT > MAX_DEPOSIT_BDT) {
      nextErrors.amount = `Maximum single deposit is ${formatBDT(MAX_DEPOSIT_BDT, { decimals: 0 })}.`;
    }

    if (accountRef.trim().length < 4) {
      nextErrors.accountRef = `Enter a valid ${activeMeta.refLabel.toLowerCase()}.`;
    }

    setFieldErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      // Production note: this initiates a backend payment intent and updates
      // the PostgreSQL ledger + Redis balance cache via verified server webhook.
      const res = await createDeposit({
        amountBDT,
        method,
        accountRef: accountRef.trim(),
      });

      setBalance(res.balance);
      onSuccess?.();

      toast({
        title: "Deposit confirmed",
        description: `${formatBDT(res.transaction.amountBDT)} credited via ${activeMeta.label} (Ref: ${res.transaction.reference}).`,
        variant: "success",
      });

      resetForm();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to process deposit.";
      setSubmitError(message);
      toast({
        title: "Deposit could not be completed",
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
      title="Deposit BDT (৳)"
      description="Add funds to your single-currency BN911 seamless wallet."
      className="max-h-[90vh] overflow-y-auto scrollbar-thin"
    >
      {isSelfExcluded ? (
        <div className="rg-calm-theme space-y-4 rounded-card border border-border bg-card p-5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-elevated text-primary">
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
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Mobile Banking (Bangladesh MFS) */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Mobile Banking (BDT Instant)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {mfsMethods.map((item) => {
                const active = method === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setMethod(item.value)}
                    aria-pressed={active}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-btn border px-3 py-2.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-primary bg-primary/15 text-primary shadow-sm shadow-primary/15"
                        : "border-border bg-card text-foreground hover:border-primary/40"
                    )}
                  >
                    <MethodIcon method={item.value} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Traditional & Digital */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Bank, Card & Digital
            </p>
            <div className="grid grid-cols-3 gap-2">
              {otherMethods.map((item) => {
                const active = method === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setMethod(item.value)}
                    aria-pressed={active}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1 rounded-btn border px-2 py-2 text-center text-[11px] font-semibold transition-colors sm:flex-row sm:gap-1.5 sm:text-xs",
                      active
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    )}
                  >
                    <MethodIcon method={item.value} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Amount Presets + Custom Input */}
          <div className="space-y-2">
            <label
              htmlFor="deposit-amount"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Deposit Amount (BDT ৳)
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
                      "font-numeric rounded-btn border py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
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
                min={MIN_DEPOSIT_BDT}
                max={MAX_DEPOSIT_BDT}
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
                Limits per transaction: {formatBDT(MIN_DEPOSIT_BDT, { decimals: 0 })}{" "}
                – {formatBDT(MAX_DEPOSIT_BDT, { decimals: 0 })} • {activeMeta.hint}
              </p>
            )}
          </div>

          {/* Dynamic Method Reference Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="deposit-ref"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              {activeMeta.refLabel}
            </label>
            <Input
              id="deposit-ref"
              type="text"
              placeholder={activeMeta.refPlaceholder}
              value={accountRef}
              onChange={(e) => {
                setAccountRef(e.target.value);
                setFieldErrors((prev) => ({ ...prev, accountRef: undefined }));
              }}
              error={Boolean(fieldErrors.accountRef)}
              aria-describedby={
                fieldErrors.accountRef ? "deposit-ref-error" : undefined
              }
            />
            {fieldErrors.accountRef ? (
              <p
                id="deposit-ref-error"
                role="alert"
                className="text-xs text-danger"
              >
                {fieldErrors.accountRef}
              </p>
            ) : null}
          </div>

          {/* Responsible Gaming Daily Limit Awareness */}
          {rgSettings.dailyDepositLimitBDT !== null ? (
            <div className="flex items-start justify-between gap-3 rounded-btn border border-border bg-card/80 px-3 py-2.5 text-xs text-muted-foreground">
              <div className="flex items-start gap-2">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-400"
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

          {/* Server-side validation error banner */}
          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-btn border border-danger/40 bg-danger/10 px-3 py-2.5 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-1">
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
              variant="primary"
              size="md"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Processing...
                </>
              ) : (
                `Confirm Deposit (${formatBDT(Number(amountInput) || 0, { decimals: 0 })})`
              )}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
