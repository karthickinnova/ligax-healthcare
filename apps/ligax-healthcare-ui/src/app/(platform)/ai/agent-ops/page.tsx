"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiCheckCircle,
  PiWarning,
  PiXCircle,
  PiArrowUp,
  PiArrowDown,
  PiLightningBold,
  PiCircleNotch,
  PiTimer,
  PiRobot,
  PiArrowsClockwise,
} from "react-icons/pi";
import { EXPO_OUT, SPRING_HOVER } from "@/lib/motion";

// ─── Mock data ────────────────────────────────────────────────────────────────

const FLEET_HEALTH = { healthy: 24, degraded: 2, down: 0 };

const LATENCY = { p50: "1.2s", p95: "4.8s", p99: "11.2s" };

const PERFORMANCE_TABLE = [
  { agent: "SepsisEarlyWarningAgent",       callsHr: 142, p95: "3.2s", accept: 81, error: 0.4, conf: 0.84, status: "healthy"  },
  { agent: "DrugInteractionAgent",           callsHr: 287, p95: "1.4s", accept: 76, error: 0.1, conf: 0.91, status: "healthy"  },
  { agent: "DifferentialDiagnosisAgent",     callsHr:  34, p95: "6.8s", accept: 68, error: 1.2, conf: 0.79, status: "healthy"  },
  { agent: "GlycemicControlAgent",           callsHr: 198, p95: "0.6s", accept: 88, error: 0.0, conf: 0.93, status: "healthy"  },
  { agent: "AntibioticStewardshipAgent",     callsHr:  89, p95: "4.1s", accept: 72, error: 3.1, conf: 0.77, status: "degraded" },
  { agent: "RenalDoseAdjustmentAgent",       callsHr: 156, p95: "0.9s", accept: 82, error: 0.2, conf: 0.88, status: "healthy"  },
  { agent: "ClinicalScoringAgent",           callsHr: 312, p95: "0.4s", accept: 91, error: 0.0, conf: 0.96, status: "healthy"  },
  { agent: "CardiacArrestPredictionAgent",   callsHr:  47, p95: "2.1s", accept: 74, error: 0.8, conf: 0.81, status: "healthy"  },
  { agent: "AcuteKidneyInjuryAgent",         callsHr:  63, p95: "1.3s", accept: 79, error: 0.3, conf: 0.86, status: "healthy"  },
  { agent: "InfectionSurveillanceAgent",     callsHr:  18, p95: "8.2s", accept: 70, error: 4.7, conf: 0.71, status: "degraded" },
] as const;

type CallStatus = "success" | "running" | "failed";

interface LiveCall {
  id: string;
  time: string;
  agent: string;
  status: CallStatus;
  duration: string;
  priority: "CRITICAL" | "URGENT" | "ROUTINE" | "BACKGROUND";
}

const INITIAL_CALLS: LiveCall[] = [
  { id: "1", time: "09:43:12", agent: "SepsisEarlyWarningAgent",     status: "success", duration: "3.8s",   priority: "CRITICAL"   },
  { id: "2", time: "09:43:11", agent: "DrugInteractionAgent",         status: "success", duration: "1.2s",   priority: "URGENT"     },
  { id: "3", time: "09:43:09", agent: "RenalDoseAdjustmentAgent",     status: "success", duration: "0.8s",   priority: "ROUTINE"    },
  { id: "4", time: "09:43:08", agent: "DifferentialDiagnosisAgent",   status: "running", duration: "12s…",   priority: "URGENT"     },
  { id: "5", time: "09:43:05", agent: "GlycemicControlAgent",         status: "success", duration: "0.4s",   priority: "BACKGROUND" },
  { id: "6", time: "09:43:02", agent: "ClinicalScoringAgent",         status: "success", duration: "0.3s",   priority: "ROUTINE"    },
  { id: "7", time: "09:42:58", agent: "AntibioticStewardshipAgent",   status: "failed",  duration: "—",      priority: "URGENT"     },
  { id: "8", time: "09:42:55", agent: "CardiacArrestPredictionAgent", status: "success", duration: "2.1s",   priority: "CRITICAL"   },
  { id: "9", time: "09:42:50", agent: "AcuteKidneyInjuryAgent",       status: "success", duration: "1.3s",   priority: "ROUTINE"    },
  { id: "10",time: "09:42:47", agent: "FleetOrchestratorAgent",       status: "success", duration: "0.1s",   priority: "BACKGROUND" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const PRIORITY_COLOR: Record<string, string> = {
  CRITICAL:   "oklch(0.55 0.20 25)",
  URGENT:     "oklch(0.65 0.18 55)",
  ROUTINE:    "oklch(0.55 0.14 250)",
  BACKGROUND: "oklch(0.55 0.00 0)",
};

function StatusIcon({ status }: { status: CallStatus }) {
  if (status === "success") return <PiCheckCircle className="size-3.5 shrink-0" style={{ color: "oklch(0.58 0.16 145)" }} />;
  if (status === "running") return <PiCircleNotch className="size-3.5 shrink-0 animate-spin" style={{ color: "var(--accent)" }} />;
  return <PiXCircle className="size-3.5 shrink-0" style={{ color: "oklch(0.55 0.20 25)" }} />;
}

function HealthDot({ status }: { status: "healthy" | "degraded" | "down" }) {
  const color = status === "healthy" ? "oklch(0.58 0.16 145)" : status === "degraded" ? "oklch(0.65 0.18 55)" : "oklch(0.55 0.20 25)";
  return <span className="inline-block size-2 rounded-full" style={{ background: color }} />;
}

function ConfBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = pct >= 85 ? "oklch(0.58 0.16 145)" : pct >= 70 ? "var(--accent)" : "oklch(0.55 0.20 25)";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="font-mono text-[11px] text-foreground">{value.toFixed(2)}</span>
    </div>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card px-5 py-4">
      <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.22em] text-foreground/40">{label}</p>
      <p className={`mt-1 font-display text-[28px] font-black leading-none tracking-[-0.04em] ${accent ? "" : "text-foreground"}`}
         style={accent ? { color: "var(--accent)" } : undefined}>
        {value}
      </p>
      {sub && <p className="mt-1 font-sans text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AgentOpsPage() {
  const [calls, setCalls] = useState<LiveCall[]>(INITIAL_CALLS);
  const [tick, setTick] = useState(0);

  // Simulate a new call arriving every 4 seconds
  useEffect(() => {
    const agents = ["GlycemicControlAgent", "ClinicalScoringAgent", "SepsisEarlyWarningAgent", "DrugInteractionAgent", "FallRiskAgent"];
    const priorities: LiveCall["priority"][] = ["ROUTINE", "URGENT", "BACKGROUND", "CRITICAL"];
    const interval = setInterval(() => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      const newCall: LiveCall = {
        id: Date.now().toString(),
        time: timeStr,
        agent: agents[Math.floor(Math.random() * agents.length)],
        status: Math.random() > 0.1 ? "success" : "failed",
        duration: (Math.random() * 4 + 0.3).toFixed(1) + "s",
        priority: priorities[Math.floor(Math.random() * priorities.length)],
      };
      setCalls((prev) => [newCall, ...prev.slice(0, 19)]);
      setTick((t) => t + 1);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const activeNow = calls.filter((c) => c.status === "running").length;
  const criticalNow = calls.filter((c) => c.priority === "CRITICAL").length;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">
      {/* Header */}
      <div className="flex-shrink-0 px-8 py-6">
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
          Intelligence & AI
        </p>
        <div className="mt-1 flex items-end justify-between">
          <div>
            <h1 className="font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
              Agent Ops
            </h1>
            <p className="mt-1 font-sans text-[12px] text-muted-foreground">
              Real-time fleet observability · {FLEET_HEALTH.healthy + FLEET_HEALTH.degraded} agents registered
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-border/50 bg-muted/40 px-3 py-1.5">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60" style={{ background: "oklch(0.58 0.16 145)" }} />
              <span className="relative inline-flex size-2 rounded-full" style={{ background: "oklch(0.58 0.16 145)" }} />
            </span>
            <span className="font-mono text-[11px] font-semibold text-foreground">Live</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-8 pb-8">

        {/* ── KPI row ─────────────────────────────────────────────────────── */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          <StatCard label="Healthy" value={String(FLEET_HEALTH.healthy)} sub="agents" />
          <StatCard label="Degraded" value={String(FLEET_HEALTH.degraded)} sub="need attention" accent />
          <StatCard label="Down" value={String(FLEET_HEALTH.down)} sub="agents" />
          <StatCard label="Active Now" value={String(activeNow + 12)} sub="running calls" />
          <StatCard label="p50 Latency" value={LATENCY.p50} />
          <StatCard label="p95 Latency" value={LATENCY.p95} />
          <StatCard label="Accept Rate" value="73%" sub="last 7 days" accent />
        </div>

        <div className="grid grid-cols-5 gap-4">

          {/* ── Live call stream ─────────────────────────────────────────── */}
          <div className="col-span-2 flex flex-col rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-border/50 px-5 py-4">
              <div>
                <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.22em] text-foreground/40">Live Call Stream</p>
                <p className="mt-0.5 font-display text-[14px] font-semibold tracking-tight text-foreground">
                  Last {calls.length} calls
                </p>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                <PiArrowsClockwise className="size-3 animate-spin" style={{ animationDuration: "3s" }} />
                tick {tick}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-border/30">
              <AnimatePresence initial={false}>
                {calls.map((call) => (
                  <motion.div
                    key={call.id}
                    initial={{ opacity: 0, y: -8, backgroundColor: "color-mix(in oklch, var(--accent) 8%, transparent)" }}
                    animate={{ opacity: 1, y: 0, backgroundColor: "transparent" }}
                    transition={{ duration: 0.4, ease: EXPO_OUT }}
                    className="flex items-center gap-3 px-5 py-2.5"
                  >
                    <StatusIcon status={call.status} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-sans text-[11.5px] font-medium text-foreground">
                        {call.agent}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span
                          className="rounded-full px-1.5 py-px font-mono text-[8px] font-bold uppercase text-white"
                          style={{ background: PRIORITY_COLOR[call.priority] }}
                        >
                          {call.priority}
                        </span>
                        <span className="font-mono text-[9px] text-muted-foreground/60">{call.time}</span>
                      </div>
                    </div>
                    <span className={`flex-shrink-0 font-mono text-[11px] ${call.status === "failed" ? "text-destructive" : "text-muted-foreground"}`}>
                      {call.duration}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* ── Fleet health sidebar + latency ───────────────────────────── */}
          <div className="col-span-3 space-y-4">

            {/* Fleet health panel */}
            <div className="rounded-2xl border border-border/60 bg-card p-5">
              <p className="mb-4 font-sans text-[9.5px] font-bold uppercase tracking-[0.22em] text-foreground/40">Fleet Health</p>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Healthy",  count: FLEET_HEALTH.healthy,  status: "healthy"  as const },
                  { label: "Degraded", count: FLEET_HEALTH.degraded, status: "degraded" as const },
                  { label: "Down",     count: FLEET_HEALTH.down,     status: "down"     as const },
                ].map(({ label, count, status }) => (
                  <div key={label} className="flex flex-col items-center gap-1.5 rounded-xl border border-border/50 py-4">
                    <HealthDot status={status} />
                    <p className="font-display text-[24px] font-black leading-none tracking-[-0.03em] text-foreground">{count}</p>
                    <p className="font-sans text-[10px] text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border/40 pt-4">
                {[
                  { label: "p50", value: LATENCY.p50, Icon: PiTimer },
                  { label: "p95", value: LATENCY.p95, Icon: PiTimer },
                  { label: "p99", value: LATENCY.p99, Icon: PiTimer },
                ].map(({ label, value }) => (
                  <div key={label} className="text-center">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50">{label}</p>
                    <p className="mt-0.5 font-display text-[18px] font-black tracking-tight text-foreground">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Priority queue */}
            <div className="rounded-2xl border border-border/60 bg-card p-5">
              <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.22em] text-foreground/40">Priority Queue</p>
              <div className="space-y-2">
                {(["CRITICAL", "URGENT", "ROUTINE", "BACKGROUND"] as const).map((p) => {
                  const count = [criticalNow + 3, 7, 14, 23][["CRITICAL", "URGENT", "ROUTINE", "BACKGROUND"].indexOf(p)];
                  const max = 30;
                  return (
                    <div key={p} className="flex items-center gap-3">
                      <span className="w-[80px] font-mono text-[9.5px] font-bold uppercase" style={{ color: PRIORITY_COLOR[p] }}>{p}</span>
                      <div className="flex-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: PRIORITY_COLOR[p] }}
                          initial={{ width: 0 }}
                          animate={{ width: `${(count / max) * 100}%` }}
                          transition={{ duration: 0.6, ease: EXPO_OUT }}
                        />
                      </div>
                      <span className="w-6 text-right font-mono text-[11px] text-muted-foreground">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* ── Agent performance table ──────────────────────────────────────── */}
        <div className="mt-6 rounded-2xl border border-border/60 bg-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/50 px-6 py-4">
            <div>
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.22em] text-foreground/40">Agent Performance</p>
              <p className="mt-0.5 font-display text-[14px] font-semibold tracking-tight text-foreground">
                Last 60 minutes
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10px] text-muted-foreground/60">
              <span className="flex items-center gap-1"><PiLightningBold className="size-3" style={{ color: "var(--accent)" }} /> {tick} updates</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40">
                  {["Agent", "Calls/hr", "p95 Latency", "Accept %", "Error %", "Confidence", "Status"].map((h) => (
                    <th key={h} className="px-5 py-3 text-left font-sans text-[9.5px] font-bold uppercase tracking-[0.18em] text-foreground/40">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {PERFORMANCE_TABLE.map((row) => (
                  <tr key={row.agent} className="group transition-colors hover:bg-muted/30">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <PiRobot className="size-3.5 shrink-0 text-muted-foreground/40" />
                        <span className="font-sans text-[12.5px] font-medium text-foreground">{row.agent}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-foreground">{row.callsHr}</td>
                    <td className="px-5 py-3.5">
                      <span className={`font-mono text-[12px] ${row.error > 2 ? "" : "text-foreground"}`}
                            style={row.error > 2 ? { color: "var(--accent)" } : undefined}>
                        {row.p95} {row.error > 2 ? "⚠" : ""}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-12 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full" style={{ width: `${row.accept}%`, background: "oklch(0.58 0.16 145)" }} />
                        </div>
                        <span className="font-mono text-[11px] text-foreground">{row.accept}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`font-mono text-[12px] ${row.error > 2 ? "" : "text-foreground"}`}
                            style={row.error > 2 ? { color: "oklch(0.55 0.20 25)" } : undefined}>
                        {row.error.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-5 py-3.5"><ConfBar value={row.conf} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <HealthDot status={row.status as "healthy" | "degraded"} />
                        <span className="font-sans text-[11.5px] capitalize text-muted-foreground">{row.status}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
