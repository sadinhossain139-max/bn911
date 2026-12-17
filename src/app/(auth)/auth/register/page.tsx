"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Phone,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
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
  const [ageConfirmed, setAgeConfirmed] = React.useState(true);
  const [promoOptIn, setPromoOptIn] = React.useState(false);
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

  const livePasswordMismatch =
    confirmPassword.length > 0 && confirmPassword !== password;

  const clearError = (field: keyof RegisterErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSocialNotice = (provider: "Facebook" | "Google") => {
    toast({
      title: `${provider} Registration`,
      description:
        "দ্রুত রেজিস্ট্রেশনের জন্য আপনার মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট তৈরি করুন।",
      variant: "info",
    });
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
    <div className="w-full space-y-5">
      {/* Brand Wordmark + Centered Title */}
      <div className="flex flex-col items-center text-center">
        <div className="flex items-center gap-2.5">
          <span className="bn-logo-glow flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-[#F5C42E]/70 bg-[#042826] shadow-lg">
            <AssetImage
              src={CUSTOM_ASSETS.SITE_LOGO}
              alt="BN911"
              width={44}
              height={44}
              eager
              className="h-full w-full object-cover"
              fallback={
                <span className="font-display text-sm font-black text-[#F5C42E]">
                  BN
                </span>
              }
            />
          </span>
          <span className="font-display text-3xl font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
            <span className="bg-gradient-to-b from-[#FFE680] via-[#F5C42E] to-[#D97706] bg-clip-text text-transparent">
              BN911
            </span>
            <span className="ml-1.5 text-lg font-extrabold text-[#2EE6B8]">
              VIP
            </span>
          </span>
        </div>

        <h1 className="mt-4 font-display text-2xl font-black tracking-wide text-[#F5C42E]">
          Register
        </h1>

        <p className="mt-1.5 text-sm font-semibold text-white/95">
          Already have an account?{" "}
          <Link
            href="/auth/login"
            className="font-bold text-[#2EE6B8] underline underline-offset-4 transition-colors hover:text-[#5EEAD4]"
          >
            Login
          </Link>
        </p>
      </div>

      {/* Floating Glass Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        {/* 1. Phone Number */}
        <div className="space-y-1">
          <div
            className={cn(
              "relative flex h-12 items-center rounded-xl border bg-[#032425]/85 px-3.5 shadow-inner backdrop-blur-sm transition-colors focus-within:border-[#2EE6B8]",
              errors.phone ? "border-rose-400" : "border-[#156460]"
            )}
          >
            <Phone
              className="mr-3 h-4 w-4 shrink-0 text-[#2EE6B8]"
              aria-hidden="true"
            />
            <input
              id="reg-phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="Phone number (017XXXXXXXX)"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clearError("phone");
              }}
              aria-label="Phone number"
              aria-invalid={Boolean(errors.phone) || undefined}
              aria-describedby={errors.phone ? "reg-phone-error" : undefined}
              className="font-numeric h-full w-full bg-transparent text-sm font-semibold text-white placeholder:text-[#4AD7C2]/80 focus:outline-none"
            />
          </div>
          {errors.phone ? (
            <p
              id="reg-phone-error"
              role="alert"
              className="px-1 text-xs font-medium text-rose-300"
            >
              {errors.phone}
            </p>
          ) : null}
        </div>

        {/* 2. Password */}
        <div className="space-y-1">
          <div
            className={cn(
              "relative flex h-12 items-center rounded-xl border bg-[#032425]/85 px-3.5 shadow-inner backdrop-blur-sm transition-colors focus-within:border-[#2EE6B8]",
              errors.password ? "border-rose-400" : "border-[#156460]"
            )}
          >
            <Lock
              className="mr-3 h-4 w-4 shrink-0 text-[#2EE6B8]"
              aria-hidden="true"
            />
            <input
              id="reg-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearError("password");
              }}
              aria-label="Password"
              aria-invalid={Boolean(errors.password) || undefined}
              aria-describedby={
                errors.password ? "reg-password-error" : undefined
              }
              className="h-full w-full bg-transparent pr-9 text-sm font-semibold text-white placeholder:text-[#4AD7C2]/80 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#2EE6B8] transition-colors hover:bg-white/10"
            >
              {showPassword ? (
                <Eye className="h-4 w-4" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password ? (
            <p
              id="reg-password-error"
              role="alert"
              className="px-1 text-xs font-medium text-rose-300"
            >
              {errors.password}
            </p>
          ) : null}
        </div>

        {/* 3. Confirm Password */}
        <div className="space-y-1">
          <div
            className={cn(
              "relative flex h-12 items-center rounded-xl border bg-[#032425]/85 px-3.5 shadow-inner backdrop-blur-sm transition-colors focus-within:border-[#2EE6B8]",
              errors.confirmPassword || livePasswordMismatch
                ? "border-rose-400"
                : "border-[#156460]"
            )}
          >
            <Lock
              className="mr-3 h-4 w-4 shrink-0 text-[#2EE6B8]"
              aria-hidden="true"
            />
            <input
              id="reg-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                clearError("confirmPassword");
              }}
              aria-label="Confirm password"
              aria-invalid={
                Boolean(errors.confirmPassword || livePasswordMismatch) ||
                undefined
              }
              aria-describedby={
                errors.confirmPassword || livePasswordMismatch
                  ? "reg-confirm-error"
                  : undefined
              }
              className="h-full w-full bg-transparent pr-9 text-sm font-semibold text-white placeholder:text-[#4AD7C2]/80 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
              aria-pressed={showConfirmPassword}
              className="absolute right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#2EE6B8] transition-colors hover:bg-white/10"
            >
              {showConfirmPassword ? (
                <Eye className="h-4 w-4" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.confirmPassword || livePasswordMismatch ? (
            <p
              id="reg-confirm-error"
              role="alert"
              className="px-1 text-xs font-medium text-rose-300"
            >
              {errors.confirmPassword ?? "পাসওয়ার্ড দুটি মেলেনি।"}
            </p>
          ) : null}
        </div>

        {/* 4. Server-Verified Robot Verification (Dark Teal Glass Row) */}
        <div className="space-y-1">
          <div
            className={cn(
              "flex items-center gap-2 rounded-xl border bg-[#032425]/85 p-1.5 pl-3 shadow-inner backdrop-blur-sm",
              errors.captchaAnswer ? "border-rose-400" : "border-[#156460]"
            )}
          >
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-[#2EE6B8]"
              aria-hidden="true"
            />
            <input
              id="reg-captcha"
              name="captchaAnswer"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              placeholder="Verify code"
              value={captchaAnswer}
              onChange={(e) => {
                setCaptchaAnswer(e.target.value);
                clearError("captchaAnswer");
              }}
              aria-label="Verification code"
              className="font-numeric h-9 min-w-0 flex-1 bg-transparent text-sm font-bold tracking-[0.2em] text-white placeholder:tracking-normal placeholder:font-semibold placeholder:text-[#4AD7C2]/80 focus:outline-none"
            />

            <div className="flex h-9 w-[112px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#1E756E] bg-slate-950">
              {captchaLoading ? (
                <Skeleton className="h-full w-full rounded-none bg-slate-800" />
              ) : captcha?.imageDataUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={captcha.imageDataUrl}
                  alt="Verification code"
                  width={112}
                  height={36}
                  className="h-9 w-[112px] select-none object-contain"
                />
              ) : (
                <span className="text-[10px] text-rose-300">Error</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setCaptchaAnswer("");
                clearError("captchaAnswer");
                void loadCaptcha();
              }}
              disabled={captchaLoading}
              aria-label="Refresh verification code"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#084442] text-[#2EE6B8] transition-colors hover:bg-[#0D5956] disabled:opacity-50"
            >
              <RefreshCw
                className={cn("h-4 w-4", captchaLoading && "animate-spin")}
                aria-hidden="true"
              />
            </button>
          </div>
          {errors.captchaAnswer ? (
            <p
              id="reg-captcha-error"
              role="alert"
              className="px-1 text-xs font-medium text-rose-300"
            >
              {errors.captchaAnswer}
            </p>
          ) : null}
        </div>

        {/* 5. Optional Referral Code */}
        {!referralExpanded ? (
          <button
            type="button"
            onClick={() => setReferralExpanded(true)}
            className="inline-flex items-center gap-1.5 px-1 text-xs font-semibold text-[#7CE5D5] transition-colors hover:text-[#F5C42E]"
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Have a referral code? (Optional)</span>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <div className="relative flex h-11 items-center rounded-xl border border-[#156460] bg-[#032425]/85 px-3.5">
            <Users
              className="mr-3 h-4 w-4 shrink-0 text-[#2EE6B8]"
              aria-hidden="true"
            />
            <input
              id="reg-referral"
              name="referralCode"
              type="text"
              placeholder="Referral code (e.g. BN7K9P2M)"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
              maxLength={16}
              className="font-numeric h-full w-full bg-transparent text-sm font-semibold uppercase text-white placeholder:normal-case placeholder:text-[#4AD7C2]/70 focus:outline-none"
            />
          </div>
        )}

        {/* 6. Circular Checkboxes matching Screenshot 2 */}
        <div className="space-y-3 pt-1">
          <div>
            <button
              type="button"
              role="checkbox"
              aria-checked={ageConfirmed}
              onClick={() => {
                setAgeConfirmed((prev) => !prev);
                clearError("ageConfirmed");
              }}
              className="flex w-full items-start gap-3 text-left focus-visible:outline-none"
            >
              <span
                className={cn(
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                  ageConfirmed
                    ? "border-[#F5C42E] bg-[#F5C42E] text-[#053835]"
                    : "border-[#2EE6B8] bg-transparent text-transparent"
                )}
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
              </span>
              <span className="text-xs font-medium leading-snug text-white/95">
                I am over 18 years of age and have read and accepted Terms &amp;
                Conditions, Privacy Policy &amp; Betting Rules as published on
                the site.
              </span>
            </button>
            {errors.ageConfirmed ? (
              <p
                id="reg-age-error"
                role="alert"
                className="mt-1 pl-9 text-xs font-medium text-rose-300"
              >
                {errors.ageConfirmed}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            role="checkbox"
            aria-checked={promoOptIn}
            onClick={() => setPromoOptIn((prev) => !prev)}
            className="flex w-full items-start gap-3 text-left focus-visible:outline-none"
          >
            <span
              className={cn(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                promoOptIn
                  ? "border-[#F5C42E] bg-[#F5C42E] text-[#053835]"
                  : "border-[#2EE6B8]/80 bg-transparent text-transparent"
              )}
            >
              <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
            </span>
            <span className="text-xs font-medium leading-snug text-white/85">
              I would like to receive details of special offers, free bets and
              other promotions.
            </span>
          </button>
        </div>

        {/* Golden Full-Width Register Button */}
        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#FFF2A6]/80 bg-gradient-to-b from-[#FFE159] via-[#F7BE26] to-[#E59E0B] text-base font-extrabold text-[#8A3B00] shadow-[0_8px_22px_rgba(245,184,46,0.35)] transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-65"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Creating account...</span>
            </>
          ) : (
            <span>Register</span>
          )}
        </button>
      </form>

      {/* Social Icons */}
      <div className="flex items-center justify-center gap-4 pt-1">
        <button
          type="button"
          onClick={() => handleSocialNotice("Facebook")}
          aria-label="Register with Facebook"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#3B5998] text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
            <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => handleSocialNotice("Google")}
          aria-label="Register with Google"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg transition-transform hover:scale-105 active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.2-1 2.3-2.1 3v2.5h3.4c2-1.8 3-4.5 3-7.3z"
            />
            <path
              fill="#34A853"
              d="M12 22c2.8 0 5.1-.9 6.8-2.5l-3.4-2.5c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.8v2.6C4.5 19.8 8 22 12 22z"
            />
            <path
              fill="#FBBC05"
              d="M6.3 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H2.8C2.1 9 1.8 10.5 1.8 12s.3 3 1 4.4l3.5-2.6z"
            />
            <path
              fill="#EA4335"
              d="M12 6c1.5 0 2.9.5 3.9 1.5l2.9-2.9C17.1 3 14.8 2 12 2 8 2 4.5 4.2 2.8 7.6l3.5 2.6C7.1 7.8 9.4 6 12 6z"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
