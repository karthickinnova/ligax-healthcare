"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiReceipt, PiX,
  PiPrinter, PiDownloadSimple, PiClock, PiWarning, PiCaretDown,
  PiCurrencyInr, PiCreditCard, PiQrCode, PiBank, PiMoney,
  PiHospital, PiPill, PiFlask, PiScissors, PiStethoscope,
  PiCheckCircle, PiArrowRight, PiShield, PiCalendar,
  PiPlus, PiMinus, PiTrash, PiPlusCircle,
} from "react-icons/pi";
import { POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type SettlementStatus = "active" | "pending-discharge" | "settled" | "tpa-pending";
type ChargeCategory   = "Room" | "Nursing" | "Doctor" | "Lab" | "Pharmacy" | "Procedures" | "Radiology" | "Misc";

interface ChargeLine {
  date:     string;
  category: ChargeCategory;
  desc:     string;
  qty:      number;
  rate:     number;
  amount:   number;
}

interface IPDAccount {
  id:          string;
  patient:     string;
  mrn:         string;
  age:         number;
  gender:      "M" | "F";
  ward:        string;
  bed:         string;
  admitDate:   string;
  los:         number;
  doctor:      string;
  diagnosis:   string;
  payer:       string;
  payerType:   "Self" | "Insurance" | "Govt" | "Corporate";
  tpaRef?:     string;
  status:      SettlementStatus;
  packageBill: boolean;
  gross:       number;
  advance:     number;
  discount:    number;
  net:         number;
  balance:     number;
  charges:     ChargeLine[];
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const IPD_ACCOUNTS: IPDAccount[] = [
  {
    id: "IPD-2026-0391", patient: "Krishnakumar Iyer", mrn: "MRN-104190",
    age: 62, gender: "M", ward: "Cardiology", bed: "CARD-04",
    admitDate: "17 May '26", los: 5, doctor: "Dr. Rajan Pillai",
    diagnosis: "Acute MI — STEMI", payer: "ICICI Lombard", payerType: "Insurance", tpaRef: "TPA-ICL-22841",
    status: "pending-discharge", packageBill: true,
    gross: 142000, advance: 50000, discount: 0, net: 142000, balance: 92000,
    charges: [
      { date: "17 May", category: "Room",       desc: "Cardiology Ward — Semi-Private (5 days)", qty: 5,  rate: 4500,  amount: 22500 },
      { date: "17 May", category: "Procedures", desc: "Primary PCI + Stenting",                  qty: 1,  rate: 65000, amount: 65000 },
      { date: "17 May", category: "Doctor",     desc: "Cardiologist Visit Charges",              qty: 5,  rate: 2000,  amount: 10000 },
      { date: "18 May", category: "Lab",        desc: "Troponin + ABG + Coagulation Profile",    qty: 3,  rate: 1800,  amount: 5400  },
      { date: "18 May", category: "Pharmacy",   desc: "Thrombolytics, Anticoagulants, Cardiac",  qty: 1,  rate: 18500, amount: 18500 },
      { date: "19 May", category: "Radiology",  desc: "Echocardiography",                        qty: 1,  rate: 2800,  amount: 2800  },
      { date: "20 May", category: "Nursing",    desc: "ICU Nursing Charges (2 days)",             qty: 2,  rate: 2500,  amount: 5000  },
      { date: "22 May", category: "Misc",       desc: "Admission & Consumables",                  qty: 1,  rate: 12800, amount: 12800 },
    ],
  },
  {
    id: "IPD-2026-0389", patient: "Archana Balakrishnan", mrn: "MRN-104195",
    age: 41, gender: "F", ward: "Orthopedics", bed: "ORT-08",
    admitDate: "19 May '26", los: 3, doctor: "Dr. Anand Kumar",
    diagnosis: "Right Femur Fracture — ORIF", payer: "HDFC Ergo", payerType: "Insurance", tpaRef: "TPA-HDF-18294",
    status: "active", packageBill: false,
    gross: 96500, advance: 30000, discount: 0, net: 96500, balance: 66500,
    charges: [
      { date: "19 May", category: "Room",       desc: "Orthopedic Ward — Private Room (3 days)",  qty: 3,  rate: 5500,  amount: 16500 },
      { date: "19 May", category: "Procedures", desc: "ORIF — Femur Fixation",                    qty: 1,  rate: 48000, amount: 48000 },
      { date: "19 May", category: "Doctor",     desc: "Orthopaedic Surgeon Fees",                 qty: 3,  rate: 3000,  amount: 9000  },
      { date: "20 May", category: "Lab",        desc: "Pre-op Blood Work Panel",                  qty: 1,  rate: 2200,  amount: 2200  },
      { date: "20 May", category: "Pharmacy",   desc: "Antibiotics, Analgesics, Implants",        qty: 1,  rate: 14500, amount: 14500 },
      { date: "21 May", category: "Radiology",  desc: "Post-op X-Ray (Bilateral)",                qty: 1,  rate: 800,   amount: 800   },
      { date: "22 May", category: "Misc",       desc: "Admission & Consumables",                  qty: 1,  rate: 5500,  amount: 5500  },
    ],
  },
  {
    id: "IPD-2026-0385", patient: "Murugesan Pillai", mrn: "MRN-104198",
    age: 70, gender: "M", ward: "Gen. Medicine", bed: "GMA-12",
    admitDate: "15 May '26", los: 7, doctor: "Dr. S. Murugesan",
    diagnosis: "Type 2 DM with HHS", payer: "Ayushman Bharat", payerType: "Govt", tpaRef: "PMJAY-2026-88412",
    status: "active", packageBill: true,
    gross: 28500, advance: 0, discount: 28500, net: 0, balance: 0,
    charges: [
      { date: "15 May", category: "Room",      desc: "General Ward (7 days)",               qty: 7, rate: 1000, amount: 7000 },
      { date: "15 May", category: "Doctor",    desc: "Physician Daily Visit",               qty: 7, rate: 500,  amount: 3500 },
      { date: "16 May", category: "Lab",       desc: "Blood Glucose, HbA1c, Renal Panel",   qty: 2, rate: 1800, amount: 3600 },
      { date: "16 May", category: "Pharmacy",  desc: "Insulin, IV Fluids, Medications",     qty: 1, rate: 9400, amount: 9400 },
      { date: "18 May", category: "Nursing",   desc: "Nursing Care",                        qty: 7, rate: 500,  amount: 3500 },
      { date: "22 May", category: "Misc",      desc: "Consumables",                         qty: 1, rate: 1500, amount: 1500 },
    ],
  },
  {
    id: "IPD-2026-0381", patient: "Deepa Suresh", mrn: "MRN-104218",
    age: 29, gender: "F", ward: "Gynecology", bed: "MAT-06",
    admitDate: "21 May '26", los: 1, doctor: "Dr. Kavitha Srinivas",
    diagnosis: "Normal Delivery — LSCS", payer: "Self", payerType: "Self",
    status: "active", packageBill: true,
    gross: 38500, advance: 15000, discount: 0, net: 38500, balance: 23500,
    charges: [
      { date: "21 May", category: "Room",       desc: "Maternity Ward — Semi-Private (1 day)", qty: 1, rate: 4000,  amount: 4000  },
      { date: "21 May", category: "Procedures", desc: "LSCS (Caesarean Section)",              qty: 1, rate: 22000, amount: 22000 },
      { date: "21 May", category: "Doctor",     desc: "Gynaecologist + Anaesthetist Fees",     qty: 1, rate: 8000,  amount: 8000  },
      { date: "22 May", category: "Pharmacy",   desc: "Post-op Medications",                   qty: 1, rate: 2500,  amount: 2500  },
      { date: "22 May", category: "Misc",       desc: "OT + Consumables",                      qty: 1, rate: 2000,  amount: 2000  },
    ],
  },
  {
    id: "IPD-2026-0375", patient: "Vinod Menon", mrn: "MRN-104211",
    age: 65, gender: "M", ward: "Cardiology", bed: "CARD-09",
    admitDate: "20 May '26", los: 2, doctor: "Dr. Rajan Pillai",
    diagnosis: "Unstable Angina — Managed", payer: "Aditya Birla", payerType: "Insurance", tpaRef: "TPA-ABH-30491",
    status: "settled", packageBill: false,
    gross: 54000, advance: 20000, discount: 4000, net: 50000, balance: 0,
    charges: [
      { date: "20 May", category: "Room",       desc: "Cardiology Ward (2 days)",        qty: 2, rate: 4500,  amount: 9000  },
      { date: "20 May", category: "Procedures", desc: "Coronary Angiography",            qty: 1, rate: 18000, amount: 18000 },
      { date: "20 May", category: "Doctor",     desc: "Cardiologist Fees",               qty: 2, rate: 2000,  amount: 4000  },
      { date: "21 May", category: "Lab",        desc: "Cardiac Enzymes Panel",           qty: 2, rate: 1500,  amount: 3000  },
      { date: "21 May", category: "Pharmacy",   desc: "Cardiac Medications",             qty: 1, rate: 12000, amount: 12000 },
      { date: "21 May", category: "Radiology",  desc: "Chest X-Ray",                     qty: 1, rate: 400,   amount: 400   },
      { date: "21 May", category: "Misc",       desc: "OT + Consumables",               qty: 1, rate: 7600,  amount: 7600  },
    ],
  },
];

// ─── Charge Catalog ───────────────────────────────────────────────────────────

const IPD_CHARGE_CATALOG: Record<ChargeCategory, Array<{ id: string; name: string; rate: number }>> = {
  Room: [
    { id: "RM-001", name: "General Ward (per day)",        rate: 1000  },
    { id: "RM-002", name: "Semi-Private Room (per day)",   rate: 3000  },
    { id: "RM-003", name: "Private Room (per day)",        rate: 5500  },
    { id: "RM-004", name: "ICU Bed (per day)",             rate: 8000  },
    { id: "RM-005", name: "NICU / PICU Bed (per day)",     rate: 6500  },
    { id: "RM-006", name: "HDU Bed (per day)",             rate: 4500  },
  ],
  Nursing: [
    { id: "NR-001", name: "General Nursing Care (day)",    rate: 500   },
    { id: "NR-002", name: "ICU Nursing Charges (day)",     rate: 2500  },
    { id: "NR-003", name: "Special Nursing (per shift)",   rate: 1200  },
    { id: "NR-004", name: "Night Duty Nursing",            rate: 800   },
  ],
  Doctor: [
    { id: "DR-001", name: "Physician Visit",               rate: 500   },
    { id: "DR-002", name: "Specialist Consultation",       rate: 1000  },
    { id: "DR-003", name: "Senior Specialist Visit",       rate: 2000  },
    { id: "DR-004", name: "Surgeon Fees",                  rate: 3000  },
    { id: "DR-005", name: "Anaesthetist Fees",             rate: 2500  },
    { id: "DR-006", name: "Intensivist / Cardiologist",    rate: 2500  },
    { id: "DR-007", name: "Gynaecologist Visit",           rate: 1500  },
    { id: "DR-008", name: "Paediatrician Visit",           rate: 1000  },
  ],
  Lab: [
    { id: "LB-001", name: "CBC (Complete Blood Count)",    rate: 350   },
    { id: "LB-002", name: "Arterial Blood Gas (ABG)",      rate: 600   },
    { id: "LB-003", name: "Coagulation Profile (PT/INR)",  rate: 1200  },
    { id: "LB-004", name: "Liver Function Test",           rate: 800   },
    { id: "LB-005", name: "Renal Function Test",           rate: 700   },
    { id: "LB-006", name: "Blood Culture & Sensitivity",   rate: 900   },
    { id: "LB-007", name: "Cardiac Enzymes (Troponin)",    rate: 1800  },
    { id: "LB-008", name: "HbA1c",                        rate: 450   },
    { id: "LB-009", name: "Thyroid Profile (T3/T4/TSH)",   rate: 900   },
    { id: "LB-010", name: "Urine Routine + Culture",       rate: 550   },
    { id: "LB-011", name: "Serum Electrolytes",            rate: 400   },
    { id: "LB-012", name: "D-Dimer",                       rate: 1200  },
  ],
  Pharmacy: [
    { id: "PH-001", name: "IV Antibiotics (per day)",      rate: 800   },
    { id: "PH-002", name: "Cardiac Medications (day)",     rate: 1200  },
    { id: "PH-003", name: "IV Fluids & Electrolytes",      rate: 400   },
    { id: "PH-004", name: "Analgesics & Antipyretics",     rate: 300   },
    { id: "PH-005", name: "Anticoagulants (Heparin)",      rate: 1500  },
    { id: "PH-006", name: "Insulin (per day)",             rate: 350   },
    { id: "PH-007", name: "Antifungals (per dose)",        rate: 2200  },
    { id: "PH-008", name: "Post-op Drug Pack",             rate: 2500  },
  ],
  Procedures: [
    { id: "PR-001", name: "Dressing — Major",              rate: 800   },
    { id: "PR-002", name: "Catheterisation (Foley)",        rate: 600   },
    { id: "PR-003", name: "Nasogastric Tube Insertion",    rate: 400   },
    { id: "PR-004", name: "Oxygen Therapy (per day)",      rate: 500   },
    { id: "PR-005", name: "Ventilator Support (per day)",  rate: 5000  },
    { id: "PR-006", name: "Central Line Insertion",        rate: 3500  },
    { id: "PR-007", name: "Pleural Tap / Thoracentesis",   rate: 4000  },
    { id: "PR-008", name: "Peritoneal Dialysis (session)", rate: 6000  },
    { id: "PR-009", name: "Haemodialysis (session)",       rate: 4500  },
    { id: "PR-010", name: "Primary PCI / PTCA",            rate: 65000 },
    { id: "PR-011", name: "Coronary Angiography",          rate: 18000 },
    { id: "PR-012", name: "ORIF Surgery",                  rate: 48000 },
    { id: "PR-013", name: "Appendicectomy",                rate: 28000 },
    { id: "PR-014", name: "Laparoscopic Cholecystectomy",  rate: 35000 },
    { id: "PR-015", name: "LSCS (Caesarean Section)",      rate: 22000 },
  ],
  Radiology: [
    { id: "RA-001", name: "Chest X-Ray (Bedside/PA)",      rate: 500   },
    { id: "RA-002", name: "CT Scan — Head",                rate: 4500  },
    { id: "RA-003", name: "CT Scan — Abdomen + Pelvis",    rate: 5500  },
    { id: "RA-004", name: "CT Scan — Thorax",              rate: 4800  },
    { id: "RA-005", name: "MRI — Brain",                   rate: 8500  },
    { id: "RA-006", name: "MRI — Spine",                   rate: 9000  },
    { id: "RA-007", name: "Echocardiography (Bedside)",    rate: 2800  },
    { id: "RA-008", name: "USG Abdomen (Bedside)",         rate: 1500  },
    { id: "RA-009", name: "Portable X-Ray — Knee/Limb",    rate: 400   },
  ],
  Misc: [
    { id: "MI-001", name: "Admission Charges",             rate: 2000  },
    { id: "MI-002", name: "Daily Consumables Pack",        rate: 500   },
    { id: "MI-003", name: "OT Consumables",                rate: 3500  },
    { id: "MI-004", name: "Blood Transfusion (1 unit)",    rate: 2000  },
    { id: "MI-005", name: "Physiotherapy (per session)",   rate: 600   },
    { id: "MI-006", name: "Dietary Supplement",            rate: 350   },
    { id: "MI-007", name: "Ambulance Charges",             rate: 1200  },
  ],
};

const WARD_REVENUE = [
  { ward: "Cardiology",    gross: 196000 },
  { ward: "Orthopedics",   gross: 96500  },
  { ward: "Gen. Surgery",  gross: 84200  },
  { ward: "Gen. Medicine", gross: 28500  },
  { ward: "Gynecology",    gross: 38500  },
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
      <p className="font-mono text-[24px] font-black leading-none tracking-[-0.03em]"
         style={{ color: accent ? "var(--accent)" : "var(--foreground)" }}>{value}</p>
      {sub && <p className="font-sans text-[10px] text-muted-foreground">{sub}</p>}
      <div className="flex items-center gap-1.5">
        <TrendBadge delta={delta} positive={positive} />
        <span className="font-sans text-[9px] text-muted-foreground">vs last week</span>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: SettlementStatus }) {
  const MAP: Record<SettlementStatus, { label: string; cls: string }> = {
    "active":            { label: "Active",         cls: "bg-muted text-foreground/55"     },
    "pending-discharge": { label: "Pend. Discharge", cls: "bg-amber-500 text-white"         },
    "settled":           { label: "Settled",         cls: "bg-emerald-600 text-white"       },
    "tpa-pending":       { label: "TPA Pending",     cls: "bg-blue-600 text-white"          },
  };
  const { label, cls } = MAP[status];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${cls}`}>{label}</span>;
}

const CAT_ICON: Record<ChargeCategory, React.ComponentType<{ className?: string }>> = {
  Room:       PiHospital,
  Nursing:    PiStethoscope,
  Doctor:     PiStethoscope,
  Lab:        PiFlask,
  Pharmacy:   PiPill,
  Procedures: PiScissors,
  Radiology:  PiFlask,
  Misc:       PiReceipt,
};

const CAT_COLOR: Record<ChargeCategory, string> = {
  Room:       "var(--accent)",
  Nursing:    "var(--foreground)",
  Doctor:     "var(--foreground)",
  Lab:        "var(--foreground)",
  Pharmacy:   "var(--foreground)",
  Procedures: "var(--foreground)",
  Radiology:  "var(--foreground)",
  Misc:       "var(--foreground)",
};

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 text-[11px]">
      <p className="font-sans font-semibold text-foreground">{label}</p>
      <p className="font-mono font-bold" style={{ color: "var(--accent)" }}>{fmtShort(payload[0].value)}</p>
    </div>
  );
}

// ─── Add Charges Panel ────────────────────────────────────────────────────────

interface CartLine {
  uid:      string;
  itemId:   string;
  name:     string;
  category: ChargeCategory;
  rate:     number;
  qty:      number;
}

const CAT_TABS: ChargeCategory[] = ["Room", "Nursing", "Doctor", "Lab", "Pharmacy", "Procedures", "Radiology", "Misc"];

function AddChargesPanel() {
  const today = new Date().toISOString().slice(0, 10);
  const [accountId,  setAccountId]  = useState<string>("");
  const [category,   setCategory]   = useState<ChargeCategory>("Room");
  const [catalogQ,   setCatalogQ]   = useState<string>("");
  const [cart,       setCart]       = useState<CartLine[]>([]);
  const [posted,     setPosted]     = useState(false);
  const [chargeDate, setChargeDate] = useState(today);

  const activeAccounts = IPD_ACCOUNTS.filter((a) => a.status !== "settled");
  const selectedAccount = IPD_ACCOUNTS.find((a) => a.id === accountId) ?? null;

  const catalogItems = IPD_CHARGE_CATALOG[category].filter((it) =>
    catalogQ === "" || it.name.toLowerCase().includes(catalogQ.toLowerCase()),
  );

  function addToCart(item: { id: string; name: string; rate: number }) {
    setCart((prev) => {
      const existing = prev.find((l) => l.itemId === item.id);
      if (existing) return prev.map((l) => l.itemId === item.id ? { ...l, qty: l.qty + 1 } : l);
      return [...prev, { uid: `${item.id}-${Date.now()}`, itemId: item.id, name: item.name, category, rate: item.rate, qty: 1 }];
    });
  }

  function setQty(uid: string, qty: number) {
    if (qty < 1) { removeFromCart(uid); return; }
    setCart((prev) => prev.map((l) => l.uid === uid ? { ...l, qty } : l));
  }

  function removeFromCart(uid: string) {
    setCart((prev) => prev.filter((l) => l.uid !== uid));
  }

  const cartTotal = cart.reduce((s, l) => s + l.rate * l.qty, 0);

  function postCharges() {
    if (!accountId || cart.length === 0) return;
    setPosted(true);
    setTimeout(() => { setPosted(false); setCart([]); }, 2400);
  }

  return (
    <div className="flex flex-col rounded-xl border border-border/50 bg-card overflow-hidden h-full">
      {/* Panel header */}
      <div className="border-b border-border/40 px-5 py-3.5">
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">IPD Charge Generator</p>
        <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Add Charges to Account</p>
      </div>

      <div className="flex flex-col gap-0 overflow-y-auto flex-1">

        {/* Step 1 — Select account */}
        <div className="border-b border-border/40 px-5 py-4">
          <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
            1 · Select Patient / Account
          </p>
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            aria-label="Select IPD account"
            className="w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">— Choose active account —</option>
            {activeAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.patient} · {a.id} · {a.ward}
              </option>
            ))}
          </select>

          {selectedAccount && (
            <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg bg-muted/40 px-3 py-2.5">
              <div>
                <p className="font-sans text-[8.5px] uppercase tracking-[0.15em] text-foreground/35">Ward</p>
                <p className="font-sans text-[10.5px] font-semibold text-foreground">{selectedAccount.ward}</p>
              </div>
              <div>
                <p className="font-sans text-[8.5px] uppercase tracking-[0.15em] text-foreground/35">LOS</p>
                <p className="font-mono text-[10.5px] font-semibold text-foreground">{selectedAccount.los}d</p>
              </div>
              <div>
                <p className="font-sans text-[8.5px] uppercase tracking-[0.15em] text-foreground/35">Balance</p>
                <p className="font-mono text-[10.5px] font-bold" style={{ color: selectedAccount.balance > 0 ? "var(--destructive)" : "var(--foreground)" }}>
                  {selectedAccount.balance > 0 ? fmtINR(selectedAccount.balance) : "Settled"}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Step 2 — Charge date */}
        <div className="border-b border-border/40 px-5 py-3">
          <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
            2 · Charge Date
          </p>
          <input
            type="date"
            value={chargeDate}
            onChange={(e) => setChargeDate(e.target.value)}
            aria-label="Charge date"
            className="rounded-lg border border-border/60 bg-muted px-3 py-1.5 font-mono text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        {/* Step 3 — Category tabs */}
        <div className="border-b border-border/40 px-5 py-3">
          <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
            3 · Category
          </p>
          <div className="flex flex-wrap gap-1.5">
            {CAT_TABS.map((cat) => {
              const Icon = CAT_ICON[cat];
              return (
                <button
                  key={cat}
                  onClick={() => { setCategory(cat); setCatalogQ(""); }}
                  aria-pressed={category === cat}
                  className={`flex items-center gap-1 rounded-full border px-2.5 py-1 font-sans text-[10px] font-semibold transition-all ${
                    category === cat
                      ? "border-accent bg-accent text-white"
                      : "border-border/60 bg-muted text-foreground/55 hover:text-foreground"
                  }`}
                >
                  <Icon className="size-3" aria-hidden="true" />
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 4 — Charge catalog */}
        <div className="border-b border-border/40 px-5 py-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
              4 · Charges — {category}
            </p>
            <div className="relative">
              <PiMagnifyingGlass className="absolute left-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                type="search" placeholder="Filter…" value={catalogQ} onChange={(e) => setCatalogQ(e.target.value)}
                aria-label="Filter charge catalog"
                className="h-6 w-28 rounded-lg border border-border/60 bg-muted pl-6 pr-2 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>

          <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
            {catalogItems.map((item) => {
              const inCart = cart.find((l) => l.itemId === item.id);
              return (
                <div key={item.id}
                  className="group flex items-center justify-between rounded-lg border border-border/40 bg-muted/30 px-3 py-2 transition-colors hover:bg-muted/60">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-sans text-[10.5px] font-semibold text-foreground">{item.name}</p>
                    <p className="font-mono text-[9px] tabular-nums text-muted-foreground">{fmtINR(item.rate)}</p>
                  </div>
                  <button
                    onClick={() => addToCart(item)}
                    aria-label={`Add ${item.name} to charges`}
                    className={`ml-2 flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold transition-all ${
                      inCart
                        ? "bg-accent text-white"
                        : "border border-border/60 bg-card text-foreground/60 hover:border-accent hover:text-accent"
                    }`}
                  >
                    <PiPlusCircle className="size-3" aria-hidden="true" />
                    {inCart ? `×${inCart.qty}` : "Add"}
                  </button>
                </div>
              );
            })}
            {catalogItems.length === 0 && (
              <p className="py-3 text-center font-sans text-[10px] text-muted-foreground">No matches</p>
            )}
          </div>
        </div>

        {/* Cart */}
        <div className="px-5 py-3 flex-1">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
              Charge Lines — {cart.length}
            </p>
            {cart.length > 0 && (
              <button onClick={() => setCart([])} aria-label="Clear all charge lines"
                className="font-sans text-[9.5px] font-semibold text-rose-500 hover:text-rose-600 transition-colors">
                Clear all
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <PiReceipt className="mb-1.5 size-7 text-foreground/15" aria-hidden="true" />
              <p className="font-sans text-[10.5px] text-muted-foreground">No charges added yet</p>
              <p className="font-sans text-[9.5px] text-muted-foreground/60">Select items from the catalog above</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {cart.map((line) => {
                const Icon = CAT_ICON[line.category];
                return (
                  <div key={line.uid}
                    className="flex items-center gap-2 rounded-lg border border-border/40 bg-muted/20 px-3 py-2">
                    <Icon className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-sans text-[10px] font-semibold text-foreground">{line.name}</p>
                      <p className="font-mono text-[9px] tabular-nums text-muted-foreground">{fmtINR(line.rate)} × {line.qty} = {fmtINR(line.rate * line.qty)}</p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button onClick={() => setQty(line.uid, line.qty - 1)} aria-label="Decrease quantity"
                        className="flex size-5 items-center justify-center rounded border border-border/50 bg-muted text-foreground/60 hover:text-foreground transition-colors">
                        <PiMinus className="size-2.5" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center font-mono text-[10px] tabular-nums text-foreground">{line.qty}</span>
                      <button onClick={() => setQty(line.uid, line.qty + 1)} aria-label="Increase quantity"
                        className="flex size-5 items-center justify-center rounded border border-border/50 bg-muted text-foreground/60 hover:text-foreground transition-colors">
                        <PiPlus className="size-2.5" aria-hidden="true" />
                      </button>
                      <button onClick={() => removeFromCart(line.uid)} aria-label="Remove charge line"
                        className="ml-1 flex size-5 items-center justify-center rounded text-rose-400 hover:text-rose-600 transition-colors">
                        <PiTrash className="size-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer — totals + post button */}
      <div className="border-t border-border/40 bg-muted/10 px-5 py-3.5">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-sans text-[11px] text-foreground/60">
            {cart.length} line{cart.length !== 1 ? "s" : ""}
          </span>
          <span className="font-mono text-[16px] font-black tabular-nums" style={{ color: "var(--accent)" }}>
            {fmtINR(cartTotal)}
          </span>
        </div>

        <AnimatePresence mode="wait">
          {posted ? (
            <motion.div key="success"
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-white">
              <PiCheckCircle className="size-4" aria-hidden="true" />
              <span className="font-sans text-[12px] font-semibold">Charges Posted Successfully</span>
            </motion.div>
          ) : (
            <motion.button key="btn"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              onClick={postCharges}
              disabled={!accountId || cart.length === 0}
              aria-label="Post charges to IPD account"
              className="w-full rounded-lg py-2.5 font-sans text-[12px] font-bold transition-all disabled:cursor-not-allowed disabled:opacity-40"
              style={{ background: "var(--accent)", color: "white" }}
              whileHover={accountId && cart.length > 0 ? { scale: 1.01 } : undefined}
              whileTap={accountId && cart.length > 0 ? { scale: 0.98 } : undefined}
            >
              Post Charges to Account
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Account Detail Drawer ────────────────────────────────────────────────────

function AccountDetailDrawer({ account, onClose }: { account: IPDAccount; onClose: () => void }) {
  const [showSettle, setShowSettle] = useState(false);
  const [payMode,    setPayMode]    = useState<"Cash" | "Card" | "UPI" | "Insurance">("Insurance");

  const byCategory = account.charges.reduce<Record<string, number>>((acc, c) => {
    acc[c.category] = (acc[c.category] ?? 0) + c.amount;
    return acc;
  }, {});

  return (
    <motion.div
      initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
      transition={{ type: "spring", stiffness: 320, damping: 38 }}
      className="fixed right-0 top-0 bottom-0 z-50 flex w-[520px] flex-col border-l border-border/60 bg-background"
      style={{ maxWidth: "95vw" }}
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b border-border/40 px-6 py-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">
            IPD Account · {account.id}
          </p>
          <p className="mt-0.5 font-display text-[16px] font-bold text-foreground">{account.patient}</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-mono text-[10px] tabular-nums text-foreground/40">{account.mrn}</span>
            <span className="text-foreground/25">·</span>
            <span className="font-sans text-[10px] text-muted-foreground">{account.ward} · Bed {account.bed}</span>
            <StatusPill status={account.status} />
          </div>
        </div>
        <button onClick={onClose} aria-label="Close account detail"
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <PiX className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-0 overflow-y-auto">

        {/* Patient & admission summary */}
        <div className="grid grid-cols-3 gap-0 border-b border-border/40">
          {[
            { label: "Doctor",      value: account.doctor.replace("Dr. ", "") },
            { label: "LOS",         value: `${account.los} days`              },
            { label: "Admitted",    value: account.admitDate                   },
          ].map(({ label, value }) => (
            <div key={label} className="border-r border-border/30 last:border-0 px-5 py-3">
              <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{label}</p>
              <p className="mt-0.5 font-sans text-[12px] font-semibold text-foreground">{value}</p>
            </div>
          ))}
        </div>

        {/* Payer info */}
        <div className="flex items-center justify-between border-b border-border/40 px-5 py-3">
          <div>
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">Payer</p>
            <p className="mt-0.5 font-sans text-[12px] font-semibold text-foreground">{account.payer}</p>
            {account.tpaRef && (
              <p className="font-mono text-[9.5px] text-foreground/40">{account.tpaRef}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-border/50 bg-muted px-2.5 py-1 font-sans text-[10px] font-semibold text-foreground/60">
              <PiShield className="size-3" aria-hidden="true" /> {account.payerType}
            </span>
            {account.packageBill && (
              <span className="inline-flex items-center rounded-full border border-border/50 bg-muted px-2.5 py-1 font-sans text-[10px] font-semibold text-foreground/60">
                Package Bill
              </span>
            )}
          </div>
        </div>

        {/* Category breakdown */}
        <div className="border-b border-border/40 px-5 py-4">
          <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">
            Charge Breakdown
          </p>
          <div className="space-y-2.5">
            {Object.entries(byCategory).map(([cat, amt]) => {
              const Icon = CAT_ICON[cat as ChargeCategory] ?? PiReceipt;
              const pct  = Math.round((amt / account.gross) * 100);
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <Icon className="size-3.5 text-muted-foreground/60" aria-hidden="true" />
                      <span className="font-sans text-[11px] text-foreground/70">{cat}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{pct}%</span>
                      <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtINR(amt)}</span>
                    </div>
                  </div>
                  <div className="h-[3px] w-full rounded-full bg-border/40">
                    <div className="h-full rounded-full transition-all"
                         style={{ width: `${pct}%`, background: CAT_COLOR[cat as ChargeCategory] ?? "var(--foreground)", opacity: 0.6 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Line items */}
        <div className="border-b border-border/40 px-5 py-4">
          <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">
            Itemised Charges
          </p>
          <div className="space-y-0 rounded-xl border border-border/50 overflow-hidden">
            {account.charges.map((c, i) => (
              <div key={i} className={`flex items-start justify-between gap-2 px-4 py-2.5 ${i % 2 !== 0 ? "bg-muted/20" : ""} border-b border-border/30 last:border-0`}>
                <div className="flex items-start gap-2 min-w-0">
                  {(() => { const Icon = CAT_ICON[c.category]; return <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />; })()}
                  <div className="min-w-0">
                    <p className="font-sans text-[11px] font-semibold leading-snug text-foreground">{c.desc}</p>
                    <p className="font-sans text-[9.5px] text-muted-foreground">{c.date} · {c.category} · ×{c.qty}</p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtINR(c.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bill summary */}
        <div className="border-b border-border/40 px-5 py-4">
          <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">
            Bill Summary
          </p>
          <div className="space-y-1.5">
            {[
              { label: "Gross Total",  value: account.gross,    cls: "" },
              { label: "Advance Paid", value: -account.advance, cls: "text-emerald-600 dark:text-emerald-400" },
              { label: "Discount",     value: -account.discount, cls: account.discount ? "text-emerald-600 dark:text-emerald-400" : "" },
            ].map(({ label, value, cls }) => (
              <div key={label} className="flex items-center justify-between">
                <span className="font-sans text-[11px] text-foreground/60">{label}</span>
                <span className={`font-mono text-[11px] tabular-nums font-semibold ${cls || "text-foreground"}`}>
                  {value < 0 ? `−${fmtINR(-value)}` : fmtINR(value)}
                </span>
              </div>
            ))}
            <div className="h-px bg-border/40" />
            <div className="flex items-center justify-between">
              <span className="font-sans text-[12px] font-bold text-foreground">Balance Due</span>
              <span className="font-mono text-[18px] font-black tabular-nums" style={{ color: account.balance > 0 ? "var(--destructive)" : "var(--accent)" }}>
                {account.balance > 0 ? fmtINR(account.balance) : "Settled"}
              </span>
            </div>
          </div>
        </div>

        {/* Settlement panel */}
        {account.balance > 0 && account.status !== "settled" && (
          <div className="px-5 py-4">
            <button onClick={() => setShowSettle((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl border border-border/60 bg-muted/30 px-4 py-3">
              <span className="font-sans text-[12px] font-semibold text-foreground">Collect Payment / Settle</span>
              <PiCaretDown className={`size-4 text-muted-foreground transition-transform ${showSettle ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            <AnimatePresence>
              {showSettle && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden">
                  <div className="mt-3 space-y-3">
                    <div>
                      <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">Payment Mode</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(["Cash", "Card", "UPI", "Insurance"] as const).map((m) => (
                          <button key={m} onClick={() => setPayMode(m)}
                            className={`rounded-lg border px-3 py-1.5 font-sans text-[11px] font-semibold transition-colors ${
                              payMode === m ? "border-transparent text-white" : "border-border/60 bg-muted text-foreground/60 hover:text-foreground"
                            }`}
                            style={payMode === m ? { background: "var(--accent)" } : {}}>{m}</button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 font-sans text-[12px] font-bold text-white"
                        style={{ background: "var(--accent)" }}>
                        <PiCheckCircle className="size-4" aria-hidden="true" />
                        Collect {fmtINR(account.balance)}
                      </button>
                      <button className="flex items-center gap-1 rounded-xl border border-border/60 bg-card px-4 py-2.5 font-sans text-[11px] font-semibold text-foreground/60 hover:text-foreground">
                        <PiPrinter className="size-4" aria-hidden="true" /> Receipt
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 border-t border-border/40 px-5 py-4">
          <button className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2 font-sans text-[11px] font-semibold text-foreground/60 hover:text-foreground">
            <PiPrinter className="size-3.5" aria-hidden="true" /> Print Bill
          </button>
          <button className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2 font-sans text-[11px] font-semibold text-foreground/60 hover:text-foreground">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Download
          </button>
          {account.payerType === "Insurance" && (
            <button className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2 font-sans text-[11px] font-semibold text-foreground/60 hover:text-foreground">
              <PiShield className="size-3.5" aria-hidden="true" /> TPA Submit
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const STATUS_FILTERS = ["all", "active", "pending-discharge", "tpa-pending", "settled"] as const;

export default function IPDBillingPage() {
  const [selectedAccount, setSelectedAccount] = useState<IPDAccount | null>(null);
  const [search,          setSearch]          = useState("");
  const [statusFilter,    setStatusFilter]    = useState<typeof STATUS_FILTERS[number]>("all");

  const filtered = IPD_ACCOUNTS.filter((a) => {
    const matchSearch = search === "" ||
      a.patient.toLowerCase().includes(search.toLowerCase()) ||
      a.id.toLowerCase().includes(search.toLowerCase()) ||
      a.ward.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || a.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const totalGross    = IPD_ACCOUNTS.reduce((s, a) => s + a.gross, 0);
  const totalBalance  = IPD_ACCOUNTS.reduce((s, a) => s + a.balance, 0);
  const activeCount   = IPD_ACCOUNTS.filter((a) => a.status === "active").length;
  const pendingDischarge = IPD_ACCOUNTS.filter((a) => a.status === "pending-discharge").length;

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Finance › IPD Billing
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            IPD Billing
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            Inpatient accounts · Accumulated charges · Settlement
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2 font-sans text-[12px] font-semibold text-foreground/70 transition-colors hover:text-foreground"
            aria-label="Export IPD billing report">
            <PiDownloadSimple className="size-4" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard eyebrow="Active IPD Bills" value={String(activeCount)}           delta="+2"     positive icon={PiHospital} />
        <KpiCard eyebrow="Gross MTD"        value={fmtShort(totalGross)}          delta="+14.2%" positive icon={PiCurrencyInr} accent />
        <KpiCard eyebrow="Outstanding"      value={fmtShort(totalBalance)}        delta="-8.1%"  positive icon={PiClock} />
        <KpiCard eyebrow="Pend. Discharge"  value={String(pendingDischarge)}      sub="Awaiting final settlement" delta="+1" positive={false} icon={PiWarning} />
      </div>

      {/* ── Main grid: Charge generator (2/5) + Accounts table (3/5) ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

        {/* Add Charges panel — 2/5 */}
        <div className="lg:col-span-2">
          <AddChargesPanel />
        </div>

        {/* Accounts table — 3/5 */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card lg:col-span-3">
          <div className="flex items-center justify-between border-b border-border/40 px-5 py-3.5">
            <p className="font-display text-[13px] font-bold text-foreground">IPD Accounts</p>
            <div className="flex items-center gap-2">
              {/* Status filter */}
              <div className="flex items-center gap-0.5 rounded-full bg-muted p-0.5">
                {(["all", "active", "pending-discharge", "settled"] as const).map((s) => (
                  <button key={s} onClick={() => setStatusFilter(s)} aria-pressed={statusFilter === s}
                    className={`rounded-full px-2.5 py-0.5 font-sans text-[10px] font-semibold transition-colors ${
                      statusFilter === s ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                    }`}>
                    {s === "all" ? "All" : s === "pending-discharge" ? "Discharge" : s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
              <div className="relative">
                <PiMagnifyingGlass className="absolute left-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input type="search" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search IPD accounts"
                  className="h-7 w-32 rounded-lg border border-border/60 bg-muted pl-6 pr-2 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left" aria-label="IPD billing accounts">
              <thead>
                <tr className="border-b border-border/40">
                  {["Account #", "Patient", "Ward / LOS", "Diagnosis", "Payer", "Balance", "Status", ""].map((h) => (
                    <th key={h} scope="col" className="px-4 py-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((a, i) => (
                  <tr key={a.id}
                    className={`group border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}
                    onClick={() => setSelectedAccount(a)} style={{ cursor: "pointer" }}>
                    <td className="px-4 py-3">
                      <span className="font-mono text-[10px] tabular-nums text-foreground/45">{a.id}</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-sans text-[11px] font-semibold text-foreground">{a.patient}</p>
                      <p className="font-mono text-[9px] tabular-nums text-foreground/35">{a.mrn} · {a.age}y {a.gender}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-sans text-[10.5px] text-foreground/60">{a.ward}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <PiCalendar className="size-3 text-muted-foreground" aria-hidden="true" />
                        <span className="font-mono text-[9px] tabular-nums text-muted-foreground">{a.los}d · {a.admitDate}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-[120px]">
                      <p className="font-sans text-[10.5px] leading-snug text-foreground/60 truncate">{a.diagnosis}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-sans text-[10px] text-foreground/55">{a.payer}</p>
                    </td>
                    <td className="px-4 py-3">
                      {a.balance > 0 ? (
                        <span className="font-mono text-[11px] font-bold tabular-nums" style={{ color: "var(--destructive)" }}>
                          {fmtINR(a.balance)}
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          Settled
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={a.status} />
                    </td>
                    <td className="pr-3 py-3">
                      <PiArrowRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
            <span className="font-sans text-[10px] text-muted-foreground">
              {filtered.length} accounts · Outstanding: <span className="font-mono font-bold text-foreground">{fmtShort(filtered.reduce((s, a) => s + a.balance, 0))}</span>
            </span>
            <span className="font-sans text-[10px] text-foreground/40">Click a row to view charges & settle</span>
          </div>
        </div>
      </div>

      {/* ── Second row: Ward chart + Payer mix ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

        {/* Ward revenue chart — 2/5 */}
        <div className="flex flex-col rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <div className="mb-3">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              Revenue by Ward
            </p>
            <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Active IPD Billing</p>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={WARD_REVENUE} layout="vertical" margin={{ top: 0, right: 48, left: 0, bottom: 0 }} barSize={8}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} horizontal={false} />
              <XAxis type="number" tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${v / 1000}K`} />
              <YAxis type="category" dataKey="ward" width={78} tick={{ fontFamily: "var(--font-sans)", fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
              <Bar dataKey="gross" name="Gross Billing" radius={[0, 4, 4, 0]}>
                {WARD_REVENUE.map((_, i) => (
                  <Cell key={i} fill={i === 0 ? "var(--accent)" : "var(--foreground)"} fillOpacity={i === 0 ? 1 : 0.12 + i * 0.06} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Payer mix — 3/5 */}
        <div className="flex flex-col rounded-xl border border-border/50 bg-card p-5 lg:col-span-3">
          <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">Payer Mix Breakdown</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["Insurance", "Self", "Govt", "Corporate"] as const).map((pt) => {
              const accounts = IPD_ACCOUNTS.filter((a) => a.payerType === pt);
              const total    = accounts.reduce((s, a) => s + a.gross, 0);
              if (total === 0) return null;
              const pct = Math.round((total / IPD_ACCOUNTS.reduce((s, a) => s + a.gross, 0)) * 100);
              return (
                <div key={pt} className="rounded-lg border border-border/40 bg-muted/30 px-4 py-3">
                  <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/35">{pt}</p>
                  <p className="mt-1 font-mono text-[20px] font-black leading-none tabular-nums text-foreground">{fmtShort(total)}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-mono text-[9.5px] tabular-nums text-muted-foreground">{accounts.length} pts</span>
                    <span className="font-mono text-[9.5px] font-bold tabular-nums" style={{ color: "var(--accent)" }}>{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-[3px] w-full rounded-full bg-border/40">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--accent)", opacity: 0.7 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Detail drawer */}
      <AnimatePresence>
        {selectedAccount && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm"
              onClick={() => setSelectedAccount(null)} />
            <AccountDetailDrawer account={selectedAccount} onClose={() => setSelectedAccount(null)} />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
