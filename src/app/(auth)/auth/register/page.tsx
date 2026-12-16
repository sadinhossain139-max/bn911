"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { getCaptcha, register } from "@/lib/api";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import type { CaptchaChallenge } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

interface RegisterErrors {
  phone?: string;
  password?: string;
  confirmPassword?: string;
  captchaAnswer?: string;
  ageConfirmed?: string;
}

interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: "দুর্বল" | "মোটামুটি" | "ভালো" | "শক্তিশালী";
  barClass: string;
  textClass: string;
}

function getPasswordStrength(password: string): PasswordStrength {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return {
      score: password.length === 0 ? 0 : 1,
      label: "দুর্বল",
      barClass: "bg-danger",
      textClass: "text-danger",
    };
  }
  if (score === 2) {
    return {
      score: 2,
      label: "মোটামুটি",
      barClass: "bg-gold",
      textClass: "text-gold",
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: "ভালো",
      barClass: "bg-primary",
      textClass: "text-primary",
    };
  }
  return {
    score: 4,
    label: "শক্তিশালী",
    barClass: "bg-success",
    textClass: "text-success",
  };
}

function normalizeBdPhoneInput(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-()]+/g, "").trim();
  const match = /^(?:\+?880|0)?(1[3-9]\d{8})$/.exec(cleaned);
  if (!match) return null;
  return `0${match[1]}`;
}

export default function RegisterPage() {
  const router = useRouter();
  const setUser = useAppStore((state) => state.setUser);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );

  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [captcha, setCaptcha] = React.useState<CaptchaChallenge | null>(null);
  const [captchaLoading, setCaptchaLoading] = React.useState(true);
  const [captchaAnswer, setCaptchaAnswer] = React.useState("");
  const [referralCode, setReferralCode] = React.useState("");
  const [referralExpanded, setReferralExpanded] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [ageConfirmed, setAgeConfirmed] = React.useState(false);
  const [errors, setErrors] = React.useState<RegisterErrors>({});
  const [submitting, setSubmitting] = React.useState(false);

  const loadCaptcha = React.useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const challenge = await getCaptcha();
      setCaptcha(challenge);
    } catch {
      setCaptcha(null);
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadCaptcha();
  }, [loadCaptcha]);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refParam = (params.get("ref") ?? "").trim().toUpperCase();
    if (refParam) {
      setReferralCode(refParam);
      setReferralExpanded(true);
    }
  }, []);

  const strength = React.useMemo(
    () => getPasswordStrength(password),
    [password]
  );

  const livePasswordMismatch =
    confirmPassword.length > 0 && confirmPassword !== password;
  const livePasswordMatch =
    confirmPassword.length > 0 &&
    password.length >= 6 &&
    confirmPassword === password;

  const clearError = (field: keyof RegisterErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: RegisterErrors = {};
    const normalizedPhone = normalizeBdPhoneInput(phone);
    const cleanCaptchaAnswer = captchaAnswer.trim();

    if (!normalizedPhone) {
      nextErrors.phone =
        "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)।";
    }

    if (password.length < 6) {
      nextErrors.password = "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।";
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = "পাসওয়ার্ড দুটি মেলেনি।";
    }

    if (!captcha || !cleanCaptchaAnswer) {
      nextErrors.captchaAnswer = "ছবিতে দেখানো ৪ সংখ্যার কোডটি লিখুন।";
    }

    if (!ageConfirmed) {
      nextErrors.ageConfirmed =
        "অ্যাকাউন্ট খুলতে আপনার বয়স কমপক্ষে ১৮ বছর হতে হবে।";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !normalizedPhone || !captcha) {
      return;
    }

    setSubmitting(true);
    try {
      const profile = await register({
        phone: normalizedPhone,
        password,
        confirmPassword,
        isAdultConfirmed: ageConfirmed,
        captchaId: captcha.captchaId,
        captchaAnswer: cleanCaptchaAnswer,
        referralCode: referralCode.trim().toUpperCase() || undefined,
      });

      setUser(profile);
      void syncBalanceFromServer().catch(() => undefined);

      const generatedId = profile.accountNumber ?? profile.username;
      toast({
        title: "BN911 অ্যাকাউন্ট তৈরি হয়েছে",
        description: `স্বাগতম! আপনার ইউজার আইডি: ${generatedId}`,
        variant: "success",
      });
      router.push("/");
    } catch (err) {
      toast({
        title: "রেজিস্ট্রেশন ব্যর্থ হয়েছে",
        description:
          err instanceof Error
            ? err.message
            : "অ্যাকাউন্ট তৈরি করা যায়নি। আবার চেষ্টা করুন।",
        variant: "danger",
      });
      setCaptchaAnswer("");
      void loadCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card glow className="shadow-xl shadow-slate-900/10">
      <CardHeader className="space-y-2 pb-4 text-center">
        <div className="bn-logo-glow mx-auto mb-1 flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-2xl shadow-lg">
          <AssetImage
            src={CUSTOM_ASSETS.SITE_LOGO}
            alt="BN911"
            width={72}
            height={72}
            eager
            className="h-full w-full object-cover"
            fallback={
              <span className="font-display text-lg font-black text-[#F5B82E]">
                BN911
              </span>
            }
          />
        </div>
        <CardTitle className="text-2xl">নতুন BN911 অ্যাকাউন্ট খুলুন</CardTitle>
        <CardDescription>
          শুধু মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে ৩০ সেকেন্ডে অ্যাকাউন্ট তৈরি করুন —
          ইউজার আইডি স্বয়ংক্রিয়ভাবে তৈরি হবে।
        </CardDescription>
      </CardHeader>

      <CardContent>
        {/* Single-currency BDT transparency notice */}
        <div className="mb-5 flex items-start gap-2.5 rounded-btn border border-primary/25 bg-primary/10 px-3 py-2.5 text-xs text-foreground">
          <Wallet
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>
            অ্যাকাউন্ট কারেন্সি:{" "}
            <strong className="font-numeric text-primary">BDT (৳)</strong> —
            bKash ও Nagad সিমলেস ওয়ালেট।
          </span>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* 1. Bangladesh Mobile Number */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-phone"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              মোবাইল নম্বর (Phone Number)
            </label>
            <div className="flex items-stretch">
              <span
                aria-hidden="true"
                className="font-numeric inline-flex items-center rounded-l-btn border border-r-0 border-border bg-card px-3 text-xs font-semibold text-muted-foreground"
              >
                +880
              </span>
              <Input
                id="reg-phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="01712345678"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearError("phone");
                }}
                error={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "reg-phone-error" : undefined}
                className="font-numeric rounded-l-none"
              />
            </div>
            {errors.phone ? (
              <p
                id="reg-phone-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.phone}
              </p>
            ) : null}
          </div>

          {/* 2. Password + 4-bar strength meter */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-password"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              পাসওয়ার্ড (Password)
            </label>
            <div className="relative">
              <Input
                id="reg-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="কমপক্ষে ৬ অক্ষর"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearError("password");
                }}
                error={Boolean(errors.password)}
                aria-describedby={
                  errors.password
                    ? "reg-password-error"
                    : "reg-password-strength"
                }
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                aria-pressed={showPassword}
                className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {password.length > 0 ? (
              <div id="reg-password-strength" className="space-y-1 pt-1">
                <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((bar) => (
                    <div
                      key={bar}
                      className={cn(
                        "h-1 rounded-full transition-colors",
                        bar <= strength.score
                          ? strength.barClass
                          : "bg-border/80"
                      )}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  পাসওয়ার্ডের শক্তি:{" "}
                  <span className={cn("font-semibold", strength.textClass)}>
                    {strength.label}
                  </span>
                </p>
              </div>
            ) : null}

            {errors.password ? (
              <p
                id="reg-password-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.password}
              </p>
            ) : null}
          </div>

          {/* 3. Confirm Password + live mismatch validation */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-confirm-password"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              কনফার্ম পাসওয়ার্ড (Confirm Password)
            </label>
            <div className="relative">
              <Input
                id="reg-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="পুনরায় পাসওয়ার্ড লিখুন"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearError("confirmPassword");
                }}
                error={Boolean(errors.confirmPassword) || livePasswordMismatch}
                aria-describedby={
                  errors.confirmPassword || livePasswordMismatch
                    ? "reg-confirm-error"
                    : undefined
                }
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"
                }
                aria-pressed={showConfirmPassword}
                className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.confirmPassword || livePasswordMismatch ? (
              <p
                id="reg-confirm-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.confirmPassword ?? "পাসওয়ার্ড দুটি মেলেনি।"}
              </p>
            ) : livePasswordMatch ? (
              <p className="inline-flex items-center gap-1 text-xs font-medium text-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                পাসওয়ার্ড মিলেছে
              </p>
            ) : null}
          </div>

          {/* 4. Robot Verification (Server-Verified SVG CAPTCHA) */}
          <div className="space-y-2 rounded-btn border border-border bg-secondary/50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="reg-captcha"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-foreground"
              >
                <ShieldCheck
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                রোবট ভেরিফিকেশন (Robot Verify)
              </label>

              <button
                type="button"
                onClick={() => {
                  setCaptchaAnswer("");
                  clearError("captchaAnswer");
                  void loadCaptcha();
                }}
                disabled={captchaLoading}
                aria-label="নতুন কোড নিন"
                title="নতুন কোড নিন"
                className="inline-flex items-center gap-1 rounded-btn border border-border bg-card px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:opacity-50"
              >
                <RefreshCw
                  className={cn(
                    "h-3.5 w-3.5",
                    captchaLoading && "animate-spin"
                  )}
                  aria-hidden="true"
                />
                <span>↻ রিফ্রেশ</span>
              </button>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="flex h-[52px] w-[160px] shrink-0 items-center justify-center overflow-hidden rounded-btn border border-slate-700 bg-slate-950">
                {captchaLoading ? (
                  <Skeleton className="h-full w-full rounded-none bg-slate-800" />
                ) : captcha?.imageDataUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={captcha.imageDataUrl}
                      alt="রোবট ভেরিফিকেশন কোড"
                      width={160}
                      height={52}
                      className="h-[52px] w-[160px] select-none object-contain"
                    />
                  </>
                ) : (
                  <span className="px-2 text-center text-[11px] text-rose-300">
                    কোড লোড হয়নি
                  </span>
                )}
              </div>

              <Input
                id="reg-captcha"
                name="captchaAnswer"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                placeholder="ছবির কোডটি লিখুন"
                value={captchaAnswer}
                onChange={(e) => {
                  setCaptchaAnswer(e.target.value);
                  clearError("captchaAnswer");
                }}
                error={Boolean(errors.captchaAnswer)}
                aria-describedby={
                  errors.captchaAnswer ? "reg-captcha-error" : undefined
                }
                className="font-numeric h-[52px] flex-1 bg-card text-center text-lg font-bold tracking-[0.28em]"
              />
            </div>

            {errors.captchaAnswer ? (
              <p
                id="reg-captcha-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.captchaAnswer}
              </p>
            ) : null}
          </div>

          {/* 5. Optional Referral Code (auto-filled from ?ref=CODE or toggled) */}
          <div className="space-y-1.5">
            {!referralExpanded ? (
              <button
                type="button"
                onClick={() => setReferralExpanded(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>রেফারেল কোড আছে? (ঐচ্ছিক)</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <>
                <label
                  htmlFor="reg-referral"
                  className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  রেফারেল কোড (ঐচ্ছিক)
                </label>
                <Input
                  id="reg-referral"
                  name="referralCode"
                  type="text"
                  placeholder="যেমন: BN7K9P2M"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  maxLength={16}
                  className="font-numeric uppercase"
                />
              </>
            )}
          </div>

          {/* 6. 18+ Confirmation Checkbox */}
          <div className="space-y-1.5 rounded-btn border border-border bg-secondary/60 p-3.5">
            <div className="flex items-start gap-2.5">
              <input
                id="reg-age-18"
                type="checkbox"
                checked={ageConfirmed}
                onChange={(e) => {
                  setAgeConfirmed(e.target.checked);
                  clearError("ageConfirmed");
                }}
                aria-invalid={Boolean(errors.ageConfirmed) || undefined}
                aria-describedby={
                  errors.ageConfirmed ? "reg-age-error" : undefined
                }
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-emerald-600"
              />
              <label
                htmlFor="reg-age-18"
                className="select-none text-xs leading-relaxed text-foreground"
              >
                <Badge
                  variant="danger"
                  className="font-numeric mr-1.5 px-1.5 py-0 text-[10px] font-bold"
                >
                  ১৮+
                </Badge>
                আমি নিশ্চিত করছি আমার বয়স ১৮+ বছর এবং{" "}
                <Link
                  href="/responsible-gaming"
                  className="font-medium text-primary hover:underline"
                >
                  দায়িত্বশীল গেমিং নীতিমালা
                </Link>{" "}
                মেনে নিচ্ছি।
              </label>
            </div>
            {errors.ageConfirmed ? (
              <p
                id="reg-age-error"
                role="alert"
                className="pl-6 text-xs text-danger"
              >
                {errors.ageConfirmed}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                অ্যাকাউন্ট তৈরি হচ্ছে...
              </>
            ) : (
              "অ্যাকাউন্ট তৈরি করুন"
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-border/70 pt-4">
        <p className="text-sm text-muted-foreground">
          ইতিমধ্যে অ্যাকাউন্ট আছে?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-primary hover:underline"
          >
            লগইন করুন
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
