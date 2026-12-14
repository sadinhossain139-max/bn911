"use client";

import * as React from "react";
import { Shield, Star, X, Zap } from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { useAppStore } from "@/store/useAppStore";

const DISMISS_STORAGE_KEY = "bn911_app_strip_dismissed";

export function AppDownloadStrip() {
  const setAppDownloadModalOpen = useAppStore(
    (state) => state.setAppDownloadModalOpen
  );
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    try {
      const dismissed = window.sessionStorage.getItem(DISMISS_STORAGE_KEY);
      if (dismissed !== "1") {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, "1");
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="w-full border-b border-[#0F5E59] bg-[#04302E] px-2.5 py-2 text-white sm:px-4">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F5B82E]/50 bg-[#042624] shadow-sm">
            <AssetImage
              src={CUSTOM_ASSETS.SITE_LOGO}
              alt="BN911 App"
              width={38}
              height={38}
              eager
              className="h-full w-full object-cover"
              fallback={
                <span className="relative flex h-full w-full items-center justify-center text-[#F5B82E]">
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  <Zap
                    className="absolute h-2 w-2 fill-[#FFD15C] text-[#FFD15C]"
                    aria-hidden="true"
                  />
                </span>
              }
            />
          </span>

          <div className="min-w-0 space-y-0.5 leading-tight">
            <p className="truncate font-display text-xs font-extrabold tracking-tight text-[#F5B82E] sm:text-sm">
              APP UP TO ৳999 &gt;&gt;&gt;
            </p>
            <div
              className="flex items-center gap-0.5 text-[#FACC15]"
              aria-label="5 out of 5 stars"
            >
              {Array.from({ length: 5 }).map((_, idx) => (
                <Star key={idx} className="h-3 w-3 fill-current" aria-hidden="true" />
              ))}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setAppDownloadModalOpen(true)}
            className="rounded-lg bg-gradient-to-b from-[#FFE359] to-[#F5B800] px-4 py-1.5 text-xs font-black text-[#9A3412] shadow-md transition-transform hover:brightness-105 active:scale-95"
          >
            Download
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close app download banner"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/25 text-[#042726] transition-colors hover:bg-white/40"
          >
            <X className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
