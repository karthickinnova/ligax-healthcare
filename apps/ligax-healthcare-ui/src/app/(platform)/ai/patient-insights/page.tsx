"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiCircleNotch,
  PiCheckCircle,
  PiThumbsUp,
  PiThumbsDown,
} from "react-icons/pi";
import { POP_SPRING, EXPO_OUT } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type AlertSeverity = "critical" | "warning" | "advisory" | "ready";
type AlertStatus   = "pending" | "accepted" | "rejected" | "acknowledged";

interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  subtitle: string;
  body: string;
  agent: string;
  confidence: number;
  confRange: string;
  time: string;
  status: AlertStatus;
  primaryAction: string;
  secondaryActions: string[];
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const INITIAL_ALERTS: Alert[] = [
  {
    id: "1",
    severity: "critical",
    title: "Sepsis Early Warning",
    subtitle: "Rm 4B, Bed 12 · qSOFA 2/3 · SOFA 7 · Lactate 4.2 mmol/L ↑",
    body: "Composite sepsis risk score exceeded critical threshold. Source pattern consistent with pulmonary origin. Two blood cultures pending.",
    agent: "SepsisEarlyWarningAgent v2.1.3",
    confidence: 0.87, confRange: "0.79–0.93",
    time: "Now",
    status: "pending",
    primaryAction: "View Hour-1 Bundle",
    secondaryActions: ["Go to Patient", "Acknowledge"],
  },
  {
    id: "2",
    severity: "warning",
    title: "Drug Interaction Detected",
    subtitle: "Ciprofloxacin + Warfarin · INR potentiation · CYP2C9 inhibition",
    body: "Ciprofloxacin inhibits CYP2C9 metabolism of warfarin, increasing anticoagulant effect. Suggested: monitor INR at 48h or switch antibiotic.",
    agent: "DrugInteractionAgent v3.0.1",
    confidence: 0.94, confRange: "0.88–0.98",
    time: "2m ago",
    status: "pending",
    primaryAction: "Accept Suggestion",
    secondaryActions: ["Show Evidence", "Reject"],
  },
  {
    id: "3",
    severity: "ready",
    title: "Differential Diagnosis Ready",
    subtitle: "Acute confusion · 78yo with DM, CKD3",
    body: "Top differential: Delirium (0.82) · Metabolic encephalopathy/AKI (0.71) · UTI-related (0.58). Workup: renal panel, urinalysis, ECG, blood glucose.",
    agent: "DifferentialDiagnosisAgent v3.2.0",
    confidence: 0.82, confRange: "0.71–0.90",
    time: "5m ago",
    status: "pending",
    primaryAction: "Accept Workup Plan",
    secondaryActions: ["View Full Differential", "Reject"],
  },
  {
    id: "4",
    severity: "warning",
    title: "AKI Stage 2 Detected",
    subtitle: "Bed 7C · Creatinine 1.1 → 2.4 mg/dL in 36h · KDIGO Stage 2",
    body: "Stage 2 AKI detected. Concurrent nephrotoxic medications: NSAIDs + aminoglycoside. Nephrology notification sent.",
    agent: "AcuteKidneyInjuryAgent v2.0.4",
    confidence: 0.91, confRange: "0.85–0.96",
    time: "12m ago",
    status: "acknowledged",
    primaryAction: "View Nephrology Note",
    secondaryActions: ["Review Meds"],
  },
  {
    id: "5",
    severity: "advisory",
    title: "Discharge Readiness",
    subtitle: "Bed 3A · Clinical criteria met · Social clearance pending",
    body: "Patient meets clinical discharge criteria. Awaiting social work clearance and medication reconciliation sign-off. Predicted discharge: tomorrow AM.",
    agent: "DischargeReadinessAgent v1.8.2",
    confidence: 0.76, confRange: "0.64–0.85",
    time: "18m ago",
    status: "pending",
    primaryAction: "Accept Plan",
    secondaryActions: ["View Discharge Checklist"],
  },
];

const RUNNING_AGENTS = [
  { agent: "Antibiotic Stewardship", elapsed: "14s", progress: 46 },
  { agent: "Preoperative Risk",      elapsed: "3s",  progress: 7  },
  { agent: "Glycemic Control",       elapsed: "1s",  progress: 50 },
];

const COMPLETED_TODAY = [
  { agent: "Discharge Readiness Assessment",  time: "8:14 AM", accepted: true  },
  { agent: "VTE Risk — Caprini: 7 High",      time: "7:55 AM", accepted: true  },
  { agent: "Drug Interaction — Lisinopril",   time: "7:30 AM", accepted: false },
  { agent: "Glycemic Control Review",         time: "6:45 AM", accepted: true  },
];

// ─── Severity config ──────────────────────────────────────────────────────────

const SEV_DOT: Record<AlertSeverity, string> = {
  critical: "oklch(0.55 0.20 25)",
  warning:  "oklch(0.65 0.16 50)",
  advisory: "oklch(0.58 0.00 0)",
  ready:    "oklch(0.55 0.14 145)",
};

const SEV_LABEL: Record<AlertSeverity, string> = {
  critical: "Critical",
  warning:  "Warning",
  advisory: "Advisory",
  ready:    "Ready",
};

// ─── Alert card ───────────────────────────────────────────────────────────────

function AlertCard({ alert, onAct }: { alert: Alert; onAct: (id: string, action: string) => void }) {
  const isDone = alert.status !== "pending";
  const dot    = SEV_DOT[alert.severity];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: isDone ? 0.45 : 1, y: 0 }}
      transition={{ duration: 0.3, ease: EXPO_OUT }}
      className="rounded-2xl border border-border/50 bg-card"
    >
      <div className="px-6 pt-5 pb-4">

        {/* Row 1 — severity + time + confidence */}
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="size-[7px] flex-shrink-0 rounded-full" style={{ background: dot }} />
            <span className="font-sans text-[11px] font-semibold text-foreground/55">
              {SEV_LABEL[alert.severity]}
            </span>
            <span className="font-sans text-[11px] text-muted-foreground/40">·</span>
            <span className="font-sans text-[11px] text-muted-foreground/40">{alert.time}</span>
          </div>
          <span className="font-mono text-[10.5px] text-muted-foreground/40">
            {alert.confidence.toFixed(2)} <span className="opacity-60">[{alert.confRange}]</span>
          </span>
        </div>

        {/* Row 2 — title */}
        <h3 className="font-display text-[15px] font-semibold leading-snug tracking-[-0.015em] text-foreground">
          {alert.title}
        </h3>

        {/* Row 3 — subtitle */}
        <p className="mt-1 font-sans text-[12px] text-muted-foreground/70">
          {alert.subtitle}
        </p>

        {/* Row 4 — body */}
        <p className="mt-3 font-sans text-[13px] leading-relaxed text-foreground/65">
          {alert.body}
        </p>

        {/* Row 5 — agent */}
        <p className="mt-3 font-mono text-[9.5px] text-muted-foreground/35">
          {alert.agent}
        </p>
      </div>

      {/* Actions */}
      {!isDone ? (
        <div className="flex items-center gap-1 border-t border-border/40 px-5 py-3">
          {/* Primary */}
          <motion.button
            onClick={() => onAct(alert.id, alert.primaryAction)}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            transition={POP_SPRING}
            className="rounded-full bg-foreground px-4 py-1.5 font-sans text-[12px] font-semibold text-background"
          >
            {alert.primaryAction}
          </motion.button>

          {/* Secondary — ghost text */}
          {alert.secondaryActions.map((action) => (
            <button
              key={action}
              onClick={() => onAct(alert.id, action)}
              className="rounded-full px-3.5 py-1.5 font-sans text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {action}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-1.5 border-t border-border/30 px-6 py-2.5">
          {alert.status === "accepted"     && <PiThumbsUp   className="size-3 text-muted-foreground/30" />}
          {alert.status === "rejected"     && <PiThumbsDown  className="size-3 text-muted-foreground/30" />}
          {alert.status === "acknowledged" && <PiCheckCircle className="size-3 text-muted-foreground/30" />}
          <span className="font-sans text-[11px] capitalize text-muted-foreground/35">{alert.status}</span>
        </div>
      )}
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PatientInsightsPage() {
  const [alerts, setAlerts] = useState<Alert[]>(INITIAL_ALERTS);

  function handleAct(id: string, action: string) {
    setAlerts((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const isPrimary    = action === a.primaryAction;
        const isReject     = action.toLowerCase().includes("reject");
        const isAcknowledge = action === "Acknowledge";
        const status: AlertStatus = isReject
          ? "rejected"
          : isAcknowledge
            ? "acknowledged"
            : isPrimary
              ? "accepted"
              : a.status;
        return { ...a, status };
      })
    );
  }

  const pending = alerts.filter((a) => a.status === "pending");
  const done    = alerts.filter((a) => a.status !== "pending");

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-8 py-6">
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
          Intelligence & AI
        </p>
        <div className="mt-1 flex items-end justify-between">
          <div>
            <h1 className="font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
              AI Patient Insights
            </h1>
            <p className="mt-1 font-sans text-[12px] text-muted-foreground">
              Clinical intelligence panel · {pending.length} pending review
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-border/50 bg-muted/30 px-3 py-1.5">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full opacity-50"
                    style={{ background: "var(--accent)" }} />
              <span className="relative inline-flex size-2 rounded-full"
                    style={{ background: "var(--accent)" }} />
            </span>
            <span className="font-mono text-[11px] font-medium text-muted-foreground">
              {RUNNING_AGENTS.length} running
            </span>
          </div>
        </div>
      </div>

      {/* ── Body ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 gap-6 overflow-hidden border-t border-border/40 px-8 py-6">

        {/* Main column */}
        <div className="flex flex-1 flex-col overflow-y-auto gap-6 pr-1">

          {/* Pending */}
          <div>
            <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
              Pending Review
            </p>
            <div className="space-y-2.5">
              <AnimatePresence>
                {pending.map((a) => (
                  <AlertCard key={a.id} alert={a} onAct={handleAct} />
                ))}
              </AnimatePresence>
              {pending.length === 0 && (
                <div className="flex items-center gap-3 rounded-2xl border border-border/40 bg-card px-6 py-5">
                  <PiCheckCircle className="size-4 shrink-0 text-muted-foreground/40" />
                  <span className="font-sans text-[13px] text-muted-foreground">
                    Queue clear — all items reviewed
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Reviewed */}
          {done.length > 0 && (
            <div>
              <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                Reviewed
              </p>
              <div className="space-y-2.5">
                {done.map((a) => (
                  <AlertCard key={a.id} alert={a} onAct={handleAct} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="flex w-[264px] flex-shrink-0 flex-col gap-4 overflow-y-auto">

          {/* Running now */}
          <div className="rounded-2xl border border-border/50 bg-card px-5 py-4">
            <p className="mb-4 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
              Running Now
            </p>
            <div className="space-y-4">
              {RUNNING_AGENTS.map(({ agent, elapsed, progress }) => (
                <div key={agent}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <PiCircleNotch className="size-3 shrink-0 animate-spin text-muted-foreground/50" />
                      <span className="font-sans text-[12px] font-medium text-foreground">{agent}</span>
                    </div>
                    <span className="font-mono text-[10px] text-muted-foreground/40">{elapsed}</span>
                  </div>
                  <div className="h-[3px] overflow-hidden rounded-full bg-muted">
                    <motion.div
                      className="h-full rounded-full bg-foreground/40"
                      animate={{ width: `${Math.min(progress + 2, 100)}%` }}
                      transition={{ duration: 4, ease: "linear", repeat: Infinity, repeatType: "mirror" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Completed today */}
          <div className="rounded-2xl border border-border/50 bg-card px-5 py-4">
            <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
              Completed Today
            </p>
            <div className="divide-y divide-border/30">
              {COMPLETED_TODAY.map(({ agent, time, accepted }) => (
                <div key={agent} className="flex items-center gap-3 py-2.5">
                  <span
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ background: accepted ? "oklch(0.55 0.14 145)" : "oklch(0.55 0.20 25)" }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-sans text-[12px] font-medium text-foreground">{agent}</p>
                    <p className="font-mono text-[10px] text-muted-foreground/40">{time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Disclaimer */}
          <p className="px-1 font-sans text-[10.5px] leading-relaxed text-muted-foreground/40">
            All AI outputs are advisory. Physician review required before clinical action. Confidence scores are relative rankings, not probabilities.
          </p>
        </div>
      </div>
    </div>
  );
}
