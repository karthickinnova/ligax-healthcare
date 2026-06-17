"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import QRCode from "react-qr-code";
import {
  PiMagnifyingGlass, PiReceipt, PiX, PiPrinter, PiDownloadSimple,
  PiCurrencyInr, PiQrCode, PiCheckCircle, PiArrowLeft, PiPlus,
  PiHospital, PiStethoscope, PiFlask, PiPill, PiScissors,
  PiShield, PiClock, PiWarning, PiArrowsClockwise,
  PiDeviceMobile,
} from "react-icons/pi";
import { POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

interface UPIBillLine {
  category: string; desc: string; qty: number; rate: number; amount: number;
}

interface UPIBill {
  id: string; type: "IPD" | "OPD"; patient: string; mrn: string;
  doctor: string; date: string; ward?: string; payer: string;
  gross: number; discount: number; advance: number; balance: number;
  lines: UPIBillLine[];
}

interface RecentQRPayment {
  id: string; billId: string; patient: string; amount: number;
  time: string; status: "received" | "pending" | "expired";
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const UPI_BILLS: UPIBill[] = [
  {
    id: "IPD-2026-0391", type: "IPD", patient: "Krishnakumar Iyer", mrn: "MRN-104190",
    doctor: "Dr. Rajan Pillai", date: "17 May '26", ward: "Cardiology",
    payer: "ICICI Lombard (TPA)", gross: 142000, discount: 0, advance: 50000, balance: 92000,
    lines: [
      { category: "Room",       desc: "Cardiology Ward — Semi-Private (5 days)", qty: 5, rate: 4500,  amount: 22500 },
      { category: "Procedures", desc: "Primary PCI + Coronary Stenting",         qty: 1, rate: 65000, amount: 65000 },
      { category: "Doctor",     desc: "Cardiologist Visit Charges",              qty: 5, rate: 2000,  amount: 10000 },
      { category: "Lab",        desc: "Troponin + ABG + Coagulation Profile",    qty: 3, rate: 1800,  amount: 5400  },
      { category: "Pharmacy",   desc: "Thrombolytics, Anticoagulants, Cardiac",  qty: 1, rate: 18500, amount: 18500 },
      { category: "Radiology",  desc: "Echocardiography",                        qty: 1, rate: 2800,  amount: 2800  },
      { category: "Nursing",    desc: "ICU Nursing (2 days)",                    qty: 2, rate: 2500,  amount: 5000  },
      { category: "Misc",       desc: "Admission & Consumables",                 qty: 1, rate: 12800, amount: 12800 },
    ],
  },
  {
    id: "IPD-2026-0389", type: "IPD", patient: "Archana Balakrishnan", mrn: "MRN-104195",
    doctor: "Dr. Anand Kumar", date: "19 May '26", ward: "Orthopedics",
    payer: "HDFC Ergo (TPA)", gross: 96500, discount: 0, advance: 30000, balance: 66500,
    lines: [
      { category: "Room",       desc: "Orthopedic Ward — Private Room (3 days)", qty: 3, rate: 5500,  amount: 16500 },
      { category: "Procedures", desc: "ORIF — Right Femur Fixation",             qty: 1, rate: 48000, amount: 48000 },
      { category: "Doctor",     desc: "Orthopaedic Surgeon Fees",                qty: 3, rate: 3000,  amount: 9000  },
      { category: "Lab",        desc: "Pre-op Blood Work Panel",                 qty: 1, rate: 2200,  amount: 2200  },
      { category: "Pharmacy",   desc: "Antibiotics, Analgesics, Implants",       qty: 1, rate: 14500, amount: 14500 },
      { category: "Radiology",  desc: "Post-op X-Ray (Bilateral)",               qty: 1, rate: 800,   amount: 800   },
      { category: "Misc",       desc: "Admission & Consumables",                 qty: 1, rate: 5500,  amount: 5500  },
    ],
  },
  {
    id: "IPD-2026-0381", type: "IPD", patient: "Deepa Suresh", mrn: "MRN-104218",
    doctor: "Dr. Kavitha Srinivas", date: "21 May '26", ward: "Gynecology",
    payer: "Self-Pay", gross: 38500, discount: 0, advance: 15000, balance: 23500,
    lines: [
      { category: "Room",       desc: "Maternity Ward — Semi-Private (1 day)",   qty: 1, rate: 4000,  amount: 4000  },
      { category: "Procedures", desc: "LSCS (Caesarean Section)",                qty: 1, rate: 22000, amount: 22000 },
      { category: "Doctor",     desc: "Gynaecologist + Anaesthetist Fees",       qty: 1, rate: 8000,  amount: 8000  },
      { category: "Pharmacy",   desc: "Post-op Medications",                     qty: 1, rate: 2500,  amount: 2500  },
      { category: "Misc",       desc: "OT + Consumables",                        qty: 1, rate: 2000,  amount: 2000  },
    ],
  },
  {
    id: "OPD-2026-1842", type: "OPD", patient: "Arun Sharma", mrn: "MRN-204301",
    doctor: "Dr. Rajan Pillai", date: "22 May '26",
    payer: "Self-Pay", gross: 4850, discount: 0, advance: 0, balance: 4850,
    lines: [
      { category: "Consultation",  desc: "Cardiology OPD Consultation",          qty: 1, rate: 1000,  amount: 1000  },
      { category: "Investigation", desc: "12-Lead ECG",                          qty: 1, rate: 400,   amount: 400   },
      { category: "Investigation", desc: "Cardiac Enzymes Panel",                qty: 1, rate: 1800,  amount: 1800  },
      { category: "Radiology",     desc: "2D Echocardiography",                  qty: 1, rate: 1200,  amount: 1200  },
      { category: "Medicines",     desc: "Aspirin + Atorvastatin (30 days)",     qty: 1, rate: 450,   amount: 450   },
    ],
  },
  {
    id: "OPD-2026-1840", type: "OPD", patient: "Rajesh Kumar", mrn: "MRN-204298",
    doctor: "Dr. S. Murugesan", date: "22 May '26",
    payer: "Self-Pay", gross: 2150, discount: 0, advance: 0, balance: 2150,
    lines: [
      { category: "Consultation",  desc: "General Medicine OPD",                 qty: 1, rate: 500,   amount: 500   },
      { category: "Investigation", desc: "CBC + CRP + Dengue NS1",               qty: 1, rate: 1100,  amount: 1100  },
      { category: "Medicines",     desc: "Antipyretics, Fluids prescription",    qty: 1, rate: 550,   amount: 550   },
    ],
  },
  {
    id: "OPD-2026-1837", type: "OPD", patient: "Kavitha Raghunathan", mrn: "MRN-204290",
    doctor: "Dr. Anand Kumar", date: "22 May '26",
    payer: "Self-Pay", gross: 3200, discount: 200, advance: 1950, balance: 1050,
    lines: [
      { category: "Consultation",  desc: "Orthopaedics OPD Review",              qty: 1, rate: 800,   amount: 800   },
      { category: "Radiology",     desc: "X-Ray — Right Knee (AP + Lateral)",    qty: 2, rate: 400,   amount: 800   },
      { category: "Procedures",    desc: "Intra-articular Injection",            qty: 1, rate: 1200,  amount: 1200  },
      { category: "Medicines",     desc: "Pain Management Prescription",         qty: 1, rate: 400,   amount: 400   },
    ],
  },
  {
    id: "OPD-2026-1833", type: "OPD", patient: "Vinod Menon", mrn: "MRN-204285",
    doctor: "Dr. Rajan Pillai", date: "22 May '26",
    payer: "Star Health Insurance", gross: 6200, discount: 0, advance: 0, balance: 6200,
    lines: [
      { category: "Consultation",  desc: "Cardiology Review — Follow-up",        qty: 1, rate: 800,   amount: 800   },
      { category: "Investigation", desc: "Stress Echo Test",                     qty: 1, rate: 4200,  amount: 4200  },
      { category: "Medicines",     desc: "Cardiac Drug Prescription (60 days)",  qty: 1, rate: 1200,  amount: 1200  },
    ],
  },
];

const RECENT_QR_PAYMENTS: RecentQRPayment[] = [
  { id: "QR-2026-0341", billId: "OPD-2026-1831", patient: "Suresh Babu",      amount: 1850,  time: "11:48", status: "received" },
  { id: "QR-2026-0340", billId: "IPD-2026-0375", patient: "Vinod Menon",      amount: 50000, time: "09:41", status: "received" },
  { id: "QR-2026-0339", billId: "OPD-2026-1828", patient: "Meenakshi Devi",   amount: 3200,  time: "09:12", status: "received" },
  { id: "QR-2026-0338", billId: "OPD-2026-1820", patient: "Ramu Krishnan",    amount: 750,   time: "08:55", status: "expired"  },
  { id: "QR-2026-0337", billId: "IPD-2026-0372", patient: "Priya Nair",       amount: 18000, time: "22 May", status: "pending" },
];

const HOSPITAL_UPI  = "ligaxhospital@icici";
const HOSPITAL_NAME = "LigaX%20Healthcare";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const fmtShort = (n: number) =>
  n >= 100_000 ? `₹${(n / 100_000).toFixed(2)}L` :
  n >= 1_000   ? `₹${(n / 1_000).toFixed(1)}K`   : `₹${n}`;

const CAT_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  Room: PiHospital, Nursing: PiStethoscope, Doctor: PiStethoscope,
  Lab: PiFlask, Investigation: PiFlask, Pharmacy: PiPill, Medicines: PiPill,
  Procedures: PiScissors, Radiology: PiFlask, Consultation: PiStethoscope,
  Misc: PiReceipt,
};

// ─── Page ─────────────────────────────────────────────────────────────────────

type Step = "select" | "review" | "qr";

export default function QRPaymentsPage() {
  const [billType,   setBillType]   = useState<"OPD" | "IPD">("OPD");
  const [search,     setSearch]     = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [amount,     setAmount]     = useState("");
  const [step,       setStep]       = useState<Step>("select");
  const [confirmed,  setConfirmed]  = useState(false);
  const [countdown,  setCountdown]  = useState(180);
  const [recentList, setRecentList] = useState<RecentQRPayment[]>(RECENT_QR_PAYMENTS);

  const bill = UPI_BILLS.find((b) => b.id === selectedId) ?? null;

  const filteredBills = UPI_BILLS.filter((b) => {
    const matchType = b.type === billType;
    const q = search.toLowerCase();
    return matchType && (
      q === "" ||
      b.patient.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q) ||
      (b.ward ?? "").toLowerCase().includes(q)
    );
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
    if (!bill) return;
    setConfirmed(true);
    setRecentList((prev) => [{
      id: `QR-2026-0${342 + prev.length}`,
      billId: bill.id, patient: bill.patient,
      amount: Number(amount),
      time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      status: "received",
    }, ...prev.slice(0, 9)]);
  }

  function reset() {
    setSelectedId(null); setAmount(""); setStep("select");
    setSearch(""); setConfirmed(false);
  }

  // Countdown for QR expiry
  useEffect(() => {
    if (step !== "qr" || confirmed) return;
    if (countdown <= 0) { reset(); return; }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, countdown, confirmed]);

  const upiString   = bill ? `upi://pay?pa=${HOSPITAL_UPI}&pn=${HOSPITAL_NAME}&am=${amount}&tn=${encodeURIComponent(bill.id)}&cu=INR` : "";
  const timerPct    = (countdown / 180) * 100;
  const timerColor  = countdown > 60 ? "var(--accent)" : countdown > 30 ? "#f59e0b" : "#ef4444";

  const todayTotal  = recentList.filter((r) => r.status === "received").reduce((s, r) => s + r.amount, 0);
  const todayCount  = recentList.filter((r) => r.status === "received").length;

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Finance › QR / UPI Payments
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            QR / UPI Payments
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            Generate UPI QR codes · Itemised bill display · Real-time collection
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-border/50 bg-muted/30 px-3 py-2">
            <PiCurrencyInr className="size-4 text-muted-foreground" aria-hidden="true" />
            <div>
              <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.1em] text-foreground/40">Today via UPI</p>
              <p className="font-mono text-[13px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
                {fmtShort(todayTotal)}
              </p>
            </div>
          </div>
          <button aria-label="Export QR payment report"
            className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2 font-sans text-[12px] font-semibold text-foreground/70 transition-colors hover:text-foreground">
            <PiDownloadSimple className="size-4" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── Main grid: Left (bill panel) + Right (QR + history) ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">

        {/* ── LEFT: Bill selector + review ── 2/5 */}
        <div className="flex flex-col gap-4 lg:col-span-2">

          {/* Panel card */}
          <div className="rounded-2xl border border-border/50 bg-card p-5">
            <div className="mb-4">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">
                Step {step === "select" ? "1" : step === "review" ? "2" : "3"} of 3
              </p>
              <p className="mt-0.5 font-display text-[16px] font-black text-foreground">
                {step === "select" ? "Find Bill" : step === "review" ? "Review Charges" : "QR Generated"}
              </p>
            </div>

            <AnimatePresence mode="wait">

              {/* ── Select step ── */}
              {step === "select" && (
                <motion.div key="select" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
                  className="flex flex-col gap-3">
                  {/* Toggle */}
                  <div className="flex items-center gap-1 rounded-full bg-muted p-1">
                    {(["OPD", "IPD"] as const).map((t) => (
                      <button key={t} onClick={() => { setBillType(t); setSearch(""); }} aria-pressed={billType === t}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 font-sans text-[11px] font-semibold transition-all ${
                          billType === t ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:text-foreground"
                        }`}>
                        {t === "IPD"
                          ? <PiHospital className="size-3.5" aria-hidden="true" />
                          : <PiStethoscope className="size-3.5" aria-hidden="true" />}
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
                  <div className="max-h-[420px] space-y-2 overflow-y-auto pr-0.5">
                    {filteredBills.length === 0 && (
                      <div className="flex flex-col items-center py-8 text-center">
                        <PiReceipt className="mb-2 size-8 text-foreground/15" aria-hidden="true" />
                        <p className="font-sans text-[11px] text-muted-foreground">No bills found</p>
                      </div>
                    )}
                    {filteredBills.map((b) => (
                      <button key={b.id} onClick={() => selectBill(b.id)} aria-label={`Select bill for ${b.patient}`}
                        className="group w-full rounded-xl border border-border/50 bg-card px-4 py-3 text-left transition-all hover:border-accent/50 hover:bg-muted/20">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-sans text-[12px] font-semibold text-foreground">{b.patient}</p>
                            <p className="font-mono text-[9.5px] tabular-nums text-muted-foreground">{b.id}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            {b.balance > 0 ? (
                              <p className="font-mono text-[13px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
                                {fmtINR(b.balance)}
                              </p>
                            ) : (
                              <span className="rounded-full bg-emerald-600 px-2 py-0.5 font-sans text-[9px] font-bold text-white">
                                Settled
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {b.ward && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-sans text-[9px] text-foreground/55">
                              <PiHospital className="size-2.5" aria-hidden="true" /> {b.ward}
                            </span>
                          )}
                          <span className="font-sans text-[9.5px] text-muted-foreground">{b.doctor}</span>
                          <span className="ml-auto font-sans text-[9px] text-foreground/40">{b.lines.length} items · {b.date}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* ── Review step ── */}
              {step === "review" && bill && (
                <motion.div key="review" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
                  className="flex flex-col gap-3">
                  <button onClick={() => { setStep("select"); setSelectedId(null); }} aria-label="Back to bill selection"
                    className="flex items-center gap-1 self-start font-sans text-[10.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
                    <PiArrowLeft className="size-3.5" aria-hidden="true" /> Back
                  </button>

                  {/* Patient header */}
                  <div className="rounded-xl border border-border/50 bg-muted/30 px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-[14px] font-bold text-foreground">{bill.patient}</p>
                        <p className="font-mono text-[9.5px] tabular-nums text-muted-foreground">{bill.mrn}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-sans text-[9.5px] font-bold ${
                        bill.type === "IPD"
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
                          : "bg-muted text-foreground/60"
                      }`}>{bill.type}</span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[9.5px]">
                      <p><span className="text-muted-foreground">Ref: </span><span className="font-mono font-semibold text-foreground">{bill.id}</span></p>
                      <p><span className="text-muted-foreground">Date: </span><span className="text-foreground">{bill.date}</span></p>
                      <p><span className="text-muted-foreground">Doctor: </span><span className="text-foreground">{bill.doctor}</span></p>
                      {bill.ward && <p><span className="text-muted-foreground">Ward: </span><span className="text-foreground">{bill.ward}</span></p>}
                    </div>
                  </div>

                  {/* Itemized charges */}
                  <div>
                    <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Itemised Charges</p>
                    <div className="max-h-44 overflow-y-auto rounded-xl border border-border/50">
                      {bill.lines.map((line, i) => {
                        const Icon = CAT_ICON[line.category] ?? PiReceipt;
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
                    {bill.gross > 0 && (
                      <div className="flex justify-between">
                        <span className="font-sans text-[10.5px] text-muted-foreground">Gross Total</span>
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-foreground">{fmtINR(bill.gross)}</span>
                      </div>
                    )}
                    {bill.discount > 0 && (
                      <div className="flex justify-between">
                        <span className="font-sans text-[10.5px] text-muted-foreground">Discount</span>
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">−{fmtINR(bill.discount)}</span>
                      </div>
                    )}
                    {bill.advance > 0 && (
                      <div className="flex justify-between">
                        <span className="font-sans text-[10.5px] text-muted-foreground">Advance Paid</span>
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">−{fmtINR(bill.advance)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between border-t border-border/40 pt-1.5">
                      <span className="font-sans text-[11px] font-bold text-foreground">Balance Due</span>
                      <span className="font-mono text-[14px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
                        {fmtINR(bill.balance)}
                      </span>
                    </div>
                  </div>

                  {/* Amount + payer */}
                  <div>
                    <label className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40" htmlFor="qr-amount">
                      Payment Amount (₹)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-sans text-[13px] font-semibold text-muted-foreground">₹</span>
                      <input id="qr-amount" type="number" min="1"
                        value={amount} onChange={(e) => setAmount(e.target.value)}
                        aria-label="Amount to collect via UPI"
                        className="h-10 w-full rounded-lg border border-border/60 bg-muted pl-7 pr-3 text-right font-mono text-[18px] font-black text-foreground tabular-nums focus:outline-none focus:ring-1 focus:ring-ring" />
                    </div>
                    {Number(amount) > 0 && Number(amount) < bill.balance && (
                      <p className="mt-1 font-sans text-[9.5px] text-amber-500">
                        Partial — {fmtINR(bill.balance - Number(amount))} remains outstanding
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 rounded-lg border border-border/40 bg-muted/30 px-3 py-2">
                    <PiShield className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span className="font-sans text-[11px] text-foreground/70">{bill.payer}</span>
                  </div>

                  <button onClick={generateQR} disabled={!amount || Number(amount) <= 0}
                    aria-label="Generate UPI QR code"
                    className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white transition-opacity disabled:opacity-30"
                    style={{ background: "var(--accent)" }}>
                    <PiQrCode className="size-4" aria-hidden="true" />
                    Generate UPI QR — {amount ? fmtINR(Number(amount)) : "₹0"}
                  </button>
                </motion.div>
              )}

              {/* ── QR active step ── (confirmed state handled in right panel) */}
              {step === "qr" && bill && !confirmed && (
                <motion.div key="qr-controls" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                  className="flex flex-col gap-3">
                  <button onClick={() => setStep("review")} aria-label="Back to review"
                    className="flex items-center gap-1 self-start font-sans text-[10.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
                    <PiArrowLeft className="size-3.5" aria-hidden="true" /> Edit amount
                  </button>

                  {/* Mini patient card */}
                  <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                    <p className="font-display text-[13px] font-bold text-foreground">{bill.patient}</p>
                    <p className="font-mono text-[9.5px] tabular-nums text-muted-foreground">{bill.id} · {bill.mrn}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-sans text-[10.5px] text-muted-foreground">Amount requested</span>
                      <span className="font-mono text-[14px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
                        {fmtINR(Number(amount))}
                      </span>
                    </div>
                  </div>

                  {/* Instructions */}
                  <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-3 space-y-2">
                    <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.15em] text-foreground/40">Instructions</p>
                    {[
                      { icon: PiDeviceMobile,     text: "Show the QR on the right to the patient" },
                      { icon: PiQrCode,           text: "Patient scans with PhonePe, GPay, Paytm, or BHIM" },
                      { icon: PiCheckCircle,      text: "Once notified, click 'Confirm Payment'" },
                    ].map(({ icon: Icon, text }, i) => (
                      <div key={i} className="flex items-center gap-2.5">
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted">
                          <Icon className="size-3 text-muted-foreground" aria-hidden="true" />
                        </div>
                        <span className="font-sans text-[10.5px] text-foreground/60">{text}</span>
                      </div>
                    ))}
                  </div>

                  <button onClick={confirmPayment} aria-label="Confirm payment received"
                    className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white transition-opacity"
                    style={{ background: "var(--accent)" }}>
                    <PiCheckCircle className="size-4" aria-hidden="true" />
                    Confirm Payment Received
                  </button>

                  <button onClick={reset} aria-label="Cancel and start over"
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-border/60 py-2.5 font-sans text-[11px] font-semibold text-foreground/60 transition-colors hover:text-foreground">
                    <PiX className="size-3.5" aria-hidden="true" /> Cancel
                  </button>
                </motion.div>
              )}

              {/* ── Confirmed ── */}
              {confirmed && (
                <motion.div key="confirmed" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center gap-4 py-6 text-center">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}
                    className="flex h-14 w-14 items-center justify-center rounded-2xl"
                    style={{ background: "var(--accent)" }}>
                    <PiCheckCircle className="size-7 text-white" aria-hidden="true" />
                  </motion.div>
                  <div>
                    <p className="font-display text-[16px] font-black text-foreground">Payment Received</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{bill?.id}</p>
                  </div>
                  <p className="font-mono text-[30px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
                    {fmtINR(Number(amount))}
                  </p>
                  <p className="font-sans text-[11px] text-muted-foreground">{bill?.patient}</p>
                  <div className="flex gap-2">
                    <button onClick={reset} aria-label="New QR payment"
                      className="flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 font-sans text-[12px] font-semibold text-background transition-colors hover:bg-foreground/90">
                      <PiPlus className="size-3.5" aria-hidden="true" /> New Payment
                    </button>
                    <button aria-label="Print receipt"
                      className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-4 py-2 font-sans text-[12px] font-semibold text-foreground/70 transition-colors hover:text-foreground">
                      <PiPrinter className="size-3.5" aria-hidden="true" /> Receipt
                    </button>
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>

        {/* ── RIGHT: QR display + history ── 3/5 */}
        <div className="flex flex-col gap-4 lg:col-span-3">

          {/* QR panel */}
          <div className="flex flex-col items-center rounded-2xl border border-border/50 bg-card p-6">
            <AnimatePresence mode="wait">
              {step === "qr" && bill && !confirmed ? (
                <motion.div key="qr-active" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  transition={POP_SPRING}
                  className="flex w-full flex-col items-center gap-5">

                  {/* Amount + patient */}
                  <div className="text-center">
                    <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Scan & Pay</p>
                    <p className="mt-1 font-mono text-[36px] font-black leading-none tabular-nums" style={{ color: "var(--accent)" }}>
                      {fmtINR(Number(amount) || 0)}
                    </p>
                    <p className="mt-1 font-sans text-[12px] text-muted-foreground">{bill.patient}</p>
                    <p className="font-mono text-[10px] tabular-nums text-foreground/40">{bill.id}</p>
                  </div>

                  {/* QR code */}
                  <div className="rounded-2xl border-[5px] border-foreground/8 bg-white p-4 shadow-sm">
                    <QRCode
                      value={upiString}
                      size={220}
                      bgColor="#ffffff"
                      fgColor="#111111"
                      level="M"
                      aria-label={`UPI QR code for ₹${amount} — ${bill.id}`}
                    />
                  </div>

                  {/* UPI details row */}
                  <div className="w-full max-w-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-[10px] text-muted-foreground">UPI ID</span>
                      <span className="font-mono text-[11px] font-bold text-foreground">{HOSPITAL_UPI}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-[10px] text-muted-foreground">Payee</span>
                      <span className="font-sans text-[11px] font-semibold text-foreground">LigaX Healthcare</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-[10px] text-muted-foreground">Reference</span>
                      <span className="font-mono text-[10px] text-foreground/55">{bill.id}</span>
                    </div>
                  </div>

                  {/* App logos + timer */}
                  <div className="w-full max-w-xs">
                    <p className="mb-2 text-center font-sans text-[9.5px] text-muted-foreground">
                      Scan with any UPI app
                    </p>
                    <div className="flex items-center justify-center gap-3 mb-3">
                      {["GPay", "PhonePe", "Paytm", "BHIM"].map((app) => (
                        <span key={app} className="rounded-md border border-border/40 bg-muted px-2 py-1 font-sans text-[9px] font-semibold text-foreground/50">{app}</span>
                      ))}
                    </div>

                    {/* Timer */}
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-sans text-[9px] text-muted-foreground">Expires in</span>
                      <span className="font-mono text-[10px] font-bold tabular-nums" style={{ color: timerColor }}>
                        {String(Math.floor(countdown / 60)).padStart(2, "0")}:{String(countdown % 60).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="h-[3px] w-full rounded-full bg-border/40">
                      <div className="h-full rounded-full transition-all duration-1000"
                        style={{ width: `${timerPct}%`, background: timerColor }} />
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="qr-idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="flex flex-col items-center gap-4 py-8 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-dashed border-border/40">
                    <PiQrCode className="size-10 text-foreground/15" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-display text-[16px] font-bold text-foreground">QR will appear here</p>
                    <p className="mt-1 font-sans text-[11px] text-muted-foreground max-w-[200px]">
                      Select a bill on the left, review charges, then generate the QR
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 text-left text-[10.5px] text-muted-foreground">
                    {["Find patient bill (OPD or IPD)", "Review itemised charges", "Set amount → Generate QR", "Patient scans → Confirm"].map((s, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-[8px] font-bold text-muted-foreground">{i + 1}</span>
                        {s}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Recent QR payments */}
          <div className="overflow-hidden rounded-2xl border border-border/50 bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-3.5">
              <div>
                <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">Today</p>
                <p className="mt-0.5 font-display text-[13px] font-bold text-foreground">Recent UPI Collections</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-bold tabular-nums text-muted-foreground">
                  {todayCount} txn · {fmtShort(todayTotal)}
                </span>
                <button aria-label="Refresh payment list"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  <PiArrowsClockwise className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <table className="w-full text-left" aria-label="Recent UPI payment transactions">
              <thead>
                <tr className="border-b border-border/40">
                  {["QR Ref", "Bill / Patient", "Amount", "Time", "Status"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-2 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentList.map((r, i) => (
                  <tr key={r.id} className={`border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                    <td className="px-4 py-3">
                      <span className="font-mono text-[10px] tabular-nums text-foreground/45">{r.id}</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-sans text-[11px] font-semibold text-foreground">{r.patient}</p>
                      <p className="font-mono text-[9.5px] tabular-nums text-muted-foreground">{r.billId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-[12px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        +{fmtINR(r.amount)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-[10px] tabular-nums text-foreground/50">{r.time}</span>
                    </td>
                    <td className="px-4 py-3">
                      {r.status === "received" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 font-sans text-[9.5px] font-bold text-white">
                          <PiCheckCircle className="size-2.5" aria-hidden="true" /> Received
                        </span>
                      )}
                      {r.status === "pending" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 font-sans text-[9.5px] font-bold text-white">
                          <PiClock className="size-2.5" aria-hidden="true" /> Pending
                        </span>
                      )}
                      {r.status === "expired" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-sans text-[9.5px] font-bold text-foreground/50">
                          <PiWarning className="size-2.5" aria-hidden="true" /> Expired
                        </span>
                      )}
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
