"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiArrowUp,
  PiSparkle,
  PiLightningBold,
  PiCircleNotch,
  PiCheckCircle,
  PiWarning,
} from "react-icons/pi";
import { EXPO_OUT, POP_SPRING, PANEL_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = "user" | "assistant";

interface Message {
  id: string;
  role: Role;
  content: string;
  streaming?: boolean;
}

// ─── Suggested queries ────────────────────────────────────────────────────────

const SUGGESTIONS = [
  { label: "Differential for patient's new fever",        query: "What is the differential diagnosis for an acute new fever in a post-surgical patient?" },
  { label: "Is this antibiotic dose correct for eGFR 28?", query: "Is the current dose of gentamicin correct for a patient with eGFR 28?" },
  { label: "What score to use for this AF patient?",       query: "What scoring system should I use to assess stroke risk in a patient with new-onset AF?" },
  { label: "Run full sepsis workup",                       query: "Run a full sepsis workup for the current patient." },
] as const;

// ─── Live agent progress mock ─────────────────────────────────────────────────

interface AgentProgress {
  agent: string;
  progress: number;
  done: boolean;
}

const AI_REPLIES: Record<string, string> = {
  default: "I've received your query. I'm routing it to the appropriate clinical agents and will synthesize a response shortly.\n\n⚠️ All outputs are advisory and require physician review.",
  "What is the differential diagnosis for an acute new fever in a post-surgical patient?":
    "Top differentials for post-surgical new fever:\n\n1. **Surgical site infection** (most likely >72h post-op) — examine wound, check WBC, CRP\n2. **Pneumonia / atelectasis** — common 24–48h post-op; check CXR, O₂ sat\n3. **UTI** — check urinalysis especially if catheterized\n4. **Deep vein thrombosis** — check lower limbs, consider Doppler\n5. **Drug fever** — review recent antibiotic or new drug starts\n\n🔴 Red flag: fever >38.5°C + rigors within 24h → consider bacteraemia, anastomotic leak.\n\n⚠️ AI-generated · Physician review required.",
  "Is the current dose of gentamicin correct for a patient with eGFR 28?":
    "Renal dose adjustment required:\n\nGentamicin for eGFR 28 mL/min (CKD Stage 3b):\n• Standard dosing (5 mg/kg/24h) is **NOT appropriate**\n• Recommended: 5 mg/kg extended interval **every 48h**, with drug level monitoring\n• Levels: pre-dose (trough) < 1 mg/L; post-dose (peak) 15–20 mg/L\n• Monitor creatinine and urine output daily\n\n⚠️ Aminoglycoside nephrotoxicity risk is significantly elevated at this eGFR. Consider alternative if prolonged course required.",
  "What scoring system should I use to assess stroke risk in a patient with new-onset AF?":
    "For stroke risk in AF:\n\n**CHA₂DS₂-VASc score** is the recommended first-line tool (ESC Guidelines 2020):\n- C: Cardiac failure (1pt)\n- H: Hypertension (1pt)\n- A₂: Age ≥75 (2pts)\n- D: Diabetes (1pt)\n- S₂: Prior stroke/TIA (2pts)\n- V: Vascular disease (1pt)\n- A: Age 65–74 (1pt)\n- Sc: Sex (female = 1pt)\n\n**Score interpretation:**\n• 0 (male) / 1 (female): anticoagulation not recommended\n• ≥2: oral anticoagulation recommended (prefer DOAC over warfarin)\n\nFor bleeding risk, calculate **HAS-BLED** to guide monitoring intensity.",
};

// ─── Typing dots ──────────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className="flex items-center gap-[5px]">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="block size-[5px] rounded-full bg-foreground/30"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }} />
      ))}
    </div>
  );
}

// ─── Message bubble ───────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EXPO_OUT }}
      className={`flex ${isUser ? "justify-end" : "justify-start"} gap-3`}>
      {!isUser && (
        <div className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground">
          <PiSparkle className="size-3 text-background" />
        </div>
      )}
      <div className={[
        "max-w-[78%] rounded-2xl px-4 py-2.5 font-sans text-[13px] leading-relaxed",
        isUser
          ? "rounded-br-[5px] bg-foreground text-background"
          : "rounded-bl-[5px] border border-border/60 bg-card text-foreground",
      ].join(" ")}>
        {msg.streaming ? <TypingDots /> : (
          <p className="whitespace-pre-wrap">{msg.content}</p>
        )}
      </div>
    </motion.div>
  );
}

// ─── Agent trace progress ─────────────────────────────────────────────────────

function AgentTraceBar({ agents, show }: { agents: AgentProgress[]; show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }}
          className="overflow-hidden rounded-xl border border-border/50 bg-muted/40 px-4 py-3 font-mono text-[11.5px]">
          <p className="mb-2 text-muted-foreground/60">⟳ Analyzing…</p>
          {agents.map(({ agent, progress, done }) => (
            <div key={agent} className="mb-1.5 flex items-center gap-2">
              <span className="w-[220px] truncate text-foreground/70">
                {done ? "✓" : <PiCircleNotch className="inline size-3 animate-spin" />} {agent}
              </span>
              <div className="flex-1 h-1.5 overflow-hidden rounded-full bg-border/50">
                <motion.div className="h-full rounded-full bg-foreground/60"
                  animate={{ width: `${progress}%` }} transition={{ duration: 0.4 }} />
              </div>
              <span className="w-8 text-right text-muted-foreground/50">{progress}%</span>
            </div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CopilotPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [agentProgress, setAgentProgress] = useState<AgentProgress[]>([]);
  const [showTrace, setShowTrace] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const hasMessages = messages.length > 0;

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  function sendMessage(text: string) {
    if (!text.trim() || thinking) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: text.trim() };
    const thinkMsg: Message = { id: (Date.now() + 1).toString(), role: "assistant", content: "", streaming: true };

    setMessages((m) => [...m, userMsg, thinkMsg]);
    setInput("");
    setThinking(true);

    // Show agent trace
    const agentsForQuery = [
      { agent: "ClinicalCommandAgent",      progress: 0, done: false },
      { agent: "DifferentialDiagnosisAgent", progress: 0, done: false },
      { agent: "RedFlagScannerSubagent",    progress: 0, done: false },
    ];
    setAgentProgress(agentsForQuery);
    setShowTrace(true);

    // Animate progress bars
    let t = 0;
    const steps = [
      () => setAgentProgress((a) => a.map((x, i) => i === 0 ? { ...x, progress: 74 } : x)),
      () => setAgentProgress((a) => a.map((x, i) => i === 1 ? { ...x, progress: 88 } : x)),
      () => setAgentProgress((a) => a.map((x, i) => i === 2 ? { ...x, progress: 45 } : x)),
      () => setAgentProgress((a) => a.map((x, i) => i === 0 ? { ...x, progress: 100, done: true } : x)),
      () => setAgentProgress((a) => a.map((x, i) => i === 1 ? { ...x, progress: 100, done: true } : x)),
      () => setAgentProgress((a) => a.map((x, i) => i === 2 ? { ...x, progress: 100, done: true } : x)),
    ];
    const timers = steps.map((fn, i) => {
      return setTimeout(fn, 300 + i * 280);
    });

    setTimeout(() => {
      timers.forEach(clearTimeout);
      const reply = AI_REPLIES[text.trim()] ?? AI_REPLIES["default"];
      setMessages((m) => m.map((msg) =>
        msg.streaming ? { ...msg, content: reply, streaming: false } : msg
      ));
      setThinking(false);
      setTimeout(() => setShowTrace(false), 600);
    }, 2200);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">
      {/* Header */}
      <div className="flex-shrink-0 px-8 py-5 border-b border-border/40">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Intelligence & AI</p>
            <h1 className="mt-0.5 font-display text-[24px] font-black leading-none tracking-[-0.04em] text-foreground">
              Clinical Copilot
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-full border border-border/50 bg-muted/40 px-3 py-1.5">
              <PiLightningBold className="size-3" style={{ color: "var(--accent)" }} />
              <span className="font-mono text-[10.5px] text-muted-foreground">claude-sonnet-4-6</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-border/50 bg-muted/40 px-3 py-1.5">
              <PiCheckCircle className="size-3 text-emerald-500" />
              <span className="font-mono text-[10.5px] text-muted-foreground">All agents online</span>
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Chat area ───────────────────────────────────────────────────── */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {!hasMessages ? (
            /* Empty state */
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EXPO_OUT }}
              className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-8 pb-8">
              {/* Background glow */}
              <div aria-hidden className="pointer-events-none absolute inset-0"
                style={{ background: "radial-gradient(ellipse 70% 50% at 50% 30%, color-mix(in oklch, var(--accent) 7%, transparent), transparent 70%)" }} />

              <div className="relative mb-6 flex size-16 items-center justify-center rounded-[22px] bg-foreground shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
                <PiSparkle className="size-8 text-background" />
                <div className="absolute inset-0 rounded-[22px] bg-gradient-to-br from-white/15 to-transparent" />
              </div>

              <h2 className="mb-2 font-display text-[24px] font-semibold tracking-[-0.03em] text-foreground">
                Ask Clinical Intelligence
              </h2>
              <p className="mb-10 max-w-sm text-center font-sans text-[13px] leading-relaxed text-muted-foreground">
                Route queries to the full agent fleet. Get structured, evidence-based answers with confidence scores and audit trails.
              </p>

              <div className="grid w-full max-w-2xl grid-cols-2 gap-2.5">
                {SUGGESTIONS.map(({ label, query }) => (
                  <motion.button key={label} onClick={() => sendMessage(query)}
                    whileHover={{ scale: 1.02, y: -1 }} whileTap={{ scale: 0.97 }}
                    transition={POP_SPRING}
                    className="rounded-2xl border border-border/60 bg-card px-4 py-3.5 text-left font-sans text-[12.5px] leading-snug text-foreground/70 shadow-sm transition-colors hover:border-border hover:text-foreground">
                    {label}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : (
            /* Messages */
            <div className="flex-1 space-y-4 overflow-y-auto px-8 py-6">
              {messages.map((msg) => <MessageBubble key={msg.id} msg={msg} />)}
              <div ref={bottomRef} />
            </div>
          )}

          {/* Input */}
          <div className="flex-shrink-0 px-8 pb-6 pt-3">
            <AgentTraceBar agents={agentProgress} show={showTrace} />
            <div className="relative mt-2 overflow-hidden rounded-2xl border border-border/60 bg-card transition-all focus-within:border-foreground/20 focus-within:shadow-[0_0_0_3px_color-mix(in_oklch,var(--foreground)_5%,transparent)]">
              <textarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Clinical Intelligence… (⌘K)"
                rows={3}
                aria-label="Ask clinical copilot"
                className="block w-full resize-none bg-transparent px-4 pt-4 pb-2 font-sans text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 outline-none"
                style={{ minHeight: 88 }} />
              <div className="flex items-center justify-between px-4 pb-3 pt-1">
                <p className="font-sans text-[10.5px] text-muted-foreground/40">⌘↵ to send · ⇧↵ new line</p>
                <motion.button onClick={() => sendMessage(input)} disabled={!input.trim() || thinking}
                  whileTap={input.trim() ? { scale: 0.92 } : undefined}
                  aria-label="Send"
                  className={[
                    "flex size-8 items-center justify-center rounded-full transition-all duration-150",
                    input.trim() && !thinking ? "bg-foreground text-background shadow-sm" : "bg-muted text-muted-foreground/30",
                  ].join(" ")}>
                  {thinking ? <PiCircleNotch className="size-4 animate-spin" /> : <PiArrowUp className="size-4" />}
                </motion.button>
              </div>
            </div>
            <p className="mt-2 text-center font-sans text-[10px] text-muted-foreground/35">
              All outputs are advisory · Physician review required before clinical action
            </p>
          </div>
        </div>

        {/* ── Right sidebar: suggested queries + disclaimer ─────────────── */}
        <div className="hidden w-[240px] flex-shrink-0 border-l border-border/40 px-5 py-6 xl:flex xl:flex-col xl:gap-4">
          <div>
            <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.22em] text-foreground/40">Suggested</p>
            <div className="space-y-1.5">
              {SUGGESTIONS.map(({ label, query }) => (
                <button key={label} onClick={() => sendMessage(query)}
                  className="w-full rounded-xl border border-border/50 bg-muted/30 px-3 py-2.5 text-left font-sans text-[11.5px] leading-snug text-foreground/65 transition-colors hover:bg-muted hover:text-foreground">
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-auto rounded-xl border border-border/40 bg-muted/30 p-3">
            <div className="mb-1.5 flex items-center gap-1.5">
              <PiWarning className="size-3.5 shrink-0 text-muted-foreground/50" />
              <span className="font-sans text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground/50">HIPAA</span>
            </div>
            <p className="font-sans text-[10.5px] leading-relaxed text-muted-foreground/60">
              Queries are de-identified before reaching the model. No raw PHI is sent to external APIs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
