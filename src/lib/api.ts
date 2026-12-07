import * as live from "./api-client";
import * as mock from "./api-mock";
import type {
  CrashBet,
  CrashRound,
  Game,
  GameCategory,
  GameSession,
  HeroSlide,
  KycStatus,
  LiveWinner,
  NotificationItem,
  PaginatedResponse,
  PaymentMethod,
  Promotion,
  Provider,
  ResponsibleGamingSettings,
  Transaction,
  TransactionStatus,
  TransactionType,
  UserProfile,
  VipTier,
  WalletBalance,
} from "./types";

/**
 * Unified BN911 API Facade.
 * Controlled via NEXT_PUBLIC_API_MODE=mock|live (defaults to "mock" for offline preview).
 */
export const IS_LIVE_API = process.env.NEXT_PUBLIC_API_MODE === "live";

export {
  clearAuthTokens,
  getLiveCrashStreamUrl as getCrashStreamUrl,
  getStoredAccessToken,
} from "./api-client";

export async function login(payload: {
  identifier: string;
  password: string;
  rememberMe?: boolean;
}): Promise<UserProfile | null> {
  if (IS_LIVE_API) {
    const res = await live.liveLogin(payload);
    return res.user;
  }
  return null;
}

export async function register(payload: {
  username: string;
  email: string;
  phone: string;
  password: string;
  isAgeVerified: boolean;
  acceptedTerms: boolean;
}): Promise<UserProfile | null> {
  if (IS_LIVE_API) {
    const res = await live.liveRegister(payload);
    return res.user;
  }
  return null;
}

export async function logout(): Promise<void> {
  if (IS_LIVE_API) {
    await live.liveLogout();
  }
}

export async function getMe(): Promise<UserProfile | null> {
  if (IS_LIVE_API) {
    return live.liveGetMe();
  }
  return null;
}

export async function getGames(params?: {
  category?: GameCategory;
  provider?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<Game>> {
  return IS_LIVE_API ? live.liveGetGames(params) : mock.getGames(params);
}

export async function getGameBySlug(slug: string): Promise<Game | null> {
  return IS_LIVE_API ? live.liveGetGameBySlug(slug) : mock.getGameBySlug(slug);
}

export async function getRelatedGames(
  slug: string,
  limit = 6
): Promise<Game[]> {
  return IS_LIVE_API
    ? live.liveGetRelatedGames(slug, limit)
    : mock.getRelatedGames(slug, limit);
}

export async function getProviders(): Promise<Provider[]> {
  return IS_LIVE_API ? live.liveGetProviders() : mock.getProviders();
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  return IS_LIVE_API ? live.liveGetHeroSlides() : mock.getHeroSlides();
}

export async function getLiveWinners(): Promise<LiveWinner[]> {
  return IS_LIVE_API ? live.liveGetLiveWinners() : mock.getLiveWinners();
}

export async function getJackpotPool(): Promise<{
  amountBDT: number;
  updatedAt: string;
}> {
  return IS_LIVE_API ? live.liveGetJackpotPool() : mock.getJackpotPool();
}

export async function getBalance(): Promise<WalletBalance> {
  return IS_LIVE_API ? live.liveGetBalance() : mock.getBalance();
}

export async function getTransactions(params?: {
  type?: TransactionType | "all";
  status?: TransactionStatus | "all";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<Transaction>> {
  return IS_LIVE_API
    ? live.liveGetTransactions(params)
    : mock.getTransactions(params);
}

export async function createDeposit(payload: {
  amountBDT: number;
  method: PaymentMethod;
  accountRef: string;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return IS_LIVE_API
    ? live.liveCreateDeposit(payload)
    : mock.createDeposit(payload);
}

export async function createWithdraw(payload: {
  amountBDT: number;
  method: PaymentMethod;
  accountRef: string;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return IS_LIVE_API
    ? live.liveCreateWithdraw(payload)
    : mock.createWithdraw(payload);
}

export async function placeMockBet(payload: {
  gameSlug: string;
  amountBDT: number;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return IS_LIVE_API
    ? live.livePlaceMockBet(payload)
    : mock.placeMockBet(payload);
}

export async function getCrashHistory(): Promise<CrashRound[]> {
  return IS_LIVE_API ? live.liveGetCrashHistory() : mock.getCrashHistory();
}

export async function getCrashLiveBets(): Promise<CrashBet[]> {
  return IS_LIVE_API ? live.liveGetCrashLiveBets() : mock.getCrashLiveBets();
}

export async function launchGameSession(slug: string): Promise<GameSession> {
  return IS_LIVE_API
    ? live.liveLaunchGameSession(slug)
    : mock.launchGameSession(slug);
}

export async function getPromotions(): Promise<Promotion[]> {
  return IS_LIVE_API ? live.liveGetPromotions() : mock.getPromotions();
}

export async function claimPromotion(slug: string): Promise<void> {
  if (IS_LIVE_API) {
    await live.liveClaimPromotion(slug);
  }
}

export async function getVipTiers(): Promise<VipTier[]> {
  return IS_LIVE_API ? live.liveGetVipTiers() : mock.getVipTiers();
}

export async function getResponsibleGamingSettings(): Promise<ResponsibleGamingSettings | null> {
  if (IS_LIVE_API) {
    return live.liveGetResponsibleGamingSettings();
  }
  return null;
}

export async function updateResponsibleGamingLimits(
  settings: Partial<ResponsibleGamingSettings>
): Promise<ResponsibleGamingSettings> {
  return IS_LIVE_API
    ? live.liveUpdateResponsibleGamingLimits(settings)
    : mock.updateResponsibleGamingLimits(settings);
}

export async function activateCoolingOff(
  duration: "24h" | "7d" | "30d"
): Promise<ResponsibleGamingSettings> {
  if (IS_LIVE_API) {
    return live.liveActivateCoolingOff(duration);
  }
  const hours = duration === "24h" ? 24 : duration === "7d" ? 24 * 7 : 24 * 30;
  const until = new Date(Date.now() + hours * 3600 * 1000).toISOString();
  return mock.updateResponsibleGamingLimits({ coolingOffUntil: until });
}

export async function activateSelfExclusion(
  duration: "6m" | "1y" | "5y",
  confirmedConsequences: boolean
): Promise<ResponsibleGamingSettings> {
  if (IS_LIVE_API) {
    return live.liveActivateSelfExclusion(duration, confirmedConsequences);
  }
  const days = duration === "6m" ? 180 : duration === "1y" ? 365 : 1825;
  const until = new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();
  return mock.updateResponsibleGamingLimits({ selfExcludedUntil: until });
}

export async function submitKyc(payload: {
  documentType: "nid" | "passport" | "driving_license";
  fullName: string;
  documentNumber: string;
}): Promise<{ kycStatus: KycStatus; message: string }> {
  if (IS_LIVE_API) {
    return live.liveSubmitKyc(payload);
  }
  return {
    kycStatus: "pending",
    message: "Your demo identity verification is now under review (24–48h).",
  };
}

export async function getNotifications(): Promise<NotificationItem[] | null> {
  if (IS_LIVE_API) {
    return live.liveGetNotifications();
  }
  return null;
}

export async function markNotificationReadRemote(id: string): Promise<void> {
  if (IS_LIVE_API) {
    await live.liveMarkNotificationRead(id);
  }
}

export async function markAllNotificationsReadRemote(): Promise<void> {
  if (IS_LIVE_API) {
    await live.liveMarkAllNotificationsRead();
  }
}

export async function createSupportTicket(payload: {
  topic: "wallet" | "kyc" | "technical" | "responsible_gaming" | "other";
  subject?: string;
  message: string;
}): Promise<{ reference: string }> {
  if (IS_LIVE_API) {
    return live.liveCreateSupportTicket(payload);
  }
  return {
    reference: `BN-${Math.floor(100000 + Math.random() * 900000)}`,
  };
}
