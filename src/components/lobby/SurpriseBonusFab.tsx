"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Gift } from "lucide-react";

import { AssetImage } from "@/components/common/AssetImage";
import { CUSTOM_ASSETS } from "@/lib/custom-assets";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export function SurpriseBonusFab() {
  const pathname = usePathname();
  const setLuckyWheelOpen = useAppStore((state) => state.setLuckyWheelOpen);
  const [hiddenOnScroll, setHiddenOnScroll] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    let lastY = window.scrollY;
    let idleTimer: number | undefined;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const nearFooter = currentY + window.innerHeight >= docHeight - 260;

      if (nearFooter || currentY > lastY + 12) {
        setHiddenOnScroll(true);
      } else if (currentY < lastY - 8 && !nearFooter) {
        setHiddenOnScroll(false);
      }

      lastY = currentY;
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        const stillNearFooter =
          window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 260;
        if (!stillNearFooter) {
          setHiddenOnScroll(false);
        }
      }, 900);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
    };
  }, []);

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
      aria-label="Open BN911 Reward Center"
      className={cn(
        "fixed bottom-[84px] right-2.5 z-30 flex flex-col items-center transition-all duration-250 hover:scale-105 active:scale-95 lg:bottom-8 lg:right-5",
        hiddenOnScroll
          ? "pointer-events-none translate-y-4 opacity-0"
          : "translate-y-0 opacity-95"
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center">
        <AssetImage
          src={CUSTOM_ASSETS.GIFT_BOX_ANIM}
          alt="BN911 Rewards"
          width={44}
          height={44}
          eager
          className="h-11 w-11 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]"
          fallback={
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#FFD15C] bg-gradient-to-br from-[#F5B82E] to-[#D97706] text-[#042E2C] shadow-lg">
              <Gift className="h-5 w-5" aria-hidden="true" />
            </span>
          }
        />
      </div>
      <span className="-mt-1 rounded-full border border-[#FFD15C]/80 bg-gradient-to-r from-[#F59E0B] to-[#F5B82E] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#042E2C] shadow">
        Rewards
      </span>
    </button>
  );
}
