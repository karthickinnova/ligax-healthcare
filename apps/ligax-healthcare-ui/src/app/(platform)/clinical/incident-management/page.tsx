"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiPlus, PiX, PiCheck, PiWarningCircle, PiMagnifyingGlass,
  PiDotsThreeVertical, PiArrowRight, PiCaretDown,
  PiBell, PiPrinter, PiArrowCounterClockwise,
  PiClipboardText, PiUser, PiUsers, PiCalendar,
  PiCheckCircle, PiHourglass, PiListChecks, PiNote,
} from "react-icons/pi";
import { PANEL_SPRING, POP_SPRING } from "@/lib/motion";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer,
  Tooltip, LineChart, Line, Cell,
} from "recharts";

// ─── Health Icon ──────────────────────────────────────────────────────────────
function HIcon({ src, className = "" }: { src: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-block ${className}`}
      style={{
        maskImage: `url('${src}')`, WebkitMaskImage: `url('${src}')`,
        maskSize: "contain", WebkitMaskSize: "contain",
        maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat",
        maskPosition: "center", WebkitMaskPosition: "center",
        backgroundColor: "currentColor",
      }} />
  );
}

const HI = {
  risk:     "/health-icons/filled/symbols/risk_analysis.svg",
  alert:    "/health-icons/filled/symbols/alert_circle.svg",
  warning:  "/health-icons/filled/symbols/alert_triangle.svg",
  medical:  "/health-icons/filled/symbols/medical_advice.svg",
  outbreak: "/health-icons/filled/symbols/outbreak.svg",
  stop:     "/health-icons/filled/symbols/stop.svg",
  cancel:   "/health-icons/filled/symbols/cancel.svg",
} as const;

// ─── Types ────────────────────────────────────────────────────────────────────

type Severity   = "sentinel" | "major" | "moderate" | "minor" | "near-miss";
type IncStatus  = "reported" | "under-review" | "investigating" | "rca-pending" | "action-pending" | "closed" | "escalated";
type Category   = "patient-safety" | "medication" | "fall" | "equipment" | "infection" | "documentation" | "staff-safety" | "visitor" | "other";
type Department = "ICU" | "OPD" | "Emergency" | "OT" | "Radiology" | "Pharmacy" | "Ward A" | "Ward B" | "NICU" | "Maternity";

interface Incident {
  id: string; refNo: string;
  title: string; description: string;
  severity: Severity; status: IncStatus; category: Category;
  department: Department;
  reportedBy: string; reportedAt: string;
  patientName?: string; patientMrn?: string;
  assignedTo?: string;
  dueDate?: string;
  actions: number; closedActions: number;
  rootCause?: string;
  witnesses?: string[];
  tags?: string[];
}

interface ActionItem {
  id: string; incidentId: string;
  task: string; assignee: string; due: string;
  done: boolean; priority: "high" | "medium" | "low";
}

// ─── Status / Severity meta ───────────────────────────────────────────────────

const SEV: Record<Severity, { label: string; color: string; bg: string; rank: number }> = {
  sentinel:  { label: "Sentinel",  color: "oklch(0.45 0.22 15)",  bg: "oklch(0.45 0.22 15 / 0.12)",  rank: 5 },
  major:     { label: "Major",     color: "oklch(0.55 0.22 27)",  bg: "oklch(0.55 0.22 27 / 0.12)",  rank: 4 },
  moderate:  { label: "Moderate",  color: "oklch(0.62 0.16 50)",  bg: "oklch(0.62 0.16 50 / 0.12)",  rank: 3 },
  minor:     { label: "Minor",     color: "oklch(0.62 0.16 80)",  bg: "oklch(0.62 0.16 80 / 0.12)",  rank: 2 },
  "near-miss":{ label: "Near Miss",color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.12)", rank: 1 },
};

const STATUS: Record<IncStatus, { label: string; color: string; bg: string }> = {
  reported:         { label: "Reported",        color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.10)" },
  "under-review":   { label: "Under Review",    color: "oklch(0.62 0.16 80)",  bg: "oklch(0.62 0.16 80 / 0.10)"  },
  investigating:    { label: "Investigating",   color: "var(--accent)",        bg: "color-mix(in oklch, var(--accent) 12%, var(--card))" },
  "rca-pending":    { label: "RCA Pending",     color: "oklch(0.55 0.22 27)",  bg: "oklch(0.55 0.22 27 / 0.10)"  },
  "action-pending": { label: "Action Pending",  color: "oklch(0.62 0.16 290)", bg: "oklch(0.62 0.16 290 / 0.10)" },
  closed:           { label: "Closed",          color: "oklch(0.65 0.22 145)", bg: "oklch(0.65 0.22 145 / 0.10)" },
  escalated:        { label: "Escalated",       color: "oklch(0.45 0.22 15)",  bg: "oklch(0.45 0.22 15 / 0.12)"  },
};

const CAT_LABEL: Record<Category, string> = {
  "patient-safety": "Patient Safety",
  medication:       "Medication Error",
  fall:             "Patient Fall",
  equipment:        "Equipment Failure",
  infection:        "Infection Control",
  documentation:    "Documentation",
  "staff-safety":   "Staff Safety",
  visitor:          "Visitor",
  other:            "Other",
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_INCIDENTS: Incident[] = [
  { id:"I01", refNo:"INC-2024-001", title:"Wrong medication dose administered",       description:"Patient received 2x prescribed dose of metformin. No adverse outcome observed. Nurse identified error post-administration.",    severity:"major",    status:"rca-pending",    category:"medication",      department:"Ward A",    reportedBy:"Nurse Priya S.",      reportedAt:"2024-05-21 08:14", patientName:"Rajiv Sharma",    patientMrn:"MRN-TL004", assignedTo:"Dr. Arjun Mehta",  dueDate:"2024-05-25", actions:4, closedActions:2, tags:["medication","dose"] },
  { id:"I02", refNo:"INC-2024-002", title:"Patient fall in corridor — Ward B",        description:"Elderly patient (68F) slipped near bathroom, sustained minor bruise on right forearm. Non-weight bearing fall. Immediate assessment done.",            severity:"moderate", status:"investigating",   category:"fall",            department:"Ward B",    reportedBy:"Nurse Arun K.",       reportedAt:"2024-05-21 10:30", patientName:"Nadia Petrov",    patientMrn:"MRN-TL007", assignedTo:"Charge Nurse",     dueDate:"2024-05-24", actions:3, closedActions:1 },
  { id:"I03", refNo:"INC-2024-003", title:"Ventilator alarm malfunction in ICU-3",   description:"Ventilator alarm failed to trigger low O2 saturation alert for 4 minutes. Nurse noticed manually. Equipment sent for servicing.",                    severity:"sentinel", status:"escalated",      category:"equipment",       department:"ICU",       reportedBy:"ICU Nurse Lead",      reportedAt:"2024-05-21 02:45", patientName:"James O'Brien",   patientMrn:"MRN-TL008", assignedTo:"Biomedical Eng.",  dueDate:"2024-05-22", actions:6, closedActions:0, tags:["equipment","critical","icu"] },
  { id:"I04", refNo:"INC-2024-004", title:"Needle-stick injury — OT scrub nurse",    description:"Scrub nurse sustained needle-stick during cardiac surgery. Post-exposure prophylaxis initiated. Occupational health notified.",                       severity:"moderate", status:"action-pending",  category:"staff-safety",    department:"OT",        reportedBy:"Charge Nurse OT",     reportedAt:"2024-05-20 15:20", assignedTo:"Occ. Health Dept", dueDate:"2024-05-27", actions:5, closedActions:3 },
  { id:"I05", refNo:"INC-2024-005", title:"Incorrect patient identification — Lab",  description:"Blood sample labelled with wrong MRN. Detected at lab intake. Sample discarded and re-collected. No patient harm.",                                  severity:"near-miss",status:"closed",         category:"documentation",   department:"Radiology", reportedBy:"Lab Technician",      reportedAt:"2024-05-20 11:05", patientName:"Liu Mei",         patientMrn:"MRN-TL012", assignedTo:"Lab Manager",      dueDate:"2024-05-23", actions:2, closedActions:2, rootCause:"Barcode scanner malfunction; manual override used without dual check." },
  { id:"I06", refNo:"INC-2024-006", title:"IV site infection — post-operative",      description:"Patient developed localized cellulitis around IV insertion site on post-op day 3. IV removed and antibiotics prescribed.",                            severity:"moderate", status:"closed",         category:"infection",       department:"Ward A",    reportedBy:"Dr. Priya Nair",      reportedAt:"2024-05-19 16:40", patientName:"Kavya Reddy",     patientMrn:"MRN-TL001", assignedTo:"Infection Control",dueDate:"2024-05-26", actions:3, closedActions:3, rootCause:"IV site not assessed per 4-hour protocol on day 2 due to staffing shortage." },
  { id:"I07", refNo:"INC-2024-007", title:"Near-miss: wrong blood product",          description:"Blood bag for different patient scanned at bedside. System alert stopped transfusion before administration. WBIT protocol worked correctly.",          severity:"near-miss",status:"closed",         category:"medication",      department:"ICU",       reportedBy:"ICU Nurse D.",        reportedAt:"2024-05-19 09:15", patientName:"Mohamed Al-Farsi",patientMrn:"MRN-TL006", assignedTo:"Quality Team",     dueDate:"2024-05-24", actions:2, closedActions:2, rootCause:"Blood bag collected from wrong patient bay tray. Positive outcome — system alert functioned.", tags:["blood","near-miss"] },
  { id:"I08", refNo:"INC-2024-008", title:"Delayed emergency response — Code Blue",  description:"Response team arrived 6 minutes after Code Blue activation on Ward B. Defibrillator was stored in wrong location.",                                  severity:"major",    status:"under-review",   category:"patient-safety",  department:"Ward B",    reportedBy:"Ward Sister",         reportedAt:"2024-05-18 23:10", patientName:"Sven Eriksson",   patientMrn:"MRN-TL010", assignedTo:"Medical Director", dueDate:"2024-05-22", actions:5, closedActions:1, tags:["code-blue","response"] },
  { id:"I09", refNo:"INC-2024-009", title:"Visitor aggression — waiting area",       description:"Visitor verbally threatened receptionist after long wait. Security intervened. Visitor escorted from premises. Staff de-briefed.",                    severity:"minor",    status:"closed",         category:"visitor",         department:"OPD",       reportedBy:"Reception Staff",     reportedAt:"2024-05-18 14:25", assignedTo:"Security Manager", dueDate:"2024-05-21", actions:2, closedActions:2 },
  { id:"I10", refNo:"INC-2024-010", title:"Equipment calibration failure — BP cuff", description:"Automated BP cuff in OPD Room 3 showing readings 15–20 mmHg higher than calibrated device. Identified during routine check.",                        severity:"minor",    status:"reported",       category:"equipment",       department:"OPD",       reportedBy:"Quality Auditor",     reportedAt:"2024-05-21 09:00", assignedTo:"Biomedical Eng.",  dueDate:"2024-05-23", actions:1, closedActions:0 },
  { id:"I11", refNo:"INC-2024-011", title:"Pharmacy dispensing error — antibiotic",  description:"Wrong strength antibiotic dispensed (500mg instead of 250mg). Caught by nurse at point of administration. No harm.",                                  severity:"near-miss",status:"under-review",   category:"medication",      department:"Pharmacy",  reportedBy:"Nurse Fatima H.",     reportedAt:"2024-05-20 17:30", assignedTo:"Chief Pharmacist", dueDate:"2024-05-25", actions:3, closedActions:0, tags:["pharmacy","antibiotic"] },
  { id:"I12", refNo:"INC-2024-012", title:"NICU temp probe misplacement",            description:"Temperature probe was placed incorrectly on neonate resulting in falsely normal reading. Core temp was 35.2°C. Warming initiated immediately.",        severity:"major",    status:"investigating",  category:"patient-safety",  department:"NICU",      reportedBy:"NICU Nurse Lead",     reportedAt:"2024-05-21 06:20", patientName:"Baby [Redacted]", assignedTo:"Neonatology Lead", dueDate:"2024-05-22", actions:4, closedActions:1, tags:["nicu","temperature","neonate"] },
];

const MOCK_ACTIONS: ActionItem[] = [
  { id:"A01", incidentId:"I01", task:"Review medication administration protocol with ward nurses",     assignee:"Dr. Arjun Mehta",    due:"2024-05-23", done:false, priority:"high"   },
  { id:"A02", incidentId:"I01", task:"Update barcode scanning SOP for double-verification",           assignee:"Quality Manager",    due:"2024-05-24", done:true,  priority:"high"   },
  { id:"A03", incidentId:"I01", task:"Conduct RCA session with ward team",                            assignee:"Risk Officer",        due:"2024-05-25", done:false, priority:"high"   },
  { id:"A04", incidentId:"I01", task:"Submit regulatory report to Drug Control Authority",            assignee:"Medical Director",   due:"2024-05-25", done:false, priority:"medium" },
  { id:"A05", incidentId:"I02", task:"Install grab rails in Ward B corridor bathrooms",               assignee:"Facilities Mgr",     due:"2024-05-24", done:false, priority:"high"   },
  { id:"A06", incidentId:"I02", task:"Conduct falls risk reassessment for all patients >60y",         assignee:"Charge Nurse B",     due:"2024-05-23", done:true,  priority:"medium" },
  { id:"A07", incidentId:"I03", task:"Emergency biomedical inspection of all ICU ventilators",        assignee:"Biomedical Eng.",    due:"2024-05-22", done:false, priority:"high"   },
  { id:"A08", incidentId:"I03", task:"Report to equipment manufacturer for root cause analysis",      assignee:"Procurement Head",   due:"2024-05-22", done:false, priority:"high"   },
  { id:"A09", incidentId:"I03", task:"Brief ICU staff on manual monitoring protocol until resolved",  assignee:"ICU Nurse Lead",     due:"2024-05-21", done:false, priority:"high"   },
  { id:"A10", incidentId:"I12", task:"Review NICU probe placement training protocol",                 assignee:"Neonatology Lead",   due:"2024-05-22", done:false, priority:"high"   },
];

const WEEKLY_TREND = [
  { day:"Mon", total:3, closed:1 },
  { day:"Tue", total:2, closed:2 },
  { day:"Wed", total:5, closed:2 },
  { day:"Thu", total:4, closed:1 },
  { day:"Fri", total:6, closed:3 },
  { day:"Sat", total:2, closed:2 },
  { day:"Sun", total:2, closed:0 },
];

const BY_DEPT = [
  { dept:"ICU",      count:3 },
  { dept:"Ward A",   count:2 },
  { dept:"Ward B",   count:2 },
  { dept:"OPD",      count:2 },
  { dept:"OT",       count:1 },
  { dept:"NICU",     count:1 },
  { dept:"Pharmacy", count:1 },
];

// ─── Filter options ───────────────────────────────────────────────────────────

const SEV_FILTERS: { key: Severity | "all"; label: string }[] = [
  { key:"all",       label:"All"       },
  { key:"sentinel",  label:"Sentinel"  },
  { key:"major",     label:"Major"     },
  { key:"moderate",  label:"Moderate"  },
  { key:"minor",     label:"Minor"     },
  { key:"near-miss", label:"Near Miss" },
];

// ─── Report Drawer ────────────────────────────────────────────────────────────

type ReportForm = {
  title: string; description: string; severity: Severity; category: Category;
  department: Department; patientName: string; patientMrn: string;
  reportedBy: string; witnesses: string;
};

const EMPTY_FORM: ReportForm = {
  title:"", description:"", severity:"minor", category:"patient-safety",
  department:"Ward A", patientName:"", patientMrn:"",
  reportedBy:"", witnesses:"",
};

const CATEGORIES: { key: Category; label: string }[] = Object.entries(CAT_LABEL).map(([k,l]) => ({ key: k as Category, label: l }));
const DEPARTMENTS: Department[] = ["ICU","OPD","Emergency","OT","Radiology","Pharmacy","Ward A","Ward B","NICU","Maternity"];

function ReportDrawer({ open, onClose, onSubmit }: {
  open: boolean; onClose: () => void;
  onSubmit: (f: ReportForm) => void;
}) {
  const [form, setForm] = useState<ReportForm>(EMPTY_FORM);
  const [saved, setSaved] = useState(false);

  useEffect(() => { if (!open) { setForm(EMPTY_FORM); setSaved(false); } }, [open]);
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [open, onClose]);

  const set = <K extends keyof ReportForm>(k: K, v: ReportForm[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  const canSubmit = form.title.trim() && form.description.trim() && form.reportedBy.trim();

  const handleSubmit = () => {
    onSubmit(form);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 1600);
  };

  const fieldCls = "w-full rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors";
  const labelCls = "block font-sans text-[10.5px] font-semibold text-foreground/70 mb-1.5";

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm"
            onClick={onClose} />

          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={PANEL_SPRING}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-[480px] flex-col bg-background shadow-2xl"
            style={{ borderLeft: "1px solid var(--border)" }}>

            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-border/40 px-6 py-4">
              <div>
                <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                  Incident Management · New Report
                </p>
                <h2 className="mt-0.5 font-display text-[20px] font-black leading-none tracking-[-0.03em] text-foreground">
                  Report Incident
                </h2>
              </div>
              <button onClick={onClose} aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
                <PiX className="size-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

              {/* Title */}
              <div>
                <label className={labelCls}>
                  Incident Title <span style={{ color: "var(--accent)" }}>*</span>
                </label>
                <input value={form.title} onChange={e => set("title", e.target.value)}
                  placeholder="Brief, clear description of what happened"
                  className={fieldCls} />
              </div>

              {/* Severity + Category row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Severity</label>
                  <div className="space-y-1.5">
                    {(Object.entries(SEV) as [Severity, typeof SEV[Severity]][]).map(([k, m]) => (
                      <button key={k} onClick={() => set("severity", k)}
                        className="flex w-full items-center gap-2 rounded-xl border px-3 py-1.5 text-left transition-all"
                        style={form.severity === k
                          ? { borderColor: m.color, background: m.bg, color: m.color }
                          : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                        <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ background: form.severity === k ? m.color : "var(--border)" }} />
                        <span className="font-sans text-[10.5px] font-semibold">{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Category</label>
                  <div className="space-y-1.5">
                    {CATEGORIES.map(c => (
                      <button key={c.key} onClick={() => set("category", c.key)}
                        className="flex w-full items-center rounded-xl border px-3 py-1.5 text-left transition-all"
                        style={form.category === c.key
                          ? { borderColor: "var(--foreground)", background: "var(--muted)", color: "var(--foreground)" }
                          : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                        <span className="font-sans text-[10px] font-semibold truncate">{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Department */}
              <div>
                <label className={labelCls}>Department</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {DEPARTMENTS.map(d => (
                    <button key={d} onClick={() => set("department", d)}
                      className="rounded-xl border px-2 py-1.5 font-sans text-[10px] font-semibold transition-all"
                      style={form.department === d
                        ? { borderColor: "var(--foreground)", background: "var(--foreground)", color: "var(--background)" }
                        : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className={labelCls}>
                  Incident Description <span style={{ color: "var(--accent)" }}>*</span>
                </label>
                <textarea value={form.description} onChange={e => set("description", e.target.value)}
                  placeholder="Describe what happened, when, where, and immediate actions taken. Be factual and objective."
                  rows={4}
                  className={`${fieldCls} resize-none`} />
              </div>

              {/* Patient */}
              <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-3 space-y-3">
                <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                  Patient Involved (if applicable)
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Patient Name</label>
                    <input value={form.patientName} onChange={e => set("patientName", e.target.value)}
                      placeholder="Full name" className={fieldCls} />
                  </div>
                  <div>
                    <label className={labelCls}>MRN / Health ID</label>
                    <input value={form.patientMrn} onChange={e => set("patientMrn", e.target.value)}
                      placeholder="MRN-XXXXX" className={`${fieldCls} font-mono text-[11.5px]`} />
                  </div>
                </div>
              </div>

              {/* Reporter + Witnesses */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    Reported By <span style={{ color: "var(--accent)" }}>*</span>
                  </label>
                  <input value={form.reportedBy} onChange={e => set("reportedBy", e.target.value)}
                    placeholder="Your name & role" className={fieldCls} />
                </div>
                <div>
                  <label className={labelCls}>Witnesses</label>
                  <input value={form.witnesses} onChange={e => set("witnesses", e.target.value)}
                    placeholder="Comma-separated names" className={fieldCls} />
                </div>
              </div>

              {/* HIPAA notice */}
              <div className="flex gap-2.5 rounded-xl border border-border/30 bg-muted/30 px-3 py-2.5">
                <PiNote className="size-4 shrink-0 mt-0.5 text-muted-foreground/50" />
                <p className="font-sans text-[10px] text-muted-foreground/70 leading-relaxed">
                  This report is confidential and protected under hospital policy. All PHI is handled per HIPAA guidelines. Do not include patient names in free-text descriptions beyond the designated fields.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-border/40 px-6 py-4">
              {saved ? (
                <div className="flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12px] font-bold"
                  style={{ background: "oklch(0.65 0.22 145 / 0.15)", color: "oklch(0.50 0.22 145)" }}>
                  <PiCheck className="size-4" /> Incident Reported Successfully
                </div>
              ) : (
                <div className="flex gap-2">
                  <button onClick={onClose}
                    className="rounded-full border border-border/60 px-5 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted">
                    Cancel
                  </button>
                  <button onClick={handleSubmit} disabled={!canSubmit}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110 disabled:opacity-40"
                    style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                    <PiPlus className="size-4" /> Submit Incident Report
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Detail Drawer ────────────────────────────────────────────────────────────

function DetailDrawer({ incident, actions, onClose, onStatusChange }: {
  incident: Incident | null;
  actions: ActionItem[];
  onClose: () => void;
  onStatusChange: (id: string, status: IncStatus) => void;
}) {
  const [tab, setTab]   = useState<"overview" | "actions" | "rca">("overview");
  const [statusOpen, setStatusOpen] = useState(false);

  useEffect(() => { if (!incident) return; setTab("overview"); }, [incident]);
  useEffect(() => {
    if (!incident) return;
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [incident, onClose]);

  if (!incident) return null;

  const sm  = STATUS[incident.status];
  const sev = SEV[incident.severity];
  const incActions = actions.filter(a => a.incidentId === incident.id);
  const nextStatuses: IncStatus[] = ["reported","under-review","investigating","rca-pending","action-pending","closed","escalated"];

  return (
    <AnimatePresence>
      {incident && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm"
            onClick={onClose} />

          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={PANEL_SPRING}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-[520px] flex-col bg-background shadow-2xl"
            style={{ borderLeft: "1px solid var(--border)" }}>

            {/* Severity stripe */}
            <div className="h-1 w-full shrink-0" style={{ background: sev.color }} />

            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-3 px-6 py-4 border-b border-border/40">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-[9.5px] font-black text-muted-foreground/60">{incident.refNo}</span>
                  <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-black uppercase tracking-wide"
                    style={{ background: sev.bg, color: sev.color }}>{sev.label}</span>
                </div>
                <h2 className="font-display text-[17px] font-black leading-tight tracking-[-0.02em] text-foreground">
                  {incident.title}
                </h2>
                <p className="mt-1 font-sans text-[9.5px] text-muted-foreground">
                  {incident.department} · {incident.reportedBy} · {incident.reportedAt}
                </p>
              </div>
              <button onClick={onClose} aria-label="Close"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
                <PiX className="size-4" />
              </button>
            </div>

            {/* Status bar */}
            <div className="flex shrink-0 items-center justify-between border-b border-border/40 px-6 py-2.5">
              <div className="relative">
                <button onClick={() => setStatusOpen(o => !o)}
                  className="flex items-center gap-2 rounded-full border px-3 py-1.5 font-sans text-[10.5px] font-bold transition-colors hover:bg-muted"
                  style={{ borderColor: sm.color, color: sm.color }}>
                  <span className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ background: sm.color }} />
                  {sm.label} <PiCaretDown className="size-3" />
                </button>
                <AnimatePresence>
                  {statusOpen && (
                    <motion.div initial={{ opacity: 0, y: -4, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.97 }}
                      transition={POP_SPRING}
                      className="absolute left-0 top-full z-10 mt-1.5 min-w-[180px] overflow-hidden rounded-xl border border-border/60 bg-popover shadow-lg">
                      {nextStatuses.map(s => {
                        const m = STATUS[s];
                        return (
                          <button key={s}
                            onMouseDown={() => { onStatusChange(incident.id, s); setStatusOpen(false); }}
                            className="flex w-full items-center gap-2.5 px-3 py-2.5 transition-colors hover:bg-muted text-left border-b border-border/25 last:border-0">
                            <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ background: m.color }} />
                            <span className="font-sans text-[11px] font-semibold" style={{ color: m.color }}>{m.label}</span>
                            {incident.status === s && <PiCheck className="ml-auto size-3" style={{ color: m.color }} />}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <PiPrinter className="size-4 cursor-pointer hover:text-foreground transition-colors" />
              </div>
            </div>

            {/* Tabs */}
            <div className="flex shrink-0 items-center gap-0.5 border-b border-border/40 px-4 py-2">
              {(["overview","actions","rca"] as const).map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className="rounded-full px-3 py-1.5 font-sans text-[10.5px] font-bold capitalize transition-colors"
                  style={tab === t
                    ? { background: "var(--foreground)", color: "var(--background)" }
                    : { color: "var(--muted-foreground)" }}>
                  {t === "rca" ? "Root Cause" : t}
                  {t === "actions" && incActions.length > 0 && (
                    <span className="ml-1.5 rounded-full px-1 font-mono text-[8px]"
                      style={{ background: incActions.filter(a=>!a.done).length > 0 ? "var(--accent)" : "var(--muted)", color: incActions.filter(a=>!a.done).length > 0 ? "var(--accent-foreground)" : "var(--foreground)" }}>
                      {incActions.length}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {tab === "overview" && (
                <div className="space-y-5">
                  {/* Description */}
                  <div>
                    <p className="mb-2 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Description</p>
                    <p className="font-sans text-[12px] leading-relaxed text-foreground/80">{incident.description}</p>
                  </div>

                  {/* Details grid */}
                  <div className="rounded-2xl border border-border/40 divide-y divide-border/25">
                    {[
                      { label:"Category",    value: CAT_LABEL[incident.category]    },
                      { label:"Department",  value: incident.department             },
                      { label:"Reported By", value: incident.reportedBy             },
                      { label:"Reported At", value: incident.reportedAt             },
                      { label:"Assigned To", value: incident.assignedTo ?? "—"     },
                      { label:"Due Date",    value: incident.dueDate ?? "—"        },
                      ...(incident.patientName ? [
                        { label:"Patient",   value: incident.patientName           },
                        { label:"MRN",       value: incident.patientMrn ?? "—"    },
                      ] : []),
                    ].map(r => (
                      <div key={r.label} className="flex items-center justify-between px-4 py-2.5">
                        <p className="font-sans text-[9.5px] text-muted-foreground/60 uppercase tracking-wide">{r.label}</p>
                        <p className="font-sans text-[11.5px] font-semibold text-foreground">{r.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Tags */}
                  {incident.tags && incident.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {incident.tags.map(tag => (
                        <span key={tag} className="rounded-full border border-border/50 px-2.5 py-1 font-sans text-[9.5px] font-semibold text-muted-foreground">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === "actions" && (
                <div className="space-y-2.5">
                  <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40 mb-3">
                    {incActions.filter(a=>!a.done).length} open · {incActions.filter(a=>a.done).length} closed
                  </p>
                  {incActions.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-10">
                      <PiListChecks className="size-8 text-muted-foreground/30" />
                      <p className="font-sans text-[11px] text-muted-foreground/50">No action items yet</p>
                    </div>
                  ) : incActions.map(a => {
                    const pc = a.priority === "high" ? "oklch(0.55 0.22 27)" : a.priority === "medium" ? "oklch(0.62 0.16 50)" : "oklch(0.55 0.00 0)";
                    return (
                      <div key={a.id}
                        className="flex items-start gap-3 rounded-xl border border-border/40 px-4 py-3 transition-colors"
                        style={a.done ? { opacity: 0.5 } : {}}>
                        <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded"
                          style={a.done
                            ? { background: "oklch(0.65 0.22 145)", color: "#fff" }
                            : { border: "1px solid var(--border)" }}>
                          {a.done && <PiCheck className="size-3" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-sans text-[11.5px] font-semibold text-foreground leading-snug"
                            style={a.done ? { textDecoration: "line-through" } : {}}>{a.task}</p>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="font-sans text-[9.5px] text-muted-foreground">{a.assignee}</span>
                            <span className="h-2 w-px bg-border/60" />
                            <span className="font-mono text-[9.5px] text-muted-foreground">Due {a.due}</span>
                            <span className="rounded-full px-1.5 py-0.5 font-sans text-[7.5px] font-black uppercase tracking-wide"
                              style={{ background: `${pc}18`, color: pc }}>
                              {a.priority}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === "rca" && (
                <div className="space-y-5">
                  <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                    Root Cause Analysis
                  </p>
                  {incident.rootCause ? (
                    <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-4">
                      <p className="font-sans text-[12px] leading-relaxed text-foreground/80">{incident.rootCause}</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-border/30 py-10">
                      <HIcon src={HI.risk} className="size-8 text-muted-foreground/30" />
                      <p className="font-sans text-[11px] text-muted-foreground/50">RCA not yet completed</p>
                      {["rca-pending","investigating"].includes(incident.status) && (
                        <button className="mt-1 flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11px] font-semibold border border-border/50 hover:bg-muted transition-colors">
                          <PiPlus className="size-3.5" /> Start RCA Template
                        </button>
                      )}
                    </div>
                  )}

                  {/* 5-Whys template */}
                  <div>
                    <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                      5-Whys Framework
                    </p>
                    <div className="space-y-2">
                      {[1,2,3,4,5].map(n => (
                        <div key={n} className="flex items-start gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-foreground/8 font-mono text-[10px] font-black text-foreground/50">
                            {n}
                          </span>
                          <input placeholder={`Why ${n}? ${n===1?"What was the immediate cause?":n===2?"Why did that happen?":n===3?"Why did the system allow it?":n===4?"Why was the safeguard absent?":"What is the root cause?"}`}
                            className="flex-1 rounded-xl border border-border/50 bg-background px-3 py-2 font-sans text-[11.5px] text-foreground placeholder:text-muted-foreground/30 focus:border-foreground/40 focus:outline-none transition-colors" />
                        </div>
                      ))}
                    </div>
                  </div>

                  <button className="flex w-full items-center justify-center gap-2 rounded-full border border-border/60 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted">
                    <PiCheck className="size-3.5" /> Save RCA
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function liveClock() {
  return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function IncidentManagementPage() {
  const [clock, setClock]         = useState(liveClock());
  const [incidents, setIncidents] = useState<Incident[]>(MOCK_INCIDENTS);
  const [actions]                 = useState<ActionItem[]>(MOCK_ACTIONS);
  const [search, setSearch]       = useState("");
  const [sevFilter, setSevFilter] = useState<Severity | "all">("all");
  const [statusFilter, setStatusFilter] = useState<IncStatus | "all">("all");
  const [reportOpen, setReportOpen]     = useState(false);
  const [detail, setDetail]             = useState<Incident | null>(null);
  const [menuId, setMenuId]             = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setClock(liveClock()), 1000);
    return () => clearInterval(t);
  }, []);

  const filtered = useMemo(() => incidents.filter(i => {
    const q = search.toLowerCase();
    if (q && !i.title.toLowerCase().includes(q) && !i.refNo.toLowerCase().includes(q) && !i.department.toLowerCase().includes(q)) return false;
    if (sevFilter !== "all" && i.severity !== sevFilter) return false;
    if (statusFilter !== "all" && i.status !== statusFilter) return false;
    return true;
  }).sort((a,b) => SEV[b.severity].rank - SEV[a.severity].rank), [incidents, search, sevFilter, statusFilter]);

  const counts = useMemo(() => ({
    total:    incidents.length,
    open:     incidents.filter(i => !["closed"].includes(i.status)).length,
    sentinel: incidents.filter(i => i.severity === "sentinel").length,
    major:    incidents.filter(i => i.severity === "major").length,
    overdue:  incidents.filter(i => i.dueDate && new Date(i.dueDate) < new Date() && i.status !== "closed").length,
    closed:   incidents.filter(i => i.status === "closed").length,
    pending:  incidents.filter(i => ["rca-pending","action-pending"].includes(i.status)).length,
    nearMiss: incidents.filter(i => i.severity === "near-miss").length,
  }), [incidents]);

  const handleStatusChange = useCallback((id: string, status: IncStatus) => {
    setIncidents(prev => prev.map(i => i.id === id ? { ...i, status } : i));
    if (detail?.id === id) setDetail(prev => prev ? { ...prev, status } : null);
  }, [detail]);

  const handleNewIncident = useCallback((form: ReportForm) => {
    const newInc: Incident = {
      id: `I${Date.now()}`, refNo: `INC-2024-${String(incidents.length + 1).padStart(3,"0")}`,
      title: form.title, description: form.description,
      severity: form.severity, status: "reported", category: form.category,
      department: form.department, reportedBy: form.reportedBy,
      reportedAt: new Date().toLocaleString("en-IN", { hour12: false }).replace(",",""),
      patientName: form.patientName || undefined,
      patientMrn:  form.patientMrn  || undefined,
      witnesses: form.witnesses ? form.witnesses.split(",").map(s => s.trim()) : [],
      actions: 0, closedActions: 0,
    };
    setIncidents(prev => [newInc, ...prev]);
  }, [incidents.length]);

  return (
    <div className="flex flex-col gap-5 px-6 py-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Dashboard › Clinical
          </p>
          <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
            Incident Management
          </h1>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
            {counts.sentinel > 0 && (
              <>
                <span className="h-3 w-px bg-border/60" />
                <span className="flex items-center gap-1.5 font-semibold animate-pulse" style={{ color: "oklch(0.45 0.22 15)" }}>
                  <PiWarningCircle className="size-3.5" /> {counts.sentinel} Sentinel Event{counts.sentinel > 1 ? "s" : ""}
                </span>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button aria-label="Alerts"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
            <PiBell className="size-4" />
            {counts.overdue > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full font-mono text-[8px] font-black text-white"
                style={{ background: "oklch(0.55 0.22 27)" }}>{counts.overdue}</span>
            )}
          </button>
          <button
            onClick={() => setReportOpen(true)}
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
            style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
            <PiPlus className="size-3.5" /> Report Incident
          </button>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
        {[
          { label:"Total",         value: counts.total,    color: "var(--foreground)",          sub:"all time" },
          { label:"Open",          value: counts.open,     color: "var(--accent)",              sub:"active cases" },
          { label:"Sentinel",      value: counts.sentinel, color: "oklch(0.45 0.22 15)",        sub:"highest priority" },
          { label:"Major",         value: counts.major,    color: "oklch(0.55 0.22 27)",        sub:"high severity" },
          { label:"Overdue",       value: counts.overdue,  color: counts.overdue > 0 ? "oklch(0.55 0.22 27)" : "var(--muted-foreground)", sub:"past due date" },
          { label:"Pending RCA",   value: counts.pending,  color: "oklch(0.62 0.16 290)",       sub:"need analysis" },
          { label:"Near Miss",     value: counts.nearMiss, color: "oklch(0.55 0.15 250)",       sub:"caught early" },
          { label:"Closed",        value: counts.closed,   color: "oklch(0.65 0.22 145)",       sub:"resolved" },
        ].map(k => (
          <div key={k.label} className="col-span-2 sm:col-span-1 rounded-2xl bg-card px-4 py-3">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.label}</p>
            <p className="mt-1 font-mono text-[26px] font-black leading-none" style={{ color: k.color }}>{k.value}</p>
            <p className="mt-0.5 font-sans text-[9px] text-muted-foreground">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* ── Main Grid ── */}
      <div className="grid grid-cols-12 gap-5">

        {/* ── Left: Filters + Incident List ── */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-4">

          {/* Filter bar */}
          <div className="flex flex-col gap-3 rounded-2xl bg-card p-4">
            {/* Severity tabs */}
            <div className="flex items-center gap-1">
              {SEV_FILTERS.map(f => {
                const cnt = f.key === "all" ? incidents.length : incidents.filter(i => i.severity === f.key).length;
                const color = f.key === "all" ? "var(--foreground)" : SEV[f.key].color;
                return (
                  <button key={f.key} onClick={() => setSevFilter(f.key)}
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-sans text-[10.5px] font-bold transition-all"
                    style={sevFilter === f.key
                      ? { background: f.key === "all" ? "var(--foreground)" : SEV[f.key as Severity].bg, color: f.key === "all" ? "var(--background)" : color, border: `1px solid ${color}` }
                      : { color: "var(--muted-foreground)" }}>
                    {f.label}
                    <span className="rounded-full px-1.5 py-0.5 font-mono text-[8px] font-black bg-foreground/8"
                      style={{ color: sevFilter === f.key ? color : "var(--muted-foreground)" }}>{cnt}</span>
                  </button>
                );
              })}
            </div>

            {/* Search + Status filter */}
            <div className="flex items-center gap-2">
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-border/50 bg-background px-3 py-2 focus-within:border-foreground/40 transition-colors">
                <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground/50" />
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Search incidents by title, ref, department…"
                  className="flex-1 bg-transparent font-sans text-[11.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none" />
                {search && (
                  <button onClick={() => setSearch("")} className="text-muted-foreground/50 hover:text-foreground transition-colors">
                    <PiX className="size-3.5" />
                  </button>
                )}
              </div>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as IncStatus | "all")}
                className="rounded-xl border border-border/50 bg-background px-3 py-2 font-sans text-[11px] text-foreground focus:outline-none">
                <option value="all">All Statuses</option>
                {(Object.entries(STATUS) as [IncStatus, typeof STATUS[IncStatus]][]).map(([k,m]) => (
                  <option key={k} value={k}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Incident list */}
          <div className="rounded-2xl bg-card overflow-hidden">
            <div className="border-b border-border/40 px-5 py-3 flex items-center justify-between">
              <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                {filtered.length} incident{filtered.length !== 1 ? "s" : ""}
              </p>
              <button onClick={() => { setSearch(""); setSevFilter("all"); setStatusFilter("all"); }}
                className="flex items-center gap-1 font-sans text-[9.5px] text-muted-foreground/50 hover:text-foreground transition-colors">
                <PiArrowCounterClockwise className="size-3" /> Reset filters
              </button>
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16">
                <HIcon src={HI.medical} className="size-10 text-muted-foreground/25" />
                <p className="font-sans text-[12px] text-muted-foreground/50">No incidents match your filters</p>
              </div>
            ) : (
              <div className="divide-y divide-border/30">
                {filtered.map(inc => {
                  const sm  = STATUS[inc.status];
                  const sev = SEV[inc.severity];
                  const openActions = actions.filter(a => a.incidentId === inc.id && !a.done).length;
                  return (
                    <motion.div key={inc.id}
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="group relative flex items-start gap-4 px-5 py-4 cursor-pointer hover:bg-muted/30 transition-colors"
                      onClick={() => setDetail(inc)}>

                      {/* Severity bar */}
                      <div className="mt-1 w-1 shrink-0 self-stretch rounded-full" style={{ background: sev.color }} />

                      {/* Icon */}
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{ background: sev.bg, color: sev.color }}>
                        <HIcon src={inc.severity === "sentinel" ? HI.stop : inc.severity === "major" ? HI.warning : HI.alert} className="size-5" />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="font-mono text-[9px] font-black text-muted-foreground/50">{inc.refNo}</span>
                              <span className="rounded-full px-2 py-0.5 font-sans text-[7.5px] font-black uppercase tracking-wide"
                                style={{ background: sev.bg, color: sev.color }}>{sev.label}</span>
                              <span className="rounded-full px-2 py-0.5 font-sans text-[7.5px] font-bold uppercase"
                                style={{ background: sm.bg, color: sm.color }}>{sm.label}</span>
                            </div>
                            <p className="font-sans text-[12.5px] font-bold text-foreground leading-snug truncate">{inc.title}</p>
                            <div className="mt-0.5 flex items-center gap-2 flex-wrap">
                              <span className="font-sans text-[9.5px] text-muted-foreground">{inc.department}</span>
                              <span className="h-2 w-px bg-border/60" />
                              <span className="font-sans text-[9.5px] text-muted-foreground">{CAT_LABEL[inc.category]}</span>
                              <span className="h-2 w-px bg-border/60" />
                              <span className="font-sans text-[9.5px] text-muted-foreground/60">{inc.reportedAt}</span>
                              {inc.patientName && (
                                <>
                                  <span className="h-2 w-px bg-border/60" />
                                  <span className="flex items-center gap-1 font-sans text-[9.5px] text-muted-foreground">
                                    <PiUser className="size-3" />{inc.patientName}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Right meta */}
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            {openActions > 0 && (
                              <span className="flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold"
                                style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                                <PiHourglass className="size-2.5" /> {openActions} action{openActions !== 1 ? "s" : ""}
                              </span>
                            )}
                            {inc.assignedTo && (
                              <span className="font-sans text-[9px] text-muted-foreground/60 truncate max-w-[120px]">{inc.assignedTo}</span>
                            )}
                            {inc.dueDate && (
                              <span className="font-mono text-[9px]"
                                style={{ color: new Date(inc.dueDate) < new Date() && inc.status !== "closed" ? "oklch(0.55 0.22 27)" : "var(--muted-foreground)" }}>
                                Due {inc.dueDate}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Progress bar for actions */}
                        {inc.actions > 0 && (
                          <div className="mt-2 flex items-center gap-2">
                            <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                              <div className="h-full rounded-full transition-all"
                                style={{ width: `${(inc.closedActions / inc.actions) * 100}%`, background: inc.closedActions === inc.actions ? "oklch(0.65 0.22 145)" : "var(--accent)" }} />
                            </div>
                            <span className="font-mono text-[9px] font-bold text-muted-foreground/60 shrink-0">
                              {inc.closedActions}/{inc.actions}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Context menu */}
                      <div className="relative">
                        <button onClick={e => { e.stopPropagation(); setMenuId(id => id === inc.id ? null : inc.id); }}
                          aria-label="Actions"
                          className="flex h-7 w-7 items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-muted">
                          <PiDotsThreeVertical className="size-3.5" />
                        </button>
                        <AnimatePresence>
                          {menuId === inc.id && (
                            <motion.div initial={{ opacity:0, scale:0.92, y:-4 }} animate={{ opacity:1, scale:1, y:0 }}
                              exit={{ opacity:0, scale:0.92, y:-4 }} transition={POP_SPRING}
                              className="absolute right-0 top-7 z-30 min-w-[160px] overflow-hidden rounded-2xl border border-border/60 bg-popover shadow-xl"
                              onClick={e => e.stopPropagation()}>
                              {[
                                { label:"View Details",   act: () => { setDetail(inc); setMenuId(null); } },
                                { label:"Change Status",  act: () => { setDetail(inc); setMenuId(null); } },
                                { label:"Print Report",   act: () => setMenuId(null) },
                                { label:"Escalate",       act: () => { handleStatusChange(inc.id, "escalated"); setMenuId(null); }, color: "oklch(0.55 0.22 27)" },
                              ].map((a,i) => (
                                <button key={i} onClick={a.act}
                                  className="flex w-full items-center px-4 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted text-left border-b border-border/30 last:border-0"
                                  style={{ color: a.color ?? "var(--foreground)" }}>
                                  {a.label}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Analytics ── */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">

          {/* Weekly trend */}
          <div className="rounded-2xl bg-card p-5">
            <p className="mb-1 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              Weekly Trend
            </p>
            <p className="mb-4 font-mono text-[11px] font-bold text-muted-foreground">
              {WEEKLY_TREND.reduce((s,d) => s + d.total, 0)} total · {WEEKLY_TREND.reduce((s,d) => s + d.closed, 0)} closed
            </p>
            <ResponsiveContainer width="100%" height={110}>
              <BarChart data={WEEKLY_TREND} barSize={14} barGap={2}>
                <XAxis dataKey="day" tick={{ fontSize:8, fill:"var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                <YAxis hide />
                <Tooltip contentStyle={{ background:"var(--popover)", border:"1px solid var(--border)", borderRadius:"12px", fontSize:10 }} cursor={{ fill:"var(--muted)", opacity:0.4 }} />
                <Bar dataKey="total" name="Reported" radius={[3,3,0,0]}>
                  {WEEKLY_TREND.map((_,i) => (
                    <Cell key={i} fill={i===4 ? "var(--accent)" : "color-mix(in oklch, var(--accent) 40%, var(--muted))"} />
                  ))}
                </Bar>
                <Bar dataKey="closed" name="Closed" radius={[3,3,0,0]} fill="oklch(0.65 0.22 145 / 0.6)" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* By Department */}
          <div className="rounded-2xl bg-card p-5">
            <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              By Department
            </p>
            <div className="space-y-2.5">
              {BY_DEPT.map(d => {
                const max = Math.max(...BY_DEPT.map(x => x.count));
                const pct = Math.round((d.count / max) * 100);
                return (
                  <div key={d.dept} className="flex items-center gap-3">
                    <p className="w-16 font-sans text-[10px] font-semibold text-foreground/70 shrink-0 truncate">{d.dept}</p>
                    <div className="flex-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.div className="h-full rounded-full"
                        initial={{ width:0 }} animate={{ width:`${pct}%` }}
                        transition={{ duration:0.7, ease:"easeOut" }}
                        style={{ background: pct === 100 ? "oklch(0.55 0.22 27)" : "color-mix(in oklch, var(--accent) 65%, var(--muted))" }} />
                    </div>
                    <span className="font-mono text-[10px] font-black w-4 text-right shrink-0" style={{ color: pct === 100 ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>{d.count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* By Severity */}
          <div className="rounded-2xl bg-card p-5">
            <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              Severity Breakdown
            </p>
            <div className="space-y-2">
              {(Object.entries(SEV) as [Severity, typeof SEV[Severity]][]).map(([k,m]) => {
                const cnt = incidents.filter(i => i.severity === k).length;
                const pct = incidents.length > 0 ? Math.round((cnt / incidents.length) * 100) : 0;
                return (
                  <div key={k} className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ background: m.color }} />
                    <p className="flex-1 font-sans text-[10.5px] font-semibold text-foreground/70">{m.label}</p>
                    <div className="w-20 h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.div className="h-full rounded-full"
                        initial={{ width:0 }} animate={{ width:`${pct}%` }}
                        transition={{ duration:0.8, ease:"easeOut" }}
                        style={{ background: m.color }} />
                    </div>
                    <span className="font-mono text-[10px] font-black w-4 text-right shrink-0" style={{ color: m.color }}>{cnt}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent closed */}
          <div className="rounded-2xl bg-card p-5">
            <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              Recently Closed
            </p>
            <div className="space-y-2.5">
              {incidents.filter(i => i.status === "closed").slice(0,3).map(i => (
                <button key={i.id} onClick={() => setDetail(i)}
                  className="flex w-full items-start gap-3 text-left transition-colors hover:bg-muted/40 rounded-xl p-2 -mx-2">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: SEV[i.severity].color }} />
                  <div className="min-w-0">
                    <p className="font-sans text-[11px] font-semibold text-foreground leading-snug truncate">{i.title}</p>
                    <p className="font-sans text-[9px] text-muted-foreground">{i.department} · {i.reportedAt.split(" ")[0]}</p>
                  </div>
                  <PiCheckCircle className="size-4 shrink-0 mt-0.5" style={{ color: "oklch(0.65 0.22 145)" }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Drawers ── */}
      <ReportDrawer open={reportOpen} onClose={() => setReportOpen(false)} onSubmit={handleNewIncident} />
      <DetailDrawer incident={detail} actions={actions} onClose={() => setDetail(null)} onStatusChange={handleStatusChange} />

      {menuId && (
        <div className="fixed inset-0 z-10" onClick={() => setMenuId(null)} />
      )}
    </div>
  );
}
