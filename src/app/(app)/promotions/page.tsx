"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Download,
  Gift,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { claimPromotion, getPromotions } from "@/lib/api";
import type { Promotion } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

type PromoFilterTab = "all" | "app" | "new" | "hot";

const FILTER_TABS: Array<{ value: PromoFilterTab; label: string }> = [
  { value: "all", label: "All" },
  { value: "app", label: "APP Download" },
  { value: "new", label: "NEW" },
  { value: "hot", label: "HOT" },
];

interface PromoShowcaseItem {
  id: string;
  slug: string;
  title: string;
  headlineAmount: string;
  summary: string;
  imageUrl: string;
  tags: PromoFilterTab[];
  wageringRequirement: string;
  minDepositBDT: number;
  expiresAt: string;
  terms: string[];
  claimableSlug?: string;
  ctaHref?: string;
  ctaLabel?: string;
  opensAppDownload?: boolean;
}

const CURATED_PROMO_SHOWCASE: PromoShowcaseItem[] = [
  {
    id: "bn911-champions-showdown",
    slug: "champions-showdown",
    title: "BN911 Champions Showdown",
    headlineAmount: "গ্র্যান্ড প্রাইজ পুল ৳৫,০০,০০০",
    summary:
      "শীর্ষ ১০০ জন সক্রিয় BN911 মেম্বারের জন্য বিশেষ ফ্ল্যাগশিপ পুরস্কার ও ক্যাশ রিওয়ার্ড।",
    imageUrl: "/assets/promos/promo-champions.png",
    tags: ["hot", "new"],
    wageringRequirement: "1x",
    minDepositBDT: 500,
    expiresAt: "2026-12-31T23:59:59Z",
    terms: [
      "সকল স্লট, লাইভ ক্যাসিনো ও ক্র্যাশ গেমে বৈধ ওয়েজার লিডারবোর্ড পয়েন্টে যোগ হবে।",
      "মাস শেষে শীর্ষ ১০০ জন বিজয়ীর অ্যাকাউন্টে পুরস্কার অটোমেটিক ক্রেডিট করা হবে।",
      "অংশগ্রহণের জন্য ১৮+ বয়স ও সক্রিয় BN911 অ্যাকাউন্ট থাকতে হবে।",
    ],
    ctaHref: "/deposit",
    ctaLabel: "ডিপোজিট করে অংশ নিন",
  },
  {
    id: "bn911-daily-promo-code",
    slug: "daily-promo-code",
    title: "BN911 Promo Code & Reward Redemption",
    headlineAmount: "প্রতিদিন ফ্রি বোনাস কোড",
    summary:
      "প্রতিদিন রিওয়ার্ড হাব ও অফিসিয়াল চ্যানেল থেকে BN911 প্রমো কোড সংগ্রহ করে ইনস্ট্যান্ট BDT বোনাস রিডিম করুন।",
    imageUrl: "/assets/promos/promo-code.png",
    tags: ["hot", "new"],
    wageringRequirement: "3x",
    minDepositBDT: 100,
    expiresAt: "2027-03-31T23:59:59Z",
    terms: [
      "প্রতিদিন একবার রিওয়ার্ড হাব বা স্পিন হুইল থেকে নতুন প্রমো রিওয়ার্ড ক্লেইম করা যাবে।",
      "ন্যূনতম ৳১০০ সম্পন্ন ডিপোজিট থাকলে সকল ডেইলি বোনাস আনলক থাকবে।",
      "প্রতিটি বোনাসে মাত্র ৩x সহজ ওয়েজারিং শর্ত প্রযোজ্য।",
    ],
    ctaHref: "/rewards",
    ctaLabel: "রিওয়ার্ড হাবে যান",
  },
  {
    id: "bn911-welcome-100",
    slug: "welcome-100-bdt",
    title: "100% First Deposit Welcome Bonus",
    headlineAmount: "৳১০,০০০ পর্যন্ত ১০০% বোনাস",
    summary:
      "নতুন BN911 মেম্বারদের প্রথম bKash বা Nagad ডিপোজিটেই ১০০% ওয়েলকাম ম্যাচ বোনাস।",
    imageUrl: "/assets/promos/promo-welcome.png",
    tags: ["new", "hot"],
    wageringRequirement: "15x",
    minDepositBDT: 100,
    expiresAt: "2027-06-30T23:59:59Z",
    terms: [
      "শুধুমাত্র নতুন নিবন্ধিত BN911 অ্যাকাউন্টের প্রথম ডিপোজিটে প্রযোজ্য।",
      "ন্যূনতম ৳১০০ ডিপোজিট করলে সর্বোচ্চ ৳১০,০০০ পর্যন্ত ১০০% বোনাস পাবেন।",
      "ডিপোজিট পেজে বোনাস অপশন সিলেক্ট করে অথবা নিচের বাটনে ক্লিক করে অপ্ট-ইন করুন।",
    ],
    claimableSlug: "welcome-100-bdt",
    ctaHref: "/deposit",
    ctaLabel: "প্রথম ডিপোজিট করুন",
  },
  {
    id: "bn911-fast-pay-bonus",
    slug: "fast-pay-guarantee",
    title: "Delayed Deposit / Withdrawal Bonus",
    headlineAmount: "৳৯৯৯ পর্যন্ত ফাস্ট-পে গ্যারান্টি",
    summary:
      "bKash ও Nagad ডিপোজিট বা উত্তোলন নির্ধারিত সময়ের বেশি বিলম্বিত হলে বিশেষ BN911 ক্ষতিপূরণ বোনাস।",
    imageUrl: "/assets/promos/promo-fast-pay.png",
    tags: ["hot"],
    wageringRequirement: "1x",
    minDepositBDT: 100,
    expiresAt: "2027-06-30T23:59:59Z",
    terms: [
      "সঠিক TrxID ও অ্যাকাউন্ট নম্বরসহ জমা দেওয়া ডিপোজিট ১৫ মিনিটের বেশি বিলম্বিত হলে সাপোর্টে যোগাযোগ করুন।",
      "যাচাই শেষে যোগ্য লেনদেনে বোনাস সরাসরি মেইন ওয়ালেটে যুক্ত হবে।",
      "শুধুমাত্র bKash ও Nagad অফিসিয়াল চ্যানেলের জন্য প্রযোজ্য।",
    ],
    ctaHref: "/support",
    ctaLabel: "সাপোর্টে যোগাযোগ করুন",
  },
  {
    id: "bn911-app-download",
    slug: "app-download-999",
    title: "Download the BN911 App & Get Great Rewards",
    headlineAmount: "৳৯৯৯ পর্যন্ত অ্যাপ বোনাস",
    summary:
      "BN911 মোবাইল অ্যাপ ইনস্টল করে দ্রুত লোডিং, ওয়ান-ট্যাপ লগইন এবং এক্সক্লুসিভ অ্যাপ বোনাস আনলক করুন।",
    imageUrl: "/assets/promos/promo-app-download.png",
    tags: ["app", "hot"],
    wageringRequirement: "3x",
    minDepositBDT: 100,
    expiresAt: "2027-12-31T23:59:59Z",
    terms: [
      "BN911 Android APP বা Web-App হোম স্ক্রিনে ইনস্টল করুন।",
      "অ্যাপ থেকে লগইন করে প্রথম ৳১০০+ ডিপোজিট সম্পন্ন করলে রিওয়ার্ড হাবে বোনাস ক্লেইম করতে পারবেন।",
      "প্রতিটি ডিভাইস ও অ্যাকাউন্টে একবার এই অফারটি প্রযোজ্য।",
    ],
    opensAppDownload: true,
    ctaLabel: "অ্যাপ ডাউনলোড গাইড দেখুন",
  },
  {
    id: "bn911-turbo-smooth-gaming",
    slug: "turbo-smooth-gaming",
    title: "BN911 Turbo Access — Enjoy Smooth Gaming",
    headlineAmount: "জিরো ল্যাগ ফাস্ট গেমিং",
    summary:
      "বাংলাদেশের যেকোনো মোবাইল নেটওয়ার্কে নিরবচ্ছিন্ন ও দ্রুত গেমিং অভিজ্ঞতার জন্য BN911 Web-App ব্যবহার করুন।",
    imageUrl: "/assets/promos/promo-smooth-gaming.png",
    tags: ["app", "new"],
    wageringRequirement: "None",
    minDepositBDT: 0,
    expiresAt: "2027-12-31T23:59:59Z",
    terms: [
      "Chrome বা Safari থেকে 'Add to Home Screen' করে এক ক্লিকে BN911 চালু করুন।",
      "ফুল-স্ক্রিন গেম মোডে কোনোরকম ল্যাগ ছাড়াই স্লট, ক্র্যাশ ও লাইভ গেম খেলুন।",
    ],
    opensAppDownload: true,
    ctaLabel: "Web-App ইনস্টল করুন",
  },
  {
    id: "bn911-invite-800",
    slug: "invite-earn-800",
    title: "Invite 1 Friend and Earn up to ৳800",
    headlineAmount: "প্রতি রেফারে ৳৮০০ + ১% রিবেট",
    summary:
      "আপনার BN911 রেফারেল লিংক বা QR কোড শেয়ার করে বন্ধুদের আমন্ত্রণ জানান এবং আনলিমিটেড এজেন্সি কমিশন আয় করুন।",
    imageUrl: "/assets/promos/promo-refer.png",
    tags: ["hot"],
    wageringRequirement: "1x",
    minDepositBDT: 0,
    expiresAt: "2027-12-31T23:59:59Z",
    terms: [
      "আপনার রেফারেল লিংক দিয়ে বন্ধু রেজিস্ট্রেশন ও কোয়ালিফাইং ডিপোজিট করলে বোনাস যুক্ত হবে।",
      "এছাড়াও আপনার টিমের প্রতিটি বৈধ ওয়েজারের উপর দৈনিক কমিশন পাবেন।",
    ],
    ctaHref: "/referral",
    ctaLabel: "বন্ধুদের আমন্ত্রণ জানান",
  },
  {
    id: "bn911-vip-club",
    slug: "vip-weekly-cashback",
    title: "BN911 VIP Exclusive Cashback & Rebates",
    headlineAmount: "সাপ্তাহিক ১৫% পর্যন্ত ক্যাশব্যাক",
    summary:
      "VIP লেভেল আপগ্রেড করে দৈনিক ইনস্ট্যান্ট রিবেট, সাপ্তাহিক ক্যাশব্যাক এবং প্রায়োরিটি bKash/Nagad উত্তোলন উপভোগ করুন।",
    imageUrl: "/assets/promos/promo-vip.png",
    tags: ["hot", "new"],
    wageringRequirement: "1x",
    minDepositBDT: 0,
    expiresAt: "2027-12-31T23:59:59Z",
    terms: [
      "VIP1 থেকে Diamond পর্যন্ত প্রতিটি লেভেলে বর্ধিত রিবেট ও মাসিক বোনাস।",
      "দৈনিক রিবেট যেকোনো সময় Rebate পেজ থেকে এক ক্লিকে ক্লেইম করা যাবে।",
    ],
    ctaHref: "/vip",
    ctaLabel: "VIP সুবিধা দেখুন",
  },
];

const BACKEND_IMAGE_CYCLE = [
  "/assets/promos/promo-welcome.png",
  "/assets/promos/promo-code.png",
  "/assets/promos/promo-vip.png",
  "/assets/promos/promo-champions.png",
  "/assets/promos/promo-fast-pay.png",
];

function formatExpiryDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function PromotionsPage() {
  const selfExcludedUntil = useAppStore(
    (state) => state.rgSettings.selfExcludedUntil
  );
  const setAppDownloadModalOpen = useAppStore(
    (state) => state.setAppDownloadModalOpen
  );

  const [backendPromotions, setBackendPromotions] = React.useState<Promotion[]>(
    []
  );
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<PromoFilterTab>("all");
  const [claimedSlugs, setClaimedSlugs] = React.useState<string[]>([]);
  const [selectedPromo, setSelectedPromo] =
    React.useState<PromoShowcaseItem | null>(null);

  const isSelfExcluded = React.useMemo(() => {
    if (!selfExcludedUntil) return false;
    const ts = Date.parse(selfExcludedUntil);
    return Number.isFinite(ts) && ts > Date.now();
  }, [selfExcludedUntil]);

  React.useEffect(() => {
    let active = true;
    void getPromotions()
      .then((items) => {
        if (!active) return;
        setBackendPromotions(items);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Merge live backend promotions with our rich visual BN911 PNG showcase
  const showcaseItems = React.useMemo<PromoShowcaseItem[]>(() => {
    const bySlug = new Map<string, Promotion>();
    for (const p of backendPromotions) {
      bySlug.set(p.slug, p);
    }

    const merged: PromoShowcaseItem[] = CURATED_PROMO_SHOWCASE.map((item) => {
      const liveMatch = item.claimableSlug
        ? bySlug.get(item.claimableSlug)
        : bySlug.get(item.slug);
      if (!liveMatch) return item;
      bySlug.delete(liveMatch.slug);
      return {
        ...item,
        id: liveMatch.id,
        slug: liveMatch.slug,
        claimableSlug: liveMatch.slug,
        headlineAmount: liveMatch.headlineAmount || item.headlineAmount,
        wageringRequirement:
          liveMatch.wageringRequirement || item.wageringRequirement,
        minDepositBDT: liveMatch.minDepositBDT ?? item.minDepositBDT,
        expiresAt: liveMatch.expiresAt || item.expiresAt,
        terms: liveMatch.terms.length > 0 ? liveMatch.terms : item.terms,
      };
    });

    // Append any additional custom promotions created via Admin Panel
    let extraIdx = 0;
    bySlug.forEach((extra) => {
      const tags: PromoFilterTab[] =
        extra.category === "welcome"
          ? ["new", "hot"]
          : extra.category === "tournament"
            ? ["hot"]
            : ["new"];
      merged.push({
        id: extra.id,
        slug: extra.slug,
        title: extra.title,
        headlineAmount: extra.headlineAmount,
        summary: extra.summary,
        imageUrl:
          BACKEND_IMAGE_CYCLE[extraIdx % BACKEND_IMAGE_CYCLE.length],
        tags,
        wageringRequirement: extra.wageringRequirement,
        minDepositBDT: extra.minDepositBDT,
        expiresAt: extra.expiresAt,
        terms: extra.terms,
        claimableSlug: extra.slug,
      });
      extraIdx += 1;
    });

    return merged;
  }, [backendPromotions]);

  const filteredItems = React.useMemo(() => {
    if (activeTab === "all") return showcaseItems;
    return showcaseItems.filter((item) => item.tags.includes(activeTab));
  }, [showcaseItems, activeTab]);

  const handleClaim = async (item: PromoShowcaseItem) => {
    if (isSelfExcluded || !item.claimableSlug) return;
    if (claimedSlugs.includes(item.claimableSlug)) return;

    try {
      await claimPromotion(item.claimableSlug);
      setClaimedSlugs((prev) => [...prev, item.claimableSlug!]);
      toast({
        title: "প্রমোশন ক্লেইম সম্পন্ন হয়েছে",
        description: `${item.title} (${item.wageringRequirement}) আপনার অ্যাকাউন্টে চালু হয়েছে।`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "প্রমোশন ক্লেইম ব্যর্থ হয়েছে",
        description:
          err instanceof Error
            ? err.message
            : "অনুগ্রহ করে লগইন করে আবার চেষ্টা করুন।",
        variant: "danger",
      });
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-3.5 pb-6">
      {/* Bold Mint PROMOTION Heading */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <h1 className="font-display text-xl font-black uppercase tracking-wide text-[#2EE6B8] sm:text-2xl">
          PROMOTION
        </h1>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#126861] bg-[#042E2D] px-2.5 py-1 text-[11px] font-bold text-[#F5C451]">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          {showcaseItems.length} Active Offers
        </span>
      </div>

      {/* Self-exclusion calm notice */}
      {isSelfExcluded ? (
        <div className="rg-calm-theme flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2.5">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              সেল্ফ-এক্সক্লুশন চালু থাকা অবস্থায় প্রমোশন ক্লেইম বন্ধ রয়েছে।
            </span>
          </div>
          <Link
            href="/responsible-gaming"
            className="font-medium text-primary hover:underline"
          >
            দায়িত্বশীল গেমিং
          </Link>
        </div>
      ) : null}

      {/* Filter Pills: All | APP Download | NEW | HOT */}
      <div
        role="tablist"
        aria-label="Promotion categories"
        className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin"
      >
        {FILTER_TABS.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.value)}
              className={cn(
                "shrink-0 rounded-xl border px-4 py-2 text-xs font-extrabold transition-all sm:text-sm",
                isActive
                  ? "border-[#1B8A7E] bg-[#084C47] text-[#F5C451] shadow-md shadow-black/25"
                  : "border-[#0F5E59] bg-[#053533] text-[#D1ECE8] hover:border-[#2EE6B8]/50 hover:text-white"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Full-Bleed Promo Banner Cards Stack */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-[#126861] bg-[#042E2D]"
            >
              <Skeleton className="aspect-[16/8.2] w-full rounded-none bg-[#0A4B47]" />
              <div className="flex items-center justify-between p-3.5">
                <Skeleton className="h-5 w-48 bg-[#0A4B47]" />
                <Skeleton className="h-8 w-20 rounded-lg bg-[#0A4B47]" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={Gift}
          title="এই ক্যাটাগরিতে কোনো প্রমোশন নেই"
          description="সব BN911 বোনাস ও প্রমোশন দেখতে All ট্যাবে ফিরে যান।"
          actionLabel="All Promotions"
          onAction={() => setActiveTab("all")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="group overflow-hidden rounded-2xl border border-[#126861]/80 bg-[#042E2D] shadow-lg shadow-black/30 transition-transform hover:-translate-y-0.5"
            >
              {/* Full-Bleed Promo PNG Banner */}
              <button
                type="button"
                onClick={() => setSelectedPromo(item)}
                className="relative block w-full overflow-hidden bg-[#063634] text-left focus-visible:outline-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  className="aspect-[16/8.4] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </button>

              {/* Bottom Dark-Teal Strip with Title & Golden View Button */}
              <div className="flex items-center justify-between gap-3 bg-[#042E2D] px-3.5 py-2.5">
                <h2 className="min-w-0 flex-1 truncate text-[13.5px] font-bold text-white sm:text-sm">
                  {item.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedPromo(item)}
                  className="shrink-0 rounded-lg bg-gradient-to-b from-[#FFE066] via-[#F5C02E] to-[#E59E0B] px-5 py-1.5 text-xs font-extrabold text-[#1F2937] shadow-sm transition-transform hover:brightness-105 active:scale-95"
                >
                  view
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Promotion Detail & Claim Modal */}
      <Modal
        open={Boolean(selectedPromo)}
        onClose={() => setSelectedPromo(null)}
        title={selectedPromo?.title ?? "Promotion Details"}
        description={
          selectedPromo
            ? `${selectedPromo.headlineAmount} • Wagering: ${selectedPromo.wageringRequirement}`
            : undefined
        }
      >
        {selectedPromo ? (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedPromo.imageUrl}
                alt={selectedPromo.title}
                className="aspect-[16/8.4] w-full object-cover"
              />
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground">
              {selectedPromo.summary}
            </p>

            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Calendar
                  className="h-3.5 w-3.5 text-emerald-600"
                  aria-hidden="true"
                />
                Valid until{" "}
                <strong className="font-numeric text-slate-900">
                  {formatExpiryDate(selectedPromo.expiresAt)}
                </strong>
              </span>
              <span aria-hidden="true">•</span>
              <span>
                Min Deposit:{" "}
                <strong className="font-numeric text-slate-900">
                  {selectedPromo.minDepositBDT > 0
                    ? formatBDT(selectedPromo.minDepositBDT, { decimals: 0 })
                    : "None"}
                </strong>
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                নিয়মাবলী ও শর্তাবলী
              </h3>
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                {selectedPromo.terms.map((term, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600"
                    />
                    <span>{term}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
              <Button
                variant="outline"
                size="md"
                onClick={() => setSelectedPromo(null)}
              >
                Close
              </Button>

              {selectedPromo.opensAppDownload ? (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    setSelectedPromo(null);
                    setAppDownloadModalOpen(true);
                  }}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {selectedPromo.ctaLabel ?? "Download App"}
                </Button>
              ) : selectedPromo.claimableSlug ? (
                <Button
                  variant="primary"
                  size="md"
                  disabled={
                    isSelfExcluded ||
                    claimedSlugs.includes(selectedPromo.claimableSlug)
                  }
                  onClick={() => {
                    void handleClaim(selectedPromo);
                    setSelectedPromo(null);
                  }}
                >
                  {claimedSlugs.includes(selectedPromo.claimableSlug) ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Claimed
                    </>
                  ) : (
                    "Claim Bonus"
                  )}
                </Button>
              ) : selectedPromo.ctaHref ? (
                <Link
                  href={selectedPromo.ctaHref}
                  onClick={() => setSelectedPromo(null)}
                >
                  <Button variant="primary" size="md">
                    {selectedPromo.ctaLabel ?? "Open"}
                  </Button>
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
