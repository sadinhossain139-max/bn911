import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind CSS classes safely using clsx and tailwind-merge.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export interface FormatBDTOptions {
  /** Number of decimal places to display. Defaults to 2 (or up to 1 in compact mode). */
  decimals?: number;
  /** Format large amounts compactly (e.g. ৳1.2K, ৳2.5M). Defaults to false. */
  compact?: boolean;
  /** Prefix positive non-zero amounts with '+'. Defaults to false. */
  showSign?: boolean;
}

const BDT_SYMBOL = "৳";

/**
 * Formats a numeric amount strictly in Bangladeshi Taka (৳) with comma separators.
 * BN911 is single-currency BDT only.
 */
export function formatBDT(
  amount: number,
  options: FormatBDTOptions = {}
): string {
  const { decimals, compact = false, showSign = false } = options;

  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const isNegative = safeAmount < 0;
  const absAmount = Math.abs(safeAmount);
  const sign = isNegative ? "-" : showSign && safeAmount > 0 ? "+" : "";

  if (compact) {
    const compactDecimals = decimals ?? 1;
    const formatted = new Intl.NumberFormat("en-US", {
      notation: "compact",
      compactDisplay: "short",
      minimumFractionDigits: decimals !== undefined ? decimals : 0,
      maximumFractionDigits: compactDecimals,
    }).format(absAmount);

    return `${sign}${BDT_SYMBOL}${formatted}`;
  }

  const fractionDigits = decimals ?? 2;
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(absAmount);

  return `${sign}${BDT_SYMBOL}${formatted}`;
}
