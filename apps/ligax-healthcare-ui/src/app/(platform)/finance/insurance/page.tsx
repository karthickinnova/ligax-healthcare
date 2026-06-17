"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiReceipt,
  PiX, PiPrinter, PiDownloadSimple, PiClock, PiWarning,
  PiShield, PiCheckCircle, PiArrowRight, PiCalendar,
  PiFileText, PiPaperPlaneTilt, PiArrowsClockwise,
  PiProhibit, PiHospital, PiCurrencyInr, PiClockCountdown,
  PiSparkle, PiPlus, PiCaretDown, PiDotsThree,
  PiFileMagnifyingGlass, PiPercent,
} from "react-icons/pi";
import { POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type ClaimStatus =
  | "draft"
  | "pre-auth-pending"
  | "pre-auth-approved"
  | "submitted"
  | "under-review"
  | "approved"
  | "partially-approved"
  | "rejected"
  | "settled";

type ClaimType = "IPD" | "OPD" | "Day-Care" | "Emergency";

interface InsuranceClaim {
  id:              string;
  type:            ClaimType;
  status:          ClaimStatus;
  patient:         string;
  mrn:             string;
  tpa:             string;
  insurer:         string;
  policyNo:        string;
  admitDate:       string;
  dischargeDate?:  string;
  diagnosis:       string;
  doctor:          string;
  ward?:           string;
  claimedAmount:   number;
  approvedAmount:  number;
  paidAmount:      number;
  submittedOn?:    string;
  approvedOn?:     string;
  tatDays?:        number;
  remarks?:        string;
  documents:       string[];
}

interface TPAPartner {
  id:           string;
  name:         string;
  shortName:    string;
  color:        string;
  insurers:     string[];
  totalClaims:  number;
  approved:     number;
  rejected:     number;
  pending:      number;
  claimedAmt:   number;
  approvedAmt:  number;
  avgTAT:       number;
  contact:      string;
  email:        string;
  active:       boolean;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const CLAIMS: InsuranceClaim[] = [
  {
    id: "CLM-2026-0841", type: "IPD", status: "settled",
    patient: "Krishnakumar Iyer", mrn: "MRN-104190",
    tpa: "Medi Assist", insurer: "ICICI Lombard", policyNo: "ICL-2024-88201-P",
    admitDate: "17 May '26", dischargeDate: "22 May '26",
    diagnosis: "Acute MI — STEMI", doctor: "Dr. Rajan Pillai", ward: "Cardiology",
    claimedAmount: 142000, approvedAmount: 135000, paidAmount: 135000,
    submittedOn: "22 May '26", approvedOn: "22 May '26", tatDays: 1,
    documents: ["Discharge Summary", "Lab Reports", "OT Notes", "Doctor Certificate"],
    remarks: "Approved with ₹7,000 deduction for policy excess",
  },
  {
    id: "CLM-2026-0839", type: "IPD", status: "approved",
    patient: "Archana Balakrishnan", mrn: "MRN-104195",
    tpa: "HDFC Ergo TPA", insurer: "HDFC Ergo", policyNo: "HDF-2025-44102-F",
    admitDate: "19 May '26",
    diagnosis: "Right Femur Fracture — ORIF", doctor: "Dr. Anand Kumar", ward: "Orthopedics",
    claimedAmount: 96500, approvedAmount: 90000, paidAmount: 0,
    submittedOn: "21 May '26", approvedOn: "22 May '26", tatDays: 2,
    documents: ["Pre-auth Letter", "OT Notes", "X-Ray Reports", "Invoice"],
    remarks: "Payment pending — expected 3–5 business days",
  },
  {
    id: "CLM-2026-0836", type: "IPD", status: "under-review",
    patient: "Deepa Suresh", mrn: "MRN-104218",
    tpa: "Vipul MedCorp", insurer: "Star Health", policyNo: "STR-2023-29184-M",
    admitDate: "21 May '26",
    diagnosis: "Normal Delivery — LSCS", doctor: "Dr. Kavitha Srinivas", ward: "Gynecology",
    claimedAmount: 38500, approvedAmount: 0, paidAmount: 0,
    submittedOn: "22 May '26", tatDays: 0,
    documents: ["Delivery Summary", "LSCS Report", "Baby Birth Certificate"],
    remarks: "Documents under scrutiny — TPA requested additional records",
  },
  {
    id: "CLM-2026-0833", type: "IPD", status: "pre-auth-approved",
    patient: "Vinod Menon", mrn: "MRN-104211",
    tpa: "Aditya Birla TPA", insurer: "Aditya Birla Health", policyNo: "ABH-2024-55021-G",
    admitDate: "20 May '26",
    diagnosis: "Unstable Angina — CABG Planned", doctor: "Dr. Rajan Pillai", ward: "Cardiology",
    claimedAmount: 220000, approvedAmount: 200000, paidAmount: 0,
    tatDays: 1,
    documents: ["Admission Note", "Pre-auth Form", "Cardiologist Letter"],
    remarks: "Pre-auth approved for ₹2,00,000 — CABG scheduled 24 May",
  },
  {
    id: "CLM-2026-0829", type: "OPD", status: "submitted",
    patient: "Arun Sharma", mrn: "MRN-204301",
    tpa: "Medi Assist", insurer: "ICICI Lombard", policyNo: "ICL-2024-71908-A",
    admitDate: "22 May '26",
    diagnosis: "Chest Pain — Cardiac Evaluation", doctor: "Dr. Rajan Pillai",
    claimedAmount: 4850, approvedAmount: 0, paidAmount: 0,
    submittedOn: "22 May '26", tatDays: 0,
    documents: ["OPD Bill", "Lab Reports", "ECG Report"],
  },
  {
    id: "CLM-2026-0825", type: "IPD", status: "partially-approved",
    patient: "Rajiv Raghunathan", mrn: "MRN-104199",
    tpa: "Paramount TPA", insurer: "New India Assurance", policyNo: "NIA-2022-88041-R",
    admitDate: "10 May '26", dischargeDate: "18 May '26",
    diagnosis: "CKD Stage IV — Dialysis", doctor: "Dr. Natarajan", ward: "Nephrology",
    claimedAmount: 82000, approvedAmount: 55000, paidAmount: 55000,
    submittedOn: "18 May '26", approvedOn: "21 May '26", tatDays: 3,
    documents: ["Dialysis Records", "Discharge Summary", "Lab Reports (8 cycles)"],
    remarks: "Dialysis cost partially covered — 3 sessions not covered under policy",
  },
  {
    id: "CLM-2026-0820", type: "IPD", status: "rejected",
    patient: "Meenakshi Devi", mrn: "MRN-104204",
    tpa: "Vipul MedCorp", insurer: "Star Health", policyNo: "STR-2024-11240-K",
    admitDate: "5 May '26", dischargeDate: "8 May '26",
    diagnosis: "Dengue Fever", doctor: "Dr. S. Murugesan", ward: "Gen. Medicine",
    claimedAmount: 28000, approvedAmount: 0, paidAmount: 0,
    submittedOn: "9 May '26", approvedOn: "14 May '26", tatDays: 5,
    documents: ["Discharge Summary", "Lab Reports"],
    remarks: "Rejected — Pre-existing condition not covered (30-day waiting period clause)",
  },
  {
    id: "CLM-2026-0815", type: "Day-Care", status: "approved",
    patient: "Suresh Babu", mrn: "MRN-204280",
    tpa: "HDFC Ergo TPA", insurer: "HDFC Ergo", policyNo: "HDF-2025-20918-S",
    admitDate: "20 May '26", dischargeDate: "20 May '26",
    diagnosis: "Cataract Surgery — Right Eye", doctor: "Dr. Priya Nair", ward: "Ophthalmology",
    claimedAmount: 22000, approvedAmount: 22000, paidAmount: 22000,
    submittedOn: "20 May '26", approvedOn: "22 May '26", tatDays: 2,
    documents: ["Day-Care Summary", "Surgical Notes", "Invoice"],
    remarks: "Full claim approved — cashless settlement",
  },
  {
    id: "CLM-2026-0810", type: "Emergency", status: "pre-auth-pending",
    patient: "Kavitha Raghunathan", mrn: "MRN-204290",
    tpa: "Medi Assist", insurer: "ICICI Lombard", policyNo: "ICL-2023-44120-V",
    admitDate: "22 May '26",
    diagnosis: "Road Traffic Accident — Polytrauma", doctor: "Dr. Anand Kumar", ward: "ICU",
    claimedAmount: 185000, approvedAmount: 0, paidAmount: 0,
    documents: ["Medico-Legal Case", "ER Summary", "CT Scan Reports"],
    remarks: "Emergency cashless — pre-auth request sent 22 May 01:30 AM",
  },
  {
    id: "CLM-2026-0805", type: "IPD", status: "draft",
    patient: "Priya Nair", mrn: "MRN-104220",
    tpa: "Paramount TPA", insurer: "New India Assurance", policyNo: "NIA-2023-90211-P",
    admitDate: "22 May '26",
    diagnosis: "Appendicitis — Laparoscopic Appendicectomy", doctor: "Dr. Anand Kumar", ward: "Gen. Surgery",
    claimedAmount: 48000, approvedAmount: 0, paidAmount: 0,
    documents: [],
    remarks: "Claim draft — discharge pending",
  },
];

const TPA_PARTNERS: TPAPartner[] = [
  {
    id: "tpa-01", name: "Medi Assist India TPA Pvt. Ltd.", shortName: "Medi Assist",
    color: "oklch(0.60 0.18 250)",
    insurers: ["ICICI Lombard", "Bajaj Allianz", "SBI General"],
    totalClaims: 142, approved: 108, rejected: 18, pending: 16,
    claimedAmt: 12400000, approvedAmt: 10100000,
    avgTAT: 2.4, contact: "Mr. Sunil Menon", email: "claims.south@mediassist.in", active: true,
  },
  {
    id: "tpa-02", name: "HDFC ERGO Health Insurance TPA", shortName: "HDFC Ergo TPA",
    color: "oklch(0.65 0.16 35)",
    insurers: ["HDFC Ergo", "Apollo Munich"],
    totalClaims: 98, approved: 81, rejected: 9, pending: 8,
    claimedAmt: 9800000, approvedAmt: 8900000,
    avgTAT: 1.8, contact: "Ms. Rekha Iyer", email: "tpa.south@hdfcergo.com", active: true,
  },
  {
    id: "tpa-03", name: "Vipul MedCorp TPA Pvt. Ltd.", shortName: "Vipul MedCorp",
    color: "oklch(0.58 0.14 160)",
    insurers: ["Star Health", "United India", "Oriental Insurance"],
    totalClaims: 76, approved: 48, rejected: 21, pending: 7,
    claimedAmt: 7200000, approvedAmt: 5100000,
    avgTAT: 4.1, contact: "Mr. Rajan Kumar", email: "claims@vipulmedcorp.com", active: true,
  },
  {
    id: "tpa-04", name: "Aditya Birla Health TPA", shortName: "Aditya Birla TPA",
    color: "oklch(0.62 0.17 300)",
    insurers: ["Aditya Birla Health", "Max Bupa"],
    totalClaims: 54, approved: 44, rejected: 4, pending: 6,
    claimedAmt: 6100000, approvedAmt: 5800000,
    avgTAT: 1.5, contact: "Ms. Anitha Singh", email: "network@adityabirlahealth.in", active: true,
  },
  {
    id: "tpa-05", name: "Paramount Health Services TPA", shortName: "Paramount TPA",
    color: "oklch(0.55 0.12 220)",
    insurers: ["New India Assurance", "National Insurance", "Govt. Schemes"],
    totalClaims: 38, approved: 22, rejected: 12, pending: 4,
    claimedAmt: 3800000, approvedAmt: 2400000,
    avgTAT: 6.2, contact: "Mr. Nair Krishnan", email: "claims@paramounttpa.com", active: true,
  },
];

const PREAUTH_PATIENTS = [
  { id: "IPD-2026-0391", name: "Krishnakumar Iyer",    ward: "Cardiology",   balance: 92000 },
  { id: "IPD-2026-0389", name: "Archana Balakrishnan", ward: "Orthopedics",  balance: 66500 },
  { id: "IPD-2026-0381", name: "Deepa Suresh",         ward: "Gynecology",   balance: 23500 },
  { id: "IPD-2026-0810", name: "Kavitha Raghunathan",  ward: "ICU",          balance: 185000 },
  { id: "IPD-2026-0805", name: "Priya Nair",           ward: "Gen. Surgery", balance: 48000 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const fmtShort = (n: number) =>
  n >= 10_000_000 ? `₹${(n / 10_000_000).toFixed(2)}Cr` :
  n >= 100_000    ? `₹${(n / 100_000).toFixed(2)}L`     :
  n >= 1_000      ? `₹${(n / 1_000).toFixed(1)}K`       : `₹${n}`;

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<ClaimStatus, { label: string; cls: string; dot: string }> = {
  "draft":             { label: "Draft",          cls: "bg-muted text-foreground/50",                  dot: "bg-foreground/30"    },
  "pre-auth-pending":  { label: "Pre-auth Req.",   cls: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400", dot: "bg-amber-500" },
  "pre-auth-approved": { label: "Pre-auth OK",     cls: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400",   dot: "bg-blue-500"  },
  "submitted":         { label: "Submitted",       cls: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400", dot: "bg-indigo-500" },
  "under-review":      { label: "Under Review",    cls: "bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-400", dot: "bg-violet-500" },
  "approved":          { label: "Approved",        cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400", dot: "bg-emerald-500" },
  "partially-approved":{ label: "Part. Approved",  cls: "bg-teal-100 text-teal-700 dark:bg-teal-950/40 dark:text-teal-400",   dot: "bg-teal-500"  },
  "rejected":          { label: "Rejected",        cls: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400",       dot: "bg-red-500"   },
  "settled":           { label: "Settled",         cls: "bg-emerald-600 text-white",                    dot: "bg-emerald-600"   },
};

function StatusPill({ status }: { status: ClaimStatus }) {
  const { label, cls, dot } = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-sans text-[9.5px] font-bold ${cls}`}>
      <span className={`inline-block size-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

function TypeBadge({ type }: { type: ClaimType }) {
  const MAP: Record<ClaimType, string> = {
    IPD:        "bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400",
    OPD:        "bg-muted text-foreground/55",
    "Day-Care": "bg-violet-50 text-violet-600 dark:bg-violet-950/30 dark:text-violet-400",
    Emergency:  "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400",
  };
  return <span className={`inline-flex rounded-full px-2 py-0.5 font-sans text-[9px] font-bold ${MAP[type]}`}>{type}</span>;
}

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
        <span className="font-sans text-[9px] text-muted-foreground">vs last month</span>
      </div>
    </div>
  );
}

// ─── New Claim / Pre-auth Form ────────────────────────────────────────────────

type FormTab = "pre-auth" | "new-claim";

function ClaimFormPanel({ onSubmitted }: { onSubmitted: () => void }) {
  const [tab,         setTab]         = useState<FormTab>("pre-auth");
  const [patientId,   setPatientId]   = useState("");
  const [tpa,         setTpa]         = useState("");
  const [policyNo,    setPolicyNo]    = useState("");
  const [diagnosis,   setDiagnosis]   = useState("");
  const [claimAmt,    setClaimAmt]    = useState("");
  const [claimType,   setClaimType]   = useState<ClaimType>("IPD");
  const [docs,        setDocs]        = useState<string[]>([]);
  const [remarks,     setRemarks]     = useState("");
  const [submitted,   setSubmitted]   = useState(false);

  const DOC_OPTIONS = tab === "pre-auth"
    ? ["Pre-auth Form", "Admission Note", "Specialist Letter", "Investigation Reports", "Estimated Cost Sheet"]
    : ["Discharge Summary", "OT Notes", "Lab Reports", "Radiology Reports", "Invoice", "Doctor Certificate", "Implant Sticker"];

  const toggleDoc = (d: string) =>
    setDocs((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]);

  const canSubmit = patientId && tpa && policyNo && diagnosis && claimAmt && docs.length > 0;

  function handleSubmit() {
    if (!canSubmit) return;
    setSubmitted(true);
    setTimeout(() => { setSubmitted(false); setPatientId(""); setTpa(""); setPolicyNo(""); setDiagnosis(""); setClaimAmt(""); setDocs([]); setRemarks(""); onSubmitted(); }, 2800);
  }

  if (submitted) return (
    <motion.div key="submitted" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center gap-4 py-8 text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}
        className="flex h-14 w-14 items-center justify-center rounded-2xl"
        style={{ background: "var(--accent)" }}>
        <PiPaperPlaneTilt className="size-7 text-white" aria-hidden="true" />
      </motion.div>
      <div>
        <p className="font-display text-[15px] font-black text-foreground">
          {tab === "pre-auth" ? "Pre-auth Submitted" : "Claim Submitted"}
        </p>
        <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
          CLM-2026-{Math.floor(Math.random() * 900 + 850)} · {tpa}
        </p>
      </div>
      <p className="font-sans text-[11px] text-muted-foreground max-w-[200px]">
        {tab === "pre-auth"
          ? "Pre-authorisation request sent to TPA. Response expected within 2–4 hours."
          : "Claim submitted to TPA. Track status in the claims table."}
      </p>
    </motion.div>
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Tab switcher */}
      <div className="flex items-center gap-0.5 rounded-full bg-muted p-1">
        {([
          { key: "pre-auth",  label: "Pre-Authorization" },
          { key: "new-claim", label: "New Claim" },
        ] as const).map((t) => (
          <button key={t.key} onClick={() => { setTab(t.key); setDocs([]); }} aria-pressed={tab === t.key}
            className={`flex-1 rounded-full py-1.5 font-sans text-[10.5px] font-semibold transition-all ${
              tab === t.key ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Claim type (for new-claim only) */}
      {tab === "new-claim" && (
        <div>
          <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Claim Type</p>
          <div className="grid grid-cols-4 gap-1.5">
            {(["IPD", "OPD", "Day-Care", "Emergency"] as ClaimType[]).map((ct) => (
              <button key={ct} onClick={() => setClaimType(ct)} aria-pressed={claimType === ct}
                className={`rounded-lg border py-1.5 font-sans text-[9.5px] font-semibold transition-all ${
                  claimType === ct ? "border-transparent text-white" : "border-border/60 bg-muted text-foreground/55 hover:text-foreground"
                }`}
                style={claimType === ct ? { background: "var(--accent)" } : {}}>
                {ct}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Patient */}
      <div>
        <label className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40" htmlFor="claim-patient">
          Patient / Account
        </label>
        <select id="claim-patient" value={patientId} onChange={(e) => setPatientId(e.target.value)}
          aria-label="Select patient"
          className="w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
          <option value="">— Select patient —</option>
          {PREAUTH_PATIENTS.map((p) => (
            <option key={p.id} value={p.id}>{p.name} · {p.id} · {p.ward}</option>
          ))}
        </select>
      </div>

      {/* TPA + Policy */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40" htmlFor="claim-tpa">
            TPA
          </label>
          <select id="claim-tpa" value={tpa} onChange={(e) => setTpa(e.target.value)}
            aria-label="Select TPA"
            className="w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
            <option value="">— TPA —</option>
            {TPA_PARTNERS.map((t) => <option key={t.id} value={t.shortName}>{t.shortName}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40" htmlFor="claim-policy">
            Policy No.
          </label>
          <input id="claim-policy" type="text" placeholder="POL-XXXX-XXXX"
            value={policyNo} onChange={(e) => setPolicyNo(e.target.value)}
            className="h-9 w-full rounded-lg border border-border/60 bg-muted px-3 font-mono text-[11px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
        </div>
      </div>

      {/* Diagnosis */}
      <div>
        <label className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40" htmlFor="claim-diagnosis">
          Diagnosis / Procedure
        </label>
        <input id="claim-diagnosis" type="text" placeholder="e.g. Acute MI — PCI"
          value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)}
          className="h-9 w-full rounded-lg border border-border/60 bg-muted px-3 font-sans text-[11px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
      </div>

      {/* Claim amount */}
      <div>
        <label className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40" htmlFor="claim-amount">
          {tab === "pre-auth" ? "Estimated Amount (₹)" : "Claim Amount (₹)"}
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-sans text-[13px] font-semibold text-muted-foreground">₹</span>
          <input id="claim-amount" type="number" min="0" placeholder="0"
            value={claimAmt} onChange={(e) => setClaimAmt(e.target.value)}
            className="h-10 w-full rounded-lg border border-border/60 bg-muted pl-7 pr-3 text-right font-mono text-[16px] font-black text-foreground tabular-nums focus:outline-none focus:ring-1 focus:ring-ring" />
        </div>
      </div>

      {/* Documents checklist */}
      <div>
        <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
          Documents Attached
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {DOC_OPTIONS.map((d) => (
            <button key={d} onClick={() => toggleDoc(d)} aria-pressed={docs.includes(d)}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left font-sans text-[10px] font-semibold transition-all ${
                docs.includes(d)
                  ? "border-accent/60 bg-accent/10 text-accent"
                  : "border-border/50 bg-muted/40 text-foreground/55 hover:text-foreground"
              }`}>
              <PiFileText className={`size-3 shrink-0 ${docs.includes(d) ? "text-accent" : "text-muted-foreground"}`} aria-hidden="true" />
              <span className="leading-snug">{d}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Remarks */}
      <div>
        <label className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40" htmlFor="claim-remarks">
          Remarks (optional)
        </label>
        <textarea id="claim-remarks" rows={2} placeholder="Clinical notes, special considerations…"
          value={remarks} onChange={(e) => setRemarks(e.target.value)}
          className="w-full resize-none rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[11px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
      </div>

      <button onClick={handleSubmit} disabled={!canSubmit}
        aria-label={tab === "pre-auth" ? "Submit pre-authorization request" : "Submit insurance claim"}
        className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white transition-opacity disabled:opacity-30"
        style={{ background: "var(--accent)" }}>
        <PiPaperPlaneTilt className="size-4" aria-hidden="true" />
        {tab === "pre-auth" ? "Submit Pre-Auth Request" : "Submit Claim"}
        {claimAmt ? ` — ${fmtINR(Number(claimAmt))}` : ""}
      </button>
    </div>
  );
}

// ─── Claim Detail Drawer ──────────────────────────────────────────────────────

function ClaimDrawer({ claim, onClose }: { claim: InsuranceClaim; onClose: () => void }) {
  const approvalPct = claim.claimedAmount > 0
    ? Math.round((claim.approvedAmount / claim.claimedAmount) * 100) : 0;

  return (
    <motion.div
      initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
      transition={{ type: "spring", stiffness: 320, damping: 38 }}
      className="fixed right-0 top-0 bottom-0 z-50 flex w-[480px] flex-col border-l border-border/60 bg-background"
      style={{ maxWidth: "95vw" }}
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b border-border/40 px-5 py-4">
        <div>
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/35">
            Claim Detail
          </p>
          <p className="mt-0.5 font-mono text-[14px] font-bold text-foreground">{claim.id}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <TypeBadge type={claim.type} />
            <StatusPill status={claim.status} />
          </div>
        </div>
        <button onClick={onClose} aria-label="Close claim detail"
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
          <PiX className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Patient info */}
        <div className="border-b border-border/40 px-5 py-4">
          <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/35">Patient</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {[
              { label: "Name",      val: claim.patient    },
              { label: "MRN",       val: claim.mrn        },
              { label: "Doctor",    val: claim.doctor     },
              { label: "Ward",      val: claim.ward ?? "OPD" },
              { label: "Admit",     val: claim.admitDate  },
              { label: "Discharge", val: claim.dischargeDate ?? "Active" },
            ].map(({ label, val }) => (
              <div key={label}>
                <p className="font-sans text-[8.5px] uppercase tracking-[0.1em] text-foreground/35">{label}</p>
                <p className="mt-0.5 font-sans text-[11px] font-semibold text-foreground">{val}</p>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <p className="font-sans text-[8.5px] uppercase tracking-[0.1em] text-foreground/35">Diagnosis</p>
            <p className="mt-0.5 font-sans text-[11px] font-semibold text-foreground">{claim.diagnosis}</p>
          </div>
        </div>

        {/* Insurance info */}
        <div className="border-b border-border/40 px-5 py-4">
          <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/35">Insurance</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {[
              { label: "TPA",     val: claim.tpa     },
              { label: "Insurer", val: claim.insurer },
              { label: "Policy",  val: claim.policyNo },
              { label: "TAT",     val: claim.tatDays != null ? `${claim.tatDays}d` : "—" },
            ].map(({ label, val }) => (
              <div key={label}>
                <p className="font-sans text-[8.5px] uppercase tracking-[0.1em] text-foreground/35">{label}</p>
                <p className="mt-0.5 font-mono text-[11px] font-semibold text-foreground">{val}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Financial summary */}
        <div className="border-b border-border/40 px-5 py-4">
          <p className="mb-3 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/35">Financials</p>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-sans text-[11px] text-muted-foreground">Claimed</span>
              <span className="font-mono text-[12px] font-bold tabular-nums text-foreground">{fmtINR(claim.claimedAmount)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-sans text-[11px] text-muted-foreground">Approved</span>
              <span className="font-mono text-[12px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {claim.approvedAmount > 0 ? fmtINR(claim.approvedAmount) : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-sans text-[11px] text-muted-foreground">Paid / Settled</span>
              <span className="font-mono text-[12px] font-bold tabular-nums" style={{ color: "var(--accent)" }}>
                {claim.paidAmount > 0 ? fmtINR(claim.paidAmount) : "—"}
              </span>
            </div>
            {claim.approvedAmount > 0 && (
              <>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="font-sans text-[10px] text-muted-foreground">Approval ratio</span>
                  <span className="font-mono text-[10px] font-bold tabular-nums text-foreground">{approvalPct}%</span>
                </div>
                <div className="h-[4px] w-full rounded-full bg-border/40">
                  <div className="h-full rounded-full transition-all"
                    style={{ width: `${approvalPct}%`, background: approvalPct >= 90 ? "#16a34a" : approvalPct >= 60 ? "var(--accent)" : "#ef4444" }} />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Documents */}
        <div className="border-b border-border/40 px-5 py-4">
          <p className="mb-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/35">
            Documents ({claim.documents.length})
          </p>
          {claim.documents.length === 0 ? (
            <p className="font-sans text-[10.5px] text-muted-foreground">No documents uploaded yet</p>
          ) : (
            <div className="space-y-1.5">
              {claim.documents.map((d) => (
                <div key={d} className="flex items-center justify-between rounded-lg border border-border/40 bg-muted/30 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <PiFileText className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span className="font-sans text-[10.5px] font-semibold text-foreground">{d}</span>
                  </div>
                  <PiCheckCircle className="size-3.5 text-emerald-500" aria-hidden="true" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Remarks */}
        {claim.remarks && (
          <div className="px-5 py-4">
            <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/35">Remarks</p>
            <p className="font-sans text-[11px] leading-relaxed text-foreground/70">{claim.remarks}</p>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="border-t border-border/40 bg-muted/10 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <button aria-label="Print claim" className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-card py-2 font-sans text-[11px] font-semibold text-foreground/60 transition-colors hover:text-foreground">
            <PiPrinter className="size-3.5" aria-hidden="true" /> Print
          </button>
          <button aria-label="Download claim PDF" className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-card py-2 font-sans text-[11px] font-semibold text-foreground/60 transition-colors hover:text-foreground">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Download
          </button>
          {(claim.status === "draft" || claim.status === "pre-auth-approved") && (
            <button aria-label="Submit claim to TPA"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 font-sans text-[11px] font-bold text-white transition-opacity"
              style={{ background: "var(--accent)" }}>
              <PiPaperPlaneTilt className="size-3.5" aria-hidden="true" /> Submit
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const STATUS_FILTERS = ["all", "pre-auth-pending", "pre-auth-approved", "submitted", "under-review", "approved", "partially-approved", "rejected", "settled"] as const;
const STATUS_FILTER_LABELS: Record<typeof STATUS_FILTERS[number], string> = {
  "all":               "All",
  "pre-auth-pending":  "Pre-auth",
  "pre-auth-approved": "Pre-auth ✓",
  "submitted":         "Submitted",
  "under-review":      "Review",
  "approved":          "Approved",
  "partially-approved":"Part. Appr.",
  "rejected":          "Rejected",
  "settled":           "Settled",
};

export default function InsuranceTPAPage() {
  const [statusFilter, setStatusFilter]  = useState<typeof STATUS_FILTERS[number]>("all");
  const [search,       setSearch]        = useState("");
  const [selectedClaim,setSelectedClaim] = useState<InsuranceClaim | null>(null);
  const [refreshKey,   setRefreshKey]    = useState(0);

  const filtered = useMemo(() => CLAIMS.filter((c) => {
    const matchStatus = statusFilter === "all" || c.status === statusFilter;
    const q = search.toLowerCase();
    const matchSearch = q === "" ||
      c.patient.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q) ||
      c.tpa.toLowerCase().includes(q) ||
      c.insurer.toLowerCase().includes(q) ||
      c.diagnosis.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  }), [statusFilter, search, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // KPI derivations
  const totalClaimed   = CLAIMS.reduce((s, c) => s + c.claimedAmount, 0);
  const totalApproved  = CLAIMS.reduce((s, c) => s + c.approvedAmount, 0);
  const totalPaid      = CLAIMS.reduce((s, c) => s + c.paidAmount, 0);
  const pendingCount   = CLAIMS.filter((c) => ["pre-auth-pending", "submitted", "under-review"].includes(c.status)).length;
  const rejectedCount  = CLAIMS.filter((c) => c.status === "rejected").length;
  const rejectionRate  = Math.round((rejectedCount / CLAIMS.length) * 100);
  const avgTAT         = (CLAIMS.filter((c) => c.tatDays != null).reduce((s, c) => s + (c.tatDays ?? 0), 0) /
                          CLAIMS.filter((c) => c.tatDays != null).length).toFixed(1);

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Finance › Insurance / TPA
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            Insurance & TPA
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            Claims management · Pre-authorization · TPA reconciliation
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button aria-label="Refresh claims"
            className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2 font-sans text-[12px] font-semibold text-foreground/70 transition-colors hover:text-foreground">
            <PiArrowsClockwise className="size-4" aria-hidden="true" /> Refresh
          </button>
          <button aria-label="Export insurance report"
            className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2 font-sans text-[12px] font-semibold text-foreground/70 transition-colors hover:text-foreground">
            <PiDownloadSimple className="size-4" aria-hidden="true" /> Export
          </button>
          <button aria-label="New claim or pre-auth"
            className="flex items-center gap-1.5 rounded-xl px-4 py-2 font-sans text-[12px] font-bold text-white transition-opacity"
            style={{ background: "var(--accent)" }}>
            <PiPlus className="size-4" aria-hidden="true" /> New Claim
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <KpiCard eyebrow="Total Claimed"    value={fmtShort(totalClaimed)}   delta="+12.4%" positive icon={PiCurrencyInr} />
        <KpiCard eyebrow="Approved MTD"     value={fmtShort(totalApproved)}  delta="+9.1%"  positive icon={PiCheckCircle} accent />
        <KpiCard eyebrow="Settled / Paid"   value={fmtShort(totalPaid)}      delta="+18.2%" positive icon={PiShield} />
        <KpiCard eyebrow="Pending Claims"   value={String(pendingCount)}     sub="Pre-auth + Review" delta="-2" positive icon={PiClockCountdown} />
        <KpiCard eyebrow="Rejection Rate"   value={`${rejectionRate}%`}      sub={`${rejectedCount} of ${CLAIMS.length} claims`} delta="-1.2%" positive icon={PiPercent} />
        <KpiCard eyebrow="Avg. TAT (days)"  value={avgTAT}                   sub="Days to settlement" delta="-0.4d" positive icon={PiClock} />
      </div>

      {/* ── Main: Form (2/5) + Claims table (3/5) ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">

        {/* New Claim / Pre-auth form — 2/5 */}
        <div className="rounded-2xl border border-border/50 bg-card p-5 lg:col-span-2">
          <div className="mb-4">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">
              Claim Management
            </p>
            <p className="mt-0.5 font-display text-[16px] font-black text-foreground">
              Submit Pre-auth / Claim
            </p>
          </div>
          <ClaimFormPanel onSubmitted={() => setRefreshKey((k) => k + 1)} />
        </div>

        {/* Claims table — 3/5 */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-border/50 bg-card lg:col-span-3">
          {/* Table header */}
          <div className="border-b border-border/40 px-5 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-[13px] font-bold text-foreground">Claims Register</p>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <PiMagnifyingGlass className="absolute left-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input type="search" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search claims"
                    className="h-7 w-36 rounded-lg border border-border/60 bg-muted pl-6 pr-2 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
                </div>
              </div>
            </div>
            {/* Status filter tabs */}
            <div className="mt-3 flex flex-wrap gap-1">
              {STATUS_FILTERS.map((f) => {
                const count = f === "all" ? CLAIMS.length : CLAIMS.filter((c) => c.status === f).length;
                if (f !== "all" && count === 0) return null;
                return (
                  <button key={f} onClick={() => setStatusFilter(f)} aria-pressed={statusFilter === f}
                    className={`rounded-full px-2.5 py-0.5 font-sans text-[9.5px] font-semibold transition-colors ${
                      statusFilter === f ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}>
                    {STATUS_FILTER_LABELS[f]}
                    {count > 0 && <span className="ml-1 font-mono text-[8.5px] opacity-60">{count}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Table */}
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left" aria-label="Insurance claims register">
              <thead>
                <tr className="border-b border-border/40">
                  {["Claim #", "Patient", "Insurer / TPA", "Diagnosis", "Claimed", "Approved", "Status", ""].map((h) => (
                    <th key={h} scope="col" className="px-3.5 py-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-5 py-10 text-center font-sans text-[11px] text-muted-foreground">
                      No claims match the current filter
                    </td>
                  </tr>
                )}
                {filtered.map((c, i) => (
                  <tr key={c.id}
                    className={`group border-b border-border/30 last:border-0 cursor-pointer transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}
                    onClick={() => setSelectedClaim(c)}>
                    <td className="px-3.5 py-3">
                      <p className="font-mono text-[10px] tabular-nums text-foreground/50">{c.id}</p>
                      <TypeBadge type={c.type} />
                    </td>
                    <td className="px-3.5 py-3">
                      <p className="font-sans text-[11px] font-semibold text-foreground">{c.patient}</p>
                      <p className="font-mono text-[9px] tabular-nums text-muted-foreground">{c.mrn}</p>
                    </td>
                    <td className="px-3.5 py-3 max-w-[130px]">
                      <p className="truncate font-sans text-[10.5px] font-semibold text-foreground">{c.insurer}</p>
                      <p className="truncate font-sans text-[9.5px] text-muted-foreground">{c.tpa}</p>
                    </td>
                    <td className="px-3.5 py-3 max-w-[140px]">
                      <p className="truncate font-sans text-[10.5px] leading-snug text-foreground/70">{c.diagnosis}</p>
                    </td>
                    <td className="px-3.5 py-3">
                      <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtShort(c.claimedAmount)}</span>
                    </td>
                    <td className="px-3.5 py-3">
                      {c.approvedAmount > 0 ? (
                        <span className="font-mono text-[11px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{fmtShort(c.approvedAmount)}</span>
                      ) : (
                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3">
                      <StatusPill status={c.status} />
                    </td>
                    <td className="pr-3 py-3">
                      <PiArrowRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
            <span className="font-sans text-[10px] text-muted-foreground">
              {filtered.length} claims · Claimed:{" "}
              <span className="font-mono font-bold text-foreground">
                {fmtShort(filtered.reduce((s, c) => s + c.claimedAmount, 0))}
              </span>
              {" "}· Approved:{" "}
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {fmtShort(filtered.reduce((s, c) => s + c.approvedAmount, 0))}
              </span>
            </span>
            <span className="font-sans text-[10px] text-foreground/40">Click row to view details</span>
          </div>
        </div>
      </div>

      {/* ── TPA Partners ── */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-border/50 bg-card">
        <div className="flex items-center justify-between border-b border-border/40 px-5 py-3.5">
          <div>
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">Network</p>
            <p className="mt-0.5 font-display text-[14px] font-bold text-foreground">TPA Partner Performance</p>
          </div>
          <button aria-label="Add TPA partner"
            className="flex items-center gap-1 font-sans text-[10.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
            <PiPlus className="size-3.5" aria-hidden="true" /> Add TPA
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left" aria-label="TPA partner performance">
            <thead>
              <tr className="border-b border-border/40">
                {["TPA / Insurers", "Claims", "Approval Rate", "Claimed", "Approved", "Avg TAT", "Contact", ""].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2.5 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TPA_PARTNERS.map((tpa, i) => {
                const approvalRate = Math.round((tpa.approved / tpa.totalClaims) * 100);
                const recoveryRate = Math.round((tpa.approvedAmt / tpa.claimedAmt) * 100);
                return (
                  <tr key={tpa.id} className={`border-b border-border/30 last:border-0 transition-colors hover:bg-muted/20 ${i % 2 !== 0 ? "bg-muted/10" : ""}`}>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-sans text-[10px] font-bold text-white"
                          style={{ background: tpa.color }}>
                          {tpa.shortName.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-sans text-[11px] font-semibold text-foreground">{tpa.shortName}</p>
                          <p className="font-sans text-[9.5px] text-muted-foreground">{tpa.insurers.join(", ")}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-[12px] font-bold tabular-nums text-foreground">{tpa.totalClaims}</p>
                      <p className="font-sans text-[9.5px] text-muted-foreground">
                        {tpa.approved} approved · {tpa.rejected} rejected
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-[12px] font-bold tabular-nums text-foreground">{approvalRate}%</p>
                      <div className="mt-1 h-[3px] w-24 rounded-full bg-border/40">
                        <div className="h-full rounded-full" style={{ width: `${approvalRate}%`, background: tpa.color }} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">{fmtShort(tpa.claimedAmt)}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-[11px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{fmtShort(tpa.approvedAmt)}</p>
                      <p className="font-sans text-[9.5px] text-muted-foreground">{recoveryRate}% recovery</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className={`font-mono text-[12px] font-bold tabular-nums ${tpa.avgTAT <= 2 ? "text-emerald-600 dark:text-emerald-400" : tpa.avgTAT <= 4 ? "text-amber-500" : "text-rose-500"}`}>
                        {tpa.avgTAT}d
                      </p>
                      <p className="font-sans text-[9.5px] text-muted-foreground">avg turnaround</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-sans text-[10.5px] font-semibold text-foreground">{tpa.contact}</p>
                      <p className="font-sans text-[9.5px] text-muted-foreground">{tpa.email}</p>
                    </td>
                    <td className="pr-4 py-3.5">
                      <button aria-label={`More options for ${tpa.shortName}`}
                        className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
                        <PiDotsThree className="size-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* TPA summary footer */}
        <div className="grid grid-cols-2 gap-4 border-t border-border/40 bg-muted/10 px-5 py-3 sm:grid-cols-4">
          {[
            { label: "Total TPA Partners", val: String(TPA_PARTNERS.length),              mono: false },
            { label: "Total Network Claims", val: String(TPA_PARTNERS.reduce((s, t) => s + t.totalClaims, 0)), mono: true },
            { label: "Network Claimed",    val: fmtShort(TPA_PARTNERS.reduce((s, t) => s + t.claimedAmt, 0)),   mono: true },
            { label: "Network Approved",   val: fmtShort(TPA_PARTNERS.reduce((s, t) => s + t.approvedAmt, 0)),  mono: true, accent: true },
          ].map(({ label, val, mono, accent }) => (
            <div key={label}>
              <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.15em] text-foreground/35">{label}</p>
              <p className={`mt-0.5 text-[15px] font-black ${mono ? "font-mono tabular-nums" : "font-display"}`}
                style={{ color: accent ? "var(--accent)" : "var(--foreground)" }}>{val}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Claim Detail Drawer ── */}
      <AnimatePresence>
        {selectedClaim && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm"
              onClick={() => setSelectedClaim(null)} />
            <ClaimDrawer claim={selectedClaim} onClose={() => setSelectedClaim(null)} />
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
