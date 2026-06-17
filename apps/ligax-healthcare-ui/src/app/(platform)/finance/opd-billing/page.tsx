"use client";

import { useRef, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiReceipt, PiPlus, PiTrash,
  PiPrinter, PiDownloadSimple, PiCheckCircle, PiClock, PiWarning,
  PiX, PiCurrencyInr, PiCreditCard, PiQrCode, PiBank, PiMoney,
  PiUserCircle, PiStethoscope, PiFlask, PiPill, PiSyringe,
  PiCaretDown, PiCheck,
} from "react-icons/pi";
import { SPRING_HOVER, POP_SPRING } from "@/lib/motion";
import { AIButton } from "@/components/ui/ai-button";

// ─── Types ────────────────────────────────────────────────────────────────────

type BillStatus   = "paid" | "pending" | "partial" | "waived";
type PaymentMode  = "Cash" | "Card" | "UPI" | "NEFT" | "Insurance";
type ServiceGroup = "Consultation" | "Diagnostics" | "Pharmacy" | "Procedures" | "Radiology";

interface ServiceItem {
  id:       string;
  group:    ServiceGroup;
  name:     string;
  rate:     number;
  taxPct:   number;
}

interface BillLine {
  service: ServiceItem;
  qty:     number;
}

interface OPDBill {
  id:       string;
  patient:  string;
  mrn:      string;
  age:      number;
  gender:   "M" | "F";
  doctor:   string;
  dept:     string;
  date:     string;
  time:     string;
  items:    number;
  gross:    number;
  discount: number;
  net:      number;
  paid:     number;
  status:   BillStatus;
  mode:     PaymentMode;
  payer:    string;
}

// ─── Static data ──────────────────────────────────────────────────────────────

const SERVICE_CATALOG: ServiceItem[] = [
  // Consultation
  { id: "CON-001", group: "Consultation",  name: "General Physician Consult",       rate: 500,   taxPct: 0  },
  { id: "CON-002", group: "Consultation",  name: "Specialist Consult (Cardiology)",  rate: 1200,  taxPct: 0  },
  { id: "CON-003", group: "Consultation",  name: "Specialist Consult (Orthopedics)", rate: 1000,  taxPct: 0  },
  { id: "CON-004", group: "Consultation",  name: "Pediatrician Consult",            rate: 700,   taxPct: 0  },
  { id: "CON-005", group: "Consultation",  name: "Gynecologist Consult",            rate: 900,   taxPct: 0  },
  // Diagnostics
  { id: "DIA-001", group: "Diagnostics",   name: "CBC (Complete Blood Count)",       rate: 350,   taxPct: 5  },
  { id: "DIA-002", group: "Diagnostics",   name: "Lipid Profile",                   rate: 600,   taxPct: 5  },
  { id: "DIA-003", group: "Diagnostics",   name: "Thyroid Panel (T3/T4/TSH)",       rate: 900,   taxPct: 5  },
  { id: "DIA-004", group: "Diagnostics",   name: "HbA1c",                           rate: 450,   taxPct: 5  },
  { id: "DIA-005", group: "Diagnostics",   name: "Urine Routine & Microscopy",      rate: 150,   taxPct: 5  },
  { id: "DIA-006", group: "Diagnostics",   name: "ECG (12-lead)",                   rate: 300,   taxPct: 5  },
  { id: "DIA-007", group: "Diagnostics",   name: "2D Echo",                         rate: 2500,  taxPct: 12 },
  // Pharmacy
  { id: "PHA-001", group: "Pharmacy",      name: "Amoxicillin 500mg × 10",          rate: 85,    taxPct: 0  },
  { id: "PHA-002", group: "Pharmacy",      name: "Paracetamol 650mg × 20",          rate: 45,    taxPct: 0  },
  { id: "PHA-003", group: "Pharmacy",      name: "Metformin 500mg × 30",            rate: 120,   taxPct: 0  },
  // Procedures
  { id: "PRO-001", group: "Procedures",    name: "Dressing (Minor Wound)",          rate: 250,   taxPct: 5  },
  { id: "PRO-002", group: "Procedures",    name: "Suture Removal",                  rate: 300,   taxPct: 5  },
  { id: "PRO-003", group: "Procedures",    name: "IV Cannulation",                  rate: 200,   taxPct: 5  },
  { id: "PRO-004", group: "Procedures",    name: "Nebulisation",                    rate: 350,   taxPct: 5  },
  { id: "PRO-005", group: "Procedures",    name: "Plaster of Paris (POP)",          rate: 1200,  taxPct: 5  },
  // Radiology
  { id: "RAD-001", group: "Radiology",     name: "X-Ray Chest (PA)",                rate: 400,   taxPct: 12 },
  { id: "RAD-002", group: "Radiology",     name: "X-Ray (Single Joint)",            rate: 350,   taxPct: 12 },
  { id: "RAD-003", group: "Radiology",     name: "USG Abdomen",                     rate: 1500,  taxPct: 12 },
  { id: "RAD-004", group: "Radiology",     name: "USG Pelvis",                      rate: 1200,  taxPct: 12 },
];

const SERVICE_GROUPS: ServiceGroup[] = ["Consultation", "Diagnostics", "Pharmacy", "Procedures", "Radiology"];

const GROUP_ICON: Record<ServiceGroup, React.ComponentType<{ className?: string }>> = {
  Consultation: PiStethoscope,
  Diagnostics:  PiFlask,
  Pharmacy:     PiPill,
  Procedures:   PiSyringe,
  Radiology:    PiFlask,
};

const RECENT_BILLS: OPDBill[] = [
  { id: "OPD-2026-1842", patient: "Arun Sharma",          mrn: "MRN-104231", age: 42, gender: "M", doctor: "Dr. Rajan Pillai",      dept: "Cardiology",    date: "22 May '26", time: "09:14", items: 4, gross: 4850,  discount: 0,   net: 4850,  paid: 4850,  status: "paid",    mode: "UPI",       payer: "Self"             },
  { id: "OPD-2026-1841", patient: "Priya Nair",            mrn: "MRN-104228", age: 34, gender: "F", doctor: "Dr. Kavitha Srinivas",  dept: "Gynecology",    date: "22 May '26", time: "09:52", items: 2, gross: 1800,  discount: 0,   net: 1800,  paid: 0,     status: "pending", mode: "Cash",      payer: "Self"             },
  { id: "OPD-2026-1840", patient: "Rajesh Kumar",          mrn: "MRN-104220", age: 58, gender: "M", doctor: "Dr. S. Murugesan",      dept: "Gen. Medicine", date: "22 May '26", time: "10:30", items: 5, gross: 2350,  discount: 200, net: 2150,  paid: 2150,  status: "paid",    mode: "Cash",      payer: "Self"             },
  { id: "OPD-2026-1839", patient: "Deepa Suresh",          mrn: "MRN-104218", age: 29, gender: "F", doctor: "Dr. Anand Kumar",       dept: "Orthopedics",   date: "22 May '26", time: "10:48", items: 3, gross: 3800,  discount: 0,   net: 3800,  paid: 2000,  status: "partial", mode: "Card",      payer: "Self"             },
  { id: "OPD-2026-1838", patient: "Vinod Menon",           mrn: "MRN-104211", age: 65, gender: "M", doctor: "Dr. Rajan Pillai",      dept: "Cardiology",    date: "22 May '26", time: "11:05", items: 3, gross: 4050,  discount: 0,   net: 4050,  paid: 4050,  status: "paid",    mode: "Insurance", payer: "Star Health"      },
  { id: "OPD-2026-1837", patient: "Kavitha Raghunathan",   mrn: "MRN-104204", age: 8,  gender: "F", doctor: "Dr. Leela Krishnan",    dept: "Pediatrics",    date: "22 May '26", time: "11:22", items: 2, gross: 1050,  discount: 0,   net: 1050,  paid: 1050,  status: "paid",    mode: "UPI",       payer: "Self"             },
  { id: "OPD-2026-1836", patient: "Sathya Narayanan",      mrn: "MRN-104208", age: 51, gender: "M", doctor: "Dr. S. Murugesan",      dept: "Gen. Medicine", date: "21 May '26", time: "14:10", items: 6, gross: 1900,  discount: 0,   net: 1900,  paid: 0,     status: "pending", mode: "Cash",      payer: "Self"             },
  { id: "OPD-2026-1835", patient: "Murugesan Pillai",      mrn: "MRN-104198", age: 70, gender: "M", doctor: "Dr. Leela Krishnan",    dept: "Gen. Medicine", date: "21 May '26", time: "15:30", items: 3, gross: 750,   discount: 750, net: 0,     paid: 0,     status: "waived",  mode: "Cash",      payer: "Self"             },
];

const HOURLY_COLLECTION = [
  { hour: "08:00", amount: 3200 },
  { hour: "09:00", amount: 8400 },
  { hour: "10:00", amount: 12600 },
  { hour: "11:00", amount: 9800 },
  { hour: "12:00", amount: 6200 },
  { hour: "13:00", amount: 3800 },
  { hour: "14:00", amount: 7100 },
  { hour: "15:00", amount: 5400 },
  { hour: "16:00", amount: 4200 },
  { hour: "17:00", amount: 2100 },
];

const MOCK_PATIENTS = [
  { mrn: "MRN-104265", name: "Anika Sharma",    age: 27, gender: "F" as const, phone: "98400-12345" },
  { mrn: "MRN-104263", name: "Babu Krishnaraj", age: 44, gender: "M" as const, phone: "98401-67890" },
  { mrn: "MRN-104260", name: "Chitra Devi",     age: 61, gender: "F" as const, phone: "98402-11223" },
  { mrn: "MRN-104258", name: "Dev Anand",       age: 35, gender: "M" as const, phone: "98403-44556" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const fmtShort = (n: number) =>
  n >= 100_000 ? `₹${(n / 100_000).toFixed(1)}L` :
  n >= 1_000   ? `₹${(n / 1_000).toFixed(1)}K`   :
                 `₹${n}`;

// ─── Sub-components ───────────────────────────────────────────────────────────

function TrendBadge({ delta, positive }: { delta: string; positive: boolean }) {
  return (
    <span className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-bold ${positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
      {positive ? <PiArrowUp className="size-2.5" aria-hidden="true" /> : <PiArrowDown className="size-2.5" aria-hidden="true" />}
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
        <span className="font-sans text-[9px] text-muted-foreground">vs yesterday</span>
      </div>
    </div>
  );
}

function BillStatusPill({ status }: { status: BillStatus }) {
  const MAP: Record<BillStatus, { label: string; cls: string }> = {
    paid:    { label: "Paid",    cls: "bg-emerald-600 text-white"                },
    pending: { label: "Pending", cls: "bg-muted text-foreground/55"              },
    partial: { label: "Partial", cls: "bg-amber-500 text-white"                  },
    waived:  { label: "Waived",  cls: "bg-foreground/15 text-foreground/50"      },
  };
  const { label, cls } = MAP[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${cls}`}>
      {label}
    </span>
  );
}

function PayModeChip({ mode }: { mode: PaymentMode }) {
  const ICONS: Record<PaymentMode, React.ComponentType<{ className?: string }>> = {
    Cash:      PiMoney,
    Card:      PiCreditCard,
    UPI:       PiQrCode,
    NEFT:      PiBank,
    Insurance: PiReceipt,
  };
  const Icon = ICONS[mode];
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[9px] font-semibold text-muted-foreground">
      <Icon className="size-3" aria-hidden="true" />{mode}
    </span>
  );
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 text-[11px]">
      <p className="font-sans font-semibold text-foreground">{label}</p>
      <p className="font-mono font-bold" style={{ color: "var(--accent)" }}>{fmtShort(payload[0].value)}</p>
    </div>
  );
}

// ─── Quick Bill panel ─────────────────────────────────────────────────────────

function QuickBillPanel() {
  const [patientQuery, setPatientQuery] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<typeof MOCK_PATIENTS[number] | null>(null);
  const [showPatientDrop, setShowPatientDrop] = useState(false);
  const [lines, setLines] = useState<BillLine[]>([]);
  const [serviceQuery, setServiceQuery] = useState("");
  const [showServiceDrop, setShowServiceDrop] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [payMode, setPayMode] = useState<PaymentMode>("Cash");
  const [billed, setBilled] = useState(false);

  const patientMatches = MOCK_PATIENTS.filter(
    (p) => patientQuery.length > 1 &&
      (p.name.toLowerCase().includes(patientQuery.toLowerCase()) ||
       p.mrn.toLowerCase().includes(patientQuery.toLowerCase()))
  );

  const serviceMatches = useMemo(() =>
    SERVICE_CATALOG.filter(
      (s) => serviceQuery.length > 0 &&
        (s.name.toLowerCase().includes(serviceQuery.toLowerCase()) ||
         s.group.toLowerCase().includes(serviceQuery.toLowerCase()))
    ).slice(0, 8),
  [serviceQuery]);

  const gross   = lines.reduce((s, l) => s + l.service.rate * l.qty, 0);
  const taxAmt  = lines.reduce((s, l) => s + (l.service.rate * l.qty * l.service.taxPct) / 100, 0);
  const netAmt  = gross + taxAmt - discount;

  const addLine = (svc: ServiceItem) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.service.id === svc.id);
      if (existing) return prev.map((l) => l.service.id === svc.id ? { ...l, qty: l.qty + 1 } : l);
      return [...prev, { service: svc, qty: 1 }];
    });
    setServiceQuery("");
    setShowServiceDrop(false);
  };

  const removeLine = (id: string) => setLines((p) => p.filter((l) => l.service.id !== id));

  const updateQty = (id: string, qty: number) =>
    qty < 1 ? removeLine(id) : setLines((p) => p.map((l) => l.service.id === id ? { ...l, qty } : l));

  const generateBill = () => { if (selectedPatient && lines.length) setBilled(true); };
  const resetForm    = () => { setSelectedPatient(null); setPatientQuery(""); setLines([]); setDiscount(0); setPayMode("Cash"); setBilled(false); };

  if (billed) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-12">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: "var(--accent)" }}>
          <PiCheckCircle className="size-7 text-white" aria-hidden="true" />
        </div>
        <div className="text-center">
          <p className="font-display text-[16px] font-bold text-foreground">Bill Generated</p>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">OPD-2026-{Math.floor(Math.random() * 1000 + 1800)}</p>
        </div>
        <p className="font-mono text-[28px] font-black tabular-nums text-foreground">{fmtINR(netAmt)}</p>
        <div className="flex gap-2">
          <button
            onClick={resetForm}
            className="flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 font-sans text-[12px] font-semibold text-background transition-colors hover:bg-foreground/90"
          >
            <PiPlus className="size-3.5" aria-hidden="true" /> New Bill
          </button>
          <button
            className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-4 py-2 font-sans text-[12px] font-semibold text-foreground/70 transition-colors hover:text-foreground"
          >
            <PiPrinter className="size-3.5" aria-hidden="true" /> Print Receipt
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">

      {/* Patient search */}
      <div>
        <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
          Patient
        </p>
        {selectedPatient ? (
          <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                <PiUserCircle className="size-5 text-muted-foreground" aria-hidden="true" />
              </div>
              <div>
                <p className="font-sans text-[12px] font-semibold text-foreground">{selectedPatient.name}</p>
                <p className="font-mono text-[10px] tabular-nums text-foreground/40">
                  {selectedPatient.mrn} · {selectedPatient.age}y {selectedPatient.gender}
                </p>
              </div>
            </div>
            <button onClick={() => { setSelectedPatient(null); setPatientQuery(""); }} aria-label="Clear patient selection">
              <PiX className="size-4 text-muted-foreground hover:text-foreground" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="relative">
            <PiMagnifyingGlass className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by name or MRN…"
              value={patientQuery}
              onChange={(e) => { setPatientQuery(e.target.value); setShowPatientDrop(true); }}
              onFocus={() => setShowPatientDrop(true)}
              aria-label="Search patient"
              className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-sans text-[12px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <AnimatePresence>
              {showPatientDrop && patientMatches.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                  transition={POP_SPRING}
                  className="absolute z-10 mt-1 w-full rounded-xl border border-border/60 bg-card py-1"
                >
                  {patientMatches.map((p) => (
                    <button key={p.mrn} className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-muted/50"
                      onClick={() => { setSelectedPatient(p); setPatientQuery(""); setShowPatientDrop(false); }}>
                      <PiUserCircle className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <div>
                        <p className="font-sans text-[12px] font-semibold text-foreground">{p.name}</p>
                        <p className="font-mono text-[10px] text-foreground/40">{p.mrn} · {p.age}y</p>
                      </div>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Service search */}
      <div>
        <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
          Add Services
        </p>
        <div className="relative">
          <PiPlus className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            placeholder="Search service or group…"
            value={serviceQuery}
            onChange={(e) => { setServiceQuery(e.target.value); setShowServiceDrop(true); }}
            onFocus={() => setShowServiceDrop(true)}
            aria-label="Search and add service"
            className="h-9 w-full rounded-lg border border-border/60 bg-muted pl-8 pr-3 font-sans text-[12px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <AnimatePresence>
            {showServiceDrop && serviceMatches.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                transition={POP_SPRING}
                className="absolute z-10 mt-1 w-full rounded-xl border border-border/60 bg-card py-1"
              >
                {serviceMatches.map((s) => {
                  const Icon = GROUP_ICON[s.group];
                  return (
                    <button key={s.id} onClick={() => addLine(s)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 hover:bg-muted/50">
                      <div className="flex items-center gap-2">
                        <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <div className="text-left">
                          <p className="font-sans text-[11px] font-semibold text-foreground">{s.name}</p>
                          <p className="font-sans text-[9.5px] text-muted-foreground">{s.group}{s.taxPct > 0 ? ` · ${s.taxPct}% GST` : ""}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">
                        {fmtINR(s.rate)}
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Quick-add service groups */}
        {lines.length === 0 && serviceQuery === "" && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SERVICE_GROUPS.map((g) => {
              const Icon = GROUP_ICON[g];
              return (
                <button key={g} onClick={() => { setServiceQuery(g); setShowServiceDrop(true); }}
                  className="flex items-center gap-1 rounded-full border border-border/60 bg-muted/50 px-2.5 py-1 font-sans text-[10px] font-semibold text-foreground/60 transition-colors hover:text-foreground">
                  <Icon className="size-3" aria-hidden="true" />{g}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Line items */}
      {lines.length > 0 && (
        <div className="rounded-xl border border-border/50 overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-[1fr_auto_auto_auto] items-center border-b border-border/40 px-3 py-2">
            {["Service", "Qty", "Rate", ""].map((h) => (
              <p key={h} className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{h}</p>
            ))}
          </div>
          {lines.map((l) => (
            <div key={l.service.id} className="grid grid-cols-[1fr_auto_auto_auto] items-center border-b border-border/30 last:border-0 px-3 py-2">
              <div>
                <p className="font-sans text-[11px] font-semibold text-foreground">{l.service.name}</p>
                <p className="font-sans text-[9.5px] text-muted-foreground">{l.service.group}{l.service.taxPct > 0 ? ` · ${l.service.taxPct}% GST` : ""}</p>
              </div>
              <div className="flex items-center gap-1 px-3">
                <button onClick={() => updateQty(l.service.id, l.qty - 1)} className="flex h-5 w-5 items-center justify-center rounded border border-border/60 text-muted-foreground hover:text-foreground" aria-label="Decrease quantity">−</button>
                <span className="w-5 text-center font-mono text-[11px] font-bold tabular-nums text-foreground">{l.qty}</span>
                <button onClick={() => updateQty(l.service.id, l.qty + 1)} className="flex h-5 w-5 items-center justify-center rounded border border-border/60 text-muted-foreground hover:text-foreground" aria-label="Increase quantity">+</button>
              </div>
              <span className="px-2 font-mono text-[11px] font-bold tabular-nums text-foreground">
                {fmtINR(l.service.rate * l.qty)}
              </span>
              <button onClick={() => removeLine(l.service.id)} className="flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:text-destructive" aria-label={`Remove ${l.service.name}`}>
                <PiTrash className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Totals + discount */}
      {lines.length > 0 && (
        <div className="rounded-xl border border-border/50 bg-muted/10 p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-sans text-[11px] text-foreground/60">Subtotal</span>
            <span className="font-mono text-[11px] tabular-nums text-foreground">{fmtINR(gross)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-sans text-[11px] text-foreground/60">GST</span>
            <span className="font-mono text-[11px] tabular-nums text-foreground">{fmtINR(taxAmt)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-sans text-[11px] text-foreground/60">Discount</span>
            <div className="flex items-center gap-1">
              <span className="font-sans text-[11px] text-foreground/40">₹</span>
              <input
                type="number" min={0} max={gross} value={discount}
                onChange={(e) => setDiscount(Math.min(Math.max(0, +e.target.value), gross))}
                aria-label="Discount amount"
                className="w-20 rounded border border-border/60 bg-muted px-2 py-0.5 text-right font-mono text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>
          <div className="h-px bg-border/40" />
          <div className="flex items-center justify-between">
            <span className="font-sans text-[12px] font-bold text-foreground">Net Total</span>
            <span className="font-mono text-[16px] font-black tabular-nums text-foreground">{fmtINR(netAmt)}</span>
          </div>
        </div>
      )}

      {/* Payment mode */}
      {lines.length > 0 && (
        <div>
          <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Payment Mode</p>
          <div className="flex flex-wrap gap-1.5">
            {(["Cash", "Card", "UPI", "NEFT", "Insurance"] as PaymentMode[]).map((m) => (
              <button key={m} onClick={() => setPayMode(m)} aria-pressed={payMode === m}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-sans text-[11px] font-semibold transition-colors ${
                  payMode === m
                    ? "border-transparent text-white"
                    : "border-border/60 bg-muted text-foreground/60 hover:text-foreground"
                }`}
                style={payMode === m ? { background: "var(--accent)" } : {}}>
                <PayModeChip mode={m} />
                {payMode === m && <PiCheck className="size-3" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Generate button */}
      <button
        onClick={generateBill}
        disabled={!selectedPatient || lines.length === 0}
        className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white transition-opacity disabled:opacity-30"
        style={{ background: "var(--accent)" }}
      >
        <PiReceipt className="size-4" aria-hidden="true" />
        Generate Bill · {lines.length > 0 ? fmtINR(netAmt) : "₹0"}
      </button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const PERIODS = ["Today", "MTD", "QTD"] as const;

export default function OPDBillingPage() {
  const [period,    setPeriod]    = useState<typeof PERIODS[number]>("Today");
  const [search,    setSearch]    = useState("");
  const [statusFilter, setStatusFilter] = useState<BillStatus | "all">("all");

  const filtered = RECENT_BILLS.filter((b) => {
    const matchSearch = search === "" ||
      b.patient.toLowerCase().includes(search.toLowerCase()) ||
      b.id.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || b.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const todayBills      = RECENT_BILLS.filter((b) => b.date === "22 May '26");
  const todayCollected  = todayBills.reduce((s, b) => s + b.paid, 0);
  const todayPending    = todayBills.filter((b) => b.status === "pending").length;
  const todayPartial    = todayBills.filter((b) => b.status === "partial").length;

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Finance › OPD Billing
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            OPD Billing
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            Outpatient billing · Shift: Morning (08:00 – 14:00)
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
          <AIButton />
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard eyebrow="Bills Today"     value={String(todayBills.length)}    delta="+3"     positive icon={PiReceipt} />
        <KpiCard eyebrow="Collected"       value={fmtShort(todayCollected)}     delta="+12.4%" positive icon={PiCurrencyInr} accent />
        <KpiCard eyebrow="Pending Bills"   value={String(todayPending)}         delta="-2"     positive icon={PiClock} />
        <KpiCard eyebrow="Partial / Due"   value={String(todayPartial)}         delta="+1"     positive={false} icon={PiWarning} />
      </div>

      {/* ── Main: Quick Bill (left) + History + Chart (right) ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

        {/* Quick Bill panel — 2/5 */}
        <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <div className="mb-4">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              New Bill
            </p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">Quick Bill Generator</p>
          </div>
          <QuickBillPanel />
        </div>

        {/* Right col — 3/5: chart + bill table */}
        <div className="flex flex-col gap-4 lg:col-span-3">

          {/* Hourly collection chart */}
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <div className="mb-3">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
                Collection Pattern
              </p>
              <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">Hourly Collection — Today</p>
            </div>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={HOURLY_COLLECTION} margin={{ top: 0, right: 4, left: -24, bottom: 0 }} barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="hour" tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${v / 1000}K`} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                <Bar dataKey="amount" name="Collection" radius={[4, 4, 0, 0]}>
                  {HOURLY_COLLECTION.map((d, i) => (
                    <Cell key={i} fill="var(--accent)" fillOpacity={d.hour === "10:00" ? 1 : 0.45 + i * 0.02} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Bills table */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-3.5">
              <p className="font-display text-[13px] font-bold text-foreground">Bill Register</p>
              <div className="flex items-center gap-2">
                {/* Status filter */}
                <div className="flex items-center gap-0.5 rounded-full bg-muted p-0.5">
                  {(["all", "paid", "pending", "partial"] as const).map((s) => (
                    <button key={s} onClick={() => setStatusFilter(s)} aria-pressed={statusFilter === s}
                      className={`rounded-full px-2.5 py-0.5 font-sans text-[10px] font-semibold capitalize transition-colors ${
                        statusFilter === s ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                      }`}>{s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}</button>
                  ))}
                </div>
                <div className="relative">
                  <PiMagnifyingGlass className="absolute left-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input type="search" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search bills"
                    className="h-7 w-32 rounded-lg border border-border/60 bg-muted pl-6 pr-2 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left" aria-label="OPD bill register">
                <thead>
                  <tr className="border-b border-border/40">
                    {["Bill #", "Patient", "Doctor", "Time", "Net", "Mode", "Status"].map((h) => (
                      <th key={h} scope="col" className="px-4 py-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((b, i) => (
                    <tr key={b.id} className={`border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                      <td className="px-4 py-2.5">
                        <span className="font-mono text-[10px] tabular-nums text-foreground/45">{b.id}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-sans text-[11px] font-semibold text-foreground">{b.patient}</p>
                        <p className="font-mono text-[9px] tabular-nums text-foreground/35">{b.mrn} · {b.age}y {b.gender}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-sans text-[10.5px] text-foreground/60">{b.doctor}</p>
                        <p className="font-sans text-[9.5px] text-muted-foreground">{b.dept}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{b.time}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtINR(b.net)}</span>
                        {b.discount > 0 && (
                          <p className="font-mono text-[9px] tabular-nums text-muted-foreground line-through">{fmtINR(b.gross)}</p>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <PayModeChip mode={b.mode} />
                      </td>
                      <td className="px-4 py-2.5">
                        <BillStatusPill status={b.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
              <span className="font-sans text-[10px] text-muted-foreground">
                {filtered.length} bills · Total collected: <span className="font-mono font-bold text-foreground">{fmtINR(filtered.reduce((s, b) => s + b.paid, 0))}</span>
              </span>
              <button className="flex items-center gap-1 font-sans text-[10px] font-semibold text-foreground/50 transition-colors hover:text-foreground" aria-label="Download bill register as CSV">
                <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export CSV
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
