"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiDownloadSimple,
  PiArrowsClockwise, PiUser, PiPhone, PiEnvelope, PiBuildings,
  PiCalendar, PiCurrencyInr, PiClock, PiNote, PiArrowRight,
  PiChatCircle, PiCheckCircle, PiInfo,
} from "react-icons/pi";
import { SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type LeadStage  = "new" | "qualified" | "proposal" | "won" | "lost";
type LeadSource = "Referral" | "Website" | "Walk-in" | "Campaign" | "Partner";

interface Activity {
  type:    "call" | "email" | "note" | "stage";
  content: string;
  at:      string;
  by:      string;
}

interface Lead {
  id:         string;
  name:       string;
  company:    string;
  phone:      string;
  email:      string;
  stage:      LeadStage;
  value:      number;
  source:     LeadSource;
  assignedTo: string;
  lastActivity: string;
  created:    string;
  notes:      string;
  activity:   Activity[];
}

type SortKey = "value" | "created" | "name";
type StageFilter = "all" | LeadStage;

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_LEADS: Lead[] = [
  {
    id: "LID-0081", name: "Arjun Mehta", company: "Meenakshi Hospital", phone: "9876543210",
    email: "arjun@meenakshi.in", stage: "won", value: 480000, source: "Referral",
    assignedTo: "Preethi K", lastActivity: "22 May · 09:12", created: "10 May 2026",
    notes: "Finalised annual diagnostics tie-up. PO received.",
    activity: [
      { type: "stage",  content: "Stage moved to Won",              at: "22 May · 09:12", by: "Preethi K"  },
      { type: "call",   content: "Closure call — pricing confirmed", at: "20 May · 14:30", by: "Preethi K"  },
      { type: "email",  content: "Sent final proposal PDF",          at: "18 May · 10:00", by: "System"      },
      { type: "note",   content: "Key contact: Dr. R. Mehta, CMO",   at: "15 May · 11:00", by: "Preethi K"  },
    ],
  },
  {
    id: "LID-0080", name: "Sunita Rao", company: "Apollo Diagnostics", phone: "9123456789",
    email: "sunita@apollo.in", stage: "proposal", value: 320000, source: "Partner",
    assignedTo: "Rajan M", lastActivity: "21 May · 15:00", created: "12 May 2026",
    notes: "Awaiting procurement approval. Follow up 25 May.",
    activity: [
      { type: "email",  content: "Proposal sent",                    at: "21 May · 15:00", by: "Rajan M"    },
      { type: "call",   content: "Demo walkthrough completed",        at: "18 May · 11:00", by: "Rajan M"    },
    ],
  },
  {
    id: "LID-0079", name: "Karthik Subramanian", company: "Manipal Wellness", phone: "8765432109",
    email: "karthik@manipal.in", stage: "qualified", value: 210000, source: "Website",
    assignedTo: "Preethi K", lastActivity: "20 May · 10:45", created: "08 May 2026",
    notes: "Interested in OPD billing module. Needs pricing.",
    activity: [
      { type: "call",   content: "Discovery call — good fit",        at: "20 May · 10:45", by: "Preethi K"  },
      { type: "note",   content: "500-bed hospital, 3 branches",     at: "08 May · 09:00", by: "Preethi K"  },
    ],
  },
  {
    id: "LID-0078", name: "Priya Nair", company: "Fortis Diagnostics", phone: "9988776655",
    email: "priya@fortis.in", stage: "new", value: 150000, source: "Campaign",
    assignedTo: "Arun S", lastActivity: "19 May · 08:30", created: "19 May 2026",
    notes: "Responded to email campaign. Initial interest only.",
    activity: [
      { type: "email",  content: "Welcome email sent",               at: "19 May · 08:30", by: "System"     },
    ],
  },
  {
    id: "LID-0077", name: "Ravi Shankar", company: "Dr. Reddy's Clinic", phone: "8899001122",
    email: "ravi@drreddy.in", stage: "lost", value: 90000, source: "Walk-in",
    assignedTo: "Arun S", lastActivity: "18 May · 16:00", created: "05 May 2026",
    notes: "Chose competitor — price sensitivity. Revisit in Q3.",
    activity: [
      { type: "stage",  content: "Marked lost — went with competitor", at: "18 May · 16:00", by: "Arun S"   },
    ],
  },
  {
    id: "LID-0076", name: "Deepa Krishnan", company: "LifeCare Hospitals", phone: "9765432100",
    email: "deepa@lifecare.in", stage: "proposal", value: 540000, source: "Referral",
    assignedTo: "Rajan M", lastActivity: "17 May · 12:00", created: "02 May 2026",
    notes: "High-value account. Board presentation scheduled.",
    activity: [
      { type: "note",   content: "Board meeting 28 May — need deck", at: "17 May · 12:00", by: "Rajan M"   },
      { type: "call",   content: "Spoke with CFO — budget approved",  at: "14 May · 09:30", by: "Rajan M"   },
    ],
  },
  {
    id: "LID-0075", name: "Anand Swaminathan", company: "Kovai Medical Centre", phone: "9345678901",
    email: "anand@kovai.in", stage: "qualified", value: 175000, source: "Partner",
    assignedTo: "Preethi K", lastActivity: "15 May · 14:00", created: "28 Apr 2026",
    notes: "Wants LIS integration. Evaluating 2 vendors.",
    activity: [
      { type: "call",   content: "Technical requirements call",       at: "15 May · 14:00", by: "Preethi K" },
    ],
  },
  {
    id: "LID-0074", name: "Meera Pillai", company: "Lotus Eye Care", phone: "9234567890",
    email: "meera@lotus.in", stage: "won", value: 260000, source: "Website",
    assignedTo: "Arun S", lastActivity: "14 May · 11:00", created: "25 Apr 2026",
    notes: "Signed MSA. Implementation starts June.",
    activity: [
      { type: "stage",  content: "Stage moved to Won — MSA signed",  at: "14 May · 11:00", by: "Arun S"    },
    ],
  },
  {
    id: "LID-0073", name: "Suresh Babu", company: "Sri Ramachandra Hospital", phone: "9001234567",
    email: "suresh@srmc.in", stage: "new", value: 800000, source: "Referral",
    assignedTo: "Rajan M", lastActivity: "13 May · 09:00", created: "13 May 2026",
    notes: "Enterprise lead — SRMC group, 6 hospitals.",
    activity: [
      { type: "note",   content: "Referred by Dr. Balaji",            at: "13 May · 09:00", by: "Rajan M"   },
    ],
  },
  {
    id: "LID-0072", name: "Nalini Venkatesh", company: "Rainbow Children's", phone: "9876001234",
    email: "nalini@rainbow.in", stage: "qualified", value: 330000, source: "Campaign",
    assignedTo: "Preethi K", lastActivity: "12 May · 16:30", created: "10 May 2026",
    notes: "Paediatric specialty EMR requirements discussed.",
    activity: [
      { type: "call",   content: "Needs assessment call — positive",  at: "12 May · 16:30", by: "Preethi K" },
    ],
  },
];

const ACTIVITY_ICON: Record<Activity["type"], React.ComponentType<{ className?: string }>> = {
  call:  PiPhone,
  email: PiEnvelope,
  note:  PiNote,
  stage: PiArrowRight,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtINR(n: number): string {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000)   return `₹${(n / 1000).toFixed(0)}K`;
  return `₹${n}`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TrendBadge({ value, positive }: { value: string; positive: boolean }) {
  return (
    <span className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-bold ${
      positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
    }`}>
      {positive ? <PiArrowUp className="size-2.5" aria-hidden="true" /> : <PiArrowDown className="size-2.5" aria-hidden="true" />}
      {value}
    </span>
  );
}

function KpiCard({ eyebrow, value, unit, delta, positive, accent }: {
  eyebrow: string; value: string | number; unit?: string;
  delta?: string; positive?: boolean; accent?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border/50 bg-card p-4">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{eyebrow}</p>
      <div className="flex items-baseline gap-1">
        <span className="font-mono text-[24px] font-black leading-none tracking-[-0.03em]"
          style={{ color: accent ? "var(--accent)" : "var(--foreground)" }}>
          {value}
        </span>
        {unit && <span className="font-sans text-[10px] text-muted-foreground">{unit}</span>}
      </div>
      {delta !== undefined && positive !== undefined && (
        <TrendBadge value={delta} positive={positive} />
      )}
    </div>
  );
}

function StagePill({ stage }: { stage: LeadStage }) {
  const MAP: Record<LeadStage, { label: string; cls: string }> = {
    new:       { label: "New",       cls: "bg-muted text-foreground/55" },
    qualified: { label: "Qualified", cls: "bg-amber-500/10 text-amber-600" },
    proposal:  { label: "Proposal",  cls: "bg-amber-500 text-white" },
    won:       { label: "Won",       cls: "bg-emerald-600 text-white" },
    lost:      { label: "Lost",      cls: "bg-destructive/10 text-destructive" },
  };
  const { label, cls } = MAP[stage];
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${cls}`}>
      {label}
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LeadsRegisterPage() {
  const [search,      setSearch]      = useState("");
  const [stageFilter, setStageFilter] = useState<StageFilter>("all");
  const [sortKey,     setSortKey]     = useState<SortKey>("created");
  const [selected,    setSelected]    = useState<Lead | null>(null);
  const [newStage,    setNewStage]    = useState<LeadStage | "">("");
  const [stageSaved,  setStageSaved]  = useState(false);
  const [leads,       setLeads]       = useState<Lead[]>(MOCK_LEADS);

  const filtered = leads
    .filter((l) => stageFilter === "all" || l.stage === stageFilter)
    .filter((l) => {
      const q = search.toLowerCase();
      return q === "" || l.name.toLowerCase().includes(q) || l.company.toLowerCase().includes(q) || l.id.includes(q);
    })
    .sort((a, b) => {
      if (sortKey === "value")   return b.value - a.value;
      if (sortKey === "name")    return a.name.localeCompare(b.name);
      return 0; // created — keep original order
    });

  const newCount      = leads.filter((l) => l.stage === "new").length;
  const qualCount     = leads.filter((l) => l.stage === "qualified").length;
  const proposalCount = leads.filter((l) => l.stage === "proposal").length;
  const avgDeal       = Math.round(leads.reduce((s, l) => s + l.value, 0) / leads.length);

  function handleStageUpdate() {
    if (!selected || !newStage) return;
    const updated = leads.map((l) => l.id === selected.id ? { ...l, stage: newStage as LeadStage } : l);
    setLeads(updated);
    setSelected((prev) => prev ? { ...prev, stage: newStage as LeadStage } : prev);
    setStageSaved(true);
    setTimeout(() => setStageSaved(false), 1800);
  }

  const STAGE_TABS: { key: StageFilter; label: string }[] = [
    { key: "all",       label: "All"       },
    { key: "new",       label: "New"       },
    { key: "qualified", label: "Qualified" },
    { key: "proposal",  label: "Proposal"  },
    { key: "won",       label: "Won"       },
    { key: "lost",      label: "Lost"      },
  ];

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            CRM › Leads
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            Leads Register
          </h1>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button aria-label="Export leads register"
            className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard eyebrow="New Leads"       value={newCount}     delta="+2 today" positive />
        <KpiCard eyebrow="Qualified"       value={qualCount}    delta="+1 this week" positive />
        <KpiCard eyebrow="Proposals Sent"  value={proposalCount} />
        <KpiCard eyebrow="Avg Deal Size"   value={fmtINR(avgDeal)} delta="+8% vs last month" positive accent />
      </div>

      {/* ── Main 2-col grid ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

        {/* ── LEFT: Lead detail panel — 2/5 ── */}
        <div className="lg:col-span-2 rounded-xl border border-border/50 bg-card p-5">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Lead Details</p>
          <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">
            {selected ? selected.name : "Select a Lead"}
          </p>

          <AnimatePresence mode="wait">
            {!selected ? (
              <motion.div key="empty"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="mt-8 flex flex-col items-center gap-3 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                  <PiUser className="size-7 text-muted-foreground/50" aria-hidden="true" />
                </span>
                <p className="font-sans text-[12px] text-muted-foreground">
                  Click any row in the table to view full lead details and update the stage.
                </p>
              </motion.div>
            ) : (
              <motion.div key={selected.id}
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }} transition={POP_SPRING}
                className="mt-4 flex flex-col gap-4">

                {/* Stage pill + value */}
                <div className="flex items-center justify-between">
                  <StagePill stage={selected.stage} />
                  <span className="font-mono text-[16px] font-black tabular-nums"
                    style={{ color: "var(--accent)" }}>
                    {fmtINR(selected.value)}
                  </span>
                </div>

                {/* Contact info */}
                <div className="divide-y divide-border/40 rounded-xl border border-border/50 bg-card">
                  {[
                    { icon: PiBuildings, label: "Company",    val: selected.company },
                    { icon: PiPhone,     label: "Phone",      val: selected.phone   },
                    { icon: PiEnvelope,  label: "Email",      val: selected.email   },
                    { icon: PiUser,      label: "Assigned",   val: selected.assignedTo },
                    { icon: PiCalendar,  label: "Created",    val: selected.created },
                    { icon: PiClock,     label: "Last Act.",  val: selected.lastActivity },
                  ].map(({ icon: Icon, label, val }) => (
                    <div key={label} className="flex items-center gap-3 px-4 py-2.5">
                      <Icon className="size-3.5 shrink-0 text-muted-foreground/50" aria-hidden="true" />
                      <span className="w-14 font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/35">{label}</span>
                      <span className="truncate font-sans text-[11px] text-foreground">{val}</span>
                    </div>
                  ))}
                </div>

                {/* Notes */}
                <div className="rounded-xl border border-border/40 bg-muted/30 px-4 py-3">
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <PiNote className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">Notes</p>
                  </div>
                  <p className="font-sans text-[11px] leading-relaxed text-foreground">{selected.notes}</p>
                </div>

                {/* Activity timeline */}
                <div>
                  <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Activity Timeline</p>
                  <div className="flex flex-col gap-0">
                    {selected.activity.map((a, i) => {
                      const Icon = ACTIVITY_ICON[a.type];
                      return (
                        <div key={i} className="flex gap-3 pb-3 last:pb-0">
                          <div className="flex flex-col items-center">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted">
                              <Icon className="size-3 text-muted-foreground" aria-hidden="true" />
                            </span>
                            {i < selected.activity.length - 1 && (
                              <span className="mt-1 h-full w-px bg-border/40" />
                            )}
                          </div>
                          <div className="min-w-0 pb-1">
                            <p className="font-sans text-[11px] text-foreground">{a.content}</p>
                            <p className="font-mono text-[9px] text-muted-foreground">{a.at} · {a.by}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Stage update */}
                <div className="rounded-xl border border-border/50 bg-muted/20 p-3">
                  <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">Update Stage</p>
                  <div className="flex gap-2">
                    <select value={newStage}
                      onChange={(e) => setNewStage(e.target.value as LeadStage)}
                      aria-label="Select new stage"
                      className="flex-1 rounded-lg border border-border/60 bg-card px-3 font-sans text-[11px] text-foreground focus:outline-none h-9">
                      <option value="">Select stage…</option>
                      {(["new", "qualified", "proposal", "won", "lost"] as LeadStage[]).map((s) => (
                        <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                      ))}
                    </select>
                    <motion.button onClick={handleStageUpdate}
                      disabled={!newStage}
                      whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={SPRING_HOVER}
                      aria-label="Apply stage update"
                      className="rounded-xl px-4 py-2 font-sans text-[11px] font-bold text-white disabled:opacity-30 transition-opacity"
                      style={{ background: "var(--accent)" }}>
                      {stageSaved ? <PiCheckCircle className="size-4" aria-hidden="true" /> : "Apply"}
                    </motion.button>
                  </div>
                  {stageSaved && (
                    <p className="mt-1.5 font-sans text-[10px] text-emerald-600 dark:text-emerald-400">
                      Stage updated successfully.
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── RIGHT: Leads table — 3/5 ── */}
        <div className="lg:col-span-3 overflow-hidden rounded-xl border border-border/50 bg-card">
          <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
            <div>
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Records</p>
              <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">All Leads</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <PiMagnifyingGlass className="absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input type="search" placeholder="Search…" value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search leads"
                  className="h-7 w-32 rounded-lg border border-border/60 bg-muted pl-7 pr-3 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none" />
              </div>
              {/* Sort */}
              <select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)}
                aria-label="Sort leads"
                className="h-7 rounded-lg border border-border/60 bg-muted px-2 font-sans text-[10px] text-foreground focus:outline-none">
                <option value="created">Date</option>
                <option value="value">Value</option>
                <option value="name">Name</option>
              </select>
              <button aria-label="Refresh"
                className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                <PiArrowsClockwise className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Stage filter tabs */}
          <div className="flex items-center gap-1 overflow-x-auto border-b border-border/40 px-5 py-2">
            {STAGE_TABS.map(({ key, label }) => (
              <button key={key} onClick={() => setStageFilter(key)}
                aria-pressed={stageFilter === key}
                className={`whitespace-nowrap rounded-full px-3 py-1 font-sans text-[10px] font-semibold transition-colors ${
                  stageFilter === key
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}>
                {label}
              </button>
            ))}
          </div>

          {/* Table header */}
          <div className="grid grid-cols-[60px_1fr_90px_70px_80px_80px_72px] gap-1.5 border-b border-border/30 px-4 py-2">
            {["#", "Name / Company", "Stage", "Value", "Source", "Assigned", "Activity"].map((h) => (
              <p key={h} className="font-sans text-[8.5px] font-bold uppercase tracking-[0.12em] text-foreground/30">{h}</p>
            ))}
          </div>

          <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 420px)" }}>
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-12 text-center">
                <PiInfo className="size-6 text-muted-foreground/40" aria-hidden="true" />
                <p className="font-sans text-[11px] text-muted-foreground">No leads match the current filter.</p>
              </div>
            ) : filtered.map((l, i) => (
              <motion.button key={l.id}
                initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => { setSelected(l); setNewStage(""); setStageSaved(false); }}
                aria-label={`Select lead ${l.name}`}
                className={`grid w-full grid-cols-[60px_1fr_90px_70px_80px_80px_72px] items-center gap-1.5 border-b border-border/25 last:border-0 px-4 py-2.5 text-left transition-colors hover:bg-muted/20 ${
                  selected?.id === l.id ? "bg-muted/30" : i % 2 === 1 ? "bg-muted/10" : ""
                }`}>
                <p className="font-mono text-[9px] font-bold text-foreground/45">{l.id}</p>
                <div className="min-w-0">
                  <p className="truncate font-sans text-[11px] font-semibold text-foreground">{l.name}</p>
                  <p className="truncate font-sans text-[9.5px] text-muted-foreground">{l.company}</p>
                </div>
                <StagePill stage={l.stage} />
                <p className="font-mono text-[10px] font-semibold tabular-nums text-foreground">{fmtINR(l.value)}</p>
                <p className="font-sans text-[9.5px] text-muted-foreground">{l.source}</p>
                <p className="truncate font-sans text-[9.5px] text-muted-foreground">{l.assignedTo}</p>
                <p className="font-mono text-[9px] text-muted-foreground/70">{l.lastActivity.slice(0, 6)}</p>
              </motion.button>
            ))}
          </div>

          <div className="flex items-center justify-between bg-muted/10 px-5 py-2.5 border-t border-border/40">
            <p className="font-sans text-[9px] text-muted-foreground/50">{filtered.length} of {leads.length} leads</p>
            <p className="font-mono text-[10px] font-semibold text-foreground">
              Pipeline: {fmtINR(filtered.reduce((s, l) => s + l.value, 0))}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
