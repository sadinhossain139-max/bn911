/**
 * BN911 Platform Data Contracts
 * Strict TypeScript domain models for games, wallet, crash arena, promotions,
 * VIP tiers, user profile, responsible gaming, and mock API responses.
 */

export type GameCategory =
  | "all"
  | "casino"
  | "slots"
  | "live-casino"
  | "crash"
  | "sports";

export type PlayableGameCategory = Exclude<GameCategory, "all">;

export type GameBadge = "NEW" | "HOT" | "EXCLUSIVE";

export type Volatility = "Low" | "Medium" | "High";

export interface Game {
  id: string;
  slug: string;
  title: string;
  provider: string;
  providerSlug: string;
  category: PlayableGameCategory;
  thumbnailUrl: string;
  accentColor: string;
  /** Return to Player percentage, e.g. 96.5 */
  rtp: number;
  volatility: Volatility;
  badge?: GameBadge;
  isFeatured: boolean;
  isPopular: boolean;
  minBetBDT: number;
  maxBetBDT: number;
  /** Internal presentation-layer mock frame path: /mock-frame/${slug} */
  launchUrl: string;
  description: string;
  rulesSummary: string;
}

export interface Provider {
  id: string;
  slug: string;
  name: string;
  gameCount: number;
}

export type HeroSlideTheme = "cyan" | "gold" | "violet";

export interface HeroSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  theme: HeroSlideTheme;
}

export interface LiveWinner {
  id: string;
  playerMasked: string;
  gameTitle: string;
  gameSlug: string;
  betBDT: number;
  payoutBDT: number;
  multiplier: number;
  timestamp: string;
}

export interface CrashRound {
  id: string;
  roundNumber: number;
  multiplier: number;
  timestamp: string;
}

export type CrashBetStatus = "active" | "cashed_out" | "busted";

export interface CrashBet {
  id: string;
  playerMasked: string;
  betBDT: number;
  cashoutMultiplier: number | null;
  payoutBDT: number | null;
  status: CrashBetStatus;
}

export interface WalletBalance {
  availableBDT: number;
  bonusBDT: number;
  lockedBDT: number;
  currency: "BDT";
  lastSyncedAt: string;
}

export type PaymentMethod =
  | "bkash"
  | "nagad"
  | "rocket"
  | "bank"
  | "card"
  | "crypto";

export type TransactionType =
  | "deposit"
  | "withdraw"
  | "bet"
  | "win"
  | "bonus";

export type TransactionStatus =
  | "completed"
  | "pending"
  | "processing"
  | "failed";

export interface Transaction {
  id: string;
  type: TransactionType;
  method?: PaymentMethod;
  amountBDT: number;
  status: TransactionStatus;
  reference: string;
  senderAccount?: string | null;
  externalTrxId?: string | null;
  createdAt: string;
  note?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type PromotionCategory =
  | "welcome"
  | "reload"
  | "cashback"
  | "tournament";

export interface Promotion {
  id: string;
  slug: string;
  title: string;
  category: PromotionCategory;
  badge?: string;
  headlineAmount: string;
  summary: string;
  wageringRequirement: string;
  minDepositBDT: number;
  expiresAt: string;
  terms: string[];
}

export type VipTierName =
  | "Bronze"
  | "Silver"
  | "Gold"
  | "Platinum"
  | "Diamond";

export interface VipTier {
  name: VipTierName;
  minWagerBDT: number;
  cashbackPercent: number;
  weeklyBonusBDT: number;
  dailyWithdrawLimitBDT: number;
  dedicatedHost: boolean;
  birthdayGiftBDT: number;
  perks: string[];
}

export type KycStatus = "unverified" | "pending" | "verified";

export interface CaptchaChallenge {
  captchaId: string;
  imageDataUrl: string;
  expiresInSeconds: number;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  vipTier: VipTierName;
  vipProgressPercent: number;
  totalWageredBDT: number;
  kycStatus: KycStatus;
  isAgeVerified: boolean;
  isAdmin?: boolean;
  referralCode?: string;
  accountNumber?: string;
  hasWithdrawPassword?: boolean;
  withdrawerName?: string | null;
  facebookId?: string | null;
  googleAccount?: string | null;
  whatsappNumber?: string | null;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  boundEwalletsCount?: number;
  securityScore?: number;
  securityLevel?: "Low" | "Medium" | "High";
  joinedAt: string;
}

export interface BetHistoryItem {
  id: string;
  type: "bet" | "win" | "rollback";
  gameSlug?: string | null;
  amountBDT: number;
  status: TransactionStatus;
  reference: string;
  providerRoundId?: string | null;
  createdAt: string;
  note?: string | null;
}

export interface BetHistoryResponse {
  items: BetHistoryItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  totalBetsCount: number;
  totalWageredBDT: number;
  totalWonBDT: number;
}

export interface ResponsibleGamingSettings {
  dailyDepositLimitBDT: number | null;
  weeklyLossLimitBDT: number | null;
  dailyWagerLimitBDT: number | null;
  sessionReminderMinutes: number;
  coolingOffUntil: string | null;
  selfExcludedUntil: string | null;
}

export type NotificationCategory = "wallet" | "promo" | "system" | "safety";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  category: NotificationCategory;
}

export interface GameSession {
  sessionId: string;
  gameSlug: string;
  launchUrl: string;
  expiresAt: string;
  serverBalanceBDT: number;
}

export type MfsMethod = "bkash" | "nagad";
export type PaymentChannelAccountType = "personal" | "agent" | "merchant";

export interface PaymentChannel {
  id: string;
  method: MfsMethod;
  label: string;
  accountNumber: string;
  accountType: PaymentChannelAccountType;
  instructionBn: string;
  minDepositBDT: number;
  maxDepositBDT: number;
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface SiteNotice {
  id: string;
  title: string;
  body: string;
  imageUrl?: string | null;
  badge?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface HeroBanner {
  id: string;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  ctaHref: string;
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface ReferredUserItem {
  id: string;
  usernameMasked: string;
  joinedAt: string;
  isActive: boolean;
  totalDepositBDT?: number;
  totalBetBDT?: number;
  isValidReferral?: boolean;
}

export interface AgencyTierRule {
  vipLevel: string;
  bonusLabel: string;
  bonusBDT: number;
  minDepositBDT: number;
  minBetBDT: number;
  requirementsLabel: string;
}

export interface ReferralPayoutRecord {
  id: string;
  amountBDT: number;
  reference: string;
  note?: string | null;
  createdAt: string;
}

export interface ReferralLeaderboardEntry {
  rank: number;
  playerMasked: string;
  totalRewardsBDT: number;
}

export interface ReferralRecentRewardEntry {
  phoneMasked: string;
  rewardLabel: string;
}

export interface ReferralSummary {
  referralCode: string;
  referralLink: string;
  totalReferredCount: number;
  activeReferredCount: number;
  totalBonusEarnedBDT: number;
  todayIncomeBDT?: number;
  yesterdayIncomeBDT?: number;
  estimatedRevenueBDT?: number;
  invitationRewardsTotalBDT?: number;
  achievementRewardsTotalBDT?: number;
  depositRebateTotalBDT?: number;
  agencyTiers?: AgencyTierRule[];
  payoutRecords?: ReferralPayoutRecord[];
  leaderboard?: ReferralLeaderboardEntry[];
  recentRewards?: ReferralRecentRewardEntry[];
  referrals: ReferredUserItem[];
}

export interface AdminOverview {
  totalUsers: number;
  pendingDepositsCount: number;
  pendingDepositsBDT: number;
  pendingWithdrawalsCount: number;
  pendingWithdrawalsBDT: number;
  activePaymentChannelsCount: number;
  activeNoticesCount: number;
  activeBannersCount: number;
}

export interface AdminTransaction {
  id: string;
  userId: string;
  username: string;
  userPhone: string;
  type: TransactionType;
  method?: PaymentMethod | null;
  amountBDT: number;
  balanceBeforeBDT: number;
  balanceAfterBDT: number;
  status: TransactionStatus;
  reference: string;
  senderAccount?: string | null;
  externalTrxId?: string | null;
  note?: string | null;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  phone: string;
  vipTier: VipTierName;
  kycStatus: KycStatus;
  isAdmin: boolean;
  isActive: boolean;
  referralCode?: string | null;
  availableBDT: number;
  bonusBDT: number;
  lockedBDT: number;
  totalWageredBDT: number;
  createdAt: string;
}

export type CheckInDayStatus = "claimed" | "claimable" | "incomplete" | "locked";

export interface CheckInDayTier {
  day: number;
  label: string;
  rewardBDT: number;
  minDepositBDT: number;
  minWagerBDT: number;
  requirementText: string;
  status: CheckInDayStatus;
  claimedAt?: string | null;
}

export interface DailyCheckInStatus {
  todayDate: string;
  currentStreak: number;
  nextDay: number;
  checkedInToday: boolean;
  canCheckInToday: boolean;
  streakResetNotice: boolean;
  todayDepositBDT: number;
  todayWagerBDT: number;
  requiredDepositBDT: number;
  requiredWagerBDT: number;
  depositRemainingBDT: number;
  wagerRemainingBDT: number;
  blockingReason?: string | null;
  days: CheckInDayTier[];
}

export interface DailyCheckInClaimResult {
  claimedDay: number;
  rewardBDT: number;
  message: string;
  balance: WalletBalance;
  status: DailyCheckInStatus;
}

export interface UserEWallet {
  id: string;
  method: MfsMethod;
  accountNumber: string;
  accountName: string;
  isDefault: boolean;
  createdAt: string;
}

export interface EWalletListResponse {
  maxPerMethod: number;
  dailyWithdrawLimitCount: number;
  usedWithdrawCountToday: number;
  remainingWithdrawCountToday: number;
  minWithdrawBDT: number;
  maxWithdrawBDT: number;
  items: UserEWallet[];
}

export interface VerificationSendResponse {
  channel: "phone" | "email";
  targetMasked: string;
  expiresInSeconds: number;
  resendCooldownSeconds?: number;
  deliveredVia?: "resend" | "internal";
  message: string;
  devCode?: string | null;
}

export interface ForgotPasswordSendResponse {
  emailMasked: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
  deliveredVia: "resend" | "internal";
  message: string;
  devCode?: string | null;
}

export interface ForgotPasswordVerifyResponse {
  resetToken: string;
  expiresInSeconds: number;
  message: string;
}

export interface ForgotPasswordResetResponse {
  message: string;
}

export interface PersonalReportDailyRow {
  date: string;
  depositBDT: number;
  withdrawBDT: number;
  validBetBDT: number;
  winBDT: number;
  bonusBDT: number;
  netProfitBDT: number;
}

export interface PersonalReportResponse {
  rangeKey: "today" | "yesterday" | "7d" | "custom";
  startDate: string;
  endDate: string;
  timezoneLabel: string;
  depositBDT: number;
  withdrawBDT: number;
  validBetBDT: number;
  winBDT: number;
  bonusBDT: number;
  rebateBDT: number;
  netProfitBDT: number;
  totalTransactionsCount: number;
  hasData: boolean;
  dailyRows: PersonalReportDailyRow[];
}

export interface RebateHistoryItem {
  id: string;
  rebateDate: string;
  slotBDT: number;
  liveBDT: number;
  sportsBDT: number;
  pokerBDT: number;
  fishBDT: number;
  totalBDT: number;
  createdAt: string;
}

export interface RebateSummary {
  date: string;
  timezoneLabel: string;
  vipTier: VipTierName;
  rebateRatePercent: number;
  slotBDT: number;
  liveBDT: number;
  sportsBDT: number;
  pokerBDT: number;
  fishBDT: number;
  totalBDT: number;
  canClaim: boolean;
  history: RebateHistoryItem[];
}

export interface RebateClaimResult {
  claimedBDT: number;
  message: string;
  balance: WalletBalance;
  summary: RebateSummary;
}
