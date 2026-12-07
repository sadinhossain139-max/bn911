"use client";

import * as React from "react";
import {
  AlertCircle,
  Building2,
  Coins,
  CreditCard,
  Info,
  Loader2,
  Smartphone,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import { createWithdraw } from "@/lib/api";
import type { PaymentMethod } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

interface WithdrawMethodMeta {
  value: PaymentMethod;
  label: string;
  refLabel: string;
  refPlaceholder: string;
}

const WITHDRAW_METHODS: WithdrawMethodMeta[] = [
  {
    value: "bkash",
    label: "bKash",
    refLabel: "Destination bKash Number",
    refPlaceholder: "017XXXXXXXX",
  },
  {
    value: "nagad",
    label: "Nagad",
    refLabel: "Destination Nagad Number",
    refPlaceholder: "018XXXXXXXX",
  },
  {
    value: "rocket",
    label: "Rocket",
    refLabel: "Destination Rocket Number",
    refPlaceholder: "019XXXXXXXX",
  },
  {
    value: "bank",
    label: "Bank Transfer",
    refLabel: "Bank Account Number & Branch",
    refPlaceholder: "Account # — Bank Name",
  },
  {
    value: "card",
    label: "Card",
    refLabel: "Card Reference / Holder",
    refPlaceholder: "Last 4 digits & holder name",
  },
  {
    value: "crypto",
    label: "Crypto",
    refLabel: "USDT TRC-20 Wallet Address",
    refPlaceholder: "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE",
  },
];

const MIN_WITHDRAW_BDT = 500;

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

  const [method, setMethod] = React.useState<PaymentMethod>("bkash");
  const [amountInput, setAmountInput] = React.useState<string>("1000");
  const [accountRef, setAccountRef] = React.useState<string>("");
  const [fieldErrors, setFieldErrors] = React.useState<{
    amount?: string;
    accountRef?: string;
  }>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const activeMeta =
    WITHDRAW_METHODS.find((m) => m.value === method) ?? WITHDRAW_METHODS[0];

  React.useEffect(() => {
    if (!open) {
      setFieldErrors({});
      setSubmitError(null);
    }
  }, [open]);

  const handleSetMax = () => {
    const maxVal = Math.floor(balance.availableBDT);
    setAmountInput(String(maxVal));
    setFieldErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const amountBDT = Number(amountInput);
    const nextErrors: { amount?: string; accountRef?: string } = {};

    if (!Number.isFinite(amountBDT) || amountBDT < MIN_WITHDRAW_BDT) {
      nextErrors.amount = `Minimum withdrawal is ${formatBDT(MIN_WITHDRAW_BDT, { decimals: 0 })}.`;
    } else if (amountBDT > balance.availableBDT) {
      nextErrors.amount = `Exceeds available withdrawable balance (${formatBDT(balance.availableBDT)}).`;
    }

    if (accountRef.trim().length < 4) {
      nextErrors.accountRef = `Enter a valid ${activeMeta.refLabel.toLowerCase()}.`;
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
      });

      setBalance(res.balance);
      onSuccess?.();

      toast({
        title: "Withdrawal requested",
        description: `${formatBDT(res.transaction.amountBDT)} queued via ${activeMeta.label} (Ref: ${res.transaction.reference}).`,
        variant: "success",
      });

      setAmountInput("1000");
      setAccountRef("");
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to submit withdrawal.";
      setSubmitError(message);
      toast({
        title: "Withdrawal failed",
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
      title="Withdraw BDT (৳)"
      description="Request a payout from your available BN911 cash balance."
      className="max-h-[90vh] overflow-y-auto scrollbar-thin"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Available balance summary */}
        <div className="flex items-center justify-between gap-3 rounded-btn border border-border bg-card px-3.5 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Available to Withdraw
            </p>
            <p className="font-numeric mt-0.5 text-lg font-bold text-primary">
              {formatBDT(balance.availableBDT)}
            </p>
          </div>
          <p className="max-w-[180px] text-right text-[11px] leading-snug text-muted-foreground">
            Bonus balance ({formatBDT(balance.bonusBDT, { decimals: 0 })}) is
            non-withdrawable until wagering completes.
          </p>
        </div>

        {/* KYC notice */}
        {needsKycNotice ? (
          <div className="flex items-start gap-2.5 rounded-btn border border-gold/35 bg-gold/10 px-3 py-2.5 text-xs text-foreground">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-gold"
              aria-hidden="true"
            />
            <span>
              KYC status is{" "}
              <strong className="capitalize text-gold">{user?.kycStatus}</strong>
              . Larger payouts may require completed identity verification prior
              to final settlement.
            </span>
          </div>
        ) : null}

        {/* Method selector */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Payout Method
          </p>
          <div className="grid grid-cols-3 gap-2">
            {WITHDRAW_METHODS.map((item) => {
              const active = method === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setMethod(item.value)}
                  aria-pressed={active}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-btn border px-2.5 py-2 text-xs font-semibold transition-colors",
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

        {/* Amount + Max button */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="withdraw-amount"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Withdrawal Amount (BDT ৳)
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
              aria-describedby={
                fieldErrors.amount ? "withdraw-amount-error" : undefined
              }
              className="font-numeric pl-8 font-semibold"
            />
          </div>
          {fieldErrors.amount ? (
            <p
              id="withdraw-amount-error"
              role="alert"
              className="text-xs text-danger"
            >
              {fieldErrors.amount}
            </p>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              Minimum withdrawal: {formatBDT(MIN_WITHDRAW_BDT, { decimals: 0 })}
            </p>
          )}
        </div>

        {/* Destination reference */}
        <div className="space-y-1.5">
          <label
            htmlFor="withdraw-ref"
            className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            {activeMeta.refLabel}
          </label>
          <Input
            id="withdraw-ref"
            type="text"
            placeholder={activeMeta.refPlaceholder}
            value={accountRef}
            onChange={(e) => {
              setAccountRef(e.target.value);
              setFieldErrors((prev) => ({ ...prev, accountRef: undefined }));
            }}
            error={Boolean(fieldErrors.accountRef)}
            aria-describedby={
              fieldErrors.accountRef ? "withdraw-ref-error" : undefined
            }
          />
          {fieldErrors.accountRef ? (
            <p
              id="withdraw-ref-error"
              role="alert"
              className="text-xs text-danger"
            >
              {fieldErrors.accountRef}
            </p>
          ) : null}
        </div>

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
            disabled={submitting || balance.availableBDT < MIN_WITHDRAW_BDT}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Submitting...
              </>
            ) : (
              "Request Withdrawal"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
