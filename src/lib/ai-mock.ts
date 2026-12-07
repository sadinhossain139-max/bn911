/**
 * BN911 Ethical AI Assistant — Presentation-Layer Keyword Matcher
 * Strictly non-human, non-persuasive, and safety-first.
 */

export interface AIActionLink {
  label: string;
  href: string;
}

export interface AIMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  createdAt: string;
  actionLink?: AIActionLink;
  isSafetyRoute?: boolean;
}

export interface AIResponsePayload {
  content: string;
  actionLink?: AIActionLink;
  isSafetyRoute?: boolean;
}

export const AI_SUGGESTED_PROMPTS: readonly string[] = [
  "How do I set a deposit limit?",
  "Explain RTP",
  "Find a game",
  "Take a break",
] as const;

const SAFETY_KEYWORDS =
  /\b(limit|limits|break|pause|cool|cooling|exclude|exclusion|self-exclude|stop|addict|addiction|problem|control|losing|loss|losses|quit|help me stop|gambling problem)\b/i;

const RTP_KEYWORDS =
  /\b(rtp|return to player|volatility|fair|fairness|odds|house edge|rng|random)\b/i;

const CRASH_KEYWORDS = /\b(crash|aviator|multiplier|mines|plinko)\b/i;

const GAME_DISCOVERY_KEYWORDS =
  /\b(find|game|games|slot|slots|live casino|roulette|baccarat|blackjack|sports|cricket|football|provider|jili|pragmatic|evolution|pg soft)\b/i;

const WALLET_KEYWORDS =
  /\b(wallet|deposit|withdraw|withdrawal|payout|bkash|nagad|rocket|bank|card|crypto|bdt|taka|balance|kyc|verify|verification)\b/i;

const PROMO_VIP_KEYWORDS =
  /\b(promo|promotion|promotions|bonus|wagering|rollover|vip|tier|cashback|loyalty)\b/i;

const HUMAN_SUPPORT_KEYWORDS =
  /\b(human|agent|person|support|ticket|bug|error|broken|account|dispute|complaint|missing)\b/i;

function simulateAssistantLatency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 250));
}

/**
 * Generates a neutral, strictly ethical mock AI response.
 * Never claims to be human, never encourages betting/depositing,
 * and always routes safety/control intents to /responsible-gaming.
 */
export async function getMockAIResponse(
  input: string
): Promise<AIResponsePayload> {
  await simulateAssistantLatency();

  const normalized = input.trim();

  if (!normalized) {
    return {
      content:
        "I am an automated AI assistant. You can ask about setting BDT limits, understanding RTP, navigating game categories, or reaching human support.",
      actionLink: { label: "Contact Human Support", href: "/support" },
    };
  }

  // 1. Mandatory safety routing takes absolute priority
  if (SAFETY_KEYWORDS.test(normalized)) {
    const isBreakIntent = /\b(break|pause|cool|cooling|exclude|exclusion|stop|addict|quit)\b/i.test(
      normalized
    );
    return {
      content: isBreakIntent
        ? "Taking a break is always supported on BN911. You can activate a cooling-off period (24 hours, 7 days, or 30 days) or self-exclusion (6 months to 5 years) directly in Responsible Gaming. Your remaining cash balance remains accessible through Support."
        : "You can set or lower daily deposit, weekly loss, and daily wager limits in BDT at any time from the Responsible Gaming center. Lowering a limit applies immediately, and you can also configure reality-check session reminders.",
      actionLink: {
        label: "Open Responsible Gaming Controls",
        href: "/responsible-gaming",
      },
      isSafetyRoute: true,
    };
  }

  // 2. RTP, volatility & fairness education
  if (RTP_KEYWORDS.test(normalized)) {
    return {
      content:
        "RTP (Return to Player) is the long-term theoretical percentage of total wagers a game is designed to return over millions of rounds—for example, 96.5% RTP corresponds to a 3.5% theoretical house edge. Volatility describes payout swing size (Low = more frequent smaller payouts; High = less frequent larger swings). Neither metric predicts or guarantees the outcome of any individual session.",
      actionLink: { label: "Browse Game Specs in Lobby", href: "/" },
    };
  }

  // 3. Crash / Aviator explanation
  if (CRASH_KEYWORDS.test(normalized)) {
    return {
      content:
        "BN911's Crash Arena hosts shared multiplayer rounds where every participant sees the same server-determined multiplier curve. Balances update strictly via backend server callbacks, and past round history cannot predict future crash points.",
      actionLink: { label: "Open Crash Arena", href: "/crash" },
    };
  }

  // 4. Game discovery navigation
  if (GAME_DISCOVERY_KEYWORDS.test(normalized)) {
    return {
      content:
        "You can browse all 24 titles in the Lobby using the category tabs (Casino, Slots, Live Casino, Crash / Aviator, Sports), provider filter chips (JILI, PG Soft, Pragmatic Play, Evolution, Spribe, and more), or the top search bar. Each game card displays its theoretical RTP, volatility, and minimum BDT stake.",
      actionLink: { label: "Go to Game Lobby", href: "/" },
    };
  }

  // 5. Wallet, BDT payments & KYC
  if (WALLET_KEYWORDS.test(normalized)) {
    return {
      content:
        "BN911 operates strictly in Bangladeshi Taka (BDT ৳) with a server-synced seamless wallet. You can review your Available, Bonus, and Locked balances, check KYC status, and view paginated bKash, Nagad, Rocket, Bank, Card, and Crypto transactions in your Wallet.",
      actionLink: { label: "Open BDT Wallet", href: "/wallet" },
    };
  }

  // 6. Promotions & VIP
  if (PROMO_VIP_KEYWORDS.test(normalized)) {
    const isVip = /\b(vip|tier|loyalty)\b/i.test(normalized);
    if (isVip) {
      return {
        content:
          "The BN911 VIP Club has 5 tiers (Bronze through Diamond) based on cumulative settled BDT wagering over time. You can inspect exact tier thresholds, weekly cashback rates, and daily withdrawal limits on the VIP Club page.",
        actionLink: { label: "View VIP Tiers", href: "/vip" },
      };
    }
    return {
      content:
        "All BN911 promotions display their wagering requirements, minimum BDT deposit, and expiry date upfront. Open Full Terms on any promotion card to read eligible game contributions before opting in.",
      actionLink: { label: "View Promotions", href: "/promotions" },
    };
  }

  // 7. Human support & account issues
  if (HUMAN_SUPPORT_KEYWORDS.test(normalized)) {
    return {
      content:
        "For account-specific questions, payment checks, KYC reviews, or technical issues, please reach out to a human agent in the BN911 Support Center.",
      actionLink: { label: "Talk to Human Support", href: "/support" },
    };
  }

  // 8. Honest default fallback
  return {
    content:
      "I am an automated AI assistant and can help with site navigation, explaining RTP/volatility, finding game categories, or setting Responsible Gaming limits. For account-specific requests, please contact our human support team.",
    actionLink: { label: "Visit Support Center", href: "/support" },
  };
}
