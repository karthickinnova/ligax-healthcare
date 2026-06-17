"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiCheckCircle,
  PiCircleNotch,
  PiWarningCircle,
  PiXCircle,
  PiCaretRight,
  PiTreeStructure,
  PiClock,
  PiCpuBold,
  PiHashStraight,
} from "react-icons/pi";
import { EXPO_OUT, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type SpanStatus = "success" | "running" | "degraded" | "failed";

interface Span {
  id: string;
  agent: string;
  duration: string;
  status: SpanStatus;
  note?: string;
  children?: Span[];
}

interface Trace {
  id: string;
  title: string;
  started: string;
  duration: string;
  status: SpanStatus;
  model: string;
  tokens: number;
  cost: string;
  confidence: string;
  confRange: string;
  inputHash: string;
  outputHash: string;
  spans: Span[];
}

// ─── Mock traces ──────────────────────────────────────────────────────────────

const TRACES: Trace[] = [
  {
    id: "a3f9e812",
    title: "Sepsis Workup — Rm 4B",
    started: "09:42:11",
    duration: "4.2s",
    status: "success",
    model: "claude-sonnet-4-6",
    tokens: 8420,
    cost: "$0.018",
    confidence: "0.87",
    confRange: "0.79 – 0.93",
    inputHash:  "sha256:7f3a…",
    outputHash: "sha256:2c91…",
    spans: [
      {
        id: "s1", agent: "ClinicalCommandAgent", duration: "4.2s", status: "success",
        children: [
          {
            id: "s2", agent: "SepsisEarlyWarningAgent", duration: "3.8s", status: "success",
            children: [
              { id: "s3",  agent: "SOFAScoreSubagent",          duration: "0.4s", status: "success", note: "SOFA: 7"     },
              { id: "s4",  agent: "qSOFASubagent",              duration: "0.2s", status: "success", note: "qSOFA: 2/3"  },
              { id: "s5",  agent: "LactateTrendSubagent",       duration: "0.6s", status: "success", note: "4.2 ↑"       },
              { id: "s6",  agent: "BloodCultureFlagSubagent",   duration: "0.1s", status: "success", note: "Pending ×2"  },
              { id: "s7",  agent: "SepsisSourceScannerSubagent",duration: "1.1s", status: "success", note: "Pulmonary"   },
            ],
          },
          {
            id: "s8", agent: "AntibioticStewardshipAgent", duration: "3.1s", status: "success",
            children: [
              { id: "s9",  agent: "EmpiricTherapySelectorSubagent", duration: "0.8s", status: "success" },
              { id: "s10", agent: "PKPDOptimizerSubagent",          duration: "0.6s", status: "success" },
            ],
          },
          { id: "s11", agent: "ClinicalScoringAgent", duration: "0.3s", status: "success" },
        ],
      },
    ],
  },
  {
    id: "b7c204af",
    title: "Drug Interaction Check — Warfarin + Cipro",
    started: "09:40:05",
    duration: "1.4s",
    status: "success",
    model: "claude-haiku-4-5",
    tokens: 1820,
    cost: "$0.002",
    confidence: "0.94",
    confRange: "0.88 – 0.98",
    inputHash:  "sha256:4a12…",
    outputHash: "sha256:9d3b…",
    spans: [
      {
        id: "d1", agent: "ClinicalCommandAgent", duration: "1.4s", status: "success",
        children: [
          {
            id: "d2", agent: "DrugInteractionAgent", duration: "1.2s", status: "success",
            children: [
              { id: "d3", agent: "CYP450InteractionSubagent",       duration: "0.3s", status: "success", note: "CYP2C9 inhibition" },
              { id: "d4", agent: "QTcProlongationSubagent",         duration: "0.2s", status: "success", note: "Low risk"           },
              { id: "d5", agent: "AnticoagulationStackingSubagent", duration: "0.4s", status: "success", note: "INR potentiation"   },
            ],
          },
          { id: "d6", agent: "RenalDoseAdjustmentAgent", duration: "0.2s", status: "success" },
        ],
      },
    ],
  },
  {
    id: "c1e87b33",
    title: "Differential Diagnosis — Acute Confusion",
    started: "09:38:22",
    duration: "6.8s",
    status: "degraded",
    model: "claude-sonnet-4-6",
    tokens: 12340,
    cost: "$0.031",
    confidence: "0.71",
    confRange: "0.58 – 0.82",
    inputHash:  "sha256:2b7f…",
    outputHash: "sha256:a4c9…",
    spans: [
      {
        id: "x1", agent: "ClinicalCommandAgent", duration: "6.8s", status: "degraded",
        children: [
          {
            id: "x2", agent: "DifferentialDiagnosisAgent", duration: "5.9s", status: "degraded", note: "conf 0.71 < 0.75",
            children: [
              { id: "x3", agent: "PathophysiologyReasoningSubagent", duration: "2.1s", status: "success"  },
              { id: "x4", agent: "RedFlagScannerSubagent",           duration: "0.6s", status: "success"  },
              { id: "x5", agent: "SpecialtyDiagnosticAgent",         duration: "3.0s", status: "degraded", note: "Spawned: conf low" },
            ],
          },
          { id: "x6", agent: "AcuteKidneyInjuryAgent",  duration: "1.3s", status: "success" },
          { id: "x7", agent: "ClinicalScoringAgent",     duration: "0.4s", status: "success" },
        ],
      },
    ],
  },
  {
    id: "d9a312cc",
    title: "Antibiotic Stewardship — Post-culture Review",
    started: "09:35:10",
    duration: "—",
    status: "failed",
    model: "claude-sonnet-4-6",
    tokens: 0,
    cost: "—",
    confidence: "—",
    confRange: "—",
    inputHash:  "sha256:6e5a…",
    outputHash: "—",
    spans: [
      {
        id: "f1", agent: "ClinicalCommandAgent", duration: "—", status: "failed",
        children: [
          { id: "f2", agent: "AntibioticStewardshipAgent", duration: "—", status: "failed", note: "Timeout after 30s" },
        ],
      },
    ],
  },
];

// ─── Status icon ──────────────────────────────────────────────────────────────

function SpanIcon({ status }: { status: SpanStatus }) {
  const classes = "size-3.5 shrink-0";
  if (status === "success")  return <PiCheckCircle  className={classes} style={{ color: "oklch(0.58 0.16 145)" }} />;
  if (status === "running")  return <PiCircleNotch  className={`${classes} animate-spin`} style={{ color: "var(--accent)" }} />;
  if (status === "degraded") return <PiWarningCircle className={classes} style={{ color: "oklch(0.65 0.18 55)" }} />;
  return                            <PiXCircle       className={classes} style={{ color: "oklch(0.55 0.20 25)" }} />;
}

function TraceStatusPill({ status }: { status: SpanStatus }) {
  const map = {
    success:  { label: "Complete",  bg: "oklch(0.92 0.08 145)", fg: "oklch(0.38 0.16 145)" },
    running:  { label: "Running",   bg: "oklch(0.95 0.06 60)",  fg: "oklch(0.50 0.16 60)"  },
    degraded: { label: "Degraded",  bg: "oklch(0.95 0.06 55)",  fg: "oklch(0.50 0.18 55)"  },
    failed:   { label: "Failed",    bg: "oklch(0.94 0.06 25)",  fg: "oklch(0.48 0.20 25)"  },
  };
  const { label, bg, fg } = map[status];
  return (
    <span className="rounded-full px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide"
          style={{ background: bg, color: fg }}>
      {label}
    </span>
  );
}

// ─── Span tree node ───────────────────────────────────────────────────────────

function SpanNode({ span, depth = 0 }: { span: Span; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  const hasChildren = span.children && span.children.length > 0;
  const isDeep = depth >= 3;

  return (
    <div>
      <div
        className={`flex items-center gap-2 rounded-lg px-3 py-1.5 transition-colors hover:bg-muted/40 ${hasChildren ? "cursor-pointer" : ""}`}
        style={{ paddingLeft: `${12 + depth * 20}px` }}
        onClick={() => hasChildren && setOpen((v) => !v)}
      >
        {/* Tree connector */}
        {depth > 0 && (
          <span className="mr-0.5 font-mono text-[10px] text-border">
            {isDeep ? "└─" : "├─"}
          </span>
        )}

        {/* Expand caret */}
        {hasChildren ? (
          <motion.span animate={{ rotate: open ? 90 : 0 }} transition={POP_SPRING}>
            <PiCaretRight className="size-3 text-muted-foreground/60" />
          </motion.span>
        ) : (
          <span className="size-3" />
        )}

        <SpanIcon status={span.status} />

        <span className="flex-1 font-mono text-[11.5px] text-foreground">{span.agent}</span>

        {span.note && (
          <span className="rounded bg-muted/60 px-1.5 py-px font-mono text-[9.5px] text-muted-foreground">
            {span.note}
          </span>
        )}
        <span className="font-mono text-[11px] text-muted-foreground/60">{span.duration}</span>
      </div>

      <AnimatePresence initial={false}>
        {open && hasChildren && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: EXPO_OUT }}
            className="overflow-hidden"
          >
            {span.children!.map((child) => (
              <SpanNode key={child.id} span={child} depth={depth + 1} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AgentWorkflowsPage() {
  const [selected, setSelected] = useState<string>(TRACES[0].id);
  const trace = TRACES.find((t) => t.id === selected)!;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">
      {/* Header */}
      <div className="flex-shrink-0 px-8 py-6">
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Intelligence & AI</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
          Agent Workflows
        </h1>
        <p className="mt-1 font-sans text-[12px] text-muted-foreground">
          Live execution traces · subagent call graph · performance breakdown
        </p>
      </div>

      <div className="flex flex-1 overflow-hidden border-t border-border/40">

        {/* ── Trace list ──────────────────────────────────────────────────── */}
        <div className="flex w-[320px] flex-shrink-0 flex-col overflow-hidden border-r border-border/40">
          <div className="border-b border-border/40 px-4 py-3">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.22em] text-foreground/40">
              Recent Traces
            </p>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-border/30">
            {TRACES.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelected(t.id)}
                className={`w-full px-4 py-3.5 text-left transition-colors hover:bg-muted/40 ${selected === t.id ? "bg-muted/60" : ""}`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-[9px] text-muted-foreground/60">{t.id}</span>
                  <TraceStatusPill status={t.status} />
                </div>
                <p className="font-sans text-[13px] font-semibold leading-snug text-foreground">{t.title}</p>
                <div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-muted-foreground/60">
                  <PiClock className="size-3" />
                  {t.started}
                  <span>·</span>
                  {t.duration}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ── Trace detail ─────────────────────────────────────────────────── */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {trace && (
            <>
              {/* Trace header */}
              <div className="flex-shrink-0 border-b border-border/40 px-6 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <TraceStatusPill status={trace.status} />
                      <span className="font-mono text-[10px] text-muted-foreground/50">
                        Trace ID: {trace.id}
                      </span>
                    </div>
                    <h2 className="font-display text-[18px] font-semibold tracking-tight text-foreground">
                      {trace.title}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[10px] text-muted-foreground/60">
                      <span className="flex items-center gap-1"><PiClock className="size-3" /> {trace.started}</span>
                      <span className="flex items-center gap-1"><PiClock className="size-3" /> {trace.duration}</span>
                      <span className="flex items-center gap-1"><PiCpuBold className="size-3" /> {trace.model}</span>
                    </div>
                  </div>
                  <div className="flex gap-4 text-right">
                    <div>
                      <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground/40">Tokens</p>
                      <p className="font-mono text-[15px] font-bold text-foreground">{trace.tokens > 0 ? trace.tokens.toLocaleString() : "—"}</p>
                    </div>
                    <div>
                      <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground/40">Cost</p>
                      <p className="font-mono text-[15px] font-bold text-foreground">{trace.cost}</p>
                    </div>
                    <div>
                      <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground/40">Confidence</p>
                      <p className="font-mono text-[15px] font-bold text-foreground">{trace.confidence}</p>
                      <p className="font-mono text-[9px] text-muted-foreground/50">[{trace.confRange}]</p>
                    </div>
                  </div>
                </div>

                {/* Hashes */}
                <div className="mt-3 flex items-center gap-6 rounded-xl bg-muted/40 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <PiHashStraight className="size-3 text-muted-foreground/50" />
                    <span className="font-mono text-[10px] text-muted-foreground/50">Input</span>
                    <span className="font-mono text-[10px] text-foreground">{trace.inputHash}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <PiHashStraight className="size-3 text-muted-foreground/50" />
                    <span className="font-mono text-[10px] text-muted-foreground/50">Output</span>
                    <span className="font-mono text-[10px] text-foreground">{trace.outputHash}</span>
                  </div>
                </div>
              </div>

              {/* Span tree */}
              <div className="flex-1 overflow-y-auto px-2 py-4">
                <div className="mb-2 flex items-center gap-2 px-3">
                  <PiTreeStructure className="size-3.5 text-muted-foreground/40" />
                  <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.22em] text-foreground/40">
                    Execution Tree
                  </p>
                </div>
                {trace.spans.map((span) => (
                  <SpanNode key={span.id} span={span} depth={0} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
