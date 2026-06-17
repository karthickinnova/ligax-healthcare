"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import QRCode from "react-qr-code";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiReceipt,
  PiX, PiPrinter, PiDownloadSimple, PiClock, PiWarning,
  PiCurrencyInr, PiCreditCard, PiQrCode, PiBank, PiMoney,
  PiCheckCircle, PiArrowLineUpRight, PiArrowLineDownLeft,
  PiArrowsLeftRight, PiFunnel, PiPlus, PiCalendar,
  PiPercent, PiShield, PiHospital, PiStethoscope, PiFlask,
  PiPill, PiScissors, PiArrowLeft,
} from "react-icons/pi";
import { SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type PayMode      = "Cash" | "Card" | "UPI" | "NEFT" | "RTGS" | "Insurance" | "Cheque";
type PayDirection = "incoming" | "outgoing" | "refund";
type PayStatus    = "completed" | "pending" | "failed" | "processing";

interface Payment {
  id:        string;
  direction: PayDirection;
  ref:       string;
  refType:   "OPD" | "IPD" | "Payroll" | "Vendor" | "Insurance" | "Refund" | "Utility";
  party:     string;
  amount:    number;
  mode:      PayMode;
  status:    PayStatus;
  date:      string;
  time:      string;
  cashier?:  string;
  remarks?:  string;
}

// ─── Static data ──────────────────────────────────────────────────────────────

const PAYMENTS: Payment[] = [
  { id: "PAY-2026-1158", direction: "incoming", ref: "OPD-2026-1842", refType: "OPD",       party: "Arun Sharma",              amount: 4850,   mode: "UPI",       status: "completed",  date: "22 May '26", time: "09:14", cashier: "Preethi K" },
  { id: "PAY-2026-1157", direction: "incoming", ref: "IPD-2026-0375", refType: "Insurance",  party: "Aditya Birla Health Ins.", amount: 50000,  mode: "NEFT",      status: "completed",  date: "22 May '26", time: "09:41", cashier: "System"    },
  { id: "PAY-2026-1156", direction: "outgoing", ref: "PO-2026-0425",  refType: "Vendor",     party: "Medline Surgical Supplies",amount: 48200,  mode: "RTGS",      status: "completed",  date: "22 May '26", time: "10:00", cashier: "Finance"   },
  { id: "PAY-2026-1155", direction: "incoming", ref: "OPD-2026-1840", refType: "OPD",        party: "Rajesh Kumar",             amount: 2150,   mode: "Cash",      status: "completed",  date: "22 May '26", time: "10:30", cashier: "Preethi K" },
  { id: "PAY-2026-1154", direction: "incoming", ref: "OPD-2026-1838", refType: "Insurance",  party: "Star Health Insurance",   amount: 4050,   mode: "NEFT",      status: "processing", date: "22 May '26", time: "11:05", cashier: "System"    },
  { id: "PAY-2026-1153", direction: "incoming", ref: "OPD-2026-1837", refType: "OPD",        party: "Kavitha Raghunathan",     amount: 1050,   mode: "UPI",       status: "completed",  date: "22 May '26", time: "11:22", cashier: "Rajan M"   },
  { id: "PAY-2026-1152", direction: "refund",   ref: "OPD-2026-1810", refType: "Refund",     party: "Suresh Babu",             amount: 500,    mode: "Cash",      status: "completed",  date: "22 May '26", time: "11:48", cashier: "Preethi K" },
  { id: "PAY-2026-1151", direction: "incoming", ref: "IPD-2026-0391", refType: "IPD",        party: "Krishnakumar Iyer",       amount: 30000,  mode: "Card",      status: "completed",  date: "22 May '26", time: "12:05", cashier: "Rajan M"   },
  { id: "PAY-2026-1150", direction: "outgoing", ref: "UTIL-MAY-26",   refType: "Utility",    party: "TNEB Electricity Board",  amount: 24600,  mode: "Cheque",    status: "pending",    date: "22 May '26", time: "13:00", cashier: "Finance"   },
  { id: "PAY-2026-1149", direction: "incoming", ref: "IPD-2026-0381", refType: "IPD",        party: "Deepa Suresh (Advance)",  amount: 15000,  mode: "Cash",      status: "completed",  date: "22 May '26", time: "14:12", cashier: "Preethi K" },
  { id: "PAY-2026-1148", direction: "incoming", ref: "IPD-2026-0391", refType: "Insurance",  party: "ICICI Lombard GIC",       amount: 78000,  mode: "NEFT",      status: "completed",  date: "21 May '26", time: "09:30", cashier: "System"    },
  { id: "PAY-2026-1147", direction: "outgoing", ref: "SALARY-MAY-26", refType: "Payroll",    party: "Staff Payroll — May '26", amount: 382000, mode: "RTGS",      status: "completed",  date: "21 May '26", time: "10:00", cashier: "Finance"   },
  { id: "PAY-2026-1146", direction: "incoming", ref: "IPD-2026-0375", refType: "IPD",        party: "Vinod Menon",             amount: 50000,  mode: "Card",      status: "completed",  date: "21 May '26", time: "14:20", cashier: "Rajan M"   },
  { id: "PAY-2026-1145", direction: "outgoing", ref: "PO-2026-0421",  refType: "Vendor",     party: "Philips Healthcare",      amount: 95000,  mode: "RTGS",      status: "completed",  date: "20 May '26", time: "11:00", cashier: "Finance"   },
];

const MODE_BREAKDOWN = [
  { mode: "UPI",       today: 52400,  mtd: 624000  },
  { mode: "Cash",      today: 36800,  mtd: 441600  },
  { mode: "NEFT",      today: 132050, mtd: 1584600 },
  { mode: "Card",      today: 31050,  mtd: 372600  },
  { mode: "Insurance", today: 82050,  mtd: 984600  },
  { mode: "RTGS",      today: 0,      mtd: 477000  },
];

const DAILY_COLLECTION = [
  { day: "Mon",  incoming: 84000,  outgoing: 48200  },
  { day: "Tue",  incoming: 126000, outgoing: 95000  },
  { day: "Wed",  incoming: 98000,  outgoing: 24600  },
  { day: "Thu",  incoming: 142000, outgoing: 382000 },
  { day: "Fri",  incoming: 284000, outgoing: 72000  },
  { day: "Sat",  incoming: 198000, outgoing: 38400  },
  { day: "Today",incoming: 185100, outgoing: 72800  },
];

const CASH_DRAWER = [
  { denom: "₹2000", qty: 12, total: 24000 },
  { denom: "₹500",  qty: 46, total: 23000 },
  { denom: "₹200",  qty: 18, total: 3600  },
  { denom: "₹100",  qty: 34, total: 3400  },
  { denom: "₹50",   qty: 16, total: 800   },
  { denom: "Coins", qty: 1,  total: 235   },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const fmtShort = (n: number) =>
  n >= 100_000 ? `₹${(n / 100_000).toFixed(2)}L` :
  n >= 1_000   ? `₹${(n / 1_000).toFixed(1)}K`   : `₹${n}`;

// ─── Sub-components ───────────────────────────────────────────────────────────

function TrendBadge({ delta, positive }: { delta: string; positive: boolean }) {
  return (
    <span className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-bold ${positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
      {positive ? <PiArrowUp className="size-2.5" aria-hidden="true" /> : <PiArrowDown className="size-2.5" aria-hidden="true" />}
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
      <p className="font-mono text-[22px] font-black leading-none tracking-[-0.03em]"
         style={{ color: accent ? "var(--accent)" : "var(--foreground)" }}>{value}</p>
      {sub && <p className="font-sans text-[10px] text-muted-foreground">{sub}</p>}
      <div className="flex items-center gap-1.5">
        <TrendBadge delta={delta} positive={positive} />
        <span className="font-sans text-[9px] text-muted-foreground">vs yesterday</span>
      </div>
    </div>
  );
}

const MODE_ICON: Record<PayMode, React.ComponentType<{ className?: string }>> = {
  Cash:      PiMoney,
  Card:      PiCreditCard,
  UPI:       PiQrCode,
  NEFT:      PiBank,
  RTGS:      PiBank,
  Insurance: PiShield,
  Cheque:    PiReceipt,
};

function ModeChip({ mode }: { mode: PayMode }) {
  const Icon = MODE_ICON[mode];
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[9px] font-semibold text-muted-foreground">
      <Icon className="size-3" aria-hidden="true" />{mode}
    </span>
  );
}

function StatusDot({ status }: { status: PayStatus }) {
  const MAP: Record<PayStatus, { label: string; cls: string }> = {
    completed:  { label: "Done",       cls: "bg-emerald-600 text-white"     },
    pending:    { label: "Pending",    cls: "bg-muted text-foreground/55"   },
    processing: { label: "Processing", cls: "bg-amber-500 text-white"       },
    failed:     { label: "Failed",     cls: "bg-destructive text-white"     },
  };
  const { label, cls } = MAP[status];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${cls}`}>{label}</span>;
}

function DirectionIcon({ direction }: { direction: PayDirection }) {
  if (direction === "incoming") return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/30">
      <PiArrowLineDownLeft className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-label="Incoming payment" />
    </div>
  );
  if (direction === "refund") return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-950/30">
      <PiArrowsLeftRight className="size-3.5 text-amber-500" aria-label="Refund" />
    </div>
  );
  return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-destructive/10">
      <PiArrowLineUpRight className="size-3.5 text-destructive" aria-label="Outgoing payment" />
    </div>
  );
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 text-[11px]">
      <p className="mb-1 font-sans font-semibold text-foreground">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <span className="font-sans text-muted-foreground">{p.name}</span>
          <span className="font-mono font-bold" style={{ color: p.color }}>{fmtShort(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

// ─── UPI Bill data ────────────────────────────────────────────────────────────

interface UPIBillLine { category: string; desc: string; qty: number; rate: number; amount: number; }
interface UPIBill {
  id: string; type: "IPD" | "OPD"; patient: string; mrn: string;
  doctor: string; date: string; ward?: string; payer: string;
  gross: number; discount: number; advance: number; balance: number;
  lines: UPIBillLine[];
}

const BILL_CAT_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  Room: PiHospital, Nursing: PiStethoscope, Doctor: PiStethoscope,
  Lab: PiFlask, Pharmacy: PiPill, Procedures: PiScissors,
  Radiology: PiFlask, Misc: PiReceipt,
  Consultation: PiStethoscope, Investigation: PiFlask, Medicines: PiPill,
};

const UPI_BILLS: UPIBill[] = [
  // ── IPD accounts ──
  {
    id: "IPD-2026-0391", type: "IPD", patient: "Krishnakumar Iyer", mrn: "MRN-104190",
    doctor: "Dr. Rajan Pillai", date: "17 May '26", ward: "Cardiology",
    payer: "ICICI Lombard (TPA)", gross: 142000, discount: 0, advance: 50000, balance: 92000,
    lines: [
      { category: "Room",       desc: "Cardiology Ward — Semi-Private (5 days)", qty: 5,  rate: 4500,  amount: 22500 },
      { category: "Procedures", desc: "Primary PCI + Coronary Stenting",         qty: 1,  rate: 65000, amount: 65000 },
      { category: "Doctor",     desc: "Cardiologist Visit Charges",              qty: 5,  rate: 2000,  amount: 10000 },
      { category: "Lab",        desc: "Troponin + ABG + Coagulation Profile",    qty: 3,  rate: 1800,  amount: 5400  },
      { category: "Pharmacy",   desc: "Thrombolytics, Anticoagulants, Cardiac",  qty: 1,  rate: 18500, amount: 18500 },
      { category: "Radiology",  desc: "Echocardiography",                        qty: 1,  rate: 2800,  amount: 2800  },
      { category: "Nursing",    desc: "ICU Nursing (2 days)",                    qty: 2,  rate: 2500,  amount: 5000  },
      { category: "Misc",       desc: "Admission & Consumables",                 qty: 1,  rate: 12800, amount: 12800 },
    ],
  },
  {
    id: "IPD-2026-0389", type: "IPD", patient: "Archana Balakrishnan", mrn: "MRN-104195",
    doctor: "Dr. Anand Kumar", date: "19 May '26", ward: "Orthopedics",
    payer: "HDFC Ergo (TPA)", gross: 96500, discount: 0, advance: 30000, balance: 66500,
    lines: [
      { category: "Room",       desc: "Orthopedic Ward — Private Room (3 days)", qty: 3,  rate: 5500,  amount: 16500 },
      { category: "Procedures", desc: "ORIF — Right Femur Fixation",             qty: 1,  rate: 48000, amount: 48000 },
      { category: "Doctor",     desc: "Orthopaedic Surgeon Fees",                qty: 3,  rate: 3000,  amount: 9000  },
      { category: "Lab",        desc: "Pre-op Blood Work Panel",                 qty: 1,  rate: 2200,  amount: 2200  },
      { category: "Pharmacy",   desc: "Antibiotics, Analgesics, Implants",       qty: 1,  rate: 14500, amount: 14500 },
      { category: "Radiology",  desc: "Post-op X-Ray (Bilateral)",               qty: 1,  rate: 800,   amount: 800   },
      { category: "Misc",       desc: "Admission & Consumables",                 qty: 1,  rate: 5500,  amount: 5500  },
    ],
  },
  {
    id: "IPD-2026-0381", type: "IPD", patient: "Deepa Suresh", mrn: "MRN-104218",
    doctor: "Dr. Kavitha Srinivas", date: "21 May '26", ward: "Gynecology",
    payer: "Self-Pay", gross: 38500, discount: 0, advance: 15000, balance: 23500,
    lines: [
      { category: "Room",       desc: "Maternity Ward — Semi-Private (1 day)",   qty: 1,  rate: 4000,  amount: 4000  },
      { category: "Procedures", desc: "LSCS (Caesarean Section)",                qty: 1,  rate: 22000, amount: 22000 },
      { category: "Doctor",     desc: "Gynaecologist + Anaesthetist Fees",       qty: 1,  rate: 8000,  amount: 8000  },
      { category: "Pharmacy",   desc: "Post-op Medications",                     qty: 1,  rate: 2500,  amount: 2500  },
      { category: "Misc",       desc: "OT + Consumables",                        qty: 1,  rate: 2000,  amount: 2000  },
    ],
  },
  // ── OPD bills ──
  {
    id: "OPD-2026-1842", type: "OPD", patient: "Arun Sharma", mrn: "MRN-204301",
    doctor: "Dr. Rajan Pillai", date: "22 May '26",
    payer: "Self-Pay", gross: 4850, discount: 0, advance: 0, balance: 4850,
    lines: [
      { category: "Consultation", desc: "Cardiology OPD Consultation",           qty: 1,  rate: 1000,  amount: 1000  },
      { category: "Investigation", desc: "12-Lead ECG",                          qty: 1,  rate: 400,   amount: 400   },
      { category: "Investigation", desc: "Cardiac Enzymes Panel",                qty: 1,  rate: 1800,  amount: 1800  },
      { category: "Radiology",    desc: "2D Echocardiography",                   qty: 1,  rate: 1200,  amount: 1200  },
      { category: "Medicines",    desc: "Aspirin + Atorvastatin (30 days)",      qty: 1,  rate: 450,   amount: 450   },
    ],
  },
  {
    id: "OPD-2026-1840", type: "OPD", patient: "Rajesh Kumar", mrn: "MRN-204298",
    doctor: "Dr. S. Murugesan", date: "22 May '26",
    payer: "Self-Pay", gross: 2150, discount: 0, advance: 0, balance: 2150,
    lines: [
      { category: "Consultation", desc: "General Medicine OPD",                  qty: 1,  rate: 500,   amount: 500   },
      { category: "Investigation", desc: "CBC + CRP + Dengue NS1",               qty: 1,  rate: 1100,  amount: 1100  },
      { category: "Medicines",    desc: "Antipyretics, Fluids prescription",     qty: 1,  rate: 550,   amount: 550   },
    ],
  },
  {
    id: "OPD-2026-1837", type: "OPD", patient: "Kavitha Raghunathan", mrn: "MRN-204290",
    doctor: "Dr. Anand Kumar", date: "22 May '26",
    payer: "Self-Pay", gross: 3200, discount: 200, advance: 1950, balance: 1050,
    lines: [
      { category: "Consultation", desc: "Orthopaedics OPD Review",               qty: 1,  rate: 800,   amount: 800   },
      { category: "Radiology",    desc: "X-Ray — Right Knee (AP + Lateral)",     qty: 2,  rate: 400,   amount: 800   },
      { category: "Procedures",  desc: "Intra-articular Injection",              qty: 1,  rate: 1200,  amount: 1200  },
      { category: "Medicines",   desc: "Pain Management Prescription",           qty: 1,  rate: 400,   amount: 400   },
    ],
  },
  {
    id: "OPD-2026-1835", type: "OPD", patient: "Murugesan Pillai", mrn: "MRN-104198",
    doctor: "Dr. S. Murugesan", date: "21 May '26",
    payer: "Ayushman Bharat", gross: 1800, discount: 1800, advance: 0, balance: 0,
    lines: [
      { category: "Consultation", desc: "Diabetology Review",                    qty: 1,  rate: 600,   amount: 600   },
      { category: "Investigation", desc: "HbA1c + RFT + Urine Microalbumin",     qty: 1,  rate: 1200,  amount: 1200  },
    ],
  },
];

const HOSPITAL_UPI = "ligaxhospital@icici";
const HOSPITAL_NAME = "LigaX%20Healthcare";

// ─── Quick UPI Payment panel ──────────────────────────────────────────────────

type UPIStep = "select" | "review" | "qr";

function QuickUPIPaymentPanel() {
  const [billType,    setBillType]    = useState<"IPD" | "OPD">("OPD");
  const [search,      setSearch]      = useState("");
  const [selectedId,  setSelectedId]  = useState<string | null>(null);
  const [amount,      setAmount]      = useState("");
  const [step,        setStep]        = useState<UPIStep>("select");
  const [confirmed,   setConfirmed]   = useState(false);
  const [countdown,   setCountdown]   = useState(180);

  const bill = UPI_BILLS.find((b) => b.id === selectedId) ?? null;

  const filteredBills = UPI_BILLS.filter((b) => {
    const matchType = b.type === billType;
    const matchSearch = search === "" ||
      b.patient.toLowerCase().includes(search.toLowerCase()) ||
      b.id.toLowerCase().includes(search.toLowerCase()) ||
      (b.ward ?? "").toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  function selectBill(id: string) {
    const b = UPI_BILLS.find((x) => x.id === id);
    if (!b) return;
    setSelectedId(id);
    setAmount(String(b.balance));
    setStep("review");
  }

  function generateQR() {
    setStep("qr");
    setCountdown(180);
    setConfirmed(false);
  }

  function confirmPayment() {
    setConfirmed(true);
  }

  function reset() {
    setSelectedId(null); setAmount(""); setStep("select");
    setSearch(""); setConfirmed(false);
  }

  // countdown timer for QR expiry
  useEffect(() => {
    if (step !== "qr" || confirmed) return;
    if (countdown <= 0) { reset(); return; }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [step, countdown, confirmed]);

  const upiString = bill
    ? `upi://pay?pa=${HOSPITAL_UPI}&pn=${HOSPITAL_NAME}&am=${amount}&tn=${encodeURIComponent(bill.id)}&cu=INR`
    : "";

  const timerPct  = (countdown / 180) * 100;
  const timerColor = countdown > 60 ? "var(--accent)" : countdown > 30 ? "#f59e0b" : "#ef4444";

  // ── Step: Confirmed ────────────────────────────────────────────────────────
  if (confirmed) return (
    <motion.div key="confirmed" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center gap-4 py-10">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}
        className="flex h-16 w-16 items-center justify-center rounded-3xl"
        style={{ background: "var(--accent)" }}>
        <PiCheckCircle className="size-8 text-white" aria-hidden="true" />
      </motion.div>
      <div className="text-center">
        <p className="font-display text-[16px] font-black text-foreground">Payment Received</p>
        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{bill?.id} · UPI</p>
      </div>
      <p className="font-mono text-[32px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
        {fmtINR(Number(amount) || 0)}
      </p>
      <p className="font-sans text-[11px] text-muted-foreground">{bill?.patient}</p>
      <div className="flex gap-2">
        <button onClick={reset}
          className="flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 font-sans text-[12px] font-semibold text-background transition-colors hover:bg-foreground/90"
          aria-label="New UPI payment">
          <PiPlus className="size-3.5" aria-hidden="true" /> New Payment
        </button>
        <button aria-label="Print receipt"
          className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-4 py-2 font-sans text-[12px] font-semibold text-foreground/70 hover:text-foreground transition-colors">
          <PiPrinter className="size-3.5" aria-hidden="true" /> Receipt
        </button>
      </div>
    </motion.div>
  );

  // ── Step: QR ───────────────────────────────────────────────────────────────
  if (step === "qr" && bill) return (
    <motion.div key="qr" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-4">
      {/* Back */}
      <button onClick={() => setStep("review")} aria-label="Back to bill review"
        className="flex items-center gap-1 font-sans text-[10.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
        <PiArrowLeft className="size-3.5" aria-hidden="true" /> Back
      </button>

      {/* Amount header */}
      <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3 text-center">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/35">Amount Due</p>
        <p className="mt-1 font-mono text-[28px] font-black leading-none tabular-nums" style={{ color: "var(--accent)" }}>
          {fmtINR(Number(amount) || 0)}
        </p>
        <p className="mt-1 font-sans text-[10.5px] text-muted-foreground">{bill.patient} · {bill.id}</p>
      </div>

      {/* QR code */}
      <div className="flex flex-col items-center gap-3 rounded-xl border border-border/50 bg-card px-5 py-5">
        <div className="rounded-xl border-4 border-foreground/8 bg-white p-3">
          <QRCode
            value={upiString}
            size={164}
            bgColor="#ffffff"
            fgColor="#0f0f0f"
            level="M"
            aria-label={`UPI QR code for payment of ${fmtINR(Number(amount))} for ${bill.id}`}
          />
        </div>

        {/* UPI details */}
        <div className="w-full space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-sans text-[9.5px] text-muted-foreground">UPI ID</span>
            <span className="font-mono text-[10.5px] font-bold text-foreground">{HOSPITAL_UPI}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-sans text-[9.5px] text-muted-foreground">Payee</span>
            <span className="font-sans text-[10.5px] font-semibold text-foreground">LigaX Healthcare</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-sans text-[9.5px] text-muted-foreground">Reference</span>
            <span className="font-mono text-[10.5px] text-foreground/60">{bill.id}</span>
          </div>
        </div>

        {/* Countdown timer */}
        <div className="w-full">
          <div className="flex items-center justify-between mb-1">
            <span className="font-sans text-[9px] text-muted-foreground">QR expires in</span>
            <span className="font-mono text-[10px] font-bold tabular-nums" style={{ color: timerColor }}>
              {String(Math.floor(countdown / 60)).padStart(2, "0")}:{String(countdown % 60).padStart(2, "0")}
            </span>
          </div>
          <div className="h-[3px] w-full rounded-full bg-border/40">
            <div className="h-full rounded-full transition-all duration-1000"
              style={{ width: `${timerPct}%`, background: timerColor }} />
          </div>
        </div>

        <p className="text-center font-sans text-[9.5px] text-muted-foreground">
          Scan with any UPI app — PhonePe, GPay, Paytm, BHIM
        </p>
      </div>

      {/* Confirm button */}
      <button onClick={confirmPayment} aria-label="Confirm payment received"
        className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-sans text-[12px] font-bold text-white transition-opacity"
        style={{ background: "var(--accent)" }}>
        <PiCheckCircle className="size-4" aria-hidden="true" />
        Mark Payment as Received
      </button>
    </motion.div>
  );

  // ── Step: Review ───────────────────────────────────────────────────────────
  if (step === "review" && bill) return (
    <motion.div key="review" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-3">
      {/* Back */}
      <button onClick={() => { setStep("select"); setSelectedId(null); }} aria-label="Back to bill selection"
        className="flex items-center gap-1 font-sans text-[10.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
        <PiArrowLeft className="size-3.5" aria-hidden="true" /> Back
      </button>

      {/* Patient info */}
      <div className="rounded-xl border border-border/50 bg-muted/30 px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-[14px] font-bold text-foreground">{bill.patient}</p>
            <p className="font-mono text-[9.5px] tabular-nums text-muted-foreground">{bill.mrn}</p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-sans text-[9.5px] font-bold ${
            bill.type === "IPD" ? "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
                                : "bg-muted text-foreground/60"
          }`}>{bill.type}</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[9.5px]">
          <div><span className="text-muted-foreground">Ref: </span><span className="font-mono font-semibold text-foreground">{bill.id}</span></div>
          <div><span className="text-muted-foreground">Date: </span><span className="text-foreground">{bill.date}</span></div>
          <div><span className="text-muted-foreground">Doctor: </span><span className="text-foreground">{bill.doctor}</span></div>
          {bill.ward && <div><span className="text-muted-foreground">Ward: </span><span className="text-foreground">{bill.ward}</span></div>}
        </div>
      </div>

      {/* Itemized charges */}
      <div>
        <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Itemised Charges</p>
        <div className="overflow-hidden rounded-xl border border-border/50">
          {bill.lines.map((line, i) => {
            const Icon = BILL_CAT_ICON[line.category] ?? PiReceipt;
            return (
              <div key={i} className={`flex items-start justify-between gap-2 px-3 py-2 ${i % 2 !== 0 ? "bg-muted/20" : ""} border-b border-border/30 last:border-0`}>
                <div className="flex items-start gap-2 min-w-0">
                  <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/55" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-sans text-[10.5px] font-semibold leading-snug text-foreground">{line.desc}</p>
                    <p className="font-sans text-[9px] text-muted-foreground">{line.category} · ×{line.qty} @ {fmtINR(line.rate)}</p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtINR(line.amount)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bill summary */}
      <div className="rounded-xl border border-border/50 bg-muted/10 px-4 py-3 space-y-1.5">
        {[
          { label: "Gross Total",  val: bill.gross,    color: ""          },
          { label: "Discount",     val: bill.discount, color: "text-emerald-600 dark:text-emerald-400", neg: true },
          { label: "Advance Paid", val: bill.advance,  color: "text-emerald-600 dark:text-emerald-400", neg: true },
        ].map(({ label, val, color, neg }) => val > 0 && (
          <div key={label} className="flex items-center justify-between">
            <span className="font-sans text-[10.5px] text-muted-foreground">{label}</span>
            <span className={`font-mono text-[11px] font-semibold tabular-nums ${color || "text-foreground"}`}>
              {neg ? "−" : ""}{fmtINR(val)}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-border/40 pt-1.5">
          <span className="font-sans text-[11px] font-bold text-foreground">Balance Due</span>
          <span className="font-mono text-[14px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
            {fmtINR(bill.balance)}
          </span>
        </div>
      </div>

      {/* Amount input */}
      <div>
        <label className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40" htmlFor="upi-amount">
          Payment Amount (₹)
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-sans text-[13px] font-semibold text-muted-foreground">₹</span>
          <input id="upi-amount" type="number" min="1" max={bill.balance}
            value={amount} onChange={(e) => setAmount(e.target.value)}
            aria-label="Payment amount in rupees"
            className="h-10 w-full rounded-lg border border-border/60 bg-muted pl-7 pr-3 text-right font-mono text-[18px] font-black text-foreground tabular-nums placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-ring" />
        </div>
        {Number(amount) < bill.balance && Number(amount) > 0 && (
          <p className="mt-1 font-sans text-[9.5px] text-amber-500">
            Partial payment — {fmtINR(bill.balance - Number(amount))} will remain outstanding
          </p>
        )}
      </div>

      {/* Payer */}
      <div>
        <p className="mb-1 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Payer</p>
        <div className="flex items-center gap-1.5 rounded-lg border border-border/40 bg-muted/30 px-3 py-2">
          <PiShield className="size-3.5 text-muted-foreground" aria-hidden="true" />
          <span className="font-sans text-[11px] text-foreground/70">{bill.payer}</span>
        </div>
      </div>

      <button
        onClick={generateQR}
        disabled={!amount || Number(amount) <= 0}
        aria-label="Generate UPI QR code for payment"
        className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white transition-opacity disabled:opacity-30"
        style={{ background: "var(--accent)" }}
      >
        <PiQrCode className="size-4" aria-hidden="true" />
        Generate UPI QR — {amount ? fmtINR(Number(amount)) : "₹0"}
      </button>
    </motion.div>
  );

  // ── Step: Select ───────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-3">
      {/* IPD / OPD toggle */}
      <div className="flex items-center gap-1.5 rounded-full bg-muted p-1">
        {(["OPD", "IPD"] as const).map((t) => (
          <button key={t} onClick={() => { setBillType(t); setSearch(""); }} aria-pressed={billType === t}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 font-sans text-[11px] font-semibold transition-all ${
              billType === t ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}>
            {t === "IPD" ? <PiHospital className="size-3.5" aria-hidden="true" /> : <PiStethoscope className="size-3.5" aria-hidden="true" />}
            {t} Bills
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <PiMagnifyingGlass className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input type="search" placeholder={`Search ${billType} bills…`} value={search} onChange={(e) => setSearch(e.target.value)}
          aria-label={`Search ${billType} bills`}
          className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-sans text-[11px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
      </div>

      {/* Bill list */}
      <div className="space-y-2 max-h-[360px] overflow-y-auto pr-0.5">
        {filteredBills.length === 0 && (
          <p className="py-6 text-center font-sans text-[11px] text-muted-foreground">No bills found</p>
        )}
        {filteredBills.map((b) => (
          <button key={b.id} onClick={() => selectBill(b.id)}
            aria-label={`Select bill ${b.id} for ${b.patient}`}
            className="group w-full rounded-xl border border-border/50 bg-card px-4 py-3 text-left transition-all hover:border-accent/50 hover:bg-muted/30">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-sans text-[12px] font-semibold text-foreground">{b.patient}</p>
                <p className="font-mono text-[9.5px] tabular-nums text-muted-foreground">{b.id} · {b.mrn}</p>
              </div>
              <div className="shrink-0 text-right">
                {b.balance > 0 ? (
                  <p className="font-mono text-[13px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
                    {fmtINR(b.balance)}
                  </p>
                ) : (
                  <span className="rounded-full bg-emerald-600 px-2 py-0.5 font-sans text-[9px] font-bold text-white">Settled</span>
                )}
                <p className="mt-0.5 font-sans text-[9.5px] text-muted-foreground">{b.date}</p>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              {b.ward && (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-sans text-[9px] text-foreground/55">
                  <PiHospital className="size-2.5" aria-hidden="true" />{b.ward}
                </span>
              )}
              <span className="font-sans text-[9.5px] text-muted-foreground">{b.doctor}</span>
              <span className="ml-auto font-sans text-[9px] text-muted-foreground">{b.lines.length} items</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const DIR_FILTERS = ["all", "incoming", "outgoing", "refund"] as const;

export default function PaymentsPage() {
  const [dirFilter, setDirFilter] = useState<typeof DIR_FILTERS[number]>("all");
  const [search,    setSearch]    = useState("");
  const [showCash,  setShowCash]  = useState(false);

  const filtered = PAYMENTS.filter((p) => {
    const matchDir  = dirFilter === "all" || p.direction === dirFilter;
    const matchSearch = search === "" ||
      p.party.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase()) ||
      p.ref.toLowerCase().includes(search.toLowerCase());
    return matchDir && matchSearch;
  });

  const todayIncoming  = PAYMENTS.filter((p) => p.date === "22 May '26" && p.direction === "incoming").reduce((s, p) => s + p.amount, 0);
  const todayOutgoing  = PAYMENTS.filter((p) => p.date === "22 May '26" && p.direction === "outgoing").reduce((s, p) => s + p.amount, 0);
  const todayRefunds   = PAYMENTS.filter((p) => p.date === "22 May '26" && p.direction === "refund").reduce((s, p) => s + p.amount, 0);
  const cashTotal      = CASH_DRAWER.reduce((s, d) => s + d.total, 0);

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Finance › Payments
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            Payments
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            Collections, disbursements, and reconciliation · 22 May 2026
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button onClick={() => setShowCash((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2 font-sans text-[12px] font-semibold text-foreground/70 transition-colors hover:text-foreground"
            aria-label="View cash drawer">
            <PiMoney className="size-4" aria-hidden="true" /> Cash Drawer
          </button>
          <button className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2 font-sans text-[12px] font-semibold text-foreground/70 transition-colors hover:text-foreground"
            aria-label="Export payment report">
            <PiDownloadSimple className="size-4" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6">
        <KpiCard eyebrow="Collected Today"  value={fmtShort(todayIncoming)}  delta="+18.2%" positive icon={PiArrowLineDownLeft} accent />
        <KpiCard eyebrow="Outgoing Today"   value={fmtShort(todayOutgoing)}  delta="+4.1%"  positive={false} icon={PiArrowLineUpRight} />
        <KpiCard eyebrow="Net Today"        value={fmtShort(todayIncoming - todayOutgoing - todayRefunds)} delta="+22.6%" positive icon={PiArrowsLeftRight} />
        <KpiCard eyebrow="Refunds"          value={fmtShort(todayRefunds)}   delta="-1"     positive icon={PiArrowsLeftRight} />
        <KpiCard eyebrow="Cash on Hand"     value={fmtShort(cashTotal)}      sub="Current drawer" delta="+₹6K" positive icon={PiMoney} />
        <KpiCard eyebrow="Pending Settle"   value="3"                        sub="Awaiting clearance" delta="-2" positive icon={PiClock} />
      </div>

      {/* ── Main: Quick Collect (2/5) + Daily chart (3/5) ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

        {/* Quick UPI Payment panel — 2/5 */}
        <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <div className="mb-4">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              UPI Collection
            </p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">Quick UPI Payment</p>
          </div>
          <QuickUPIPaymentPanel />
        </div>

        {/* Daily trend chart — 3/5 */}
        <div className="flex flex-col gap-4 lg:col-span-3">

          <div className="rounded-xl border border-border/50 bg-card p-5">
            <div className="mb-3">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
                Cash Flow
              </p>
              <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Daily Incoming vs Outgoing — This Week</p>
            </div>
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={DAILY_COLLECTION} margin={{ top: 0, right: 4, left: -18, bottom: 0 }} barSize={16} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="day" tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${v / 1000}K`} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                <Bar dataKey="incoming" name="Incoming" fill="var(--accent)" fillOpacity={0.85} radius={[3, 3, 0, 0]} />
                <Bar dataKey="outgoing" name="Outgoing" fill="#e05252"       fillOpacity={0.65} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-2 flex items-center gap-4">
              <div className="flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full" style={{ background: "var(--accent)" }} /><span className="font-sans text-[10px] text-muted-foreground">Incoming</span></div>
              <div className="flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full bg-rose-400" /><span className="font-sans text-[10px] text-muted-foreground">Outgoing</span></div>
            </div>
          </div>

          {/* Mode breakdown */}
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <div className="mb-3">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
                Payment Modes
              </p>
              <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Collection by Mode — Today</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MODE_BREAKDOWN.filter((m) => m.today > 0).map((m, i) => {
                const Icon = MODE_ICON[m.mode as PayMode];
                const maxAmt = Math.max(...MODE_BREAKDOWN.map((x) => x.today));
                return (
                  <div key={m.mode} className="flex flex-col gap-1.5 rounded-lg border border-border/40 p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Icon className="size-3.5 text-muted-foreground/60" aria-hidden="true" />
                        <span className="font-sans text-[10.5px] font-semibold text-foreground/70">{m.mode}</span>
                      </div>
                      <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtShort(m.today)}</span>
                    </div>
                    <div className="h-[3px] w-full rounded-full bg-border/40">
                      <div className="h-full rounded-full" style={{ width: `${(m.today / maxAmt) * 100}%`, background: i === 0 ? "var(--accent)" : "var(--foreground)", opacity: i === 0 ? 1 : 0.25 + i * 0.1 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Payment Ledger ── */}
      <div className="flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card">
        <div className="flex items-center justify-between border-b border-border/40 px-5 py-3.5">
          <p className="font-display text-[13px] font-bold text-foreground">Payment Ledger</p>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 rounded-full bg-muted p-0.5">
              {DIR_FILTERS.map((f) => (
                <button key={f} onClick={() => setDirFilter(f)} aria-pressed={dirFilter === f}
                  className={`rounded-full px-2.5 py-0.5 font-sans text-[10px] font-semibold capitalize transition-colors ${
                    dirFilter === f ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                  }`}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
              ))}
            </div>
            <div className="relative">
              <PiMagnifyingGlass className="absolute left-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input type="search" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)}
                aria-label="Search payments"
                className="h-7 w-36 rounded-lg border border-border/60 bg-muted pl-6 pr-2 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left" aria-label="Payment ledger">
            <thead>
              <tr className="border-b border-border/40">
                {["", "Payment #", "Reference", "Party", "Date / Time", "Mode", "Amount", "Status"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => (
                <tr key={p.id} className={`border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                  <td className="pl-4 py-3">
                    <DirectionIcon direction={p.direction} />
                  </td>
                  <td className="px-3 py-3">
                    <span className="font-mono text-[10px] tabular-nums text-foreground/45">{p.id}</span>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-mono text-[10.5px] font-semibold tabular-nums text-foreground">{p.ref}</p>
                    <p className="font-sans text-[9.5px] text-muted-foreground">{p.refType}</p>
                  </td>
                  <td className="px-3 py-3 max-w-[160px]">
                    <p className="font-sans text-[11px] font-semibold text-foreground truncate">{p.party}</p>
                    {p.cashier && <p className="font-sans text-[9.5px] text-muted-foreground">By: {p.cashier}</p>}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-mono text-[10px] tabular-nums text-foreground/60">{p.date}</p>
                    <p className="font-mono text-[9.5px] tabular-nums text-muted-foreground">{p.time}</p>
                  </td>
                  <td className="px-3 py-3">
                    <ModeChip mode={p.mode} />
                  </td>
                  <td className="px-3 py-3">
                    <span className={`font-mono text-[12px] font-bold tabular-nums ${
                      p.direction === "incoming" ? "text-emerald-600 dark:text-emerald-400" :
                      p.direction === "refund"   ? "text-amber-500" :
                                                   "text-foreground/70"
                    }`}>
                      {p.direction === "incoming" ? "+" : p.direction === "refund" ? "↺" : "−"}
                      {fmtINR(p.amount)}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <StatusDot status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
          <span className="font-sans text-[10px] text-muted-foreground">
            {filtered.length} transactions · Net:{" "}
            <span className="font-mono font-bold text-foreground">
              {fmtINR(filtered.filter((p) => p.direction === "incoming").reduce((s, p) => s + p.amount, 0) -
                       filtered.filter((p) => p.direction === "outgoing").reduce((s, p) => s + p.amount, 0))}
            </span>
          </span>
          <button className="flex items-center gap-1 font-sans text-[10px] font-semibold text-foreground/50 transition-colors hover:text-foreground"
            aria-label="Export payment ledger as CSV">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export CSV
          </button>
        </div>
      </div>

      {/* ── Cash Drawer Modal ── */}
      <AnimatePresence>
        {showCash && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm"
              onClick={() => setShowCash(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }} transition={POP_SPRING}
              className="fixed left-1/2 top-[15vh] z-50 w-full max-w-sm -translate-x-1/2 rounded-2xl border border-border/60 bg-card"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border/40 px-6 py-4">
                <div>
                  <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">Cash Management</p>
                  <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">Cash Drawer</p>
                </div>
                <button onClick={() => setShowCash(false)} aria-label="Close cash drawer"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                  <PiX className="size-4" aria-hidden="true" />
                </button>
              </div>

              <div className="p-6">
                {/* Denomination table */}
                <table className="w-full" aria-label="Cash drawer denominations">
                  <thead>
                    <tr className="border-b border-border/40">
                      {["Denomination", "Count", "Total"].map((h) => (
                        <th key={h} scope="col" className="pb-2 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40 text-left">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CASH_DRAWER.map((d) => (
                      <tr key={d.denom} className="border-b border-border/30 last:border-0">
                        <td className="py-2.5 font-mono text-[12px] font-semibold tabular-nums text-foreground">{d.denom}</td>
                        <td className="py-2.5 font-mono text-[12px] tabular-nums text-foreground/60">× {d.qty}</td>
                        <td className="py-2.5 text-right font-mono text-[12px] font-bold tabular-nums text-foreground">{fmtINR(d.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                  <span className="font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-foreground/50">Total Cash</span>
                  <span className="font-mono text-[20px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
                    {fmtINR(cashTotal)}
                  </span>
                </div>

                <div className="mt-4 flex gap-2">
                  <button className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-card py-2 font-sans text-[11px] font-semibold text-foreground/60 hover:text-foreground">
                    <PiPrinter className="size-3.5" aria-hidden="true" /> Print Summary
                  </button>
                  <button className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-card py-2 font-sans text-[11px] font-semibold text-foreground/60 hover:text-foreground">
                    <PiArrowsLeftRight className="size-3.5" aria-hidden="true" /> Reconcile
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
