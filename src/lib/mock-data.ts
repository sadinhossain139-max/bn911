import type {
  CrashBet,
  CrashRound,
  Game,
  HeroSlide,
  LiveWinner,
  NotificationItem,
  PlayableGameCategory,
  Promotion,
  Provider,
  ResponsibleGamingSettings,
  Transaction,
  UserProfile,
  VipTier,
  WalletBalance,
} from "./types";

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

function getCategoryMotifSvg(
  category: PlayableGameCategory,
  accent: string
): string {
  switch (category) {
    case "slots":
      return `
        <rect x="228" y="34" width="38" height="54" rx="8" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.5"/>
        <rect x="274" y="26" width="38" height="62" rx="8" fill="${accent}" fill-opacity="0.2" stroke="${accent}" stroke-opacity="0.6" stroke-width="1.5"/>
        <rect x="320" y="34" width="38" height="54" rx="8" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.5"/>
        <circle cx="247" cy="61" r="8" fill="${accent}" fill-opacity="0.65"/>
        <polygon points="293,45 304,61 293,77 282,61" fill="${accent}" fill-opacity="0.85"/>
        <circle cx="339" cy="61" r="8" fill="${accent}" fill-opacity="0.65"/>
      `;
    case "live-casino":
      return `
        <circle cx="305" cy="62" r="42" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="6 5"/>
        <circle cx="305" cy="62" r="28" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.65" stroke-width="1.5"/>
        <circle cx="305" cy="62" r="9" fill="${accent}" fill-opacity="0.85"/>
        <circle cx="256" cy="36" r="5" fill="#EF4444"/>
      `;
    case "crash":
      return `
        <path d="M214 102 Q272 96 312 58 T366 26" fill="none" stroke="${accent}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M214 102 Q272 96 312 58 T366 26 L366 108 L214 108 Z" fill="${accent}" fill-opacity="0.14"/>
        <polygon points="366,20 354,28 364,34" fill="${accent}"/>
      `;
    case "casino":
      return `
        <rect x="250" y="26" width="46" height="64" rx="8" transform="rotate(-10 273 58)" fill="#141926" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.5"/>
        <rect x="292" y="28" width="46" height="64" rx="8" transform="rotate(8 315 60)" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-opacity="0.8" stroke-width="1.5"/>
        <polygon points="315,46 325,60 315,74 305,60" fill="${accent}" fill-opacity="0.9"/>
      `;
    case "sports":
      return `
        <rect x="226" y="28" width="136" height="72" rx="10" fill="${accent}" fill-opacity="0.09" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.5"/>
        <line x1="294" y1="28" x2="294" y2="100" stroke="${accent}" stroke-opacity="0.4" stroke-width="1.5"/>
        <circle cx="294" cy="64" r="16" fill="none" stroke="${accent}" stroke-opacity="0.65" stroke-width="1.5"/>
        <circle cx="294" cy="64" r="4" fill="${accent}"/>
      `;
  }
}

/**
 * Generates a deterministic, offline-safe SVG data URI thumbnail for any game.
 */
export function createGameThumbnailUri(params: {
  title: string;
  provider: string;
  category: PlayableGameCategory;
  accentColor: string;
}): string {
  const { title, provider, category, accentColor } = params;
  const monogram = escapeXml(getTitleMonogram(title));
  const safeTitle = escapeXml(title.length > 22 ? `${title.slice(0, 21)}…` : title);
  const safeProvider = escapeXml(provider.toUpperCase());
  const safeCategory = escapeXml(category.replace("-", " ").toUpperCase());
  const motif = getCategoryMotifSvg(category, accentColor);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B0E14"/>
      <stop offset="55%" stop-color="#141926"/>
      <stop offset="100%" stop-color="#1C2333"/>
    </linearGradient>
    <radialGradient id="glow" cx="78%" cy="24%" r="60%">
      <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="${accentColor}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="240" fill="url(#bg)"/>
  <rect width="400" height="240" fill="url(#glow)"/>
  <path d="M0 190 L400 130 L400 240 L0 240 Z" fill="#0B0E14" fill-opacity="0.55"/>
  ${motif}
  <rect x="24" y="24" width="54" height="54" rx="12" fill="#0B0E14" fill-opacity="0.82" stroke="${accentColor}" stroke-opacity="0.7" stroke-width="1.5"/>
  <text x="51" y="59" text-anchor="middle" fill="${accentColor}" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700">${monogram}</text>
  <rect x="24" y="138" width="112" height="22" rx="6" fill="${accentColor}" fill-opacity="0.16" stroke="${accentColor}" stroke-opacity="0.4"/>
  <text x="80" y="153" text-anchor="middle" fill="${accentColor}" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="700" letter-spacing="1">${safeCategory}</text>
  <text x="24" y="192" fill="#F8FAFC" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700">${safeTitle}</text>
  <text x="24" y="216" fill="#94A3B8" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" letter-spacing="1.4">${safeProvider}</text>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

type RawGameSeed = Omit<Game, "thumbnailUrl" | "launchUrl">;

const RAW_GAME_SEEDS: RawGameSeed[] = [
  {
    id: "gm-01",
    slug: "super-ace",
    title: "Super Ace",
    provider: "JILI",
    providerSlug: "jili",
    category: "slots",
    accentColor: "#F5C542",
    rtp: 97.0,
    volatility: "Medium",
    badge: "HOT",
    isFeatured: true,
    isPopular: true,
    minBetBDT: 10,
    maxBetBDT: 25000,
    description:
      "Classic card-themed cascading reel slot featuring golden symbols that transform into wild jokers during consecutive combos.",
    rulesSummary:
      "1,024 ways to win. Cascading wins increment the combo multiplier up to 5x in base play and 10x in Free Games.",
  },
  {
    id: "gm-02",
    slug: "fortune-gems",
    title: "Fortune Gems",
    provider: "JILI",
    providerSlug: "jili",
    category: "slots",
    accentColor: "#00E5FF",
    rtp: 97.0,
    volatility: "Low",
    badge: "HOT",
    isFeatured: true,
    isPopular: true,
    minBetBDT: 10,
    maxBetBDT: 20000,
    description:
      "Fast-paced 3x3 gem reel slot paired with a dedicated 4th multiplier reel for clear, crisp payouts on every spin.",
    rulesSummary:
      "5 fixed paylines. Every winning line is multiplied by the highlighted value on the 4th multiplier reel (1x to 15x).",
  },
  {
    id: "gm-03",
    slug: "aviator",
    title: "Aviator",
    provider: "Spribe",
    providerSlug: "spribe",
    category: "crash",
    accentColor: "#EF4444",
    rtp: 97.0,
    volatility: "High",
    badge: "HOT",
    isFeatured: true,
    isPopular: true,
    minBetBDT: 20,
    maxBetBDT: 50000,
    description:
      "Shared multiplayer crash curve where an ascending aircraft drives a live multiplier until fly-away.",
    rulesSummary:
      "Place one or two bets before takeoff and cash out before the multiplier crashes. Outcomes are settled via shared server rounds.",
  },
  {
    id: "gm-04",
    slug: "crazy-time",
    title: "Crazy Time",
    provider: "Evolution",
    providerSlug: "evolution",
    category: "live-casino",
    accentColor: "#A855F7",
    rtp: 96.08,
    volatility: "High",
    badge: "HOT",
    isFeatured: true,
    isPopular: true,
    minBetBDT: 50,
    maxBetBDT: 100000,
    description:
      "Interactive live money-wheel game show featuring Top Slot multipliers and four studio bonus rounds.",
    rulesSummary:
      "Wager on numbers (1, 2, 5, 10) or bonus segments (Coin Flip, Cash Hunt, Pachinko, Crazy Time) before the wheel spins.",
  },
  {
    id: "gm-05",
    slug: "gates-of-olympus",
    title: "Gates of Olympus",
    provider: "Pragmatic Play",
    providerSlug: "pragmatic-play",
    category: "slots",
    accentColor: "#38BDF8",
    rtp: 96.5,
    volatility: "High",
    badge: "HOT",
    isFeatured: true,
    isPopular: true,
    minBetBDT: 20,
    maxBetBDT: 30000,
    description:
      "6x5 pay-anywhere mythological slot with tumbling reels and random multiplier orbs up to 500x.",
    rulesSummary:
      "Land 8+ matching symbols anywhere on the grid to win. Four or more scatters award 15 Free Spins with cumulative multipliers.",
  },
  {
    id: "gm-06",
    slug: "sweet-bonanza",
    title: "Sweet Bonanza",
    provider: "Pragmatic Play",
    providerSlug: "pragmatic-play",
    category: "slots",
    accentColor: "#F472B6",
    rtp: 96.48,
    volatility: "Medium",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 20,
    maxBetBDT: 25000,
    description:
      "Vibrant cluster-tumble slot with candy bomb multipliers during Free Spins.",
    rulesSummary:
      "8+ identical symbols pay anywhere on the 6x5 board. Rainbow bombs multiply the total tumble payout.",
  },
  {
    id: "gm-07",
    slug: "lightning-roulette",
    title: "Lightning Roulette",
    provider: "Evolution",
    providerSlug: "evolution",
    category: "live-casino",
    accentColor: "#F5C542",
    rtp: 97.3,
    volatility: "High",
    badge: "EXCLUSIVE",
    isFeatured: true,
    isPopular: true,
    minBetBDT: 50,
    maxBetBDT: 150000,
    description:
      "European live roulette electrified with 1 to 5 Lucky Numbers boosted by random 50x–500x multipliers each spin.",
    rulesSummary:
      "Single-zero European wheel. Straight-up bets on Lucky Numbers receive boosted payouts; standard inside/outside rules apply.",
  },
  {
    id: "gm-08",
    slug: "live-baccarat-squeeze",
    title: "Live Baccarat Squeeze",
    provider: "Evolution",
    providerSlug: "evolution",
    category: "live-casino",
    accentColor: "#22C55E",
    rtp: 98.94,
    volatility: "Low",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 100,
    maxBetBDT: 250000,
    description:
      "Studio baccarat table with multi-angle card squeeze reveals and full Bead Road & Big Road scorecards.",
    rulesSummary:
      "Bet on Player, Banker, or Tie, plus optional Pair side bets. Closest hand to 9 wins.",
  },
  {
    id: "gm-09",
    slug: "teen-patti-live",
    title: "Teen Patti Live",
    provider: "JDB",
    providerSlug: "jdb",
    category: "live-casino",
    accentColor: "#FB923C",
    rtp: 96.63,
    volatility: "Medium",
    badge: "HOT",
    isFeatured: true,
    isPopular: true,
    minBetBDT: 50,
    maxBetBDT: 100000,
    description:
      "South Asian 3-card studio classic played live with optional Pair Plus and 6-Card Bonus side markets.",
    rulesSummary:
      "Compare 3-card poker rankings against the dealer. Trail (three of a kind) is the highest hand.",
  },
  {
    id: "gm-10",
    slug: "andar-bahar",
    title: "Andar Bahar",
    provider: "JDB",
    providerSlug: "jdb",
    category: "casino",
    accentColor: "#14B8A6",
    rtp: 97.85,
    volatility: "Low",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 50,
    maxBetBDT: 100000,
    description:
      "Fast traditional card-matching table game where players predict whether the Joker card appears on Andar or Bahar.",
    rulesSummary:
      "A middle Joker card is dealt first. Cards alternate between Andar and Bahar until a matching rank lands.",
  },
  {
    id: "gm-11",
    slug: "mines-pro",
    title: "Mines Pro",
    provider: "Spribe",
    providerSlug: "spribe",
    category: "crash",
    accentColor: "#00E5FF",
    rtp: 97.0,
    volatility: "Medium",
    badge: "NEW",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 10,
    maxBetBDT: 40000,
    description:
      "Tactical 5x5 grid instant game where each safe gem uncovered increases your cashout multiplier.",
    rulesSummary:
      "Choose 1 to 20 mines before starting. Uncover stars to climb the multiplier ladder and cash out at any step.",
  },
  {
    id: "gm-12",
    slug: "plinko-x",
    title: "Plinko X",
    provider: "Spribe",
    providerSlug: "spribe",
    category: "crash",
    accentColor: "#22C55E",
    rtp: 97.0,
    volatility: "Medium",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 10,
    maxBetBDT: 30000,
    description:
      "Peg-board drop game with selectable risk profiles (Low, Medium, High) and 12 to 16 rows.",
    rulesSummary:
      "Release balls from the apex; each landing pocket pays its displayed multiplier instantly.",
  },
  {
    id: "gm-13",
    slug: "cricket-live-exchange",
    title: "Cricket Live Exchange",
    provider: "BN911 Sports",
    providerSlug: "bn911-sports",
    category: "sports",
    accentColor: "#22C55E",
    badge: "HOT",
    rtp: 96.2,
    volatility: "Medium",
    isFeatured: true,
    isPopular: true,
    minBetBDT: 50,
    maxBetBDT: 200000,
    description:
      "Ball-by-ball live markets for BPL, IPL, and international cricket with instant match-winner and over-run lines.",
    rulesSummary:
      "Odds refresh between deliveries. Settled according to official match scorecards.",
  },
  {
    id: "gm-14",
    slug: "football-live-odds",
    title: "Football Live Odds",
    provider: "BN911 Sports",
    providerSlug: "bn911-sports",
    category: "sports",
    accentColor: "#38BDF8",
    rtp: 95.8,
    volatility: "Medium",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 50,
    maxBetBDT: 200000,
    description:
      "Pre-match and in-play football markets covering Premier League, Champions League, and Asian fixtures.",
    rulesSummary:
      "Supports 1X2, Asian Handicap, Over/Under goals, and Both Teams to Score markets.",
  },
  {
    id: "gm-15",
    slug: "blackjack-vip",
    title: "Blackjack VIP",
    provider: "Evolution",
    providerSlug: "evolution",
    category: "casino",
    accentColor: "#F5C542",
    rtp: 99.28,
    volatility: "Low",
    badge: "EXCLUSIVE",
    isFeatured: false,
    isPopular: false,
    minBetBDT: 250,
    maxBetBDT: 250000,
    description:
      "High-limit 7-seat blackjack lounge with Perfect Pairs, 21+3 side bets, and Bet Behind.",
    rulesSummary:
      "Dealer stands on all 17s. Blackjack pays 3:2; Insurance pays 2:1.",
  },
  {
    id: "gm-16",
    slug: "dragon-tiger",
    title: "Dragon Tiger",
    provider: "Pragmatic Play",
    providerSlug: "pragmatic-play",
    category: "casino",
    accentColor: "#EF4444",
    rtp: 96.27,
    volatility: "Low",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 50,
    maxBetBDT: 150000,
    description:
      "Ultra-fast two-card showdown pitting Dragon against Tiger with 25-second round cycles.",
    rulesSummary:
      "One card each is dealt to Dragon and Tiger. Higher card wins (King high, Ace low); Ties pay 11:1.",
  },
  {
    id: "gm-17",
    slug: "mahjong-ways-2",
    title: "Mahjong Ways 2",
    provider: "PG Soft",
    providerSlug: "pg-soft",
    category: "slots",
    accentColor: "#22C55E",
    rtp: 96.95,
    volatility: "Medium",
    badge: "HOT",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 10,
    maxBetBDT: 25000,
    description:
      "Mobile-first 5-reel mahjong tile slot with gold-plated reel 3 symbols and escalating tumble multipliers.",
    rulesSummary:
      "2,000 ways to win. Consecutive tumbles boost multipliers up to 5x (10x during Free Spins).",
  },
  {
    id: "gm-18",
    slug: "fortune-tiger",
    title: "Fortune Tiger",
    provider: "PG Soft",
    providerSlug: "pg-soft",
    category: "slots",
    accentColor: "#FB923C",
    rtp: 96.81,
    volatility: "Medium",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 10,
    maxBetBDT: 20000,
    description:
      "Compact 3x3 festive slot with random Fortune Tiger respins and full-board 10x multiplier rewards.",
    rulesSummary:
      "5 paylines. When all 9 cells match a winning symbol, the round payout is multiplied by 10x.",
  },
  {
    id: "gm-19",
    slug: "lucky-neko",
    title: "Lucky Neko",
    provider: "PG Soft",
    providerSlug: "pg-soft",
    category: "slots",
    accentColor: "#F5C542",
    rtp: 96.73,
    volatility: "Medium",
    badge: "NEW",
    isFeatured: false,
    isPopular: false,
    minBetBDT: 10,
    maxBetBDT: 20000,
    description:
      "6-reel expanding-ways slot where every Cat symbol adds +2 to the active win multiplier.",
    rulesSummary:
      "Up to 32,400 ways to win. Four scatters trigger 10 Free Spins with persistent Cat multipliers.",
  },
  {
    id: "gm-20",
    slug: "boxing-king",
    title: "Boxing King",
    provider: "JILI",
    providerSlug: "jili",
    category: "slots",
    accentColor: "#EF4444",
    rtp: 96.5,
    volatility: "Medium",
    isFeatured: false,
    isPopular: false,
    minBetBDT: 10,
    maxBetBDT: 25000,
    description:
      "Ringside 5x5 slot with Free Spin bell scatters and combo multiplier punches.",
    rulesSummary:
      "88 paylines. Winning cascades charge the combo meter and unlock wild reel upgrades.",
  },
  {
    id: "gm-21",
    slug: "golden-empire",
    title: "Golden Empire",
    provider: "JILI",
    providerSlug: "jili",
    category: "slots",
    accentColor: "#F5C542",
    rtp: 96.5,
    volatility: "Medium",
    isFeatured: false,
    isPopular: false,
    minBetBDT: 10,
    maxBetBDT: 25000,
    description:
      "Ancient temple dynamic-reel slot with framed gold tiles that lock in as multi-use wilds.",
    rulesSummary:
      "Up to 32,400 ways. Framed symbols convert to Wilds with a counter that persists across cascades.",
  },
  {
    id: "gm-22",
    slug: "starlight-princess",
    title: "Starlight Princess",
    provider: "Pragmatic Play",
    providerSlug: "pragmatic-play",
    category: "slots",
    accentColor: "#C084FC",
    rtp: 96.5,
    volatility: "High",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 20,
    maxBetBDT: 30000,
    description:
      "Anime-styled 6x5 tumble slot with winged heart multiplier symbols up to 500x.",
    rulesSummary:
      "8+ matching gems pay anywhere. Multipliers sum at the end of each tumble sequence.",
  },
  {
    id: "gm-23",
    slug: "wanted-dead-or-a-wild",
    title: "Wanted Dead or a Wild",
    provider: "Hacksaw Gaming",
    providerSlug: "hacksaw-gaming",
    category: "slots",
    accentColor: "#F97316",
    rtp: 96.38,
    volatility: "High",
    badge: "EXCLUSIVE",
    isFeatured: false,
    isPopular: true,
    minBetBDT: 20,
    maxBetBDT: 40000,
    description:
      "High-volatility western 5x5 slot packed with expanding VS duel multipliers and three bonus modes.",
    rulesSummary:
      "15 fixed lines. VS symbols expand across the reel and pit two outlaw multipliers against each other.",
  },
  {
    id: "gm-24",
    slug: "chaos-crew-ii",
    title: "Chaos Crew II",
    provider: "Hacksaw Gaming",
    providerSlug: "hacksaw-gaming",
    category: "slots",
    accentColor: "#00E5FF",
    rtp: 96.27,
    volatility: "High",
    badge: "NEW",
    isFeatured: false,
    isPopular: false,
    minBetBDT: 20,
    maxBetBDT: 35000,
    description:
      "Neon street-art 5x5 slot with Cranky Cat multipliers and Epic Drop bonus rounds.",
    rulesSummary:
      "19 paylines. Bonus games build per-reel multipliers over 3 resetting respins.",
  },
];

export const MOCK_GAMES: Game[] = RAW_GAME_SEEDS.map((seed) => ({
  ...seed,
  launchUrl: `/mock-frame/${seed.slug}`,
  thumbnailUrl: createGameThumbnailUri({
    title: seed.title,
    provider: seed.provider,
    category: seed.category,
    accentColor: seed.accentColor,
  }),
}));

const PROVIDER_META: Array<{ id: string; slug: string; name: string }> = [
  { id: "prov-01", slug: "jili", name: "JILI" },
  { id: "prov-02", slug: "pg-soft", name: "PG Soft" },
  { id: "prov-03", slug: "pragmatic-play", name: "Pragmatic Play" },
  { id: "prov-04", slug: "evolution", name: "Evolution" },
  { id: "prov-05", slug: "spribe", name: "Spribe" },
  { id: "prov-06", slug: "jdb", name: "JDB" },
  { id: "prov-07", slug: "hacksaw-gaming", name: "Hacksaw Gaming" },
  { id: "prov-08", slug: "bn911-sports", name: "BN911 Sports" },
];

export const MOCK_PROVIDERS: Provider[] = PROVIDER_META.map((provider) => ({
  ...provider,
  gameCount: MOCK_GAMES.filter((g) => g.providerSlug === provider.slug).length,
}));

export const MOCK_HERO_SLIDES: HeroSlide[] = [
  {
    id: "hero-welcome-bdt",
    badge: "WELCOME OFFER • 100% MATCH",
    title: "Welcome Deposit Match up to ৳25,000",
    subtitle:
      "Start with a transparent 15x wagering requirement across slots and crash titles. Deposit via bKash, Nagad, or Rocket in BDT.",
    ctaLabel: "View Offer Terms",
    ctaHref: "/promotions",
    theme: "cyan",
  },
  {
    id: "hero-aviator-arena",
    badge: "SHARED MULTIPLAYER ARENA",
    title: "Aviator Live Crash Rounds",
    subtitle:
      "Watch synchronized multiplier curves in real time with dual-bet controls, auto-cashout presets, and round history.",
    ctaLabel: "Enter Crash Arena",
    ctaHref: "/crash",
    theme: "violet",
  },
  {
    id: "hero-vip-gold",
    badge: "BN911 VIP CLUB",
    title: "Weekly Cashback & Higher BDT Limits",
    subtitle:
      "Progress from Bronze to Diamond through regular play to unlock up to 12% weekly cashback and priority withdrawal lanes.",
    ctaLabel: "Explore VIP Tiers",
    ctaHref: "/vip",
    theme: "gold",
  },
];

export const MOCK_LIVE_WINNERS: LiveWinner[] = [
  { id: "win-01", playerMasked: "rah***91", gameTitle: "Super Ace", gameSlug: "super-ace", betBDT: 500, payoutBDT: 14250, multiplier: 28.5, timestamp: "2026-12-06T23:52:10Z" },
  { id: "win-02", playerMasked: "tan***bd", gameTitle: "Aviator", gameSlug: "aviator", betBDT: 1200, payoutBDT: 9840, multiplier: 8.2, timestamp: "2026-12-06T23:51:44Z" },
  { id: "win-03", playerMasked: "far***24", gameTitle: "Gates of Olympus", gameSlug: "gates-of-olympus", betBDT: 400, payoutBDT: 22400, multiplier: 56.0, timestamp: "2026-12-06T23:50:55Z" },
  { id: "win-04", playerMasked: "naf***88", gameTitle: "Crazy Time", gameSlug: "crazy-time", betBDT: 1000, payoutBDT: 18000, multiplier: 18.0, timestamp: "2026-12-06T23:50:12Z" },
  { id: "win-05", playerMasked: "sak***07", gameTitle: "Fortune Gems", gameSlug: "fortune-gems", betBDT: 300, payoutBDT: 4500, multiplier: 15.0, timestamp: "2026-12-06T23:49:29Z" },
  { id: "win-06", playerMasked: "meh***52", gameTitle: "Lightning Roulette", gameSlug: "lightning-roulette", betBDT: 500, payoutBDT: 25000, multiplier: 50.0, timestamp: "2026-12-06T23:48:40Z" },
  { id: "win-07", playerMasked: "ari***19", gameTitle: "Mines Pro", gameSlug: "mines-pro", betBDT: 800, payoutBDT: 6160, multiplier: 7.7, timestamp: "2026-12-06T23:47:51Z" },
  { id: "win-08", playerMasked: "zay***63", gameTitle: "Sweet Bonanza", gameSlug: "sweet-bonanza", betBDT: 250, payoutBDT: 8750, multiplier: 35.0, timestamp: "2026-12-06T23:46:33Z" },
  { id: "win-09", playerMasked: "ima***45", gameTitle: "Teen Patti Live", gameSlug: "teen-patti-live", betBDT: 2000, payoutBDT: 12000, multiplier: 6.0, timestamp: "2026-12-06T23:45:20Z" },
  { id: "win-10", playerMasked: "tas***71", gameTitle: "Mahjong Ways 2", gameSlug: "mahjong-ways-2", betBDT: 600, payoutBDT: 15600, multiplier: 26.0, timestamp: "2026-12-06T23:44:05Z" },
  { id: "win-11", playerMasked: "sho***30", gameTitle: "Plinko X", gameSlug: "plinko-x", betBDT: 500, payoutBDT: 13000, multiplier: 26.0, timestamp: "2026-12-06T23:43:14Z" },
  { id: "win-12", playerMasked: "rif***12", gameTitle: "Cricket Live Exchange", gameSlug: "cricket-live-exchange", betBDT: 3000, payoutBDT: 8550, multiplier: 2.85, timestamp: "2026-12-06T23:41:58Z" },
  { id: "win-13", playerMasked: "sum***84", gameTitle: "Fortune Tiger", gameSlug: "fortune-tiger", betBDT: 200, payoutBDT: 5000, multiplier: 25.0, timestamp: "2026-12-06T23:40:42Z" },
  { id: "win-14", playerMasked: "kab***09", gameTitle: "Wanted Dead or a Wild", gameSlug: "wanted-dead-or-a-wild", betBDT: 400, payoutBDT: 31200, multiplier: 78.0, timestamp: "2026-12-06T23:39:11Z" },
  { id: "win-15", playerMasked: "nus***66", gameTitle: "Live Baccarat Squeeze", gameSlug: "live-baccarat-squeeze", betBDT: 5000, payoutBDT: 10000, multiplier: 2.0, timestamp: "2026-12-06T23:38:03Z" },
  { id: "win-16", playerMasked: "jah***37", gameTitle: "Dragon Tiger", gameSlug: "dragon-tiger", betBDT: 1000, payoutBDT: 11000, multiplier: 11.0, timestamp: "2026-12-06T23:36:49Z" },
];

export const MOCK_CRASH_ROUNDS: CrashRound[] = [
  { id: "cr-20", roundNumber: 482920, multiplier: 3.42, timestamp: "2026-12-06T23:52:00Z" },
  { id: "cr-19", roundNumber: 482919, multiplier: 1.18, timestamp: "2026-12-06T23:51:15Z" },
  { id: "cr-18", roundNumber: 482918, multiplier: 14.85, timestamp: "2026-12-06T23:50:22Z" },
  { id: "cr-17", roundNumber: 482917, multiplier: 1.04, timestamp: "2026-12-06T23:49:40Z" },
  { id: "cr-16", roundNumber: 482916, multiplier: 2.67, timestamp: "2026-12-06T23:48:55Z" },
  { id: "cr-15", roundNumber: 482915, multiplier: 6.12, timestamp: "2026-12-06T23:48:04Z" },
  { id: "cr-14", roundNumber: 482914, multiplier: 1.54, timestamp: "2026-12-06T23:47:20Z" },
  { id: "cr-13", roundNumber: 482913, multiplier: 48.2, timestamp: "2026-12-06T23:46:02Z" },
  { id: "cr-12", roundNumber: 482912, multiplier: 1.89, timestamp: "2026-12-06T23:45:18Z" },
  { id: "cr-11", roundNumber: 482911, multiplier: 2.15, timestamp: "2026-12-06T23:44:31Z" },
  { id: "cr-10", roundNumber: 482910, multiplier: 1.09, timestamp: "2026-12-06T23:43:50Z" },
  { id: "cr-09", roundNumber: 482909, multiplier: 9.74, timestamp: "2026-12-06T23:42:58Z" },
  { id: "cr-08", roundNumber: 482908, multiplier: 4.3, timestamp: "2026-12-06T23:42:10Z" },
  { id: "cr-07", roundNumber: 482907, multiplier: 1.32, timestamp: "2026-12-06T23:41:28Z" },
  { id: "cr-06", roundNumber: 482906, multiplier: 22.6, timestamp: "2026-12-06T23:40:25Z" },
  { id: "cr-05", roundNumber: 482905, multiplier: 1.76, timestamp: "2026-12-06T23:39:40Z" },
  { id: "cr-04", roundNumber: 482904, multiplier: 3.05, timestamp: "2026-12-06T23:38:54Z" },
  { id: "cr-03", roundNumber: 482903, multiplier: 1.11, timestamp: "2026-12-06T23:38:12Z" },
  { id: "cr-02", roundNumber: 482902, multiplier: 7.48, timestamp: "2026-12-06T23:37:20Z" },
  { id: "cr-01", roundNumber: 482901, multiplier: 2.38, timestamp: "2026-12-06T23:36:35Z" },
];

export const MOCK_CRASH_LIVE_BETS: CrashBet[] = [
  { id: "cb-01", playerMasked: "rah***91", betBDT: 2500, cashoutMultiplier: 2.4, payoutBDT: 6000, status: "cashed_out" },
  { id: "cb-02", playerMasked: "tan***bd", betBDT: 1500, cashoutMultiplier: null, payoutBDT: null, status: "active" },
  { id: "cb-03", playerMasked: "far***24", betBDT: 5000, cashoutMultiplier: 1.85, payoutBDT: 9250, status: "cashed_out" },
  { id: "cb-04", playerMasked: "naf***88", betBDT: 800, cashoutMultiplier: null, payoutBDT: null, status: "active" },
  { id: "cb-05", playerMasked: "sak***07", betBDT: 1000, cashoutMultiplier: null, payoutBDT: 0, status: "busted" },
  { id: "cb-06", playerMasked: "meh***52", betBDT: 3000, cashoutMultiplier: 3.1, payoutBDT: 9300, status: "cashed_out" },
  { id: "cb-07", playerMasked: "ari***19", betBDT: 500, cashoutMultiplier: null, payoutBDT: null, status: "active" },
  { id: "cb-08", playerMasked: "zay***63", betBDT: 2000, cashoutMultiplier: 1.5, payoutBDT: 3000, status: "cashed_out" },
  { id: "cb-09", playerMasked: "ima***45", betBDT: 1200, cashoutMultiplier: null, payoutBDT: 0, status: "busted" },
  { id: "cb-10", playerMasked: "tas***71", betBDT: 4000, cashoutMultiplier: null, payoutBDT: null, status: "active" },
  { id: "cb-11", playerMasked: "sho***30", betBDT: 600, cashoutMultiplier: 4.25, payoutBDT: 2550, status: "cashed_out" },
  { id: "cb-12", playerMasked: "rif***12", betBDT: 750, cashoutMultiplier: null, payoutBDT: 0, status: "busted" },
  { id: "cb-13", playerMasked: "sum***84", betBDT: 1800, cashoutMultiplier: 2.0, payoutBDT: 3600, status: "cashed_out" },
  { id: "cb-14", playerMasked: "kab***09", betBDT: 3500, cashoutMultiplier: null, payoutBDT: null, status: "active" },
  { id: "cb-15", playerMasked: "nus***66", betBDT: 900, cashoutMultiplier: null, payoutBDT: 0, status: "busted" },
  { id: "cb-16", playerMasked: "jah***37", betBDT: 1100, cashoutMultiplier: 1.65, payoutBDT: 1815, status: "cashed_out" },
  { id: "cb-17", playerMasked: "ash***21", betBDT: 2200, cashoutMultiplier: null, payoutBDT: null, status: "active" },
  { id: "cb-18", playerMasked: "fah***58", betBDT: 400, cashoutMultiplier: null, payoutBDT: 0, status: "busted" },
];

export const INITIAL_WALLET_BALANCE: WalletBalance = {
  availableBDT: 24500,
  bonusBDT: 3200,
  lockedBDT: 0,
  currency: "BDT",
  lastSyncedAt: "2026-12-06T23:50:00Z",
};

export const INITIAL_JACKPOT_POOL_BDT = 18_462_950;

export const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: "tx-1028", type: "deposit", method: "bkash", amountBDT: 10000, status: "completed", reference: "BK-9842103", createdAt: "2026-12-06T23:12:00Z", note: "bKash Instant Deposit" },
  { id: "tx-1027", type: "win", amountBDT: 4850, status: "completed", reference: "WIN-SA-4491", createdAt: "2026-12-06T22:48:00Z", note: "Super Ace payout" },
  { id: "tx-1026", type: "bet", amountBDT: 500, status: "completed", reference: "BET-SA-4490", createdAt: "2026-12-06T22:47:00Z", note: "Super Ace spin" },
  { id: "tx-1025", type: "bonus", amountBDT: 1200, status: "completed", reference: "BON-WK-882", createdAt: "2026-12-06T20:15:00Z", note: "Silver VIP weekly cashback" },
  { id: "tx-1024", type: "withdraw", method: "nagad", amountBDT: 6000, status: "processing", reference: "NG-7712049", createdAt: "2026-12-06T18:30:00Z", note: "Nagad payout to 017****8842" },
  { id: "tx-1023", type: "win", amountBDT: 7200, status: "completed", reference: "WIN-AV-9012", createdAt: "2026-12-06T17:55:00Z", note: "Aviator 3.60x cashout" },
  { id: "tx-1022", type: "bet", amountBDT: 2000, status: "completed", reference: "BET-AV-9011", createdAt: "2026-12-06T17:54:00Z", note: "Aviator round #482711" },
  { id: "tx-1021", type: "deposit", method: "nagad", amountBDT: 5000, status: "completed", reference: "NG-7710018", createdAt: "2026-12-06T15:10:00Z", note: "Nagad Instant Deposit" },
  { id: "tx-1020", type: "bet", amountBDT: 1000, status: "completed", reference: "BET-GO-3310", createdAt: "2026-12-05T23:20:00Z", note: "Gates of Olympus" },
  { id: "tx-1019", type: "win", amountBDT: 3400, status: "completed", reference: "WIN-GO-3311", createdAt: "2026-12-05T23:22:00Z", note: "Gates of Olympus Free Spins" },
  { id: "tx-1018", type: "deposit", method: "rocket", amountBDT: 4000, status: "completed", reference: "RK-5528190", createdAt: "2026-12-05T20:05:00Z", note: "Rocket Mobile Banking" },
  { id: "tx-1017", type: "withdraw", method: "bkash", amountBDT: 8500, status: "completed", reference: "BK-9811204", createdAt: "2026-12-05T16:40:00Z", note: "bKash withdrawal settled" },
  { id: "tx-1016", type: "bet", amountBDT: 1500, status: "completed", reference: "BET-CT-1920", createdAt: "2026-12-05T14:15:00Z", note: "Crazy Time wheel round" },
  { id: "tx-1015", type: "win", amountBDT: 6000, status: "completed", reference: "WIN-CT-1921", createdAt: "2026-12-05T14:17:00Z", note: "Crazy Time Cash Hunt" },
  { id: "tx-1014", type: "deposit", method: "bank", amountBDT: 15000, status: "completed", reference: "BNK-3019482", createdAt: "2026-12-04T19:00:00Z", note: "Local Bank Transfer (DBBL)" },
  { id: "tx-1013", type: "bonus", amountBDT: 2000, status: "completed", reference: "BON-RL-410", createdAt: "2026-12-04T19:01:00Z", note: "Weekend Reload Bonus" },
  { id: "tx-1012", type: "bet", amountBDT: 800, status: "completed", reference: "BET-TP-7120", createdAt: "2026-12-04T15:30:00Z", note: "Teen Patti Live" },
  { id: "tx-1011", type: "withdraw", method: "bank", amountBDT: 12000, status: "completed", reference: "BNK-3004191", createdAt: "2026-12-03T21:10:00Z", note: "Bank withdrawal settled" },
  { id: "tx-1010", type: "deposit", method: "card", amountBDT: 5000, status: "failed", reference: "CRD-8821004", createdAt: "2026-12-03T18:22:00Z", note: "3DS verification timed out" },
  { id: "tx-1009", type: "deposit", method: "bkash", amountBDT: 5000, status: "completed", reference: "BK-9764321", createdAt: "2026-12-03T18:26:00Z", note: "bKash Instant Deposit" },
  { id: "tx-1008", type: "win", amountBDT: 9100, status: "completed", reference: "WIN-CR-6120", createdAt: "2026-12-03T16:05:00Z", note: "Cricket Live Exchange settlement" },
  { id: "tx-1007", type: "bet", amountBDT: 3500, status: "completed", reference: "BET-CR-6119", createdAt: "2026-12-03T13:45:00Z", note: "Cricket Live Exchange match bet" },
  { id: "tx-1006", type: "deposit", method: "crypto", amountBDT: 12000, status: "completed", reference: "USDT-994012", createdAt: "2026-12-02T22:18:00Z", note: "USDT TRC-20 auto-converted to BDT" },
  { id: "tx-1005", type: "withdraw", method: "rocket", amountBDT: 4500, status: "pending", reference: "RK-5499821", createdAt: "2026-12-02T19:40:00Z", note: "Queued for Rocket payout" },
  { id: "tx-1004", type: "bet", amountBDT: 600, status: "completed", reference: "BET-FG-2041", createdAt: "2026-12-02T14:05:00Z", note: "Fortune Gems" },
  { id: "tx-1003", type: "win", amountBDT: 2400, status: "completed", reference: "WIN-FG-2042", createdAt: "2026-12-02T14:06:00Z", note: "Fortune Gems 4x reel hit" },
  { id: "tx-1002", type: "bonus", amountBDT: 5000, status: "completed", reference: "BON-WL-101", createdAt: "2026-12-01T11:32:00Z", note: "100% Welcome Deposit Match" },
  { id: "tx-1001", type: "deposit", method: "bkash", amountBDT: 5000, status: "completed", reference: "BK-9701122", createdAt: "2026-12-01T11:30:00Z", note: "First bKash deposit" },
];

export const MOCK_PROMOTIONS: Promotion[] = [
  {
    id: "promo-01",
    slug: "welcome-deposit-match",
    title: "100% Welcome Deposit Match",
    category: "welcome",
    badge: "NEW PLAYERS",
    headlineAmount: "Up to ৳25,000",
    summary:
      "Double your first BDT deposit across eligible slots and crash games with clear, upfront rollover tracking.",
    wageringRequirement: "15x",
    minDepositBDT: 500,
    expiresAt: "2027-01-31T23:59:59Z",
    terms: [
      "Available once per verified BN911 account on the first deposit of ৳500 or more.",
      "Bonus funds carry a 15x wagering requirement before conversion to withdrawable balance.",
      "Slots contribute 100%; Crash titles contribute 50%; Live Casino & table games contribute 10%.",
      "Bonus expires 14 days after activation if wagering is not completed.",
    ],
  },
  {
    id: "promo-02",
    slug: "friday-bkash-nagad-reload",
    title: "Friday bKash & Nagad Reload",
    category: "reload",
    badge: "WEEKLY",
    headlineAmount: "50% up to ৳10,000",
    summary:
      "Every Friday, top up with bKash, Nagad, or Rocket to claim a 50% reload boost for weekend sessions.",
    wageringRequirement: "18x",
    minDepositBDT: 1000,
    expiresAt: "2027-03-31T23:59:59Z",
    terms: [
      "Valid every Friday between 00:00 and 23:59 BST.",
      "Minimum qualifying deposit is ৳1,000; maximum bonus is ৳10,000.",
      "18x wagering requirement applies to the bonus amount only.",
    ],
  },
  {
    id: "promo-03",
    slug: "weekly-net-cashback",
    title: "Weekly Live & Slots Cashback",
    category: "cashback",
    badge: "LOW ROLLOVER",
    headlineAmount: "Up to 12% Back",
    summary:
      "Receive automatic weekly cashback based on your VIP tier every Monday at 12:00 BST.",
    wageringRequirement: "3x",
    minDepositBDT: 0,
    expiresAt: "2027-06-30T23:59:59Z",
    terms: [
      "Calculated on net settled losses from Monday 00:00 to Sunday 23:59 BST.",
      "Cashback rate scales by VIP tier from 4% (Bronze) up to 12% (Diamond).",
      "Low 3x rollover requirement; minimum credit threshold is ৳100.",
    ],
  },
  {
    id: "promo-04",
    slug: "aviator-multiplier-leaderboard",
    title: "Aviator Multiplier Sprint",
    category: "tournament",
    badge: "TOURNAMENT",
    headlineAmount: "৳5,00,000 Pool",
    summary:
      "Score points based on your highest settled single-round cashout multipliers on Aviator each week.",
    wageringRequirement: "5x",
    minDepositBDT: 500,
    expiresAt: "2026-12-31T23:59:59Z",
    terms: [
      "Minimum qualifying bet per round is ৳50.",
      "Top 100 leaderboard finishers share the ৳5,00,000 BDT prize pool.",
      "Prizes are credited within 24 hours of weekly leaderboard close with 5x rollover.",
    ],
  },
  {
    id: "promo-05",
    slug: "cricket-season-free-bet",
    title: "Cricket Matchday Boost",
    category: "reload",
    badge: "SPORTS",
    headlineAmount: "৳2,500 Bonus Bet",
    summary:
      "Place qualifying pre-match or live cricket wagers during featured BPL and international fixtures.",
    wageringRequirement: "10x",
    minDepositBDT: 1000,
    expiresAt: "2027-02-28T23:59:59Z",
    terms: [
      "Minimum odds of 1.60 apply to qualifying sports wagers.",
      "Bonus bet credits upon settlement of the qualifying slip.",
      "10x rollover on bonus winnings within 7 days.",
    ],
  },
  {
    id: "promo-06",
    slug: "jili-pg-slots-drops",
    title: "JILI & PG Soft Daily Drops",
    category: "tournament",
    badge: "DAILY",
    headlineAmount: "৳1,50,000 Daily",
    summary:
      "Play Super Ace, Fortune Gems, or Mahjong Ways 2 for a chance at random daily prize drops.",
    wageringRequirement: "1x",
    minDepositBDT: 200,
    expiresAt: "2027-01-15T23:59:59Z",
    terms: [
      "Any real-balance spin of ৳20 or more on featured JILI or PG Soft titles qualifies.",
      "Random drops are credited directly to your bonus wallet with 1x playthrough.",
      "Drop outcomes are independent and never guaranteed.",
    ],
  },
];

export const MOCK_VIP_TIERS: VipTier[] = [
  {
    name: "Bronze",
    minWagerBDT: 0,
    cashbackPercent: 4,
    weeklyBonusBDT: 500,
    dailyWithdrawLimitBDT: 50000,
    dedicatedHost: false,
    birthdayGiftBDT: 1000,
    perks: [
      "4% weekly cashback on net losses",
      "Instant bKash, Nagad & Rocket deposits",
      "24/7 live support access",
    ],
  },
  {
    name: "Silver",
    minWagerBDT: 250000,
    cashbackPercent: 6,
    weeklyBonusBDT: 1500,
    dailyWithdrawLimitBDT: 150000,
    dedicatedHost: false,
    birthdayGiftBDT: 3000,
    perks: [
      "6% weekly cashback on net losses",
      "Priority withdrawal queue",
      "৳1,500 weekly reload bonus eligibility",
    ],
  },
  {
    name: "Gold",
    minWagerBDT: 1000000,
    cashbackPercent: 8,
    weeklyBonusBDT: 5000,
    dailyWithdrawLimitBDT: 350000,
    dedicatedHost: true,
    birthdayGiftBDT: 10000,
    perks: [
      "8% weekly cashback with 3x rollover",
      "Dedicated Bangla & English VIP host",
      "Higher table limits on Evolution & Pragmatic",
    ],
  },
  {
    name: "Platinum",
    minWagerBDT: 3500000,
    cashbackPercent: 10,
    weeklyBonusBDT: 15000,
    dailyWithdrawLimitBDT: 750000,
    dedicatedHost: true,
    birthdayGiftBDT: 25000,
    perks: [
      "10% weekly cashback with fast settlement",
      "Express bank & MFS withdrawals",
      "Invitations to private BDT tournaments",
    ],
  },
  {
    name: "Diamond",
    minWagerBDT: 10000000,
    cashbackPercent: 12,
    weeklyBonusBDT: 40000,
    dailyWithdrawLimitBDT: 2000000,
    dedicatedHost: true,
    birthdayGiftBDT: 75000,
    perks: [
      "12% weekly cashback & bespoke reload terms",
      "24/7 personal VIP account manager",
      "Highest daily withdrawal limits (৳20,00,000)",
    ],
  },
];

export const DEFAULT_DEMO_USER: UserProfile = {
  id: "usr-bn911-001",
  username: "rafiq_bd911",
  displayName: "Rafiqul Islam",
  email: "rafiqul.islam@example.com",
  phone: "+880 1712-348842",
  vipTier: "Silver",
  vipProgressPercent: 64,
  totalWageredBDT: 640000,
  kycStatus: "pending",
  isAgeVerified: true,
  joinedAt: "2026-08-14T09:30:00Z",
};

export const INITIAL_RG_SETTINGS: ResponsibleGamingSettings = {
  dailyDepositLimitBDT: 50000,
  weeklyLossLimitBDT: 25000,
  dailyWagerLimitBDT: null,
  sessionReminderMinutes: 60,
  coolingOffUntil: null,
  selfExcludedUntil: null,
};

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "ntf-01",
    title: "bKash Deposit Confirmed",
    message: "Your deposit of ৳10,000.00 (Ref: BK-9842103) has been credited to your available balance.",
    createdAt: "2026-12-06T23:12:05Z",
    read: false,
    category: "wallet",
  },
  {
    id: "ntf-02",
    title: "Silver VIP Cashback Credited",
    message: "৳1,200.00 weekly cashback has been added to your bonus wallet.",
    createdAt: "2026-12-06T20:15:10Z",
    read: false,
    category: "promo",
  },
  {
    id: "ntf-03",
    title: "KYC Verification In Review",
    message: "Your NID document submission is being reviewed. Standard review completes within 24 hours.",
    createdAt: "2026-12-06T16:40:00Z",
    read: true,
    category: "system",
  },
  {
    id: "ntf-04",
    title: "Responsible Gaming Reminder",
    message: "You can review or tighten your daily BDT deposit and session limits anytime in Responsible Gaming.",
    createdAt: "2026-12-05T18:00:00Z",
    read: true,
    category: "safety",
  },
  {
    id: "ntf-05",
    title: "Nagad Payout Processing",
    message: "Withdrawal NG-7712049 for ৳6,000.00 is being processed to your verified Nagad account.",
    createdAt: "2026-12-06T18:31:00Z",
    read: false,
    category: "wallet",
  },
];

export const COMPLIANCE_COPY = {
  ageRestrictionNotice:
    "18+ Only. Underage gambling is strictly prohibited. Age and identity verification (KYC) are required prior to full withdrawals.",
  licensePlaceholder:
    "BN911 Presentation Layer Demo — Operated under placeholder gaming license #BN-911-DEMO-2026. No real-money wagering occurs in this frontend preview.",
  crashMultiplayerDisclaimer:
    "Crash multipliers are synchronized across players via authoritative server rounds and verified callbacks. Client visuals are a presentation-layer mirror and cannot predict or influence future crash points.",
  responsibleGamingNotice:
    "Gambling is a form of entertainment, not a way to earn income. Only wager what you can afford to lose, and use deposit limits, cooling-off periods, or self-exclusion whenever needed.",
  helpResources: [
    {
      name: "Gambling Therapy (International 24/7 Support)",
      url: "https://www.gamblingtherapy.org",
      description: "Free, confidential online advice and support in multiple languages.",
    },
    {
      name: "BeGambleAware",
      url: "https://www.begambleaware.org",
      description: "Independent tools, self-assessment checks, and budgeting guidance.",
    },
    {
      name: "Gamblers Anonymous",
      url: "https://www.gamblersanonymous.org",
      description: "Peer-led support meetings and recovery resources.",
    },
  ],
} as const;
