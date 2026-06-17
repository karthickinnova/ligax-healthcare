"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiClock, PiX, PiPlus, PiCheckCircle, PiCheck, PiMagnifyingGlass,
  PiCaretDown, PiUserPlus, PiPrinter, PiPhone, PiWarning, PiBell,
  PiArrowRight, PiIdentificationCard, PiBuildings, PiHourglass,
  PiCurrencyDollar, PiCalendar, PiMegaphone, PiArrowCounterClockwise,
  PiDoorOpen, PiUserCircle, PiClipboardText, PiStethoscope,
  PiArrowSquareOut, PiSpinner, PiQueue, PiTicket, PiSignOut,
  PiEnvelope, PiChartBar, PiStar,
} from "react-icons/pi";
import { PANEL_SPRING } from "@/lib/motion";
import { WalkInDrawer, type WalkInDoctor } from "@/components/patients/walk-in-drawer";

// ─── Types ────────────────────────────────────────────────────────────────────

type ApptStatus   = "scheduled" | "arrived" | "checked-in" | "waiting" | "consulting" | "billing" | "completed" | "no-show" | "cancelled";
type VisitType    = "New" | "Follow-up" | "Emergency" | "Referral" | "Procedure";
type PassStatus   = "active" | "expired" | "checked-out";
type BillStatus   = "pending" | "partial" | "paid" | "insurance";
type Shift        = "Morning" | "Afternoon" | "Night";

interface Appointment {
  id: string; token: number; time: string; patient: string; age: number;
  gender: "M" | "F"; mrn: string; healthId: string; mobile: string;
  doctor: string; specialty: string; room: string; visitType: VisitType;
  status: ApptStatus; waitMins?: number; checkedInAt?: string;
  consultStart?: string; notes?: string; insurance?: string;
}

interface DoctorStatus {
  name: string; specialty: string; room: string;
  status: "available" | "consulting" | "break" | "off";
  patientsLeft: number; avgMinutes: number; nextSlot?: string;
}

interface VisitorPass {
  id: string; visitorName: string; relation: string; mobile: string;
  patientName: string; ward: string; bed: string; issuedAt: string;
  validUntil: string; status: PassStatus; photo?: string;
}

interface BillingItem {
  id: string; patient: string; mrn: string; amount: number;
  paid: number; status: BillStatus; invoiceNo: string;
  waitMins: number; insurance?: string; items: number;
}

interface Announcement {
  id: string; title: string; body: string; type: "info" | "urgent" | "general";
  from: string; time: string; read: boolean;
}

interface CallbackItem {
  id: string; patient: string; mobile: string; reason: string;
  time: string; priority: "normal" | "urgent"; done: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const APPT_META: Record<ApptStatus, { label: string; color: string; bg: string; dot?: string }> = {
  scheduled:  { label: "Scheduled",  color: "oklch(0.55 0.00 0)",   bg: "oklch(0.55 0.00 0 / 0.08)"   },
  arrived:    { label: "Arrived",    color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.10)" },
  "checked-in":{ label:"Checked In", color: "oklch(0.65 0.22 145)", bg: "oklch(0.65 0.22 145 / 0.10)" },
  waiting:    { label: "Waiting",    color: "oklch(0.62 0.16 80)",  bg: "oklch(0.62 0.16 80 / 0.10)"  },
  consulting: { label: "Consulting", color: "var(--accent)",        bg: "color-mix(in oklch, var(--accent) 12%, var(--card))" },
  billing:    { label: "Billing",    color: "oklch(0.55 0.16 290)", bg: "oklch(0.55 0.16 290 / 0.10)" },
  completed:  { label: "Done",       color: "oklch(0.65 0.22 145)", bg: "oklch(0.65 0.22 145 / 0.08)" },
  "no-show":  { label: "No Show",    color: "oklch(0.55 0.22 27)",  bg: "oklch(0.55 0.22 27 / 0.10)"  },
  cancelled:  { label: "Cancelled",  color: "oklch(0.45 0.00 0)",   bg: "oklch(0.45 0.00 0 / 0.08)"   },
};

const DR_STATUS_COLOR = {
  available: "oklch(0.65 0.22 145)",
  consulting: "var(--accent)",
  break: "oklch(0.62 0.16 80)",
  off: "oklch(0.45 0.00 0)",
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const TODAY_APPTS: Appointment[] = [
  { id:"T001", token:1,  time:"08:30", patient:"Priya Nair",        age:45, gender:"F", mrn:"MRN-21001", healthId:"LX-2024-21001", mobile:"98765 43210", doctor:"Dr. Aryan Kapoor",    specialty:"Cardiology",      room:"OPD-102", visitType:"Follow-up",  status:"completed",  checkedInAt:"08:22", consultStart:"08:31", insurance:"Government" },
  { id:"T002", token:2,  time:"08:45", patient:"Rajan Mehta",       age:62, gender:"M", mrn:"MRN-21002", healthId:"LX-2024-21002", mobile:"98456 12300", doctor:"Dr. Kavya Reddy",    specialty:"Endocrinology",   room:"OPD-101", visitType:"Follow-up",  status:"completed",  checkedInAt:"08:39", consultStart:"08:47" },
  { id:"T003", token:3,  time:"09:00", patient:"Sunita Varma",      age:38, gender:"F", mrn:"MRN-21003", healthId:"LX-2024-21003", mobile:"94123 56789", doctor:"Dr. Priya Sharma",   specialty:"Obstetrics",      room:"OPD-104", visitType:"Follow-up",  status:"completed",  checkedInAt:"08:52" },
  { id:"T004", token:4,  time:"09:15", patient:"Mohammed Iqbal",    age:55, gender:"M", mrn:"MRN-21004", healthId:"LX-2024-21004", mobile:"98765 00001", doctor:"Dr. Ravi Menon",     specialty:"General Med.",    room:"OPD-105", visitType:"New",        status:"billing",    checkedInAt:"09:08", consultStart:"09:17", waitMins:8 },
  { id:"T005", token:5,  time:"09:30", patient:"Ananya Krishnan",   age:29, gender:"F", mrn:"MRN-21005", healthId:"LX-2024-21005", mobile:"97654 32100", doctor:"Dr. Aryan Kapoor",   specialty:"Cardiology",      room:"OPD-102", visitType:"New",        status:"consulting", checkedInAt:"09:22", consultStart:"09:33", waitMins:0 },
  { id:"T006", token:6,  time:"09:45", patient:"Vikas Sharma",      age:47, gender:"M", mrn:"MRN-21006", healthId:"LX-2024-21006", mobile:"91234 56789", doctor:"Dr. Suresh Pillai",  specialty:"Pulmonology",     room:"OPD-103", visitType:"Follow-up",  status:"consulting", checkedInAt:"09:40", consultStart:"09:48", waitMins:0 },
  { id:"T007", token:7,  time:"10:00", patient:"Elena Fernandez",   age:34, gender:"F", mrn:"MRN-21007", healthId:"LX-2024-21007", mobile:"96789 01234", doctor:"Dr. Lisa Hernandez", specialty:"Gynaecology",     room:"OPD-108", visitType:"New",        status:"waiting",    checkedInAt:"09:55", waitMins:18 },
  { id:"T008", token:8,  time:"10:15", patient:"Arun Tiwari",       age:60, gender:"M", mrn:"MRN-21008", healthId:"LX-2024-21008", mobile:"93456 78901", doctor:"Dr. Kavya Reddy",    specialty:"Endocrinology",   room:"OPD-101", visitType:"Follow-up",  status:"waiting",    checkedInAt:"10:10", waitMins:25 },
  { id:"T009", token:9,  time:"10:30", patient:"Fathima Begum",     age:41, gender:"F", mrn:"MRN-21009", healthId:"LX-2024-21009", mobile:"92345 67890", doctor:"Dr. Ravi Menon",     specialty:"General Med.",    room:"OPD-105", visitType:"Follow-up",  status:"waiting",    checkedInAt:"10:25", waitMins:14 },
  { id:"T010", token:10, time:"10:30", patient:"James Okonkwo",     age:52, gender:"M", mrn:"MRN-21010", healthId:"LX-2024-21010", mobile:"91122 33445", doctor:"Dr. Aryan Kapoor",   specialty:"Cardiology",      room:"OPD-102", visitType:"Referral",   status:"arrived",    waitMins:0 },
  { id:"T011", token:11, time:"10:45", patient:"Nalini Sundaram",   age:36, gender:"F", mrn:"MRN-21011", healthId:"LX-2024-21011", mobile:"98901 23456", doctor:"Dr. Samuel Okafor",  specialty:"Orthopaedics",    room:"OPD-107", visitType:"New",        status:"checked-in", checkedInAt:"10:40", waitMins:5 },
  { id:"T012", token:12, time:"11:00", patient:"Liu Wei",           age:49, gender:"M", mrn:"MRN-21012", healthId:"LX-2024-21012", mobile:"95678 90123", doctor:"Dr. Ravi Menon",     specialty:"General Med.",    room:"OPD-105", visitType:"Follow-up",  status:"checked-in", checkedInAt:"10:55", waitMins:8 },
  { id:"T013", token:13, time:"11:00", patient:"Deepa Menon",       age:53, gender:"F", mrn:"MRN-21013", healthId:"LX-2024-21013", mobile:"94567 89012", doctor:"Dr. Kavya Reddy",    specialty:"Endocrinology",   room:"OPD-101", visitType:"Follow-up",  status:"scheduled",  insurance:"Private" },
  { id:"T014", token:14, time:"11:15", patient:"Carlos Rivera",     age:58, gender:"M", mrn:"MRN-21014", healthId:"LX-2024-21014", mobile:"93456 78901", doctor:"Dr. Suresh Pillai",  specialty:"Pulmonology",     room:"OPD-103", visitType:"Follow-up",  status:"scheduled" },
  { id:"T015", token:15, time:"11:30", patient:"Maria Santos",      age:29, gender:"F", mrn:"MRN-21015", healthId:"LX-2024-21015", mobile:"92345 67890", doctor:"Dr. Lisa Hernandez", specialty:"Gynaecology",     room:"OPD-108", visitType:"Follow-up",  status:"scheduled" },
  { id:"T016", token:16, time:"11:45", patient:"Hiroshi Tanaka",    age:66, gender:"M", mrn:"MRN-21016", healthId:"LX-2024-21016", mobile:"97890 12345", doctor:"Dr. Aryan Kapoor",   specialty:"Cardiology",      room:"OPD-102", visitType:"Follow-up",  status:"no-show"   },
  { id:"T017", token:17, time:"12:00", patient:"Preethi Rao",       age:33, gender:"F", mrn:"MRN-21017", healthId:"LX-2024-21017", mobile:"96789 01234", doctor:"Dr. Kavya Reddy",    specialty:"Endocrinology",   room:"OPD-101", visitType:"New",        status:"scheduled" },
  { id:"T018", token:18, time:"14:00", patient:"Olusegun Adeyemi",  age:72, gender:"M", mrn:"MRN-21018", healthId:"LX-2024-21018", mobile:"95678 90123", doctor:"Dr. Ravi Menon",     specialty:"General Med.",    room:"OPD-105", visitType:"Referral",   status:"scheduled" },
  { id:"T019", token:19, time:"14:15", patient:"Nadia Petrov",      age:41, gender:"F", mrn:"MRN-21019", healthId:"LX-2024-21019", mobile:"94567 89012", doctor:"Dr. Samuel Okafor",  specialty:"Orthopaedics",    room:"OPD-107", visitType:"New",        status:"scheduled" },
  { id:"T020", token:20, time:"14:30", patient:"Sven Karlsson",     age:48, gender:"M", mrn:"MRN-21020", healthId:"LX-2024-21020", mobile:"91234 56789", doctor:"Dr. Suresh Pillai",  specialty:"Pulmonology",     room:"OPD-103", visitType:"Follow-up",  status:"scheduled" },
  { id:"T021", token:21, time:"15:00", patient:"Amara Diallo",      age:31, gender:"F", mrn:"MRN-21021", healthId:"LX-2024-21021", mobile:"90123 45678", doctor:"Dr. Lisa Hernandez", specialty:"Gynaecology",     room:"OPD-108", visitType:"New",        status:"cancelled",  notes:"Patient called to cancel" },
  { id:"T022", token:22, time:"15:30", patient:"David O'Brien",     age:55, gender:"M", mrn:"MRN-21022", healthId:"LX-2024-21022", mobile:"98012 34567", doctor:"Dr. Aryan Kapoor",   specialty:"Cardiology",      room:"OPD-102", visitType:"Follow-up",  status:"scheduled", insurance:"Corporate" },
  { id:"T023", token:23, time:"16:00", patient:"Yusuf Bello",       age:47, gender:"M", mrn:"MRN-21023", healthId:"LX-2024-21023", mobile:"97901 23456", doctor:"Dr. Ravi Menon",     specialty:"General Med.",    room:"OPD-105", visitType:"New",        status:"scheduled" },
  { id:"T024", token:24, time:"16:30", patient:"Kaveri Singh",      age:27, gender:"F", mrn:"MRN-21024", healthId:"LX-2024-21024", mobile:"96890 12345", doctor:"Dr. Priya Sharma",   specialty:"Obstetrics",      room:"OPD-104", visitType:"New",        status:"scheduled" },
  { id:"T025", token:25, time:"17:00", patient:"Eugene Park",       age:67, gender:"M", mrn:"MRN-21025", healthId:"LX-2024-21025", mobile:"95789 01234", doctor:"Dr. Kavya Reddy",    specialty:"Endocrinology",   room:"OPD-101", visitType:"Follow-up",  status:"scheduled" },
];

const DOCTORS: DoctorStatus[] = [
  { name:"Dr. Aryan Kapoor",    specialty:"Cardiology",     room:"OPD-102", status:"consulting", patientsLeft:4, avgMinutes:18 },
  { name:"Dr. Kavya Reddy",     specialty:"Endocrinology",  room:"OPD-101", status:"consulting", patientsLeft:6, avgMinutes:15 },
  { name:"Dr. Priya Sharma",    specialty:"Obstetrics",     room:"OPD-104", status:"available",  patientsLeft:3, avgMinutes:20, nextSlot:"11:30" },
  { name:"Dr. Ravi Menon",      specialty:"General Med.",   room:"OPD-105", status:"consulting", patientsLeft:5, avgMinutes:12 },
  { name:"Dr. Suresh Pillai",   specialty:"Pulmonology",    room:"OPD-103", status:"consulting", patientsLeft:3, avgMinutes:22 },
  { name:"Dr. Lisa Hernandez",  specialty:"Gynaecology",    room:"OPD-108", status:"break",      patientsLeft:4, avgMinutes:18, nextSlot:"11:15" },
  { name:"Dr. Samuel Okafor",   specialty:"Orthopaedics",   room:"OPD-107", status:"available",  patientsLeft:2, avgMinutes:25, nextSlot:"11:00" },
  { name:"Dr. Deepa Krishnan",  specialty:"Radiology",      room:"OPD-106", status:"off",        patientsLeft:0, avgMinutes:0 },
];

const VISITOR_PASSES: VisitorPass[] = [
  { id:"VP001", visitorName:"Ramesh Iyer",      relation:"Son",     mobile:"98765 43210", patientName:"Kamala Iyer",       ward:"GMA", bed:"GMA-05", issuedAt:"09:30", validUntil:"11:30", status:"active"     },
  { id:"VP002", visitorName:"Sunita Sharma",    relation:"Wife",    mobile:"97654 32100", patientName:"Arun Sharma",       ward:"ICU", bed:"ICU-03", issuedAt:"08:45", validUntil:"09:45", status:"expired"    },
  { id:"VP003", visitorName:"Preethi Pillai",   relation:"Daughter",mobile:"96543 21000", patientName:"George Pillai",     ward:"SUR", bed:"SUR-09", issuedAt:"10:00", validUntil:"12:00", status:"active"     },
  { id:"VP004", visitorName:"Mohammed Farouk",  relation:"Brother", mobile:"95432 10999", patientName:"Aisha Mohammed",   ward:"GMB", bed:"GMB-12", issuedAt:"10:15", validUntil:"12:15", status:"active"     },
  { id:"VP005", visitorName:"Claire Dupont",    relation:"Friend",  mobile:"94321 09888", patientName:"Jean Dupont",       ward:"CARD",bed:"CARD-07",issuedAt:"10:45", validUntil:"11:45", status:"checked-out"},
];

const BILLING_QUEUE: BillingItem[] = [
  { id:"B001", patient:"Mohammed Iqbal",  mrn:"MRN-21004", amount:2450, paid:0,    status:"pending",   invoiceNo:"INV-240501", waitMins:8,  insurance:"Government", items:4 },
  { id:"B002", patient:"Sanjay Gupta",    mrn:"MRN-21030", amount:1200, paid:600,  status:"partial",   invoiceNo:"INV-240502", waitMins:12, items:2 },
  { id:"B003", patient:"Emily Watson",    mrn:"MRN-21031", amount:5800, paid:5800, status:"insurance", invoiceNo:"INV-240503", waitMins:3,  insurance:"Private",    items:7 },
  { id:"B004", patient:"Kalyan Reddy",    mrn:"MRN-21032", amount:900,  paid:0,    status:"pending",   invoiceNo:"INV-240504", waitMins:18, items:1 },
  { id:"B005", patient:"Amelia Johnson",  mrn:"MRN-21033", amount:3200, paid:3200, status:"paid",      invoiceNo:"INV-240505", waitMins:0,  items:3 },
];

const ANNOUNCEMENTS: Announcement[] = [
  { id:"AN1", title:"Radiology System Maintenance",  body:"CT & MRI booking system will be offline 2–4 PM today for scheduled maintenance.", type:"urgent",  from:"IT Dept",        time:"08:00", read:false },
  { id:"AN2", title:"Visiting Hours Reminder",       body:"ICU visiting hours: 10–11 AM and 5–6 PM only. Please enforce strictly.",           type:"info",    from:"Nursing Head",   time:"09:15", read:false },
  { id:"AN3", title:"New Insurance Empanelment",     body:"Star Health Insurance has been added to our network effective today.",              type:"general", from:"Finance Dept",   time:"09:45", read:true  },
];

const CALLBACKS: CallbackItem[] = [
  { id:"CB1", patient:"Prakash Nair",    mobile:"97890 12345", reason:"Reschedule cardiology appointment",   time:"09:00", priority:"normal", done:false },
  { id:"CB2", patient:"Fatou Diop",      mobile:"96789 01234", reason:"Lab report clarification",             time:"09:30", priority:"urgent", done:false },
  { id:"CB3", patient:"Deepa Krishnan",  mobile:"95678 90123", reason:"Prescription refill query",            time:"10:00", priority:"normal", done:true  },
  { id:"CB4", patient:"Sven Karlsson",   mobile:"94567 89012", reason:"Insurance pre-auth follow-up",         time:"10:30", priority:"urgent", done:false },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function liveClock() {
  return new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function liveDate() {
  return new Date().toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}
function initials(name: string) {
  return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

// ─── Sub-Components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: ApptStatus }) {
  const m = APPT_META[status];
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 font-sans text-[9px] font-bold uppercase tracking-[0.06em]"
      style={{ color: m.color, background: m.bg }}>
      {m.label}
    </span>
  );
}

function KpiCard({ label, value, sub, color, pulse }: {
  label: string; value: string | number; sub?: string; color?: string; pulse?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-card px-5 py-4">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">{label}</p>
      <div className="flex items-baseline gap-2">
        <p className="font-mono text-[24px] font-black leading-none tracking-tight" style={{ color: color ?? "var(--foreground)" }}>
          {value}
        </p>
        {pulse && <span className="h-2 w-2 animate-pulse rounded-full" style={{ background: color ?? "var(--accent)" }} />}
      </div>
      {sub && <p className="font-sans text-[9.5px] text-muted-foreground">{sub}</p>}
    </div>
  );
}


// ─── Visitor Pass Drawer ───────────────────────────────────────────────────────

function VisitorPassDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState({ visitorName:"", relation:"", mobile:"", patientSearch:"", patientName:"", ward:"", bed:"", duration:"2" });
  const [submitted, setSubmitted] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm(p => ({ ...p, [k]: v }));

  const reset = () => {
    setForm({ visitorName:"", relation:"", mobile:"", patientSearch:"", patientName:"", ward:"", bed:"", duration:"2" });
    setSubmitted(false);
  };

  const passId = `VP${String(Math.floor(Math.random()*9000)+1000)}`;
  const now = new Date();
  const validUntil = new Date(now.getTime() + parseInt(form.duration) * 60 * 60 * 1000);
  const fmt = (d: Date) => d.toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" });

  const valid = form.visitorName.trim() && form.relation && form.mobile.trim() && form.patientName.trim();

  const content = (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }} transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col bg-card shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <div className="h-[3px]" style={{ background:"oklch(0.55 0.15 250)" }} />
            <div className="flex items-center justify-between border-b border-border/40 px-7 py-5">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">Front Desk · IPD Visitor</p>
                <h2 className="mt-0.5 font-display text-[20px] font-black leading-none tracking-[-0.03em]">Issue Visitor Pass</h2>
              </div>
              <button onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 hover:bg-muted transition-colors">
                <PiX className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-7 py-5 space-y-5">
              {!submitted ? (
                <>
                  <div>
                    <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Visitor Information</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <label className="mb-1 block font-sans text-[10px] font-bold text-foreground/60">Visitor Full Name <span style={{ color:"var(--accent)" }}>*</span></label>
                        <input value={form.visitorName} onChange={e => set("visitorName", e.target.value)} placeholder="Full name"
                          className="w-full rounded-xl border border-border/50 bg-background px-3.5 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/30 focus:outline-none transition-colors" />
                      </div>
                      <div>
                        <label className="mb-1 block font-sans text-[10px] font-bold text-foreground/60">Relation <span style={{ color:"var(--accent)" }}>*</span></label>
                        <select value={form.relation} onChange={e => set("relation", e.target.value)}
                          className="w-full appearance-none rounded-xl border border-border/50 bg-background px-3.5 py-2.5 font-sans text-[12px] focus:border-foreground/30 focus:outline-none transition-colors">
                          <option value="">Select…</option>
                          {["Spouse","Parent","Child","Sibling","Friend","Other"].map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block font-sans text-[10px] font-bold text-foreground/60">Mobile <span style={{ color:"var(--accent)" }}>*</span></label>
                        <input value={form.mobile} onChange={e => set("mobile", e.target.value)} placeholder="10-digit"
                          className="w-full rounded-xl border border-border/50 bg-background px-3.5 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/30 focus:outline-none transition-colors" />
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Patient Information</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <label className="mb-1 block font-sans text-[10px] font-bold text-foreground/60">Patient Name / MRN <span style={{ color:"var(--accent)" }}>*</span></label>
                        <input value={form.patientName} onChange={e => set("patientName", e.target.value)} placeholder="e.g. Kamala Iyer or MRN-11201"
                          className="w-full rounded-xl border border-border/50 bg-background px-3.5 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/30 focus:outline-none transition-colors" />
                      </div>
                      <div>
                        <label className="mb-1 block font-sans text-[10px] font-bold text-foreground/60">Ward</label>
                        <select value={form.ward} onChange={e => set("ward", e.target.value)}
                          className="w-full appearance-none rounded-xl border border-border/50 bg-background px-3.5 py-2.5 font-sans text-[12px] focus:border-foreground/30 focus:outline-none transition-colors">
                          <option value="">Select ward…</option>
                          {["ICU","GMA","GMB","SUR","MAT","PED","CARD"].map(w => <option key={w} value={w}>{w}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block font-sans text-[10px] font-bold text-foreground/60">Bed No.</label>
                        <input value={form.bed} onChange={e => set("bed", e.target.value)} placeholder="e.g. GMA-05"
                          className="w-full rounded-xl border border-border/50 bg-background px-3.5 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/30 focus:outline-none transition-colors" />
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Pass Duration</p>
                    <div className="flex gap-2">
                      {["1","2","4","8"].map(h => (
                        <button key={h} onClick={() => set("duration", h)}
                          className="flex-1 rounded-xl border-2 py-2 font-sans text-[11px] font-bold transition-all"
                          style={form.duration === h ? { borderColor:"oklch(0.55 0.15 250)", background:"oklch(0.55 0.15 250 / 0.10)", color:"oklch(0.55 0.15 250)" } : { borderColor:"var(--border)", color:"var(--muted-foreground)" }}>
                          {h}h
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 font-sans text-[10px] text-muted-foreground">Valid {fmt(now)} – {fmt(validUntil)}</p>
                  </div>
                </>
              ) : (
                <motion.div initial={{ opacity:0, scale:0.96 }} animate={{ opacity:1, scale:1 }}
                  className="flex flex-col items-center gap-5 py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full"
                    style={{ background:"oklch(0.55 0.15 250 / 0.12)", border:"2px solid oklch(0.55 0.15 250)" }}>
                    <PiIdentificationCard className="size-7" style={{ color:"oklch(0.55 0.15 250)" }} />
                  </div>
                  <div>
                    <p className="font-display text-[20px] font-black tracking-tight">Pass Issued</p>
                    <p className="font-mono text-[13px] font-bold mt-0.5" style={{ color:"oklch(0.55 0.15 250)" }}>{passId}</p>
                  </div>
                  <div className="w-full rounded-2xl border border-border/40 bg-muted/20 divide-y divide-border/25 text-left">
                    {[
                      { label:"Visitor",     value: form.visitorName },
                      { label:"Relation",    value: form.relation },
                      { label:"Patient",     value: form.patientName },
                      { label:"Ward / Bed",  value: `${form.ward || "—"} / ${form.bed || "—"}` },
                      { label:"Valid Until", value: fmt(validUntil) },
                    ].map(r => (
                      <div key={r.label} className="flex items-center justify-between px-5 py-2.5">
                        <span className="font-sans text-[10.5px] text-muted-foreground">{r.label}</span>
                        <span className="font-sans text-[11px] font-semibold text-right">{r.value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex w-full gap-3">
                    <button onClick={reset}
                      className="flex-1 rounded-full border border-border/60 py-2.5 font-sans text-[11.5px] font-semibold hover:bg-muted transition-colors">
                      New Pass
                    </button>
                    <button onClick={() => {}}
                      className="flex items-center gap-2 rounded-full border border-border/60 px-4 py-2.5 font-sans text-[11.5px] font-semibold hover:bg-muted">
                      <PiPrinter className="size-4" /> Print
                    </button>
                    <button onClick={onClose}
                      className="flex-1 rounded-full py-2.5 font-sans text-[11.5px] font-bold"
                      style={{ background:"oklch(0.55 0.15 250)", color:"#fff" }}>
                      Done
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
            {!submitted && (
              <div className="border-t border-border/40 px-7 py-4 flex gap-3">
                <button onClick={onClose} className="flex-1 rounded-full border border-border/60 py-2.5 font-sans text-[11.5px] font-semibold hover:bg-muted transition-colors">Cancel</button>
                <button onClick={() => setSubmitted(true)} disabled={!valid}
                  className="flex-1 rounded-full py-2.5 font-sans text-[11.5px] font-bold transition-all disabled:opacity-40"
                  style={{ background:"oklch(0.55 0.15 250)", color:"#fff" }}>
                  Issue Pass
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
  return typeof document !== "undefined" ? createPortal(content, document.body) : null;
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function FrontDeskPage() {
  const [clock, setClock] = useState(liveClock());
  const [appts, setAppts] = useState<Appointment[]>(TODAY_APPTS);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApptStatus | "all">("all");
  const [announcements, setAnnouncements] = useState(ANNOUNCEMENTS);
  const [callbacks, setCallbacks] = useState(CALLBACKS);
  const [currentShift] = useState<Shift>("Morning");
  const [currentToken, setCurrentToken] = useState(12);

  useEffect(() => {
    const t = setInterval(() => setClock(liveClock()), 1000);
    return () => clearInterval(t);
  }, []);

  const checkIn = useCallback((id: string) => {
    setAppts(prev => prev.map(a =>
      a.id === id ? { ...a, status: a.status === "scheduled" ? "arrived" : "checked-in", checkedInAt: liveClock().slice(0,5) } : a
    ));
  }, []);

  const callNext = useCallback(() => {
    setCurrentToken(t => t + 1);
  }, []);

  const markCallbackDone = (id: string) =>
    setCallbacks(prev => prev.map(c => c.id === id ? { ...c, done: true } : c));

  const markRead = (id: string) =>
    setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, read: true } : a));

  const filteredAppts = useMemo(() => {
    return appts.filter(a => {
      const matchStatus = statusFilter === "all" || a.status === statusFilter;
      const matchSearch = !search || [a.patient, a.mrn, a.doctor, a.specialty, a.visitType]
        .some(v => v.toLowerCase().includes(search.toLowerCase()));
      return matchStatus && matchSearch;
    });
  }, [appts, statusFilter, search]);

  const stats = useMemo(() => ({
    total:      appts.length,
    checkedIn:  appts.filter(a => ["checked-in","waiting","consulting","billing","completed"].includes(a.status)).length,
    waiting:    appts.filter(a => a.status === "waiting").length,
    consulting: appts.filter(a => a.status === "consulting").length,
    billing:    appts.filter(a => a.status === "billing").length,
    completed:  appts.filter(a => a.status === "completed").length,
    noShow:     appts.filter(a => a.status === "no-show").length,
    walkins:    appts.filter(a => a.visitType === "Emergency").length + 1,
  }), [appts]);

  const unreadCount = announcements.filter(a => !a.read).length;
  const pendingCbs = callbacks.filter(c => !c.done).length;

  const FILTER_TABS: { key: ApptStatus | "all"; label: string }[] = [
    { key:"all",        label:`All (${appts.length})` },
    { key:"scheduled",  label:"Scheduled" },
    { key:"arrived",    label:"Arrived" },
    { key:"checked-in", label:"Checked In" },
    { key:"waiting",    label:"Waiting" },
    { key:"consulting", label:"Consulting" },
    { key:"billing",    label:"Billing" },
    { key:"completed",  label:"Done" },
    { key:"no-show",    label:"No-show" },
  ];

  const BILL_STATUS_META: Record<BillStatus, { label:string; color:string }> = {
    pending:   { label:"Pending",   color:"oklch(0.55 0.22 27)"  },
    partial:   { label:"Partial",   color:"oklch(0.62 0.16 80)"  },
    paid:      { label:"Paid",      color:"oklch(0.65 0.22 145)" },
    insurance: { label:"Insurance", color:"oklch(0.55 0.15 250)" },
  };

  return (
    <div className="flex flex-col gap-5 p-5 pb-10">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/55">
            Front Desk Management
          </p>
          <h1 className="mt-0.5 font-display text-[26px] font-black leading-none tracking-[-0.03em] text-foreground">
            Reception &amp; Check-in
          </h1>
          <div className="mt-2 flex items-center gap-3">
            <span className="font-mono text-[13px] font-bold" style={{ color:"var(--accent)" }}>{clock}</span>
            <span className="text-foreground/30">·</span>
            <span className="font-sans text-[11px] text-muted-foreground">{liveDate()}</span>
            <span className="text-foreground/30">·</span>
            <span className="rounded-full px-2.5 py-0.5 font-sans text-[9px] font-bold uppercase"
              style={{ background:"color-mix(in oklch, var(--accent) 12%, var(--card))", color:"var(--accent)" }}>
              {currentShift} Shift
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {unreadCount > 0 && (
            <div className="relative">
              <button className="flex h-9 w-9 items-center justify-center rounded-full border border-border/50 hover:bg-muted transition-colors">
                <PiBell className="size-4" />
              </button>
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full font-mono text-[9px] font-black"
                style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>{unreadCount}</span>
            </div>
          )}
          <button onClick={() => setPassOpen(true)}
            className="flex items-center gap-2 rounded-full border border-border/60 px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiIdentificationCard className="size-4" /> Visitor Pass
          </button>
          <button onClick={() => setWalkInOpen(true)}
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110"
            style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
            <PiUserPlus className="size-4" /> Walk-in
          </button>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-8 gap-3">
        <KpiCard label="Total Today"    value={stats.total}     color="var(--foreground)" />
        <KpiCard label="Checked In"     value={stats.checkedIn} color="oklch(0.65 0.22 145)" pulse />
        <KpiCard label="Waiting"        value={stats.waiting}   color="oklch(0.62 0.16 80)" />
        <KpiCard label="Consulting"     value={stats.consulting} color="var(--accent)" pulse />
        <KpiCard label="In Billing"     value={stats.billing}   color="oklch(0.55 0.16 290)" />
        <KpiCard label="Completed"      value={stats.completed} color="oklch(0.55 0.00 0)" />
        <KpiCard label="No-shows"       value={stats.noShow}    color="oklch(0.55 0.22 27)" />
        <KpiCard label="Walk-ins"       value={stats.walkins}   color="oklch(0.55 0.15 250)" />
      </div>

      {/* ── Main Grid ── */}
      <div className="grid grid-cols-12 gap-5">

        {/* ── Left Column ── */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-5">

          {/* Token Board */}
          <div className="overflow-hidden rounded-2xl bg-card">
            <div className="border-b border-border/40 px-5 py-4">
              <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Token Counter</p>
              <p className="mt-0.5 font-display text-[16px] font-black leading-none tracking-tight">Now Serving</p>
            </div>
            <div className="flex flex-col items-center gap-3 px-5 py-6">
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl"
                style={{ background:"color-mix(in oklch, var(--accent) 12%, var(--card))", border:"3px solid var(--accent)" }}>
                <p className="font-mono text-[48px] font-black leading-none" style={{ color:"var(--accent)" }}>{currentToken}</p>
              </div>
              <p className="font-sans text-[11px] text-muted-foreground">
                {appts.find(a => a.token === currentToken)?.patient ?? "—"}
              </p>
              <div className="grid grid-cols-3 gap-2 w-full text-center">
                <div className="rounded-xl bg-muted/60 py-2.5">
                  <p className="font-mono text-[16px] font-black">{currentToken - 1}</p>
                  <p className="font-sans text-[8.5px] text-muted-foreground">Previous</p>
                </div>
                <div className="rounded-xl py-2.5" style={{ background:"color-mix(in oklch, var(--accent) 10%, var(--card))" }}>
                  <p className="font-mono text-[16px] font-black" style={{ color:"var(--accent)" }}>{currentToken}</p>
                  <p className="font-sans text-[8.5px]" style={{ color:"var(--accent)" }}>Current</p>
                </div>
                <div className="rounded-xl bg-muted/60 py-2.5">
                  <p className="font-mono text-[16px] font-black">{currentToken + 1}</p>
                  <p className="font-sans text-[8.5px] text-muted-foreground">Next</p>
                </div>
              </div>
              <button onClick={callNext}
                className="flex w-full items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110"
                style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
                <PiArrowRight className="size-4" /> Call Next Token
              </button>
              <button className="flex w-full items-center justify-center gap-2 rounded-full border border-border/60 py-2 font-sans text-[11px] font-semibold hover:bg-muted transition-colors">
                <PiPrinter className="size-3.5" /> Print Token Slip
              </button>
            </div>
          </div>

          {/* Billing Queue */}
          <div className="overflow-hidden rounded-2xl bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Billing Queue</p>
                <p className="mt-0.5 font-display text-[15px] font-black leading-none tracking-tight">Payments</p>
              </div>
              <span className="font-mono text-[11px] font-bold" style={{ color:"oklch(0.55 0.16 290)" }}>
                {BILLING_QUEUE.filter(b => b.status !== "paid").length} pending
              </span>
            </div>
            <div className="divide-y divide-border/25">
              {BILLING_QUEUE.map(b => (
                <div key={b.id} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/40 transition-colors">
                  <div className="min-w-0 flex-1">
                    <p className="font-sans text-[12px] font-bold truncate">{b.patient}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-[9.5px] text-muted-foreground">{b.invoiceNo}</span>
                      <span className="font-sans text-[8.5px] rounded-full px-1.5 py-0.5"
                        style={{ background:`color-mix(in oklch, ${BILL_STATUS_META[b.status].color} 12%, var(--muted))`, color:BILL_STATUS_META[b.status].color }}>
                        {BILL_STATUS_META[b.status].label}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-[12px] font-bold">₹{b.amount.toLocaleString()}</p>
                    {b.waitMins > 0 && (
                      <p className="font-sans text-[9px] text-muted-foreground">{b.waitMins}m wait</p>
                    )}
                  </div>
                  <button className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border/50 hover:bg-muted transition-colors">
                    <PiArrowRight className="size-3.5 text-muted-foreground" />
                  </button>
                </div>
              ))}
            </div>
            <div className="border-t border-border/30 px-5 py-3 flex items-center justify-between">
              <span className="font-sans text-[10px] text-muted-foreground">Today's Collection</span>
              <span className="font-mono text-[13px] font-black" style={{ color:"oklch(0.65 0.22 145)" }}>
                ₹{BILLING_QUEUE.reduce((s, b) => s + b.paid, 0).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Visitor Passes */}
          <div className="overflow-hidden rounded-2xl bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Visitor Passes</p>
                <p className="mt-0.5 font-display text-[15px] font-black leading-none tracking-tight">Active</p>
              </div>
              <button onClick={() => setPassOpen(true)}
                className="flex items-center gap-1.5 rounded-full border border-border/50 px-3 py-1.5 font-sans text-[10px] font-semibold hover:bg-muted transition-colors">
                <PiPlus className="size-3" /> Issue
              </button>
            </div>
            <div className="divide-y divide-border/25">
              {VISITOR_PASSES.map(v => {
                const statusColor = v.status === "active" ? "oklch(0.65 0.22 145)" : v.status === "expired" ? "oklch(0.55 0.22 27)" : "oklch(0.45 0.00 0)";
                return (
                  <div key={v.id} className="flex items-start justify-between gap-3 px-5 py-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-black"
                        style={{ background:"color-mix(in oklch, oklch(0.55 0.15 250) 12%, var(--muted))", color:"oklch(0.55 0.15 250)" }}>
                        {initials(v.visitorName)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-sans text-[11.5px] font-bold truncate">{v.visitorName}</p>
                        <p className="font-sans text-[9.5px] text-muted-foreground truncate">→ {v.patientName} · {v.ward}/{v.bed}</p>
                        <p className="font-mono text-[8.5px] text-muted-foreground/60">Until {v.validUntil}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full px-2 py-0.5 font-sans text-[8px] font-bold uppercase"
                      style={{ background:`color-mix(in oklch, ${statusColor} 12%, var(--card))`, color:statusColor }}>
                      {v.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Center Column — Appointments ── */}
        <div className="col-span-12 lg:col-span-6 flex flex-col gap-4">
          <div className="flex flex-col overflow-hidden rounded-2xl bg-card">
            {/* Table Header */}
            <div className="flex items-center justify-between border-b border-border/40 px-6 py-4">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Today's Schedule</p>
                <p className="mt-0.5 font-display text-[16px] font-black leading-none tracking-tight">Appointments</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-background px-3 py-1.5 focus-within:border-foreground/30 transition-colors">
                  <PiMagnifyingGlass className="size-3.5 text-muted-foreground shrink-0" />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="Patient, MRN, doctor…"
                    className="w-36 bg-transparent font-sans text-[11px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none" />
                  {search && <button onClick={() => setSearch("")}><PiX className="size-3 text-muted-foreground" /></button>}
                </div>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-1 overflow-x-auto border-b border-border/30 px-4 py-2.5">
              {FILTER_TABS.map(t => (
                <button key={t.key} onClick={() => setStatusFilter(t.key)}
                  className="shrink-0 rounded-full px-3 py-1.5 font-sans text-[10px] font-semibold transition-all whitespace-nowrap"
                  style={statusFilter === t.key ? { background:"var(--foreground)", color:"var(--background)" } : { color:"var(--muted-foreground)" }}>
                  {t.label}
                </button>
              ))}
            </div>

            {/* Table */}
            <div className="flex-1 overflow-y-auto" style={{ maxHeight:"600px" }}>
              <table className="w-full">
                <thead className="sticky top-0 z-10 bg-card border-b border-border/30">
                  <tr>
                    {["#","Time","Patient","Doctor","Type","Status","Action"].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.14em] text-foreground/40">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {filteredAppts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center font-sans text-[12px] text-muted-foreground/50 italic">
                        No appointments match the current filter
                      </td>
                    </tr>
                  ) : filteredAppts.map(a => (
                    <tr key={a.id} className="transition-colors hover:bg-muted/40 group">
                      <td className="px-4 py-3">
                        <span className="font-mono text-[11px] font-bold text-muted-foreground">{a.token}</span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-[11px] font-bold">{a.time}</p>
                        {a.checkedInAt && (
                          <p className="font-mono text-[9px] text-muted-foreground/60">In {a.checkedInAt}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-[8px] font-black"
                            style={{ background:"color-mix(in oklch, var(--accent) 10%, var(--muted))", color:"var(--accent)" }}>
                            {initials(a.patient)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-sans text-[11.5px] font-bold truncate max-w-[120px]">{a.patient}</p>
                            <p className="font-mono text-[8.5px] text-muted-foreground">{a.mrn}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-sans text-[11px] font-semibold truncate max-w-[100px]">{a.doctor.replace("Dr. ","")}</p>
                        <p className="font-sans text-[9px] text-muted-foreground">{a.room}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-sans text-[9.5px]">{a.visitType}</span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={a.status} />
                        {a.waitMins !== undefined && a.waitMins > 0 && (
                          <p className="mt-0.5 font-mono text-[8.5px]" style={{ color:"oklch(0.62 0.16 80)" }}>{a.waitMins}m</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {(a.status === "scheduled" || a.status === "arrived") && (
                            <button onClick={() => checkIn(a.id)}
                              className="flex items-center gap-1 rounded-full border border-border/50 px-2.5 py-1 font-sans text-[9.5px] font-semibold hover:bg-muted transition-colors">
                              <PiCheck className="size-3" />
                              {a.status === "scheduled" ? "Arrive" : "Check In"}
                            </button>
                          )}
                          {a.status === "billing" && (
                            <button className="flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[9.5px] font-bold"
                              style={{ background:"oklch(0.55 0.16 290 / 0.12)", color:"oklch(0.55 0.16 290)" }}>
                              <PiCurrencyDollar className="size-3" /> Bill
                            </button>
                          )}
                          <button className="flex h-6 w-6 items-center justify-center rounded-full border border-border/40 hover:bg-muted transition-colors">
                            <PiArrowSquareOut className="size-3 text-muted-foreground" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border/30 px-6 py-3 flex items-center justify-between">
              <p className="font-sans text-[10px] text-muted-foreground">{filteredAppts.length} of {appts.length} appointments</p>
              <button className="flex items-center gap-1.5 rounded-full border border-border/50 px-3 py-1.5 font-sans text-[10px] font-semibold hover:bg-muted transition-colors">
                <PiPrinter className="size-3" /> Print Schedule
              </button>
            </div>
          </div>
        </div>

        {/* ── Right Column ── */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-5">

          {/* Doctor OPD Status */}
          <div className="overflow-hidden rounded-2xl bg-card">
            <div className="border-b border-border/40 px-5 py-4">
              <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">OPD Rooms</p>
              <p className="mt-0.5 font-display text-[15px] font-black leading-none tracking-tight">Doctor Availability</p>
            </div>
            <div className="divide-y divide-border/20">
              {DOCTORS.map(d => {
                const c = DR_STATUS_COLOR[d.status];
                return (
                  <div key={d.name} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/40 transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="h-2 w-2 rounded-full shrink-0 animate-pulse" style={{ background: c, animationPlayState: d.status === "off" ? "paused" : "running" }} />
                      <div className="min-w-0">
                        <p className="font-sans text-[11.5px] font-bold truncate">{d.name.replace("Dr. ","Dr.")}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-[9px] text-muted-foreground">{d.room}</span>
                          <span className="font-sans text-[9px] text-muted-foreground/60">{d.specialty}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-sans text-[9px] font-bold uppercase rounded-full px-2 py-0.5"
                        style={{ background:`color-mix(in oklch, ${c} 12%, var(--card))`, color: c }}>
                        {d.status === "consulting" ? "In Session" : d.status.charAt(0).toUpperCase() + d.status.slice(1)}
                      </span>
                      {d.status !== "off" && d.patientsLeft > 0 && (
                        <p className="font-sans text-[9px] text-muted-foreground mt-0.5">{d.patientsLeft} left · ~{d.patientsLeft * d.avgMinutes}m</p>
                      )}
                      {d.nextSlot && (
                        <p className="font-mono text-[9px] mt-0.5" style={{ color: c }}>Next: {d.nextSlot}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Announcements */}
          <div className="overflow-hidden rounded-2xl bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Internal</p>
                <p className="mt-0.5 font-display text-[15px] font-black leading-none tracking-tight">Announcements</p>
              </div>
              {unreadCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-black"
                  style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>{unreadCount}</span>
              )}
            </div>
            <div className="divide-y divide-border/20">
              {announcements.map(a => {
                const typeColor = a.type === "urgent" ? "oklch(0.55 0.22 27)" : a.type === "info" ? "oklch(0.55 0.15 250)" : "oklch(0.55 0.00 0)";
                return (
                  <div key={a.id}
                    className={`flex gap-3 px-5 py-3.5 transition-colors hover:bg-muted/40 cursor-pointer ${a.read ? "opacity-60" : ""}`}
                    onClick={() => markRead(a.id)}>
                    <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full" style={{ background: a.read ? "transparent" : typeColor, border: a.read ? `1.5px solid ${typeColor}` : "none" }} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-sans text-[11.5px] font-bold leading-snug">{a.title}</p>
                        <span className="shrink-0 font-mono text-[9px] text-muted-foreground">{a.time}</span>
                      </div>
                      <p className="mt-0.5 font-sans text-[10px] text-muted-foreground leading-snug line-clamp-2">{a.body}</p>
                      <p className="mt-1 font-sans text-[9px] text-muted-foreground/50">— {a.from}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Callback Tracker */}
          <div className="overflow-hidden rounded-2xl bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Follow-up</p>
                <p className="mt-0.5 font-display text-[15px] font-black leading-none tracking-tight">Callbacks</p>
              </div>
              {pendingCbs > 0 && (
                <span className="font-sans text-[10px] font-bold" style={{ color:"oklch(0.55 0.22 27)" }}>{pendingCbs} pending</span>
              )}
            </div>
            <div className="divide-y divide-border/20">
              {callbacks.map(c => (
                <div key={c.id} className={`flex items-start justify-between gap-3 px-5 py-3 transition-all ${c.done ? "opacity-40" : ""}`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-sans text-[11.5px] font-bold">{c.patient}</p>
                      {c.priority === "urgent" && !c.done && (
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background:"oklch(0.55 0.22 27)" }} />
                      )}
                    </div>
                    <p className="font-sans text-[10px] text-muted-foreground leading-snug">{c.reason}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <PiPhone className="size-3 text-muted-foreground/50" />
                      <span className="font-mono text-[9.5px] text-muted-foreground/60">{c.mobile}</span>
                    </div>
                  </div>
                  {!c.done ? (
                    <button onClick={() => markCallbackDone(c.id)}
                      className="shrink-0 flex items-center gap-1 rounded-full border border-border/50 px-2.5 py-1 font-sans text-[9.5px] font-semibold hover:bg-muted transition-colors">
                      <PiCheck className="size-3" /> Done
                    </button>
                  ) : (
                    <PiCheckCircle className="size-5 shrink-0" style={{ color:"oklch(0.65 0.22 145)" }} />
                  )}
                </div>
              ))}
            </div>
            <div className="border-t border-border/30 px-5 py-3">
              <button className="flex w-full items-center justify-center gap-1.5 rounded-full border border-border/50 py-2 font-sans text-[10.5px] font-semibold hover:bg-muted transition-colors">
                <PiPlus className="size-3.5" /> Add Callback
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* ── Drawers ── */}
      <WalkInDrawer
        open={walkInOpen}
        onClose={() => setWalkInOpen(false)}
        onSubmit={() => {}}
        doctors={DOCTORS as WalkInDoctor[]}
        source="Front Desk"
      />
      <VisitorPassDrawer open={passOpen} onClose={() => setPassOpen(false)} />
    </div>
  );
}
