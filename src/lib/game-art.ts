import type { Game, PlayableGameCategory } from "@/lib/types";

interface CategoryPalette {
  bgFrom: string;
  bgMid: string;
  bgTo: string;
  label: string;
}

const CATEGORY_PALETTE: Record<PlayableGameCategory, CategoryPalette> = {
  slots: {
    bgFrom: "#1E1B4B",
    bgMid: "#312E81",
    bgTo: "#0F172A",
    label: "SLOTS",
  },
  "live-casino": {
    bgFrom: "#4C0519",
    bgMid: "#881337",
    bgTo: "#1E1B4B",
    label: "LIVE CASINO",
  },
  crash: {
    bgFrom: "#064E3B",
    bgMid: "#065F46",
    bgTo: "#0F172A",
    label: "CRASH",
  },
  casino: {
    bgFrom: "#172554",
    bgMid: "#1E3A8A",
    bgTo: "#0F172A",
    label: "CASINO",
  },
  sports: {
    bgFrom: "#052E16",
    bgMid: "#14532D",
    bgTo: "#0F172A",
    label: "SPORTS",
  },
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getTitleMonogram(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "BN";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function getCategoryEmblemSvg(
  category: PlayableGameCategory,
  accent: string
): string {
  switch (category) {
    case "slots":
      return `
        <rect x="234" y="34" width="38" height="58" rx="9" fill="#FFFFFF" fill-opacity="0.09" stroke="${accent}" stroke-opacity="0.65" stroke-width="1.6"/>
        <rect x="280" y="24" width="40" height="68" rx="9" fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-opacity="0.9" stroke-width="1.8"/>
        <rect x="328" y="34" width="38" height="58" rx="9" fill="#FFFFFF" fill-opacity="0.09" stroke="${accent}" stroke-opacity="0.65" stroke-width="1.6"/>
        <circle cx="253" cy="63" r="9" fill="${accent}" fill-opacity="0.75"/>
        <polygon points="300,42 312,58 300,74 288,58" fill="#FDE047"/>
        <circle cx="347" cy="63" r="9" fill="${accent}" fill-opacity="0.75"/>
      `;
    case "live-casino":
      return `
        <circle cx="306" cy="66" r="46" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2.2" stroke-dasharray="7 5"/>
        <circle cx="306" cy="66" r="30" fill="${accent}" fill-opacity="0.22" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="1.6"/>
        <circle cx="306" cy="66" r="10" fill="#FDE047"/>
        <rect x="242" y="24" width="44" height="18" rx="9" fill="#EF4444"/>
        <circle cx="252" cy="33" r="3.2" fill="#FFFFFF"/>
        <text x="260" y="36.5" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="9" font-weight="800">LIVE</text>
      `;
    case "crash":
      return `
        <path d="M214 112 Q272 104 314 64 T370 26" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
        <path d="M214 112 Q272 104 314 64 T370 26 L370 120 L214 120 Z" fill="${accent}" fill-opacity="0.22"/>
        <polygon points="374,20 356,28 368,38" fill="#FDE047"/>
        <circle cx="314" cy="64" r="5" fill="#FFFFFF"/>
      `;
    case "casino":
      return `
        <rect x="252" y="28" width="48" height="68" rx="9" transform="rotate(-11 276 62)" fill="#0F172A" stroke="${accent}" stroke-opacity="0.75" stroke-width="1.8"/>
        <rect x="296" y="30" width="48" height="68" rx="9" transform="rotate(9 320 64)" fill="${accent}" fill-opacity="0.24" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="1.8"/>
        <polygon points="320,48 332,64 320,80 308,64" fill="#FDE047"/>
      `;
    case "sports":
      return `
        <rect x="226" y="30" width="142" height="76" rx="12" fill="#FFFFFF" fill-opacity="0.08" stroke="${accent}" stroke-opacity="0.65" stroke-width="1.8"/>
        <line x1="297" y1="30" x2="297" y2="106" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.5"/>
        <circle cx="297" cy="68" r="18" fill="none" stroke="${accent}" stroke-opacity="0.85" stroke-width="1.8"/>
        <circle cx="297" cy="68" r="5" fill="#FDE047"/>
      `;
  }
}

/**
 * Detects empty or placeholder local asset paths (such as /assets/games/* or /thumbs/*)
 * that do not exist in public/ so GameCard immediately renders crisp SVG cover art
 * without flashing a broken image icon.
 */
export function isLikelyBrokenThumbnail(url: string | undefined | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/assets/games/") || trimmed.startsWith("/thumbs/")) {
    return true;
  }
  return false;
}

/**
 * Generates a vibrant, deterministic local SVG poster card for any BN911 game.
 */
export function getGameFallbackArtwork(
  game: Pick<Game, "title" | "provider" | "category" | "accentColor" | "slug">
): string {
  const palette = CATEGORY_PALETTE[game.category] ?? CATEGORY_PALETTE.slots;
  const accent =
    game.accentColor && /^#[0-9a-fA-F]{3,8}$/.test(game.accentColor)
      ? game.accentColor
      : "#10B981";
  const monogram = escapeXml(getTitleMonogram(game.title));
  const safeTitle = escapeXml(
    game.title.length > 21 ? `${game.title.slice(0, 20)}…` : game.title
  );
  const safeProvider = escapeXml((game.provider || "BN911").toUpperCase());
  const safeCategory = escapeXml(palette.label);
  const emblem = getCategoryEmblemSvg(game.category, accent);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.bgFrom}"/>
      <stop offset="55%" stop-color="${palette.bgMid}"/>
      <stop offset="100%" stop-color="${palette.bgTo}"/>
    </linearGradient>
    <radialGradient id="spot" cx="52%" cy="35%" r="64%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.52"/>
      <stop offset="55%" stop-color="${accent}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="goldGlow" cx="50%" cy="76%" r="55%">
      <stop offset="0%" stop-color="#F5B82E" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#F5B82E" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="pill" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#F5B82E"/>
      <stop offset="100%" stop-color="#FFD15C"/>
    </linearGradient>
    <linearGradient id="vignette" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#031B1A" stop-opacity="0"/>
      <stop offset="55%" stop-color="#031B1A" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#021413" stop-opacity="0.94"/>
    </linearGradient>
  </defs>
  <rect width="300" height="400" fill="url(#bg)"/>
  <rect width="300" height="400" fill="url(#spot)"/>
  <rect width="300" height="400" fill="url(#goldGlow)"/>
  <g opacity="0.11" stroke="#FFD15C" stroke-width="1">
    <circle cx="150" cy="148" r="98" fill="none"/>
    <circle cx="150" cy="148" r="134" fill="none" stroke-dasharray="4 6"/>
    <line x1="0" y1="88" x2="300" y2="88"/>
    <line x1="0" y1="220" x2="300" y2="220"/>
  </g>
  <rect x="10" y="10" width="280" height="380" rx="18" fill="none" stroke="#FFD15C" stroke-opacity="0.22" stroke-width="1.2"/>
  <g transform="translate(-145, 58) scale(1.02)" opacity="0.88">
    ${emblem}
  </g>
  <rect x="104" y="104" width="92" height="92" rx="26" fill="#042624" fill-opacity="0.78" stroke="#FFD15C" stroke-opacity="0.72" stroke-width="2"/>
  <rect x="110" y="110" width="80" height="80" rx="20" fill="${accent}" fill-opacity="0.2"/>
  <text x="150" y="162" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="34" font-weight="900" letter-spacing="1">${monogram}</text>
  <rect x="92" y="218" width="116" height="22" rx="11" fill="url(#pill)"/>
  <text x="150" y="232.5" text-anchor="middle" fill="#042624" font-family="system-ui, -apple-system, sans-serif" font-size="9.5" font-weight="900" letter-spacing="1">${safeCategory}</text>
  <text x="150" y="264" text-anchor="middle" fill="#FFD15C" fill-opacity="0.85" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="800" letter-spacing="1.4">${safeProvider}</text>
  <rect width="300" height="400" fill="url(#vignette)"/>
  <text x="150" y="294" text-anchor="middle" fill="#FFFFFF" fill-opacity="0.16" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="800" letter-spacing="0.4">${safeTitle}</text>
</svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
