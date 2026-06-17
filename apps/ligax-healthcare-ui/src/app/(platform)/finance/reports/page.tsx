"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import {
  PiArrowUp, PiArrowDown, PiDownloadSimple, PiFilePdf,
  PiTable, PiChartLine, PiChartBar, PiMoney,
  PiReceipt, PiCurrencyInr, PiPercent, PiBank,
  PiArrowLineUpRight, PiArrowLineDownLeft, PiPrinter,
  PiCalendar,
} from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

// ─── Data ─────────────────────────────────────────────────────────────────────

const PL_MONTHLY = [
  { month: "Nov '25", revenue: 3.18, expenses: 2.12, net: 1.06 },
  { month: "Dec '25", revenue: 3.42, expenses: 2.18, net: 1.24 },
  { month: "Jan '26", revenue: 3.61, expenses: 2.24, net: 1.37 },
  { month: "Feb '26", revenue: 3.38, expenses: 2.19, net: 1.19 },
  { month: "Mar '26", revenue: 3.74, expenses: 2.31, net: 1.43 },
  { month: "Apr '26", revenue: 4.01, expenses: 2.52, net: 1.49 },
  { month: "May '26", revenue: 4.23, expenses: 2.64, net: 1.59 },
];

const CASH_FLOW = [
  { month: "Nov", operating: 0.98, investing: -0.32, financing: 0.12 },
  { month: "Dec", operating: 1.12, investing: -0.18, financing: 0.00 },
  { month: "Jan", operating: 1.24, investing: -0.45, financing: -0.15 },
  { month: "Feb", operating: 1.08, investing: -0.28, financing: 0.00 },
  { month: "Mar", operating: 1.31, investing: -0.38, financing: -0.20 },
  { month: "Apr", operating: 1.38, investing: -0.22, financing: 0.00 },
  { month: "May", operating: 1.49, investing: -0.31, financing: -0.18 },
];

// P&L line items
const PL_REVENUE = [
  { label: "OPD Revenue",       mtd: 820_000,   ytd: 8_840_000  },
  { label: "IPD Revenue",       mtd: 1_480_000,  ytd: 15_620_000 },
  { label: "Lab & Diagnostics", mtd: 490_000,   ytd: 5_140_000  },
  { label: "Pharmacy",          mtd: 380_000,   ytd: 4_020_000  },
  { label: "Radiology",         mtd: 312_000,   ytd: 3_280_000  },
  { label: "Procedures",        mtd: 748_000,   ytd: 7_820_000  },
];

const PL_EXPENSES = [
  { label: "Salaries & Wages",      mtd: 1_318_000, ytd: 13_840_000 },
  { label: "Medical Supplies",      mtd: 528_000,   ytd: 5_540_000  },
  { label: "Utilities",             mtd: 264_000,   ytd: 2_760_000  },
  { label: "Equipment Maintenance", mtd: 128_000,   ytd: 1_340_000  },
  { label: "Housekeeping",          mtd: 96_000,    ytd: 1_010_000  },
  { label: "Depreciation",          mtd: 148_000,   ytd: 1_556_000  },
  { label: "Admin & Misc",          mtd: 156_000,   ytd: 1_640_000  },
];

// Balance sheet
const BS_ASSETS = [
  { label: "Cash & Bank",            amount: 3_049_500 },
  { label: "Accounts Receivable",    amount: 2_410_500 },
  { label: "Insurance Receivable",   amount: 1_840_000 },
  { label: "Inventory",              amount: 540_000   },
  { label: "Fixed Assets (Net)",     amount: 3_900_000 },
  { label: "Other Assets",           amount: 740_000   },
];

const BS_LIABILITIES = [
  { label: "Accounts Payable",       amount: 680_000   },
  { label: "Salary Payable",         amount: 420_000   },
  { label: "Tax Liabilities",        amount: 302_000   },
  { label: "Patient Advance",        amount: 395_000   },
  { label: "Insurance Advance",      amount: 323_000   },
  { label: "Long-Term Loans",        amount: 2_800_000 },
];

const DEPT_CONTRIBUTION = [
  { dept: "Cardiology",    revenue: 982, cost: 580 },
  { dept: "Orthopedics",  revenue: 724, cost: 420 },
  { dept: "Gen. Surgery", revenue: 641, cost: 380 },
  { dept: "Gen. Medicine",revenue: 509, cost: 320 },
  { dept: "Gynecology",   revenue: 381, cost: 210 },
  { dept: "Radiology",    revenue: 312, cost: 148 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const fmtCr = (n: number) =>
  n >= 10_000_000 ? `₹${(n / 10_000_000).toFixed(2)}Cr` :
  n >= 100_000    ? `₹${(n / 100_000).toFixed(2)}L`     :
  n >= 1_000      ? `₹${(n / 1_000).toFixed(0)}K`       : `₹${n}`;

// ─── Sub-components ───────────────────────────────────────────────────────────

function TrendBadge({ delta, positive }: { delta: string; positive: boolean }) {
  return (
    <span className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-bold ${positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
      {positive
        ? <PiArrowUp   className="size-2.5" aria-hidden="true" />
        : <PiArrowDown className="size-2.5" aria-hidden="true" />}
      {delta}
    </span>
  );
}

function KpiCard({ eyebrow, value, sub, delta, positive, icon: Icon, accent }: {
  eyebrow: string; value: string; sub?: string; delta: string; positive: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: React.ComponentType<any>; accent?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/50 bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{eyebrow}</p>
        <Icon className="size-3.5 text-muted-foreground/50" aria-hidden="true" />
      </div>
      <p className="font-mono text-[24px] font-black leading-none tracking-[-0.03em]"
        style={{ color: accent ? "var(--accent)" : "var(--foreground)" }}>
        {value}
      </p>
      {sub && <p className="font-sans text-[9.5px] text-muted-foreground">{sub}</p>}
      <div className="flex items-center gap-1.5">
        <TrendBadge delta={delta} positive={positive} />
        <span className="font-sans text-[9px] text-muted-foreground">vs last month</span>
      </div>
    </div>
  );
}

function ChartTooltip({ active, payload, label }: {
  active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 text-[11px] shadow-lg">
      <p className="mb-1 font-sans font-semibold text-foreground">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <span className="font-sans text-muted-foreground">{p.name}</span>
          <span className="font-mono font-bold" style={{ color: p.color }}>
            ₹{p.value.toFixed(2)}Cr
          </span>
        </div>
      ))}
    </div>
  );
}

function CfTooltip({ active, payload, label }: {
  active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 text-[11px] shadow-lg">
      <p className="mb-1 font-sans font-semibold text-foreground">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <span className="font-sans text-muted-foreground">{p.name}</span>
          <span className="font-mono font-bold" style={{ color: p.color }}>
            ₹{p.value.toFixed(2)}Cr
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Report tile ──────────────────────────────────────────────────────────────

function ReportTile({ icon: Icon, title, sub, onDownload }: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: React.ComponentType<any>;
  title: string; sub: string;
  onDownload?: () => void;
}) {
  return (
    <motion.div
      whileHover={{ y: -2 }} transition={SPRING_HOVER}
      className="flex cursor-pointer flex-col gap-3 rounded-xl border border-border/50 bg-card p-4 transition-colors hover:border-border"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
        <Icon className="size-4 text-foreground/60" aria-hidden="true" />
      </span>
      <div className="flex-1">
        <p className="font-display text-[12.5px] font-black leading-tight tracking-[-0.02em] text-foreground">{title}</p>
        <p className="mt-0.5 font-sans text-[9.5px] text-muted-foreground">{sub}</p>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={onDownload} aria-label={`Download ${title} as PDF`}
          className="flex items-center gap-1 rounded-md border border-border/60 bg-muted px-2 py-1 font-sans text-[9.5px] font-semibold text-foreground/60 transition-colors hover:text-foreground">
          <PiFilePdf className="size-3" aria-hidden="true" /> PDF
        </button>
        <button aria-label={`Export ${title} as Excel`}
          className="flex items-center gap-1 rounded-md border border-border/60 bg-muted px-2 py-1 font-sans text-[9.5px] font-semibold text-foreground/60 transition-colors hover:text-foreground">
          <PiTable className="size-3" aria-hidden="true" /> Excel
        </button>
      </div>
    </motion.div>
  );
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

type ReportTab = "pl" | "balance-sheet" | "cash-flow" | "dept";

const TABS: { key: ReportTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "pl",            label: "P&L Statement",     icon: PiChartLine  },
  { key: "balance-sheet", label: "Balance Sheet",     icon: PiBank       },
  { key: "cash-flow",     label: "Cash Flow",         icon: PiMoney      },
  { key: "dept",          label: "Dept. Contribution",icon: PiChartBar   },
];

const PERIODS = ["MTD", "QTD", "YTD", "FY 2025-26"] as const;

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FinancialReportsPage() {
  const [period, setPeriod] = useState<typeof PERIODS[number]>("MTD");
  const [tab,    setTab]    = useState<ReportTab>("pl");

  const totalRevenue  = PL_REVENUE.reduce((s, r)  => s + r.mtd, 0);
  const totalExpenses = PL_EXPENSES.reduce((s, e) => s + e.mtd, 0);
  const netIncome     = totalRevenue - totalExpenses;
  const opMargin      = Math.round((netIncome / totalRevenue) * 100);

  const totalAssets      = BS_ASSETS.reduce((s, a) => s + a.amount, 0);
  const totalLiabilities = BS_LIABILITIES.reduce((s, l) => s + l.amount, 0);
  const netEquity        = totalAssets - totalLiabilities;

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Finance › Financial Reports
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            Financial Reports
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            LigaX Healthcare Pvt. Ltd. · FY 2025-26 · Accrual Basis
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-full border border-border/50 bg-card p-0.5">
            {PERIODS.map((p) => (
              <button key={p} onClick={() => setPeriod(p)} aria-pressed={period === p}
                className={`rounded-full px-3 py-1 font-sans text-[11px] font-semibold transition-colors ${period === p ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>
                {p}
              </button>
            ))}
          </div>
          <button aria-label="Print report"
            className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiPrinter className="size-3.5" aria-hidden="true" /> Print
          </button>
          <button aria-label="Export all reports"
            className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard eyebrow="Gross Revenue" value={fmtCr(totalRevenue)}  delta="+11.4%" positive icon={PiCurrencyInr} accent />
        <KpiCard eyebrow="Total Expenses"value={fmtCr(totalExpenses)} delta="+4.9%"  positive={false} icon={PiReceipt} />
        <KpiCard eyebrow="Net Income"    value={fmtCr(netIncome)}     delta="+18.2%" positive icon={PiArrowLineUpRight} />
        <KpiCard eyebrow="Op. Margin"    value={`${opMargin}%`}       sub="Industry: >25%" delta="+2.1pp" positive icon={PiPercent} />
      </div>

      {/* ── Quick-download report tiles ── */}
      <div>
        <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
          Standard Reports
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {[
            { icon: PiChartLine,          title: "P&L Statement",      sub: "Income & expenses detail"    },
            { icon: PiBank,               title: "Balance Sheet",      sub: "Assets, liabilities, equity" },
            { icon: PiMoney,              title: "Cash Flow",          sub: "Operating / investing"       },
            { icon: PiChartBar,           title: "Dept. Contribution", sub: "Revenue by department"       },
            { icon: PiReceipt,            title: "AR Aging Report",    sub: "Overdue receivables"         },
            { icon: PiCalendar,           title: "Budget vs Actual",   sub: "Variance analysis"           },
          ].map((r) => (
            <ReportTile key={r.title} icon={r.icon} title={r.title} sub={r.sub} />
          ))}
        </div>
      </div>

      {/* ── P&L trend chart ── */}
      <div className="rounded-xl border border-border/50 bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Revenue Trend</p>
            <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Revenue · Expenses · Net Income — 7 Months</p>
          </div>
          <div className="flex items-center gap-4">
            {[
              { label: "Revenue",  color: "var(--accent)" },
              { label: "Expenses", color: "var(--foreground)", opacity: "0.3" },
              { label: "Net",      color: "oklch(0.55 0.17 148)" },
            ].map(({ label, color, opacity }) => (
              <span key={label} className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
                <span className="h-2 w-2 rounded-full" style={{ background: color, opacity: opacity ?? "1" }} />
                {label}
              </span>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={130}>
          <AreaChart data={PL_MONTHLY} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="gradRev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"   stopColor="var(--accent)"           stopOpacity={0.15} />
                <stop offset="100%" stopColor="var(--accent)"           stopOpacity={0}    />
              </linearGradient>
              <linearGradient id="gradNet" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"   stopColor="oklch(0.55 0.17 148)"   stopOpacity={0.12} />
                <stop offset="100%" stopColor="oklch(0.55 0.17 148)"   stopOpacity={0}    />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
            <XAxis dataKey="month" tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${v}Cr`} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border)", strokeWidth: 1 }} />
            <Area type="monotone" dataKey="revenue"  name="Revenue"  stroke="var(--accent)"           strokeWidth={2} fill="url(#gradRev)" dot={false} />
            <Area type="monotone" dataKey="expenses" name="Expenses" stroke="var(--foreground)"        strokeWidth={1.5} strokeOpacity={0.3} fill="none" dot={false} />
            <Area type="monotone" dataKey="net"       name="Net"     stroke="oklch(0.55 0.17 148)"    strokeWidth={2} fill="url(#gradNet)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ── Detailed report tabs ── */}
      <div>
        {/* Tab bar */}
        <div className="mb-4 flex items-center gap-0.5 self-start rounded-full border border-border/50 bg-card p-0.5">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button key={key} onClick={() => setTab(key)} aria-pressed={active}
                className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-sans text-[11px] font-semibold transition-colors ${active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={tab}
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}>

            {/* ── P&L STATEMENT ── */}
            {tab === "pl" && (
              <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
                <div className="flex items-center justify-between border-b border-border/40 px-5 py-3.5">
                  <div>
                    <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
                      Statement of Operations
                    </p>
                    <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Profit & Loss — {period}</p>
                  </div>
                  <button aria-label="Download P&L" className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted px-3 py-1.5 font-sans text-[11px] font-semibold text-foreground/60 transition-colors hover:text-foreground">
                    <PiFilePdf className="size-3.5" aria-hidden="true" /> PDF
                  </button>
                </div>

                {/* Revenue section */}
                <div>
                  <div className="border-b border-border/30 bg-muted/20 px-5 py-2.5">
                    <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Revenue</p>
                  </div>
                  {PL_REVENUE.map((r, i) => (
                    <div key={r.label} className={`flex items-center border-b border-border/25 last:border-0 px-5 py-2.5 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                      <p className="flex-1 font-sans text-[11px] text-foreground/80">{r.label}</p>
                      <div className="flex items-center gap-8">
                        <span className="w-24 text-right font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtINR(r.mtd)}</span>
                        <span className="w-24 text-right font-mono text-[10.5px] tabular-nums text-muted-foreground">{fmtCr(r.ytd)}</span>
                      </div>
                    </div>
                  ))}
                  {/* Revenue total */}
                  <div className="flex items-center border-b border-border/40 bg-muted/10 px-5 py-2.5">
                    <p className="flex-1 font-sans text-[11px] font-bold text-foreground">Total Revenue</p>
                    <div className="flex items-center gap-8">
                      <span className="w-24 text-right font-mono text-[13px] font-black tabular-nums" style={{ color: "var(--accent)" }}>{fmtINR(totalRevenue)}</span>
                      <span className="w-24 text-right font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtCr(PL_REVENUE.reduce((s, r) => s + r.ytd, 0))}</span>
                    </div>
                  </div>
                </div>

                {/* Expenses section */}
                <div>
                  <div className="border-b border-border/30 bg-muted/20 px-5 py-2.5">
                    <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Operating Expenses</p>
                  </div>
                  {PL_EXPENSES.map((e, i) => (
                    <div key={e.label} className={`flex items-center border-b border-border/25 last:border-0 px-5 py-2.5 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                      <p className="flex-1 font-sans text-[11px] text-foreground/80">{e.label}</p>
                      <div className="flex items-center gap-8">
                        <span className="w-24 text-right font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtINR(e.mtd)}</span>
                        <span className="w-24 text-right font-mono text-[10.5px] tabular-nums text-muted-foreground">{fmtCr(e.ytd)}</span>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center border-b border-border/40 bg-muted/10 px-5 py-2.5">
                    <p className="flex-1 font-sans text-[11px] font-bold text-foreground">Total Expenses</p>
                    <div className="flex items-center gap-8">
                      <span className="w-24 text-right font-mono text-[13px] font-black tabular-nums text-foreground">{fmtINR(totalExpenses)}</span>
                      <span className="w-24 text-right font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtCr(PL_EXPENSES.reduce((s, e) => s + e.ytd, 0))}</span>
                    </div>
                  </div>
                </div>

                {/* Net income */}
                <div className="flex items-center justify-between bg-foreground/5 px-5 py-4">
                  <div>
                    <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Net Income</p>
                    <p className="mt-1 font-display text-[22px] font-black leading-none tracking-[-0.03em]" style={{ color: "var(--accent)" }}>
                      {fmtINR(netIncome)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-sans text-[9px] text-muted-foreground">Operating Margin</p>
                    <p className="font-mono text-[22px] font-black tabular-nums text-foreground">{opMargin}%</p>
                  </div>
                </div>

                {/* Column headers footer */}
                <div className="flex items-center justify-end gap-8 border-t border-border/40 px-5 py-2">
                  <span className="w-24 text-right font-sans text-[8.5px] font-bold uppercase tracking-[0.15em] text-foreground/30">{period}</span>
                  <span className="w-24 text-right font-sans text-[8.5px] font-bold uppercase tracking-[0.15em] text-foreground/30">YTD</span>
                </div>
              </div>
            )}

            {/* ── BALANCE SHEET ── */}
            {tab === "balance-sheet" && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Assets */}
                <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
                  <div className="border-b border-border/40 px-5 py-3.5">
                    <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Assets</p>
                    <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">{fmtCr(totalAssets)}</p>
                  </div>
                  {BS_ASSETS.map((a, i) => (
                    <div key={a.label} className={`flex items-center justify-between border-b border-border/25 last:border-0 px-5 py-3 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                      <div className="flex items-center gap-2">
                        <PiArrowLineUpRight className="size-3 text-emerald-600/50" aria-hidden="true" />
                        <span className="font-sans text-[11px] text-foreground/80">{a.label}</span>
                      </div>
                      <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtINR(a.amount)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
                    <span className="font-sans text-[11px] font-bold text-foreground">Total Assets</span>
                    <span className="font-mono text-[13px] font-black tabular-nums" style={{ color: "var(--accent)" }}>{fmtINR(totalAssets)}</span>
                  </div>
                </div>

                {/* Liabilities + Equity */}
                <div className="flex flex-col gap-4">
                  <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
                    <div className="border-b border-border/40 px-5 py-3.5">
                      <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Liabilities</p>
                      <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">{fmtCr(totalLiabilities)}</p>
                    </div>
                    {BS_LIABILITIES.map((l, i) => (
                      <div key={l.label} className={`flex items-center justify-between border-b border-border/25 last:border-0 px-5 py-3 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                        <div className="flex items-center gap-2">
                          <PiArrowLineDownLeft className="size-3 text-rose-500/50" aria-hidden="true" />
                          <span className="font-sans text-[11px] text-foreground/80">{l.label}</span>
                        </div>
                        <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtINR(l.amount)}</span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
                      <span className="font-sans text-[11px] font-bold text-foreground">Total Liabilities</span>
                      <span className="font-mono text-[13px] font-black tabular-nums text-foreground">{fmtINR(totalLiabilities)}</span>
                    </div>
                  </div>

                  {/* Equity card */}
                  <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
                    <div className="border-b border-border/40 bg-foreground/5 px-5 py-3.5">
                      <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Equity</p>
                    </div>
                    {[
                      { label: "Capital Account",   amount: 5_000_000 },
                      { label: "Retained Earnings", amount: 2_560_000 },
                    ].map((e, i) => (
                      <div key={e.label} className={`flex items-center justify-between border-b border-border/25 last:border-0 px-5 py-3 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                        <span className="font-sans text-[11px] text-foreground/80">{e.label}</span>
                        <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtINR(e.amount)}</span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
                      <span className="font-sans text-[11px] font-bold text-foreground">Net Equity</span>
                      <span className="font-mono text-[13px] font-black tabular-nums" style={{ color: "var(--accent)" }}>{fmtINR(netEquity)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── CASH FLOW ── */}
            {tab === "cash-flow" && (
              <div className="flex flex-col gap-4">
                {/* Cash flow chart */}
                <div className="rounded-xl border border-border/50 bg-card p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Cash Flow</p>
                      <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Operating · Investing · Financing — 7 Months</p>
                    </div>
                    <div className="flex items-center gap-4">
                      {[
                        { label: "Operating", color: "var(--accent)" },
                        { label: "Investing",  color: "var(--foreground)", o: "0.35" },
                        { label: "Financing",  color: "oklch(0.52 0.17 255)" },
                      ].map(({ label, color, o }) => (
                        <span key={label} className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
                          <span className="h-2 w-2 rounded-full" style={{ background: color, opacity: o ?? "1" }} />
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={140}>
                    <BarChart data={CASH_FLOW} margin={{ top: 0, right: 4, left: -20, bottom: 0 }} barGap={3} barCategoryGap="28%">
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                      <XAxis dataKey="month" tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${v}Cr`} />
                      <Tooltip content={<CfTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                      <Bar dataKey="operating" name="Operating" radius={[4, 4, 0, 0]} fill="var(--accent)"             fillOpacity={0.85} />
                      <Bar dataKey="investing"  name="Investing" radius={[4, 4, 0, 0]} fill="var(--foreground)"         fillOpacity={0.3}  />
                      <Bar dataKey="financing"  name="Financing" radius={[4, 4, 0, 0]} fill="oklch(0.52 0.17 255)"      fillOpacity={0.6}  />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Cash flow statement */}
                <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
                  <div className="border-b border-border/40 px-5 py-3.5">
                    <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Cash Flow Statement</p>
                    <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Direct Method — {period}</p>
                  </div>
                  {[
                    { section: "Operating Activities", items: [
                      { label: "Collections from patients & insurers", amount:  4_230_000 },
                      { label: "Payments to vendors & suppliers",      amount: -1_820_000 },
                      { label: "Salaries & staff payments",            amount: -1_318_000 },
                      { label: "GST paid",                             amount:  -100_200  },
                      { label: "Other operating payments",             amount:  -480_000  },
                    ]},
                    { section: "Investing Activities", items: [
                      { label: "Equipment purchase",                   amount:  -310_000  },
                      { label: "Interest received",                    amount:    48_000  },
                    ]},
                    { section: "Financing Activities", items: [
                      { label: "Loan repayment",                       amount:  -180_000  },
                      { label: "Working capital line drawdown",         amount:    0       },
                    ]},
                  ].map(({ section, items }) => {
                    const sectionTotal = items.reduce((s, i) => s + i.amount, 0);
                    return (
                      <div key={section}>
                        <div className="border-b border-border/30 bg-muted/20 px-5 py-2">
                          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{section}</p>
                        </div>
                        {items.map((item, i) => (
                          <div key={item.label} className={`flex items-center justify-between border-b border-border/25 last:border-0 px-5 py-2.5 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                            <span className="font-sans text-[11px] text-foreground/80">{item.label}</span>
                            <span className={`font-mono text-[11px] font-bold tabular-nums ${item.amount < 0 ? "text-destructive" : "text-foreground"}`}>
                              {item.amount >= 0 ? fmtINR(item.amount) : `(${fmtINR(Math.abs(item.amount))})`}
                            </span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between border-b border-border/40 bg-muted/10 px-5 py-2">
                          <span className="font-sans text-[10.5px] font-bold text-foreground">Net {section.split(" ")[0]} Cash</span>
                          <span className={`font-mono text-[12px] font-black tabular-nums ${sectionTotal < 0 ? "text-destructive" : ""}`}
                            style={sectionTotal > 0 ? { color: "var(--accent)" } : {}}>
                            {sectionTotal >= 0 ? fmtINR(sectionTotal) : `(${fmtINR(Math.abs(sectionTotal))})`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  <div className="flex items-center justify-between bg-foreground/5 px-5 py-4">
                    <div>
                      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Net Cash Position</p>
                      <p className="mt-1 font-mono text-[22px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
                        {fmtINR(2_070_000)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-sans text-[9px] text-muted-foreground">Opening Balance</p>
                      <p className="font-mono text-[13px] font-bold tabular-nums text-foreground">{fmtINR(979_500)}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── DEPT CONTRIBUTION ── */}
            {tab === "dept" && (
              <div className="flex flex-col gap-4">
                <div className="rounded-xl border border-border/50 bg-card p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Contribution Analysis</p>
                      <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Revenue vs Cost by Department — {period}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
                        <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent)" }} /> Revenue
                      </span>
                      <span className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
                        <span className="h-2 w-2 rounded-full bg-foreground/25" /> Cost
                      </span>
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={DEPT_CONTRIBUTION} margin={{ top: 0, right: 4, left: -16, bottom: 0 }} barGap={3} barCategoryGap="22%">
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                      <XAxis dataKey="dept" tick={{ fontFamily: "var(--font-mono)", fontSize: 8.5, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${v}K`} />
                      <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                        content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          const rev  = payload.find((p) => p.dataKey === "revenue")?.value as number ?? 0;
                          const cost = payload.find((p) => p.dataKey === "cost")?.value as number ?? 0;
                          const margin = Math.round(((rev - cost) / rev) * 100);
                          return (
                            <div className="rounded-lg border border-border/60 bg-card px-3 py-2 text-[11px] shadow-lg">
                              <p className="mb-1 font-sans font-semibold text-foreground">{label}</p>
                              <div className="flex justify-between gap-4"><span className="text-muted-foreground">Revenue</span><span className="font-mono font-bold" style={{ color: "var(--accent)" }}>₹{rev}K</span></div>
                              <div className="flex justify-between gap-4"><span className="text-muted-foreground">Cost</span><span className="font-mono font-bold text-foreground/60">₹{cost}K</span></div>
                              <div className="mt-1 flex justify-between gap-4 border-t border-border/30 pt-1"><span className="font-semibold text-foreground">Margin</span><span className="font-mono font-bold text-emerald-600">{margin}%</span></div>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="revenue" name="Revenue" radius={[4, 4, 0, 0]}>
                        {DEPT_CONTRIBUTION.map((_, i) => (
                          <Cell key={i} fill="var(--accent)" fillOpacity={0.8 - i * 0.04} />
                        ))}
                      </Bar>
                      <Bar dataKey="cost"    name="Cost"    radius={[4, 4, 0, 0]} fill="var(--foreground)" fillOpacity={0.2} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Department table */}
                <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
                  <div className="border-b border-border/40 px-5 py-3.5">
                    <p className="font-display text-[13px] font-bold text-foreground">Departmental P&L — {period}</p>
                  </div>
                  <table className="w-full text-left" aria-label="Departmental contribution">
                    <thead>
                      <tr className="border-b border-border/40">
                        {["Department", "Revenue", "Direct Cost", "Gross Profit", "Margin %"].map((h) => (
                          <th key={h} scope="col" className="px-5 py-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {DEPT_CONTRIBUTION.map(({ dept, revenue, cost }, i) => {
                        const profit = revenue - cost;
                        const margin = Math.round((profit / revenue) * 100);
                        return (
                          <tr key={dept} className={`border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                            <td className="px-5 py-3">
                              <span className="font-sans text-[11.5px] font-semibold text-foreground">{dept}</span>
                            </td>
                            <td className="px-5 py-3">
                              <span className="font-mono text-[11px] font-bold tabular-nums" style={{ color: "var(--accent)" }}>₹{revenue}K</span>
                            </td>
                            <td className="px-5 py-3">
                              <span className="font-mono text-[11px] tabular-nums text-foreground/70">₹{cost}K</span>
                            </td>
                            <td className="px-5 py-3">
                              <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">₹{profit}K</span>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                                  <div className="h-full rounded-full" style={{ width: `${margin}%`, background: "var(--accent)" }} />
                                </div>
                                <span className={`font-mono text-[10.5px] font-bold tabular-nums ${margin >= 35 ? "text-emerald-600 dark:text-emerald-400" : "text-foreground"}`}>
                                  {margin}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
                    <span className="font-sans text-[10px] text-muted-foreground">
                      Combined revenue: <span className="font-mono font-bold text-foreground">
                        ₹{DEPT_CONTRIBUTION.reduce((s, d) => s + d.revenue, 0)}K
                      </span>
                    </span>
                    <button aria-label="Export department data" className="flex items-center gap-1 font-sans text-[10px] font-semibold text-foreground/50 hover:text-foreground">
                      <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export CSV
                    </button>
                  </div>
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
