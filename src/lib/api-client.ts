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

const ACCESS_TOKEN_KEY = "bn911_access_token";
const REFRESH_TOKEN_KEY = "bn911_refresh_token";

function getBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
    "http://localhost:8000"
  );
}

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function storeAuthTokens(accessToken: string, refreshToken: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearAuthTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
}

function createIdempotencyKey(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      detail?: string | Array<{ msg?: string }>;
      error?: { message?: string; details?: Array<{ msg?: string }> };
    };
    if (data.error?.message) {
      if (data.error.details && data.error.details.length > 0 && data.error.details[0]?.msg) {
        return data.error.details[0].msg;
      }
      return data.error.message;
    }
    if (typeof data.detail === "string") return data.detail;
    if (Array.isArray(data.detail) && data.detail[0]?.msg) {
      return data.detail[0].msg;
    }
  } catch {
    // fallback below
  }
  return `Request failed with status ${response.status}.`;
}

let refreshInFlight: Promise<boolean> | null = null;

async function attemptSilentRefresh(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) {
      clearAuthTokens();
      return false;
    }

    try {
      const resp = await fetch(`${getBaseUrl()}/api/v1/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!resp.ok) {
        clearAuthTokens();
        return false;
      }
      const data = (await resp.json()) as {
        access_token: string;
        refresh_token: string;
      };
      storeAuthTokens(data.access_token, data.refresh_token);
      return true;
    } catch {
      clearAuthTokens();
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
  headers?: Record<string, string>;
  retried?: boolean;
}

async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = "GET", body, auth = false, headers = {}, retried = false } = options;

  const finalHeaders: Record<string, string> = {
    ...headers,
  };
  if (body !== undefined) {
    finalHeaders["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getStoredAccessToken();
    if (token) {
      finalHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  const resp = await fetch(`${getBaseUrl()}${path}`, {
    method,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (resp.status === 401 && auth && !retried) {
    const refreshed = await attemptSilentRefresh();
    if (refreshed) {
      return apiRequest<T>(path, { ...options, retried: true });
    }
  }

  if (!resp.ok) {
    throw new Error(await parseErrorMessage(resp));
  }

  if (resp.status === 204) {
    return undefined as T;
  }

  return (await resp.json()) as T;
}

export interface LiveAuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  expires_in: number;
  user: UserProfile;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export interface RegisterPayload {
  phone: string;
  password: string;
  confirmPassword?: string;
  isAdultConfirmed: boolean;
  captchaId?: string;
  captchaAnswer?: string;
  referralCode?: string;
  username?: string;
  email?: string;
  displayName?: string;
}

export async function liveGetCaptcha(): Promise<CaptchaChallenge> {
  return apiRequest<CaptchaChallenge>("/api/v1/auth/captcha");
}

export async function liveLogin(payload: {
  identifier: string;
  password: string;
  rememberMe?: boolean;
}): Promise<LiveAuthResponse> {
  const res = await apiRequest<LiveAuthResponse>("/api/v1/auth/login", {
    method: "POST",
    body: {
      identifier: payload.identifier,
      password: payload.password,
      remember_me: Boolean(payload.rememberMe),
    },
  });
  storeAuthTokens(res.access_token, res.refresh_token);
  return res;
}

export async function liveRegister(
  payload: RegisterPayload
): Promise<LiveAuthResponse> {
  const res = await apiRequest<LiveAuthResponse>("/api/v1/auth/register", {
    method: "POST",
    body: {
      phone: payload.phone,
      password: payload.password,
      confirmPassword: payload.confirmPassword,
      isAdultConfirmed: payload.isAdultConfirmed,
      is_age_verified: payload.isAdultConfirmed,
      accepted_terms: true,
      captchaId: payload.captchaId,
      captchaAnswer: payload.captchaAnswer,
      referralCode: payload.referralCode || undefined,
      username: payload.username || undefined,
      email: payload.email || undefined,
      displayName: payload.displayName || undefined,
    },
  });
  storeAuthTokens(res.access_token, res.refresh_token);
  return res;
}

export async function liveLogout(): Promise<void> {
  const refreshToken = getStoredRefreshToken();
  try {
    await apiRequest("/api/v1/auth/logout", {
      method: "POST",
      auth: true,
      body: refreshToken ? { refresh_token: refreshToken } : {},
    });
  } catch {
    // Always clear local tokens on sign-out even if token already expired
  } finally {
    clearAuthTokens();
  }
}

export async function liveGetMe(): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/auth/me", { auth: true });
}

export async function liveGoogleLogin(payload: {
  idToken: string;
  referralCode?: string;
  isAdultConfirmed?: boolean;
}): Promise<LiveAuthResponse> {
  const res = await apiRequest<LiveAuthResponse>("/api/v1/auth/google", {
    method: "POST",
    body: {
      idToken: payload.idToken,
      referralCode: payload.referralCode || undefined,
      isAdultConfirmed: payload.isAdultConfirmed ?? true,
    },
  });
  storeAuthTokens(res.access_token, res.refresh_token);
  return res;
}

export async function liveForgotPasswordSend(
  identifier: string
): Promise<ForgotPasswordSendResponse> {
  return apiRequest<ForgotPasswordSendResponse>(
    "/api/v1/auth/forgot-password/send",
    {
      method: "POST",
      body: { identifier },
    }
  );
}

export async function liveForgotPasswordVerify(payload: {
  identifier: string;
  code: string;
}): Promise<ForgotPasswordVerifyResponse> {
  return apiRequest<ForgotPasswordVerifyResponse>(
    "/api/v1/auth/forgot-password/verify",
    {
      method: "POST",
      body: payload,
    }
  );
}

export async function liveForgotPasswordReset(payload: {
  resetToken: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ForgotPasswordResetResponse> {
  return apiRequest<ForgotPasswordResetResponse>(
    "/api/v1/auth/forgot-password/reset",
    {
      method: "POST",
      body: payload,
    }
  );
}

// ---------------------------------------------------------------------------
// Catalog, Lobby & Crash
// ---------------------------------------------------------------------------

export async function liveGetGames(params?: {
  category?: GameCategory;
  provider?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<Game>> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", params.category);
  if (params?.provider && params.provider !== "all") qs.set("provider", params.provider);
  if (params?.search) qs.set("search", params.search);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<PaginatedResponse<Game>>(`/api/v1/games${suffix}`);
}

export async function liveGetGameBySlug(slug: string): Promise<Game | null> {
  try {
    return await apiRequest<Game>(`/api/v1/games/${encodeURIComponent(slug)}`);
  } catch {
    return null;
  }
}

export async function liveGetRelatedGames(
  slug: string,
  limit = 6
): Promise<Game[]> {
  return apiRequest<Game[]>(
    `/api/v1/games/${encodeURIComponent(slug)}/related?limit=${limit}`
  );
}

export async function liveGetProviders(): Promise<Provider[]> {
  return apiRequest<Provider[]>("/api/v1/providers");
}

export async function liveGetHeroSlides(): Promise<HeroSlide[]> {
  return apiRequest<HeroSlide[]>("/api/v1/lobby/hero-slides");
}

export async function liveGetLiveWinners(): Promise<LiveWinner[]> {
  return apiRequest<LiveWinner[]>("/api/v1/lobby/live-winners");
}

export async function liveGetJackpotPool(): Promise<{
  amountBDT: number;
  updatedAt: string;
}> {
  return apiRequest<{ amountBDT: number; updatedAt: string }>(
    "/api/v1/lobby/jackpot"
  );
}

export async function liveGetCrashHistory(): Promise<CrashRound[]> {
  return apiRequest<CrashRound[]>("/api/v1/crash/history");
}

export async function liveGetCrashLiveBets(): Promise<CrashBet[]> {
  return apiRequest<CrashBet[]>("/api/v1/crash/live-bets");
}

export function getLiveCrashStreamUrl(): string {
  return `${getBaseUrl()}/api/v1/crash/stream`;
}

// ---------------------------------------------------------------------------
// Sessions & Sandbox Bet
// ---------------------------------------------------------------------------

export async function liveLaunchGameSession(slug: string): Promise<GameSession> {
  const device =
    typeof window !== "undefined" && window.innerWidth < 768
      ? "mobile"
      : "desktop";
  return apiRequest<GameSession>(
    `/api/v1/games/${encodeURIComponent(slug)}/session`,
    {
      method: "POST",
      auth: true,
      body: { device },
    }
  );
}

export async function livePlaceMockBet(payload: {
  gameSlug: string;
  amountBDT: number;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return apiRequest<{ transaction: Transaction; balance: WalletBalance }>(
    "/api/v1/games/sandbox-bet",
    {
      method: "POST",
      auth: true,
      body: payload,
    }
  );
}

// ---------------------------------------------------------------------------
// Wallet
// ---------------------------------------------------------------------------

export async function liveGetBalance(): Promise<WalletBalance> {
  return apiRequest<WalletBalance>("/api/v1/wallet/balance", { auth: true });
}

export async function liveGetTransactions(params?: {
  type?: TransactionType | "all";
  status?: TransactionStatus | "all";
  range?: "today" | "yesterday" | "7d" | "30d" | "all";
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<Transaction>> {
  const qs = new URLSearchParams();
  if (params?.type) qs.set("type", params.type);
  if (params?.status) qs.set("status", params.status);
  if (params?.range) qs.set("range", params.range);
  if (params?.startDate) qs.set("startDate", params.startDate);
  if (params?.endDate) qs.set("endDate", params.endDate);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<PaginatedResponse<Transaction>>(
    `/api/v1/wallet/transactions${suffix}`,
    { auth: true }
  );
}

export async function liveCreateDeposit(payload: {
  amountBDT: number;
  method: PaymentMethod;
  accountRef?: string;
  channelId?: string;
  senderAccount?: string;
  trxId?: string;
  promotionId?: string;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return apiRequest<{ transaction: Transaction; balance: WalletBalance }>(
    "/api/v1/wallet/deposit",
    {
      method: "POST",
      auth: true,
      headers: { "Idempotency-Key": createIdempotencyKey("dep") },
      body: {
        amountBDT: payload.amountBDT,
        method: payload.method,
        channelId: payload.channelId || undefined,
        senderAccount: payload.senderAccount || payload.accountRef,
        accountRef: payload.accountRef || payload.senderAccount,
        trxId: payload.trxId || undefined,
        promotionId: payload.promotionId || undefined,
      },
    }
  );
}

export async function liveCreateWithdraw(payload: {
  amountBDT: number;
  method: PaymentMethod;
  accountRef?: string;
  ewalletId?: string;
  withdrawPassword?: string;
}): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return apiRequest<{ transaction: Transaction; balance: WalletBalance }>(
    "/api/v1/wallet/withdraw",
    {
      method: "POST",
      auth: true,
      headers: { "Idempotency-Key": createIdempotencyKey("wdr") },
      body: payload,
    }
  );
}

export async function liveGetBoundEWallets(): Promise<EWalletListResponse> {
  return apiRequest<EWalletListResponse>("/api/v1/wallet/ewallets", {
    auth: true,
  });
}

export async function liveCreateBoundEWallet(payload: {
  method: MfsMethod;
  accountNumber: string;
  accountName: string;
}): Promise<UserEWallet> {
  return apiRequest<UserEWallet>("/api/v1/wallet/ewallets", {
    method: "POST",
    auth: true,
    body: payload,
  });
}

export async function liveDeleteBoundEWallet(
  ewalletId: string
): Promise<{ deleted: boolean }> {
  return apiRequest<{ deleted: boolean }>(
    `/api/v1/wallet/ewallets/${encodeURIComponent(ewalletId)}`,
    {
      method: "DELETE",
      auth: true,
    }
  );
}

// ---------------------------------------------------------------------------
// Responsible Gaming
// ---------------------------------------------------------------------------

export async function liveGetResponsibleGamingSettings(): Promise<ResponsibleGamingSettings> {
  return apiRequest<ResponsibleGamingSettings>("/api/v1/responsible-gaming", {
    auth: true,
  });
}

export async function liveUpdateResponsibleGamingLimits(
  settings: Partial<ResponsibleGamingSettings>
): Promise<ResponsibleGamingSettings> {
  return apiRequest<ResponsibleGamingSettings>(
    "/api/v1/responsible-gaming/limits",
    {
      method: "PATCH",
      auth: true,
      body: settings,
    }
  );
}

export async function liveActivateCoolingOff(
  duration: "24h" | "7d" | "30d"
): Promise<ResponsibleGamingSettings> {
  return apiRequest<ResponsibleGamingSettings>(
    "/api/v1/responsible-gaming/cooling-off",
    {
      method: "POST",
      auth: true,
      body: { duration },
    }
  );
}

export async function liveActivateSelfExclusion(
  duration: "6m" | "1y" | "5y",
  confirmedConsequences: boolean
): Promise<ResponsibleGamingSettings> {
  return apiRequest<ResponsibleGamingSettings>(
    "/api/v1/responsible-gaming/self-exclude",
    {
      method: "POST",
      auth: true,
      body: { duration, confirmedConsequences },
    }
  );
}

// ---------------------------------------------------------------------------
// Engagement (Promotions, VIP, KYC, Notifications, Support)
// ---------------------------------------------------------------------------

export async function liveGetPromotions(): Promise<Promotion[]> {
  return apiRequest<Promotion[]>("/api/v1/promotions");
}

export async function liveClaimPromotion(slug: string): Promise<void> {
  await apiRequest(`/api/v1/promotions/${encodeURIComponent(slug)}/claim`, {
    method: "POST",
    auth: true,
  });
}

export async function liveGetVipTiers(): Promise<VipTier[]> {
  return apiRequest<VipTier[]>("/api/v1/vip/tiers");
}

export async function liveSubmitKyc(payload: {
  documentType: "nid" | "passport" | "driving_license";
  fullName: string;
  documentNumber: string;
}): Promise<{ kycStatus: KycStatus; message: string }> {
  return apiRequest<{ kycStatus: KycStatus; message: string }>(
    "/api/v1/kyc/submit",
    {
      method: "POST",
      auth: true,
      body: payload,
    }
  );
}

export async function liveGetNotifications(): Promise<NotificationItem[]> {
  return apiRequest<NotificationItem[]>("/api/v1/notifications", { auth: true });
}

export async function liveMarkNotificationRead(
  notificationId: string
): Promise<NotificationItem> {
  return apiRequest<NotificationItem>(
    `/api/v1/notifications/${encodeURIComponent(notificationId)}/read`,
    {
      method: "PATCH",
      auth: true,
    }
  );
}

export async function liveMarkAllNotificationsRead(): Promise<{
  updatedCount: number;
}> {
  return apiRequest<{ updatedCount: number }>("/api/v1/notifications/read-all", {
    method: "POST",
    auth: true,
  });
}

export async function liveCreateSupportTicket(payload: {
  topic: "wallet" | "kyc" | "technical" | "responsible_gaming" | "other";
  subject?: string;
  message: string;
}): Promise<{ reference: string }> {
  return apiRequest<{ reference: string }>("/api/v1/support/tickets", {
    method: "POST",
    auth: true,
    body: payload,
  });
}

// ---------------------------------------------------------------------------
// Public CMS, Payment Channels & Referral
// ---------------------------------------------------------------------------

export async function liveGetSiteNotices(): Promise<SiteNotice[]> {
  return apiRequest<SiteNotice[]>("/api/v1/cms/notices");
}

export async function liveGetHeroBanners(): Promise<HeroBanner[]> {
  return apiRequest<HeroBanner[]>("/api/v1/cms/banners");
}

export async function liveGetPaymentChannels(): Promise<PaymentChannel[]> {
  return apiRequest<PaymentChannel[]>("/api/v1/wallet/payment-channels");
}

export async function liveGetMyReferral(): Promise<ReferralSummary> {
  return apiRequest<ReferralSummary>("/api/v1/referral/me", { auth: true });
}

// ---------------------------------------------------------------------------
// Admin Panel API
// ---------------------------------------------------------------------------

export async function liveGetAdminOverview(): Promise<AdminOverview> {
  return apiRequest<AdminOverview>("/api/v1/admin/overview", { auth: true });
}

export async function liveGetAdminPaymentChannels(): Promise<PaymentChannel[]> {
  return apiRequest<PaymentChannel[]>("/api/v1/admin/payment-channels", {
    auth: true,
  });
}

export async function liveCreatePaymentChannel(payload: {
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
  return apiRequest<PaymentChannel>("/api/v1/admin/payment-channels", {
    method: "POST",
    auth: true,
    body: payload,
  });
}

export async function liveUpdatePaymentChannel(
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
  return apiRequest<PaymentChannel>(
    `/api/v1/admin/payment-channels/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      auth: true,
      body: payload,
    }
  );
}

export async function liveDeletePaymentChannel(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/v1/admin/payment-channels/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      auth: true,
    }
  );
}

export async function liveGetAdminTransactions(params?: {
  type?: TransactionType | "all";
  status?: TransactionStatus | "all";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<AdminTransaction>> {
  const qs = new URLSearchParams();
  if (params?.type) qs.set("type", params.type);
  if (params?.status) qs.set("status", params.status);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<PaginatedResponse<AdminTransaction>>(
    `/api/v1/admin/transactions${suffix}`,
    { auth: true }
  );
}

export async function liveApproveTransaction(
  txId: string,
  adminNote?: string
): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return apiRequest<{ transaction: Transaction; balance: WalletBalance }>(
    `/api/v1/admin/transactions/${encodeURIComponent(txId)}/approve`,
    {
      method: "POST",
      auth: true,
      body: adminNote ? { adminNote } : {},
    }
  );
}

export async function liveRejectTransaction(
  txId: string,
  reason: string
): Promise<{ transaction: Transaction; balance: WalletBalance }> {
  return apiRequest<{ transaction: Transaction; balance: WalletBalance }>(
    `/api/v1/admin/transactions/${encodeURIComponent(txId)}/reject`,
    {
      method: "POST",
      auth: true,
      body: { reason },
    }
  );
}

export async function liveGetAdminNotices(): Promise<SiteNotice[]> {
  return apiRequest<SiteNotice[]>("/api/v1/admin/notices", { auth: true });
}

export async function liveCreateNotice(payload: {
  title: string;
  body: string;
  imageUrl?: string | null;
  badge?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}): Promise<SiteNotice> {
  return apiRequest<SiteNotice>("/api/v1/admin/notices", {
    method: "POST",
    auth: true,
    body: payload,
  });
}

export async function liveUpdateNotice(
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
  return apiRequest<SiteNotice>(
    `/api/v1/admin/notices/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      auth: true,
      body: payload,
    }
  );
}

export async function liveDeleteNotice(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/v1/admin/notices/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      auth: true,
    }
  );
}

export async function liveGetAdminBanners(): Promise<HeroBanner[]> {
  return apiRequest<HeroBanner[]>("/api/v1/admin/banners", { auth: true });
}

export async function liveCreateBanner(payload: {
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  ctaHref?: string;
  isActive?: boolean;
  sortOrder?: number;
}): Promise<HeroBanner> {
  return apiRequest<HeroBanner>("/api/v1/admin/banners", {
    method: "POST",
    auth: true,
    body: payload,
  });
}

export async function liveUpdateBanner(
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
  return apiRequest<HeroBanner>(
    `/api/v1/admin/banners/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      auth: true,
      body: payload,
    }
  );
}

export async function liveDeleteBanner(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/v1/admin/banners/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      auth: true,
    }
  );
}

export async function liveGetAdminUsers(params?: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<AdminUser>> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<PaginatedResponse<AdminUser>>(
    `/api/v1/admin/users${suffix}`,
    { auth: true }
  );
}

// ---------------------------------------------------------------------------
// Profile, Security Center, Personal Report & Bet History
// ---------------------------------------------------------------------------

export async function liveUpdateProfile(payload: {
  displayName?: string;
  email?: string;
  withdrawerName?: string;
  facebookId?: string;
  googleAccount?: string;
  whatsappNumber?: string;
  phone?: string;
}): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/profile/me", {
    method: "PATCH",
    auth: true,
    body: payload,
  });
}

export async function liveSetWithdrawPassword(payload: {
  currentPassword?: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ hasWithdrawPassword: boolean; message: string }> {
  return apiRequest<{ hasWithdrawPassword: boolean; message: string }>(
    "/api/v1/profile/withdraw-password",
    {
      method: "POST",
      auth: true,
      body: payload,
    }
  );
}

export async function liveChangeLoginPassword(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/api/v1/profile/change-password", {
    method: "POST",
    auth: true,
    body: payload,
  });
}

export async function liveSendVerificationCode(payload: {
  channel: "phone" | "email";
  target?: string;
}): Promise<VerificationSendResponse> {
  return apiRequest<VerificationSendResponse>(
    "/api/v1/profile/verification/send",
    {
      method: "POST",
      auth: true,
      body: payload,
    }
  );
}

export async function liveConfirmVerificationCode(payload: {
  channel: "phone" | "email";
  code: string;
}): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/profile/verification/confirm", {
    method: "POST",
    auth: true,
    body: payload,
  });
}

export async function liveGetPersonalReport(params?: {
  range?: "today" | "yesterday" | "7d" | "custom";
  startDate?: string;
  endDate?: string;
}): Promise<PersonalReportResponse> {
  const qs = new URLSearchParams();
  if (params?.range) qs.set("range", params.range);
  if (params?.startDate) qs.set("startDate", params.startDate);
  if (params?.endDate) qs.set("endDate", params.endDate);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<PersonalReportResponse>(
    `/api/v1/profile/personal-report${suffix}`,
    { auth: true }
  );
}

export async function liveGetBetHistory(params?: {
  page?: number;
  pageSize?: number;
  type?: "all" | "bet" | "win" | "rollback";
}): Promise<BetHistoryResponse> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set("page", String(params.page));
  if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
  if (params?.type) qs.set("type", params.type);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<BetHistoryResponse>(`/api/v1/profile/bet-history${suffix}`, {
    auth: true,
  });
}

// ---------------------------------------------------------------------------
// Daily Check-In & Rebate Rewards
// ---------------------------------------------------------------------------

export async function liveGetDailyCheckInStatus(): Promise<DailyCheckInStatus> {
  return apiRequest<DailyCheckInStatus>("/api/v1/rewards/checkin", {
    auth: true,
  });
}

export async function liveClaimDailyCheckIn(): Promise<DailyCheckInClaimResult> {
  return apiRequest<DailyCheckInClaimResult>("/api/v1/rewards/checkin", {
    method: "POST",
    auth: true,
  });
}

export async function liveGetRebateSummary(): Promise<RebateSummary> {
  return apiRequest<RebateSummary>("/api/v1/rewards/rebate", {
    auth: true,
  });
}

export async function liveClaimRebate(): Promise<RebateClaimResult> {
  return apiRequest<RebateClaimResult>("/api/v1/rewards/rebate/claim", {
    method: "POST",
    auth: true,
  });
}
