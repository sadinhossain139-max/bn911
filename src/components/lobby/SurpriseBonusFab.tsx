"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gift, Sparkles, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export function SurpriseBonusFab() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  // Strictly hidden inside Responsible Gaming so safety pages remain 100% calm & promo-free
  if (pathname.startsWith("/responsible-gaming") || pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Surprise Bonus & Promotions"
        className="animate-bonus-glow fixed bottom-36 right-3 z-40 inline-flex items-center gap-2 rounded-full border border-amber-300 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 px-3.5 py-2 text-slate-950 shadow-lg transition-transform hover:scale-105 active:scale-95 lg:bottom-24 lg:right-6"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-amber-600 shadow-sm">
          <Gift className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="flex flex-col items-start leading-none">
          <span className="text-[11px] font-extrabold tracking-tight text-slate-950">
            বোনাস
          </span>
          <span className="text-[9px] font-bold uppercase tracking-wider text-amber-950/80">
            Surprise
          </span>
        </span>
        <Sparkles className="h-3.5 w-3.5 text-amber-950" aria-hidden="true" />
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="BN911 সারপ্রাইজ বোনাস ও রিওয়ার্ড"
        description="স্বচ্ছ শর্তাবলীসহ BDT ওয়েলকাম ম্যাচ, সাপ্তাহিক ক্যাশব্যাক এবং রেফারেল বোনাস।"
      >
        <div className="space-y-4">
          <div className="rounded-card border border-amber-200 bg-amber-50/70 p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn bg-amber-500 text-white">
                <Gift className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <p className="font-display text-sm font-bold text-foreground">
                  ১০০% ওয়েলকাম ডিপোজিট ম্যাচ (৳২৫,০০০ পর্যন্ত)
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  প্রথম bKash বা Nagad ডিপোজিটে স্বচ্ছ ১৫x ওয়েজারিংসহ বোনাস ক্লেইম করুন।
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-card border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn bg-primary text-white">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <p className="font-display text-sm font-bold text-foreground">
                  বন্ধুদের রেফার করুন — বোনাস অর্জন করুন
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  আপনার ইউনিক রেফারেল লিংক শেয়ার করুন এবং সক্রিয় বন্ধুদের অগ্রগতি রিয়েল-টাইমে দেখুন।
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <Link href="/promotions" onClick={() => setOpen(false)} className="flex-1">
              <Button variant="gold" size="md" className="w-full">
                সব প্রমোশন দেখুন
              </Button>
            </Link>
            <Link href="/referral" onClick={() => setOpen(false)} className="flex-1">
              <Button variant="primary" size="md" className="w-full">
                রেফারেল লিংক নিন
              </Button>
            </Link>
          </div>
        </div>
      </Modal>
    </>
  );
}
