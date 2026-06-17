"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiDownloadSimple,
  PiArrowsClockwise, PiUser, PiPhone, PiBuildings,
  PiCheckCircle, PiPlus, PiInfo, PiStethoscope,
  PiCurrencyInr,
} from "react-icons/pi";
import {
  BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import { SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type CommissionType  = "Fixed" | "Percentage";
type ReferrerStatus  = "Active" | "Inactive" | "Pending";

interface Referrer {
  id:              string;
  name:            string;
  specialty:       string;
  hospital:        string;
  phone:           string;
  commissionType:  CommissionType;
  commissionRate:  number;
  referralsMTD:    number;
  converted:       number;
  revenue:         number;
  commission:      number;
  status:          ReferrerStatus;
  since:           string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_REFERRERS: Referrer[] = [
  { id: "RF-0021", name: "Dr. Rajan Krishnamurthy", specialty: "Cardiology",       hospital: "Apollo Heart Inst.",       phone: "9876543211", commissionType: "Percentage", commissionRate: 8,  referralsMTD: 18, converted: 15, revenue: 540000, commission: 43200,  status: "Active",   since: "Jan 2024" },
  { id: "RF-0020", name: "Dr. Meera Natarajan",      specialty: "Orthopaedics",     hospital: "Sri Ramachandra",          phone: "9123456781", commissionType: "Fixed",      commissionRate: 2500, referralsMTD: 12, converted: 10, revenue: 380000, commission: 30000, status: "Active",   since: "Mar 2023" },
  { id: "RF-0019", name: "Dr. Suresh Balaji",         specialty: "Neurology",       hospital: "Fortis Malar",             phone: "8765432110", commissionType: "Percentage", commissionRate: 7,  referralsMTD: 9,  converted: 7,  revenue: 290000, commission: 20300,  status: "Active",   since: "Aug 2023" },
  { id: "RF-0018", name: "Dr. Priya Anand",           specialty: "Gynaecology",     hospital: "Kovai Medical Centre",     phone: "9988776656", commissionType: "Fixed",      commissionRate: 1800, referralsMTD: 14, converted: 11, revenue: 320000, commission: 25200, status: "Active",   since: "Jun 2022" },
  { id: "RF-0017", name: "Dr. Anand Subramanian",     specialty: "Oncology",        hospital: "Adyar Cancer Inst.",       phone: "8899001134", commissionType: "Percentage", commissionRate: 10, referralsMTD: 6,  converted: 5,  revenue: 480000, commission: 48000,  status: "Active",   since: "Nov 2022" },
  { id: "RF-0016", name: "Dr. Kavitha Srinivasan",    specialty: "Dermatology",     hospital: "Dr. Reddy's Skin Clinic",  phone: "9765432101", commissionType: "Fixed",      commissionRate: 1200, referralsMTD: 22, converted: 19, revenue: 175000, commission: 26400, status: "Active",   since: "Feb 2023" },
  { id: "RF-0015", name: "Dr. Deepak Raghunathan",    specialty: "Urology",         hospital: "Manipal Hospital",         phone: "9345678903", commissionType: "Percentage", commissionRate: 6,  referralsMTD: 4,  converted: 2,  revenue: 95000,  commission: 5700,   status: "Inactive", since: "May 2022" },
  { id: "RF-0014", name: "Dr. Nalini Chandrasekar",   specialty: "Endocrinology",   hospital: "Meenakshi Mission Hosp.", phone: "9234567892", commissionType: "Fixed",      commissionRate: 2000, referralsMTD: 8,  converted: 7,  revenue: 220000, commission: 16000, status: "Active",   since: "Sep 2023" },
];

const SPECIALTIES = [
  "Cardiology", "Orthopaedics", "Neurology", "Gynaecology",
  "Oncology", "Dermatology", "Urology", "Endocrinology", "General Medicine",
];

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

function StatusPill({ status }: { status: ReferrerStatus }) {
  const MAP: Record<ReferrerStatus, { cls: string }> = {
    Active:   { cls: "bg-emerald-600 text-white"          },
    Inactive: { cls: "bg-destructive/10 text-destructive" },
    Pending:  { cls: "bg-amber-500 text-white"            },
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${MAP[status].cls}`}>
      {status}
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
      <p className="font-mono text-[14px] font-black text-foreground">{payload[0].value} patients</p>
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ReferralNetworkPage() {
  const [referrers,  setReferrers]  = useState<Referrer[]>(MOCK_REFERRERS);
  const [search,     setSearch]     = useState("");
  const [submitted,  setSubmitted]  = useState(false);

  const [form, setForm] = useState({
    name: "", specialty: "Cardiology", hospital: "", phone: "",
    commissionType: "Fixed" as CommissionType, rate: "",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    const next: Referrer = {
      id:             `RF-${String(Math.floor(Math.random() * 900 + 100)).padStart(4, "0")}`,
      name:           form.name,
      specialty:      form.specialty,
      hospital:       form.hospital,
      phone:          form.phone,
      commissionType: form.commissionType,
      commissionRate: Number(form.rate) || 0,
      referralsMTD:   0,
      converted:      0,
      revenue:        0,
      commission:     0,
      status:         "Pending",
      since:          "May 2026",
    };
    setReferrers((prev) => [next, ...prev]);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setForm({ name: "", specialty: "Cardiology", hospital: "", phone: "", commissionType: "Fixed", rate: "" });
    }, 2200);
  }

  const filtered = referrers.filter((r) => {
    const q = search.toLowerCase();
    return q === "" || r.name.toLowerCase().includes(q) || r.hospital.toLowerCase().includes(q) || r.specialty.toLowerCase().includes(q);
  });

  const totalReferrers    = referrers.length;
  const referralsMTD      = referrers.reduce((s, r) => s + r.referralsMTD, 0);
  const totalConverted    = referrers.reduce((s, r) => s + r.converted, 0);
  const convRate          = referralsMTD ? Math.round((totalConverted / referralsMTD) * 100) : 0;
  const totalRevenue      = referrers.reduce((s, r) => s + r.revenue, 0);

  // Top 6 referrers by patient count for chart
  const chartData = [...referrers]
    .sort((a, b) => b.referralsMTD - a.referralsMTD)
    .slice(0, 6)
    .map((r) => ({ name: r.name.replace("Dr. ", "").split(" ")[0], value: r.referralsMTD }));

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            CRM › Referral Network
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            Referral Network
          </h1>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button aria-label="Export referral data"
            className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard eyebrow="Total Referrers"      value={totalReferrers} delta="+1 this month" positive />
        <KpiCard eyebrow="Referrals MTD"        value={referralsMTD}   delta="+14% vs last month" positive accent />
        <KpiCard eyebrow="Conversion Rate"      value={`${convRate}%`} delta="+3pp vs target" positive />
        <KpiCard eyebrow="Revenue from Refs"    value={fmtINR(totalRevenue)} delta="+21% vs last month" positive />
      </div>

      {/* ── Main 2-col grid ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

        {/* ── LEFT: Add referrer form — 2/5 ── */}
        <div className="lg:col-span-2 rounded-xl border border-border/50 bg-card p-5">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Network Management</p>
          <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">Add Referrer</p>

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
                <p className="font-display text-[15px] font-black tracking-[-0.02em] text-foreground">Referrer Added</p>
                <p className="font-sans text-[11px] text-muted-foreground">The referrer is now pending activation.</p>
              </motion.div>
            ) : (
              <motion.form key="form" onSubmit={handleSubmit}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="mt-4 flex flex-col gap-3">

                {/* Doctor name */}
                <div>
                  <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Doctor Name</label>
                  <div className="relative">
                    <PiUser className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input type="text" placeholder="Dr. Full name" required
                      value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="Doctor name"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                </div>

                {/* Specialty */}
                <div>
                  <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Specialty</label>
                  <div className="relative">
                    <PiStethoscope className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <select value={form.specialty} onChange={(e) => setForm((f) => ({ ...f, specialty: e.target.value }))}
                      aria-label="Medical specialty"
                      className="h-9 w-full appearance-none rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-sans text-[11px] text-foreground focus:outline-none">
                      {SPECIALTIES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                {/* Hospital */}
                <div>
                  <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Hospital / Clinic</label>
                  <div className="relative">
                    <PiBuildings className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input type="text" placeholder="Hospital name"
                      value={form.hospital} onChange={(e) => setForm((f) => ({ ...f, hospital: e.target.value }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="Hospital or clinic name"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                </div>

                {/* Phone */}
                <div>
                  <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Phone</label>
                  <div className="relative">
                    <PiPhone className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input type="tel" placeholder="10-digit mobile"
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="Phone number"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-mono text-[11px] text-foreground placeholder:font-sans placeholder:text-[10px] placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                </div>

                {/* Commission type */}
                <div>
                  <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Commission Type</p>
                  <div className="flex gap-1.5">
                    {(["Fixed", "Percentage"] as CommissionType[]).map((t) => (
                      <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, commissionType: t }))}
                        aria-pressed={form.commissionType === t}
                        className={`flex-1 rounded-lg border py-1.5 font-sans text-[10px] font-semibold transition-colors ${
                          form.commissionType === t
                            ? "border-transparent text-white"
                            : "border-border/50 bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                        style={form.commissionType === t ? { background: "var(--accent)" } : {}}>
                        {t === "Fixed" ? "Fixed (₹)" : "Percentage (%)"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rate */}
                <div>
                  <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
                    Rate {form.commissionType === "Fixed" ? "(₹ per referral)" : "(% of revenue)"}
                  </label>
                  <div className="relative">
                    <PiCurrencyInr className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input type="number" placeholder={form.commissionType === "Fixed" ? "1500" : "5"}
                      value={form.rate} onChange={(e) => setForm((f) => ({ ...f, rate: e.target.value }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="Commission rate"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-mono text-[11px] text-foreground placeholder:font-sans placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                </div>

                <motion.button type="submit"
                  whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} transition={SPRING_HOVER}
                  aria-label="Add referrer"
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white"
                  style={{ background: "var(--accent)" }}>
                  <PiPlus className="size-4" aria-hidden="true" />
                  Add Referrer
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* ── RIGHT: Chart + Table — 3/5 ── */}
        <div className="lg:col-span-3 flex flex-col gap-4">

          {/* Bar chart */}
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Performance</p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">Top 6 Referrers by Patients MTD</p>
            <div className="mt-4 h-[160px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barSize={28} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} horizontal={false} />
                  <XAxis type="number" tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="name" type="category" tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} width={54} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                  <Bar dataKey="value" radius={[0, 5, 5, 0]}
                    fill="var(--accent)" fillOpacity={0.85} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Referral table */}
          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
              <div>
                <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Directory</p>
                <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">Referrer Register</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <PiMagnifyingGlass className="absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input type="search" placeholder="Search…" value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search referrers"
                    className="h-7 w-36 rounded-lg border border-border/60 bg-muted pl-7 pr-3 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none" />
                </div>
                <button aria-label="Refresh"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  <PiArrowsClockwise className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Table header */}
            <div className="grid grid-cols-[1fr_80px_100px_44px_44px_64px_72px_72px] gap-1.5 border-b border-border/40 px-4 py-2">
              {["Referrer", "Specialty", "Hospital", "MTD", "Conv.", "Revenue", "Commission", "Status"].map((h) => (
                <p key={h} className="font-sans text-[8.5px] font-bold uppercase tracking-[0.12em] text-foreground/30">{h}</p>
              ))}
            </div>

            <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 500px)" }}>
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-12 text-center">
                  <PiInfo className="size-6 text-muted-foreground/40" aria-hidden="true" />
                  <p className="font-sans text-[11px] text-muted-foreground">No referrers found.</p>
                </div>
              ) : filtered.map((r, i) => (
                <motion.div key={r.id}
                  initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={`grid grid-cols-[1fr_80px_100px_44px_44px_64px_72px_72px] items-center gap-1.5 border-b border-border/25 last:border-0 px-4 py-2.5 transition-colors hover:bg-muted/20 ${i % 2 === 1 ? "bg-muted/10" : ""}`}>
                  <div className="min-w-0">
                    <p className="truncate font-sans text-[11px] font-semibold text-foreground">{r.name}</p>
                    <p className="font-mono text-[9px] text-muted-foreground/60">{r.id}</p>
                  </div>
                  <p className="truncate font-sans text-[9.5px] text-muted-foreground">{r.specialty}</p>
                  <p className="truncate font-sans text-[9.5px] text-muted-foreground">{r.hospital.slice(0, 14)}{r.hospital.length > 14 ? "…" : ""}</p>
                  <p className="font-mono text-[11px] font-semibold tabular-nums text-foreground">{r.referralsMTD}</p>
                  <p className="font-mono text-[11px] tabular-nums text-foreground/70">{r.converted}</p>
                  <p className="font-mono text-[10px] font-semibold tabular-nums text-foreground">{fmtINR(r.revenue)}</p>
                  <p className="font-mono text-[10px] tabular-nums" style={{ color: "var(--accent)" }}>{fmtINR(r.commission)}</p>
                  <StatusPill status={r.status} />
                </motion.div>
              ))}
            </div>

            <div className="flex items-center justify-between bg-muted/10 px-5 py-2.5 border-t border-border/40">
              <p className="font-sans text-[9px] text-muted-foreground/50">{filtered.length} referrers</p>
              <p className="font-mono text-[10px] font-semibold text-foreground">
                Commission: {fmtINR(filtered.reduce((s, r) => s + r.commission, 0))}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
