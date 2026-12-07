import * as React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { COMPLIANCE_COPY } from "@/lib/mock-data";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card/70 px-4 pb-24 pt-8 lg:px-8 lg:pb-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-lg font-bold tracking-tight text-foreground">
              BN<span className="text-primary">911</span>
            </span>
            <Badge variant="danger" className="font-numeric font-bold">
              18+
            </Badge>
            <Badge variant="muted" className="gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
              Responsible Gaming
            </Badge>
          </div>

          <nav
            aria-label="Footer compliance links"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground"
          >
            <Link
              href="/responsible-gaming"
              className="transition-colors hover:text-foreground"
            >
              Responsible Gaming
            </Link>
            <Link
              href="/support"
              className="transition-colors hover:text-foreground"
            >
              Support Center
            </Link>
            <Link
              href="/support#terms"
              className="transition-colors hover:text-foreground"
            >
              Terms of Service
            </Link>
            <Link
              href="/support#privacy"
              className="transition-colors hover:text-foreground"
            >
              Privacy Policy
            </Link>
          </nav>
        </div>

        <div className="space-y-2 border-t border-border/70 pt-5 text-xs leading-relaxed text-muted-foreground">
          <p>{COMPLIANCE_COPY.ageRestrictionNotice}</p>
          <p>{COMPLIANCE_COPY.licensePlaceholder}</p>
          <p className="text-muted-foreground/80">
            Seamless BDT Wallet: All balances and wagers operate strictly in
            Bangladeshi Taka (৳) and synchronize against authoritative server
            records.
          </p>
        </div>
      </div>
    </footer>
  );
}
