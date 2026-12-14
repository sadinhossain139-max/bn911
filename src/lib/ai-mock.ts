/**
 * BN911 Ethical AI Assistant — Presentation-Layer Keyword Matcher (Bengali)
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
  "ডিপোজিট লিমিট কীভাবে সেট করব?",
  "RTP কী?",
  "গেম খুঁজুন",
  "বিরতি নিতে চাই",
] as const;

const SAFETY_KEYWORDS =
  /(limit|limits|break|pause|cool|cooling|exclude|exclusion|self-exclude|stop|addict|addiction|problem|control|losing|loss|losses|quit|লিমিট|বিরতি|বন্ধ|সেল্ফ|নিয়ন্ত্রণ|আসক্তি)/i;

const RTP_KEYWORDS =
  /(rtp|return to player|volatility|fair|fairness|odds|house edge|rng|random|আরটিপি)/i;

const CRASH_KEYWORDS = /(crash|aviator|multiplier|mines|plinko|ক্র্যাশ|এভিয়েটর)/i;

const GAME_DISCOVERY_KEYWORDS =
  /(find|game|games|slot|slots|live casino|roulette|baccarat|blackjack|sports|cricket|football|provider|jili|pragmatic|evolution|pg soft|গেম|স্লট|ক্যাসিনো|স্পোর্টস)/i;

const WALLET_KEYWORDS =
  /(wallet|deposit|withdraw|withdrawal|payout|bkash|nagad|bdt|taka|balance|kyc|verify|verification|ওয়ালেট|ডিপোজিট|উত্তোলন|বিকাশ|নগদ|ব্যালেন্স)/i;

const PROMO_VIP_KEYWORDS =
  /(promo|promotion|promotions|bonus|wagering|rollover|vip|tier|cashback|loyalty|বোনাস|প্রমোশন|ভিআইপি|ক্যাশব্যাক)/i;

const HUMAN_SUPPORT_KEYWORDS =
  /(human|agent|person|support|ticket|bug|error|broken|account|dispute|complaint|missing|সাপোর্ট|মানুষ|এজেন্ট|অ্যাকাউন্ট|সমস্যা)/i;

function simulateAssistantLatency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 250));
}

/**
 * Generates a neutral, strictly ethical mock AI response in Bengali.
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
        "আমি একটি স্বয়ংক্রিয় AI সহায়ক, কোনো মানুষ নই। আপনি BDT লিমিট সেট করা, গেমের নিয়ম, RTP বোঝা বা হিউম্যান সাপোর্টে যোগাযোগ সম্পর্কে জানতে পারেন।",
      actionLink: { label: "হিউম্যান সাপোর্টে যোগাযোগ করুন", href: "/support" },
    };
  }

  // 1. Mandatory safety routing takes absolute priority
  if (SAFETY_KEYWORDS.test(normalized)) {
    const isBreakIntent =
      /(break|pause|cool|cooling|exclude|exclusion|stop|addict|quit|বিরতি|বন্ধ|সেল্ফ)/i.test(
        normalized
      );
    return {
      content: isBreakIntent
        ? "BN911-এ যেকোনো সময় বিরতি নেওয়ার সম্পূর্ণ সুবিধা রয়েছে। আপনি দায়িত্বশীল গেমিং পেজ থেকে কুলিং-অফ (২৪ ঘণ্টা, ৭ দিন বা ৩০ দিন) অথবা সেল্ফ-এক্সক্লুশন (৬ মাস থেকে ৫ বছর) চালু করতে পারেন। আপনার অবশিষ্ট ক্যাশ ব্যালেন্স উত্তোলনের সুবিধা চালু থাকবে।"
        : "আপনি যেকোনো সময় দায়িত্বশীল গেমিং পেজ থেকে দৈনিক ডিপোজিট, সাপ্তাহিক লস এবং দৈনিক ওয়েজার লিমিট (BDT) সেট বা কমাতে পারবেন। লিমিট কমালে তাৎক্ষণিকভাবে কার্যকর হয়।",
      actionLink: {
        label: "দায়িত্বশীল গেমিং কন্ট্রোল খুলুন",
        href: "/responsible-gaming",
      },
      isSafetyRoute: true,
    };
  }

  // 2. RTP, volatility & fairness education
  if (RTP_KEYWORDS.test(normalized)) {
    return {
      content:
        "RTP (Return to Player) হলো দীর্ঘমেয়াদে লাখ লাখ রাউন্ডের গড় গাণিতিক রিটার্ন হার — যেমন ৯৬.৫% RTP মানে দীর্ঘমেয়াদে ৩.৫% হাউস এজ। এটি কোনো একক সেশনের ফলাফল বা জয়ের নিশ্চয়তা দেয় না।",
      actionLink: { label: "লবিতে গেম দেখুন", href: "/" },
    };
  }

  // 3. Crash / Aviator explanation
  if (CRASH_KEYWORDS.test(normalized)) {
    return {
      content:
        "BN911-এর ক্র্যাশ এরিনায় সকল প্লেয়ার একসাথে সার্ভার-নিয়ন্ত্রিত লাইভ মাল্টিপ্লায়ার দেখতে পান। ব্যালেন্স সরাসরি সার্ভার কলব্যাকের মাধ্যমে আপডেট হয় এবং আগের রাউন্ড দেখে ভবিষ্যতের ক্র্যাশ অনুমান করা যায় না।",
      actionLink: { label: "ক্র্যাশ এরিনা খুলুন", href: "/crash" },
    };
  }

  // 4. Game discovery navigation
  if (GAME_DISCOVERY_KEYWORDS.test(normalized)) {
    return {
      content:
        "হোম লবির ক্যাটাগরি ট্যাব (ক্যাসিনো, স্লটস, লাইভ ক্যাসিনো, ক্র্যাশ, স্পোর্টস), প্রোভাইডার ফিল্টার (JILI, PG Soft, Pragmatic Play, Evolution, Spribe) অথবা সার্চ বার ব্যবহার করে সহজেই গেম খুঁজে নিতে পারবেন।",
      actionLink: { label: "গেম লবিতে যান", href: "/" },
    };
  }

  // 5. Wallet, BDT payments & KYC
  if (WALLET_KEYWORDS.test(normalized)) {
    return {
      content:
        "BN911 শুধুমাত্র বাংলাদেশি টাকায় (BDT ৳) bKash এবং Nagad-এর মাধ্যমে ডিপোজিট ও উত্তোলন সাপোর্ট করে। আপনার উপলব্ধ, বোনাস ও লকড ব্যালেন্স এবং লেনদেন ইতিহাস ওয়ালেট পেজে দেখতে পারবেন।",
      actionLink: { label: "BDT ওয়ালেট খুলুন", href: "/wallet" },
    };
  }

  // 6. Promotions & VIP
  if (PROMO_VIP_KEYWORDS.test(normalized)) {
    return {
      content:
        "প্রমোশন ও ভিআইপি ক্লাব পেজে প্রতিটি বোনাসের ওয়েজারিং শর্ত, ন্যূনতম ডিপোজিট এবং টিয়ার সুবিধাসমূহ স্বচ্ছভাবে দেওয়া আছে।",
      actionLink: { label: "প্রমোশন দেখুন", href: "/promotions" },
    };
  }

  // 7. Human support routing
  if (HUMAN_SUPPORT_KEYWORDS.test(normalized)) {
    return {
      content:
        "অ্যাকাউন্ট, পেমেন্ট, KYC বা টেকনিক্যাল যেকোনো সমস্যার জন্য আমাদের হিউম্যান সাপোর্ট টিম সাহায্য করতে প্রস্তুত।",
      actionLink: { label: "সাপোর্ট সেন্টারে যান", href: "/support" },
    };
  }

  // 8. Honest default fallback
  return {
    content:
      "আমি একটি স্বয়ংক্রিয় AI সহায়ক। আমি গেম নেভিগেশন, নিয়মাবলী, RTP এবং BDT লিমিট সেট করতে সাহায্য করতে পারি। ব্যক্তিগত অ্যাকাউন্ট সংক্রান্ত সহায়তার জন্য সাপোর্ট সেন্টারে যোগাযোগ করুন।",
    actionLink: { label: "সাপোর্ট সেন্টার খুলুন", href: "/support" },
  };
}
