"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Phone } from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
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
import { toast } from "@/components/ui/toast";
import { IS_LIVE_API, login } from "@/lib/api";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { useAppStore } from "@/store/useAppStore";

interface LoginErrors {
  identifier?: string;
  password?: string;
}

function validateIdentifier(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) {
    return "আপনার মোবাইল নম্বর (017XXXXXXXX) বা ইউজার আইডি লিখুন।";
  }

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const normalizedPhone = value.replace(/[\s\-()]+/g, "");
  const isBdMobile = /^(?:\+?880|0)?1[3-9]\d{8}$/.test(normalizedPhone);
  const isAccountNumber = /^\d{6,16}$/.test(value);
  const isUsername = /^[a-zA-Z0-9_]{3,24}$/.test(value);

  if (!isEmail && !isBdMobile && !isAccountNumber && !isUsername) {
    return "সঠিক মোবাইল নম্বর (017XXXXXXXX), ইউজার আইডি (911XXXXX), বা ইউজারনেম দিন।";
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

  const handleForgotPassword = () => {
    toast({
      title: "পাসওয়ার্ড রিকভারি",
      description:
        "পাসওয়ার্ড রিসেট করতে আমাদের সাপোর্ট সেন্টারে যোগাযোগ করুন।",
      variant: "info",
    });
  };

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
        <CardTitle className="text-2xl">BN911-এ লগইন করুন</CardTitle>
        <CardDescription>
          আপনার মোবাইল নম্বর বা ইউজার আইডি দিয়ে BDT ওয়ালেট ও ক্যাসিনো লবিতে
          প্রবেশ করুন।
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Identifier (Phone-First) */}
          <div className="space-y-1.5">
            <label
              htmlFor="login-identifier"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              মোবাইল নম্বর বা ইউজার আইডি
            </label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                placeholder="017XXXXXXXX / 911XXXXX"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (errors.identifier) {
                    setErrors((prev) => ({ ...prev, identifier: undefined }));
                  }
                }}
                error={Boolean(errors.identifier)}
                aria-describedby={
                  errors.identifier ? "login-identifier-error" : undefined
                }
                className="pl-9"
              />
            </div>
            {errors.identifier ? (
              <p
                id="login-identifier-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.identifier}
              </p>
            ) : null}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                পাসওয়ার্ড
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-xs font-medium text-primary hover:underline"
              >
                পাসওয়ার্ড ভুলে গেছেন?
              </button>
            </div>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="আপনার পাসওয়ার্ড লিখুন"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                error={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "login-password-error" : undefined
                }
                className="pl-9 pr-10"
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
            {errors.password ? (
              <p
                id="login-password-error"
                role="alert"
                className="text-xs text-danger"
              >
                {errors.password}
              </p>
            ) : null}
          </div>

          {/* Remember device */}
          <div className="flex items-center gap-2.5 pt-0.5">
            <input
              id="login-remember"
              type="checkbox"
              checked={rememberDevice}
              onChange={(e) => setRememberDevice(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-emerald-600"
            />
            <label
              htmlFor="login-remember"
              className="text-xs text-muted-foreground select-none"
            >
              এই ডিভাইসে লগইন মনে রাখুন
            </label>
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
                লগইন হচ্ছে...
              </>
            ) : (
              "লগইন করুন"
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-border/70 pt-4">
        <p className="text-sm text-muted-foreground">
          BN911-এ নতুন?{" "}
          <Link
            href="/auth/register"
            className="font-semibold text-primary hover:underline"
          >
            নতুন অ্যাকাউন্ট তৈরি করুন
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
