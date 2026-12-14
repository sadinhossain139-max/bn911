"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Gift } from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { useAppStore } from "@/store/useAppStore";

export function SurpriseBonusFab() {
  const pathname = usePathname();
  const setLuckyWheelOpen = useAppStore((state) => state.setLuckyWheelOpen);

  // Hidden inside Responsible Gaming, Admin, Member Center, Rewards Hub, and Full-Screen Games
  if (
    pathname.startsWith("/responsible-gaming") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/rewards") ||
    pathname.startsWith("/game/")
  ) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => setLuckyWheelOpen(true)}
      aria-label="Open BN911 Lucky Spin & Rewards"
      className="fixed bottom-[132px] right-2.5 z-30 flex flex-col items-center transition-transform hover:scale-105 active:scale-95 lg:bottom-24 lg:right-5"
    >
      <div className="flex h-14 w-14 items-center justify-center">
        <AssetImage
          src={CUSTOM_ASSETS.GIFT_BOX_ANIM}
          alt="BN911 Surprise Bonus"
          width={56}
          height={56}
          eager
          className="h-14 w-14 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)]"
          fallback={
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#FFD15C] bg-gradient-to-br from-[#F5B82E] to-[#D97706] text-[#042E2C] shadow-lg">
              <Gift className="h-6 w-6" aria-hidden="true" />
            </span>
          }
        />
      </div>
      <span className="-mt-1.5 rounded-full border border-[#FFD15C]/80 bg-gradient-to-r from-[#F59E0B] to-[#F5B82E] px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-[#042E2C] shadow">
        Bonus
      </span>
    </button>
  );
}
