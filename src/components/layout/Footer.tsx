import * as React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { Badge } from "@/components/ui/badge";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { COMPLIANCE_COPY } from "@/lib/mock-data";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card px-4 pb-24 pt-8 lg:px-8 lg:pb-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/" className="group flex items-center gap-2.5">
              <span className="bn-logo-glow flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-transform group-hover:scale-105">
                <AssetImage
                  src={CUSTOM_ASSETS.SITE_LOGO}
                  alt="BN911"
                  width={36}
                  height={36}
                  eager
                  className="h-full w-full object-cover"
                  fallback={
                    <span className="font-display text-xs font-black text-[#F5B82E]">
                      BN
                    </span>
                  }
                />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-foreground">
                BN<span className="text-primary">911</span>
              </span>
            </Link>
            <Badge variant="danger" className="font-numeric font-bold">
              ১৮+
            </Badge>
            <Badge variant="muted" className="gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              দায়িত্বশীল গেমিং
            </Badge>
          </div>

          <nav
            aria-label="ফুটার লিংক"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground"
          >
            <Link
              href="/responsible-gaming"
              className="transition-colors hover:text-foreground"
            >
              দায়িত্বশীল গেমিং
            </Link>
            <Link
              href="/support"
              className="transition-colors hover:text-foreground"
            >
              সাপোর্ট সেন্টার
            </Link>
            <Link
              href="/support#terms"
              className="transition-colors hover:text-foreground"
            >
              শর্তাবলী
            </Link>
            <Link
              href="/support#privacy"
              className="transition-colors hover:text-foreground"
            >
              গোপনীয়তা নীতি
            </Link>
          </nav>
        </div>

        <div className="space-y-2 border-t border-border/70 pt-5 text-xs leading-relaxed text-muted-foreground">
          <p>{COMPLIANCE_COPY.ageRestrictionNotice}</p>
          <p>{COMPLIANCE_COPY.licensePlaceholder}</p>
          <p className="text-muted-foreground/80">
            সিমলেস BDT ওয়ালেট: সকল ব্যালেন্স ও বাজি শুধুমাত্র বাংলাদেশি টাকায় (৳) পরিচালিত হয় এবং সরাসরি সার্ভার রেকর্ডের সাথে সিঙ্ক থাকে।
          </p>
        </div>
      </div>
    </footer>
  );
}
