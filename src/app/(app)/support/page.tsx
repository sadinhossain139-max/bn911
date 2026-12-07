"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bot,
  ChevronDown,
  Clock,
  Headphones,
  Loader2,
  MessageSquare,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";

import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

type FaqCategory =
  | "all"
  | "wallet"
  | "games"
  | "account"
  | "responsible-gaming";

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, "all">;
  question: string;
  answer: string;
}

const FAQ_CATEGORIES: Array<{ value: FaqCategory; label: string }> = [
  { value: "all", label: "All" },
  { value: "wallet", label: "Wallet & BDT" },
  { value: "games", label: "Games & Crash" },
  { value: "account", label: "Account & KYC" },
  { value: "responsible-gaming", label: "Responsible Gaming" },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-01",
    category: "wallet",
    question: "How does the BN911 seamless BDT wallet work?",
    answer:
      "BN911 operates strictly in Bangladeshi Taka (BDT ৳). Your balance is maintained on the BN911 backend and synchronized via authoritative server callbacks whenever a deposit, withdrawal, or game round settles.",
  },
  {
    id: "faq-02",
    category: "wallet",
    question: "How long do bKash, Nagad, and Rocket deposits & withdrawals take?",
    answer:
      "Mobile Financial Service (bKash, Nagad, Rocket) deposits typically credit within minutes once verified. Withdrawals enter a security review queue and generally settle within 15 minutes to 24 hours depending on KYC status and method.",
  },
  {
    id: "faq-03",
    category: "wallet",
    question: "Why is my Bonus Balance separate from Available Balance?",
    answer:
      "Bonus funds are subject to the wagering requirement listed on the promotion's Full Terms card (for example, 15x). Once wagering is completed, eligible bonus funds convert into withdrawable Available Balance.",
  },
  {
    id: "faq-04",
    category: "games",
    question: "What do RTP and Volatility mean on game cards?",
    answer:
      "RTP (Return to Player) is the long-term theoretical return calculated over millions of spins or hands, while Volatility indicates payout variance (Low = steadier smaller payouts; High = larger, less frequent swings). Neither guarantees short-term results.",
  },
  {
    id: "faq-05",
    category: "games",
    question: "Are Crash / Aviator rounds shared across all players?",
    answer:
      "Yes. Crash rounds are synchronized server-side so all participants in a round experience the exact same multiplier curve and crash point. Past multipliers are historical only and cannot predict future rounds.",
  },
  {
    id: "faq-06",
    category: "account",
    question: "Why do I need to complete KYC verification?",
    answer:
      "Identity verification (KYC) confirms that every player is 18+ and protects your BDT withdrawals against unauthorized access. Standard document review completes within 24–48 hours.",
  },
  {
    id: "faq-07",
    category: "account",
    question: "How does VIP tier progression work?",
    answer:
      "VIP tiers (Bronze through Diamond) progress automatically based on cumulative settled BDT wagering over time. You can view exact thresholds, weekly cashback rates, and daily withdrawal limits on the VIP Club page.",
  },
  {
    id: "faq-08",
    category: "responsible-gaming",
    question: "How do I set a daily deposit limit or take a break?",
    answer:
      "Visit the Responsible Gaming page to configure daily deposit, weekly loss, or daily wager limits in BDT, schedule session reality checks, or activate a cooling-off break (24h, 7d, or 30d) or self-exclusion.",
  },
  {
    id: "faq-09",
    category: "responsible-gaming",
    question: "Can I still withdraw my cash balance during self-exclusion?",
    answer:
      "Yes. Self-exclusion immediately blocks game launches, deposits, and promotional claims, while your remaining withdrawable cash balance stays accessible by contacting a human support agent.",
  },
];

const TICKET_TOPICS = [
  "Wallet / BDT Payment",
  "Verification / KYC",
  "Technical Issue",
  "Responsible Gaming",
  "Other",
] as const;

export default function SupportPage() {
  const prefersReducedMotion = useReducedMotion();
  const setAiWidgetOpen = useAppStore((state) => state.setAiWidgetOpen);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [activeCategory, setActiveCategory] =
    React.useState<FaqCategory>("all");
  const [openFaqId, setOpenFaqId] = React.useState<string | null>("faq-01");

  // Human Live Chat / Ticket modal state
  const [chatModalOpen, setChatModalOpen] = React.useState(false);
  const [ticketTopic, setTicketTopic] = React.useState<string>(
    TICKET_TOPICS[0]
  );
  const [ticketMessage, setTicketMessage] = React.useState("");
  const [ticketError, setTicketError] = React.useState<string | null>(null);
  const [submittingTicket, setSubmittingTicket] = React.useState(false);

  const filteredFaqs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (activeCategory !== "all" && item.category !== activeCategory) {
        return false;
      }
      if (q) {
        return (
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [searchQuery, activeCategory]);

  const handleSubmitTicket = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (ticketMessage.trim().length < 10) {
      setTicketError("Please enter at least 10 characters describing your issue.");
      return;
    }

    setTicketError(null);
    setSubmittingTicket(true);
    await new Promise((resolve) => setTimeout(resolve, 400));

    const ticketId = `BN-${Math.floor(100000 + Math.random() * 900000)}`;
    setSubmittingTicket(false);
    setTicketMessage("");
    setChatModalOpen(false);

    toast({
      title: `Support ticket ${ticketId} created`,
      description: `A human agent will respond to your "${ticketTopic}" request shortly.`,
      variant: "success",
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Badge variant="cyan" className="uppercase tracking-wider">
            <Headphones className="h-3 w-3" aria-hidden="true" />
            24/7 Player Assistance
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            BN911 Support Center
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Reach a human support specialist for account or BDT payment
            questions, use our clearly labeled AI Assistant for quick
            navigation, or manage your safety limits anytime.
          </p>
        </div>

        <Link
          href="/responsible-gaming"
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-teal-500/50"
        >
          <ShieldCheck className="h-4 w-4 text-teal-400" aria-hidden="true" />
          Responsible Gaming Controls
        </Link>
      </div>

      {/* Three Clear Support Entry Points */}
      <section
        aria-label="Support channels"
        className="grid grid-cols-1 gap-5 lg:grid-cols-3"
      >
        {/* 1. Human Live Chat */}
        <Card glow className="flex flex-col">
          <CardHeader className="space-y-2 pb-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-btn border border-primary/40 bg-primary/15 text-primary">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </span>
              <Badge variant="success">Human Support Agent</Badge>
            </div>
            <CardTitle className="text-lg">Human Live Chat &amp; Ticket</CardTitle>
            <CardDescription>
              Speak directly with a BN911 specialist for BDT deposits,
              withdrawals, KYC reviews, or account assistance.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            <div className="inline-flex items-center gap-1.5 rounded-btn border border-border bg-elevated/60 px-3 py-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Typical response window: 2–5 minutes
            </div>
          </CardContent>
          <CardFooter className="border-t border-border/70 pt-4">
            <Button
              variant="primary"
              size="md"
              onClick={() => setChatModalOpen(true)}
              className="w-full"
            >
              Start Live Chat
            </Button>
          </CardFooter>
        </Card>

        {/* 2. AI Assistant Entry Point */}
        <Card glow className="flex flex-col">
          <CardHeader className="space-y-2 pb-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-btn border border-primary/40 bg-primary/15 text-primary">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </span>
              <Badge variant="cyan">AI • Not a Human</Badge>
            </div>
            <CardTitle className="text-lg">AI Assistant — Not a Human</CardTitle>
            <CardDescription>
              Instant automated guidance for site navigation, game rules, RTP
              explanations, and finding Responsible Gaming tools.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Opt-in consent is requested before chatting. For private account
              changes, use Human Live Chat.
            </p>
          </CardContent>
          <CardFooter className="border-t border-border/70 pt-4">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setAiWidgetOpen(true)}
              className="w-full"
            >
              Open AI Assistant
            </Button>
          </CardFooter>
        </Card>

        {/* 3. Responsible Gaming & Account Safety */}
        <Card className="rg-calm-theme flex flex-col border-border bg-card">
          <CardHeader className="space-y-2 pb-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-btn border border-border bg-elevated text-primary">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <Badge variant="muted">Self-Service Safety</Badge>
            </div>
            <CardTitle className="text-lg">
              Responsible Gaming &amp; Account Safety
            </CardTitle>
            <CardDescription>
              Set daily BDT deposit, loss, or wager limits, schedule reality
              checks, or activate cooling-off and self-exclusion immediately.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            <p className="text-xs leading-relaxed text-muted-foreground">
              All controls live in a dedicated calm workspace separated from
              betting surfaces.
            </p>
          </CardContent>
          <CardFooter className="border-t border-border/70 pt-4">
            <Link href="/responsible-gaming" className="w-full">
              <Button variant="secondary" size="md" className="w-full">
                Open Safety Controls
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </section>

      {/* Searchable FAQ Accordion */}
      <section aria-label="Frequently asked questions" className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="font-display text-xl font-bold text-foreground">
            Frequently Asked Questions
          </h2>
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search FAQs..."
              aria-label="Search frequently asked questions"
              className="pl-9 pr-8"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear FAQ search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Category Pills */}
        <div
          role="tablist"
          aria-label="FAQ categories"
          className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin"
        >
          {FAQ_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat.value)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Accordion List */}
        {filteredFaqs.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching FAQs"
            description="Try a different search term or contact a human support specialist directly."
            actionLabel="Reset FAQ Filter"
            onAction={() => {
              setSearchQuery("");
              setActiveCategory("all");
            }}
          />
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-card border border-border bg-card">
            {filteredFaqs.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-elevated/40"
                  >
                    <span className="font-display text-sm font-semibold text-foreground sm:text-base">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                        isOpen && "rotate-180 text-primary"
                      )}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { height: 0, opacity: 0 }
                        }
                        animate={{ height: "auto", opacity: 1 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { height: 0, opacity: 0 }
                        }
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.18,
                          ease: "easeOut",
                        }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">
                          {item.answer}
                        </p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Legal Policy Anchors for Footer links */}
      <section className="grid grid-cols-1 gap-4 border-t border-border/70 pt-6 text-xs text-muted-foreground md:grid-cols-2">
        <div
          id="terms"
          className="space-y-1 rounded-card border border-border bg-card/70 p-4"
        >
          <h3 className="font-display text-sm font-semibold text-foreground">
            Terms of Service (Demo Placeholder)
          </h3>
          <p className="leading-relaxed">
            BN911 is strictly 18+ and operates as a single-currency BDT (৳)
            platform. In production, full regional licensing terms and wagering
            rules are served from your legal compliance backend.
          </p>
        </div>
        <div
          id="privacy"
          className="space-y-1 rounded-card border border-border bg-card/70 p-4"
        >
          <h3 className="font-display text-sm font-semibold text-foreground">
            Privacy Policy (Demo Placeholder)
          </h3>
          <p className="leading-relaxed">
            This presentation-layer preview stores only non-sensitive UI
            preferences locally and never transmits personal data or payment
            credentials to third parties.
          </p>
        </div>
      </section>

      {/* Human Live Chat / Support Ticket Modal */}
      <Modal
        open={chatModalOpen}
        onClose={() => setChatModalOpen(false)}
        title="Start Human Support Chat"
        description="Submit a message to connect with a BN911 human specialist."
      >
        <form onSubmit={handleSubmitTicket} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="support-topic"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Topic
            </label>
            <select
              id="support-topic"
              value={ticketTopic}
              onChange={(e) => setTicketTopic(e.target.value)}
              className="h-10 w-full rounded-btn border border-border bg-elevated px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {TICKET_TOPICS.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="support-message"
              className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              How can we help?
            </label>
            <textarea
              id="support-message"
              rows={4}
              value={ticketMessage}
              onChange={(e) => {
                setTicketMessage(e.target.value);
                if (ticketError) setTicketError(null);
              }}
              placeholder="Include any BDT transaction reference or details..."
              aria-invalid={Boolean(ticketError) || undefined}
              className={cn(
                "w-full rounded-btn border border-border bg-elevated px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                ticketError && "border-danger focus-visible:ring-danger"
              )}
            />
            {ticketError ? (
              <p role="alert" className="text-xs text-danger">
                {ticketError}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setChatModalOpen(false)}
              disabled={submittingTicket}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={submittingTicket}
            >
              {submittingTicket ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending...
                </>
              ) : (
                "Submit to Human Agent"
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
