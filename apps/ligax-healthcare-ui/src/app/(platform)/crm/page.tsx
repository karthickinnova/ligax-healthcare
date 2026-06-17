"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiArrowUp, PiArrowDown, PiCheckCircle, PiMagnifyingGlass,
  PiPlus, PiDownloadSimple, PiArrowsClockwise, PiBuildings,
  PiUser, PiPhone, PiEnvelope, PiTrendUp, PiTrash,
} from "react-icons/pi";
import {
  BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import { SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type LeadStage  = "new" | "qualified" | "proposal" | "won" | "lost";
type LeadSource = "Referral" | "Website" | "Walk-in" | "Campaign" | "Partner";
type Priority   = "High" | "Medium" | "Low";
type Period     = "Today" | "MTD" | "QTD";

interface Lead {
  id:       string;
  name:     string;
  company:  string;
  contact:  string;
  email:    string;
  stage:    LeadStage;
  value:    number;
  source:   LeadSource;
  priority: Priority;
  created:  string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_LEADS: Lead[] = [
  { id: "LID-0081", name: "Arjun Mehta",         company: "Meenakshi Hospital",      contact: "9876543210", email: "arjun@meenakshi.in",    stage: "won",       value: 480000, source: "Referral", priority: "High",   created: "22 May 2026" },
  { id: "LID-0080", name: "Sunita Rao",           company: "Apollo Diagnostics",      contact: "9123456789", email: "sunita@apollo.in",      stage: "proposal",  value: 320000, source: "Partner",  priority: "High",   created: "21 May 2026" },
  { id: "LID-0079", name: "Karthik Subramanian",  company: "Manipal Wellness",        contact: "8765432109", email: "karthik@manipal.in",    stage: "qualified", value: 210000, source: "Website",  priority: "Medium", created: "20 May 2026" },
  { id: "LID-0078", name: "Priya Nair",           company: "Fortis Diagnostics",      contact: "9988776655", email: "priya@fortis.in",       stage: "new",       value: 150000, source: "Campaign", priority: "Low",    created: "19 May 2026" },
  { id: "LID-0077", name: "Ravi Shankar",         company: "Dr. Reddy's Clinic",      contact: "8899001122", email: "ravi@drreddy.in",       stage: "lost",      value: 90000,  source: "Walk-in",  priority: "Low",    created: "18 May 2026" },
  { id: "LID-0076", name: "Deepa Krishnan",       company: "LifeCare Hospitals",      contact: "9765432100", email: "deepa@lifecare.in",     stage: "proposal",  value: 540000, source: "Referral", priority: "High",   created: "17 May 2026" },
  { id: "LID-0075", name: "Anand Swaminathan",    company: "Kovai Medical Centre",    contact: "9345678901", email: "anand@kovai.in",        stage: "qualified", value: 175000, source: "Partner",  priority: "Medium", created: "15 May 2026" },
  { id: "LID-0074", name: "Meera Pillai",         company: "Lotus Eye Care",          contact: "9234567890", email: "meera@lotus.in",        stage: "won",       value: 260000, source: "Website",  priority: "Medium", created: "14 May 2026" },
];

const PIPELINE_CHART = [
  { month: "Dec", value: 18.4 },
  { month: "Jan", value: 22.1 },
  { month: "Feb", value: 19.8 },
  { month: "Mar", value: 28.5 },
  { month: "Apr", value: 31.2 },
  { month: "May", value: 22.5 },
];

const SOURCES: LeadSource[] = ["Referral", "Website", "Walk-in", "Campaign", "Partner"];
const PRIORITIES: Priority[] = ["High", "Medium", "Low"];
const STAGES: LeadStage[]   = ["new", "qualified", "proposal", "won", "lost"];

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
        <span
          className="font-mono text-[24px] font-black leading-none tracking-[-0.03em]"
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

function SourceChip({ source }: { source: LeadSource }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border/50 bg-muted px-2 py-0.5 font-sans text-[9px] font-semibold text-foreground/55">
      {source}
    </span>
  );
}

const CustomTooltip = ({ active, payload, label }: {
  active?: boolean; payload?: { value: number }[]; label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border/50 bg-card px-3 py-2 shadow-sm">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{label}</p>
      <p className="font-mono text-[14px] font-black text-foreground">₹{payload[0].value}L</p>
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CRMPipelinePage() {
  const [period,   setPeriod]   = useState<Period>("MTD");
  const [leads,    setLeads]    = useState<Lead[]>(MOCK_LEADS);
  const [search,   setSearch]   = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: "", company: "", contact: "", email: "",
    stage: "new" as LeadStage, source: "Referral" as LeadSource,
    priority: "Medium" as Priority, value: "",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.company.trim()) return;
    const next: Lead = {
      id:       `LID-${String(Math.floor(Math.random() * 900 + 100)).padStart(4, "0")}`,
      name:     form.name,
      company:  form.company,
      contact:  form.contact,
      email:    form.email,
      stage:    form.stage,
      source:   form.source,
      priority: form.priority,
      value:    Number(form.value) || 0,
      created:  "22 May 2026",
    };
    setLeads((prev) => [next, ...prev]);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setForm({ name: "", company: "", contact: "", email: "", stage: "new", source: "Referral", priority: "Medium", value: "" });
    }, 2200);
  }

  const filtered = leads.filter((l) => {
    const q = search.toLowerCase();
    return q === "" || l.name.toLowerCase().includes(q) || l.company.toLowerCase().includes(q) || l.id.includes(q);
  });

  const totalLeads     = leads.length;
  const pipelineValue  = leads.reduce((s, l) => s + l.value, 0);
  const wonMTD         = leads.filter((l) => l.stage === "won").length;
  const convRate       = Math.round((leads.filter((l) => l.stage === "won").length / leads.length) * 100);

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            CRM › Pipeline
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            CRM Pipeline
          </h1>
        </div>
        <div className="mt-1 flex items-center gap-2">
          {/* Period switcher */}
          <div className="rounded-full border border-border/50 bg-card p-0.5">
            {(["Today", "MTD", "QTD"] as Period[]).map((p) => (
              <button key={p} onClick={() => setPeriod(p)}
                aria-pressed={period === p}
                className={`rounded-full px-3 py-1 font-sans text-[11px] font-semibold transition-colors ${
                  period === p ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                }`}>
                {p}
              </button>
            ))}
          </div>
          <button aria-label="Export leads"
            className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard eyebrow="Total Leads"      value={totalLeads}  delta="+3 this week" positive />
        <KpiCard eyebrow="Pipeline Value"   value={fmtINR(pipelineValue)} delta="+12% vs last month" positive accent />
        <KpiCard eyebrow="Won MTD"          value={wonMTD}      delta="+1 today" positive />
        <KpiCard eyebrow="Conversion Rate"  value={`${convRate}%`} delta="-2pp vs target" positive={false} />
      </div>

      {/* ── Main 2-col grid ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

        {/* ── LEFT: New Lead form — 2/5 ── */}
        <div className="lg:col-span-2 rounded-xl border border-border/50 bg-card p-5">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Lead Management</p>
          <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">New Lead</p>

          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div key="success"
                initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }} transition={POP_SPRING}
                className="mt-5 flex flex-col items-center gap-3 py-6 text-center">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 380, damping: 20 }}
                  className="flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{ background: "var(--accent)" }}>
                  <PiCheckCircle className="size-7 text-white" aria-hidden="true" />
                </motion.div>
                <p className="font-display text-[15px] font-black tracking-[-0.02em] text-foreground">Lead Created</p>
                <p className="font-sans text-[11px] text-muted-foreground">The lead has been added to the pipeline.</p>
              </motion.div>
            ) : (
              <motion.form key="form" onSubmit={handleSubmit}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="mt-4 flex flex-col gap-3">

                {/* Name */}
                <div>
                  <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
                    Contact Name
                  </label>
                  <div className="relative">
                    <PiUser className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input type="text" placeholder="Full name" required
                      value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="Contact name"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                </div>

                {/* Company */}
                <div>
                  <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
                    Company / Hospital
                  </label>
                  <div className="relative">
                    <PiBuildings className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input type="text" placeholder="Organisation name" required
                      value={form.company} onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="Company name"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                </div>

                {/* Contact + Email */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Phone</label>
                    <div className="relative">
                      <PiPhone className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <input type="tel" placeholder="10-digit"
                        value={form.contact} onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
                        onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                        onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                        aria-label="Phone number"
                        className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-2 font-mono text-[11px] text-foreground placeholder:font-sans placeholder:text-[10px] placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Value (₹)</label>
                    <input type="number" placeholder="0"
                      value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="Lead value in rupees"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted px-3 font-mono text-[11px] text-foreground placeholder:font-sans placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Email</label>
                  <div className="relative">
                    <PiEnvelope className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input type="email" placeholder="email@company.com"
                      value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="Email address"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                </div>

                {/* Stage + Source */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Stage</label>
                    <select value={form.stage} onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value as LeadStage }))}
                      aria-label="Lead stage"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted px-3 font-sans text-[11px] text-foreground focus:outline-none">
                      {STAGES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Source</label>
                    <select value={form.source} onChange={(e) => setForm((f) => ({ ...f, source: e.target.value as LeadSource }))}
                      aria-label="Lead source"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted px-3 font-sans text-[11px] text-foreground focus:outline-none">
                      {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                {/* Priority */}
                <div>
                  <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Priority</p>
                  <div className="flex gap-1.5">
                    {PRIORITIES.map((p) => (
                      <button key={p} type="button" onClick={() => setForm((f) => ({ ...f, priority: p }))}
                        aria-pressed={form.priority === p}
                        className={`flex-1 rounded-lg border py-1.5 font-sans text-[10px] font-semibold transition-colors ${
                          form.priority === p
                            ? "border-transparent text-white"
                            : "border-border/50 bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                        style={form.priority === p
                          ? { background: p === "High" ? "var(--destructive)" : p === "Medium" ? "var(--accent)" : "var(--muted-foreground)" }
                          : {}}>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <motion.button type="submit"
                  whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} transition={SPRING_HOVER}
                  aria-label="Create lead"
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white"
                  style={{ background: "var(--accent)" }}>
                  <PiPlus className="size-4" aria-hidden="true" />
                  Create Lead
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* ── RIGHT: Chart + Table — 3/5 ── */}
        <div className="lg:col-span-3 flex flex-col gap-4">

          {/* Bar chart */}
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Pipeline Trend</p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">Monthly Pipeline Value</p>
            <div className="mt-4 h-[160px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={PIPELINE_CHART} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                  <XAxis dataKey="month" tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `₹${v}L`} tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} width={42} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                  <Bar dataKey="value" radius={[5, 5, 0, 0]}
                    fill="var(--accent)" fillOpacity={0.85} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Leads table */}
          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
              <div>
                <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Records</p>
                <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">Leads</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <PiMagnifyingGlass className="absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input type="search" placeholder="Search…" value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search leads"
                    className="h-7 w-36 rounded-lg border border-border/60 bg-muted pl-7 pr-3 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none" />
                </div>
                <button aria-label="Refresh leads"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  <PiArrowsClockwise className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Table header */}
            <div className="grid grid-cols-[72px_1fr_100px_72px_80px_80px] gap-2 border-b border-border/40 px-4 py-2">
              {["ID", "Lead / Company", "Stage", "Value", "Source", "Created"].map((h) => (
                <p key={h} className="font-sans text-[8.5px] font-bold uppercase tracking-[0.12em] text-foreground/30">{h}</p>
              ))}
            </div>

            {filtered.map((l, i) => (
              <motion.div key={l.id}
                initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className={`grid grid-cols-[72px_1fr_100px_72px_80px_80px] items-center gap-2 border-b border-border/25 last:border-0 px-4 py-2.5 transition-colors hover:bg-muted/20 ${i % 2 === 1 ? "bg-muted/10" : ""}`}>
                <p className="font-mono text-[9px] font-bold text-foreground/45">{l.id}</p>
                <div className="min-w-0">
                  <p className="truncate font-sans text-[11px] font-semibold text-foreground">{l.name}</p>
                  <p className="truncate font-sans text-[9.5px] text-muted-foreground">{l.company}</p>
                </div>
                <StagePill stage={l.stage} />
                <p className="font-mono text-[10px] font-semibold tabular-nums text-foreground">{fmtINR(l.value)}</p>
                <SourceChip source={l.source} />
                <p className="font-sans text-[9px] text-muted-foreground">{l.created.slice(0, 6)}</p>
              </motion.div>
            ))}

            <div className="flex items-center justify-between bg-muted/10 px-5 py-2.5 border-t border-border/40">
              <p className="font-sans text-[9px] text-muted-foreground/50">{filtered.length} leads · {period}</p>
              <p className="font-mono text-[10px] font-semibold text-foreground">
                Total: {fmtINR(filtered.reduce((s, l) => s + l.value, 0))}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
