"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileText,
  Info,
  Loader2,
  Lock,
  Percent,
  ShieldCheck,
  ThumbsUp,
  UserCheck,
} from "lucide-react";

import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  IS_LIVE_API,
  createDeposit,
  getPaymentChannels,
  getPromotions,
} from "@/lib/api";
import type { MfsMethod, PaymentChannel, Promotion } from "@/lib/types";
import { cn, formatBDT } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const PRESET_AMOUNTS = [
  100, 200, 500, 1000, 3000, 5000, 10000, 20000, 30000, 50000,
];

function DepositContent() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const setBalance = useAppStore((s) => s.setBalance);

  const [step, setStep] = React.useState<1 | 2>(1);
  const [method, setMethod] = React.useState<MfsMethod>("nagad");
  const [channels, setChannels] = React.useState<PaymentChannel[]>([]);
  const [loadingChannels, setLoadingChannels] = React.useState(true);
  const [selectedChannelId, setSelectedChannelId] = React.useState<string>("");

  const [amountInput, setAmountInput] = React.useState<string>("500");
  const [promotions, setPromotions] = React.useState<Promotion[]>([]);
  const [selectedPromoId, setSelectedPromoId] = React.useState<string>("");

  const [senderAccount, setSenderAccount] = React.useState<string>("");
  const [trxId, setTrxId] = React.useState<string>("");
  const [copiedId, setCopiedId] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    setLoadingChannels(true);
    void Promise.all([
      getPaymentChannels().catch(() => [] as PaymentChannel[]),
      getPromotions().catch(() => [] as Promotion[]),
    ]).then(([chList, promoList]) => {
      if (!active) return;
      setChannels(chList);
      setPromotions(promoList);
      setLoadingChannels(false);
    });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    if (user?.phone && !senderAccount) {
      const local = user.phone.startsWith("+880")
        ? `0${user.phone.slice(4)}`
        : user.phone;
      setSenderAccount(local);
    }
  }, [user?.phone, senderAccount]);

  const methodChannels = React.useMemo(
    () => channels.filter((c) => c.method === method),
    [channels, method]
  );

  const activeChannel = React.useMemo(() => {
    if (methodChannels.length === 0) return null;
    return (
      methodChannels.find((c) => c.id === selectedChannelId) ?? methodChannels[0]
    );
  }, [methodChannels, selectedChannelId]);

  React.useEffect(() => {
    if (
      methodChannels.length > 0 &&
      !methodChannels.some((c) => c.id === selectedChannelId)
    ) {
      setSelectedChannelId(methodChannels[0].id);
    }
  }, [methodChannels, selectedChannelId]);

  const amountBDT = Number(amountInput);
  const minDeposit = activeChannel?.minDepositBDT ?? 100;
  const maxDeposit = activeChannel?.maxDepositBDT ?? 50000;
  const isAmountValid =
    Number.isFinite(amountBDT) && amountBDT >= minDeposit && amountBDT <= maxDeposit;

  const selectedPromo = React.useMemo(
    () => promotions.find((p) => p.id === selectedPromoId) ?? null,
    [promotions, selectedPromoId]
  );

  const handleCopyAccount = async (accountNumber: string) => {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopiedId(true);
      toast({
        title: "নম্বর কপি হয়েছে",
        description: accountNumber,
        variant: "success",
      });
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast({
        title: "নম্বরটি কপি করুন",
        description: accountNumber,
        variant: "info",
      });
    }
  };

  const handleNextStep = () => {
    setErrorMsg(null);
    if (IS_LIVE_API && !isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    if (!isAmountValid) {
      setErrorMsg(
        `ডিপোজিট পরিমাণ অবশ্যই ${formatBDT(minDeposit, { decimals: 0 })} থেকে ${formatBDT(maxDeposit, { decimals: 0 })} এর মধ্যে হতে হবে।`
      );
      return;
    }
    if (selectedPromo && amountBDT < selectedPromo.minDepositBDT) {
      setErrorMsg(
        `নির্বাচিত প্রমোশনের জন্য ন্যূনতম ${formatBDT(selectedPromo.minDepositBDT)} প্রয়োজন।`
      );
      return;
    }
    setStep(2);
  };

  const handleSubmitDeposit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);

    if (senderAccount.trim().length < 4) {
      setErrorMsg("আপনার সঠিক প্রেরক (bKash/Nagad) নম্বর লিখুন।");
      return;
    }
    if (trxId.trim().length < 4) {
      setErrorMsg("সঠিক ট্রানজেকশন আইডি (TrxID) লিখুন।");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createDeposit({
        amountBDT,
        method,
        channelId: activeChannel?.id,
        senderAccount: senderAccount.trim(),
        accountRef: senderAccount.trim(),
        trxId: trxId.trim(),
        promotionId: selectedPromoId || undefined,
      });
      setBalance(res.balance);
      toast({
        title: "ডিপোজিট রিকোয়েস্ট জমা হয়েছে",
        description: `${formatBDT(amountBDT)} (TrxID: ${trxId.trim()}) অ্যাডমিন যাচাইয়ের পর ব্যালেন্সে যুক্ত হবে।`,
        variant: "success",
      });
      router.push("/wallet?type=deposit");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "ডিপোজিট সম্পন্ন করা যায়নি।";
      setErrorMsg(msg);
      toast({ title: "ডিপোজিট ব্যর্থ", description: msg, variant: "danger" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F5F7FA] pb-28 text-slate-900">
      <SubpageHeader
        title="Deposit"
        backHref="/"
        rightHref="/wallet?type=deposit"
        rightIcon={<FileText className="h-5 w-5" aria-hidden="true" />}
        rightAriaLabel="Deposit Records"
      />

      {/* Top MFS Tab Switcher */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-2xl grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setMethod("nagad");
              setStep(1);
            }}
            className={cn(
              "relative flex items-center justify-center gap-2 py-3 text-sm font-extrabold transition-colors",
              method === "nagad" ? "text-[#EF4444]" : "text-slate-600"
            )}
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-[#F97316] to-[#EA580C] text-[11px] font-black text-white shadow-sm">
              ন
            </span>
            <span>Nagad</span>
            {method === "nagad" ? (
              <span className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-[#EF4444]" />
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => {
              setMethod("bkash");
              setStep(1);
            }}
            className={cn(
              "relative flex items-center justify-center gap-2 py-3 text-sm font-extrabold transition-colors",
              method === "bkash" ? "text-[#D91B5C]" : "text-slate-600"
            )}
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-[#EC4899] to-[#BE185D] text-[11px] font-black text-white shadow-sm">
              b
            </span>
            <span>bKash</span>
            {method === "bkash" ? (
              <span className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-[#D91B5C]" />
            ) : null}
          </button>
        </div>
      </div>

      {/* Security Quick Tips Ribbon */}
      <div className="border-b border-slate-200 bg-white px-3 py-2">
        <div className="mx-auto flex max-w-2xl items-center gap-2 overflow-x-auto text-[11px] text-slate-600">
          <span className="shrink-0 rounded bg-[#6D28D9] px-2 py-0.5 font-bold text-white">
            গুরুত্বপূর্ণ বিষয়
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-medium">
            <UserCheck className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
            সঠিক নম্বর দিন
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-medium">
            <Lock className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
            PIN কাউকে বলবেন না
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-medium">
            <ClipboardCheck className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
            লেনদেনের তথ্য যাচাই করুন
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
            নিরাপদ লেনদেন নিশ্চিত করুন
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-2xl space-y-3 p-3 sm:p-4">
        {step === 1 ? (
          <>
            {/* Payment Channel Grid */}
            <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                <h2 className="text-sm font-bold text-slate-900">
                  Payment Channel
                </h2>
              </div>

              {loadingChannels ? (
                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-lg" />
                  ))}
                </div>
              ) : methodChannels.length === 0 ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  বর্তমানে {method === "nagad" ? "Nagad" : "bKash"}-এর কোনো সক্রিয়
                  চ্যানেল নেই। অন্য মেথড বেছে নিন অথবা অ্যাডমিনের সাথে যোগাযোগ করুন।
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {methodChannels.slice(0, 6).map((ch) => {
                    const selected = activeChannel?.id === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setSelectedChannelId(ch.id)}
                        className={cn(
                          "relative flex min-h-[74px] flex-col items-center justify-center rounded-lg border p-2 text-center transition-all",
                          selected
                            ? "border-[#EF4444] bg-white shadow-sm ring-1 ring-[#EF4444]/30"
                            : "border-slate-200 bg-slate-50/70 hover:border-slate-300"
                        )}
                      >
                        <span
                          className={cn(
                            "absolute left-0 top-0 inline-flex h-5 w-5 items-center justify-center rounded-br-lg rounded-tl-md text-white",
                            selected ? "bg-[#F97316]" : "bg-[#FB923C]/85"
                          )}
                        >
                          <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                        </span>
                        <span
                          className={cn(
                            "mt-2 line-clamp-3 text-[11px] font-bold leading-tight",
                            selected ? "text-[#DC2626]" : "text-slate-800"
                          )}
                        >
                          {ch.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeChannel ? (
                <p className="mt-3 text-xs font-medium leading-relaxed text-slate-800">
                  {activeChannel.instructionBn}
                </p>
              ) : null}
            </section>

            {/* Deposit Amounts 5x2 Grid */}
            <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                <h2 className="text-sm font-bold text-slate-900">
                  Deposit Amounts
                </h2>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {PRESET_AMOUNTS.map((amt) => {
                  const isActive = Number(amountInput) === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setAmountInput(String(amt));
                        setErrorMsg(null);
                      }}
                      className={cn(
                        "font-numeric rounded-lg border py-2.5 text-xs font-semibold transition-all sm:text-sm",
                        isActive
                          ? "border-[#0B4F4C] bg-[#0B4F4C]/10 font-bold text-[#0B4F4C] ring-1 ring-[#0B4F4C]/40"
                          : "border-slate-200 bg-white text-slate-800 hover:border-slate-300"
                      )}
                    >
                      {amt.toLocaleString("en-US")}
                    </button>
                  );
                })}
              </div>

              <div className="relative mt-3">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base font-bold text-slate-700">
                  ৳
                </span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={minDeposit}
                  max={maxDeposit}
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder={`${minDeposit} - ${maxDeposit.toLocaleString("en-US")}`}
                  className="font-numeric h-11 border-slate-200 bg-slate-50 pl-8 text-base font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400"
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs font-semibold">
                <span className="text-[#EF4444]">Deposit Info: 24/24</span>
                <span className="text-slate-500">
                  সীমা: ৳{minDeposit.toLocaleString("en-US")} – ৳
                  {maxDeposit.toLocaleString("en-US")}
                </span>
              </div>
            </section>

            {/* Promotions Selector */}
            <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#EC4899]" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Promotions
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  <Percent className="h-3 w-3" aria-hidden="true" />
                  বোনাস অফার
                </span>
              </div>

              <div className="space-y-2.5">
                {promotions.slice(0, 3).map((promo) => {
                  const qualifies =
                    Number.isFinite(amountBDT) && amountBDT >= promo.minDepositBDT;
                  const selected = selectedPromoId === promo.id;
                  return (
                    <button
                      key={promo.id}
                      type="button"
                      disabled={!qualifies}
                      onClick={() => setSelectedPromoId(promo.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all",
                        selected
                          ? "border-[#EF4444] bg-rose-50/40"
                          : qualifies
                            ? "border-slate-200 bg-white hover:border-slate-300"
                            : "cursor-not-allowed border-slate-200 bg-slate-50 opacity-55"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                            selected
                              ? "border-[#EF4444]"
                              : "border-slate-400"
                          )}
                        >
                          {selected ? (
                            <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                          ) : null}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {promo.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {promo.headlineAmount} • {promo.wageringRequirement} ওয়েজার
                          </p>
                        </div>
                      </div>
                      <span className="font-numeric shrink-0 text-xs font-bold text-slate-600">
                        ≥ ৳{promo.minDepositBDT.toFixed(2)}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSelectedPromoId("")}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl border p-3.5 text-left transition-all",
                    selectedPromoId === ""
                      ? "border-[#EF4444] bg-rose-50/30"
                      : "border-slate-200 bg-white"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                      selectedPromoId === ""
                        ? "border-[#EF4444]"
                        : "border-slate-400"
                    )}
                  >
                    {selectedPromoId === "" ? (
                      <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                    ) : null}
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    Do not participate in any promotions
                  </span>
                </button>
              </div>
            </section>

            {errorMsg ? (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            ) : null}
          </>
        ) : (
          /* Step 2: Confirm Send Money & Enter TrxID */
          <form
            onSubmit={handleSubmitDeposit}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B4F4C] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              পরিমাণ পরিবর্তন করুন ({formatBDT(amountBDT)})
            </button>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
              <p className="text-xs font-bold text-emerald-900">
                ১. নিচের অফিসিয়াল {method === "nagad" ? "Nagad" : "bKash"} নম্বরে{" "}
                {formatBDT(amountBDT)} Send Money করুন:
              </p>

              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-2.5">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {activeChannel?.label ?? `${method.toUpperCase()} Channel`} (
                    {activeChannel?.accountType ?? "personal"})
                  </p>
                  <p className="font-numeric text-lg font-black tracking-wide text-slate-900">
                    {activeChannel?.accountNumber ?? "01800-000001"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    void handleCopyAccount(
                      activeChannel?.accountNumber ?? "01800-000001"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0B4F4C] px-3 py-1.5 text-xs font-bold text-[#F5B82E] shadow-sm transition-transform active:scale-95"
                >
                  {copiedId ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      কপি হয়েছে
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            {selectedPromo ? (
              <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <span className="font-semibold">
                  নির্বাচিত বোনাস: {selectedPromo.title}
                </span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              </div>
            ) : null}

            <div className="space-y-3 pt-1">
              <div>
                <label
                  htmlFor="dep-sender-phone"
                  className="mb-1 block text-xs font-bold text-slate-700"
                >
                  ২. আপনার {method === "nagad" ? "Nagad" : "bKash"} প্রেরক নম্বর
                </label>
                <Input
                  id="dep-sender-phone"
                  type="tel"
                  inputMode="tel"
                  value={senderAccount}
                  onChange={(e) => setSenderAccount(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="h-11 border-slate-200 bg-slate-50 font-semibold text-slate-900"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="dep-trx-id"
                  className="mb-1 block text-xs font-bold text-slate-700"
                >
                  ৩. ট্রানজেকশন আইডি (TrxID)
                </label>
                <Input
                  id="dep-trx-id"
                  type="text"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="যেমন: 7A9K4M2P8Q"
                  className="font-numeric h-11 border-slate-200 bg-slate-50 font-bold uppercase text-slate-900"
                  required
                />
              </div>
            </div>

            {errorMsg ? (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            ) : null}

            <Button
              type="submit"
              variant="gold"
              size="lg"
              disabled={submitting}
              className="w-full text-sm font-black"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  সাবমিট হচ্ছে...
                </>
              ) : (
                `ডিপোজিট কনফার্ম করুন (${formatBDT(amountBDT)})`
              )}
            </Button>

            <p className="text-center text-[11px] text-slate-500">
              সাবমিটের পর অ্যাডমিন প্যানেল থেকে TrxID যাচাই করে ব্যালেন্স যুক্ত করা হবে।{" "}
              <Link href="/wallet" className="font-semibold text-[#0B4F4C] underline">
                লেনদেন ইতিহাস দেখুন
              </Link>
            </p>
          </form>
        )}
      </div>

      {/* Bottom Sticky Next Bar for Step 1 */}
      {step === 1 ? (
        <div className="fixed inset-x-0 bottom-[60px] z-20 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-md lg:bottom-0">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={handleNextStep}
              disabled={!isAmountValid}
              className={cn(
                "w-full rounded-xl py-3 text-sm font-extrabold tracking-wide transition-all",
                isAmountValid
                  ? "bg-gradient-to-r from-[#0B4F4C] to-[#0E6D67] text-[#F5B82E] shadow-md hover:brightness-105 active:scale-[0.99]"
                  : "cursor-not-allowed bg-[#D1D5DB] text-white"
              )}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function DepositPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-[100dvh] bg-[#F5F7FA] p-4">
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      }
    >
      <DepositContent />
    </React.Suspense>
  );
}
