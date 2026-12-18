import * as live from "./api-client";
import type { RegisterPayload } from "./api-client";
import * as mock from "./api-mock";
import type {
  AdminOverview,
  AdminTransaction,
  AdminUser,
  BetHistoryResponse,
  CaptchaChallenge,
  CrashBet,
  CrashRound,
  DailyCheckInClaimResult,
  DailyCheckInStatus,
  EWalletListResponse,
  ForgotPasswordResetResponse,
  ForgotPasswordSendResponse,
  ForgotPasswordVerifyResponse,
  Game,
  GameCategory,
  GameSession,
  HeroBanner,
  HeroSlide,
  KycStatus,
  LiveWinner,
  MfsMethod,
  NotificationItem,
  PaginatedResponse,
  PaymentChannel,
  PaymentChannelAccountType,
  PaymentMethod,
  PersonalReportResponse,
  Promotion,
  Provider,
  RebateClaimResult,
  RebateSummary,
  ReferralSummary,
  ResponsibleGamingSettings,
  SiteNotice,
  Transaction,
  TransactionStatus,
  TransactionType,
  UserEWallet,
  UserProfile,
  VerificationSendResponse,
  VipTier,
  WalletBalance,
} from "./types";

/**
 * Unified BN911 API Facade.
 * Controlled via NEXT_PUBLIC_API_MODE=mock|live (defaults to "mock" for offline preview).
 */
export const IS_LIVE_API = process.env.NEXT_PUBLIC_API_MODE === "live";

export type { RegisterPayload } from "./api-client";

export {
  clearAuthTokens,
  getLiveCrashStreamUrl as getCrashStreamUrl,
  getStoredAccessToken,
} from "./api-client";

export async function getCaptcha(): Promise<CaptchaChallenge> {
  return IS_LIVE_API ? live.liveGetCaptcha() : mock.getCaptcha();
}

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

export async function register(
  payload: RegisterPayload
): Promise<UserProfile> {
  if (IS_LIVE_API) {
    const res = await live.liveRegister(payload);
    return res.user;
  }
  return mock.mockRegister(payload);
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
  return mock.mockGetMe();
}

export async function googleLogin(payload: {
  idToken: string;
  referralCode?: string;
  isAdultConfirmed?: boolean;
}): Promise<UserProfile> {
  if (IS_LIVE_API) {
    const res = await live.liveGoogleLogin(payload);
    return res.user;
  }
  return mock.mockGoogleLogin(payload);
}

export async function forgotPasswordSend(
  identifier: string
): Promise<ForgotPasswordSendResponse> {
  return IS_LIVE_API
    ? live.liveForgotPasswordSend(identifier)
    : mock.mockForgotPasswordSend(identifier);
}

export async function forgotPasswordVerify(payload: {
  identifier: string;
  code: string;
}): Promise<ForgotPasswordVerifyResponse> {
  return IS_LIVE_API
    ? live.liveForgotPasswordVerify(payload)
    : mock.mockForgotPasswordVerify(payload);
}

export async function forgotPasswordReset(payload: {
  resetToken: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ForgotPasswordResetResponse> {
  return IS_LIVE_API
    ? live.liveForgotPasswordReset(payload)
    : mock.mockForgotPasswordReset(payload);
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
  range?: "today" | "yesterday" | "7d" | "30d" | "all";
  startDate?: string;
  endDate?: string;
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
  accountRef?: string;
  channelId?: string;
  senderAccount?: string;
  trxId?: string;
  promotionId?: string;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return IS_LIVE_API
    ? live.liveCreateDeposit(payload)
    : mock.createDeposit(payload);
}

export async function createWithdraw(payload: {
  amountBDT: number;
  method: PaymentMethod;
  accountRef?: string;
  ewalletId?: string;
  withdrawPassword?: string;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return IS_LIVE_API
    ? live.liveCreateWithdraw(payload)
    : mock.createWithdraw(payload);
}

export async function getBoundEWallets(): Promise<EWalletListResponse> {
  return IS_LIVE_API ? live.liveGetBoundEWallets() : mock.getBoundEWallets();
}

export async function createBoundEWallet(payload: {
  method: MfsMethod;
  accountNumber: string;
  accountName: string;
}): Promise<UserEWallet> {
  return IS_LIVE_API
    ? live.liveCreateBoundEWallet(payload)
    : mock.createBoundEWallet(payload);
}

export async function deleteBoundEWallet(
  ewalletId: string
): Promise<{ deleted: boolean }> {
  return IS_LIVE_API
    ? live.liveDeleteBoundEWallet(ewalletId)
    : mock.deleteBoundEWallet(ewalletId);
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

// ---------------------------------------------------------------------------
// Public CMS, Payment Channels & Referral
// ---------------------------------------------------------------------------

export async function getSiteNotices(): Promise<SiteNotice[]> {
  return IS_LIVE_API ? live.liveGetSiteNotices() : mock.getSiteNotices();
}

export async function getHeroBanners(): Promise<HeroBanner[]> {
  return IS_LIVE_API ? live.liveGetHeroBanners() : mock.getHeroBanners();
}

export async function getPaymentChannels(): Promise<PaymentChannel[]> {
  return IS_LIVE_API ? live.liveGetPaymentChannels() : mock.getPaymentChannels();
}

export async function getMyReferral(): Promise<ReferralSummary> {
  return IS_LIVE_API ? live.liveGetMyReferral() : mock.getMyReferral();
}

// ---------------------------------------------------------------------------
// Admin Panel API
// ---------------------------------------------------------------------------

export async function getAdminOverview(): Promise<AdminOverview> {
  return IS_LIVE_API ? live.liveGetAdminOverview() : mock.getAdminOverview();
}

export async function getAdminPaymentChannels(): Promise<PaymentChannel[]> {
  return IS_LIVE_API
    ? live.liveGetAdminPaymentChannels()
    : mock.getAdminPaymentChannels();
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
  return IS_LIVE_API
    ? live.liveCreatePaymentChannel(payload)
    : mock.createPaymentChannel(payload);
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
  return IS_LIVE_API
    ? live.liveUpdatePaymentChannel(id, payload)
    : mock.updatePaymentChannel(id, payload);
}

export async function deletePaymentChannel(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return IS_LIVE_API
    ? live.liveDeletePaymentChannel(id)
    : mock.deletePaymentChannel(id);
}

export async function getAdminTransactions(params?: {
  type?: TransactionType | "all";
  status?: TransactionStatus | "all";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<AdminTransaction>> {
  return IS_LIVE_API
    ? live.liveGetAdminTransactions(params)
    : mock.getAdminTransactions(params);
}

export async function approveTransaction(
  txId: string,
  adminNote?: string
): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return IS_LIVE_API
    ? live.liveApproveTransaction(txId, adminNote)
    : mock.approveTransaction(txId, adminNote);
}

export async function rejectTransaction(
  txId: string,
  reason: string
): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return IS_LIVE_API
    ? live.liveRejectTransaction(txId, reason)
    : mock.rejectTransaction(txId, reason);
}

export async function getAdminNotices(): Promise<SiteNotice[]> {
  return IS_LIVE_API ? live.liveGetAdminNotices() : mock.getAdminNotices();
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
  return IS_LIVE_API ? live.liveCreateNotice(payload) : mock.createNotice(payload);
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
  return IS_LIVE_API
    ? live.liveUpdateNotice(id, payload)
    : mock.updateNotice(id, payload);
}

export async function deleteNotice(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return IS_LIVE_API ? live.liveDeleteNotice(id) : mock.deleteNotice(id);
}

export async function getAdminBanners(): Promise<HeroBanner[]> {
  return IS_LIVE_API ? live.liveGetAdminBanners() : mock.getAdminBanners();
}

export async function createBanner(payload: {
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  ctaHref?: string;
  isActive?: boolean;
  sortOrder?: number;
}): Promise<HeroBanner> {
  return IS_LIVE_API ? live.liveCreateBanner(payload) : mock.createBanner(payload);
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
  return IS_LIVE_API
    ? live.liveUpdateBanner(id, payload)
    : mock.updateBanner(id, payload);
}

export async function deleteBanner(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return IS_LIVE_API ? live.liveDeleteBanner(id) : mock.deleteBanner(id);
}

export async function getAdminUsers(params?: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<AdminUser>> {
  return IS_LIVE_API ? live.liveGetAdminUsers(params) : mock.getAdminUsers(params);
}

// ---------------------------------------------------------------------------
// Profile, Security Center, Personal Report & Bet History
// ---------------------------------------------------------------------------

export async function updateProfile(payload: {
  displayName?: string;
  email?: string;
  withdrawerName?: string;
  facebookId?: string;
  googleAccount?: string;
  whatsappNumber?: string;
  phone?: string;
}): Promise<UserProfile> {
  return IS_LIVE_API ? live.liveUpdateProfile(payload) : mock.updateProfile(payload);
}

export async function setWithdrawPassword(payload: {
  currentPassword?: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ hasWithdrawPassword: boolean; message: string }> {
  return IS_LIVE_API
    ? live.liveSetWithdrawPassword(payload)
    : mock.setWithdrawPassword(payload);
}

export async function changeLoginPassword(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ message: string }> {
  return IS_LIVE_API
    ? live.liveChangeLoginPassword(payload)
    : mock.changeLoginPassword(payload);
}

export async function sendVerificationCode(payload: {
  channel: "phone" | "email";
  target?: string;
}): Promise<VerificationSendResponse> {
  return IS_LIVE_API
    ? live.liveSendVerificationCode(payload)
    : mock.sendVerificationCode(payload);
}

export async function confirmVerificationCode(payload: {
  channel: "phone" | "email";
  code: string;
}): Promise<UserProfile> {
  return IS_LIVE_API
    ? live.liveConfirmVerificationCode(payload)
    : mock.confirmVerificationCode(payload);
}

export async function getPersonalReport(params?: {
  range?: "today" | "yesterday" | "7d" | "custom";
  startDate?: string;
  endDate?: string;
}): Promise<PersonalReportResponse> {
  return IS_LIVE_API
    ? live.liveGetPersonalReport(params)
    : mock.getPersonalReport(params);
}

export async function getBetHistory(params?: {
  page?: number;
  pageSize?: number;
  type?: "all" | "bet" | "win" | "rollback";
}): Promise<BetHistoryResponse> {
  return IS_LIVE_API
    ? live.liveGetBetHistory(params)
    : mock.getBetHistory(params);
}

// ---------------------------------------------------------------------------
// Daily Check-In & Rebate Rewards
// ---------------------------------------------------------------------------

export async function getDailyCheckInStatus(): Promise<DailyCheckInStatus> {
  return IS_LIVE_API
    ? live.liveGetDailyCheckInStatus()
    : mock.getDailyCheckInStatus();
}

export async function claimDailyCheckIn(): Promise<DailyCheckInClaimResult> {
  return IS_LIVE_API
    ? live.liveClaimDailyCheckIn()
    : mock.claimDailyCheckIn();
}

export async function getRebateSummary(): Promise<RebateSummary> {
  return IS_LIVE_API ? live.liveGetRebateSummary() : mock.getRebateSummary();
}

export async function claimRebate(): Promise<RebateClaimResult> {
  return IS_LIVE_API ? live.liveClaimRebate() : mock.claimRebate();
}
