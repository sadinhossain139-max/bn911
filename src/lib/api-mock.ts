import {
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
import type {
  CrashBet,
  CrashRound,
  Game,
  GameCategory,
  GameSession,
  HeroSlide,
  LiveWinner,
  PaginatedResponse,
  PaymentMethod,
  Promotion,
  Provider,
  ResponsibleGamingSettings,
  Transaction,
  TransactionStatus,
  TransactionType,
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
  accountRef: string;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  await simulateLatency(220, 400);

  const { amountBDT, method, accountRef } = payload;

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

  if (!Number.isFinite(amountBDT) || amountBDT < 100) {
    throw new Error("Minimum deposit amount is ৳100.00.");
  }

  if (!accountRef || accountRef.trim().length < 4) {
    throw new Error("Please enter a valid payment account number or reference.");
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
  const transaction: Transaction = {
    id: `tx-${serverState.txSequence++}`,
    type: "deposit",
    method,
    amountBDT,
    status: "completed",
    reference: createReference(METHOD_PREFIX[method]),
    createdAt: now,
    note: `${method.toUpperCase()} deposit (${accountRef.trim()})`,
  };

  serverState.transactions = [transaction, ...serverState.transactions];
  serverState.balance = {
    ...serverState.balance,
    availableBDT: serverState.balance.availableBDT + amountBDT,
    lastSyncedAt: now,
  };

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
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  await simulateLatency(220, 400);

  const { amountBDT, method, accountRef } = payload;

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
