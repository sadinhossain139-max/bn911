"use client";

import * as React from "react";
import { AlertCircle, Info, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import { createWithdraw } from "@/lib/api";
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

  const [method, setMethod] = React.useState<MfsMethod>("bkash");
  const [amountInput, setAmountInput] = React.useState<string>("500");
  const [accountRef, setAccountRef] = React.useState<string>("");
  const [fieldErrors, setFieldErrors] = React.useState<{
    amount?: string;
    accountRef?: string;
  }>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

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
      nextErrors.accountRef = `Enter a valid destination ${method === "bkash" ? "bKash" : "Nagad"} number.`;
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
        title: "উইথড্র রিকোয়েস্ট জমা হয়েছে",
        description: `${formatBDT(res.transaction.amountBDT)} (${method === "bkash" ? "bKash" : "Nagad"}) — Ref: ${res.transaction.reference}`,
        variant: "success",
      });

      setAmountInput("500");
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
      title="উইথড্র করুন (bKash / Nagad)"
      description="আপনার অ্যাভেইলেবল BDT ব্যালেন্স থেকে সরাসরি bKash বা Nagad-এ উইথড্র রিকোয়েস্ট দিন।"
      className="max-h-[90vh] overflow-y-auto scrollbar-thin"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Available balance summary */}
        <div className="flex items-center justify-between gap-3 rounded-btn border border-border bg-secondary/70 px-3.5 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Available to Withdraw
            </p>
            <p className="font-numeric mt-0.5 text-lg font-bold text-primary">
              {formatBDT(balance.availableBDT)}
            </p>
          </div>
          <p className="max-w-[180px] text-right text-[11px] leading-snug text-muted-foreground">
            Bonus ({formatBDT(balance.bonusBDT, { decimals: 0 })}) is
            non-withdrawable until wagering completes.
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
              KYC status is{" "}
              <strong className="capitalize text-gold">{user?.kycStatus}</strong>
              . Larger payouts may require completed identity verification prior
              to settlement.
            </span>
          </div>
        ) : null}

        {/* Strictly bKash & Nagad Only */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Payout Method (bKash / Nagad Only)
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
              className="font-numeric pl-8 font-semibold"
            />
          </div>
          {fieldErrors.amount ? (
            <p role="alert" className="text-xs text-danger">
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
            Destination {method === "bkash" ? "bKash" : "Nagad"} Number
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

        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-btn border border-danger/35 bg-danger/10 px-3 py-2.5 text-xs text-danger"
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
