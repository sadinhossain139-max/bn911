"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Info, Smartphone, Globe, X } from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { toast } from "@/components/ui/toast";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { useAppStore } from "@/store/useAppStore";

const PUSH_PROMPT_KEY = "bn911_push_notif_decision_v1";
const APP_SHEET_SESSION_KEY = "bn911_app_sheet_dismissed_v1";
const TOP_BANNER_SESSION_KEY = "bn911_top_msg_dismissed_v1";

export function NotificationSystemOverlay() {
  const pathname = usePathname();
  const router = useRouter();

  const noticeBoardOpen = useAppStore((state) => state.noticeBoardOpen);
  const notifications = useAppStore((state) => state.notifications);
  const markNotificationRead = useAppStore(
    (state) => state.markNotificationRead
  );
  const setNotifications = useAppStore((state) => state.setNotifications);
  const setAppDownloadModalOpen = useAppStore(
    (state) => state.setAppDownloadModalOpen
  );

  const [topBannerDismissed, setTopBannerDismissed] = React.useState(true);
  const [pushSheetOpen, setPushSheetOpen] = React.useState(false);
  const [appSheetOpen, setAppSheetOpen] = React.useState(false);

  const unreadNotification = React.useMemo(
    () => notifications.find((n) => !n.read) ?? null,
    [notifications]
  );

  // Show top floating "New message" banner when unread notification exists (once per session)
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname !== "/") return;
    try {
      const dismissed = window.sessionStorage.getItem(TOP_BANNER_SESSION_KEY);
      if (dismissed === "1") return;
    } catch {
      // ignore storage errors
    }

    const timer = window.setTimeout(() => {
      setTopBannerDismissed(false);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  // Show Push Notification Opt-In Sheet on homepage after Announcement modal closes
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname !== "/" || noticeBoardOpen) return;

    let pushDecided = false;
    try {
      pushDecided = Boolean(window.localStorage.getItem(PUSH_PROMPT_KEY));
    } catch {
      pushDecided = false;
    }

    if (!pushDecided) {
      const timer = window.setTimeout(() => {
        setPushSheetOpen(true);
      }, 1200);
      return () => window.clearTimeout(timer);
    }

    // If push prompt was already decided, check if App Download bottom sheet should appear once per session
    let appDismissed = false;
    try {
      appDismissed =
        window.sessionStorage.getItem(APP_SHEET_SESSION_KEY) === "1";
    } catch {
      appDismissed = false;
    }
    if (!appDismissed) {
      const timer = window.setTimeout(() => {
        setAppSheetOpen(true);
      }, 1800);
      return () => window.clearTimeout(timer);
    }
  }, [pathname, noticeBoardOpen]);

  const dismissTopBanner = () => {
    setTopBannerDismissed(true);
    try {
      window.sessionStorage.setItem(TOP_BANNER_SESSION_KEY, "1");
    } catch {
      // ignore
    }
  };

  const handleTapTopBanner = () => {
    if (unreadNotification) {
      markNotificationRead(unreadNotification.id);
    }
    dismissTopBanner();
    router.push("/rewards");
  };

  const handlePushCancel = () => {
    setPushSheetOpen(false);
    try {
      window.localStorage.setItem(PUSH_PROMPT_KEY, "dismissed");
    } catch {
      // ignore
    }
  };

  const handlePushAgree = async () => {
    setPushSheetOpen(false);
    let permissionResult: string = "granted";
    try {
      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        typeof window.Notification.requestPermission === "function"
      ) {
        permissionResult = await window.Notification.requestPermission();
      }
      window.localStorage.setItem(PUSH_PROMPT_KEY, permissionResult);
    } catch {
      // ignore browser restrictions
    }

    const welcomeId = `bn911-push-${Date.now()}`;
    setNotifications([
      {
        id: welcomeId,
        title: "BN911 নোটিফিকেশন চালু হয়েছে!",
        message:
          "প্রতিদিনের এক্সক্লুসিভ বোনাস, ডেইলি সাইন-ইন ও প্রমো কোড আপডেট এখন সবার আগে পাবেন।",
        createdAt: new Date().toISOString(),
        read: false,
        category: "promo",
      },
      ...notifications,
    ]);
    setTopBannerDismissed(false);

    toast({
      title: "নোটিফিকেশন চালু করা হয়েছে",
      description: "নতুন বোনাস ও প্রমোশন আপডেট সরাসরি এখানে দেখতে পাবেন।",
      variant: "success",
    });
  };

  const dismissAppSheet = () => {
    setAppSheetOpen(false);
    try {
      window.sessionStorage.setItem(APP_SHEET_SESSION_KEY, "1");
    } catch {
      // ignore
    }
  };

  const handleOpenAppInstall = () => {
    dismissAppSheet();
    setAppDownloadModalOpen(true);
  };

  const topTitle = unreadNotification?.title ?? "New message";
  const topPreview =
    unreadNotification?.message ??
    "BN911-এ দৈনিক সাইন-ইন ও প্রমো কোড বোনাস আপডেট! আজকের অফার দেখতে ট্যাপ করুন।";

  return (
    <>
      {/* 1. Top Floating In-App Notification Toast Banner */}
      <AnimatePresence>
        {!topBannerDismissed && pathname === "/" ? (
          <motion.div
            initial={{ opacity: 0, y: -28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -28 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            role="status"
            aria-live="polite"
            className="fixed inset-x-2.5 top-2 z-[58] mx-auto max-w-md"
          >
            <div className="relative flex items-start gap-2.5 overflow-hidden rounded-xl border border-slate-200/90 bg-white/95 p-3 pl-3.5 text-slate-900 shadow-[0_10px_30px_rgba(15,23,42,0.28)] backdrop-blur-md">
              {/* Left blue vertical accent bar */}
              <span
                aria-hidden="true"
                className="absolute inset-y-2 left-1.5 w-1 rounded-full bg-[#2563EB]"
              />

              <button
                type="button"
                onClick={handleTapTopBanner}
                className="flex min-w-0 flex-1 items-start gap-2.5 text-left focus-visible:outline-none"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-sm">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-slate-900">
                    {topTitle === "New message" ? "New message" : `New message • ${topTitle}`}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11.5px] font-medium leading-snug text-slate-600">
                    {topPreview}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={dismissTopBanner}
                aria-label="Dismiss notification banner"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* 2. Dark Emerald Push Notification Opt-In Bottom Sheet */}
      <AnimatePresence>
        {pushSheetOpen ? (
          <div
            className="fixed inset-0 z-[62] flex items-end justify-center"
            role="dialog"
            aria-modal="true"
            aria-label="Enable BN911 Notifications"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handlePushCancel}
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
              aria-hidden="true"
            />

            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="relative z-10 w-full max-w-lg rounded-t-2xl border-t border-[#147169] bg-[#063A36] px-5 pb-6 pt-5 text-white shadow-2xl"
            >
              <div className="flex items-center gap-4">
                <span className="bn-logo-glow flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#F5B82E]/70 bg-[#042826] shadow-lg">
                  <AssetImage
                    src={CUSTOM_ASSETS.SITE_LOGO}
                    alt="BN911"
                    width={56}
                    height={56}
                    eager
                    className="h-full w-full object-cover"
                    fallback={
                      <span className="font-display text-sm font-black text-[#F5B82E]">
                        BN911
                      </span>
                    }
                  />
                </span>
                <p className="text-sm font-semibold leading-snug text-white/95">
                  Turn on notifications to claim your exclusive bonus instantly.
                </p>
              </div>

              <div className="mt-5 flex items-center justify-end gap-4">
                <button
                  type="button"
                  onClick={handlePushCancel}
                  className="px-3 py-2 text-sm font-semibold text-white/80 transition-colors hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handlePushAgree()}
                  className="rounded-lg bg-gradient-to-b from-[#FFD84D] to-[#E5A00D] px-7 py-2 text-sm font-extrabold text-[#111827] shadow-md transition-transform active:scale-95"
                >
                  Agree
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* 3. Frosted White App Download Bottom Sheet */}
      <AnimatePresence>
        {appSheetOpen && !pushSheetOpen ? (
          <div
            className="fixed inset-0 z-[61] flex items-end justify-center lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="BN911 App Download"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={dismissAppSheet}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
              aria-hidden="true"
            />

            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="relative z-10 w-full max-w-lg rounded-t-2xl border-t border-white/80 bg-white/95 px-4 pb-5 pt-4 text-slate-900 shadow-2xl backdrop-blur-md"
            >
              <button
                type="button"
                onClick={dismissAppSheet}
                aria-label="Close app download prompt"
                className="absolute right-3.5 top-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-400/80 text-white transition-colors hover:bg-slate-500"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-3 pr-8">
                <span className="bn-logo-glow flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#F5B82E] bg-[#063634] shadow-md">
                  <AssetImage
                    src={CUSTOM_ASSETS.SITE_LOGO}
                    alt="BN911 App"
                    width={56}
                    height={56}
                    eager
                    className="h-full w-full object-cover"
                    fallback={
                      <span className="font-display text-sm font-black text-[#F5B82E]">
                        BN911
                      </span>
                    }
                  />
                </span>
                <div>
                  <p className="text-base font-extrabold text-[#D9820B]">
                    APP ডাউনলোড করুন ~ ৳999
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    BN911 ফাস্ট মোবাইল অ্যাপ ও ওয়েব-অ্যাপ
                  </p>
                </div>
              </div>

              <div className="mt-3 border-t border-slate-200/80 pt-3 text-center">
                <button
                  type="button"
                  onClick={dismissAppSheet}
                  className="text-sm font-bold text-[#0EA5E9] underline underline-offset-2 hover:text-[#0284C7]"
                >
                  Keep using the browser
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="relative">
                  <span className="pointer-events-none absolute -top-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                    Enjoy more benefits!
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenAppInstall}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1D72E8] text-sm font-extrabold text-white shadow-md transition-transform active:scale-[0.98]"
                  >
                    <Smartphone className="h-4 w-4" aria-hidden="true" />
                    <span>APP</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleOpenAppInstall}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#1D72E8] bg-white text-sm font-extrabold text-[#1D72E8] transition-colors hover:bg-blue-50 active:scale-[0.98]"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  <span>WEB-APP</span>
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
