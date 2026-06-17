"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiDownloadSimple,
  PiArrowsClockwise, PiBuildings, PiUser, PiPhone, PiIdentificationCard,
  PiCheckCircle, PiPlus, PiInfo, PiDotsThree,
} from "react-icons/pi";
import { SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type ContractType   = "Cashless" | "Reimbursement" | "Both";
type AccountStatus  = "Active" | "Expired" | "Pending";

interface CorporateAccount {
  id:            string;
  company:       string;
  gstin:         string;
  contact:       string;
  phone:         string;
  contractType:  ContractType;
  creditLimit:   number;
  outstanding:   number;
  patientsMTD:   number;
  tpa:           string;
  status:        AccountStatus;
  since:         string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_ACCOUNTS: CorporateAccount[] = [
  { id: "CA-0041", company: "Tata Consultancy Services",  gstin: "33AABCT1332L1ZR", contact: "Rema Nair",      phone: "9876543201", contractType: "Cashless",       creditLimit: 2500000, outstanding: 480000,  patientsMTD: 34, tpa: "Medi Assist",   status: "Active",  since: "Jan 2024" },
  { id: "CA-0040", company: "Infosys Limited",            gstin: "29AABCI1681G1ZL", contact: "Arun Kiran",     phone: "9123456780", contractType: "Both",           creditLimit: 3000000, outstanding: 720000,  patientsMTD: 51, tpa: "Paramount TPA", status: "Active",  since: "Mar 2023" },
  { id: "CA-0039", company: "HCL Technologies",           gstin: "09AABCH1396M1ZF", contact: "Sundar Raj",     phone: "8765432108", contractType: "Reimbursement",  creditLimit: 1800000, outstanding: 210000,  patientsMTD: 18, tpa: "Star Health",   status: "Active",  since: "Jun 2023" },
  { id: "CA-0038", company: "Wipro Ltd",                  gstin: "29AAACW0017A1ZV", contact: "Priya Menon",    phone: "9988776644", contractType: "Cashless",       creditLimit: 2200000, outstanding: 990000,  patientsMTD: 27, tpa: "Medi Assist",   status: "Active",  since: "Aug 2022" },
  { id: "CA-0037", company: "Cognizant Technology",       gstin: "33AAAC10060E1ZH", contact: "Deepak S",       phone: "8899001133", contractType: "Both",           creditLimit: 1500000, outstanding: 0,       patientsMTD: 0,  tpa: "Vidal Health",  status: "Expired", since: "Nov 2021" },
  { id: "CA-0036", company: "Zoho Corporation",           gstin: "33AABCZ6789A1ZP", contact: "Kavitha R",      phone: "9765432109", contractType: "Cashless",       creditLimit: 800000,  outstanding: 150000,  patientsMTD: 9,  tpa: "Paramount TPA", status: "Active",  since: "Apr 2024" },
  { id: "CA-0035", company: "Freshworks Inc",             gstin: "33AABCF2345G1ZT", contact: "Anand Kumar",    phone: "9345678902", contractType: "Reimbursement",  creditLimit: 600000,  outstanding: 75000,   patientsMTD: 6,  tpa: "Star Health",   status: "Pending", since: "May 2026" },
  { id: "CA-0034", company: "Hexaware Technologies",      gstin: "27AABCH5678K1ZX", contact: "Nalini V",       phone: "9234567891", contractType: "Both",           creditLimit: 1200000, outstanding: 340000,  patientsMTD: 22, tpa: "Medi Assist",   status: "Active",  since: "Feb 2023" },
];

const CONTRACT_TYPES: ContractType[] = ["Cashless", "Reimbursement", "Both"];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtINR(n: number): string {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000)   return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000)     return `₹${(n / 1000).toFixed(0)}K`;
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

function StatusPill({ status }: { status: AccountStatus }) {
  const MAP: Record<AccountStatus, { cls: string }> = {
    Active:  { cls: "bg-emerald-600 text-white"          },
    Expired: { cls: "bg-destructive/10 text-destructive" },
    Pending: { cls: "bg-amber-500 text-white"            },
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${MAP[status].cls}`}>
      {status}
    </span>
  );
}

function TypePill({ type }: { type: ContractType }) {
  const MAP: Record<ContractType, string> = {
    Cashless:      "bg-sky-500/10 text-sky-600",
    Reimbursement: "bg-purple-500/10 text-purple-600",
    Both:          "bg-foreground/10 text-foreground",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${MAP[type]}`}>
      {type}
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CorporateAccountsPage() {
  const [accounts,   setAccounts]  = useState<CorporateAccount[]>(MOCK_ACCOUNTS);
  const [search,     setSearch]    = useState("");
  const [submitted,  setSubmitted] = useState(false);

  const [form, setForm] = useState({
    company: "", gstin: "", contact: "", phone: "",
    contractType: "Cashless" as ContractType,
    creditLimit: "", tpa: "",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.company.trim()) return;
    const next: CorporateAccount = {
      id:           `CA-${String(Math.floor(Math.random() * 900 + 100)).padStart(4, "0")}`,
      company:      form.company,
      gstin:        form.gstin || "—",
      contact:      form.contact,
      phone:        form.phone,
      contractType: form.contractType,
      creditLimit:  Number(form.creditLimit) || 0,
      outstanding:  0,
      patientsMTD:  0,
      tpa:          form.tpa || "—",
      status:       "Pending",
      since:        "May 2026",
    };
    setAccounts((prev) => [next, ...prev]);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setForm({ company: "", gstin: "", contact: "", phone: "", contractType: "Cashless", creditLimit: "", tpa: "" });
    }, 2200);
  }

  const filtered = accounts.filter((a) => {
    const q = search.toLowerCase();
    return q === "" || a.company.toLowerCase().includes(q) || a.id.includes(q) || a.contact.toLowerCase().includes(q);
  });

  const totalAccounts  = accounts.length;
  const activeContracts = accounts.filter((a) => a.status === "Active").length;
  const revenueMTD     = accounts.reduce((s, a) => s + a.outstanding, 0);
  const avgContract    = Math.round(accounts.reduce((s, a) => s + a.creditLimit, 0) / accounts.length);

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            CRM › Corporate Accounts
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            Corporate Accounts
          </h1>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button aria-label="Export accounts"
            className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard eyebrow="Total Accounts"     value={totalAccounts}   delta="+2 this quarter" positive />
        <KpiCard eyebrow="Active Contracts"   value={activeContracts} delta="+1 this month" positive />
        <KpiCard eyebrow="Revenue MTD"        value={fmtINR(revenueMTD)} delta="+9% vs last month" positive accent />
        <KpiCard eyebrow="Avg Contract Value" value={fmtINR(avgContract)} />
      </div>

      {/* ── Main 2-col grid ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

        {/* ── LEFT: Add form — 2/5 ── */}
        <div className="lg:col-span-2 rounded-xl border border-border/50 bg-card p-5">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Account Management</p>
          <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">Add Corporate Account</p>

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
                <p className="font-display text-[15px] font-black tracking-[-0.02em] text-foreground">Account Added</p>
                <p className="font-sans text-[11px] text-muted-foreground">The corporate account is now pending activation.</p>
              </motion.div>
            ) : (
              <motion.form key="form" onSubmit={handleSubmit}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="mt-4 flex flex-col gap-3">

                {/* Company name */}
                <div>
                  <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Company Name</label>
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

                {/* GSTIN */}
                <div>
                  <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">GSTIN</label>
                  <div className="relative">
                    <PiIdentificationCard className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input type="text" placeholder="15-character GSTIN"
                      value={form.gstin}
                      onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value.toUpperCase().slice(0, 15) }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="GSTIN number"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-mono text-[11px] uppercase text-foreground placeholder:font-sans placeholder:text-[10px] placeholder:normal-case placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                </div>

                {/* Contact + Phone */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Contact Person</label>
                    <div className="relative">
                      <PiUser className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <input type="text" placeholder="Full name"
                        value={form.contact} onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
                        onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                        onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                        aria-label="Contact person name"
                        className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-2 font-sans text-[11px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Phone</label>
                    <div className="relative">
                      <PiPhone className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <input type="tel" placeholder="10-digit"
                        value={form.phone}
                        onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
                        onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                        onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                        aria-label="Phone number"
                        className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-2 font-mono text-[11px] text-foreground placeholder:font-sans placeholder:text-[10px] placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                    </div>
                  </div>
                </div>

                {/* Contract type */}
                <div>
                  <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Contract Type</p>
                  <div className="flex gap-1.5">
                    {CONTRACT_TYPES.map((t) => (
                      <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, contractType: t }))}
                        aria-pressed={form.contractType === t}
                        className={`flex-1 rounded-lg border py-1.5 font-sans text-[10px] font-semibold transition-colors ${
                          form.contractType === t
                            ? "border-transparent text-white"
                            : "border-border/50 bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                        style={form.contractType === t ? { background: "var(--accent)" } : {}}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Credit limit + TPA */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Credit Limit (₹)</label>
                    <input type="number" placeholder="0"
                      value={form.creditLimit} onChange={(e) => setForm((f) => ({ ...f, creditLimit: e.target.value }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="Credit limit in rupees"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted px-3 font-mono text-[11px] text-foreground placeholder:font-sans placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                  <div>
                    <label className="mb-1 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">TPA Name</label>
                    <input type="text" placeholder="TPA / Insurer"
                      value={form.tpa} onChange={(e) => setForm((f) => ({ ...f, tpa: e.target.value }))}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                      aria-label="TPA name"
                      className="h-9 w-full rounded-lg border border-border/60 bg-muted px-3 font-sans text-[11px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none transition-colors" />
                  </div>
                </div>

                <motion.button type="submit"
                  whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} transition={SPRING_HOVER}
                  aria-label="Add corporate account"
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white"
                  style={{ background: "var(--accent)" }}>
                  <PiPlus className="size-4" aria-hidden="true" />
                  Add Account
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* ── RIGHT: Accounts table — 3/5 ── */}
        <div className="lg:col-span-3 overflow-hidden rounded-xl border border-border/50 bg-card">
          <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
            <div>
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">B2B Contracts</p>
              <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">Account Register</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <PiMagnifyingGlass className="absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input type="search" placeholder="Search…" value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search accounts"
                  className="h-7 w-36 rounded-lg border border-border/60 bg-muted pl-7 pr-3 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none" />
              </div>
              <button aria-label="Refresh"
                className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                <PiArrowsClockwise className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Table header */}
          <div className="grid grid-cols-[64px_1fr_90px_72px_72px_56px_80px_32px] gap-1.5 border-b border-border/40 px-4 py-2">
            {["Acct #", "Company", "Type", "Credit", "Outstanding", "Pts", "Status", ""].map((h) => (
              <p key={h} className="font-sans text-[8.5px] font-bold uppercase tracking-[0.12em] text-foreground/30">{h}</p>
            ))}
          </div>

          <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 380px)" }}>
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-12 text-center">
                <PiInfo className="size-6 text-muted-foreground/40" aria-hidden="true" />
                <p className="font-sans text-[11px] text-muted-foreground">No accounts found.</p>
              </div>
            ) : filtered.map((a, i) => (
              <motion.div key={a.id}
                initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className={`grid grid-cols-[64px_1fr_90px_72px_72px_56px_80px_32px] items-center gap-1.5 border-b border-border/25 last:border-0 px-4 py-2.5 transition-colors hover:bg-muted/20 ${i % 2 === 1 ? "bg-muted/10" : ""}`}>
                <p className="font-mono text-[9px] font-bold text-foreground/45">{a.id}</p>
                <div className="min-w-0">
                  <p className="truncate font-sans text-[11px] font-semibold text-foreground">{a.company}</p>
                  <p className="truncate font-sans text-[9.5px] text-muted-foreground">{a.tpa}</p>
                </div>
                <TypePill type={a.contractType} />
                <p className="font-mono text-[10px] font-semibold tabular-nums text-foreground">{fmtINR(a.creditLimit)}</p>
                <p className={`font-mono text-[10px] font-semibold tabular-nums ${a.outstanding > a.creditLimit * 0.8 ? "text-rose-500" : "text-foreground"}`}>
                  {fmtINR(a.outstanding)}
                </p>
                <p className="font-mono text-[10px] tabular-nums text-foreground">{a.patientsMTD}</p>
                <StatusPill status={a.status} />
                <button aria-label={`Actions for ${a.company}`}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  <PiDotsThree className="size-4" aria-hidden="true" />
                </button>
              </motion.div>
            ))}
          </div>

          <div className="flex items-center justify-between bg-muted/10 px-5 py-2.5 border-t border-border/40">
            <p className="font-sans text-[9px] text-muted-foreground/50">{filtered.length} accounts</p>
            <p className="font-mono text-[10px] font-semibold text-foreground">
              Total Credit: {fmtINR(filtered.reduce((s, a) => s + a.creditLimit, 0))}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
