"use client";

import * as React from "react";
import Link from "next/link";
import {
  Award,
  Check,
  Coins,
  Copy,
  Download,
  Facebook,
  HelpCircle,
  Mail,
  MessageCircle,
  Send,
  Share2,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";

import { EmptyInboxState } from "@/components/common/EmptyInboxState";
import { QrCodeSvg } from "@/components/common/QrCodeSvg";
import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { IS_LIVE_API, getMyReferral } from "@/lib/api";
import type { ReferralSummary } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

type InviteTab = "overview" | "rewards" | "earnings" | "records" | "invited";

const INVITE_TABS: Array<{ key: InviteTab; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "rewards", label: "Rewards" },
  { key: "earnings", label: "Earnings" },
  { key: "records", label: "Records" },
  { key: "invited", label: "Invited" },
];

export default function ReferralPage() {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const authHydrating = useAppStore((s) => s.authHydrating);

  const [tab, setTab] = React.useState<InviteTab>("overview");
  const [summary, setSummary] = React.useState<ReferralSummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [calcInvites, setCalcInvites] = React.useState(1);

  const qrSvgRef = React.useRef<SVGSVGElement>(null);

  React.useEffect(() => {
    if (IS_LIVE_API && authHydrating) return;
    if (IS_LIVE_API && !isAuthenticated) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    void getMyReferral()
      .then((res) => {
        if (active) setSummary(res);
      })
      .catch(() => {
        if (active) setSummary(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authHydrating, isAuthenticated]);

  const inviteUrl = summary?.referralLink ?? "https://bn911.com/auth/register";
  const shareText = summary
    ? `BN911-এ যোগ দিন আমার ইনভাইট কোড (${summary.referralCode}) দিয়ে! ${summary.referralLink}`
    : "";

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLink(true);
      toast({
        title: "ইনভাইট লিংক কপি হয়েছে!",
        description: text,
        variant: "success",
      });
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast({ title: "Copy failed", description: text, variant: "info" });
    }
  };

  const handleSaveQr = () => {
    const svg = qrSvgRef.current;
    if (!svg) return;
    try {
      const serializer = new XMLSerializer();
      const source = serializer.serializeToString(svg);
      const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bn911-invite-${summary?.referralCode ?? "qr"}.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "QR কোড ডাউনলোড হয়েছে!", variant: "success" });
    } catch {
      void handleCopy(inviteUrl);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "BN911 Invite Friends",
          text: shareText,
          url: inviteUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    void handleCopy(inviteUrl);
  };

  if (IS_LIVE_API && !authHydrating && !isAuthenticated) {
    return (
      <div className="min-h-[100dvh] bg-[#F5F7FA] text-slate-900">
        <SubpageHeader title="Invite Friends" backHref="/" />
        <div className="mx-auto max-w-md p-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <Users className="mx-auto mb-3 h-10 w-10 text-[#0B4F4C]" />
            <h2 className="text-lg font-extrabold text-slate-900">
              রেফার ও আয় ড্যাশবোর্ড
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              আপনার ব্যক্তিগত QR কোড, ইনভাইট লিংক এবং কমিশন দেখতে লগইন করুন।
            </p>
            <div className="mt-5 flex gap-2.5">
              <Link
                href="/auth/login"
                className="flex-1 rounded-xl bg-[#0B4F4C] py-2.5 text-center text-sm font-bold text-[#F5B82E]"
              >
                Login
              </Link>
              <Link
                href="/auth/register"
                className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-center text-sm font-bold text-slate-800"
              >
                Register
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const agencyTiers = summary?.agencyTiers ?? [];
  const leaderboard = summary?.leaderboard ?? [];
  const firstPlace = leaderboard.find((l) => l.rank === 1);
  const secondPlace = leaderboard.find((l) => l.rank === 2);
  const thirdPlace = leaderboard.find((l) => l.rank === 3);

  return (
    <div className="min-h-[100dvh] bg-[#F5F7FA] pb-24 text-slate-900">
      <SubpageHeader title="Invite Friends" backHref="/" />

      {/* 5 Horizontal Tabs */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-around overflow-x-auto px-2">
          {INVITE_TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={cn(
                  "relative shrink-0 px-3 py-3 text-xs font-bold transition-colors sm:text-sm",
                  active ? "text-[#2D8CF0]" : "text-slate-700 hover:text-slate-900"
                )}
              >
                {t.label}
                {active ? (
                  <span className="absolute inset-x-1 bottom-0 h-[2.5px] rounded-t-full bg-[#2D8CF0]" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-4 p-3 sm:p-4">
        {loading || !summary ? (
          <div className="space-y-3">
            <Skeleton className="h-36 w-full rounded-2xl" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
        ) : tab === "overview" ? (
          <>
            {/* 1. Share with your friends QR Card */}
            <section className="rounded-2xl bg-white p-3.5 shadow-sm">
              <h2 className="mb-2.5 text-xs font-extrabold text-[#4338CA]">
                Share with your friends
              </h2>

              <div className="flex items-start gap-3">
                <div className="flex shrink-0 flex-col items-center">
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-white p-1">
                    <QrCodeSvg value={inviteUrl} size={96} svgRef={qrSvgRef} />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveQr}
                    className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-[#4338CA] px-2.5 py-1 text-[10px] font-bold text-white shadow-sm hover:brightness-110"
                  >
                    <Download className="h-3 w-3" aria-hidden="true" />
                    Save invite code
                  </button>
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex items-center justify-between gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                    <span className="truncate text-[11px] font-medium text-slate-700">
                      {summary.referralLink}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(summary.referralLink)}
                      aria-label="Copy invite link"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3730A3] text-white shadow-sm"
                    >
                      {copiedLink ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {/* 7 Social Share Icons */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(inviteUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on Facebook"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#2563EB] text-white"
                    >
                      <Facebook className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <a
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on X"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-xs font-black text-white"
                    >
                      𝕏
                    </a>
                    <a
                      href={`https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent(shareText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on Telegram"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#0EA5E9] text-white"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on WhatsApp"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#22C55E] text-white"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <a
                      href={`sms:?body=${encodeURIComponent(shareText)}`}
                      aria-label="Share via SMS"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#4ADE80] text-white"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleNativeShare()}
                      aria-label="More share options"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#16A34A] text-white"
                    >
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopy(summary.referralCode)}
                      aria-label="Copy referral code"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-xs font-black text-white"
                    >
                      @
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. 2x2 Gradient Stat Cards */}
            <section className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-gradient-to-r from-[#5AB9FA] to-[#4D95FF] px-3 py-3 text-center text-white shadow-sm">
                <p className="text-[11px] font-medium opacity-95">Today&apos;s Income</p>
                <p className="font-numeric mt-0.5 text-lg font-extrabold">
                  ৳ {(summary.todayIncomeBDT ?? 0).toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl bg-gradient-to-r from-[#C084FC] to-[#818CF8] px-3 py-3 text-center text-white shadow-sm">
                <p className="text-[11px] font-medium opacity-95">Yesterday&apos;s Income</p>
                <p className="font-numeric mt-0.5 text-lg font-extrabold">
                  ৳ {(summary.yesterdayIncomeBDT ?? 0).toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl bg-gradient-to-r from-[#C084FC] to-[#9381FF] px-3 py-3 text-center text-white shadow-sm">
                <p className="text-[11px] font-medium opacity-95">Registers</p>
                <p className="font-numeric mt-0.5 text-lg font-extrabold">
                  {summary.totalReferredCount}
                </p>
              </div>
              <div className="rounded-xl bg-gradient-to-r from-[#7DD3FC] to-[#60A5FA] px-3 py-3 text-center text-white shadow-sm">
                <p className="text-[11px] font-medium opacity-95">Valid Referral</p>
                <p className="font-numeric mt-0.5 text-lg font-extrabold">
                  {summary.activeReferredCount}
                </p>
              </div>
            </section>

            {/* 3. Estimated Revenue Trophy Banner */}
            <section className="rounded-2xl bg-gradient-to-br from-[#60A5FA] via-[#4F74E3] to-[#4338CA] p-4 text-white shadow-md">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-white/15 ring-2 ring-[#FACC15]/60">
                  <Trophy className="h-11 w-11 text-[#FACC15]" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-2xl font-extrabold leading-tight">
                    Estimated revenue
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="font-numeric text-2xl font-black text-[#FACC15]">
                      ৳ {(summary.estimatedRevenueBDT ?? 1000).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab("rewards")}
                      aria-label="View commission rules"
                      className="text-white/80 hover:text-white"
                    >
                      <HelpCircle className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-center text-[11px] font-medium text-white/90">
                New heights on the revenue curve for the next quarter
              </p>
            </section>

            <h3 className="py-1 text-center font-display text-base font-extrabold text-slate-900">
              Invite 1 person and earn 800
            </h3>

            {/* 4. AGENCY RECOMMENDATION AWARD Table */}
            <section className="space-y-2 rounded-2xl bg-white p-3.5 shadow-sm">
              <h3 className="border-b border-[#E5C185] pb-1.5 text-center font-display text-base font-extrabold uppercase tracking-wide text-[#DFB985]">
                AGENCY RECOMMENDATION AWARD
              </h3>

              <div className="overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-center text-xs">
                  <thead>
                    <tr className="bg-[#0B3B8C] text-white">
                      <th className="border-r border-white/20 px-2 py-2 font-bold">
                        VIP Level
                      </th>
                      <th className="border-r border-white/20 px-2 py-2 font-bold">
                        Referral Bonus/Person (BDT)
                      </th>
                      <th className="px-2 py-2 font-bold">Requirements (BDT)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white text-slate-800">
                    {agencyTiers.map((tier) => (
                      <tr key={tier.vipLevel}>
                        <td className="border-r border-slate-200 px-2 py-2.5 font-semibold">
                          {tier.vipLevel}
                        </td>
                        <td className="border-r border-slate-200 px-2 py-2.5 font-semibold">
                          {tier.bonusLabel}
                        </td>
                        <td className="px-2 py-2.5 text-[11px] font-medium leading-snug">
                          {tier.requirementsLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-0.5 pt-1 text-center text-[11px] italic text-[#D9A76A]">
                <p>* Rewards automatically credited before 12:00 next day</p>
                <p>
                  * Unlock the Golden Egg for an extra random bonus up to ৳333!
                </p>
              </div>
            </section>

            {/* 5. Leaderboard + Who received the rewards */}
            <section className="space-y-3">
              <h3 className="text-center font-display text-lg font-extrabold text-[#1E1B4B]">
                Leaderboard
              </h3>

              <div className="rounded-2xl bg-gradient-to-b from-[#38BDF8] via-[#4F6AF0] to-[#7C3AED] p-4 text-white shadow-md">
                <div className="grid grid-cols-3 items-end gap-2 pb-4 pt-2 text-center">
                  {/* 2nd Place */}
                  <div className="flex flex-col items-center">
                    <span className="mb-1 text-xs font-black text-slate-100">
                      2nd
                    </span>
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[#10B981] text-white shadow">
                      <Users className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <p className="mt-1.5 text-[11px] font-semibold">
                      {secondPlace?.playerMasked ?? "aa*****a"}
                    </p>
                    <p className="font-numeric text-[11px] font-extrabold">
                      ৳ {(secondPlace?.totalRewardsBDT ?? 3464751).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>

                  {/* 1st Place */}
                  <div className="flex flex-col items-center pb-2">
                    <span className="mb-1 text-sm font-black text-[#FACC15]">
                      1st
                    </span>
                    <div className="flex h-[70px] w-[70px] items-center justify-center rounded-full border-4 border-white bg-[#FACC15] text-[#0F172A] shadow-lg">
                      <Award className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <p className="mt-1.5 text-xs font-bold">
                      {firstPlace?.playerMasked ?? "hj*****v"}
                    </p>
                    <p className="font-numeric text-xs font-extrabold">
                      ৳ {(firstPlace?.totalRewardsBDT ?? 8768494).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>

                  {/* 3rd Place */}
                  <div className="flex flex-col items-center">
                    <span className="mb-1 text-xs font-black text-[#FDBA74]">
                      3rd
                    </span>
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[#FB923C] text-white shadow">
                      <UserCheck className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <p className="mt-1.5 text-[11px] font-semibold">
                      {thirdPlace?.playerMasked ?? "ta*****5"}
                    </p>
                    <p className="font-numeric text-[11px] font-extrabold">
                      ৳ {(thirdPlace?.totalRewardsBDT ?? 2722024.02).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>

                <h4 className="mb-2.5 text-center font-display text-base font-extrabold">
                  Who received the rewards
                </h4>

                <div className="space-y-2">
                  {(summary.recentRewards ?? []).map((entry, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-3 items-center rounded-full bg-white/95 px-4 py-2 text-center text-xs font-bold text-[#3730A3] shadow-sm"
                    >
                      <span className="font-numeric">{entry.phoneMasked}</span>
                      <span className="text-slate-600">Received</span>
                      <span className="font-numeric text-[#1E1B4B]">
                        {entry.rewardLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 6. Income Calculator */}
            <section className="rounded-2xl bg-gradient-to-br from-[#F43F5E] via-[#9333EA] to-[#4338CA] p-5 text-white shadow-md">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FACC15] text-[#0F172A] shadow">
                  <Coins className="h-8 w-8" aria-hidden="true" />
                </div>
                <p className="font-display text-xl font-extrabold">
                  Income calculator
                </p>
              </div>

              <p className="font-numeric mt-4 text-center text-2xl font-black text-[#FACC15]">
                ৳ {(calcInvites * 1000).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>

              <p className="mt-1 text-center text-xs font-semibold text-white/90">
                Invite <span className="font-numeric text-[#FACC15]">{calcInvites}</span> active users, expected revenue
              </p>

              <input
                type="range"
                min={1}
                max={100}
                value={calcInvites}
                onChange={(e) => setCalcInvites(Number(e.target.value))}
                aria-label="Active invited users slider"
                className="mt-4 h-2 w-full cursor-pointer accent-[#22D3EE]"
              />
            </section>

            {/* 7. Rewards Released to Date */}
            <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
              <h3 className="text-center font-display text-base font-extrabold text-[#1E1B4B]">
                Rewards Released to Date
              </h3>

              <div className="space-y-2.5">
                <div className="flex items-center gap-3.5 rounded-xl bg-[#F1F5F9] p-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                    <Sparkles className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-600">
                      Invitation Rewards
                    </p>
                    <p className="font-numeric text-lg font-black text-[#3730A3]">
                      ৳ {(summary.invitationRewardsTotalBDT ?? 20839334).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="font-numeric text-[10.5px] text-slate-400">
                      109316 claimed
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 rounded-xl bg-[#F1F5F9] p-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                    <Award className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-600">
                      Achievement Rewards
                    </p>
                    <p className="font-numeric text-lg font-black text-[#3730A3]">
                      ৳ {(summary.achievementRewardsTotalBDT ?? 648390).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="font-numeric text-[10.5px] text-slate-400">
                      7326 claimed
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 rounded-xl bg-[#F1F5F9] p-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                    <Coins className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-600">
                      Deposit Rebate
                    </p>
                    <p className="font-numeric text-lg font-black text-[#3730A3]">
                      ৳ {(summary.depositRebateTotalBDT ?? 24371070.01).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="font-numeric text-[10.5px] text-slate-400">
                      101996 claimed
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        ) : tab === "rewards" ? (
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">
              Agency Recommendation Tiers (BDT)
            </h2>
            <div className="space-y-2.5">
              {agencyTiers.map((tier) => (
                <div
                  key={tier.vipLevel}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-extrabold text-[#0B3B8C]">
                      {tier.vipLevel}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {tier.requirementsLabel}
                    </p>
                  </div>
                  <span className="font-numeric rounded-full bg-amber-100 px-3 py-1 font-extrabold text-amber-800">
                    ৳{tier.bonusLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : tab === "earnings" ? (
          <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900">
              আপনার মোট রেফারেল আয়
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-blue-50 p-3.5">
                <p className="text-xs text-slate-500">Today Income</p>
                <p className="font-numeric mt-1 text-lg font-extrabold text-[#2D8CF0]">
                  {formatBDT(summary.todayIncomeBDT ?? 0)}
                </p>
              </div>
              <div className="rounded-xl bg-purple-50 p-3.5">
                <p className="text-xs text-slate-500">Yesterday Income</p>
                <p className="font-numeric mt-1 text-lg font-extrabold text-purple-700">
                  {formatBDT(summary.yesterdayIncomeBDT ?? 0)}
                </p>
              </div>
              <div className="col-span-2 rounded-xl bg-emerald-50 p-3.5">
                <p className="text-xs text-slate-500">Total Referral Bonus Earned</p>
                <p className="font-numeric mt-1 text-xl font-black text-emerald-700">
                  {formatBDT(summary.totalBonusEarnedBDT)}
                </p>
              </div>
            </div>
          </div>
        ) : tab === "records" ? (
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">
              কমিশন পেআউট রেকর্ড
            </h2>
            {!summary.payoutRecords || summary.payoutRecords.length === 0 ? (
              <EmptyInboxState label="No data" />
            ) : (
              <div className="space-y-2.5">
                {summary.payoutRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-numeric font-bold text-slate-800">
                        {rec.reference}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {rec.note || "Referral reward credit"}
                      </p>
                    </div>
                    <span className="font-numeric text-sm font-extrabold text-emerald-600">
                      +{formatBDT(rec.amountBDT)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">
              আমন্ত্রিত বন্ধুদের তালিকা ({summary.referrals.length})
            </h2>
            {summary.referrals.length === 0 ? (
              <EmptyInboxState
                label="No data"
                subtitle="আপনার রেফারেল কোড শেয়ার করে বন্ধুদের আমন্ত্রণ জানান।"
              />
            ) : (
              <div className="space-y-2.5">
                {summary.referrals.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {item.usernameMasked}
                      </p>
                      <p className="font-numeric text-[11px] text-slate-500">
                        Dep: {formatBDT(item.totalDepositBDT ?? 0)} • Bet:{" "}
                        {formatBDT(item.totalBetBDT ?? 0)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[10px] font-bold",
                        item.isValidReferral || item.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      )}
                    >
                      {item.isValidReferral
                        ? "Valid"
                        : item.isActive
                          ? "Active"
                          : "Registered"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
