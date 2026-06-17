"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiShieldCheck,
  PiShieldSlash,
  PiSlidersHorizontal,
  PiClipboardText,
  PiLockSimple,
  PiToggleLeft,
  PiToggleRight,
  PiArrowCounterClockwise,
  PiX,
  PiCpu,
  PiCheck,
  PiThermometer,
  PiArrowRight,
} from "react-icons/pi";
import Anthropic from "@lobehub/icons/es/Anthropic";
import OpenAI from "@lobehub/icons/es/OpenAI";
import Google from "@lobehub/icons/es/Google";
import Mistral from "@lobehub/icons/es/Mistral";
import DeepSeek from "@lobehub/icons/es/DeepSeek";
import Meta from "@lobehub/icons/es/Meta";
import Azure from "@lobehub/icons/es/Azure";
import Ollama from "@lobehub/icons/es/Ollama";
import { EXPO_OUT, POP_SPRING, PANEL_SPRING } from "@/lib/motion";

// ─── Hard stops ───────────────────────────────────────────────────────────────

const HARD_STOPS = [
  "No agent writes to a medication order without physician co-signature.",
  "No agent output reaches a patient-facing interface without physician intermediary.",
  "No PHI leaves the system boundary in any agent input or output payload.",
  "Audit log is append-only — no agent may call delete on audit records.",
  "Every agent output influencing a clinical decision must be retrievable for 7 years.",
  "Agent confidence below 0.50 triggers automatic human escalation; cannot be suppressed.",
];

// ─── Configurable params ──────────────────────────────────────────────────────

interface SafetyParam {
  id: string;
  label: string;
  description: string;
  value: string;
  unit: string;
  type: "number" | "toggle";
  enabled?: boolean;
}

const INITIAL_PARAMS: SafetyParam[] = [
  { id: "conf_threshold",   label: "Confidence Escalation Threshold", description: "Escalate to physician when agent confidence falls below this value.", value: "0.60", unit: "",       type: "number" },
  { id: "alert_interval",   label: "Alert Fatigue Suppression",        description: "Minimum interval before repeating an alert of the same type to the same clinician.", value: "4",    unit: "hours", type: "number" },
  { id: "review_expiry",    label: "Pending Review Auto-Expire",       description: "Auto-expire pending-review items after this duration (critical: 1h override).", value: "24",         unit: "hours", type: "number" },
  { id: "pager_critical",   label: "Pager for Critical Alerts",        description: "Send pager/push notification for CRITICAL tier alerts.", value: "", unit: "", type: "toggle", enabled: true  },
  { id: "pager_urgent",     label: "Pager for Urgent Alerts",          description: "Send pager/push notification for URGENT tier alerts.", value: "", unit: "", type: "toggle", enabled: false },
  { id: "swagger_disabled", label: "Disable AI API Swagger UI",        description: "Block public Swagger/OpenAPI docs endpoint in all environments.", value: "", unit: "", type: "toggle", enabled: true  },
];

// ─── Override audit ───────────────────────────────────────────────────────────

const OVERRIDE_LOG = [
  { id: "ov1", agent: "DifferentialDiagnosisAgent", physician: "Dr. Chen",  type: "reject",               reason: "Alternative diagnosis already established",      time: "09:41:02" },
  { id: "ov2", agent: "DrugInteractionAgent",        physician: "Dr. Rajan", type: "override-with-action", reason: "Risk acceptable — benefit outweighs interaction", time: "09:38:17" },
  { id: "ov3", agent: "AntibioticStewardshipAgent",  physician: "Dr. Osei",  type: "reject",               reason: "Local resistance pattern differs from suggestion", time: "09:32:55" },
  { id: "ov4", agent: "SepsisEarlyWarningAgent",     physician: "Dr. Chen",  type: "dismiss",              reason: "Patient already on treatment — known sepsis",    time: "08:58:40" },
  { id: "ov5", agent: "DischargeReadinessAgent",     physician: "Dr. Park",  type: "override-with-action", reason: "Discharge delayed by social circumstances",      time: "08:14:22" },
];

const OVERRIDE_TYPE_STYLE: Record<string, { label: string; color: string }> = {
  "reject":               { label: "Rejected",          color: "oklch(0.55 0.20 25)"  },
  "dismiss":              { label: "Dismissed",          color: "oklch(0.65 0.18 55)"  },
  "override-with-action": { label: "Override + Action",  color: "oklch(0.55 0.18 250)" },
};

// ─── AI Providers & Models ────────────────────────────────────────────────────

interface AIModel {
  id: string;
  name: string;
  context: string;
  latency: "very fast" | "fast" | "medium" | "slow";
  description: string;
  recommended?: boolean;
}

interface AIProvider {
  id: string;
  name: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Icon: any;
  tagline: string;
  models: AIModel[];
}

const PROVIDERS: AIProvider[] = [
  {
    id: "anthropic", name: "Anthropic", Icon: Anthropic,
    tagline: "Best for clinical reasoning",
    models: [
      { id: "claude-sonnet-4-5",  name: "Claude Sonnet 4.5", context: "200K", latency: "fast",      description: "Balanced reasoning for clinical workflows",  recommended: true },
      { id: "claude-opus-4",      name: "Claude Opus 4",      context: "200K", latency: "medium",    description: "Maximum accuracy for complex diagnostics" },
      { id: "claude-haiku-4-5",   name: "Claude Haiku 4.5",  context: "200K", latency: "very fast", description: "High-throughput triage and monitoring" },
    ],
  },
  {
    id: "openai", name: "OpenAI", Icon: OpenAI,
    tagline: "Multimodal imaging + text",
    models: [
      { id: "gpt-4o",      name: "GPT-4o",      context: "128K", latency: "fast",      description: "Vision-capable for radiology and pathology" },
      { id: "gpt-4o-mini", name: "GPT-4o mini", context: "128K", latency: "very fast", description: "Lightweight for alerting agents" },
      { id: "o3",          name: "o3",           context: "200K", latency: "slow",      description: "Deep chain-of-thought clinical reasoning" },
    ],
  },
  {
    id: "google", name: "Google", Icon: Google,
    tagline: "Massive context, fast inference",
    models: [
      { id: "gemini-2-pro",   name: "Gemini 2.0 Pro",   context: "2M",   latency: "fast",      description: "Long-context patient history analysis" },
      { id: "gemini-2-flash", name: "Gemini 2.0 Flash",  context: "1M",   latency: "very fast", description: "Real-time vitals monitoring streams" },
    ],
  },
  {
    id: "mistral", name: "Mistral AI", Icon: Mistral,
    tagline: "EU-hosted, GDPR-ready",
    models: [
      { id: "mistral-large-3", name: "Mistral Large 3", context: "128K", latency: "fast",      description: "European data-residency compliance" },
      { id: "mistral-small-3", name: "Mistral Small 3", context: "128K", latency: "very fast", description: "Cost-efficient batch processing" },
    ],
  },
  {
    id: "deepseek", name: "DeepSeek", Icon: DeepSeek,
    tagline: "Cost-effective reasoning",
    models: [
      { id: "deepseek-v3",   name: "DeepSeek V3",   context: "128K", latency: "fast",   description: "Competitive reasoning at low cost" },
      { id: "deepseek-r1",   name: "DeepSeek R1",   context: "64K",  latency: "medium", description: "Advanced math and clinical logic" },
    ],
  },
  {
    id: "meta", name: "Meta / Llama", Icon: Meta,
    tagline: "Open-weights, on-premise",
    models: [
      { id: "llama-4-scout",  name: "Llama 4 Scout",  context: "10M",  latency: "fast",   description: "On-premise deployment, full data control" },
      { id: "llama-4-maverick", name: "Llama 4 Maverick", context: "1M", latency: "medium", description: "Highest accuracy open model" },
    ],
  },
  {
    id: "azure", name: "Azure OpenAI", Icon: Azure,
    tagline: "HIPAA BAA available",
    models: [
      { id: "azure-gpt-4o",      name: "GPT-4o (Azure)",      context: "128K", latency: "fast",      description: "HIPAA Business Associate Agreement" },
      { id: "azure-gpt-4o-mini", name: "GPT-4o mini (Azure)", context: "128K", latency: "very fast", description: "Scalable low-cost deployment" },
    ],
  },
  {
    id: "ollama", name: "Ollama (Local)", Icon: Ollama,
    tagline: "Air-gapped offline inference",
    models: [
      { id: "ollama-llama3",    name: "Llama 3.3 70B", context: "128K", latency: "medium", description: "Air-gapped ward deployment" },
      { id: "ollama-medllama",  name: "MedLLaMA 3",    context: "8K",   latency: "fast",   description: "Clinical fine-tune, fully local" },
    ],
  },
];

// ─── Per-agent overrides ──────────────────────────────────────────────────────

const PER_AGENT_ROWS = [
  { id: "D1",  name: "Differential Diagnosis",    category: "Diagnostic",        model: "claude-sonnet-4-5", temp: 0.3 },
  { id: "D2",  name: "Specialty Diagnostic",       category: "Diagnostic",        model: "claude-opus-4",     temp: 0.2 },
  { id: "M1",  name: "Sepsis Early Warning",        category: "Monitoring",        model: "gpt-4o",            temp: 0.1 },
  { id: "M2",  name: "Rapid Deterioration",         category: "Monitoring",        model: "gemini-2-flash",    temp: 0.1 },
  { id: "P1",  name: "Drug Interaction Check",      category: "Prescribing",       model: "claude-sonnet-4-5", temp: 0.0 },
  { id: "P2",  name: "Antibiotic Stewardship",      category: "Prescribing",       model: "claude-sonnet-4-5", temp: 0.1 },
  { id: "L1",  name: "Lab Result Interpreter",      category: "Lab & Pathology",   model: "gpt-4o",            temp: 0.2 },
  { id: "R1",  name: "Radiology Report Parser",     category: "Radiology",         model: "gpt-4o",            temp: 0.2 },
  { id: "N1",  name: "Clinical NLP Extractor",      category: "NLP",               model: "claude-sonnet-4-5", temp: 0.0 },
  { id: "O1",  name: "ICU Discharge Readiness",     category: "Operations",        model: "claude-haiku-4-5",  temp: 0.3 },
  { id: "CR1", name: "Clinical Quality Auditor",    category: "Research",          model: "claude-opus-4",     temp: 0.4 },
  { id: "H1",  name: "HIPAA PHI Redactor",          category: "Health & Wellness", model: "llama-4-scout",     temp: 0.0 },
];

const LATENCY_DOT: Record<string, string> = {
  "very fast": "bg-[oklch(0.72_0.20_142)]",
  "fast":      "bg-[oklch(0.72_0.20_142)]",
  "medium":    "bg-[oklch(0.75_0.20_82)]",
  "slow":      "bg-[oklch(0.60_0.20_25)]",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!enabled)} className="flex-shrink-0" aria-label="Toggle setting">
      {enabled
        ? <PiToggleRight className="size-7 text-foreground" />
        : <PiToggleLeft  className="size-7 text-muted-foreground/40" />}
    </button>
  );
}

function SectionCard({ title, icon: Icon, children }: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="flex items-center gap-2.5 border-b border-border/50 px-6 py-4">
        <Icon className="size-4 text-muted-foreground/60" />
        <p className="font-display text-[14px] font-semibold tracking-tight text-foreground">{title}</p>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

// ─── AI Config Panel ──────────────────────────────────────────────────────────

function AIConfigPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab]               = useState<"models" | "per-agent">("models");
  const [activeProvider, setActiveProvider] = useState("anthropic");
  const [selectedModel, setSelectedModel]   = useState("claude-sonnet-4-5");
  const [temperature, setTemperature]       = useState(0.3);
  const [maxTokens, setMaxTokens]           = useState(4096);
  const [deidentify, setDeidentify]         = useState(true);
  const [perAgentModels, setPerAgentModels] = useState<Record<string, string>>(
    Object.fromEntries(PER_AGENT_ROWS.map((r) => [r.id, r.model]))
  );

  const provider = PROVIDERS.find((p) => p.id === activeProvider)!;

  function allModelIds() {
    return PROVIDERS.flatMap((p) => p.models.map((m) => m.id));
  }

  function modelNameById(id: string) {
    for (const p of PROVIDERS) {
      const m = p.models.find((m) => m.id === id);
      if (m) return m.name;
    }
    return id;
  }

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
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-background/50 backdrop-blur-[2px]"
          />

          {/* Slide panel */}
          <motion.div
            key="panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={PANEL_SPRING}
            className="fixed right-0 top-0 z-50 flex h-full w-[600px] flex-col overflow-hidden border-l border-border/60 bg-card shadow-2xl"
          >
            {/* Panel header */}
            <div className="flex flex-shrink-0 items-center justify-between border-b border-border/50 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex size-8 items-center justify-center rounded-xl bg-foreground/8">
                  <PiCpu className="size-4 text-foreground/70" />
                </div>
                <div>
                  <p className="font-display text-[15px] font-semibold tracking-tight text-foreground">
                    AI Technical Configuration
                  </p>
                  <p className="font-sans text-[11px] text-muted-foreground/60">
                    Global model · provider · per-agent overrides
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close configuration panel"
                className="flex size-7 items-center justify-center rounded-full text-muted-foreground/50 transition-colors hover:bg-muted hover:text-foreground"
              >
                <PiX className="size-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex flex-shrink-0 items-center gap-0 border-b border-border/40 px-6">
              {(["models", "per-agent"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={[
                    "relative pb-3 pt-3.5 font-sans text-[13px] font-semibold transition-colors",
                    t === tab
                      ? "text-foreground after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-foreground"
                      : "text-muted-foreground/60 hover:text-foreground/70",
                  ].join(" ")}
                >
                  {t === "models" ? "Models & Providers" : "Per-Agent Config"}
                  {t !== tab && <span className="sr-only">(inactive)</span>}
                </button>
              ))}
              <div className="mx-4 h-4 w-px shrink-0 bg-border/40" />
              <button
                onClick={() => setTab(tab === "models" ? "per-agent" : "models")}
                className="ml-auto flex items-center gap-1.5 py-3.5 font-sans text-[12px] text-muted-foreground/50 transition-colors hover:text-foreground"
                aria-label="Switch tab"
              >
                <PiArrowRight className="size-3.5" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto">
              {tab === "models" ? (
                <div className="p-6 space-y-6">

                  {/* ── Provider grid ────────────────────── */}
                  <div>
                    <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                      Provider
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {PROVIDERS.map((p) => {
                        const ProvIcon = p.Icon;
                        const active = activeProvider === p.id;
                        return (
                          <motion.button
                            key={p.id}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            transition={POP_SPRING}
                            onClick={() => {
                              setActiveProvider(p.id);
                              setSelectedModel(p.models[0].id);
                            }}
                            className={[
                              "flex flex-col items-center gap-2 rounded-xl border p-3 transition-colors",
                              active
                                ? "border-foreground/30 bg-foreground/6"
                                : "border-border/50 bg-muted/30 hover:bg-muted/60",
                            ].join(" ")}
                          >
                            <ProvIcon size={22} />
                            <p className={[
                              "font-sans text-[10.5px] font-medium leading-tight text-center",
                              active ? "text-foreground" : "text-muted-foreground",
                            ].join(" ")}>
                              {p.name}
                            </p>
                            {active && (
                              <span className="size-1.5 rounded-full bg-[oklch(0.70_0.27_38)]" />
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                    <p className="mt-2 font-sans text-[11px] text-muted-foreground/50">
                      {provider.tagline}
                    </p>
                  </div>

                  {/* ── Model list ───────────────────────── */}
                  <div>
                    <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                      Model — {provider.name}
                    </p>
                    <div className="space-y-2">
                      {provider.models.map((m) => {
                        const active = selectedModel === m.id;
                        return (
                          <button
                            key={m.id}
                            onClick={() => setSelectedModel(m.id)}
                            className={[
                              "flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition-colors",
                              active
                                ? "border-foreground/25 bg-foreground/5"
                                : "border-border/50 hover:bg-muted/40",
                            ].join(" ")}
                          >
                            <div className={[
                              "flex size-4 flex-shrink-0 items-center justify-center rounded-full border-2",
                              active ? "border-foreground bg-foreground" : "border-border/60",
                            ].join(" ")}>
                              {active && <PiCheck className="size-2.5 text-background" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-sans text-[13px] font-semibold text-foreground">
                                  {m.name}
                                </span>
                                {m.recommended && (
                                  <span className="rounded-full bg-[oklch(0.70_0.27_38)]/15 px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wide text-[oklch(0.70_0.27_38)]">
                                    Recommended
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 font-sans text-[11.5px] text-muted-foreground/70">
                                {m.description}
                              </p>
                            </div>
                            <div className="flex flex-shrink-0 flex-col items-end gap-1">
                              <span className="font-mono text-[10px] text-muted-foreground/60">{m.context}</span>
                              <div className="flex items-center gap-1">
                                <span className={["size-1.5 rounded-full", LATENCY_DOT[m.latency]].join(" ")} />
                                <span className="font-mono text-[10px] text-muted-foreground/50">{m.latency}</span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* ── Global knobs ─────────────────────── */}
                  <div>
                    <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                      Global Parameters
                    </p>
                    <div className="space-y-3">
                      {/* Temperature */}
                      <div className="flex items-center justify-between rounded-xl border border-border/50 p-4">
                        <div className="flex items-center gap-2.5">
                          <PiThermometer className="size-4 text-muted-foreground/50" />
                          <div>
                            <p className="font-sans text-[13px] font-semibold text-foreground">Temperature</p>
                            <p className="font-sans text-[11px] text-muted-foreground/60">
                              Higher = more creative, lower = more deterministic
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={0} max={1} step={0.05}
                            value={temperature}
                            onChange={(e) => setTemperature(parseFloat(e.target.value))}
                            className="w-24 accent-foreground"
                          />
                          <span className="w-8 text-right font-mono text-[12px] text-foreground">
                            {temperature.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {/* Max tokens */}
                      <div className="flex items-center justify-between rounded-xl border border-border/50 p-4">
                        <div>
                          <p className="font-sans text-[13px] font-semibold text-foreground">Max Output Tokens</p>
                          <p className="font-sans text-[11px] text-muted-foreground/60">
                            Cap per agent response
                          </p>
                        </div>
                        <input
                          type="number"
                          value={maxTokens}
                          min={512} max={32768} step={512}
                          onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                          className="w-20 rounded-lg border border-border/70 bg-muted/40 px-2.5 py-1.5 text-right font-mono text-[12px] text-foreground outline-none focus:border-foreground/30 focus:bg-background"
                        />
                      </div>

                      {/* De-identify */}
                      <div className="flex items-center justify-between rounded-xl border border-border/50 p-4">
                        <div>
                          <p className="font-sans text-[13px] font-semibold text-foreground">PHI De-identification</p>
                          <p className="font-sans text-[11px] text-muted-foreground/60">
                            Redact PHI before sending to external model APIs
                          </p>
                        </div>
                        <Toggle enabled={deidentify} onChange={setDeidentify} />
                      </div>
                    </div>
                  </div>

                  {/* ── Save row ─────────────────────────── */}
                  <div className="flex items-center justify-end gap-2 border-t border-border/40 pt-4">
                    <button
                      onClick={onClose}
                      className="rounded-full border border-border/60 px-4 py-2 font-sans text-[13px] text-muted-foreground transition-colors hover:bg-muted"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={onClose}
                      className="rounded-full bg-foreground px-5 py-2 font-sans text-[13px] font-semibold text-background transition-opacity hover:opacity-80"
                    >
                      Save Configuration
                    </button>
                  </div>
                </div>
              ) : (
                /* ── Per-agent tab ─────────────────────────────────────────── */
                <div className="p-6 space-y-4">
                  <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                    Per-Agent Model Override
                  </p>
                  <p className="font-sans text-[12px] text-muted-foreground/60">
                    Override the global model for specific agents. Leave as "Global default" to inherit the setting above.
                  </p>

                  <div className="overflow-hidden rounded-2xl border border-border/50">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border/40 bg-muted/30">
                          {["Agent", "Category", "Model Override", "Temp"].map((h) => (
                            <th key={h} className="px-4 py-2.5 text-left font-sans text-[9.5px] font-bold uppercase tracking-[0.18em] text-foreground/40">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/30">
                        {PER_AGENT_ROWS.map((row) => (
                          <tr key={row.id} className="hover:bg-muted/20">
                            <td className="px-4 py-3">
                              <p className="font-sans text-[12.5px] font-medium text-foreground">{row.name}</p>
                              <p className="font-mono text-[9.5px] text-muted-foreground/40">{row.id}</p>
                            </td>
                            <td className="px-4 py-3 font-sans text-[11.5px] text-muted-foreground/60">
                              {row.category}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                value={perAgentModels[row.id] ?? "global"}
                                onChange={(e) => setPerAgentModels((prev) => ({ ...prev, [row.id]: e.target.value }))}
                                className="w-full rounded-lg border border-border/60 bg-muted/30 px-2 py-1 font-sans text-[11.5px] text-foreground outline-none focus:border-foreground/30"
                              >
                                <option value="global">Global default</option>
                                {allModelIds().map((mid) => (
                                  <option key={mid} value={mid}>{modelNameById(mid)}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-mono text-[11px] text-muted-foreground/60">
                                {row.temp.toFixed(1)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-border/40 pt-4">
                    <button
                      onClick={onClose}
                      className="rounded-full border border-border/60 px-4 py-2 font-sans text-[13px] text-muted-foreground transition-colors hover:bg-muted"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={onClose}
                      className="rounded-full bg-foreground px-5 py-2 font-sans text-[13px] font-semibold text-background transition-opacity hover:opacity-80"
                    >
                      Save Overrides
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function GovernancePage() {
  const [params, setParams]       = useState<SafetyParam[]>(INITIAL_PARAMS);
  const [configOpen, setConfigOpen] = useState(false);

  function updateParam(id: string, value: string) {
    setParams((p) => p.map((param) => param.id === id ? { ...param, value } : param));
  }
  function toggleParam(id: string, v: boolean) {
    setParams((p) => p.map((param) => param.id === id ? { ...param, enabled: v } : param));
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-8 py-6">
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
          Intelligence & AI
        </p>
        <div className="mt-1 flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
              AI Governance
            </h1>
            <p className="mt-1 font-sans text-[12px] text-muted-foreground">
              Safety constraints · configurable parameters · physician override audit
            </p>
          </div>

          {/* Right side controls */}
          <div className="flex flex-shrink-0 items-center gap-2.5">
            {/* Minimal hard-stops status pill */}
            <div className="flex items-center gap-2 rounded-full border border-border/50 bg-card px-3 py-1.5">
              <span className="size-1.5 shrink-0 rounded-full bg-[oklch(0.65_0.20_142)]" />
              <span className="font-mono text-[11px] font-medium text-foreground/70">
                All hard stops active
              </span>
            </div>

            {/* Configure AI button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={POP_SPRING}
              onClick={() => setConfigOpen(true)}
              className="flex items-center gap-2 rounded-full bg-foreground px-4 py-2 font-sans text-[13px] font-semibold text-background"
            >
              <PiCpu className="size-3.5" />
              Configure AI Models
            </motion.button>
          </div>
        </div>
      </div>

      {/* ── Content ────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto border-t border-border/40 px-8 py-6">
        <div className="grid grid-cols-2 gap-5">

          {/* Hard stops */}
          <SectionCard title="Hard Stops — Cannot Be Overridden" icon={PiLockSimple}>
            <div className="space-y-3">
              {HARD_STOPS.map((stop, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05, ease: EXPO_OUT }}
                  className="flex items-start gap-3"
                >
                  <PiShieldCheck className="mt-[2px] size-4 shrink-0 text-[oklch(0.65_0.20_142)]" />
                  <p className="font-sans text-[12.5px] leading-relaxed text-foreground/80">{stop}</p>
                </motion.div>
              ))}
            </div>
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-muted/40 px-4 py-3">
              <PiShieldSlash className="size-4 shrink-0 text-muted-foreground/50" />
              <p className="font-sans text-[11.5px] text-muted-foreground">
                Hard stops are enforced at the infrastructure level and cannot be modified through this UI.
              </p>
            </div>
          </SectionCard>

          {/* Configurable params */}
          <SectionCard title="Configurable Safety Parameters" icon={PiSlidersHorizontal}>
            <div className="space-y-4">
              {params.map((param) => (
                <div key={param.id} className="flex items-start gap-4 rounded-xl border border-border/50 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-sans text-[13px] font-semibold text-foreground">{param.label}</p>
                    <p className="mt-0.5 font-sans text-[11.5px] leading-snug text-muted-foreground/70">{param.description}</p>
                  </div>
                  {param.type === "toggle" ? (
                    <Toggle enabled={param.enabled ?? false} onChange={(v) => toggleParam(param.id, v)} />
                  ) : (
                    <div className="flex flex-shrink-0 items-center gap-1.5">
                      <input
                        type="number"
                        value={param.value}
                        onChange={(e) => updateParam(param.id, e.target.value)}
                        className="w-16 rounded-lg border border-border/70 bg-muted/40 px-2.5 py-1.5 text-right font-mono text-[13px] text-foreground outline-none focus:border-foreground/30 focus:bg-background"
                      />
                      {param.unit && (
                        <span className="font-sans text-[11px] text-muted-foreground">{param.unit}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Physician override audit */}
          <div className="col-span-2">
            <SectionCard title="Physician Override Audit" icon={PiClipboardText}>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/40">
                    {["Time", "Agent", "Physician", "Override Type", "Rationale"].map((h) => (
                      <th key={h} className="pb-3 text-left font-sans text-[9.5px] font-bold uppercase tracking-[0.18em] text-foreground/40">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {OVERRIDE_LOG.map((row) => {
                    const style = OVERRIDE_TYPE_STYLE[row.type];
                    return (
                      <tr key={row.id} className="hover:bg-muted/20">
                        <td className="py-3 pr-4 font-mono text-[11px] text-muted-foreground/60">{row.time}</td>
                        <td className="py-3 pr-4">
                          <span className="font-sans text-[12.5px] font-medium text-foreground">
                            {row.agent.replace("Agent", "")}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-sans text-[12.5px] text-foreground">{row.physician}</td>
                        <td className="py-3 pr-4">
                          <span
                            className="rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide text-white"
                            style={{ background: style.color }}
                          >
                            {style.label}
                          </span>
                        </td>
                        <td className="py-3 font-sans text-[12px] text-muted-foreground">{row.reason}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </SectionCard>
          </div>

          {/* Compliance summary */}
          <div className="col-span-2 grid grid-cols-4 gap-3">
            {[
              { label: "Hard Stops",        value: "6 / 6",   Icon: PiLockSimple           },
              { label: "Override Rate",      value: "4.2%",    Icon: PiArrowCounterClockwise },
              { label: "Avg Accept Rate",    value: "73%",     Icon: PiShieldCheck           },
              { label: "PHI Anomaly Alerts", value: "0 today", Icon: PiShieldCheck           },
            ].map(({ label, value, Icon }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card px-5 py-4">
                <Icon className="size-5 shrink-0 text-muted-foreground/50" />
                <div>
                  <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">{label}</p>
                  <p className="mt-0.5 font-display text-[20px] font-black leading-none tracking-tight text-foreground">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Config slide panel */}
      <AIConfigPanel open={configOpen} onClose={() => setConfigOpen(false)} />
    </div>
  );
}
