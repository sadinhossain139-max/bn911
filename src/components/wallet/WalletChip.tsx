"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, EyeOff, Wallet } from "lucide-react";

import { formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export function WalletChip() {
  const availableBDT = useAppStore((state) => state.balance.availableBDT);
  const hideBalance = useAppStore((state) => state.hideBalance);
  const toggleHideBalance = useAppStore((state) => state.toggleHideBalance);

  return (
    <div className="inline-flex h-8 max-w-full items-center rounded-btn border border-border bg-elevated/90 pl-2 pr-1 transition-colors hover:border-primary/40 sm:h-10 sm:pl-3 sm:pr-1.5">
      <Link
        href="/wallet"
        className="flex items-center gap-1.5 pr-1 text-xs font-semibold text-foreground transition-colors hover:text-primary sm:gap-2 sm:pr-2 sm:text-sm"
        aria-label="Open BDT Wallet"
      >
        <Wallet className="h-3.5 w-3.5 shrink-0 text-primary sm:h-4 sm:w-4" aria-hidden="true" />
        <span className="font-numeric whitespace-nowrap tracking-tight">
          {hideBalance ? "৳ •••••" : formatBDT(availableBDT)}
        </span>
      </Link>

      <button
        type="button"
        onClick={toggleHideBalance}
        aria-label={hideBalance ? "Show BDT balance" : "Hide BDT balance"}
        aria-pressed={hideBalance}
        title={hideBalance ? "Show balance" : "Hide balance"}
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground sm:h-7 sm:w-7"
      >
        {hideBalance ? (
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
