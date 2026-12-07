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
    <div className="inline-flex h-10 items-center rounded-btn border border-border bg-elevated/90 pl-3 pr-1.5 transition-colors hover:border-primary/40">
      <Link
        href="/wallet"
        className="flex items-center gap-2 pr-2 text-sm font-semibold text-foreground transition-colors hover:text-primary"
        aria-label="Open BDT Wallet"
      >
        <Wallet className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="font-numeric tracking-tight">
          {hideBalance ? "৳ ••••••" : formatBDT(availableBDT)}
        </span>
      </Link>

      <button
        type="button"
        onClick={toggleHideBalance}
        aria-label={hideBalance ? "Show BDT balance" : "Hide BDT balance"}
        aria-pressed={hideBalance}
        title={hideBalance ? "Show balance" : "Hide balance"}
        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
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
