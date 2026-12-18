"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, Loader2, Lock, Phone } from "lucide-react";

import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { AssetImage } from "@/components/common/AssetImage";
import { toast } from "@/components/ui/toast";
import { IS_LIVE_API, login } from "@/lib/api";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

interface LoginErrors {
  identifier?: string;
  password?: string;
}

function validateIdentifier(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) {
    return "Please enter your phone number, email, or account ID.";
  }

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const normalizedPhone = value.replace(/[\s\-()]+/g, "");
  const isBdMobile = /^(?:\+?880|0)?1[3-9]\d{8}$/.test(normalizedPhone);
  const isAccountNumber = /^\d{6,16}$/.test(value);
  const isUsername = /^[a-zA-Z0-9_]{3,24}$/.test(value);

  if (!isEmail && !isBdMobile && !isAccountNumber && !isUsername) {
    return "Enter a valid phone number (017XXXXXXXX), email, account ID, or username.";
  }
  return undefined;
}

export default function LoginPage() {
  const router = useRouter();
  const signIn = useAppStore((state) => state.signIn);
  const setUser = useAppStore((state) => state.setUser);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );

  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberDevice, setRememberDevice] = React.useState(true);
  const [errors, setErrors] = React.useState<LoginErrors>({});
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: LoginErrors = {};
    const identifierError = validateIdentifier(identifier);
    if (identifierError) nextErrors.identifier = identifierError;

    if (!password) {
      nextErrors.password = "পাসওয়ার্ড দিতে হবে।";
    } else if (password.length < 6) {
      nextErrors.password = "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const trimmed = identifier.trim();

    if (IS_LIVE_API) {
      try {
        const profile = await login({
          identifier: trimmed,
          password,
          rememberMe: rememberDevice,
        });
        if (profile) {
          setUser(profile);
          void syncBalanceFromServer();
        }
        toast({
          title: "BN911-এ স্বাগতম",
          description: "আপনার BDT সিমলেস ওয়ালেট সেশন চালু হয়েছে।",
          variant: "success",
        });
        router.push("/");
      } catch (err) {
        toast({
          title: "লগইন ব্যর্থ হয়েছে",
          description:
            err instanceof Error
              ? err.message
              : "তথ্য সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।",
          variant: "danger",
        });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 400));

    const isEmail = trimmed.includes("@");
    const cleanedPhone = trimmed.replace(/[\s\-()]+/g, "");
    const phoneMatch = /^(?:\+?880|0)?(1[3-9]\d{8})$/.exec(cleanedPhone);
    const isAccountNumber = /^\d{6,16}$/.test(trimmed);

    signIn(
      isEmail
        ? { email: trimmed }
        : phoneMatch
          ? { phone: `+880${phoneMatch[1]}` }
          : isAccountNumber
            ? { accountNumber: trimmed }
            : { username: trimmed }
    );

    toast({
      title: "BN911-এ স্বাগতম",
      description: "আপনার BDT সিমলেস ওয়ালেট সেশন চালু হয়েছে।",
      variant: "success",
    });

    setSubmitting(false);
    router.push("/");
  };

  return (
    <div className="w-full space-y-6">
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

        <h1 className="mt-5 font-display text-2xl font-black tracking-wide text-[#F5C42E]">
          Login
        </h1>

        <p className="mt-2 text-sm font-semibold text-white/95">
          No account yet?{" "}
          <Link
            href="/auth/register"
            className="font-bold text-[#2EE6B8] underline underline-offset-4 transition-colors hover:text-[#5EEAD4]"
          >
            Register
          </Link>
        </p>
      </div>

      {/* Floating Glass Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        {/* Phone number / Account ID */}
        <div className="space-y-1">
          <div
            className={cn(
              "relative flex h-12 items-center rounded-xl border bg-[#032425]/85 px-3.5 shadow-inner backdrop-blur-sm transition-colors focus-within:border-[#2EE6B8]",
              errors.identifier ? "border-rose-400" : "border-[#156460]"
            )}
          >
            <Phone
              className="mr-3 h-4 w-4 shrink-0 text-[#2EE6B8]"
              aria-hidden="true"
            />
            <input
              id="login-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              placeholder="Phone number"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (errors.identifier) {
                  setErrors((prev) => ({ ...prev, identifier: undefined }));
                }
              }}
              aria-label="Phone number"
              aria-invalid={Boolean(errors.identifier) || undefined}
              aria-describedby={
                errors.identifier ? "login-identifier-error" : undefined
              }
              className="h-full w-full bg-transparent text-sm font-semibold text-white placeholder:text-[#4AD7C2]/80 focus:outline-none"
            />
          </div>
          {errors.identifier ? (
            <p
              id="login-identifier-error"
              role="alert"
              className="px-1 text-xs font-medium text-rose-300"
            >
              {errors.identifier}
            </p>
          ) : null}
        </div>

        {/* Password */}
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
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) {
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              aria-label="Password"
              aria-invalid={Boolean(errors.password) || undefined}
              aria-describedby={
                errors.password ? "login-password-error" : undefined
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
              id="login-password-error"
              role="alert"
              className="px-1 text-xs font-medium text-rose-300"
            >
              {errors.password}
            </p>
          ) : null}
        </div>

        {/* Remember + Forgot Password Row */}
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            role="checkbox"
            aria-checked={rememberDevice}
            onClick={() => setRememberDevice((prev) => !prev)}
            className="inline-flex items-center gap-2.5 text-sm font-bold text-white focus-visible:outline-none"
          >
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors",
                rememberDevice
                  ? "border-[#F5C42E] bg-[#F5C42E] text-[#053835]"
                  : "border-[#2EE6B8] bg-transparent text-transparent"
              )}
            >
              <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
            </span>
            <span>Remember</span>
          </button>

          <Link
            href="/auth/forgot-password"
            className="text-sm font-bold text-[#F5C42E] transition-colors hover:text-[#FFE066]"
          >
            Forgot password?
          </Link>
        </div>

        {/* Golden Full-Width Login Button */}
        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#FFF2A6]/80 bg-gradient-to-b from-[#FFE159] via-[#F7BE26] to-[#E59E0B] text-base font-extrabold text-[#8A3B00] shadow-[0_8px_22px_rgba(245,184,46,0.35)] transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-65"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Logging in...</span>
            </>
          ) : (
            <span>Login</span>
          )}
        </button>
      </form>

      {/* Or Continue With Google */}
      <div className="space-y-4 pt-1">
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-white/25" aria-hidden="true" />
          <span className="text-xs font-bold tracking-wide text-white/90">
            Or Continue With
          </span>
          <span className="h-px flex-1 bg-white/25" aria-hidden="true" />
        </div>

        <GoogleSignInButton mode="login" />
      </div>
    </div>
  );
}
