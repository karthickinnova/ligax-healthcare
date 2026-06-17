"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiX,
  PiPlus,
  PiArrowUp,
  PiSparkle,
} from "react-icons/pi";
import { useCopilot } from "./copilot-context";
import { PANEL_SPRING, EXPO_OUT, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = "user" | "assistant";

interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: Date;
  streaming?: boolean;
}

// ─── Quick prompts ────────────────────────────────────────────────────────────

const QUICK_PROMPTS = [
  "Summarise today's critical patients",
  "What are the biggest risks?",
  "Draft a discharge summary",
  "Check drug interactions",
] as const;

// ─── Simulated AI replies ─────────────────────────────────────────────────────

const AI_REPLIES: Record<string, string> = {
  "Summarise today's critical patients":
    "Today's critical census:\n\n• Bed 4A — 67M, post-CABG Day 2. BP trending down, monitoring closely.\n• Bed 7B — 43F, septic shock, on vasopressors. Lactate improving.\n• ICU-3 — 55M, ARDS on ventilator, FiO₂ 60%.\n\nAll three require physician review.",
  "What are the biggest risks?":
    "Top flagged risks across the ward:\n\n1. Three patients with labile vitals in the past 4 hrs.\n2. Pending lab results (×7) with no follow-up orders.\n3. Two patients overdue for medication reconciliation.\n\n⚠️ Review recommended before next round.",
  "Draft a discharge summary":
    "Discharge Summary Draft:\n\nPatient admitted with [chief complaint]. Course complicated by [complications]. Stable at discharge, prescribed [medications]. Follow-up in 7 days.\n\n⚠️ Please review and countersign before release.",
  "Check drug interactions":
    "Checking current prescription list…\n\n⚠️ Potential interaction:\nWarfarin + Amoxicillin — may elevate INR. Monitor closely.\n\nNo other significant interactions found in active Rx.",
};

const FALLBACK =
  "I've received your query. Pulling relevant clinical data from the EMR to surface a structured response.\n\n⚠️ All AI outputs are advisory and require physician review before clinical action.";

// ─── Typing dots ──────────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className="flex items-center gap-[5px] py-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="block size-[6px] rounded-full bg-foreground/30"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

// ─── Message bubble ───────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EXPO_OUT }}
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={[
          "max-w-[85%] rounded-2xl px-4 py-2.5 font-sans text-[13px] leading-relaxed",
          isUser
            ? "rounded-br-[5px] bg-foreground text-background"
            : "rounded-bl-[5px] border border-border/60 bg-card text-foreground",
        ].join(" ")}
      >
        {msg.streaming ? (
          <TypingDots />
        ) : (
          <p className="whitespace-pre-wrap">{msg.content}</p>
        )}
      </div>
    </motion.div>
  );
}

// ─── Empty / welcome state ────────────────────────────────────────────────────

function EmptyState({ onPrompt }: { onPrompt: (p: string) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EXPO_OUT }}
      className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-8 pb-6 pt-10"
    >
      {/* Background gradient canvas */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: [
            "radial-gradient(ellipse 90% 55% at 50% 0%, color-mix(in oklch, var(--accent) 9%, transparent), transparent 70%)",
            "radial-gradient(ellipse 60% 40% at 80% 80%, color-mix(in oklch, #3b82f6 7%, transparent), transparent 60%)",
            "radial-gradient(ellipse 50% 35% at 10% 70%, color-mix(in oklch, #8b5cf6 5%, transparent), transparent 60%)",
          ].join(", "),
        }}
      />
      {/* Subtle dot grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: "radial-gradient(var(--foreground) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />

      {/* Icon */}
      <div className="relative mb-6 flex size-[60px] items-center justify-center rounded-[20px] bg-foreground shadow-[0_8px_32px_rgba(0,0,0,0.22)]">
        <PiSparkle className="size-8 text-background" />
        {/* Glint */}
        <div className="absolute inset-0 rounded-[20px] bg-gradient-to-br from-white/20 to-transparent" />
      </div>

      <h2 className="mb-2 font-display text-[22px] font-semibold tracking-[-0.03em] text-foreground">
        How can I help?
      </h2>
      <p className="mb-10 max-w-[260px] text-center font-sans text-[13px] leading-relaxed text-muted-foreground">
        I have full context on your patients, vitals, orders, and ward activity.
      </p>

      {/* Quick prompts — 2×2 grid */}
      <div className="relative grid w-full grid-cols-2 gap-2.5">
        {QUICK_PROMPTS.map((p) => (
          <motion.button
            key={p}
            onClick={() => onPrompt(p)}
            whileHover={{ scale: 1.025, y: -1 }}
            whileTap={{ scale: 0.97 }}
            transition={POP_SPRING}
            className="rounded-2xl border border-border/60 bg-card/80 px-4 py-3.5 text-left font-sans text-[12.5px] leading-snug text-foreground/70 shadow-[0_2px_8px_rgba(0,0,0,0.06)] backdrop-blur-sm transition-colors hover:border-border hover:bg-card hover:text-foreground"
          >
            {p}
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}

// ─── Main panel ───────────────────────────────────────────────────────────────

export function AIChatPanel() {
  const { open, close } = useCopilot();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const hasMessages = messages.length > 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 350);
  }, [open]);

  // Reset to empty state when panel closes
  useEffect(() => {
    if (!open) {
      const t = setTimeout(() => setMessages([]), 400);
      return () => clearTimeout(t);
    }
  }, [open]);

  function sendMessage(text: string) {
    if (!text.trim() || isThinking) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text.trim(),
      timestamp: new Date(),
    };

    const thinkingMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: "",
      timestamp: new Date(),
      streaming: true,
    };

    setMessages((m) => [...m, userMsg, thinkingMsg]);
    setInput("");
    setIsThinking(true);

    setTimeout(() => {
      const reply = AI_REPLIES[text.trim()] ?? FALLBACK;
      setMessages((m) =>
        m.map((msg) =>
          msg.streaming ? { ...msg, content: reply, streaming: false, timestamp: new Date() } : msg
        )
      );
      setIsThinking(false);
    }, 1500);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  function newConversation() {
    setMessages([]);
    setInput("");
    setIsThinking(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  // Current month label for header subtitle
  const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date());

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/12"
            onClick={close}
            aria-hidden="true"
          />

          {/* Panel */}
          <motion.aside
            key="panel"
            initial={{ x: "100%", opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={PANEL_SPRING}
            className="fixed right-0 top-0 z-50 flex h-full w-[520px] flex-col overflow-hidden"
            style={{
              background: "var(--background)",
              borderLeft: "1px solid color-mix(in oklch, var(--border) 80%, transparent)",
              boxShadow: "-12px 0 60px rgba(0,0,0,0.12)",
            }}
            aria-label="LigaX Copilot"
          >
            {/* ── Header ──────────────────────────────────────────────────── */}
            <div className="flex h-[52px] flex-shrink-0 items-center justify-between border-b border-border/50 px-4">
              {/* Left: title + subtitle */}
              <div>
                <p className="font-display text-[14px] font-semibold tracking-[-0.02em] text-foreground">
                  Copilot
                </p>
                <p className="font-sans text-[11px] text-muted-foreground">
                  Clinical overview · {monthLabel}
                </p>
              </div>

              {/* Right: new chat + close */}
              <div className="flex items-center gap-1">
                <button
                  onClick={newConversation}
                  aria-label="New conversation"
                  className="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <PiPlus className="size-[15px]" />
                </button>
                <button
                  onClick={close}
                  aria-label="Close Copilot"
                  className="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <PiX className="size-[15px]" />
                </button>
              </div>
            </div>

            {/* ── Body: empty state or messages ───────────────────────────── */}
            <div className="flex flex-1 flex-col overflow-hidden">
              {!hasMessages ? (
                <EmptyState onPrompt={sendMessage} />
              ) : (
                <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                  {messages.map((msg) => (
                    <MessageBubble key={msg.id} msg={msg} />
                  ))}
                  <div ref={bottomRef} />
                </div>
              )}
            </div>

            {/* ── Input ───────────────────────────────────────────────────── */}
            <div className="flex-shrink-0 px-4 pb-4 pt-3">
              {/* Input card */}
              <div
                className="relative overflow-hidden rounded-2xl border border-border/60 transition-all duration-200 focus-within:border-foreground/25 focus-within:shadow-[0_0_0_3px_color-mix(in_oklch,var(--foreground)_6%,transparent)]"
                style={{ background: "var(--card)" }}
              >
                {/* Subtle top gradient inside input card */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-px"
                  style={{ background: "linear-gradient(90deg, transparent, color-mix(in oklch, var(--foreground) 8%, transparent), transparent)" }}
                />

                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Message Copilot…"
                  rows={3}
                  aria-label="Message LigaX Copilot"
                  className="block w-full resize-none bg-transparent px-4 pt-4 pb-2 font-sans text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 outline-none"
                  style={{ minHeight: 88 }}
                />

                {/* Bottom row: hint + send */}
                <div className="flex items-center justify-between px-4 pb-3 pt-1">
                  <p className="font-sans text-[10.5px] text-muted-foreground/40">
                    ↵ to send · ⇧↵ new line
                  </p>
                  <motion.button
                    onClick={() => sendMessage(input)}
                    disabled={!input.trim() || isThinking}
                    whileHover={input.trim() ? { scale: 1.06 } : undefined}
                    whileTap={input.trim() ? { scale: 0.92 } : undefined}
                    aria-label="Send"
                    className={[
                      "flex size-8 flex-shrink-0 items-center justify-center rounded-full transition-all duration-150",
                      input.trim() && !isThinking
                        ? "bg-foreground text-background shadow-[0_2px_8px_rgba(0,0,0,0.2)]"
                        : "bg-muted text-muted-foreground/30",
                    ].join(" ")}
                  >
                    <PiArrowUp className="size-4" />
                  </motion.button>
                </div>
              </div>

              <p className="mt-2 text-center font-sans text-[10px] text-muted-foreground/35">
                Copilot may produce inaccurate information
              </p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
