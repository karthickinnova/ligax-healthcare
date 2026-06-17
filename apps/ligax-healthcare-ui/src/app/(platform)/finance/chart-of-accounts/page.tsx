"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiPlus,
  PiDownloadSimple, PiCaretDown, PiCaretRight,
  PiBank, PiReceipt, PiCurrencyInr, PiChartBar,
  PiBookOpen, PiCheckCircle, PiX, PiWarning,
  PiArrowLineUpRight, PiArrowLineDownLeft,
} from "react-icons/pi";
import { SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type AccountType  = "Asset" | "Liability" | "Equity" | "Revenue" | "Expense";
type EntryType    = "debit" | "credit";
type JournalRef   = "OPD" | "IPD" | "PAYROLL" | "VENDOR" | "BANK" | "ADJ";

interface Account {
  id:       string;
  code:     string;
  name:     string;
  type:     AccountType;
  group:    string;
  balance:  number;
  isHeader: boolean;
  children?: Account[];
}

interface JournalEntry {
  id:        string;
  date:      string;
  narration: string;
  ref:       string;
  refType:   JournalRef;
  debit:     number;
  credit:    number;
  balance:   number;
}

interface NewAccountForm {
  code:  string;
  name:  string;
  type:  AccountType;
  group: string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const ACCOUNTS_TREE: Account[] = [
  {
    id: "A", code: "1000", name: "Assets", type: "Asset", group: "Assets",
    balance: 12_480_000, isHeader: true,
    children: [
      {
        id: "A1", code: "1100", name: "Current Assets", type: "Asset", group: "Assets",
        balance: 7_840_000, isHeader: true,
        children: [
          { id: "A1a", code: "1110", name: "Cash on Hand",         type: "Asset", group: "Current Assets", balance: 234_500,   isHeader: false },
          { id: "A1b", code: "1120", name: "Bank — HDFC OPS",      type: "Asset", group: "Current Assets", balance: 1_820_000, isHeader: false },
          { id: "A1c", code: "1130", name: "Bank — SBI Payroll",   type: "Asset", group: "Current Assets", balance: 980_000,   isHeader: false },
          { id: "A1d", code: "1140", name: "Petty Cash",           type: "Asset", group: "Current Assets", balance: 15_000,    isHeader: false },
          { id: "A1e", code: "1200", name: "Accounts Receivable",  type: "Asset", group: "Current Assets", balance: 2_410_500, isHeader: false },
          { id: "A1f", code: "1210", name: "Insurance Receivable", type: "Asset", group: "Current Assets", balance: 1_840_000, isHeader: false },
          { id: "A1g", code: "1300", name: "Medical Inventory",    type: "Asset", group: "Current Assets", balance: 380_000,   isHeader: false },
          { id: "A1h", code: "1310", name: "Pharmacy Stock",       type: "Asset", group: "Current Assets", balance: 160_000,   isHeader: false },
        ],
      },
      {
        id: "A2", code: "1500", name: "Fixed Assets", type: "Asset", group: "Assets",
        balance: 4_640_000, isHeader: true,
        children: [
          { id: "A2a", code: "1510", name: "Medical Equipment",     type: "Asset", group: "Fixed Assets", balance: 3_200_000, isHeader: false },
          { id: "A2b", code: "1520", name: "Furniture & Fixtures",  type: "Asset", group: "Fixed Assets", balance: 420_000,   isHeader: false },
          { id: "A2c", code: "1530", name: "Vehicles",              type: "Asset", group: "Fixed Assets", balance: 280_000,   isHeader: false },
          { id: "A2d", code: "1590", name: "Acc. Depreciation",     type: "Asset", group: "Fixed Assets", balance: -740_000,  isHeader: false },
        ],
      },
    ],
  },
  {
    id: "B", code: "2000", name: "Liabilities", type: "Liability", group: "Liabilities",
    balance: 4_920_000, isHeader: true,
    children: [
      {
        id: "B1", code: "2100", name: "Current Liabilities", type: "Liability", group: "Liabilities",
        balance: 2_120_000, isHeader: true,
        children: [
          { id: "B1a", code: "2110", name: "Accounts Payable",      type: "Liability", group: "Current Liabilities", balance: 680_000,   isHeader: false },
          { id: "B1b", code: "2120", name: "Salary Payable",        type: "Liability", group: "Current Liabilities", balance: 420_000,   isHeader: false },
          { id: "B1c", code: "2130", name: "TDS Payable",           type: "Liability", group: "Current Liabilities", balance: 84_000,    isHeader: false },
          { id: "B1d", code: "2140", name: "GST Payable",           type: "Liability", group: "Current Liabilities", balance: 218_000,   isHeader: false },
          { id: "B1e", code: "2150", name: "Patient Advance",       type: "Liability", group: "Current Liabilities", balance: 395_000,   isHeader: false },
          { id: "B1f", code: "2160", name: "Insurance Advance",     type: "Liability", group: "Current Liabilities", balance: 323_000,   isHeader: false },
        ],
      },
      {
        id: "B2", code: "2500", name: "Long-Term Liabilities", type: "Liability", group: "Liabilities",
        balance: 2_800_000, isHeader: true,
        children: [
          { id: "B2a", code: "2510", name: "Bank Loan — HDFC",     type: "Liability", group: "Long-Term Liabilities", balance: 1_800_000, isHeader: false },
          { id: "B2b", code: "2520", name: "Equipment Finance",    type: "Liability", group: "Long-Term Liabilities", balance: 1_000_000, isHeader: false },
        ],
      },
    ],
  },
  {
    id: "C", code: "3000", name: "Equity", type: "Equity", group: "Equity",
    balance: 7_560_000, isHeader: true,
    children: [
      { id: "C1", code: "3100", name: "Capital Account",      type: "Equity", group: "Equity", balance: 5_000_000, isHeader: false },
      { id: "C2", code: "3200", name: "Retained Earnings",    type: "Equity", group: "Equity", balance: 2_560_000, isHeader: false },
    ],
  },
  {
    id: "D", code: "4000", name: "Revenue", type: "Revenue", group: "Revenue",
    balance: 4_230_000, isHeader: true,
    children: [
      { id: "D1", code: "4100", name: "OPD Revenue",           type: "Revenue", group: "Revenue", balance: 820_000,   isHeader: false },
      { id: "D2", code: "4200", name: "IPD Revenue",           type: "Revenue", group: "Revenue", balance: 1_480_000, isHeader: false },
      { id: "D3", code: "4300", name: "Lab & Diagnostics",     type: "Revenue", group: "Revenue", balance: 490_000,   isHeader: false },
      { id: "D4", code: "4400", name: "Pharmacy Revenue",      type: "Revenue", group: "Revenue", balance: 380_000,   isHeader: false },
      { id: "D5", code: "4500", name: "Radiology Revenue",     type: "Revenue", group: "Revenue", balance: 312_000,   isHeader: false },
      { id: "D6", code: "4600", name: "Procedure Revenue",     type: "Revenue", group: "Revenue", balance: 748_000,   isHeader: false },
    ],
  },
  {
    id: "E", code: "5000", name: "Expenses", type: "Expense", group: "Expenses",
    balance: 2_638_000, isHeader: true,
    children: [
      { id: "E1", code: "5100", name: "Salaries & Wages",      type: "Expense", group: "Expenses", balance: 1_318_000, isHeader: false },
      { id: "E2", code: "5200", name: "Medical Supplies",      type: "Expense", group: "Expenses", balance: 528_000,   isHeader: false },
      { id: "E3", code: "5300", name: "Utilities",             type: "Expense", group: "Expenses", balance: 264_000,   isHeader: false },
      { id: "E4", code: "5400", name: "Equipment Maintenance", type: "Expense", group: "Expenses", balance: 128_000,   isHeader: false },
      { id: "E5", code: "5500", name: "Housekeeping",          type: "Expense", group: "Expenses", balance: 96_000,    isHeader: false },
      { id: "E6", code: "5600", name: "Depreciation",          type: "Expense", group: "Expenses", balance: 148_000,   isHeader: false },
      { id: "E7", code: "5700", name: "Admin & Misc",          type: "Expense", group: "Expenses", balance: 156_000,   isHeader: false },
    ],
  },
];

// Ledger entries for account "1120" (Bank — HDFC OPS)
const LEDGER_ENTRIES: Record<string, JournalEntry[]> = {
  "A1b": [
    { id: "JE-1148", date: "22 May '26", narration: "Insurance receipt — Star Health INV-0842",  ref: "PAY-2026-1148", refType: "BANK",    debit: 84_500,  credit: 0,      balance: 1_820_000 },
    { id: "JE-1147", date: "22 May '26", narration: "Vendor payment — Medline Surgical",         ref: "PAY-2026-1147", refType: "VENDOR",  debit: 0,       credit: 48_200, balance: 1_735_500 },
    { id: "JE-1146", date: "21 May '26", narration: "Insurance receipt — Aditya Birla INV-0838", ref: "PAY-2026-1146", refType: "BANK",    debit: 124_000, credit: 0,      balance: 1_783_700 },
    { id: "JE-1145", date: "21 May '26", narration: "Salary transfer — May 2026",                ref: "PAY-2026-1145", refType: "PAYROLL", debit: 0,       credit: 382_000,balance: 1_659_700 },
    { id: "JE-1144", date: "21 May '26", narration: "Govt scheme receipt — Ayushman INV-0837",   ref: "PAY-2026-1144", refType: "BANK",    debit: 18_500,  credit: 0,      balance: 2_041_700 },
    { id: "JE-1143", date: "20 May '26", narration: "Utility bills — May 2026",                  ref: "PAY-2026-1143", refType: "VENDOR",  debit: 0,       credit: 24_600, balance: 2_023_200 },
    { id: "JE-1142", date: "20 May '26", narration: "Insurance receipt — ICICI Lombard INV-0833",ref: "PAY-2026-1142", refType: "BANK",    debit: 78_000,  credit: 0,      balance: 2_047_800 },
    { id: "JE-1141", date: "19 May '26", narration: "Equipment purchase — Philips Healthcare",   ref: "PAY-2026-1141", refType: "VENDOR",  debit: 0,       credit: 95_000, balance: 1_969_800 },
  ],
  "D1": [
    { id: "JE-0841", date: "22 May '26", narration: "OPD collection — 18 bills (Morning shift)",  ref: "OPD-BATCH-0841", refType: "OPD",  debit: 0, credit: 81_400, balance: 820_000 },
    { id: "JE-0839", date: "21 May '26", narration: "OPD collection — 22 bills (Full day)",       ref: "OPD-BATCH-0839", refType: "OPD",  debit: 0, credit: 96_200, balance: 738_600 },
    { id: "JE-0837", date: "20 May '26", narration: "OPD collection — 19 bills",                  ref: "OPD-BATCH-0837", refType: "OPD",  debit: 0, credit: 78_100, balance: 642_400 },
    { id: "JE-0835", date: "19 May '26", narration: "OPD collection — 16 bills",                  ref: "OPD-BATCH-0835", refType: "OPD",  debit: 0, credit: 62_800, balance: 564_300 },
  ],
};

const BALANCE_TREND = [
  { month: "Nov",  assets: 10.2, liabilities: 4.1 },
  { month: "Dec",  assets: 10.6, liabilities: 4.3 },
  { month: "Jan",  assets: 11.1, liabilities: 4.5 },
  { month: "Feb",  assets: 11.4, liabilities: 4.6 },
  { month: "Mar",  assets: 11.8, liabilities: 4.7 },
  { month: "Apr",  assets: 12.1, liabilities: 4.8 },
  { month: "May",  assets: 12.48,liabilities: 4.92 },
];

const REF_TYPE_COLORS: Record<JournalRef, string> = {
  OPD:     "bg-muted text-foreground/60",
  IPD:     "bg-muted text-foreground/60",
  PAYROLL: "bg-amber-500/10 text-amber-600",
  VENDOR:  "bg-rose-500/10 text-destructive",
  BANK:    "bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
  ADJ:     "bg-muted text-foreground/60",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Math.abs(n));

const fmtCr = (n: number) =>
  n >= 10_000_000 ? `₹${(n / 10_000_000).toFixed(2)}Cr` :
  n >= 100_000    ? `₹${(n / 100_000).toFixed(1)}L`     :
  n >= 1_000      ? `₹${(n / 1_000).toFixed(0)}K`       : `₹${n}`;

function flattenAccounts(tree: Account[]): Account[] {
  const result: Account[] = [];
  function walk(accs: Account[]) {
    for (const a of accs) {
      result.push(a);
      if (a.children) walk(a.children);
    }
  }
  walk(tree);
  return result;
}

const ALL_ACCOUNTS = flattenAccounts(ACCOUNTS_TREE);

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
          <span className="font-mono font-bold" style={{ color: p.color }}>₹{p.value.toFixed(2)}Cr</span>
        </div>
      ))}
    </div>
  );
}

// ─── Account type badge ───────────────────────────────────────────────────────

function TypeBadge({ type }: { type: AccountType }) {
  const MAP: Record<AccountType, string> = {
    Asset:     "bg-muted text-foreground/60",
    Liability: "bg-rose-500/10 text-destructive",
    Equity:    "bg-amber-500/10 text-amber-600",
    Revenue:   "bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
    Expense:   "bg-muted text-foreground/60",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-[0.08em] ${MAP[type]}`}>
      {type}
    </span>
  );
}

// ─── Add Account modal ────────────────────────────────────────────────────────

function AddAccountModal({ onClose, onAdd }: {
  onClose: () => void;
  onAdd: (f: NewAccountForm) => void;
}) {
  const [form, setForm] = useState<NewAccountForm>({ code: "", name: "", type: "Asset", group: "Current Assets" });
  const valid = form.code.trim().length >= 4 && form.name.trim().length > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "oklch(0 0 0 / 0.45)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 12 }}
        transition={POP_SPRING}
        className="w-full max-w-[400px] overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
          <div>
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Finance</p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">New Account</p>
          </div>
          <button onClick={onClose} aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
            <PiX className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Account code */}
          <div>
            <label htmlFor="acc-code" className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
              Account Code
            </label>
            <input id="acc-code" type="text" placeholder="e.g. 1140"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.replace(/\D/g, "").slice(0, 6) }))}
              onFocus={(e) => { e.currentTarget.style.outlineColor = "var(--accent)"; }}
              className="h-9 w-full rounded-lg border border-border/60 bg-muted px-3 font-mono text-[13px] text-foreground placeholder:font-sans placeholder:text-[12px] placeholder:text-muted-foreground/40 focus:outline focus:outline-2 focus:outline-offset-0 transition-all"
            />
          </div>

          {/* Account name */}
          <div>
            <label htmlFor="acc-name" className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
              Account Name
            </label>
            <input id="acc-name" type="text" placeholder="e.g. Petty Cash Fund"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="h-9 w-full rounded-lg border border-border/60 bg-muted px-3 font-sans text-[13px] text-foreground placeholder:text-muted-foreground/40 focus:outline focus:outline-2 focus:outline-offset-0 transition-all"
            />
          </div>

          {/* Type selector */}
          <div>
            <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Type</p>
            <div className="flex flex-wrap gap-1.5">
              {(["Asset", "Liability", "Equity", "Revenue", "Expense"] as AccountType[]).map((t) => (
                <button key={t} onClick={() => setForm((f) => ({ ...f, type: t }))}
                  aria-pressed={form.type === t}
                  className={`rounded-lg border px-3 py-1.5 font-sans text-[11px] font-semibold transition-colors ${
                    form.type === t
                      ? "border-transparent text-white"
                      : "border-border/60 bg-muted text-foreground/60 hover:text-foreground"
                  }`}
                  style={form.type === t ? { background: "var(--accent)" } : {}}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button onClick={onClose}
              className="flex-1 rounded-lg border border-border/60 bg-muted py-2 font-sans text-[12px] font-semibold text-foreground/60 transition-colors hover:text-foreground">
              Cancel
            </button>
            <button onClick={() => { if (valid) { onAdd(form); onClose(); } }}
              disabled={!valid}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 font-sans text-[12px] font-bold text-white transition-opacity disabled:opacity-30"
              style={{ background: "var(--accent)" }}>
              <PiCheckCircle className="size-3.5" aria-hidden="true" /> Add Account
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Account tree row ─────────────────────────────────────────────────────────

function AccountRow({
  account, depth, expanded, onToggle, selected, onSelect,
}: {
  account:  Account;
  depth:    number;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  selected: Account | null;
  onSelect: (a: Account) => void;
}) {
  const isOpen     = expanded.has(account.id);
  const isSelected = selected?.id === account.id;
  const typeColor: Record<AccountType, string> = {
    Asset:     "var(--accent)",
    Liability: "oklch(0.52 0.22 15)",
    Equity:    "oklch(0.75 0.18 75)",
    Revenue:   "oklch(0.55 0.17 148)",
    Expense:   "oklch(0.52 0 0)",
  };

  return (
    <>
      <motion.button
        onClick={() => {
          if (account.children) onToggle(account.id);
          if (!account.isHeader) onSelect(account);
        }}
        whileHover={{ x: 1 }} transition={SPRING_HOVER}
        className={`group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors ${
          isSelected ? "bg-foreground/5" : "hover:bg-muted/50"
        }`}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
        aria-label={account.name}
      >
        {/* Toggle / leaf indicator */}
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          {account.children ? (
            <motion.span animate={{ rotate: isOpen ? 90 : 0 }} transition={{ duration: 0.15 }}>
              <PiCaretRight className="size-3 text-muted-foreground" aria-hidden="true" />
            </motion.span>
          ) : (
            <span className="h-1 w-1 rounded-full" style={{ background: typeColor[account.type] }} />
          )}
        </span>

        {/* Code */}
        <span className="w-10 shrink-0 font-mono text-[9.5px] tabular-nums text-muted-foreground">{account.code}</span>

        {/* Name */}
        <span className={`flex-1 truncate font-sans ${account.isHeader ? "text-[11.5px] font-bold text-foreground" : "text-[11px] text-foreground/80"}`}>
          {account.name}
        </span>

        {/* Balance */}
        {!account.isHeader && (
          <span className={`shrink-0 font-mono text-[10.5px] font-bold tabular-nums ${
            account.balance < 0 ? "text-destructive" : "text-foreground"
          }`}>
            {account.balance < 0 ? `(${fmtCr(Math.abs(account.balance))})` : fmtCr(account.balance)}
          </span>
        )}
        {account.isHeader && (
          <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-muted-foreground">
            {fmtCr(account.balance)}
          </span>
        )}

        {isSelected && (
          <span className="ml-1 h-4 w-[3px] shrink-0 rounded-full" style={{ background: "var(--accent)" }} />
        )}
      </motion.button>

      {/* Children */}
      <AnimatePresence initial={false}>
        {isOpen && account.children && (
          <motion.div
            key="children"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
          >
            {account.children.map((child) => (
              <AccountRow
                key={child.id}
                account={child}
                depth={depth + 1}
                expanded={expanded}
                onToggle={onToggle}
                selected={selected}
                onSelect={onSelect}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Periods ─────────────────────────────────────────────────────────────────

const PERIODS = ["MTD", "QTD", "YTD", "FY 2025-26"] as const;

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ChartOfAccountsPage() {
  const [period,    setPeriod]    = useState<typeof PERIODS[number]>("MTD");
  const [expanded,  setExpanded]  = useState<Set<string>>(new Set(["A", "B", "C", "D", "E", "A1", "B1", "D"]));
  const [selected,  setSelected]  = useState<Account | null>(ALL_ACCOUNTS.find((a) => a.id === "A1b") ?? null);
  const [search,    setSearch]    = useState("");
  const [showModal, setShowModal] = useState(false);
  const [accounts,  setAccounts]  = useState<Account[]>(ACCOUNTS_TREE);

  const totalAssets      = ACCOUNTS_TREE.find((a) => a.id === "A")?.balance ?? 0;
  const totalLiabilities = ACCOUNTS_TREE.find((a) => a.id === "B")?.balance ?? 0;
  const totalRevenue     = ACCOUNTS_TREE.find((a) => a.id === "D")?.balance ?? 0;
  const netEquity        = totalAssets - totalLiabilities;

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleAddAccount(form: NewAccountForm) {
    // In a real app this would call an API; here we just show success UI
    void form;
  }

  const filteredTree = useMemo(() => {
    if (!search.trim()) return accounts;
    const q = search.toLowerCase();
    function filterTree(accs: Account[]): Account[] {
      return accs
        .map((a) => ({
          ...a,
          children: a.children ? filterTree(a.children) : undefined,
        }))
        .filter((a) =>
          a.name.toLowerCase().includes(q) ||
          a.code.includes(q) ||
          (a.children && a.children.length > 0)
        );
    }
    return filterTree(accounts);
  }, [search, accounts]);

  const ledgerEntries = selected ? (LEDGER_ENTRIES[selected.id] ?? []) : [];

  const totalDebits  = ledgerEntries.reduce((s, e) => s + e.debit, 0);
  const totalCredits = ledgerEntries.reduce((s, e) => s + e.credit, 0);

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Finance › Chart of Accounts
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            Chart of Accounts
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            General ledger · {ALL_ACCOUNTS.filter((a) => !a.isHeader).length} accounts · FY 2025-26
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-full border border-border/50 bg-card p-0.5">
            {PERIODS.map((p) => (
              <button key={p} onClick={() => setPeriod(p)} aria-pressed={period === p}
                className={`rounded-full px-3 py-1 font-sans text-[11px] font-semibold transition-colors ${
                  period === p ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                }`}>{p}</button>
            ))}
          </div>
          <button
            onClick={() => setShowModal(true)}
            aria-label="Add new account"
            className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiPlus className="size-3.5" aria-hidden="true" /> Add Account
          </button>
          <button
            aria-label="Export chart of accounts"
            className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard eyebrow="Total Assets"      value={fmtCr(totalAssets)}      delta="+3.2%"  positive icon={PiBank}        accent />
        <KpiCard eyebrow="Total Liabilities" value={fmtCr(totalLiabilities)} delta="+1.8%"  positive={false} icon={PiReceipt} />
        <KpiCard eyebrow="Net Equity"        value={fmtCr(netEquity)}        delta="+4.1%"  positive icon={PiChartBar} />
        <KpiCard eyebrow="Revenue MTD"       value={fmtCr(totalRevenue)}     delta="+11.4%" positive icon={PiCurrencyInr} />
      </div>

      {/* ── Main 5-col grid ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

        {/* ── LEFT: Account tree — 2/5 ── */}
        <div className="flex flex-col gap-4 lg:col-span-2">

          {/* Account browser card */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card">
            {/* Card header */}
            <div className="flex items-center justify-between border-b border-border/40 px-4 py-3.5">
              <div>
                <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
                  Account Tree
                </p>
                <p className="mt-0.5 font-display text-[13px] font-bold text-foreground">General Ledger Accounts</p>
              </div>
              <button onClick={() => setShowModal(true)} aria-label="Add account"
                className="flex items-center gap-1 rounded-full border border-border/60 bg-muted px-2.5 py-1 font-sans text-[10px] font-semibold text-foreground/60 transition-colors hover:text-foreground">
                <PiPlus className="size-3" aria-hidden="true" /> New
              </button>
            </div>

            {/* Search */}
            <div className="border-b border-border/30 px-4 py-2.5">
              <div className="relative">
                <PiMagnifyingGlass className="absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input type="search" placeholder="Search accounts…" value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search accounts"
                  className="h-8 w-full rounded-lg border border-border/60 bg-muted pl-7 pr-3 font-sans text-[11px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
              </div>
            </div>

            {/* Column labels */}
            <div className="grid grid-cols-[1fr_auto] border-b border-border/30 px-4 py-1.5">
              <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.12em] text-foreground/30">Account</p>
              <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.12em] text-foreground/30">Balance</p>
            </div>

            {/* Tree */}
            <div className="max-h-[480px] overflow-y-auto p-2">
              {filteredTree.map((root) => (
                <AccountRow
                  key={root.id}
                  account={root}
                  depth={0}
                  expanded={expanded}
                  onToggle={toggleExpand}
                  selected={selected}
                  onSelect={setSelected}
                />
              ))}
            </div>

            {/* Footer summary */}
            <div className="border-t border-border/40 px-4 py-2.5">
              <div className="flex items-center justify-between">
                <span className="font-sans text-[9px] text-muted-foreground">
                  {ALL_ACCOUNTS.filter((a) => !a.isHeader).length} accounts total
                </span>
                <button onClick={() => {
                  const allIds = ALL_ACCOUNTS.filter((a) => a.children).map((a) => a.id);
                  setExpanded(expanded.size > 0 ? new Set() : new Set(allIds));
                }}
                  className="font-sans text-[10px] font-semibold text-foreground/50 transition-colors hover:text-foreground">
                  {expanded.size > 0 ? "Collapse all" : "Expand all"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Ledger + chart — 3/5 ── */}
        <div className="flex flex-col gap-4 lg:col-span-3">

          {/* Balance trend chart */}
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
                  Balance Sheet Trend
                </p>
                <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Assets vs Liabilities — 7 Months</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent)" }} />
                  Assets
                </span>
                <span className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  Liabilities
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={BALANCE_TREND} margin={{ top: 0, right: 4, left: -20, bottom: 0 }} barGap={3} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="month" tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${v}Cr`} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                <Bar dataKey="assets"      name="Assets"      radius={[4, 4, 0, 0]} fill="var(--accent)"     fillOpacity={0.85} />
                <Bar dataKey="liabilities" name="Liabilities" radius={[4, 4, 0, 0]} fill="oklch(0.52 0.22 15)" fillOpacity={0.65} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Account Ledger */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div>
                  <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
                    Account Ledger
                  </p>
                  {selected ? (
                    <div className="mt-0.5 flex items-center gap-2">
                      <p className="font-display text-[13px] font-bold text-foreground">{selected.name}</p>
                      <span className="font-mono text-[9px] text-muted-foreground">{selected.code}</span>
                      <TypeBadge type={selected.type} />
                    </div>
                  ) : (
                    <p className="mt-0.5 font-display text-[13px] font-bold text-foreground">Select an account</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {selected && (
                  <span className="font-mono text-[13px] font-black text-foreground tabular-nums">
                    {fmtINR(selected.balance)}
                  </span>
                )}
                <button aria-label="Export ledger"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  <PiDownloadSimple className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {selected && ledgerEntries.length > 0 ? (
              <>
                {/* Table header */}
                <div className="grid grid-cols-[80px_1fr_120px_80px_80px_90px] gap-3 border-b border-border/30 px-5 py-2">
                  {["Ref", "Narration", "Reference", "Debit", "Credit", "Balance"].map((h) => (
                    <p key={h} className="font-sans text-[8.5px] font-bold uppercase tracking-[0.12em] text-foreground/30">{h}</p>
                  ))}
                </div>

                {/* Rows */}
                {ledgerEntries.map((entry, i) => (
                  <motion.div key={entry.id}
                    initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.025 }}
                    className={`grid grid-cols-[80px_1fr_120px_80px_80px_90px] items-center gap-3 border-b border-border/25 last:border-0 px-5 py-3 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                    <div>
                      <p className="font-mono text-[9.5px] font-bold text-foreground/45">{entry.id}</p>
                      <p className="font-mono text-[8.5px] tabular-nums text-muted-foreground/60">{entry.date}</p>
                    </div>
                    <p className="truncate font-sans text-[11px] text-foreground/80">{entry.narration}</p>
                    <span className={`inline-flex items-center gap-1 self-start rounded-md px-1.5 py-0.5 font-mono text-[8.5px] font-semibold ${REF_TYPE_COLORS[entry.refType]}`}>
                      {entry.refType}
                    </span>
                    <span className={`text-right font-mono text-[11px] font-bold tabular-nums ${entry.debit > 0 ? "text-foreground" : "text-foreground/20"}`}>
                      {entry.debit > 0 ? fmtINR(entry.debit) : "—"}
                    </span>
                    <span className={`text-right font-mono text-[11px] font-bold tabular-nums ${entry.credit > 0 ? "text-destructive" : "text-foreground/20"}`}>
                      {entry.credit > 0 ? fmtINR(entry.credit) : "—"}
                    </span>
                    <span className="text-right font-mono text-[11px] font-bold tabular-nums text-foreground">
                      {fmtINR(entry.balance)}
                    </span>
                  </motion.div>
                ))}

                {/* Footer totals */}
                <div className="grid grid-cols-[80px_1fr_120px_80px_80px_90px] items-center gap-3 border-t border-border/40 bg-muted/10 px-5 py-2.5">
                  <span className="col-span-3 font-sans text-[10px] font-bold text-foreground/50">Period Totals</span>
                  <span className="text-right font-mono text-[11px] font-bold tabular-nums" style={{ color: "var(--accent)" }}>
                    {fmtINR(totalDebits)}
                  </span>
                  <span className="text-right font-mono text-[11px] font-bold tabular-nums text-destructive">
                    {fmtINR(totalCredits)}
                  </span>
                  <span className="text-right font-mono text-[11px] font-bold tabular-nums text-foreground">
                    {fmtINR(selected.balance)}
                  </span>
                </div>
              </>
            ) : selected ? (
              <div className="flex flex-col items-center gap-2 py-12 text-center">
                <PiBookOpen className="size-8 text-muted-foreground/30" aria-hidden="true" />
                <p className="font-sans text-[12px] text-muted-foreground">No transactions for this period</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-12 text-center">
                <PiCaretDown className="size-8 text-muted-foreground/30" aria-hidden="true" />
                <p className="font-sans text-[13px] font-semibold text-foreground/50">Select an account</p>
                <p className="font-sans text-[11px] text-muted-foreground">Click any leaf account in the tree to view its ledger</p>
              </div>
            )}
          </div>

          {/* Account type summary */}
          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="border-b border-border/40 px-5 py-3.5">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Summary</p>
              <p className="mt-0.5 font-display text-[13px] font-bold text-foreground">Account Type Balances</p>
            </div>
            <table className="w-full text-left" aria-label="Account type summary">
              <thead>
                <tr className="border-b border-border/40">
                  {["Type", "Accounts", "Total Balance", "Movement MTD", ""].map((h) => (
                    <th key={h} scope="col"
                      className="px-5 py-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {([
                  { type: "Asset"     as AccountType, count: 12, balance: totalAssets,      delta: "+3.2%", positive: true  },
                  { type: "Liability" as AccountType, count: 8,  balance: totalLiabilities, delta: "+1.8%", positive: false },
                  { type: "Equity"    as AccountType, count: 2,  balance: netEquity,        delta: "+4.1%", positive: true  },
                  { type: "Revenue"   as AccountType, count: 6,  balance: totalRevenue,     delta: "+11.4%",positive: true  },
                  { type: "Expense"   as AccountType, count: 7,  balance: 2_638_000,        delta: "+2.3%", positive: false },
                ]).map((row, i) => (
                  <tr key={row.type}
                    className={`border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                    <td className="px-5 py-2.5"><TypeBadge type={row.type} /></td>
                    <td className="px-5 py-2.5">
                      <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{row.count}</span>
                    </td>
                    <td className="px-5 py-2.5">
                      <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtCr(row.balance)}</span>
                    </td>
                    <td className="px-5 py-2.5">
                      <TrendBadge delta={row.delta} positive={row.positive} />
                    </td>
                    <td className="px-5 py-2.5">
                      {row.type === "Asset" ? (
                        <PiArrowLineUpRight className="size-3.5 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <PiArrowLineDownLeft className="size-3.5 text-muted-foreground/40" aria-hidden="true" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
              <span className="font-sans text-[10px] text-muted-foreground">
                35 accounts · Accounting method: <span className="font-mono font-semibold text-foreground">Accrual</span>
              </span>
              <button aria-label="Export summary"
                className="flex items-center gap-1 font-sans text-[10px] font-semibold text-foreground/50 transition-colors hover:text-foreground">
                <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Add Account modal ── */}
      <AnimatePresence>
        {showModal && (
          <AddAccountModal
            onClose={() => setShowModal(false)}
            onAdd={handleAddAccount}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
