"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  PiArrowUp,
  PiArrowDown,
  PiCurrencyDollar,
  PiReceipt,
  PiCreditCard,
  PiShield,
  PiMagnifyingGlass,
  PiPercent,
  PiChartLine,
  PiChartBar,
  PiClock,
  PiBank,
  PiDownloadSimple,
  PiArrowLineUpRight,
  PiArrowLineDownLeft,
  PiWarning,
} from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";
import { AIButton } from "@/components/ui/ai-button";

// ─── Static data ──────────────────────────────────────────────────────────────

const REVENUE_TREND = [
  { month: "May '25", revenue: 3.18, collections: 2.86, expenses: 2.12 },
  { month: "Jun '25", revenue: 3.42, collections: 3.09, expenses: 2.18 },
  { month: "Jul '25", revenue: 3.61, collections: 3.21, expenses: 2.24 },
  { month: "Aug '25", revenue: 3.38, collections: 3.01, expenses: 2.19 },
  { month: "Sep '25", revenue: 3.74, collections: 3.38, expenses: 2.31 },
  { month: "Oct '25", revenue: 3.91, collections: 3.52, expenses: 2.38 },
  { month: "Nov '25", revenue: 3.29, collections: 2.94, expenses: 2.21 },
  { month: "Dec '25", revenue: 3.08, collections: 2.77, expenses: 2.09 },
  { month: "Jan '26", revenue: 3.82, collections: 3.44, expenses: 2.41 },
  { month: "Feb '26", revenue: 4.01, collections: 3.61, expenses: 2.52 },
  { month: "Mar '26", revenue: 4.12, collections: 3.71, expenses: 2.58 },
  { month: "Apr '26", revenue: 4.23, collections: 3.81, expenses: 2.64 },
];

const PAYER_MIX = [
  { payer: "Govt / Ayushman",  amount: 1598, pct: 38 },
  { payer: "Private Insurance", amount: 1218, pct: 29 },
  { payer: "Corporate / TPA",   amount: 757,  pct: 18 },
  { payer: "Self-Pay",          amount: 631,  pct: 15 },
];

const AR_AGING = [
  { bucket: "0–30 d",  amount: 580 },
  { bucket: "31–60 d", amount: 420 },
  { bucket: "61–90 d", amount: 230 },
  { bucket: "90+ d",   amount: 180 },
];

const DEPT_REVENUE = [
  { dept: "Cardiology",    revenue: 982 },
  { dept: "Orthopedics",   revenue: 724 },
  { dept: "Gen. Surgery",  revenue: 641 },
  { dept: "Gen. Medicine", revenue: 509 },
  { dept: "Gynecology",    revenue: 381 },
  { dept: "Radiology",     revenue: 312 },
  { dept: "Pediatrics",    revenue: 287 },
  { dept: "Others",        revenue: 367 },
];

const EXPENSE_BREAKDOWN = [
  { category: "Salary & Wages",   amount: 1318, pct: 50 },
  { category: "Medical Supplies", amount: 528,  pct: 20 },
  { category: "Utilities",        amount: 264,  pct: 10 },
  { category: "Equipment",        amount: 211,  pct: 8  },
  { category: "Others",           amount: 317,  pct: 12 },
];

type InvoiceStatus = "paid" | "pending" | "overdue" | "tpa";

interface Invoice {
  id:      string;
  patient: string;
  mrn:     string;
  dept:    string;
  date:    string;
  amount:  number;
  status:  InvoiceStatus;
  payer:   string;
}

const INVOICES: Invoice[] = [
  { id: "INV-2026-0842", patient: "Arun Sharma",          mrn: "MRN-104231", dept: "Cardiology",    date: "22 May '26", amount: 84500,  status: "paid",    payer: "Star Health"      },
  { id: "INV-2026-0841", patient: "Priya Nair",            mrn: "MRN-104228", dept: "Orthopedics",   date: "21 May '26", amount: 62000,  status: "pending", payer: "Self-Pay"         },
  { id: "INV-2026-0840", patient: "Rajesh Kumar",          mrn: "MRN-104220", dept: "Gen. Surgery",  date: "20 May '26", amount: 38500,  status: "overdue", payer: "Care Health"      },
  { id: "INV-2026-0839", patient: "Deepa Suresh",          mrn: "MRN-104218", dept: "Gynecology",    date: "19 May '26", amount: 29800,  status: "tpa",     payer: "Medi-Assist TPA"  },
  { id: "INV-2026-0838", patient: "Vinod Menon",           mrn: "MRN-104211", dept: "Cardiology",    date: "18 May '26", amount: 124000, status: "paid",    payer: "Aditya Birla"     },
  { id: "INV-2026-0837", patient: "Sathya Narayanan",      mrn: "MRN-104208", dept: "Radiology",     date: "17 May '26", amount: 18500,  status: "paid",    payer: "Govt Scheme"      },
  { id: "INV-2026-0836", patient: "Kavitha Raghunathan",   mrn: "MRN-104204", dept: "Pediatrics",    date: "16 May '26", amount: 22000,  status: "pending", payer: "Self-Pay"         },
  { id: "INV-2026-0835", patient: "Murugesan Pillai",      mrn: "MRN-104198", dept: "Gen. Medicine", date: "15 May '26", amount: 14200,  status: "overdue", payer: "Self-Pay"         },
  { id: "INV-2026-0834", patient: "Archana Balakrishnan",  mrn: "MRN-104195", dept: "Orthopedics",   date: "14 May '26", amount: 96500,  status: "tpa",     payer: "HDFC Ergo"        },
  { id: "INV-2026-0833", patient: "Krishnakumar Iyer",     mrn: "MRN-104190", dept: "Cardiology",    date: "13 May '26", amount: 78000,  status: "paid",    payer: "ICICI Lombard"    },
];

type PaymentMode = "NEFT" | "RTGS" | "UPI" | "Cash" | "Cheque";

interface Payment {
  id:     string;
  type:   "incoming" | "outgoing";
  ref:    string;
  party:  string;
  amount: number;
  date:   string;
  mode:   PaymentMode;
}

const PAYMENTS: Payment[] = [
  { id: "PAY-2026-1148", type: "incoming", ref: "INV-2026-0842", party: "Star Health Insurance",     amount: 84500,  date: "22 May '26", mode: "NEFT"   },
  { id: "PAY-2026-1147", type: "outgoing", ref: "PO-2026-0423",  party: "Medline Surgical Supplies", amount: 48200,  date: "22 May '26", mode: "RTGS"   },
  { id: "PAY-2026-1146", type: "incoming", ref: "INV-2026-0838", party: "Aditya Birla Health Ins.",  amount: 124000, date: "21 May '26", mode: "NEFT"   },
  { id: "PAY-2026-1145", type: "outgoing", ref: "SALARY-MAY-26", party: "Staff Payroll — May '26",  amount: 382000, date: "21 May '26", mode: "RTGS"   },
  { id: "PAY-2026-1144", type: "incoming", ref: "INV-2026-0837", party: "Govt / Ayushman Scheme",   amount: 18500,  date: "21 May '26", mode: "NEFT"   },
  { id: "PAY-2026-1143", type: "outgoing", ref: "UTIL-MAY-26",   party: "Utility Bills — May '26",  amount: 24600,  date: "20 May '26", mode: "Cheque" },
  { id: "PAY-2026-1142", type: "incoming", ref: "INV-2026-0833", party: "ICICI Lombard GIC",         amount: 78000,  date: "20 May '26", mode: "NEFT"   },
  { id: "PAY-2026-1141", type: "outgoing", ref: "PO-2026-0421",  party: "Philips Healthcare Equip",  amount: 95000,  date: "19 May '26", mode: "RTGS"   },
];

const HEALTH_INDICATORS = [
  { label: "Gross Revenue",        value: "$4.23M", sub: "Total billings MTD"         },
  { label: "Net Revenue",          value: "$3.81M", sub: "After adjustments & denials" },
  { label: "Operating Expenses",   value: "$2.64M", sub: "All department costs"        },
  { label: "Operating Income",     value: "$1.17M", sub: "EBITDA before tax"           },
  { label: "Operating Margin",     value: "27.7%",  sub: "Industry benchmark: >25%"   },
  { label: "Cash on Hand",         value: "$2.34M", sub: "Unrestricted liquid cash"    },
  { label: "Days Cash on Hand",    value: "32.4d",  sub: "Operating days covered"      },
  { label: "Bad Debt Rate",        value: "2.8%",   sub: "Uncollectable AR write-off"  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

function fmtINR(n: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

function downloadInvoicesCSV(invoices: Invoice[]): void {
  const cols = ["Invoice #", "Patient", "MRN", "Department", "Date", "Payer", "Amount", "Status"];
  const rows = invoices.map((inv) => [
    inv.id,
    `"${inv.patient}"`,
    inv.mrn,
    inv.dept,
    inv.date,
    `"${inv.payer}"`,
    inv.amount,
    inv.status,
  ]);
  const csv  = [cols.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `ligax-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function generateInvoiceHTML(inv: Invoice): string {
  const totalStr = fmtINR(inv.amount);
  const statusColors: Record<InvoiceStatus, string> = {
    paid:    "background:#059669;color:#fff",
    pending: "background:#f3f4f6;color:#6b7280",
    overdue: "background:#fee2e2;color:#991b1b",
    tpa:     "background:#eff6ff;color:#1d4ed8",
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${inv.id} — LigaX Healthcare</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f5f5f5;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .page{max-width:720px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden}
  .hdr{background:#111;color:#fff;padding:32px 40px;display:flex;justify-content:space-between;align-items:flex-start}
  .logo{font-size:22px;font-weight:900;letter-spacing:-0.03em}
  .logo span{color:#f97316}
  .meta{text-align:right}
  .meta .inv-id{font-family:monospace;font-size:18px;font-weight:700;color:#f97316;letter-spacing:-0.02em}
  .meta .inv-date{font-size:11px;color:rgba(255,255,255,0.45);margin-top:4px;font-family:monospace}
  .body{padding:40px}
  .bill-row{display:flex;gap:32px;margin-bottom:28px;flex-wrap:wrap}
  .bill-block h4{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.18em;color:#aaa;margin-bottom:6px}
  .bill-block p{font-size:13px;font-weight:600;color:#111;line-height:1.5}
  .bill-block .sub{font-size:10px;color:#aaa;font-family:monospace;font-weight:400}
  .badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em}
  hr{border:none;border-top:1px solid #eee;margin:24px 0}
  table{width:100%;border-collapse:collapse}
  thead th{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.15em;color:#aaa;padding-bottom:10px;text-align:left;border-bottom:2px solid #f0f0f0}
  thead th:last-child{text-align:right}
  tbody td{font-size:13px;padding:12px 0;border-bottom:1px solid #f5f5f5;color:#444;vertical-align:top}
  tbody td:last-child{text-align:right;font-family:monospace;font-weight:700;color:#111}
  .totals{display:flex;justify-content:flex-end;margin-top:24px}
  .total-box{background:#111;color:#fff;border-radius:10px;padding:16px 24px;min-width:210px;text-align:right}
  .total-box .lbl{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.18em;color:rgba(255,255,255,0.4)}
  .total-box .amt{font-family:monospace;font-size:26px;font-weight:900;color:#f97316;letter-spacing:-0.02em;margin-top:4px}
  .ftr{background:#fafafa;border-top:1px solid #eee;padding:18px 40px;display:flex;justify-content:space-between;align-items:center}
  .ftr p{font-size:10px;color:#bbb;font-family:monospace}
  @media print{body{background:#fff}.page{border-radius:0;margin:0}}
</style>
</head>
<body>
<div class="page">
  <div class="hdr">
    <div class="logo">LigaX<span>Health</span></div>
    <div class="meta">
      <div class="inv-id">${inv.id}</div>
      <div class="inv-date">${inv.date}</div>
    </div>
  </div>
  <div class="body">
    <div class="bill-row">
      <div class="bill-block">
        <h4>Billed To</h4>
        <p>${inv.patient}</p>
        <p class="sub">${inv.mrn}</p>
      </div>
      <div class="bill-block">
        <h4>Department</h4>
        <p>${inv.dept}</p>
      </div>
      <div class="bill-block">
        <h4>Payer</h4>
        <p>${inv.payer}</p>
      </div>
      <div class="bill-block">
        <h4>Status</h4>
        <span class="badge" style="${statusColors[inv.status]}">${inv.status.toUpperCase()}</span>
      </div>
    </div>
    <hr>
    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th>Date</th>
          <th>Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${inv.dept} — Clinical Services</td>
          <td style="font-family:monospace;font-size:11px;color:#aaa">${inv.date}</td>
          <td>${totalStr}</td>
        </tr>
      </tbody>
    </table>
    <div class="totals">
      <div class="total-box">
        <div class="lbl">Total Amount Due</div>
        <div class="amt">${totalStr}</div>
      </div>
    </div>
  </div>
  <div class="ftr">
    <p>LigaX Healthcare · HIPAA Compliant · ${new Date().toLocaleString("en-IN")}</p>
    <p>${inv.id}</p>
  </div>
</div>
</body>
</html>`;
}

function downloadSingleInvoice(inv: Invoice): void {
  const html = generateInvoiceHTML(inv);
  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `${inv.id}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TrendBadge({ delta, positive }: { delta: string; positive: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-bold ${
        positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
      }`}
    >
      {positive
        ? <PiArrowUp className="size-2.5" aria-hidden="true" />
        : <PiArrowDown className="size-2.5" aria-hidden="true" />
      }
      {delta}
    </span>
  );
}

interface KpiCardProps {
  eyebrow:  string;
  value:    string;
  unit?:    string;
  delta:    string;
  positive: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon:     React.ComponentType<any>;
  accent?:  boolean;
}

function KpiCard({ eyebrow, value, unit, delta, positive, icon: Icon, accent }: KpiCardProps) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border/50 bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
          {eyebrow}
        </p>
        <Icon className="size-3.5 text-muted-foreground/50" aria-hidden="true" />
      </div>

      <div className="flex items-baseline gap-1">
        <span
          className="font-mono text-[24px] font-black leading-none tracking-[-0.03em]"
          style={{ color: accent ? "var(--accent)" : "var(--foreground)" }}
        >
          {value}
        </span>
        {unit && (
          <span className="font-sans text-[10px] font-semibold text-muted-foreground">{unit}</span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <TrendBadge delta={delta} positive={positive} />
        <span className="font-sans text-[9px] text-muted-foreground">vs last month</span>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: InvoiceStatus }) {
  const CONFIG: Record<InvoiceStatus, { label: string; classes: string }> = {
    paid:    { label: "Paid",    classes: "bg-emerald-600 text-white"                                                   },
    pending: { label: "Pending", classes: "text-foreground/55 bg-muted"                                                 },
    overdue: { label: "Overdue", classes: "text-destructive bg-destructive/10"                                          },
    tpa:     { label: "TPA",     classes: "text-foreground/50 bg-muted"                                                 },
  };
  const { label, classes } = CONFIG[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${classes}`}>
      {label}
    </span>
  );
}

function ChartTooltip({
  active, payload, label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?:  string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 text-[11px]">
      <p className="mb-1.5 font-sans font-semibold text-foreground">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <span className="font-sans text-muted-foreground">{p.name}</span>
          <span className="font-mono font-bold" style={{ color: p.color }}>
            ${p.value.toFixed(2)}M
          </span>
        </div>
      ))}
    </div>
  );
}

function SimpleTooltip({
  active, payload, label, prefix = "$", suffix = "K",
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?:  string;
  prefix?: string;
  suffix?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 text-[11px]">
      <p className="font-sans font-semibold text-foreground">{label}</p>
      <p className="font-mono font-bold" style={{ color: "var(--accent)" }}>
        {prefix}{payload[0].value}{suffix}
      </p>
    </div>
  );
}

// ─── Page tabs & periods ─────────────────────────────────────────────────────

const TABS = [
  { label: "Overview",  icon: PiChartLine  },
  { label: "Invoices",  icon: PiReceipt    },
  { label: "Payments",  icon: PiCreditCard },
  { label: "Insurance", icon: PiShield     },
  { label: "Reports",   icon: PiChartBar   },
] as const;

const PERIODS = ["Today", "MTD", "QTD", "YTD"] as const;

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FinanceOverviewPage() {
  const [tab,    setTab]    = useState<string>("Overview");
  const [period, setPeriod] = useState<typeof PERIODS[number]>("MTD");
  const [search, setSearch] = useState("");

  const tabBarRef = useRef<HTMLDivElement>(null);
  const [hoverPill, setHoverPill] = useState({ x: 0, width: 0, visible: false });

  const handleTabHover = (el: HTMLElement) => {
    const bar = tabBarRef.current;
    if (!bar) return;
    const bRect = el.getBoundingClientRect();
    const pRect = bar.getBoundingClientRect();
    setHoverPill({ x: bRect.left - pRect.left, width: bRect.width, visible: true });
  };

  const filteredInvoices = INVOICES.filter(
    (inv) =>
      search === "" ||
      inv.patient.toLowerCase().includes(search.toLowerCase()) ||
      inv.id.toLowerCase().includes(search.toLowerCase()) ||
      inv.dept.toLowerCase().includes(search.toLowerCase()),
  );

  const invoicesByStatus = (s: InvoiceStatus) => INVOICES.filter((i) => i.status === s).length;

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Finance › Overview
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            Revenue Intelligence
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            Billing, collections, and financial performance · LigaX Healthcare
          </p>
        </div>

        <div className="mt-1 flex items-center gap-2">
          <button
            aria-label="Export financial data"
            className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2 font-sans text-[12px] font-semibold text-foreground/70 transition-colors hover:text-foreground"
          >
            <PiDownloadSimple className="size-4" aria-hidden="true" />
            Export
          </button>
          <AIButton />
        </div>
      </div>

      {/* ── Tabs + Period toggle ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div
          ref={tabBarRef}
          className="relative flex items-center gap-0.5 rounded-full bg-muted p-1"
          onMouseLeave={() => setHoverPill((p) => ({ ...p, visible: false }))}
        >
          <motion.div
            aria-hidden
            className="pointer-events-none absolute top-1 h-[calc(100%-8px)] rounded-full bg-background/70"
            animate={{ x: hoverPill.x, width: hoverPill.width, opacity: hoverPill.visible ? 1 : 0 }}
            transition={SPRING_HOVER}
          />

          {TABS.map(({ label, icon: Icon }) => {
            const active = tab === label;
            return (
              <button
                key={label}
                onClick={() => setTab(label)}
                aria-pressed={active}
                onMouseEnter={(e) => handleTabHover(e.currentTarget)}
                className="relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-sans text-[12px] font-semibold transition-colors"
              >
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.div
                      key="active"
                      layoutId="finance-tab-active"
                      className="absolute inset-0 rounded-full"
                      style={{ background: "var(--accent)" }}
                      transition={SPRING_HOVER}
                    />
                  )}
                </AnimatePresence>
                <Icon
                  className="relative z-10 size-3.5 shrink-0"
                  style={{ color: active ? "var(--accent-foreground)" : "var(--muted-foreground)" }}
                  aria-hidden="true"
                />
                <span
                  className="relative z-10 whitespace-nowrap"
                  style={{ color: active ? "var(--accent-foreground)" : "var(--muted-foreground)" }}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-0.5 rounded-full border border-border/50 bg-card p-0.5">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              aria-pressed={period === p}
              className={`rounded-full px-3 py-1 font-sans text-[11px] font-semibold transition-colors ${
                period === p
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* ── KPI strip (8 cards) ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        <KpiCard eyebrow="Revenue MTD"     value="$4.23M" delta="+8.3%"   positive icon={PiCurrencyDollar} />
        <KpiCard eyebrow="Collections"     value="$3.81M" delta="+6.1%"   positive icon={PiBank} />
        <KpiCard eyebrow="Outstanding AR"  value="$1.41M" delta="-3.2%"   positive icon={PiClock} />
        <KpiCard eyebrow="Avg. AR Days"    value="32.4"   unit="days"   delta="-1.8d"   positive icon={PiPercent} />
        <KpiCard eyebrow="Ins. Pending"    value="$892K"  delta="+4.1%"   positive={false} icon={PiShield} />
        <KpiCard eyebrow="Total Expenses"  value="$2.64M" delta="+4.2%"   positive={false} icon={PiArrowLineUpRight} />
        <KpiCard eyebrow="Net Income"      value="$1.17M" delta="+12.8%"  positive icon={PiChartLine} />
        <KpiCard eyebrow="Collection Rate" value="90.1"   unit="%"       delta="+2.1pp"  positive icon={PiPercent} accent />
      </div>

      {/* ── Row 1: Revenue Trend (3/5) + Payer Mix (2/5) ────────────────────── */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">

        {/* Revenue vs Expenses Trend — 3 col */}
        <div className="flex flex-col rounded-xl border border-border/50 bg-card p-5 lg:col-span-3">
          <div className="mb-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              Revenue Performance
            </p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">
              Revenue · Collections · Expenses
            </p>
            <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">
              Monthly trend (₹M) · May 2025 – Apr 2026
            </p>
          </div>

          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={REVENUE_TREND} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="grad-rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="var(--accent)" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="grad-col" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="var(--foreground)" stopOpacity={0.07} />
                  <stop offset="95%" stopColor="var(--foreground)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                strokeOpacity={0.5}
                vertical={false}
              />
              <XAxis
                dataKey="month"
                tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `$${v}M`}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="var(--accent)"
                strokeWidth={2}
                fill="url(#grad-rev)"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="collections"
                name="Collections"
                stroke="var(--foreground)"
                strokeWidth={1.5}
                strokeOpacity={0.35}
                fill="url(#grad-col)"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="expenses"
                name="Expenses"
                stroke="#e05252"
                strokeWidth={1.5}
                strokeOpacity={0.65}
                fill="none"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>

          {/* Legend */}
          <div className="mt-3 flex items-center gap-5">
            {[
              { label: "Revenue",     color: "var(--accent)",      opacity: 1    },
              { label: "Collections", color: "var(--foreground)",  opacity: 0.35 },
              { label: "Expenses",    color: "#e05252",            opacity: 0.65 },
            ].map(({ label, color, opacity }) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className="inline-block h-px w-5 rounded-full" style={{ background: color, opacity }} />
                <span className="font-sans text-[10px] text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Payer Mix — 2 col */}
        <div className="flex flex-col rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <div className="mb-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              Payer Mix
            </p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">
              Collections by Source
            </p>
            <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">
              MTD · all payment channels
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            {PAYER_MIX.map((p, i) => (
              <div key={p.payer} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-sans text-[11px] font-medium text-foreground/70">{p.payer}</span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{p.pct}%</span>
                    <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">${p.amount}K</span>
                  </div>
                </div>
                <div className="h-[3px] w-full rounded-full bg-border/40">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${p.pct}%`,
                      background: i === 0 ? "var(--accent)" : "var(--foreground)",
                      opacity:    i === 0 ? 1 : 0.14 + i * 0.1,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-auto border-t border-border/40 pt-4">
            <div className="flex items-center justify-between">
              <span className="font-sans text-[9.5px] font-bold uppercase tracking-[0.1em] text-foreground/40">
                Total Collected
              </span>
              <span className="font-mono text-[20px] font-black tabular-nums text-foreground">$3.81M</span>
            </div>
          </div>
        </div>

      </div>

      {/* ── Row 2: AR Aging (2/5) + Department Revenue (3/5) ────────────────── */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">

        {/* AR Aging — 2 col */}
        <div className="flex flex-col rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <div className="mb-4">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              Accounts Receivable
            </p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">
              AR Aging Analysis
            </p>
            <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">
              Outstanding:{" "}
              <span className="font-mono font-bold tabular-nums text-foreground">$1.41M</span>
            </p>
          </div>

          <ResponsiveContainer width="100%" height={130}>
            <BarChart
              data={AR_AGING}
              margin={{ top: 0, right: 4, left: -28, bottom: 0 }}
              barSize={26}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                strokeOpacity={0.4}
                vertical={false}
              />
              <XAxis
                dataKey="bucket"
                tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `$${v}K`}
              />
              <Tooltip
                content={<SimpleTooltip prefix="$" suffix="K" />}
                cursor={{ fill: "var(--muted)", opacity: 0.4 }}
              />
              <Bar dataKey="amount" name="AR Amount" radius={[4, 4, 0, 0]}>
                {AR_AGING.map((_, i) => (
                  <Cell
                    key={i}
                    fill={
                      i === 0 ? "var(--foreground)" :
                      i === 1 ? "var(--foreground)" :
                      i === 2 ? "#f59e0b" :
                                "var(--destructive)"
                    }
                    fillOpacity={
                      i === 0 ? 0.14 :
                      i === 1 ? 0.26 :
                                0.85
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* Aging row labels */}
          <div className="mt-3 space-y-1.5 border-t border-border/40 pt-3">
            {AR_AGING.map((a, i) => (
              <div key={a.bucket} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {i >= 2 && (
                    <PiWarning
                      className={`size-3 ${i === 2 ? "text-amber-500" : "text-destructive"}`}
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-sans text-[10px] text-muted-foreground">{a.bucket}</span>
                </div>
                <span
                  className={`font-mono text-[11px] font-bold tabular-nums ${
                    i === 2 ? "text-amber-500" :
                    i === 3 ? "text-destructive" :
                              "text-foreground"
                  }`}
                >
                  ${a.amount}K
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Department Revenue — 3 col */}
        <div className="flex flex-col rounded-xl border border-border/50 bg-card p-5 lg:col-span-3">
          <div className="mb-4">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              Revenue by Department
            </p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">
              Department-wise Billing
            </p>
            <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">MTD billings in ₹K</p>
          </div>

          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={DEPT_REVENUE}
              layout="vertical"
              margin={{ top: 0, right: 52, left: 0, bottom: 0 }}
              barSize={9}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                strokeOpacity={0.4}
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `${v}K`}
              />
              <YAxis
                type="category"
                dataKey="dept"
                width={82}
                tick={{ fontFamily: "var(--font-sans)", fontSize: 10, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<SimpleTooltip prefix="$" suffix="K" />}
                cursor={{ fill: "var(--muted)", opacity: 0.4 }}
              />
              <Bar dataKey="revenue" name="Revenue" radius={[0, 4, 4, 0]}>
                {DEPT_REVENUE.map((_, i) => (
                  <Cell
                    key={i}
                    fill={i === 0 ? "var(--accent)" : "var(--foreground)"}
                    fillOpacity={i === 0 ? 1 : 0.12 + i * 0.04}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>

      {/* ── Row 3: Invoices Table (3/5) + Payment Activity (2/5) ─────────────── */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">

        {/* Recent Invoices — 3 col */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card lg:col-span-3">
          {/* Table header */}
          <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
            <div>
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
                Billing Register
              </p>
              <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Recent Invoices</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => downloadInvoicesCSV(filteredInvoices)}
                aria-label={`Download ${filteredInvoices.length} invoices as CSV`}
                className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted px-2.5 py-1.5 font-sans text-[11px] font-semibold text-foreground/60 transition-colors hover:bg-secondary hover:text-foreground"
              >
                <PiDownloadSimple className="size-3.5" aria-hidden="true" />
                CSV
              </button>
              <div className="relative">
                <PiMagnifyingGlass
                  className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  placeholder="Search invoices…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search invoices by patient name, ID, or department"
                  className="h-8 w-40 rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-sans text-[11px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left" aria-label="Recent invoices">
              <thead>
                <tr className="border-b border-border/40">
                  {["Invoice #", "Patient", "Dept", "Date", "Payer", "Amount", "Status", ""].map((h) => (
                    <th
                      key={h}
                      scope="col"
                      className="px-4 py-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((inv, i) => (
                  <tr
                    key={inv.id}
                    className={`group border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20 ${
                      i % 2 !== 0 ? "bg-muted/10" : ""
                    }`}
                  >
                    <td className="px-4 py-2.5">
                      <span className="font-mono text-[10px] tabular-nums text-foreground/45">
                        {inv.id}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-sans text-[11px] font-semibold text-foreground">{inv.patient}</p>
                      <p className="font-mono text-[9px] tabular-nums text-foreground/35">{inv.mrn}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-sans text-[10.5px] text-foreground/60">{inv.dept}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                        {inv.date}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-sans text-[10px] text-foreground/55">{inv.payer}</span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">
                        {fmt(inv.amount)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusPill status={inv.status} />
                    </td>
                    <td className="pr-3 py-2.5">
                      <button
                        onClick={() => downloadSingleInvoice(inv)}
                        aria-label={`Download invoice ${inv.id}`}
                        className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100"
                      >
                        <PiDownloadSimple className="size-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer summary */}
          <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
            <span className="font-sans text-[10px] text-muted-foreground">
              {filteredInvoices.length} of {INVOICES.length} invoices
            </span>
            <div className="flex items-center gap-3">
              {(["paid", "pending", "overdue", "tpa"] as const).map((s) => (
                <div key={s} className="flex items-center gap-1">
                  <StatusPill status={s} />
                  <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                    {invoicesByStatus(s)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Payment Activity — 2 col */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card lg:col-span-2">
          <div className="border-b border-border/40 px-5 py-4">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              Payment Ledger
            </p>
            <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">
              Payment Activity
            </p>
          </div>

          {/* Today's summary */}
          <div className="flex border-b border-border/40">
            <div className="flex-1 border-r border-border/30 px-5 py-3">
              <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">
                Incoming Today
              </p>
              <p className="mt-0.5 font-mono text-[20px] font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                $305K
              </p>
            </div>
            <div className="flex-1 px-5 py-3">
              <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">
                Outgoing Today
              </p>
              <p
                className="mt-0.5 font-mono text-[20px] font-black tabular-nums"
                style={{ color: "var(--destructive)" }}
              >
                $550K
              </p>
            </div>
          </div>

          {/* Feed */}
          <div className="flex flex-col divide-y divide-border/30 overflow-auto">
            {PAYMENTS.map((p) => (
              <div
                key={p.id}
                className="flex items-start gap-3 px-5 py-3 transition-colors hover:bg-muted/20"
              >
                {/* Direction */}
                <div
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    p.type === "incoming"
                      ? "bg-emerald-50 dark:bg-emerald-950/30"
                      : "bg-destructive/10"
                  }`}
                >
                  {p.type === "incoming" ? (
                    <PiArrowLineDownLeft
                      className="size-3.5 text-emerald-600 dark:text-emerald-400"
                      aria-label="Incoming payment"
                    />
                  ) : (
                    <PiArrowLineUpRight
                      className="size-3.5 text-destructive"
                      aria-label="Outgoing payment"
                    />
                  )}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-[11px] font-semibold text-foreground">
                    {p.party}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span className="font-mono text-[9px] tabular-nums text-foreground/35">{p.ref}</span>
                    <span className="text-[9px] text-muted-foreground">·</span>
                    <span className="font-mono text-[9px] tabular-nums text-muted-foreground">{p.date}</span>
                  </div>
                </div>

                {/* Amount + mode */}
                <div className="flex shrink-0 flex-col items-end gap-0.5">
                  <span
                    className={`font-mono text-[12px] font-bold tabular-nums ${
                      p.type === "incoming"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-foreground/70"
                    }`}
                  >
                    {p.type === "incoming" ? "+" : "−"}
                    {fmt(p.amount)}
                  </span>
                  <span className="rounded bg-muted px-1 py-0.5 font-mono text-[8.5px] font-semibold text-muted-foreground">
                    {p.mode}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ── Row 4: Expense Breakdown (1/3) + Financial Health (2/3) ─────────── */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">

        {/* Expense Breakdown — 1 col */}
        <div className="flex flex-col rounded-xl border border-border/50 bg-card p-5">
          <div className="mb-4">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              Cost Structure
            </p>
            <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">
              Expense Breakdown
            </p>
            <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">MTD spending by category</p>
          </div>

          <div className="flex flex-col gap-3.5">
            {EXPENSE_BREAKDOWN.map((e) => (
              <div key={e.category} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-sans text-[11px] text-foreground/70">{e.category}</span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[9.5px] tabular-nums text-muted-foreground">
                      {e.pct}%
                    </span>
                    <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">
                      ${e.amount}K
                    </span>
                  </div>
                </div>
                <div className="h-[3px] w-full rounded-full bg-border/40">
                  <div
                    className="h-full rounded-full bg-foreground"
                    style={{ width: `${e.pct}%`, opacity: 0.15 + (e.pct / 100) * 0.5 }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-auto border-t border-border/40 pt-4">
            <div className="flex items-center justify-between">
              <span className="font-sans text-[9.5px] font-bold uppercase tracking-[0.1em] text-foreground/40">
                Total MTD
              </span>
              <span className="font-mono text-[18px] font-black tabular-nums text-foreground">
                $2.64M
              </span>
            </div>
          </div>
        </div>

        {/* Financial Health Indicators — 2 col */}
        <div className="flex flex-col rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <div className="mb-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              Performance Summary
            </p>
            <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">
              Financial Health Indicators
            </p>
            <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">
              Key metrics vs industry benchmarks
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            {HEALTH_INDICATORS.map(({ label, value, sub }) => (
              <div key={label} className="border-b border-border/30 pb-3 last:border-0">
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">
                  {label}
                </p>
                <p className="mt-0.5 font-mono text-[22px] font-black tabular-nums leading-none text-foreground">
                  {value}
                </p>
                <p className="mt-0.5 font-sans text-[10px] text-muted-foreground">{sub}</p>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
