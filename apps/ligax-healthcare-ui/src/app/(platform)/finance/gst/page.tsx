"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiDownloadSimple,
  PiCheckCircle, PiClock, PiWarning, PiX, PiCalendar,
  PiReceipt, PiPercent, PiArrowRight, PiCheck,
  PiFilePdf, PiFileText, PiShield,
} from "react-icons/pi";
import { SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type GSTRate   = 0 | 5 | 12 | 18 | 28;
type ReturnType = "GSTR-1" | "GSTR-3B" | "GSTR-9";
type ReturnStatus = "filed" | "pending" | "overdue" | "not-due";
type TxnType   = "sales" | "purchase";

interface GSTTransaction {
  id:        string;
  date:      string;
  party:     string;
  gstin:     string;
  desc:      string;
  type:      TxnType;
  taxable:   number;
  rate:      GSTRate;
  cgst:      number;
  sgst:      number;
  igst:      number;
  total:     number;
  invoiceNo: string;
}

interface GSTReturn {
  id:        string;
  type:      ReturnType;
  period:    string;
  dueDate:   string;
  filedDate?: string;
  status:    ReturnStatus;
  liability: number;
  itc:       number;
  netPayable:number;
  arn?:      string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const GST_TRANSACTIONS: GSTTransaction[] = [
  { id: "GST-TXN-0841", date: "22 May '26", party: "Star Health Insurance",      gstin: "33AABCS1429B1ZX", desc: "Insurance Reimbursement — INV-0842",    type: "sales",    taxable: 84500,  rate: 18, cgst: 7605,  sgst: 7605,  igst: 0,     total: 99710,  invoiceNo: "INV-2026-0842" },
  { id: "GST-TXN-0840", date: "22 May '26", party: "Medline Surgical Supplies",  gstin: "27AABCM9878K1ZO", desc: "Surgical Consumables Purchase",          type: "purchase", taxable: 41200,  rate: 12, cgst: 2472,  sgst: 2472,  igst: 0,     total: 46144,  invoiceNo: "PO-2026-0423"  },
  { id: "GST-TXN-0839", date: "21 May '26", party: "Aditya Birla Health Ins.",   gstin: "09AABCA3928D1Z1", desc: "IPD Claim — INV-0838",                   type: "sales",    taxable: 124000, rate: 5,  cgst: 3100,  sgst: 3100,  igst: 0,     total: 130200, invoiceNo: "INV-2026-0838" },
  { id: "GST-TXN-0838", date: "21 May '26", party: "Philips Healthcare Equip.",  gstin: "07AABCP7234G1ZK", desc: "Ultrasound Machine Annual Maintenance",   type: "purchase", taxable: 86000,  rate: 18, cgst: 7740,  sgst: 7740,  igst: 0,     total: 101480, invoiceNo: "PO-2026-0421"  },
  { id: "GST-TXN-0837", date: "20 May '26", party: "HDFC Ergo General Ins.",     gstin: "22AABCH8814N1ZT", desc: "Ortho Claim — INV-0834",                 type: "sales",    taxable: 96500,  rate: 5,  cgst: 2412,  sgst: 2412,  igst: 0,     total: 101324, invoiceNo: "INV-2026-0834" },
  { id: "GST-TXN-0836", date: "20 May '26", party: "Abbott India Ltd.",          gstin: "24AABCA2134F1ZL", desc: "Pharmacy Inventory — Cardiac Drugs",      type: "purchase", taxable: 38400,  rate: 12, cgst: 2304,  sgst: 2304,   igst: 0,    total: 43008,  invoiceNo: "PO-2026-0420"  },
  { id: "GST-TXN-0835", date: "19 May '26", party: "ICICI Lombard GIC",          gstin: "27AAAAI0192H1Z4", desc: "Cardiology Claim — INV-0833",             type: "sales",    taxable: 78000,  rate: 18, cgst: 7020,  sgst: 7020,  igst: 0,     total: 92040,  invoiceNo: "INV-2026-0833" },
  { id: "GST-TXN-0834", date: "19 May '26", party: "Siemens Healthineers",       gstin: "27AABCS9314E1ZY", desc: "CT Scanner Maintenance Contract",         type: "purchase", taxable: 65000,  rate: 18, cgst: 5850,  sgst: 5850,  igst: 0,     total: 76700,  invoiceNo: "PO-2026-0418"  },
  { id: "GST-TXN-0833", date: "18 May '26", party: "Care Health Insurance",      gstin: "29AABCC1234G1ZH", desc: "Surgery Claim — INV-0840",                type: "sales",    taxable: 38500,  rate: 5,  cgst: 962,   sgst: 962,   igst: 0,     total: 40424,  invoiceNo: "INV-2026-0840" },
  { id: "GST-TXN-0832", date: "18 May '26", party: "Sun Pharmaceutical Ltd.",    gstin: "24AABCS0099K1ZW", desc: "Monthly Pharma Inventory",                type: "purchase", taxable: 52600,  rate: 0,  cgst: 0,     sgst: 0,     igst: 0,     total: 52600,  invoiceNo: "PO-2026-0416"  },
];

const GST_RETURNS: GSTReturn[] = [
  { id: "R1", type: "GSTR-1",  period: "Apr 2026", dueDate: "11 May '26", filedDate: "09 May '26", status: "filed",   liability: 248400, itc: 0,      netPayable: 248400, arn: "AA2405261234001" },
  { id: "R2", type: "GSTR-3B", period: "Apr 2026", dueDate: "20 May '26", filedDate: "18 May '26", status: "filed",   liability: 248400, itc: 148200, netPayable: 100200, arn: "AA2405268821004" },
  { id: "R3", type: "GSTR-1",  period: "May 2026", dueDate: "11 Jun '26",                           status: "pending", liability: 218000, itc: 0,      netPayable: 218000 },
  { id: "R4", type: "GSTR-3B", period: "May 2026", dueDate: "20 Jun '26",                           status: "not-due", liability: 218000, itc: 134000, netPayable: 84000  },
  { id: "R5", type: "GSTR-9",  period: "FY 2024-25", dueDate: "31 Dec '25", filedDate: "28 Dec '25", status: "filed", liability: 1840000,itc: 1120000,netPayable: 720000, arn: "AA2412251002881" },
];

const MONTHLY_GST = [
  { month: "Nov", output: 198, itc: 118 },
  { month: "Dec", output: 182, itc: 104 },
  { month: "Jan", output: 211, itc: 128 },
  { month: "Feb", output: 224, itc: 134 },
  { month: "Mar", output: 238, itc: 142 },
  { month: "Apr", output: 248, itc: 148 },
  { month: "May", output: 218, itc: 134 },
];

const RATE_BREAKDOWN = [
  { rate: "0%",  taxable: 52600,  gst: 0      },
  { rate: "5%",  taxable: 337000, gst: 33700  },
  { rate: "12%", taxable: 210400, gst: 50496  },
  { rate: "18%", taxable: 468000, gst: 168480 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const fmtL = (n: number) =>
  n >= 100_000 ? `₹${(n / 100_000).toFixed(2)}L` :
  n >= 1_000   ? `₹${(n / 1_000).toFixed(1)}K`   : `₹${n}`;

// ─── Sub-components (identical anatomy to OPD/IPD) ───────────────────────────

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

function KpiCard({ eyebrow, value, delta, positive, icon: Icon, accent }: {
  eyebrow: string; value: string; delta: string; positive: boolean;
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
      <div className="flex items-center gap-1.5">
        <TrendBadge delta={delta} positive={positive} />
        <span className="font-sans text-[9px] text-muted-foreground">vs last period</span>
      </div>
    </div>
  );
}

function ReturnStatusPill({ status }: { status: ReturnStatus }) {
  const MAP: Record<ReturnStatus, { label: string; cls: string }> = {
    filed:    { label: "Filed",   cls: "bg-emerald-600 text-white"           },
    pending:  { label: "Pending", cls: "bg-amber-500 text-white"              },
    overdue:  { label: "Overdue", cls: "bg-destructive/10 text-destructive"  },
    "not-due":{ label: "Not Due", cls: "bg-muted text-foreground/55"          },
  };
  const { label, cls } = MAP[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${cls}`}>
      {label}
    </span>
  );
}

function TxnTypePill({ type }: { type: TxnType }) {
  return type === "sales"
    ? <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600/10 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-emerald-700 dark:text-emerald-400"><PiArrowUp className="size-2.5" aria-hidden="true" />Sales</span>
    : <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/10 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-destructive"><PiArrowDown className="size-2.5" aria-hidden="true" />Purchase</span>;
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
          <span className="font-mono font-bold" style={{ color: p.color }}>₹{p.value}K</span>
        </div>
      ))}
    </div>
  );
}

// ─── GSTR Filing Panel ────────────────────────────────────────────────────────

function GSTRFilingPanel() {
  const [selectedReturn, setSelectedReturn] = useState<GSTReturn | null>(null);
  const [step, setStep]       = useState<"select" | "review" | "done">("select");
  const [otp,  setOtp]        = useState("");
  const [otpError, setOtpError] = useState(false);

  const pendingReturns = GST_RETURNS.filter((r) => r.status === "pending");

  function fileReturn() {
    if (otp === "000000") { setOtpError(true); return; }
    setOtpError(false);
    setStep("done");
  }

  function reset() { setSelectedReturn(null); setStep("select"); setOtp(""); setOtpError(false); }

  if (step === "done" && selectedReturn) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-12">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: "var(--accent)" }}>
          <PiCheckCircle className="size-7 text-white" aria-hidden="true" />
        </div>
        <div className="text-center">
          <p className="font-display text-[16px] font-bold text-foreground">Return Filed</p>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">ARN: AA2605{Math.floor(Math.random() * 9000000 + 1000000)}</p>
        </div>
        <p className="font-mono text-[28px] font-black tabular-nums text-foreground">{fmtL(selectedReturn.netPayable)}</p>
        <p className="font-sans text-[11px] text-muted-foreground">Net GST Paid · {selectedReturn.type} {selectedReturn.period}</p>
        <div className="flex gap-2">
          <button onClick={reset}
            className="flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 font-sans text-[12px] font-semibold text-background transition-colors hover:bg-foreground/90">
            <PiReceipt className="size-3.5" aria-hidden="true" /> File Another
          </button>
          <button className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-4 py-2 font-sans text-[12px] font-semibold text-foreground/70 transition-colors hover:text-foreground">
            <PiFilePdf className="size-3.5" aria-hidden="true" /> Download Ack
          </button>
        </div>
      </div>
    );
  }

  if (step === "review" && selectedReturn) {
    return (
      <div className="flex flex-col gap-4">
        <button onClick={() => setStep("select")} aria-label="Back"
          className="flex items-center gap-1 self-start font-sans text-[10.5px] font-semibold text-muted-foreground hover:text-foreground transition-colors">
          ← Back
        </button>

        {/* Return summary card */}
        <div className="rounded-xl border border-border/50 bg-muted/10 p-4 space-y-2">
          {[
            ["Return Type",    selectedReturn.type],
            ["Period",         selectedReturn.period],
            ["Due Date",       selectedReturn.dueDate],
            ["Output GST",     fmtINR(selectedReturn.liability)],
            ["ITC Available",  fmtINR(selectedReturn.itc)],
          ].map(([label, val]) => (
            <div key={label} className="flex items-center justify-between">
              <span className="font-sans text-[11px] text-foreground/60">{label}</span>
              <span className="font-sans text-[11px] font-semibold text-foreground">{val}</span>
            </div>
          ))}
          <div className="h-px bg-border/40" />
          <div className="flex items-center justify-between">
            <span className="font-sans text-[12px] font-bold text-foreground">Net Payable</span>
            <span className="font-mono text-[16px] font-black tabular-nums text-foreground">{fmtINR(selectedReturn.netPayable)}</span>
          </div>
        </div>

        {/* DSC / OTP */}
        <div>
          <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
            EVC / OTP Verification
          </p>
          <input type="text" inputMode="numeric" maxLength={6}
            placeholder="6-digit EVC OTP"
            value={otp}
            onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); setOtpError(false); }}
            onFocus={(e) => { e.currentTarget.style.outlineColor = "var(--accent)"; }}
            aria-label="EVC OTP"
            className="h-11 w-full rounded-xl border-2 border-border/60 bg-background px-4 font-mono text-[18px] font-black tracking-[0.3em] text-foreground placeholder:font-sans placeholder:text-[12px] placeholder:tracking-normal placeholder:text-muted-foreground/40 focus:outline focus:outline-2 focus:outline-offset-0 transition-all"
          />
          <AnimatePresence>
            {otpError && (
              <motion.p initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="mt-1.5 flex items-center gap-1 font-sans text-[10px] text-destructive">
                <PiWarning className="size-3.5" aria-hidden="true" /> Invalid OTP
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-border/40 bg-muted/40 px-3 py-2.5">
          <PiShield className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <p className="font-sans text-[9.5px] text-muted-foreground">
            <span className="font-semibold text-foreground">Demo:</span> Any 6 digits. 000000 = fail.
          </p>
        </div>

        <button onClick={fileReturn} disabled={otp.length < 6}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white transition-opacity disabled:opacity-30"
          style={{ background: "var(--accent)" }}>
          <PiCheck className="size-4" aria-hidden="true" />
          Submit {selectedReturn.type} · {fmtL(selectedReturn.netPayable)}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
        Pending Returns
      </p>

      {pendingReturns.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <PiCheckCircle className="size-8 text-emerald-600/40" aria-hidden="true" />
          <p className="font-sans text-[12px] text-muted-foreground">All returns filed</p>
        </div>
      ) : (
        <div className="space-y-2">
          {pendingReturns.map((r) => (
            <motion.button key={r.id}
              onClick={() => { setSelectedReturn(r); setStep("review"); }}
              whileHover={{ x: 2 }} transition={SPRING_HOVER}
              className="flex w-full items-center justify-between rounded-xl border border-border/50 bg-card px-4 py-3 text-left transition-colors hover:border-border">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                  <PiFileText className="size-4 text-muted-foreground" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-sans text-[12px] font-bold text-foreground">{r.type} — {r.period}</p>
                  <p className="font-sans text-[9.5px] text-muted-foreground">Due: {r.dueDate}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="font-mono text-[12px] font-bold tabular-nums text-foreground">{fmtL(r.netPayable)}</p>
                  <p className="font-sans text-[9px] text-muted-foreground">Net payable</p>
                </div>
                <PiArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </div>
            </motion.button>
          ))}
        </div>
      )}

      {/* Rate breakdown */}
      <div>
        <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
          Rate-Wise Breakup — MTD
        </p>
        <div className="overflow-hidden rounded-xl border border-border/50">
          <div className="grid grid-cols-[48px_1fr_72px_72px] border-b border-border/40 px-3 py-1.5">
            {["Rate", "Taxable", "GST", ""].map((h) => (
              <p key={h} className="font-sans text-[8.5px] font-bold uppercase tracking-[0.12em] text-foreground/30">{h}</p>
            ))}
          </div>
          {RATE_BREAKDOWN.map((row, i) => (
            <div key={row.rate} className={`grid grid-cols-[48px_1fr_72px_72px] items-center border-b border-border/25 last:border-0 px-3 py-2 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
              <span className="font-mono text-[10px] font-bold text-foreground">{row.rate}</span>
              <span className="font-mono text-[10px] tabular-nums text-foreground/70">{fmtL(row.taxable)}</span>
              <span className="font-mono text-[10px] font-bold tabular-nums text-foreground">{fmtL(row.gst)}</span>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full" style={{ width: `${Math.round((row.taxable / 1068000) * 100)}%`, background: "var(--accent)" }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Periods ─────────────────────────────────────────────────────────────────

const PERIODS = ["MTD", "QTD", "YTD"] as const;

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function GSTPage() {
  const [period,     setPeriod]     = useState<typeof PERIODS[number]>("MTD");
  const [search,     setSearch]     = useState("");
  const [txnFilter,  setTxnFilter]  = useState<TxnType | "all">("all");
  const [rateFilter, setRateFilter] = useState<GSTRate | "all">("all");

  const salesTxns    = GST_TRANSACTIONS.filter((t) => t.type === "sales");
  const purchaseTxns = GST_TRANSACTIONS.filter((t) => t.type === "purchase");

  const outputGST    = salesTxns.reduce((s, t) => s + t.cgst + t.sgst + t.igst, 0);
  const inputGST     = purchaseTxns.reduce((s, t) => s + t.cgst + t.sgst + t.igst, 0);
  const netPayable   = outputGST - inputGST;
  const filedCount   = GST_RETURNS.filter((r) => r.status === "filed").length;

  const filtered = useMemo(() =>
    GST_TRANSACTIONS.filter((t) => {
      const q = search.toLowerCase();
      const matchSearch = q === "" || t.party.toLowerCase().includes(q) || t.invoiceNo.toLowerCase().includes(q) || t.id.toLowerCase().includes(q);
      const matchType   = txnFilter === "all" || t.type === txnFilter;
      const matchRate   = rateFilter === "all" || t.rate === rateFilter;
      return matchSearch && matchType && matchRate;
    }),
  [search, txnFilter, rateFilter]);

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Finance › GST / VAT
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            GST / VAT
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            GSTIN: 33AABCL1234B1Z5 · Tamil Nadu · Regular Taxpayer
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
          <button aria-label="Download GST report"
            className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard eyebrow="Output GST"   value={fmtL(outputGST)}  delta="+8.2%"  positive icon={PiArrowUp}   accent />
        <KpiCard eyebrow="Input (ITC)"  value={fmtL(inputGST)}   delta="+5.1%"  positive icon={PiArrowDown} />
        <KpiCard eyebrow="Net Payable"  value={fmtL(netPayable)}  delta="+12.4%" positive={false} icon={PiPercent} />
        <KpiCard eyebrow="Returns Filed" value={`${filedCount}/${GST_RETURNS.length}`} delta="On time" positive icon={PiCheckCircle} />
      </div>

      {/* ── Main 5-col grid ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

        {/* LEFT — 2/5: filing panel */}
        <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <div className="mb-4">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Returns</p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">GSTR Filing</p>
          </div>
          <GSTRFilingPanel />
        </div>

        {/* RIGHT — 3/5: chart + transactions */}
        <div className="flex flex-col gap-4 lg:col-span-3">

          {/* Output vs ITC chart */}
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
                  GST Trend
                </p>
                <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Output Tax vs ITC — 7 Months</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent)" }} /> Output
                </span>
                <span className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-foreground/30" /> ITC
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={MONTHLY_GST} margin={{ top: 0, right: 4, left: -20, bottom: 0 }} barGap={3} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="month" tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${v}K`} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                <Bar dataKey="output" name="Output" radius={[4, 4, 0, 0]} fill="var(--accent)" fillOpacity={0.85} />
                <Bar dataKey="itc"    name="ITC"    radius={[4, 4, 0, 0]} fill="var(--foreground)" fillOpacity={0.25} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Returns register */}
          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-3.5">
              <p className="font-display text-[13px] font-bold text-foreground">Returns Register</p>
              <button aria-label="Download returns" className="flex items-center gap-1 font-sans text-[10px] font-semibold text-foreground/50 hover:text-foreground">
                <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export
              </button>
            </div>
            <table className="w-full text-left" aria-label="GST returns register">
              <thead>
                <tr className="border-b border-border/40">
                  {["Return", "Period", "Due Date", "Liability", "ITC", "Net", "Status"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {GST_RETURNS.map((r, i) => (
                  <tr key={r.id} className={`border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                    <td className="px-4 py-2.5">
                      <p className="font-sans text-[11px] font-bold text-foreground">{r.type}</p>
                      {r.arn && <p className="font-mono text-[9px] text-foreground/35">{r.arn}</p>}
                    </td>
                    <td className="px-4 py-2.5"><span className="font-sans text-[10.5px] text-foreground/70">{r.period}</span></td>
                    <td className="px-4 py-2.5">
                      <span className={`flex items-center gap-1 font-mono text-[10px] tabular-nums ${r.status === "overdue" ? "text-destructive" : "text-muted-foreground"}`}>
                        {r.status === "overdue" && <PiWarning className="size-3" aria-hidden="true" />}
                        {r.dueDate}
                      </span>
                    </td>
                    <td className="px-4 py-2.5"><span className="font-mono text-[10.5px] font-bold tabular-nums text-foreground">{fmtL(r.liability)}</span></td>
                    <td className="px-4 py-2.5"><span className="font-mono text-[10.5px] tabular-nums text-emerald-600 dark:text-emerald-400">{fmtL(r.itc)}</span></td>
                    <td className="px-4 py-2.5"><span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtL(r.netPayable)}</span></td>
                    <td className="px-4 py-2.5"><ReturnStatusPill status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* GST transaction ledger */}
          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/40 px-5 py-3.5">
              <p className="font-display text-[13px] font-bold text-foreground">GST Transaction Ledger</p>
              <div className="flex items-center gap-2">
                {/* Type filter */}
                <div className="flex items-center gap-0.5 rounded-full bg-muted p-0.5">
                  {(["all", "sales", "purchase"] as const).map((f) => (
                    <button key={f} onClick={() => setTxnFilter(f as TxnType | "all")} aria-pressed={txnFilter === f}
                      className={`rounded-full px-2.5 py-0.5 font-sans text-[10px] font-semibold capitalize transition-colors ${txnFilter === f ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>
                      {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-0.5 rounded-full bg-muted p-0.5">
                  {(["all", 0, 5, 12, 18] as const).map((r) => (
                    <button key={r} onClick={() => setRateFilter(r as GSTRate | "all")} aria-pressed={rateFilter === r}
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors ${rateFilter === r ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>
                      {r === "all" ? "All" : `${r}%`}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <PiMagnifyingGlass className="absolute left-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input type="search" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search transactions"
                    className="h-7 w-32 rounded-lg border border-border/60 bg-muted pl-6 pr-2 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left" aria-label="GST transaction ledger">
                <thead>
                  <tr className="border-b border-border/40">
                    {["Invoice", "Date", "Party", "Type", "Taxable", "GST Rate", "CGST", "SGST", "Total"].map((h) => (
                      <th key={h} scope="col" className="px-4 py-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t, i) => (
                    <tr key={t.id} className={`border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                      <td className="px-4 py-2.5">
                        <p className="font-mono text-[9.5px] font-bold tabular-nums text-foreground/45">{t.invoiceNo}</p>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{t.date}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-sans text-[11px] font-semibold text-foreground whitespace-nowrap">{t.party}</p>
                        <p className="font-mono text-[9px] text-foreground/35">{t.gstin}</p>
                      </td>
                      <td className="px-4 py-2.5"><TxnTypePill type={t.type} /></td>
                      <td className="px-4 py-2.5"><span className="font-mono text-[11px] tabular-nums text-foreground">{fmtL(t.taxable)}</span></td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 font-mono text-[9px] font-semibold text-muted-foreground">
                          {t.rate}%
                        </span>
                      </td>
                      <td className="px-4 py-2.5"><span className="font-mono text-[10.5px] tabular-nums text-foreground/70">{fmtL(t.cgst)}</span></td>
                      <td className="px-4 py-2.5"><span className="font-mono text-[10.5px] tabular-nums text-foreground/70">{fmtL(t.sgst)}</span></td>
                      <td className="px-4 py-2.5"><span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtL(t.total)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
              <span className="font-sans text-[10px] text-muted-foreground">
                {filtered.length} transactions · Net GST:{" "}
                <span className="font-mono font-bold text-foreground">{fmtL(filtered.reduce((s, t) => s + t.cgst + t.sgst + t.igst, 0))}</span>
              </span>
              <button aria-label="Export GST ledger" className="flex items-center gap-1 font-sans text-[10px] font-semibold text-foreground/50 hover:text-foreground">
                <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export CSV
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
