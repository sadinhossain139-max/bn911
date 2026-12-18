import type { Game, PlayableGameCategory } from "@/lib/types";

const SLUG_PNG_ARTWORK: Record<string, string> = {
  "super-ace": "/assets/games/super-ace.png",
  "gates-of-olympus": "/assets/games/gates-of-olympus.png",
  "aviator-x": "/assets/games/aviator-x.png",
  "lightning-roulette": "/assets/games/lightning-roulette.png",
  "fortune-tiger": "/assets/games/fortune-tiger.png",
  "fortune-gems": "/assets/games/fortune-tiger.png",
  "lucky-neko": "/assets/games/fortune-tiger.png",
  "golden-empire": "/assets/games/super-ace.png",
  "sweet-bonanza": "/assets/games/sweet-bonanza.png",
  "starlight-princess": "/assets/games/sweet-bonanza.png",
  "live-baccarat-squeeze": "/assets/games/live-baccarat-squeeze.png",
  "blackjack-vip": "/assets/games/live-baccarat-squeeze.png",
  "teen-patti-live": "/assets/games/teen-patti-live.png",
  "andar-bahar": "/assets/games/teen-patti-live.png",
  "mahjong-ways-2": "/assets/games/mahjong-ways-2.png",
  "boxing-king": "/assets/games/dragon-tiger.png",
  "mines-pro": "/assets/games/mines-pro.png",
  "plinko-x": "/assets/games/mines-pro.png",
  "chaos-crew-ii": "/assets/games/mines-pro.png",
  "dragon-tiger": "/assets/games/dragon-tiger.png",
  "wanted-dead-or-a-wild": "/assets/games/dragon-tiger.png",
  "cricket-live-exchange": "/assets/games/cricket-live-exchange.png",
  "football-live-odds": "/assets/games/cricket-live-exchange.png",
};

const CATEGORY_PNG_POOL: Record<PlayableGameCategory, string[]> = {
  slots: [
    "/assets/games/super-ace.png",
    "/assets/games/gates-of-olympus.png",
    "/assets/games/fortune-tiger.png",
    "/assets/games/sweet-bonanza.png",
    "/assets/games/mahjong-ways-2.png",
  ],
  "live-casino": [
    "/assets/games/lightning-roulette.png",
    "/assets/games/live-baccarat-squeeze.png",
    "/assets/games/teen-patti-live.png",
  ],
  crash: [
    "/assets/games/aviator-x.png",
    "/assets/games/mines-pro.png",
  ],
  casino: [
    "/assets/games/dragon-tiger.png",
    "/assets/games/live-baccarat-squeeze.png",
    "/assets/games/teen-patti-live.png",
  ],
  sports: ["/assets/games/cricket-live-exchange.png"],
};

function hashSlug(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Detects SVG placeholder data URIs or missing local paths so GameCard always
 * upgrades to our crisp real PNG cover artwork in public/assets/games/*.png.
 */
export function isLikelyBrokenThumbnail(url: string | undefined | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (
    trimmed.startsWith("data:image/svg+xml") ||
    trimmed.startsWith("/thumbs/")
  ) {
    return true;
  }
  // Treat unverified /assets/games/* paths as needing our verified local PNG map
  if (trimmed.startsWith("/assets/games/")) {
    const known = new Set(Object.values(SLUG_PNG_ARTWORK));
    return !known.has(trimmed);
  }
  return false;
}

/**
 * Resolves a real PNG game cover poster from public/assets/games/*.png
 * deterministically by game slug and category.
 */
export function getGameFallbackArtwork(
  game: Pick<Game, "title" | "provider" | "category" | "accentColor" | "slug">
): string {
  const exact = SLUG_PNG_ARTWORK[game.slug];
  if (exact) return exact;

  const pool = CATEGORY_PNG_POOL[game.category] ?? CATEGORY_PNG_POOL.slots;
  const idx = hashSlug(game.slug || game.title) % pool.length;
  return pool[idx];
}
