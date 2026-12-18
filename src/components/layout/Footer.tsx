import * as React from "react";
import Link from "next/link";
import { Building2, CheckCircle2, Lock, ShieldCheck } from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { Badge } from "@/components/ui/badge";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card px-4 pb-28 pt-8 lg:px-8 lg:pb-10">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Top Row: Brand + Trust Badges + Primary Links */}
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/" className="group flex items-center gap-2.5">
              <span className="bn-logo-glow flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-transform group-hover:scale-105">
                <AssetImage
                  src={CUSTOM_ASSETS.SITE_LOGO}
                  alt="BN911"
                  width={40}
                  height={40}
                  eager
                  className="h-full w-full object-cover"
                  fallback={
                    <span className="font-display text-xs font-black text-[#F5B82E]">
                      BN
                    </span>
                  }
                />
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-foreground">
                BN<span className="text-primary">911</span>
              </span>
            </Link>

            <Badge variant="danger" className="font-numeric px-2.5 py-1 text-xs font-bold">
              18+ Only
            </Badge>
            <Badge variant="muted" className="gap-1.5 px-2.5 py-1 text-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Responsible Gaming
            </Badge>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-semibold text-muted-foreground"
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
              24/7 Support
            </Link>
            <Link
              href="/support#terms"
              className="transition-colors hover:text-foreground"
            >
              Terms &amp; Conditions
            </Link>
            <Link
              href="/support#privacy"
              className="transition-colors hover:text-foreground"
            >
              Privacy Policy
            </Link>
          </nav>
        </div>

        {/* Security, Payment & Operator Trust Strip */}
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border/80 bg-elevated/40 p-4 sm:grid-cols-3">
          <div className="flex items-start gap-2.5">
            <Building2
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-xs leading-relaxed">
              <p className="font-bold text-foreground">Operating Company</p>
              <p className="text-muted-foreground">
                Operated by BN911 Entertainment Ltd. (Reg. No. BN-2026-09114).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-xs leading-relaxed">
              <p className="font-bold text-foreground">
                Licensing &amp; Fair Play
              </p>
              <p className="text-muted-foreground">
                Licensed Remote Gaming Compliance (Licence No. GL-8048/BN911)
                with independently audited RNG fairness.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Lock
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-xs leading-relaxed">
              <p className="font-bold text-foreground">
                Secure BDT (৳) Payments
              </p>
              <p className="text-muted-foreground">
                256-Bit SSL encrypted seamless wallet supporting official bKash
                &amp; Nagad settlements.
              </p>
            </div>
          </div>
        </div>

        {/* Clear Compliance & Copyright Bar */}
        <div className="flex flex-col justify-between gap-3 border-t border-border/70 pt-5 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:text-[13px]">
          <p>
            Gambling can be addictive — please play responsibly. Strictly 18+
            adults only. Need help? Contact{" "}
            <Link
              href="/support"
              className="font-semibold text-primary hover:underline"
            >
              support@bn911.com
            </Link>
            .
          </p>
          <p className="shrink-0 font-medium text-muted-foreground/90">
            © {new Date().getFullYear()} BN911 Entertainment Ltd. All rights
            reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
