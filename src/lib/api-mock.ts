import {
  DEFAULT_DEMO_USER,
  INITIAL_JACKPOT_POOL_BDT,
  INITIAL_RG_SETTINGS,
  INITIAL_TRANSACTIONS,
  INITIAL_WALLET_BALANCE,
  MOCK_CRASH_LIVE_BETS,
  MOCK_CRASH_ROUNDS,
  MOCK_GAMES,
  MOCK_HERO_SLIDES,
  MOCK_LIVE_WINNERS,
  MOCK_PROMOTIONS,
  MOCK_PROVIDERS,
  MOCK_VIP_TIERS,
} from "./mock-data";
import type { RegisterPayload } from "./api-client";
import type {
  AdminOverview,
  AdminTransaction,
  AdminUser,
  BetHistoryItem,
  BetHistoryResponse,
  CaptchaChallenge,
  CrashBet,
  CrashRound,
  Game,
  GameCategory,
  GameSession,
  HeroBanner,
  HeroSlide,
  LiveWinner,
  MfsMethod,
  PaginatedResponse,
  PaymentChannel,
  PaymentChannelAccountType,
  PaymentMethod,
  Promotion,
  Provider,
  ReferralSummary,
  ResponsibleGamingSettings,
  SiteNotice,
  Transaction,
  TransactionStatus,
  TransactionType,
  UserProfile,
  VipTier,
  WalletBalance,
} from "./types";
import { formatBDT } from "./utils";

/**
 * In-memory runtime state acting as session-scoped "server truth"
 * for the presentation-layer mock API.
 */
interface MockServerState {
  balance: WalletBalance;
  transactions: Transaction[];
  rgSettings: ResponsibleGamingSettings;
  jackpotPoolBDT: number;
  txSequence: number;
  sessionSequence: number;
}

const serverState: MockServerState = {
  balance: { ...INITIAL_WALLET_BALANCE },
  transactions: INITIAL_TRANSACTIONS.map((tx) => ({ ...tx })),
  rgSettings: { ...INITIAL_RG_SETTINGS },
  jackpotPoolBDT: INITIAL_JACKPOT_POOL_BDT,
  txSequence: INITIAL_TRANSACTIONS.length + 1001,
  sessionSequence: 1,
};

function simulateLatency(minMs = 150, maxMs = 360): Promise<void> {
  const delay = Math.floor(minMs + Math.random() * (maxMs - minMs));
  return new Promise((resolve) => setTimeout(resolve, delay));
}

function isFutureIsoTimestamp(iso: string | null): boolean {
  if (!iso) return false;
  const time = Date.parse(iso);
  return Number.isFinite(time) && time > Date.now();
}

function getTodayDepositedBDT(): number {
  const todayUtc = new Date().toISOString().slice(0, 10);
  return serverState.transactions
    .filter(
      (tx) =>
        tx.type === "deposit" &&
        tx.status !== "failed" &&
        tx.createdAt.slice(0, 10) === todayUtc
    )
    .reduce((sum, tx) => sum + tx.amountBDT, 0);
}

function getTodayWageredBDT(): number {
  const todayUtc = new Date().toISOString().slice(0, 10);
  return serverState.transactions
    .filter(
      (tx) =>
        tx.type === "bet" &&
        tx.status !== "failed" &&
        tx.createdAt.slice(0, 10) === todayUtc
    )
    .reduce((sum, tx) => sum + tx.amountBDT, 0);
}

function createReference(prefix: string): string {
  const randomPart = Math.floor(1000000 + Math.random() * 9000000);
  return `${prefix}-${randomPart}`;
}

const METHOD_PREFIX: Record<PaymentMethod, string> = {
  bkash: "BK",
  nagad: "NG",
  rocket: "RK",
  bank: "BNK",
  card: "CRD",
  crypto: "USDT",
};

/**
 * Retrieves a paginated, filterable catalog of BN911 games.
 * Future backend endpoint: GET /api/v1/games
 */
export async function getGames(params?: {
  category?: GameCategory;
  provider?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<Game>> {
  await simulateLatency(150, 300);

  const category = params?.category ?? "all";
  const provider = params?.provider?.trim().toLowerCase() ?? "";
  const search = params?.search?.trim().toLowerCase() ?? "";
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.max(1, params?.pageSize ?? 24);

  const filtered = MOCK_GAMES.filter((game) => {
    if (category !== "all" && game.category !== category) {
      return false;
    }
    if (
      provider &&
      provider !== "all" &&
      game.providerSlug.toLowerCase() !== provider &&
      game.provider.toLowerCase() !== provider
    ) {
      return false;
    }
    if (search) {
      const haystack = `${game.title} ${game.provider} ${game.category}`.toLowerCase();
      if (!haystack.includes(search)) {
        return false;
      }
    }
    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return {
    items,
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

/**
 * Fetches a single game by its URL slug.
 * Future backend endpoint: GET /api/v1/games/:slug
 */
export async function getGameBySlug(slug: string): Promise<Game | null> {
  await simulateLatency(150, 260);
  const found = MOCK_GAMES.find((game) => game.slug === slug);
  return found ? { ...found } : null;
}

/**
 * Fetches related games in the same category or from the same provider.
 * Future backend endpoint: GET /api/v1/games/:slug/related
 */
export async function getRelatedGames(
  slug: string,
  limit = 6
): Promise<Game[]> {
  await simulateLatency(150, 260);
  const current = MOCK_GAMES.find((game) => game.slug === slug);
  if (!current) {
    return MOCK_GAMES.slice(0, limit);
  }

  const sameCategory = MOCK_GAMES.filter(
    (game) => game.slug !== slug && game.category === current.category
  );
  const sameProvider = MOCK_GAMES.filter(
    (game) =>
      game.slug !== slug &&
      game.category !== current.category &&
      game.providerSlug === current.providerSlug
  );
  const others = MOCK_GAMES.filter(
    (game) =>
      game.slug !== slug &&
      game.category !== current.category &&
      game.providerSlug !== current.providerSlug
  );

  return [...sameCategory, ...sameProvider, ...others].slice(0, limit);
}

/**
 * Lists all integrated game providers and their catalog counts.
 * Future backend endpoint: GET /api/v1/providers
 */
export async function getProviders(): Promise<Provider[]> {
  await simulateLatency(150, 250);
  return MOCK_PROVIDERS.map((p) => ({ ...p }));
}

/**
 * Returns hero banner slides for the main lobby carousel.
 * Future backend endpoint: GET /api/v1/lobby/hero-slides
 */
export async function getHeroSlides(): Promise<HeroSlide[]> {
  await simulateLatency(150, 240);
  return MOCK_HERO_SLIDES.map((s) => ({ ...s }));
}

/**
 * Returns recent anonymized big wins for the Live Winners marquee.
 * Future backend endpoint: GET /api/v1/lobby/live-winners
 */
export async function getLiveWinners(): Promise<LiveWinner[]> {
  await simulateLatency(150, 260);
  return MOCK_LIVE_WINNERS.map((w) => ({ ...w }));
}

/**
 * Returns the current progressive jackpot pool in BDT.
 * Future backend endpoint: GET /api/v1/lobby/jackpot-pool
 */
export async function getJackpotPool(): Promise<{
  amountBDT: number;
  updatedAt: string;
}> {
  await simulateLatency(150, 240);
  serverState.jackpotPoolBDT += Math.floor(250 + Math.random() * 1400);
  return {
    amountBDT: serverState.jackpotPoolBDT,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Returns the player's authoritative BDT seamless wallet balance.
 * Future backend endpoint: GET /api/v1/wallet/balance
 */
export async function getBalance(): Promise<WalletBalance> {
  await simulateLatency(150, 260);
  serverState.balance = {
    ...serverState.balance,
    lastSyncedAt: new Date().toISOString(),
  };
  return { ...serverState.balance };
}

/**
 * Returns paginated wallet transactions filtered by type and status.
 * Future backend endpoint: GET /api/v1/wallet/transactions
 */
export async function getTransactions(params?: {
  type?: TransactionType | "all";
  status?: TransactionStatus | "all";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<Transaction>> {
  await simulateLatency(160, 320);

  const type = params?.type ?? "all";
  const status = params?.status ?? "all";
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.max(1, params?.pageSize ?? 10);

  const filtered = serverState.transactions.filter((tx) => {
    if (type !== "all" && tx.type !== type) return false;
    if (status !== "all" && tx.status !== status) return false;
    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize).map((tx) => ({ ...tx })),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

/**
 * Creates a BDT deposit and credits the player's available wallet balance.
 * Enforces self-exclusion, cooling-off, and daily deposit limits.
 * Future backend endpoint: POST /api/v1/wallet/deposits
 */
export async function createDeposit(payload: {
  amountBDT: number;
  method: PaymentMethod;
  accountRef?: string;
  channelId?: string;
  senderAccount?: string;
  trxId?: string;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  await simulateLatency(220, 400);

  const { amountBDT, method, channelId, trxId } = payload;
  const sender = (payload.senderAccount ?? payload.accountRef ?? "").trim();

  if (isFutureIsoTimestamp(serverState.rgSettings.selfExcludedUntil)) {
    throw new Error(
      "Deposits are blocked while your account is under self-exclusion."
    );
  }

  if (isFutureIsoTimestamp(serverState.rgSettings.coolingOffUntil)) {
    throw new Error(
      "Deposits are paused during your active cooling-off period."
    );
  }

  if (!Number.isFinite(amountBDT) || amountBDT < 200) {
    throw new Error("Minimum deposit amount is ৳200.00.");
  }

  if (sender.length < 4) {
    throw new Error("Please enter a valid bKash or Nagad sender number.");
  }

  const dailyLimit = serverState.rgSettings.dailyDepositLimitBDT;
  if (dailyLimit !== null) {
    const depositedToday = getTodayDepositedBDT();
    if (depositedToday + amountBDT > dailyLimit) {
      const remaining = Math.max(0, dailyLimit - depositedToday);
      throw new Error(
        `This deposit exceeds your daily deposit limit of ${formatBDT(dailyLimit)}. Remaining allowance today: ${formatBDT(remaining)}.`
      );
    }
  }

  const now = new Date().toISOString();
  const isPendingManual = Boolean(trxId || channelId);
  const transaction: Transaction = {
    id: `tx-${serverState.txSequence++}`,
    type: "deposit",
    method,
    amountBDT,
    status: isPendingManual ? "pending" : "completed",
    reference: createReference(METHOD_PREFIX[method]),
    senderAccount: sender,
    externalTrxId: trxId?.trim() || null,
    createdAt: now,
    note: isPendingManual
      ? `${method.toUpperCase()} deposit (${sender}) | TrxID: ${trxId?.trim() ?? "N/A"}`
      : `${method.toUpperCase()} deposit (${sender})`,
  };

  serverState.transactions = [transaction, ...serverState.transactions];
  if (!isPendingManual) {
    serverState.balance = {
      ...serverState.balance,
      availableBDT: serverState.balance.availableBDT + amountBDT,
      lastSyncedAt: now,
    };
  }

  return {
    transaction: { ...transaction },
    balance: { ...serverState.balance },
  };
}

/**
 * Submits a BDT withdrawal request and deducts from available balance.
 * Future backend endpoint: POST /api/v1/wallet/withdrawals
 */
export async function createWithdraw(payload: {
  amountBDT: number;
  method: PaymentMethod;
  accountRef: string;
  withdrawPassword?: string;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  await simulateLatency(220, 400);

  const { amountBDT, method, accountRef, withdrawPassword } = payload;

  if (!mockWithdrawPassword) {
    throw new Error(
      "WITHDRAW_PASSWORD_NOT_SET: Please set your withdrawal password first."
    );
  }
  if (!withdrawPassword || withdrawPassword.trim() !== mockWithdrawPassword) {
    throw new Error("Incorrect withdrawal password.");
  }

  if (!Number.isFinite(amountBDT) || amountBDT < 500) {
    throw new Error("Minimum withdrawal amount is ৳500.00.");
  }

  if (!accountRef || accountRef.trim().length < 4) {
    throw new Error("Please provide a valid destination account reference.");
  }

  if (amountBDT > serverState.balance.availableBDT) {
    throw new Error(
      `Insufficient available balance. You can withdraw up to ${formatBDT(serverState.balance.availableBDT)}.`
    );
  }

  const now = new Date().toISOString();
  const transaction: Transaction = {
    id: `tx-${serverState.txSequence++}`,
    type: "withdraw",
    method,
    amountBDT,
    status: "processing",
    reference: createReference(METHOD_PREFIX[method]),
    createdAt: now,
    note: `${method.toUpperCase()} withdrawal to ${accountRef.trim()}`,
  };

  serverState.transactions = [transaction, ...serverState.transactions];
  serverState.balance = {
    ...serverState.balance,
    availableBDT: serverState.balance.availableBDT - amountBDT,
    lastSyncedAt: now,
  };

  return {
    transaction: { ...transaction },
    balance: { ...serverState.balance },
  };
}

/**
 * Places a simulated presentation-layer wager against the in-memory balance.
 * Future backend endpoint: POST /api/v1/games/:slug/wager
 */
export async function placeMockBet(payload: {
  gameSlug: string;
  amountBDT: number;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  await simulateLatency(150, 280);

  const { gameSlug, amountBDT } = payload;

  if (isFutureIsoTimestamp(serverState.rgSettings.selfExcludedUntil)) {
    throw new Error("Wagering is disabled during active self-exclusion.");
  }

  if (isFutureIsoTimestamp(serverState.rgSettings.coolingOffUntil)) {
    throw new Error("Wagering is paused during your cooling-off period.");
  }

  const game = MOCK_GAMES.find((g) => g.slug === gameSlug);
  if (!game) {
    throw new Error("Selected game could not be found.");
  }

  if (!Number.isFinite(amountBDT) || amountBDT < game.minBetBDT) {
    throw new Error(
      `Minimum wager for ${game.title} is ${formatBDT(game.minBetBDT)}.`
    );
  }

  if (amountBDT > game.maxBetBDT) {
    throw new Error(
      `Maximum wager for ${game.title} is ${formatBDT(game.maxBetBDT)}.`
    );
  }

  if (amountBDT > serverState.balance.availableBDT) {
    throw new Error(
      `Insufficient balance. Available: ${formatBDT(serverState.balance.availableBDT)}.`
    );
  }

  const dailyWagerLimit = serverState.rgSettings.dailyWagerLimitBDT;
  if (dailyWagerLimit !== null) {
    const wageredToday = getTodayWageredBDT();
    if (wageredToday + amountBDT > dailyWagerLimit) {
      throw new Error(
        `This wager exceeds your daily wager limit of ${formatBDT(dailyWagerLimit)}.`
      );
    }
  }

  const now = new Date().toISOString();
  const transaction: Transaction = {
    id: `tx-${serverState.txSequence++}`,
    type: "bet",
    amountBDT,
    status: "completed",
    reference: createReference("BET"),
    createdAt: now,
    note: `${game.title} mock wager`,
  };

  serverState.transactions = [transaction, ...serverState.transactions];
  serverState.balance = {
    ...serverState.balance,
    availableBDT: serverState.balance.availableBDT - amountBDT,
    lastSyncedAt: now,
  };

  return {
    transaction: { ...transaction },
    balance: { ...serverState.balance },
  };
}

/**
 * Returns recent settled Crash/Aviator round multipliers.
 * Future backend endpoint: GET /api/v1/crash/history
 */
export async function getCrashHistory(): Promise<CrashRound[]> {
  await simulateLatency(150, 260);
  return MOCK_CRASH_ROUNDS.map((r) => ({ ...r }));
}

/**
 * Returns the live bet feed for the current Crash round.
 * Future backend endpoint: GET /api/v1/crash/live-bets
 */
export async function getCrashLiveBets(): Promise<CrashBet[]> {
  await simulateLatency(150, 260);
  return MOCK_CRASH_LIVE_BETS.map((b) => ({ ...b }));
}

/**
 * Issues a short-lived presentation-layer mock game session token.
 * Future backend endpoint: POST /api/v1/games/:slug/session
 */
export async function launchGameSession(slug: string): Promise<GameSession> {
  await simulateLatency(260, 400);

  if (isFutureIsoTimestamp(serverState.rgSettings.selfExcludedUntil)) {
    throw new Error(
      "Game sessions cannot be launched while self-exclusion is active."
    );
  }

  const game = MOCK_GAMES.find((g) => g.slug === slug);
  if (!game) {
    throw new Error(`Game "${slug}" is unavailable.`);
  }

  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const sessionId = `sess_${slug}_${serverState.sessionSequence++}_${Date.now().toString(36)}`;

  return {
    sessionId,
    gameSlug: game.slug,
    launchUrl: game.launchUrl,
    expiresAt,
    serverBalanceBDT: serverState.balance.availableBDT,
  };
}

/**
 * Lists active promotions and transparent wagering terms.
 * Future backend endpoint: GET /api/v1/promotions
 */
export async function getPromotions(): Promise<Promotion[]> {
  await simulateLatency(150, 260);
  return MOCK_PROMOTIONS.map((p) => ({ ...p, terms: [...p.terms] }));
}

/**
 * Returns VIP loyalty tier definitions and BDT progression thresholds.
 * Future backend endpoint: GET /api/v1/vip/tiers
 */
export async function getVipTiers(): Promise<VipTier[]> {
  await simulateLatency(150, 260);
  return MOCK_VIP_TIERS.map((t) => ({ ...t, perks: [...t.perks] }));
}

/**
 * Updates the player's responsible gaming limits and safety controls.
 * Future backend endpoint: PATCH /api/v1/responsible-gaming/limits
 */
export async function updateResponsibleGamingLimits(
  settings: Partial<ResponsibleGamingSettings>
): Promise<ResponsibleGamingSettings> {
  await simulateLatency(200, 350);

  if (
    settings.dailyDepositLimitBDT !== undefined &&
    settings.dailyDepositLimitBDT !== null &&
    settings.dailyDepositLimitBDT < 500
  ) {
    throw new Error("Daily deposit limit must be at least ৳500.00 or disabled.");
  }

  if (
    settings.weeklyLossLimitBDT !== undefined &&
    settings.weeklyLossLimitBDT !== null &&
    settings.weeklyLossLimitBDT < 500
  ) {
    throw new Error("Weekly loss limit must be at least ৳500.00 or disabled.");
  }

  if (
    settings.dailyWagerLimitBDT !== undefined &&
    settings.dailyWagerLimitBDT !== null &&
    settings.dailyWagerLimitBDT < 500
  ) {
    throw new Error("Daily wager limit must be at least ৳500.00 or disabled.");
  }

  if (
    settings.sessionReminderMinutes !== undefined &&
    (settings.sessionReminderMinutes < 15 ||
      settings.sessionReminderMinutes > 240)
  ) {
    throw new Error("Session reminder must be between 15 and 240 minutes.");
  }

  serverState.rgSettings = {
    ...serverState.rgSettings,
    ...settings,
  };

  return { ...serverState.rgSettings };
}

// ---------------------------------------------------------------------------
// Mock CMS, Payment Channels, Referral & Admin State (Offline Preview)
// ---------------------------------------------------------------------------

let mockPaymentChannels: PaymentChannel[] = [
  {
    id: "ch-bkash-1",
    method: "bkash",
    label: "bKash Personal",
    accountNumber: "01700-000001",
    accountType: "personal",
    instructionBn:
      "এই নম্বরে Send Money করে নিচে আপনার bKash নম্বর ও TrxID সাবমিট করুন।",
    minDepositBDT: 200,
    maxDepositBDT: 100000,
    isActive: true,
    sortOrder: 1,
    updatedAt: new Date().toISOString(),
  },
  {
    id: "ch-nagad-1",
    method: "nagad",
    label: "Nagad Personal",
    accountNumber: "01800-000002",
    accountType: "personal",
    instructionBn:
      "এই নম্বরে Send Money করে নিচে আপনার Nagad নম্বর ও TrxID সাবমিট করুন।",
    minDepositBDT: 200,
    maxDepositBDT: 100000,
    isActive: true,
    sortOrder: 2,
    updatedAt: new Date().toISOString(),
  },
];

let mockSiteNotices: SiteNotice[] = [
  {
    id: "notice-1",
    title: "BN911 প্ল্যাটফর্মে স্বাগতম — ১০০% ওয়েলকাম বোনাস!",
    body: "প্রথম ডিপোজিটে ৳২৫,০০০ পর্যন্ত ১০০% ওয়েলকাম ম্যাচ বোনাস (১৫x ওয়েজারিং) এবং স্বচ্ছ BDT সিমলেস ওয়ালেট সুবিধা উপভোগ করুন।",
    imageUrl: null,
    badge: "জরুরি নোটিশ",
    ctaLabel: "বোনাস দেখুন",
    ctaHref: "/promotions",
    isActive: true,
    sortOrder: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "notice-2",
    title: "দ্রুত bKash ও Nagad ডিপোজিট নির্দেশনা",
    body: "ডিপোজিট পেজে প্রদর্শিত অফিসিয়াল bKash বা Nagad নম্বরে Send Money করার পর আপনার প্রেরক নম্বর ও সঠিক TrxID দিন। অ্যাডমিন যাচাইয়ের পর ব্যালেন্স যুক্ত হবে।",
    imageUrl: null,
    badge: "পেমেন্ট",
    ctaLabel: "ডিপোজিট করুন",
    ctaHref: "/wallet?tab=deposit",
    isActive: true,
    sortOrder: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "notice-3",
    title: "রেফারেল ও VIP সারপ্রাইজ রিওয়ার্ড",
    body: "বন্ধুদের আমন্ত্রণ জানিয়ে আপনার রেফারেল প্রগ্রেস ট্র্যাক করুন এবং Bronze থেকে Diamond VIP টায়ারে সাপ্তাহিক ১২% পর্যন্ত ক্যাশব্যাক আনলক করুন।",
    imageUrl: null,
    badge: "বোনাস",
    ctaLabel: "রেফারেল দেখুন",
    ctaHref: "/referral",
    isActive: true,
    sortOrder: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

let mockHeroBanners: HeroBanner[] = [
  {
    id: "banner-1",
    title: "১০০% ওয়েলকাম ডিপোজিট ম্যাচ ৳২৫,০০০ পর্যন্ত",
    subtitle: "bKash ও Nagad-এ দ্রুত BDT ডিপোজিট — স্লট ও ক্র্যাশ গেমে স্বচ্ছ ১৫x ওয়েজারিং।",
    imageUrl: "/assets/banners/welcome-bonus.svg",
    ctaHref: "/promotions",
    isActive: true,
    sortOrder: 1,
    updatedAt: new Date().toISOString(),
  },
  {
    id: "banner-2",
    title: "Aviator লাইভ ক্র্যাশ অ্যারেনা",
    subtitle: "রিয়েল-টাইম মাল্টিপ্লায়ার ও সার্ভার-ভেরিফাইড BDT সেটেলমেন্ট।",
    imageUrl: "/assets/banners/aviator-crash.svg",
    ctaHref: "/crash",
    isActive: true,
    sortOrder: 2,
    updatedAt: new Date().toISOString(),
  },
  {
    id: "banner-3",
    title: "BN911 VIP ক্লাব ও সাপ্তাহিক ক্যাশব্যাক",
    subtitle: "প্রতি সপ্তাহে ১২% পর্যন্ত ক্যাশব্যাক এবং দ্রুত উইথড্রয়াল সুবিধা।",
    imageUrl: "/assets/banners/vip-cashback.svg",
    ctaHref: "/vip",
    isActive: true,
    sortOrder: 3,
    updatedAt: new Date().toISOString(),
  },
];

export async function getSiteNotices(): Promise<SiteNotice[]> {
  await simulateLatency(120, 200);
  return mockSiteNotices
    .filter((n) => n.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getHeroBanners(): Promise<HeroBanner[]> {
  await simulateLatency(120, 200);
  return mockHeroBanners
    .filter((b) => b.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getPaymentChannels(): Promise<PaymentChannel[]> {
  await simulateLatency(120, 200);
  return mockPaymentChannels
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getMyReferral(): Promise<ReferralSummary> {
  await simulateLatency(140, 220);
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://bn911.app";
  return {
    referralCode: "BN911PRO",
    referralLink: `${origin}/auth/register?ref=BN911PRO`,
    totalReferredCount: 3,
    activeReferredCount: 2,
    totalBonusEarnedBDT: 1500,
    referrals: [
      {
        id: "ref-1",
        usernameMasked: "tan***91",
        joinedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
        isActive: true,
      },
      {
        id: "ref-2",
        usernameMasked: "sak***bd",
        joinedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        isActive: true,
      },
      {
        id: "ref-3",
        usernameMasked: "rif***24",
        joinedAt: new Date(Date.now() - 9 * 86400000).toISOString(),
        isActive: false,
      },
    ],
  };
}

export async function getAdminOverview(): Promise<AdminOverview> {
  await simulateLatency(120, 200);
  const pendingDeposits = serverState.transactions.filter(
    (t) => t.type === "deposit" && t.status === "pending"
  );
  const pendingWithdrawals = serverState.transactions.filter(
    (t) => t.type === "withdraw" && (t.status === "pending" || t.status === "processing")
  );
  return {
    totalUsers: 128,
    pendingDepositsCount: pendingDeposits.length,
    pendingDepositsBDT: pendingDeposits.reduce((s, t) => s + t.amountBDT, 0),
    pendingWithdrawalsCount: pendingWithdrawals.length,
    pendingWithdrawalsBDT: pendingWithdrawals.reduce((s, t) => s + t.amountBDT, 0),
    activePaymentChannelsCount: mockPaymentChannels.filter((c) => c.isActive).length,
    activeNoticesCount: mockSiteNotices.filter((n) => n.isActive).length,
    activeBannersCount: mockHeroBanners.filter((b) => b.isActive).length,
  };
}

export async function getAdminPaymentChannels(): Promise<PaymentChannel[]> {
  await simulateLatency(100, 180);
  return [...mockPaymentChannels].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function createPaymentChannel(payload: {
  method: MfsMethod;
  label: string;
  accountNumber: string;
  accountType: PaymentChannelAccountType;
  instructionBn: string;
  minDepositBDT?: number;
  maxDepositBDT?: number;
  isActive?: boolean;
  sortOrder?: number;
}): Promise<PaymentChannel> {
  await simulateLatency(150, 240);
  const created: PaymentChannel = {
    id: `ch-${Date.now()}`,
    method: payload.method,
    label: payload.label,
    accountNumber: payload.accountNumber,
    accountType: payload.accountType,
    instructionBn: payload.instructionBn,
    minDepositBDT: payload.minDepositBDT ?? 200,
    maxDepositBDT: payload.maxDepositBDT ?? 100000,
    isActive: payload.isActive ?? true,
    sortOrder: payload.sortOrder ?? mockPaymentChannels.length + 1,
    updatedAt: new Date().toISOString(),
  };
  mockPaymentChannels = [...mockPaymentChannels, created];
  return created;
}

export async function updatePaymentChannel(
  id: string,
  payload: Partial<{
    method: MfsMethod;
    label: string;
    accountNumber: string;
    accountType: PaymentChannelAccountType;
    instructionBn: string;
    minDepositBDT: number;
    maxDepositBDT: number;
    isActive: boolean;
    sortOrder: number;
  }>
): Promise<PaymentChannel> {
  await simulateLatency(120, 200);
  let updated: PaymentChannel | null = null;
  mockPaymentChannels = mockPaymentChannels.map((ch) => {
    if (ch.id !== id) return ch;
    updated = { ...ch, ...payload, updatedAt: new Date().toISOString() };
    return updated;
  });
  if (!updated) throw new Error("Payment channel not found.");
  return updated;
}

export async function deletePaymentChannel(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  await simulateLatency(100, 180);
  mockPaymentChannels = mockPaymentChannels.filter((c) => c.id !== id);
  return { deleted: true, id };
}

export async function getAdminTransactions(params?: {
  type?: TransactionType | "all";
  status?: TransactionStatus | "all";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<AdminTransaction>> {
  await simulateLatency(140, 220);
  const type = params?.type ?? "all";
  const status = params?.status ?? "pending";
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.max(1, params?.pageSize ?? 20);

  const filtered = serverState.transactions.filter((tx) => {
    if (type !== "all" && tx.type !== type) return false;
    if (status !== "all" && tx.status !== status) return false;
    return true;
  });

  const mapped: AdminTransaction[] = filtered.map((tx) => ({
    id: tx.id,
    userId: "usr-demo-911",
    username: "rafiq_bd911",
    userPhone: "+8801712348842",
    type: tx.type,
    method: tx.method ?? null,
    amountBDT: tx.amountBDT,
    balanceBeforeBDT: serverState.balance.availableBDT,
    balanceAfterBDT: serverState.balance.availableBDT,
    status: tx.status,
    reference: tx.reference,
    senderAccount: tx.senderAccount ?? "01712348842",
    externalTrxId: tx.externalTrxId ?? null,
    note: tx.note ?? null,
    createdAt: tx.createdAt,
  }));

  const total = mapped.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: mapped.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

export async function approveTransaction(
  txId: string,
  adminNote?: string
): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  await simulateLatency(180, 260);
  const target = serverState.transactions.find((t) => t.id === txId);
  if (!target) throw new Error("Transaction not found.");
  if (target.status !== "pending") throw new Error("Transaction is not pending.");

  const now = new Date().toISOString();
  target.status = "completed";
  if (adminNote) {
    target.note = `${target.note ?? ""} | Admin: ${adminNote}`.trim();
  }
  if (target.type === "deposit") {
    serverState.balance = {
      ...serverState.balance,
      availableBDT: serverState.balance.availableBDT + target.amountBDT,
      lastSyncedAt: now,
    };
  }
  return { transaction: { ...target }, balance: { ...serverState.balance } };
}

export async function rejectTransaction(
  txId: string,
  reason: string
): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  await simulateLatency(180, 260);
  const target = serverState.transactions.find((t) => t.id === txId);
  if (!target) throw new Error("Transaction not found.");
  if (target.status !== "pending") throw new Error("Transaction is not pending.");

  const now = new Date().toISOString();
  target.status = "failed";
  target.note = `${target.note ?? ""} | Rejected: ${reason}`.trim();
  if (target.type === "withdraw") {
    serverState.balance = {
      ...serverState.balance,
      availableBDT: serverState.balance.availableBDT + target.amountBDT,
      lastSyncedAt: now,
    };
  }
  return { transaction: { ...target }, balance: { ...serverState.balance } };
}

export async function getAdminNotices(): Promise<SiteNotice[]> {
  await simulateLatency(100, 180);
  return [...mockSiteNotices].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function createNotice(payload: {
  title: string;
  body: string;
  imageUrl?: string | null;
  badge?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}): Promise<SiteNotice> {
  await simulateLatency(140, 220);
  const now = new Date().toISOString();
  const created: SiteNotice = {
    id: `notice-${Date.now()}`,
    title: payload.title,
    body: payload.body,
    imageUrl: payload.imageUrl ?? null,
    badge: payload.badge ?? null,
    ctaLabel: payload.ctaLabel ?? null,
    ctaHref: payload.ctaHref ?? null,
    isActive: payload.isActive ?? true,
    sortOrder: payload.sortOrder ?? mockSiteNotices.length + 1,
    createdAt: now,
    updatedAt: now,
  };
  mockSiteNotices = [...mockSiteNotices, created];
  return created;
}

export async function updateNotice(
  id: string,
  payload: Partial<{
    title: string;
    body: string;
    imageUrl: string | null;
    badge: string | null;
    ctaLabel: string | null;
    ctaHref: string | null;
    isActive: boolean;
    sortOrder: number;
  }>
): Promise<SiteNotice> {
  await simulateLatency(120, 200);
  let updated: SiteNotice | null = null;
  mockSiteNotices = mockSiteNotices.map((n) => {
    if (n.id !== id) return n;
    updated = { ...n, ...payload, updatedAt: new Date().toISOString() };
    return updated;
  });
  if (!updated) throw new Error("Notice not found.");
  return updated;
}

export async function deleteNotice(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  await simulateLatency(100, 180);
  mockSiteNotices = mockSiteNotices.filter((n) => n.id !== id);
  return { deleted: true, id };
}

export async function getAdminBanners(): Promise<HeroBanner[]> {
  await simulateLatency(100, 180);
  return [...mockHeroBanners].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function createBanner(payload: {
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  ctaHref?: string;
  isActive?: boolean;
  sortOrder?: number;
}): Promise<HeroBanner> {
  await simulateLatency(140, 220);
  const created: HeroBanner = {
    id: `banner-${Date.now()}`,
    title: payload.title,
    subtitle: payload.subtitle ?? null,
    imageUrl: payload.imageUrl,
    ctaHref: payload.ctaHref ?? "/promotions",
    isActive: payload.isActive ?? true,
    sortOrder: payload.sortOrder ?? mockHeroBanners.length + 1,
    updatedAt: new Date().toISOString(),
  };
  mockHeroBanners = [...mockHeroBanners, created];
  return created;
}

export async function updateBanner(
  id: string,
  payload: Partial<{
    title: string;
    subtitle: string | null;
    imageUrl: string;
    ctaHref: string;
    isActive: boolean;
    sortOrder: number;
  }>
): Promise<HeroBanner> {
  await simulateLatency(120, 200);
  let updated: HeroBanner | null = null;
  mockHeroBanners = mockHeroBanners.map((b) => {
    if (b.id !== id) return b;
    updated = { ...b, ...payload, updatedAt: new Date().toISOString() };
    return updated;
  });
  if (!updated) throw new Error("Banner not found.");
  return updated;
}

export async function deleteBanner(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  await simulateLatency(100, 180);
  mockHeroBanners = mockHeroBanners.filter((b) => b.id !== id);
  return { deleted: true, id };
}

export async function getAdminUsers(params?: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<AdminUser>> {
  await simulateLatency(120, 200);
  const q = (params?.search ?? "").trim().toLowerCase();
  const baseUsers: AdminUser[] = [
    {
      id: "usr-demo-911",
      username: "rafiq_bd911",
      displayName: "Rafiqul Islam",
      email: "rafiq@bn911.example",
      phone: "+8801712348842",
      vipTier: "Gold",
      kycStatus: "verified",
      isAdmin: true,
      isActive: true,
      referralCode: "BN911PRO",
      availableBDT: serverState.balance.availableBDT,
      bonusBDT: serverState.balance.bonusBDT,
      lockedBDT: serverState.balance.lockedBDT,
      totalWageredBDT: 1485000,
      createdAt: new Date(Date.now() - 45 * 86400000).toISOString(),
    },
    {
      id: "usr-demo-912",
      username: "tanvir_dhaka",
      displayName: "Tanvir Ahmed",
      email: "tanvir@example.com",
      phone: "+8801819223344",
      vipTier: "Silver",
      kycStatus: "pending",
      isAdmin: false,
      isActive: true,
      referralCode: "BN7K9P2M",
      availableBDT: 4850,
      bonusBDT: 500,
      lockedBDT: 0,
      totalWageredBDT: 310000,
      createdAt: new Date(Date.now() - 12 * 86400000).toISOString(),
    },
  ];
  const filtered = q
    ? baseUsers.filter(
        (u) =>
          u.username.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q) ||
          (u.email ?? "").toLowerCase().includes(q)
      )
    : baseUsers;

  return {
    items: filtered,
    total: filtered.length,
    page: 1,
    pageSize: params?.pageSize ?? 20,
    totalPages: 1,
  };
}

// ---------------------------------------------------------------------------
// Mock Profile, Withdrawal Password & Bet History
// ---------------------------------------------------------------------------

let mockWithdrawPassword: string | null = null;
let mockProfileState: UserProfile = {
  ...DEFAULT_DEMO_USER,
  isAdmin: true,
  referralCode: "BN911PRO",
  accountNumber: "91148291",
  hasWithdrawPassword: false,
};

export async function updateProfile(payload: {
  displayName?: string;
  email?: string;
}): Promise<UserProfile> {
  await simulateLatency(160, 260);
  if (payload.displayName !== undefined) {
    const trimmed = payload.displayName.trim();
    if (trimmed.length < 2) {
      throw new Error("Display name must be at least 2 characters.");
    }
    mockProfileState = { ...mockProfileState, displayName: trimmed };
  }
  if (payload.email !== undefined) {
    const normalized = payload.email.trim().toLowerCase();
    if (!normalized.includes("@")) {
      throw new Error("Enter a valid email address.");
    }
    mockProfileState = { ...mockProfileState, email: normalized };
  }
  return { ...mockProfileState };
}

export async function setWithdrawPassword(payload: {
  currentPassword?: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ hasWithdrawPassword: boolean; message: string }> {
  await simulateLatency(160, 260);
  const next = payload.newPassword.trim();
  const confirm = payload.confirmPassword.trim();
  if (next.length < 4 || next.length > 20) {
    throw new Error("Withdrawal password must be between 4 and 20 characters.");
  }
  if (next !== confirm) {
    throw new Error("New withdrawal password and confirmation do not match.");
  }
  if (mockWithdrawPassword !== null) {
    if (!payload.currentPassword || payload.currentPassword.trim() !== mockWithdrawPassword) {
      throw new Error("Current withdrawal password is incorrect.");
    }
  }
  mockWithdrawPassword = next;
  mockProfileState = { ...mockProfileState, hasWithdrawPassword: true };
  return {
    hasWithdrawPassword: true,
    message: "Withdrawal password saved successfully.",
  };
}

export async function getBetHistory(params?: {
  page?: number;
  pageSize?: number;
  type?: "all" | "bet" | "win" | "rollback";
}): Promise<BetHistoryResponse> {
  await simulateLatency(140, 240);
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, params?.pageSize ?? 15));
  const filterType = params?.type ?? "all";

  const gamingTxs: BetHistoryItem[] = serverState.transactions
    .filter((tx) => tx.type === "bet" || tx.type === "win")
    .map((tx) => ({
      id: tx.id,
      type: tx.type as "bet" | "win",
      gameSlug: tx.note?.toLowerCase().includes("aviator")
        ? "aviator"
        : tx.note?.toLowerCase().includes("super")
          ? "super-ace"
          : "fortune-gems",
      amountBDT: tx.amountBDT,
      status: tx.status,
      reference: tx.reference,
      providerRoundId: `rnd-${tx.reference}`,
      createdAt: tx.createdAt,
      note: tx.note ?? null,
    }));

  const filtered =
    filterType === "all"
      ? gamingTxs
      : gamingTxs.filter((tx) => tx.type === filterType);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;

  const bets = gamingTxs.filter((t) => t.type === "bet");
  const wins = gamingTxs.filter((t) => t.type === "win");

  return {
    items: filtered.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
    totalBetsCount: bets.length,
    totalWageredBDT: bets.reduce((acc, item) => acc + item.amountBDT, 0),
    totalWonBDT: wins.reduce((acc, item) => acc + item.amountBDT, 0),
  };
}

// ---------------------------------------------------------------------------
// Mock CAPTCHA & Phone-Only Registration
// ---------------------------------------------------------------------------

const MOCK_CAPTCHA_TTL_MS = 300_000;
const MOCK_CAPTCHA_DIGITS = "23456789";
const MOCK_CAPTCHA_COLORS = ["#F8FAFC", "#FDE047", "#38BDF8", "#34D399", "#FB923C"];
const mockCaptchaStore = new Map<string, { code: string; expiresAt: number }>();

function encodeBase64Utf8(input: string): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(input, "utf-8").toString("base64");
  }
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function buildMockCaptchaSvg(code: string): string {
  const width = 160;
  const height = 52;
  const curves = Array.from({ length: 4 }, (_, idx) => {
    const x1 = 8 + idx * 8;
    const y1 = 10 + ((idx * 11) % 30);
    const cx = 55 + idx * 14;
    const cy = idx % 2 === 0 ? 8 : 44;
    const x2 = 132 + idx * 5;
    const y2 = 14 + ((idx * 13) % 28);
    const stroke = MOCK_CAPTCHA_COLORS[(idx + 2) % MOCK_CAPTCHA_COLORS.length];
    return `<path d="M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="1.4" stroke-opacity="0.34" stroke-linecap="round"/>`;
  }).join("");

  const digits = code
    .split("")
    .map((digit, idx) => {
      const tx = 28 + idx * 32 + ((idx % 2 === 0 ? 1 : -1) * 2);
      const ty = 34 + (idx % 2 === 0 ? -2 : 2);
      const rot = idx % 2 === 0 ? -10 : 11;
      const color = MOCK_CAPTCHA_COLORS[(idx + digit.charCodeAt(0)) % MOCK_CAPTCHA_COLORS.length];
      return `<text x="0" y="0" text-anchor="middle" transform="translate(${tx} ${ty}) rotate(${rot})" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="28" font-weight="800" fill="${color}">${digit}</text>`;
    })
    .join("");

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Verification code">` +
    '<defs><linearGradient id="bn911-mock-cap" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0B1220"/><stop offset="100%" stop-color="#17253B"/></linearGradient></defs>' +
    `<rect width="${width}" height="${height}" rx="8" fill="url(#bn911-mock-cap)" stroke="#334155" stroke-width="1"/>` +
    curves +
    digits +
    "</svg>"
  );
}

export async function getCaptcha(): Promise<CaptchaChallenge> {
  await simulateLatency(90, 180);
  const code = Array.from({ length: 4 }, () => {
    const idx = Math.floor(Math.random() * MOCK_CAPTCHA_DIGITS.length);
    return MOCK_CAPTCHA_DIGITS[idx];
  }).join("");

  const captchaId = `mock-cap-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  mockCaptchaStore.set(captchaId, {
    code,
    expiresAt: Date.now() + MOCK_CAPTCHA_TTL_MS,
  });

  const svg = buildMockCaptchaSvg(code);
  return {
    captchaId,
    imageDataUrl: `data:image/svg+xml;base64,${encodeBase64Utf8(svg)}`,
    expiresInSeconds: 300,
  };
}

export async function mockRegister(
  payload: RegisterPayload
): Promise<UserProfile> {
  await simulateLatency(180, 320);

  const capId = payload.captchaId?.trim() ?? "";
  const capAns = payload.captchaAnswer?.trim() ?? "";
  const stored = capId ? mockCaptchaStore.get(capId) : undefined;
  if (capId) {
    mockCaptchaStore.delete(capId);
  }
  if (!stored || Date.now() > stored.expiresAt || stored.code !== capAns) {
    throw new Error("রোবট ভেরিফিকেশন কোড সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।");
  }

  const cleanedPhone = payload.phone.replace(/[\s\-()]+/g, "");
  const match = /^(?:\+?880|0)?(1[3-9]\d{8})$/.exec(cleanedPhone);
  if (!match) {
    throw new Error("সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)।");
  }
  if (payload.password.length < 6) {
    throw new Error("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
  }
  if (
    payload.confirmPassword !== undefined &&
    payload.confirmPassword !== payload.password
  ) {
    throw new Error("পাসওয়ার্ড দুটি মেলেনি।");
  }
  if (!payload.isAdultConfirmed) {
    throw new Error("অ্যাকাউন্ট খুলতে আপনার বয়স কমপক্ষে ১৮ বছর হতে হবে।");
  }

  const accountNumber = `911${Math.floor(10000 + Math.random() * 90000)}`;
  const username = payload.username?.trim() || `BN${accountNumber}`;
  const displayName =
    payload.displayName?.trim() || `Player ${accountNumber.slice(-4)}`;

  mockProfileState = {
    ...DEFAULT_DEMO_USER,
    id: `usr_${accountNumber}`,
    username,
    displayName,
    email: payload.email?.trim() ? payload.email.trim().toLowerCase() : null,
    phone: `+880${match[1]}`,
    isAgeVerified: true,
    isAdmin: true,
    referralCode: `BN${accountNumber.slice(-6)}`,
    accountNumber,
    hasWithdrawPassword: false,
    joinedAt: new Date().toISOString(),
  };

  return { ...mockProfileState };
}
