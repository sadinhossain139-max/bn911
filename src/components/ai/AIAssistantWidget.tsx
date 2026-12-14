"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Bot,
  Headphones,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AI_SUGGESTED_PROMPTS,
  getMockAIResponse,
  type AIMessage,
} from "@/lib/ai-mock";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const INITIAL_ASSISTANT_MESSAGE: AIMessage = {
  id: "ai-welcome",
  role: "assistant",
  content:
    "স্বাগতম! আমি BN911 AI সহায়ক। নিচের যেকোনো বিষয় বেছে নিন অথবা নেভিগেশন, গেমের নিয়ম, RTP বা BDT লিমিট সম্পর্কে জিজ্ঞেস করুন।",
  createdAt: new Date(0).toISOString(),
};

export function AIAssistantWidget() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const open = useAppStore((state) => state.aiWidgetOpen);
  const setOpen = useAppStore((state) => state.setAiWidgetOpen);

  const [hasConsented, setHasConsented] = React.useState(false);
  const [messages, setMessages] = React.useState<AIMessage[]>([
    INITIAL_ASSISTANT_MESSAGE,
  ]);
  const [input, setInput] = React.useState("");
  const [typing, setTyping] = React.useState(false);

  const scrollRef = React.useRef<HTMLDivElement>(null);

  // ESC to close panel
  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, setOpen]);

  // Auto-scroll to latest message
  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typing, hasConsented]);

  const sendPrompt = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || typing) return;

    const userMsg: AIMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setTyping(true);

    try {
      const res = await getMockAIResponse(trimmed);
      const aiMsg: AIMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: res.content,
        createdAt: new Date().toISOString(),
        actionLink: res.actionLink,
        isSafetyRoute: res.isSafetyRoute,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } finally {
      setTyping(false);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendPrompt(input);
  };

  const handleQuickNavigate = (href: string) => {
    if (window.innerWidth < 1024) {
      setOpen(false);
    }
    router.push(href);
  };

  return (
    <>
      {/* Floating Trigger Button (cleared cleanly above MobileTabBar) */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={
          open ? "Close BN911 AI Assistant" : "Open BN911 AI Assistant"
        }
        aria-expanded={open}
        className={cn(
          "fixed bottom-[76px] right-3 z-30 inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 shadow-lg shadow-slate-950/25 transition-all lg:bottom-6 lg:right-6",
          open
            ? "border-border bg-white text-slate-900"
            : "border-[#0F5E59] bg-[#0A4B47] text-white hover:border-[#F5B82E]"
        )}
      >
        {open ? (
          <X className="h-4 w-4 text-slate-600" aria-hidden="true" />
        ) : (
          <Bot className="h-4 w-4 text-[#FFD15C]" aria-hidden="true" />
        )}
        <span
          className={cn(
            "font-display text-xs font-bold tracking-wide",
            open ? "text-slate-900" : "text-white"
          )}
        >
          AI Help
        </span>
      </button>

      {/* Floating Chat Panel */}
      <AnimatePresence>
        {open ? (
          <motion.div
            role="dialog"
            aria-label="BN911 AI Assistant"
            initial={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: "easeOut" }}
            className="clean-white-theme fixed bottom-32 right-3 z-40 flex max-h-[72vh] w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-card border border-border bg-card text-foreground shadow-2xl shadow-slate-900/20 sm:w-[380px] lg:bottom-20 lg:right-6"
          >
            {/* Header: Explicit AI Identity */}
            <div className="flex items-center justify-between border-b border-border bg-elevated/90 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-btn border border-primary/40 bg-primary/15 text-primary">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-sm font-bold text-foreground">
                    AI সহায়ক
                  </h2>
                  <Badge variant="cyan" className="px-1.5 py-0 text-[10px]">
                    AI
                  </Badge>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="AI সহায়ক বন্ধ করুন"
                className="inline-flex h-8 w-8 items-center justify-center rounded-btn text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Persistent Quick Safety Bar (always visible) */}
            <div className="grid grid-cols-2 gap-2 border-b border-border bg-canvas/80 px-3 py-2">
              <button
                type="button"
                onClick={() => handleQuickNavigate("/responsible-gaming")}
                className="inline-flex items-center justify-center gap-1.5 rounded-btn border border-border bg-elevated/80 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-teal-500/50"
              >
                <ShieldCheck
                  className="h-3.5 w-3.5 text-teal-600"
                  aria-hidden="true"
                />
                লিমিট সেট করুন
              </button>

              <Link
                href="/support"
                onClick={() => {
                  if (window.innerWidth < 1024) setOpen(false);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-btn border border-border bg-elevated/80 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                <Headphones
                  className="h-3.5 w-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                মানুষের সাথে কথা বলুন
              </Link>
            </div>

            {/* Opt-In Consent Gate OR Active Chat */}
            {!hasConsented ? (
              <div className="flex flex-1 flex-col justify-between gap-5 p-5">
                <div className="space-y-3">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-primary/35 bg-primary/10 text-primary">
                    <Bot className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-foreground">
                    এটি একটি AI সহায়ক, কোনো মানুষ নয়। এটি নেভিগেশন, গেমের নিয়ম এবং লিমিট সেট করতে সাহায্য করতে পারে।
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    এটি আপনার ব্যক্তিগত পেমেন্ট তথ্যে প্রবেশ করে না এবং হিউম্যান সাপোর্ট এজেন্টের বিকল্প নয়।
                  </p>
                </div>

                <div className="space-y-2">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setHasConsented(true)}
                    className="w-full"
                  >
                    বুঝেছি — AI চ্যাট শুরু করুন
                  </Button>
                  <Link
                    href="/support"
                    onClick={() => setOpen(false)}
                    className="block"
                  >
                    <Button variant="outline" size="sm" className="w-full">
                      হিউম্যান সাপোর্টে যান
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {/* Scrollable Messages */}
                <div
                  ref={scrollRef}
                  className="flex-1 space-y-3 overflow-y-auto p-3.5 scrollbar-thin"
                >
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex flex-col gap-1.5",
                        msg.role === "user" ? "items-end" : "items-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[88%] rounded-card px-3.5 py-2.5 text-xs leading-relaxed",
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground font-medium"
                            : msg.isSafetyRoute
                              ? "rg-calm-theme border border-border bg-elevated text-foreground"
                              : "border border-border bg-elevated/80 text-foreground"
                        )}
                      >
                        <p>{msg.content}</p>

                        {msg.actionLink ? (
                          <Link
                            href={msg.actionLink.href}
                            onClick={() => {
                              if (window.innerWidth < 1024) setOpen(false);
                            }}
                            className={cn(
                              "mt-2.5 inline-flex items-center gap-1 rounded-btn border px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                              msg.isSafetyRoute
                                ? "border-teal-600/40 bg-card text-teal-700 hover:bg-card/80"
                                : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20"
                            )}
                          >
                            <span>{msg.actionLink.label}</span>
                            <ArrowUpRight
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  ))}

                  {typing ? (
                    <div className="flex items-start">
                      <div className="inline-flex items-center gap-1.5 rounded-card border border-border bg-elevated/80 px-3.5 py-2.5 text-xs text-muted-foreground">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                        <span>AI সহায়ক উত্তর লিখছে...</span>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* 4 Suggested Prompt Chips */}
                <div className="flex flex-wrap gap-1.5 border-t border-border/70 bg-canvas/50 px-3 py-2">
                  {AI_SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={typing}
                      onClick={() => void sendPrompt(prompt)}
                      className="rounded-full border border-border bg-elevated px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {/* Chat Input */}
                <form
                  onSubmit={handleSubmit}
                  className="flex items-center gap-2 border-t border-border bg-card p-3"
                >
                  <Input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="নিয়ম, গেম বা লিমিট সম্পর্কে জিজ্ঞেস করুন..."
                    aria-label="BN911 AI সহায়ককে মেসেজ করুন"
                    disabled={typing}
                    className="h-9 text-xs"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="icon"
                    disabled={typing || !input.trim()}
                    aria-label="মেসেজ পাঠান"
                    className="h-9 w-9 shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </form>
              </>
            )}

            {/* Always-Visible Footer Disclaimer */}
            <div className="border-t border-border bg-canvas/90 px-3.5 py-2 text-center text-[11px] text-muted-foreground">
              AI ভুল করতে পারে। অ্যাকাউন্ট সংক্রান্ত সমস্যার জন্য{" "}
              <Link
                href="/support"
                onClick={() => setOpen(false)}
                className="font-medium text-primary hover:underline"
              >
                সাপোর্টে
              </Link>{" "}
              যোগাযোগ করুন।
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
