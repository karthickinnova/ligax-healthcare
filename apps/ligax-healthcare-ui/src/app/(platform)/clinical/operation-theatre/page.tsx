"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell,
  LineChart, Line,
} from "recharts";
import {
  PiScissors, PiCalendarPlus, PiBell, PiX, PiCheck, PiCheckCircle,
  PiClock, PiUser, PiUsers, PiStethoscope, PiWarningCircle,
  PiCaretLeft, PiArrowRight, PiMagnifyingGlass,
  PiDotsThreeVertical, PiArrowCounterClockwise,
  PiPrinter, PiListChecks, PiPlusCircle, PiCircle,
} from "react-icons/pi";
import { PANEL_SPRING, POP_SPRING, SPRING_HOVER } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type OTStatus = "available" | "occupied" | "cleaning" | "maintenance" | "reserved";
type SurgeryStatus = "scheduled" | "pre-op" | "in-progress" | "post-op" | "completed" | "cancelled" | "delayed";
type SurgeryPriority = "elective" | "urgent" | "emergency";
type RecoveryStatus = "stable" | "monitoring" | "critical" | "discharged";

interface OTRoom {
  id: string; name: string; type: "general" | "cardiac" | "neuro" | "ortho" | "laparoscopy" | "hybrid";
  status: OTStatus; floor: string;
  currentSurgeryId?: string;
  nextSurgeryTime?: string;
  cleanReadyAt?: string;
}

interface Surgeon {
  id: string; name: string; specialty: string; avatar: string;
  status: "available" | "in-or" | "scrubbing" | "off";
}

interface Surgery {
  id: string; scheduledDate: string; scheduledTime: string;
  estimatedDuration: number; // minutes
  actualStart?: string; actualEnd?: string;
  otId: string; status: SurgeryStatus; priority: SurgeryPriority;
  // Patient
  patientName: string; age: number; gender: "M" | "F";
  mrn: string; healthId: string; bloodGroup: string;
  diagnosis: string; procedure: string; procedureCode: string;
  // Team
  primarySurgeon: string; assistantSurgeon?: string;
  anesthesiologist: string; anesthesiaType: "GA" | "Spinal" | "Epidural" | "Local" | "Regional";
  scrubNurse: string; circulatingNurse: string;
  // Checklist
  consentSigned: boolean; bloodAvailable: boolean; npoConfirmed: boolean;
  markingDone: boolean; timeoutDone: boolean;
  // Notes
  notes?: string; postOpNotes?: string;
  // Recovery
  recoveryStatus?: RecoveryStatus; recoveryBed?: string;
}

// ─── Status Meta ──────────────────────────────────────────────────────────────

const OT_STATUS: Record<OTStatus, { label: string; color: string; bg: string }> = {
  available:   { label: "Available",   color: "oklch(0.65 0.22 145)", bg: "oklch(0.65 0.22 145 / 0.12)" },
  occupied:    { label: "In Progress", color: "var(--accent)",        bg: "color-mix(in oklch, var(--accent) 12%, var(--card))" },
  cleaning:    { label: "Cleaning",    color: "oklch(0.62 0.16 80)",  bg: "oklch(0.62 0.16 80 / 0.12)"  },
  maintenance: { label: "Maintenance", color: "oklch(0.55 0.22 27)",  bg: "oklch(0.55 0.22 27 / 0.12)"  },
  reserved:    { label: "Reserved",    color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.12)" },
};

const SURGERY_STATUS: Record<SurgeryStatus, { label: string; color: string; bg: string }> = {
  scheduled:    { label: "Scheduled",    color: "oklch(0.55 0.00 0)",   bg: "oklch(0.55 0.00 0 / 0.08)"   },
  "pre-op":     { label: "Pre-Op",       color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.12)" },
  "in-progress":{ label: "In Progress",  color: "var(--accent)",        bg: "color-mix(in oklch, var(--accent) 12%, var(--card))" },
  "post-op":    { label: "Post-Op",      color: "oklch(0.62 0.16 290)", bg: "oklch(0.62 0.16 290 / 0.12)" },
  completed:    { label: "Completed",    color: "oklch(0.65 0.22 145)", bg: "oklch(0.65 0.22 145 / 0.08)" },
  cancelled:    { label: "Cancelled",    color: "oklch(0.45 0.00 0)",   bg: "oklch(0.45 0.00 0 / 0.08)"   },
  delayed:      { label: "Delayed",      color: "oklch(0.62 0.16 38)",  bg: "oklch(0.62 0.16 38 / 0.12)"  },
};

const PRIORITY_META: Record<SurgeryPriority, { label: string; color: string }> = {
  elective:  { label: "Elective",  color: "oklch(0.65 0.22 145)" },
  urgent:    { label: "Urgent",    color: "oklch(0.62 0.16 38)"  },
  emergency: { label: "Emergency", color: "oklch(0.55 0.22 27)"  },
};

const OT_TYPE_META: Record<OTRoom["type"], { label: string; color: string }> = {
  general:     { label: "General",     color: "oklch(0.55 0.00 0)"   },
  cardiac:     { label: "Cardiac",     color: "oklch(0.55 0.22 27)"  },
  neuro:       { label: "Neuro",       color: "oklch(0.55 0.15 250)" },
  ortho:       { label: "Ortho",       color: "oklch(0.62 0.16 80)"  },
  laparoscopy: { label: "Laparoscopy", color: "oklch(0.65 0.22 145)" },
  hybrid:      { label: "Hybrid",      color: "var(--accent)"        },
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const OT_ROOMS: OTRoom[] = [
  { id:"OT1", name:"OT-1",   type:"general",     status:"occupied",    floor:"2nd", currentSurgeryId:"S001" },
  { id:"OT2", name:"OT-2",   type:"cardiac",     status:"occupied",    floor:"2nd", currentSurgeryId:"S002" },
  { id:"OT3", name:"OT-3",   type:"laparoscopy", status:"occupied",    floor:"2nd", currentSurgeryId:"S003" },
  { id:"OT4", name:"OT-4",   type:"ortho",       status:"cleaning",    floor:"3rd", cleanReadyAt:"10:45" },
  { id:"OT5", name:"OT-5",   type:"general",     status:"available",   floor:"3rd", nextSurgeryTime:"11:30" },
  { id:"OT6", name:"OT-6",   type:"neuro",       status:"reserved",    floor:"3rd", nextSurgeryTime:"13:00" },
  { id:"OT7", name:"OT-7",   type:"hybrid",      status:"available",   floor:"4th", nextSurgeryTime:"14:00" },
  { id:"OT8", name:"OT-8",   type:"general",     status:"maintenance", floor:"4th" },
];

const SURGEONS: Surgeon[] = [
  { id:"SR1", name:"Dr. Vikram Nair",      specialty:"Cardiothoracic",   avatar:"VN", status:"in-or"    },
  { id:"SR2", name:"Dr. Aisha Patel",      specialty:"General Surgery",  avatar:"AP", status:"in-or"    },
  { id:"SR3", name:"Dr. James Lin",        specialty:"Laparoscopy",      avatar:"JL", status:"in-or"    },
  { id:"SR4", name:"Dr. Priya Raghavan",   specialty:"Orthopaedics",     avatar:"PR", status:"scrubbing" },
  { id:"SR5", name:"Dr. Mohamed Hassan",   specialty:"Neurosurgery",     avatar:"MH", status:"available" },
  { id:"SR6", name:"Dr. Sofia Martins",    specialty:"Plastic Surgery",  avatar:"SM", status:"available" },
  { id:"SR7", name:"Dr. Kwame Asante",     specialty:"Urology",          avatar:"KA", status:"available" },
  { id:"SR8", name:"Dr. Elena Sokolova",   specialty:"Gynaecology",      avatar:"ES", status:"off"       },
];

const SURGERIES: Surgery[] = [
  {
    id:"S001", scheduledDate:"2026-05-21", scheduledTime:"07:30", estimatedDuration:180,
    actualStart:"07:35", otId:"OT1", status:"in-progress", priority:"elective",
    patientName:"Ramesh Kumar",   age:58, gender:"M", mrn:"MRN-OT001", healthId:"LX-2024-OT001", bloodGroup:"B+",
    diagnosis:"Coronary Artery Disease", procedure:"CABG (Coronary Artery Bypass Grafting)", procedureCode:"33533",
    primarySurgeon:"Dr. Vikram Nair", anesthesiologist:"Dr. Suresh Anand", anesthesiaType:"GA",
    scrubNurse:"Nurse Kavitha R.", circulatingNurse:"Nurse Preethi M.",
    consentSigned:true, bloodAvailable:true, npoConfirmed:true, markingDone:true, timeoutDone:true,
    notes:"High-risk cardiac patient. Double-check bypass circuit priming.",
  },
  {
    id:"S002", scheduledDate:"2026-05-21", scheduledTime:"08:00", estimatedDuration:120,
    actualStart:"08:05", otId:"OT2", status:"in-progress", priority:"urgent",
    patientName:"Fatima Al-Rashid", age:44, gender:"F", mrn:"MRN-OT002", healthId:"LX-2024-OT002", bloodGroup:"O+",
    diagnosis:"Appendicitis", procedure:"Laparoscopic Appendectomy", procedureCode:"44950",
    primarySurgeon:"Dr. Aisha Patel", anesthesiologist:"Dr. Rajan Menon", anesthesiaType:"GA",
    scrubNurse:"Nurse Deepa S.", circulatingNurse:"Nurse Sunita T.",
    consentSigned:true, bloodAvailable:true, npoConfirmed:true, markingDone:true, timeoutDone:true,
  },
  {
    id:"S003", scheduledDate:"2026-05-21", scheduledTime:"08:30", estimatedDuration:90,
    actualStart:"08:38", otId:"OT3", status:"in-progress", priority:"elective",
    patientName:"Sanjay Mehta",  age:52, gender:"M", mrn:"MRN-OT003", healthId:"LX-2024-OT003", bloodGroup:"A-",
    diagnosis:"Cholelithiasis", procedure:"Laparoscopic Cholecystectomy", procedureCode:"47562",
    primarySurgeon:"Dr. James Lin", anesthesiologist:"Dr. Priya Subramaniam", anesthesiaType:"GA",
    scrubNurse:"Nurse Anu K.", circulatingNurse:"Nurse Divya R.",
    consentSigned:true, bloodAvailable:false, npoConfirmed:true, markingDone:true, timeoutDone:true,
  },
  {
    id:"S004", scheduledDate:"2026-05-21", scheduledTime:"09:00", estimatedDuration:150,
    otId:"OT4", status:"post-op", priority:"elective",
    actualStart:"09:05", actualEnd:"11:20",
    patientName:"Nalini Srinivas", age:65, gender:"F", mrn:"MRN-OT004", healthId:"LX-2024-OT004", bloodGroup:"AB+",
    diagnosis:"Hip Osteoarthritis", procedure:"Total Hip Replacement (THR)", procedureCode:"27130",
    primarySurgeon:"Dr. Priya Raghavan", anesthesiologist:"Dr. Suresh Anand", anesthesiaType:"Spinal",
    scrubNurse:"Nurse Lalitha P.", circulatingNurse:"Nurse Meena G.",
    consentSigned:true, bloodAvailable:true, npoConfirmed:true, markingDone:true, timeoutDone:true,
    postOpNotes:"Procedure uneventful. Patient transferred to Recovery Bay 3.",
    recoveryStatus:"stable", recoveryBed:"RB-3",
  },
  {
    id:"S005", scheduledDate:"2026-05-21", scheduledTime:"11:30", estimatedDuration:240,
    otId:"OT5", status:"pre-op", priority:"elective",
    patientName:"David Okonkwo",  age:47, gender:"M", mrn:"MRN-OT005", healthId:"LX-2024-OT005", bloodGroup:"O-",
    diagnosis:"Brain Tumor (Meningioma)", procedure:"Craniotomy + Tumor Excision", procedureCode:"61510",
    primarySurgeon:"Dr. Mohamed Hassan", anesthesiologist:"Dr. Rajan Menon", anesthesiaType:"GA",
    scrubNurse:"Nurse Sheela V.", circulatingNurse:"Nurse Bhavna A.",
    consentSigned:true, bloodAvailable:true, npoConfirmed:true, markingDone:false, timeoutDone:false,
    notes:"Neuro-monitoring required throughout. ICU bed pre-booked.",
  },
  {
    id:"S006", scheduledDate:"2026-05-21", scheduledTime:"13:00", estimatedDuration:120,
    otId:"OT6", status:"scheduled", priority:"elective",
    patientName:"Priya Goswami",  age:34, gender:"F", mrn:"MRN-OT006", healthId:"LX-2024-OT006", bloodGroup:"B-",
    diagnosis:"Uterine Fibroids", procedure:"Laparoscopic Myomectomy", procedureCode:"58545",
    primarySurgeon:"Dr. Sofia Martins", anesthesiologist:"Dr. Priya Subramaniam", anesthesiaType:"GA",
    scrubNurse:"Nurse Rekha D.", circulatingNurse:"Nurse Anitha S.",
    consentSigned:true, bloodAvailable:true, npoConfirmed:true, markingDone:true, timeoutDone:false,
  },
  {
    id:"S007", scheduledDate:"2026-05-21", scheduledTime:"14:00", estimatedDuration:90,
    otId:"OT7", status:"scheduled", priority:"urgent",
    patientName:"Liu Wei",        age:39, gender:"M", mrn:"MRN-OT007", healthId:"LX-2024-OT007", bloodGroup:"A+",
    diagnosis:"Renal Calculi", procedure:"PCNL (Percutaneous Nephrolithotomy)", procedureCode:"50080",
    primarySurgeon:"Dr. Kwame Asante", anesthesiologist:"Dr. Suresh Anand", anesthesiaType:"Spinal",
    scrubNurse:"Nurse Padma K.", circulatingNurse:"Nurse Jaya L.",
    consentSigned:true, bloodAvailable:true, npoConfirmed:false, markingDone:false, timeoutDone:false,
  },
  {
    id:"S008", scheduledDate:"2026-05-21", scheduledTime:"09:15", estimatedDuration:60,
    otId:"OT4", status:"completed", priority:"elective",
    actualStart:"09:20", actualEnd:"10:28",
    patientName:"Amira Hassan",   age:29, gender:"F", mrn:"MRN-OT008", healthId:"LX-2024-OT008", bloodGroup:"O+",
    diagnosis:"Carpal Tunnel Syndrome", procedure:"Carpal Tunnel Release", procedureCode:"64721",
    primarySurgeon:"Dr. Priya Raghavan", anesthesiologist:"Dr. Rajan Menon", anesthesiaType:"Regional",
    scrubNurse:"Nurse Kavitha R.", circulatingNurse:"Nurse Sunita T.",
    consentSigned:true, bloodAvailable:false, npoConfirmed:true, markingDone:true, timeoutDone:true,
    postOpNotes:"Procedure successful. Discharged to Day Surgery ward.",
    recoveryStatus:"discharged", recoveryBed:"DS-7",
  },
  {
    id:"S009", scheduledDate:"2026-05-21", scheduledTime:"16:30", estimatedDuration:180,
    otId:"OT1", status:"scheduled", priority:"emergency",
    patientName:"Ravi Tiwari",    age:63, gender:"M", mrn:"MRN-OT009", healthId:"LX-2024-OT009", bloodGroup:"AB-",
    diagnosis:"Ruptured Aortic Aneurysm", procedure:"Emergency Aortic Repair", procedureCode:"34802",
    primarySurgeon:"Dr. Vikram Nair", anesthesiologist:"Dr. Suresh Anand", anesthesiaType:"GA",
    scrubNurse:"Nurse Deepa S.", circulatingNurse:"Nurse Preethi M.",
    consentSigned:false, bloodAvailable:true, npoConfirmed:false, markingDone:false, timeoutDone:false,
    notes:"EMERGENCY — Pre-op to be completed on table.",
  },
];

// ─── Analytics data ───────────────────────────────────────────────────────────

const WEEKLY_OT = [
  { day:"Mon", surgeries:12, cancelled:1 },
  { day:"Tue", surgeries:14, cancelled:2 },
  { day:"Wed", surgeries:11, cancelled:0 },
  { day:"Thu", surgeries:9,  cancelled:1 },
  { day:"Fri", surgeries:15, cancelled:2 },
  { day:"Sat", surgeries:6,  cancelled:0 },
  { day:"Sun", surgeries:3,  cancelled:0 },
];

const OT_UTILIZATION = OT_ROOMS.map(r => ({
  name: r.name,
  util: r.status === "occupied" ? 100 : r.status === "cleaning" ? 60 : r.status === "reserved" ? 40 : r.status === "maintenance" ? 0 : 20,
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

function liveClock() {
  return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function initials(name: string) {
  return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

function elapsedMins(startTime: string): number {
  const [h, m] = startTime.split(":").map(Number);
  const now = new Date();
  return (now.getHours() - h) * 60 + (now.getMinutes() - m);
}

function formatDuration(mins: number): string {
  const h = Math.floor(Math.abs(mins) / 60);
  const m = Math.abs(mins) % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: SurgeryStatus }) {
  const m = SURGERY_STATUS[status];
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 font-sans text-[9px] font-bold uppercase tracking-[0.06em]"
      style={{ color: m.color, background: m.bg }}>
      {m.label}
    </span>
  );
}

function ChecklistDot({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[8px]`}
        style={done
          ? { background: "oklch(0.65 0.22 145 / 0.15)", color: "oklch(0.65 0.22 145)" }
          : { background: "oklch(0.55 0.22 27 / 0.12)", color: "oklch(0.55 0.22 27)" }}>
        {done ? <PiCheck className="size-2.5" /> : <PiX className="size-2.5" />}
      </span>
      <span className="font-sans text-[9.5px]" style={{ color: done ? "var(--foreground)" : "oklch(0.55 0.22 27)" }}>
        {label}
      </span>
    </div>
  );
}

function KpiCard({ label, value, sub, color, pulse }: {
  label: string; value: string | number; sub?: string; color?: string; pulse?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-card px-5 py-4">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">{label}</p>
      <div className="flex items-baseline gap-2">
        <p className="font-mono text-[26px] font-black leading-none tracking-tight"
          style={{ color: color ?? "var(--foreground)" }}>
          {value}
        </p>
        {pulse && <span className="h-2 w-2 animate-pulse rounded-full" style={{ background: color ?? "var(--accent)" }} />}
      </div>
      {sub && <p className="font-sans text-[9.5px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

// ─── Surgery Detail Drawer ────────────────────────────────────────────────────

function SurgeryDetailDrawer({
  surgery, onClose, onAction,
}: { surgery: Surgery | null; onClose: () => void; onAction: (id: string, act: string) => void }) {
  useEffect(() => {
    if (surgery) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [surgery]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const otRoom = surgery ? OT_ROOMS.find(r => r.id === surgery.otId) : null;
  const elapsed = surgery?.actualStart ? elapsedMins(surgery.actualStart) : 0;
  const remaining = surgery ? surgery.estimatedDuration - elapsed : 0;

  const content = (
    <AnimatePresence>
      {surgery && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            onClick={onClose} />
          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col bg-card shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <div className="h-[3px]" style={{ background: surgery.priority === "emergency" ? "oklch(0.55 0.22 27)" : "var(--accent)" }} />

            <div className="flex items-start justify-between border-b border-border/40 px-7 py-5">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">
                  {otRoom?.name} · {surgery.scheduledTime}
                </p>
                <h2 className="mt-0.5 font-display text-[20px] font-black leading-none tracking-[-0.03em] text-foreground">
                  {surgery.patientName}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={surgery.status} />
                  <span className="rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold uppercase"
                    style={{ background: `color-mix(in oklch, ${PRIORITY_META[surgery.priority].color} 12%, var(--card))`, color: PRIORITY_META[surgery.priority].color }}>
                    {PRIORITY_META[surgery.priority].label}
                  </span>
                </div>
              </div>
              <button onClick={onClose} aria-label="Close"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/50 hover:bg-muted transition-colors">
                <PiX className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-7 py-5 space-y-5">

              {/* Live timer for in-progress */}
              {surgery.status === "in-progress" && surgery.actualStart && (
                <div className="rounded-2xl border px-5 py-4"
                  style={{ borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 6%, var(--card))" }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/40">Elapsed</p>
                      <p className="font-mono text-[22px] font-black leading-none" style={{ color: "var(--accent)" }}>
                        {formatDuration(elapsed)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/40">Remaining (Est.)</p>
                      <p className="font-mono text-[22px] font-black leading-none"
                        style={{ color: remaining < 0 ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>
                        {remaining < 0 ? "+" : ""}{formatDuration(remaining)}
                      </p>
                    </div>
                    <div>
                      <div className="h-12 w-12 rounded-full border-4 flex items-center justify-center"
                        style={{ borderColor: "var(--accent)", borderTopColor: "transparent" }}
                        role="status" aria-label="Surgery in progress">
                        <PiScissors className="size-4" style={{ color: "var(--accent)" }} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <motion.div className="h-full rounded-full"
                      style={{ background: remaining < 0 ? "oklch(0.55 0.22 27)" : "var(--accent)" }}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (elapsed / surgery.estimatedDuration) * 100)}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }} />
                  </div>
                  <p className="mt-1.5 font-sans text-[8.5px] text-muted-foreground">
                    Started {surgery.actualStart} · Est. {surgery.estimatedDuration}min total
                  </p>
                </div>
              )}

              {/* Patient */}
              <div>
                <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Patient</p>
                <div className="flex items-center gap-4 rounded-2xl border border-border/40 bg-muted/20 px-5 py-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-[14px] font-black"
                    style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--muted))", color: "var(--accent)" }}>
                    {initials(surgery.patientName)}
                  </div>
                  <div className="flex-1">
                    <p className="font-sans text-[14px] font-bold text-foreground">{surgery.patientName}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[10px] text-muted-foreground">
                      <span>{surgery.age}y · {surgery.gender === "M" ? "Male" : "Female"}</span>
                      <span className="h-3 w-px bg-border" />
                      <span>{surgery.mrn}</span>
                      <span className="h-3 w-px bg-border" />
                      <span className="font-bold" style={{ color: "oklch(0.55 0.22 27)" }}>
                        {surgery.bloodGroup}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Procedure */}
              <div>
                <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Procedure</p>
                <div className="rounded-2xl border border-border/40 divide-y divide-border/30">
                  {[
                    { label: "Diagnosis",       value: surgery.diagnosis       },
                    { label: "Procedure",        value: surgery.procedure       },
                    { label: "CPT Code",         value: surgery.procedureCode   },
                    { label: "OT Room",          value: `${otRoom?.name} (${otRoom?.type})` },
                    { label: "Anesthesia",       value: surgery.anesthesiaType  },
                    { label: "Est. Duration",    value: `${surgery.estimatedDuration} min` },
                    ...(surgery.actualStart  ? [{ label: "Started",    value: surgery.actualStart  }] : []),
                    ...(surgery.actualEnd    ? [{ label: "Ended",      value: surgery.actualEnd    }] : []),
                    ...(surgery.recoveryBed  ? [{ label: "Recovery",   value: surgery.recoveryBed  }] : []),
                  ].map(r => (
                    <div key={r.label} className="flex items-center justify-between px-5 py-2.5">
                      <span className="font-sans text-[10.5px] text-muted-foreground">{r.label}</span>
                      <span className="font-sans text-[11px] font-semibold text-foreground">{r.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Surgical Team */}
              <div>
                <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Surgical Team</p>
                <div className="space-y-2">
                  {[
                    { role: "Primary Surgeon",     name: surgery.primarySurgeon      },
                    ...(surgery.assistantSurgeon ? [{ role: "Asst. Surgeon", name: surgery.assistantSurgeon }] : []),
                    { role: "Anesthesiologist",    name: surgery.anesthesiologist     },
                    { role: "Scrub Nurse",         name: surgery.scrubNurse           },
                    { role: "Circulating Nurse",   name: surgery.circulatingNurse     },
                  ].map(m => (
                    <div key={m.role} className="flex items-center gap-3 rounded-xl border border-border/40 px-3 py-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[8px] font-black"
                        style={{ background: "color-mix(in oklch, var(--accent) 10%, var(--muted))", color: "var(--accent)" }}>
                        {initials(m.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-sans text-[11.5px] font-semibold text-foreground">{m.name}</p>
                        <p className="font-sans text-[9px] text-muted-foreground">{m.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Checklist */}
              <div>
                <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                  WHO Safety Checklist
                </p>
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-border/40 p-4">
                  <ChecklistDot done={surgery.consentSigned}   label="Consent Signed"    />
                  <ChecklistDot done={surgery.bloodAvailable}  label="Blood Available"   />
                  <ChecklistDot done={surgery.npoConfirmed}    label="NPO Confirmed"     />
                  <ChecklistDot done={surgery.markingDone}     label="Site Marking Done" />
                  <ChecklistDot done={surgery.timeoutDone}     label="Team Timeout Done" />
                  <ChecklistDot done={surgery.consentSigned && surgery.npoConfirmed && surgery.markingDone} label="Pre-Op Complete" />
                </div>
              </div>

              {/* Notes */}
              {(surgery.notes || surgery.postOpNotes) && (
                <div>
                  <p className="mb-2 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Notes</p>
                  {surgery.notes && (
                    <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-3 mb-2">
                      <p className="font-sans text-[9.5px] font-bold uppercase tracking-wide text-foreground/40 mb-1">Pre-Op</p>
                      <p className="font-sans text-[12px] text-muted-foreground">{surgery.notes}</p>
                    </div>
                  )}
                  {surgery.postOpNotes && (
                    <div className="rounded-xl border border-border/40 px-4 py-3"
                      style={{ borderColor: "oklch(0.65 0.22 145 / 0.4)", background: "oklch(0.65 0.22 145 / 0.05)" }}>
                      <p className="font-sans text-[9.5px] font-bold uppercase tracking-wide mb-1" style={{ color: "oklch(0.65 0.22 145)" }}>Post-Op</p>
                      <p className="font-sans text-[12px] text-muted-foreground">{surgery.postOpNotes}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              {!["completed", "cancelled"].includes(surgery.status) && (
                <div>
                  <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Quick Actions</p>
                  <div className="grid grid-cols-2 gap-2">
                    {surgery.status === "pre-op" && (
                      <button onClick={() => { onAction(surgery.id, "start"); onClose(); }}
                        className="col-span-2 flex items-center justify-center gap-2 rounded-full py-3 font-sans text-[12px] font-bold transition-all hover:brightness-110"
                        style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                        <PiScissors className="size-3.5" /> Start Procedure
                      </button>
                    )}
                    {surgery.status === "in-progress" && (
                      <button onClick={() => { onAction(surgery.id, "complete"); onClose(); }}
                        className="col-span-2 flex items-center justify-center gap-2 rounded-full py-3 font-sans text-[12px] font-bold transition-all hover:brightness-110"
                        style={{ background: "oklch(0.65 0.22 145)", color: "white" }}>
                        <PiCheckCircle className="size-3.5" /> Mark Procedure Complete
                      </button>
                    )}
                    {surgery.status === "scheduled" && (
                      <button onClick={() => { onAction(surgery.id, "preop"); onClose(); }}
                        className="col-span-2 flex items-center justify-center gap-2 rounded-full py-3 font-sans text-[12px] font-bold transition-all hover:brightness-110"
                        style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                        <PiListChecks className="size-3.5" /> Move to Pre-Op
                      </button>
                    )}
                    <button onClick={() => { onAction(surgery.id, "delay"); onClose(); }}
                      className="flex items-center justify-center gap-2 rounded-full border border-border/60 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted">
                      <PiClock className="size-3.5" /> Mark Delayed
                    </button>
                    <button onClick={() => { onAction(surgery.id, "cancel"); onClose(); }}
                      className="flex items-center justify-center gap-2 rounded-full border py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted"
                      style={{ borderColor: "oklch(0.55 0.22 27 / 0.3)", color: "oklch(0.55 0.22 27)" }}>
                      <PiX className="size-3.5" /> Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  if (typeof window === "undefined") return null;
  return createPortal(content, document.body);
}

// ─── Schedule Surgery Drawer ──────────────────────────────────────────────────

function ScheduleDrawer({ open, onClose, onSubmit }: {
  open: boolean; onClose: () => void; onSubmit: () => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState({
    patientName:"", age:"", gender:"" as "M" | "F" | "",
    mrn:"", healthId:"", bloodGroup:"",
    procedure:"", diagnosis:"", duration:"90",
    otId:"", surgeonId:"", anesthesiologist:"",
    anesthesiaType:"GA" as Surgery["anesthesiaType"],
    date:"2026-05-21", time:"08:00",
    priority:"elective" as SurgeryPriority,
    notes:"",
  });

  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (open) { setStep(1); document.body.style.overflow = "hidden"; }
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const ANESTHESIA_TYPES: Surgery["anesthesiaType"][] = ["GA", "Spinal", "Epidural", "Local", "Regional"];
  const BLOOD_GROUPS = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];
  const DURATIONS = ["30","60","90","120","150","180","210","240","300","360"];
  const TIMES = ["07:00","07:30","08:00","08:30","09:00","09:30","10:00","10:30","11:00","11:30","12:00","12:30","13:00","13:30","14:00","14:30","15:00","15:30","16:00","16:30","17:00"];

  const step1Valid = form.patientName.trim() && form.age && form.gender && form.bloodGroup;
  const step2Valid = form.procedure.trim() && form.diagnosis.trim() && form.priority;
  const step3Valid = form.otId && form.surgeonId && form.date && form.time;

  const content = (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col bg-card shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <div className="h-[3px]" style={{ background: "var(--accent)" }} />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/40 px-8 py-5">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">
                  Operation Theatre · {step === 1 ? "Patient" : step === 2 ? "Procedure" : "Schedule & Team"}
                </p>
                <h2 className="mt-0.5 font-display text-[22px] font-black leading-none tracking-[-0.03em] text-foreground">
                  Schedule Surgery
                </h2>
              </div>
              <div className="flex items-center gap-3">
                {([1,2,3] as const).map(s => (
                  <div key={s} className="flex items-center gap-1.5">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full font-sans text-[10px] font-black transition-all"
                      style={step >= s
                        ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                        : { background: "var(--muted)", color: "var(--muted-foreground)" }}>
                      {step > s ? <PiCheck className="size-3" /> : s}
                    </div>
                    {s < 3 && <div className="h-px w-3 bg-border" />}
                  </div>
                ))}
                <button onClick={onClose} aria-label="Close"
                  className="ml-2 flex h-8 w-8 items-center justify-center rounded-full border border-border/50 hover:bg-muted transition-colors">
                  <PiX className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-8 py-6">
              <AnimatePresence mode="wait">
                {/* Step 1: Patient */}
                {step === 1 && (
                  <motion.div key="s1" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.18 }}
                    className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Full Name *</label>
                        <input value={form.patientName} onChange={e => set("patientName", e.target.value)}
                          placeholder="Patient full name"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Age *</label>
                        <input type="number" min={0} max={120} value={form.age} onChange={e => set("age", e.target.value)}
                          placeholder="e.g. 42"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Gender *</label>
                        <div className="flex gap-2">
                          {(["M","F"] as const).map(g => (
                            <button key={g} onClick={() => set("gender", g)}
                              className="flex-1 rounded-xl border py-2.5 font-sans text-[12px] font-bold transition-all"
                              style={form.gender === g
                                ? { background: "var(--accent)", color: "var(--accent-foreground)", borderColor: "var(--accent)" }
                                : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                              {g === "M" ? "Male" : "Female"}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Health ID</label>
                        <input value={form.healthId} onChange={e => set("healthId", e.target.value)}
                          placeholder="LX-2024-XXXXX"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">MRN</label>
                        <input value={form.mrn} onChange={e => set("mrn", e.target.value)}
                          placeholder="Leave blank to auto-generate"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                      <div className="col-span-2">
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Blood Group *</label>
                        <div className="grid grid-cols-4 gap-2">
                          {BLOOD_GROUPS.map(bg => (
                            <button key={bg} onClick={() => set("bloodGroup", bg)}
                              className="rounded-xl border py-2 font-mono text-[12px] font-black transition-all"
                              style={form.bloodGroup === bg
                                ? { background: "oklch(0.55 0.22 27 / 0.15)", borderColor: "oklch(0.55 0.22 27)", color: "oklch(0.55 0.22 27)" }
                                : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                              {bg}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Step 2: Procedure */}
                {step === 2 && (
                  <motion.div key="s2" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.18 }}
                    className="space-y-5">
                    <div>
                      <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Diagnosis *</label>
                      <input value={form.diagnosis} onChange={e => set("diagnosis", e.target.value)}
                        placeholder="Primary diagnosis"
                        className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Procedure / Surgery *</label>
                      <input value={form.procedure} onChange={e => set("procedure", e.target.value)}
                        placeholder="e.g. Laparoscopic Appendectomy"
                        className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                    </div>
                    <div className="grid grid-cols-2 gap-5">
                      <div>
                        <label className="mb-3 block font-sans text-[10.5px] font-bold text-foreground/70">Priority *</label>
                        <div className="space-y-2">
                          {(["elective","urgent","emergency"] as SurgeryPriority[]).map(p => (
                            <button key={p} onClick={() => set("priority", p)}
                              className="flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-all"
                              style={form.priority === p
                                ? { borderColor: PRIORITY_META[p].color, background: `color-mix(in oklch, ${PRIORITY_META[p].color} 8%, var(--card))` }
                                : { borderColor: "var(--border)" }}>
                              <span className="h-2.5 w-2.5 rounded-full" style={{ background: PRIORITY_META[p].color }} />
                              <span className="font-sans text-[12px] font-bold capitalize"
                                style={{ color: form.priority === p ? PRIORITY_META[p].color : "var(--foreground)" }}>
                                {PRIORITY_META[p].label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="mb-3 block font-sans text-[10.5px] font-bold text-foreground/70">Anesthesia Type</label>
                        <div className="space-y-1.5">
                          {ANESTHESIA_TYPES.map(at => (
                            <button key={at} onClick={() => set("anesthesiaType", at)}
                              className="flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all"
                              style={form.anesthesiaType === at
                                ? { borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 8%, var(--card))" }
                                : { borderColor: "var(--border)" }}>
                              <span className="font-sans text-[11.5px] font-bold"
                                style={{ color: form.anesthesiaType === at ? "var(--accent)" : "var(--foreground)" }}>
                                {at}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="mb-2 block font-sans text-[10.5px] font-bold text-foreground/70">
                        Estimated Duration (min)
                      </label>
                      <div className="grid grid-cols-5 gap-2">
                        {DURATIONS.map(d => (
                          <button key={d} onClick={() => set("duration", d)}
                            className="rounded-xl border py-2 font-mono text-[11px] font-bold transition-all"
                            style={form.duration === d
                              ? { background: "var(--accent)", color: "var(--accent-foreground)", borderColor: "var(--accent)" }
                              : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                            {d}m
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Pre-Op Notes</label>
                      <textarea value={form.notes} onChange={e => set("notes", e.target.value)}
                        placeholder="Special instructions, allergies, implants…" rows={3}
                        className="w-full rounded-xl border border-border/50 bg-background px-4 py-3 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors resize-none" />
                    </div>
                  </motion.div>
                )}

                {/* Step 3: Schedule & Team */}
                {step === 3 && (
                  <motion.div key="s3" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.18 }}
                    className="space-y-6">
                    {/* Date + Time */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Date *</label>
                        <input type="date" value={form.date} onChange={e => set("date", e.target.value)}
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Time Slot *</label>
                        <div className="grid grid-cols-3 gap-1.5 max-h-[110px] overflow-y-auto rounded-xl border border-border/50 bg-background p-2">
                          {TIMES.map(t => (
                            <button key={t} onClick={() => set("time", t)}
                              className="rounded-lg py-1.5 font-mono text-[10px] font-bold transition-all"
                              style={form.time === t
                                ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                                : { color: "var(--muted-foreground)" }}>
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    {/* OT Room */}
                    <div>
                      <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                        OT Room * <span className="font-normal text-muted-foreground/40 normal-case text-[9px]">(available rooms only)</span>
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {OT_ROOMS.filter(r => r.status === "available" || r.status === "reserved").map(r => {
                          const tm = OT_TYPE_META[r.type];
                          const sel = form.otId === r.id;
                          return (
                            <button key={r.id} onClick={() => set("otId", r.id)}
                              className="flex flex-col gap-1.5 rounded-xl border p-3 text-left transition-all"
                              style={sel
                                ? { borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 8%, var(--card))" }
                                : { borderColor: "var(--border)" }}>
                              <div className="flex items-center justify-between">
                                <span className="font-display text-[14px] font-black" style={{ color: sel ? "var(--accent)" : "var(--foreground)" }}>
                                  {r.name}
                                </span>
                                <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold uppercase"
                                  style={{ background: `color-mix(in oklch, ${tm.color} 12%, var(--card))`, color: tm.color }}>
                                  {tm.label}
                                </span>
                              </div>
                              <p className="font-sans text-[9.5px] text-muted-foreground">{r.floor} floor</p>
                              {r.nextSurgeryTime && (
                                <p className="font-sans text-[9px] text-muted-foreground/60">Next booked: {r.nextSurgeryTime}</p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {/* Surgeon */}
                    <div>
                      <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                        Primary Surgeon *
                      </p>
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {SURGEONS.filter(s => s.status !== "off").map(s => {
                          const sel = form.surgeonId === s.id;
                          const statusColor = s.status === "available" ? "oklch(0.65 0.22 145)" : s.status === "in-or" ? "var(--accent)" : "oklch(0.62 0.16 80)";
                          return (
                            <button key={s.id} onClick={() => set("surgeonId", s.id)}
                              className="flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all"
                              style={sel
                                ? { borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 8%, var(--card))" }
                                : { borderColor: "var(--border)" }}>
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-black"
                                style={{ background: `color-mix(in oklch, ${statusColor} 18%, var(--muted))`, color: statusColor }}>
                                {s.avatar}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-sans text-[11.5px] font-bold text-foreground">{s.name}</p>
                                <p className="font-sans text-[9.5px] text-muted-foreground">{s.specialty}</p>
                              </div>
                              <span className="font-sans text-[9px] font-bold capitalize"
                                style={{ color: statusColor }}>
                                {s.status === "in-or" ? "In OR" : s.status}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="border-t border-border/40 px-8 py-4">
              <div className="flex gap-3">
                {step > 1 && (
                  <button onClick={() => setStep(s => (s - 1) as 1 | 2 | 3)}
                    className="flex items-center gap-2 rounded-full border border-border/60 px-5 py-2.5 font-sans text-[12px] font-semibold transition-colors hover:bg-muted">
                    <PiCaretLeft className="size-3.5" /> Back
                  </button>
                )}
                {step < 3 ? (
                  <button
                    onClick={() => setStep(s => (s + 1) as 1 | 2 | 3)}
                    disabled={step === 1 ? !step1Valid : !step2Valid}
                    className="flex-1 flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[13px] font-bold transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                    Continue <PiArrowRight className="size-4" />
                  </button>
                ) : (
                  <button onClick={onSubmit} disabled={!step3Valid}
                    className="flex-1 flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[13px] font-bold transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                    <PiCalendarPlus className="size-4" /> Schedule Surgery
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  if (typeof window === "undefined") return null;
  return createPortal(content, document.body);
}

// ─── Filter tabs ──────────────────────────────────────────────────────────────

type FilterTab = "all" | SurgeryStatus;
const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "all",          label: "All"         },
  { key: "in-progress",  label: "In Progress" },
  { key: "pre-op",       label: "Pre-Op"      },
  { key: "scheduled",    label: "Scheduled"   },
  { key: "post-op",      label: "Post-Op"     },
  { key: "completed",    label: "Completed"   },
  { key: "delayed",      label: "Delayed"     },
  { key: "cancelled",    label: "Cancelled"   },
];

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OperationTheatrePage() {
  const [clock, setClock]           = useState(liveClock());
  const [surgeries, setSurgeries]   = useState<Surgery[]>(SURGERIES);
  const [filterTab, setFilterTab]   = useState<FilterTab>("all");
  const [search, setSearch]         = useState("");
  const [detailSurgery, setDetail]  = useState<Surgery | null>(null);
  const [scheduleOpen, setSchedule] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setClock(liveClock()), 1000);
    return () => clearInterval(t);
  }, []);

  const handleAction = useCallback((id: string, act: string) => {
    setSurgeries(prev => prev.map(s => {
      if (s.id !== id) return s;
      const now = new Date().toTimeString().slice(0, 5);
      if (act === "preop")    return { ...s, status: "pre-op"      as SurgeryStatus };
      if (act === "start")    return { ...s, status: "in-progress" as SurgeryStatus, actualStart: now };
      if (act === "complete") return { ...s, status: "post-op"     as SurgeryStatus, actualEnd: now };
      if (act === "finish")   return { ...s, status: "completed"   as SurgeryStatus };
      if (act === "delay")    return { ...s, status: "delayed"     as SurgeryStatus };
      if (act === "cancel")   return { ...s, status: "cancelled"   as SurgeryStatus };
      return s;
    }));
  }, []);

  const kpis = useMemo(() => {
    const total      = surgeries.length;
    const active     = surgeries.filter(s => s.status === "in-progress").length;
    const preop      = surgeries.filter(s => s.status === "pre-op").length;
    const scheduled  = surgeries.filter(s => s.status === "scheduled").length;
    const completed  = surgeries.filter(s => s.status === "completed" || s.status === "post-op").length;
    const cancelled  = surgeries.filter(s => s.status === "cancelled").length;
    const emergency  = surgeries.filter(s => s.priority === "emergency").length;
    const availOTs   = OT_ROOMS.filter(r => r.status === "available").length;
    return { total, active, preop, scheduled, completed, cancelled, emergency, availOTs };
  }, [surgeries]);

  const filtered = useMemo(() => surgeries
    .filter(s => filterTab === "all" || s.status === filterTab)
    .filter(s => !search.trim() || [s.patientName, s.mrn, s.procedure, s.primarySurgeon]
      .some(v => v.toLowerCase().includes(search.toLowerCase())))
    .sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime)),
    [surgeries, filterTab, search]);

  const tabCounts = useMemo(() => {
    const c: Record<string, number> = { all: surgeries.length };
    surgeries.forEach(s => { c[s.status] = (c[s.status] ?? 0) + 1; });
    return c;
  }, [surgeries]);

  const activeSurgeries = surgeries.filter(s => s.status === "in-progress");
  const recoverySurgeries = surgeries.filter(s => s.status === "post-op");

  return (
    <div className="flex flex-col gap-5 px-6 py-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Dashboard › Clinical
          </p>
          <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
            Operation Theatre
          </h1>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
            {kpis.emergency > 0 && (
              <>
                <span className="h-3 w-px bg-border/60" />
                <span className="flex items-center gap-1.5 font-sans text-[10.5px] font-bold animate-pulse"
                  style={{ color: "oklch(0.55 0.22 27)" }}>
                  <PiWarningCircle className="size-3.5" /> {kpis.emergency} Emergency
                </span>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button aria-label="Alerts"
            className="relative flex h-8 w-8 items-center justify-center rounded-full border border-border/50 hover:bg-muted transition-colors">
            <PiBell className="size-4" />
          </button>
          <button onClick={() => setSchedule(true)}
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
            style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
            <PiCalendarPlus className="size-3.5" /> Schedule Surgery
          </button>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-4 gap-3 lg:grid-cols-8">
          <KpiCard label="Total Today"  value={kpis.total}     sub="procedures"       />
          <KpiCard label="In OR"        value={kpis.active}    sub="active now"       color="var(--accent)" pulse={kpis.active > 0} />
          <KpiCard label="Pre-Op"       value={kpis.preop}     sub="preparing"        color="oklch(0.55 0.15 250)" />
          <KpiCard label="Scheduled"    value={kpis.scheduled} sub="upcoming"         color="var(--foreground)" />
          <KpiCard label="Completed"    value={kpis.completed} sub="done today"       color="oklch(0.65 0.22 145)" />
          <KpiCard label="Recovery"     value={recoverySurgeries.length} sub="post-op" color="oklch(0.62 0.16 290)" />
          <KpiCard label="OTs Free"     value={kpis.availOTs}  sub="available now"    color="oklch(0.65 0.22 145)" />
          <KpiCard label="Emergency"    value={kpis.emergency} sub="cases today"      color={kpis.emergency > 0 ? "oklch(0.55 0.22 27)" : "var(--muted-foreground)"} pulse={kpis.emergency > 0} />
        </div>

        {/* ── OT Room Grid ── */}
        <div className="rounded-2xl bg-card p-5">
          <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
            Theatre Rooms — Live Status
          </p>
          <div className="grid grid-cols-4 gap-3 lg:grid-cols-8">
            {OT_ROOMS.map(room => {
              const sm = OT_STATUS[room.status];
              const tm = OT_TYPE_META[room.type];
              const activeSurgery = surgeries.find(s => s.id === room.currentSurgeryId);
              const elapsed = activeSurgery?.actualStart ? elapsedMins(activeSurgery.actualStart) : 0;
              return (
                <motion.div key={room.id}
                  whileHover={SPRING_HOVER}
                  onClick={() => activeSurgery && setDetail(activeSurgery)}
                  className={`flex flex-col gap-2 rounded-2xl border p-4 transition-colors ${activeSurgery ? "cursor-pointer" : ""}`}
                  style={{ borderColor: sm.color, background: sm.bg }}>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[16px] font-black" style={{ color: sm.color }}>
                      {room.name}
                    </span>
                    <span className="flex h-2.5 w-2.5 rounded-full"
                      style={{ background: sm.color, boxShadow: room.status === "occupied" ? `0 0 6px ${sm.color}` : "none" }} />
                  </div>
                  <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold uppercase w-fit"
                    style={{ background: `color-mix(in oklch, ${tm.color} 15%, var(--card))`, color: tm.color }}>
                    {tm.label}
                  </span>
                  <p className="font-sans text-[9px] font-bold uppercase tracking-wide" style={{ color: sm.color }}>
                    {sm.label}
                  </p>
                  {room.status === "occupied" && activeSurgery && (
                    <div>
                      <p className="font-sans text-[9px] text-foreground/60 truncate">{activeSurgery.patientName}</p>
                      <p className="font-mono text-[9px] font-bold" style={{ color: "var(--accent)" }}>
                        {formatDuration(elapsed)} elapsed
                      </p>
                    </div>
                  )}
                  {room.status === "cleaning" && room.cleanReadyAt && (
                    <p className="font-sans text-[9px] text-muted-foreground">Ready: {room.cleanReadyAt}</p>
                  )}
                  {room.nextSurgeryTime && room.status !== "occupied" && (
                    <p className="font-sans text-[9px] text-muted-foreground">Next: {room.nextSurgeryTime}</p>
                  )}
                  <p className="font-sans text-[8.5px] text-muted-foreground/60">{room.floor} floor</p>
                </motion.div>
              );
            })}
          </div>
          {/* Legend */}
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {Object.entries(OT_STATUS).map(([k, v]) => (
              <div key={k} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: v.color }} />
                <span className="font-sans text-[9px] text-muted-foreground">{v.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Main Grid ── */}
        <div className="grid grid-cols-12 gap-5">

          {/* ── Left: Active + Recovery ── */}
          <div className="col-span-3 flex flex-col gap-4">

            {/* Active surgeries */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Active Procedures
              </p>
              {activeSurgeries.length === 0 ? (
                <p className="py-4 text-center font-sans text-[11px] text-muted-foreground/50">No active procedures</p>
              ) : (
                <div className="space-y-3">
                  {activeSurgeries.map(s => {
                    const elapsed = s.actualStart ? elapsedMins(s.actualStart) : 0;
                    const pct = Math.min(100, (elapsed / s.estimatedDuration) * 100);
                    const overrun = elapsed > s.estimatedDuration;
                    return (
                      <motion.button key={s.id}
                        whileHover={SPRING_HOVER}
                        onClick={() => setDetail(s)}
                        className="flex w-full flex-col gap-2 rounded-2xl border p-4 text-left transition-colors"
                        style={{ borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 5%, var(--card))" }}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: "var(--accent)" }} />
                              <p className="font-sans text-[9.5px] font-bold uppercase text-muted-foreground/60">{OT_ROOMS.find(r => r.id === s.otId)?.name}</p>
                            </div>
                            <p className="font-sans text-[12px] font-bold text-foreground truncate">{s.patientName}</p>
                            <p className="font-sans text-[9.5px] text-muted-foreground truncate">{s.procedure.slice(0, 30)}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono text-[13px] font-black" style={{ color: overrun ? "oklch(0.55 0.22 27)" : "var(--accent)" }}>
                              {formatDuration(elapsed)}
                            </p>
                            <p className="font-sans text-[8.5px] text-muted-foreground">/ {formatDuration(s.estimatedDuration)}</p>
                          </div>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                          <motion.div className="h-full rounded-full"
                            style={{ background: overrun ? "oklch(0.55 0.22 27)" : "var(--accent)" }}
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.6 }} />
                        </div>
                        <p className="font-sans text-[9px] text-muted-foreground/60">{s.primarySurgeon}</p>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recovery */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Recovery Room
              </p>
              {recoverySurgeries.length === 0 ? (
                <p className="py-4 text-center font-sans text-[11px] text-muted-foreground/50">No patients in recovery</p>
              ) : (
                <div className="space-y-2">
                  {recoverySurgeries.map(s => {
                    const recovStatus = s.recoveryStatus ?? "monitoring";
                    const recovColor = recovStatus === "stable" ? "oklch(0.65 0.22 145)"
                      : recovStatus === "critical" ? "oklch(0.55 0.22 27)"
                      : recovStatus === "discharged" ? "oklch(0.50 0.00 0)"
                      : "oklch(0.62 0.16 80)";
                    return (
                      <button key={s.id} onClick={() => setDetail(s)}
                        className="flex w-full items-center gap-3 rounded-xl border border-border/40 px-3 py-2.5 text-left transition-colors hover:bg-muted">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-black"
                          style={{ background: `color-mix(in oklch, ${recovColor} 15%, var(--muted))`, color: recovColor }}>
                          {initials(s.patientName)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-sans text-[11px] font-bold text-foreground truncate">{s.patientName}</p>
                          <p className="font-sans text-[9px] text-muted-foreground">{s.recoveryBed} · {recovStatus}</p>
                        </div>
                        <span className="h-2 w-2 rounded-full" style={{ background: recovColor }} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Weekly chart */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Weekly Volume
              </p>
              <ResponsiveContainer width="100%" height={100}>
                <BarChart data={WEEKLY_OT} barSize={12} barGap={2}>
                  <XAxis dataKey="day" tick={{ fontSize: 8, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                  <YAxis hide />
                  <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "12px", fontSize: 10 }} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                  <Bar dataKey="surgeries" name="Surgeries" radius={[3, 3, 0, 0]}>
                    {WEEKLY_OT.map((_, i) => (
                      <Cell key={i} fill={i === 3 ? "var(--accent)" : "color-mix(in oklch, var(--accent) 45%, var(--muted))"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ── Center: Surgery List ── */}
          <div className="col-span-6 flex flex-col gap-4">

            {/* Filter + Search */}
            <div className="flex flex-col gap-3 rounded-2xl bg-card p-4">
              <div className="flex items-center gap-1 overflow-x-auto">
                {FILTER_TABS.map(tab => {
                  const cnt = tabCounts[tab.key] ?? 0;
                  return (
                    <button key={tab.key}
                      onClick={() => setFilterTab(tab.key)}
                      className="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-sans text-[10.5px] font-bold transition-all"
                      style={filterTab === tab.key
                        ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                        : { color: "var(--muted-foreground)" }}>
                      {tab.label}
                      {cnt > 0 && (
                        <span className="rounded-full px-1.5 py-0.5 font-mono text-[8px] font-black"
                          style={filterTab === tab.key
                            ? { background: "rgba(255,255,255,0.2)", color: "var(--accent-foreground)" }
                            : { background: "var(--muted)", color: "var(--muted-foreground)" }}>
                          {cnt}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-background px-3 py-2 focus-within:border-foreground/40 transition-colors">
                <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground" />
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Patient, procedure, surgeon…"
                  className="flex-1 bg-transparent font-sans text-[11.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none" />
                {search && <button onClick={() => setSearch("")}><PiX className="size-3.5 text-muted-foreground" /></button>}
              </div>
            </div>

            {/* Surgery table */}
            <div className="flex-1 rounded-2xl bg-card overflow-hidden">
              {/* Header */}
              <div className="grid grid-cols-[60px_52px_1fr_100px_80px_64px] items-center gap-3 border-b border-border/40 px-4 py-3">
                {["Time","OT","Patient / Procedure","Surgeon","Status",""].map((h, i) => (
                  <p key={i} className="font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/40">{h}</p>
                ))}
              </div>

              <div className="divide-y divide-border/25">
                <AnimatePresence initial={false}>
                  {filtered.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-16 text-center">
                      <PiScissors className="size-10 text-muted-foreground/25" />
                      <p className="font-sans text-[12px] text-muted-foreground">No surgeries match the filter</p>
                    </div>
                  ) : (
                    filtered.map(s => {
                      const otRoom = OT_ROOMS.find(r => r.id === s.otId);
                      const sm = SURGERY_STATUS[s.status];
                      const pm = PRIORITY_META[s.priority];
                      const checkComplete = [s.consentSigned, s.bloodAvailable, s.npoConfirmed, s.markingDone, s.timeoutDone].filter(Boolean).length;
                      return (
                        <motion.div key={s.id}
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.15 }}
                          className={`group grid grid-cols-[60px_52px_1fr_100px_80px_64px] items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30 cursor-pointer ${s.priority !== "elective" ? "border-l-2" : ""}`}
                          style={{ borderLeftColor: s.priority !== "elective" ? pm.color : undefined }}
                          onClick={() => setDetail(s)}>

                          {/* Time */}
                          <div>
                            <p className="font-mono text-[11px] font-bold text-foreground">{s.scheduledTime}</p>
                            <p className="font-sans text-[8.5px] text-muted-foreground">{s.estimatedDuration}m</p>
                          </div>

                          {/* OT */}
                          <div className="flex h-7 w-7 items-center justify-center rounded-xl font-display text-[10px] font-black"
                            style={{ background: `color-mix(in oklch, ${OT_TYPE_META[otRoom?.type ?? "general"].color} 15%, var(--muted))`, color: OT_TYPE_META[otRoom?.type ?? "general"].color }}>
                            {otRoom?.name.replace("OT-", "")}
                          </div>

                          {/* Patient + Procedure */}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <p className="font-sans text-[12px] font-bold text-foreground truncate">{s.patientName}</p>
                              <span className="shrink-0 rounded-full px-1.5 py-0.5 font-sans text-[7.5px] font-black uppercase"
                                style={{ background: `color-mix(in oklch, ${pm.color} 12%, var(--card))`, color: pm.color }}>
                                {s.priority}
                              </span>
                            </div>
                            <p className="font-sans text-[9.5px] text-muted-foreground truncate">{s.procedure}</p>
                            {/* Checklist mini */}
                            <div className="mt-1 flex items-center gap-1">
                              {[s.consentSigned, s.bloodAvailable, s.npoConfirmed, s.markingDone, s.timeoutDone].map((done, i) => (
                                <span key={i} className="h-1.5 w-1.5 rounded-full"
                                  style={{ background: done ? "oklch(0.65 0.22 145)" : "oklch(0.55 0.22 27 / 0.4)" }} />
                              ))}
                              <span className="font-sans text-[8.5px] text-muted-foreground ml-1">{checkComplete}/5</span>
                            </div>
                          </div>

                          {/* Surgeon */}
                          <div className="min-w-0">
                            <p className="font-sans text-[10.5px] font-semibold text-foreground truncate leading-tight">
                              {s.primarySurgeon}
                            </p>
                            <p className="font-sans text-[8.5px] text-muted-foreground truncate">{s.anesthesiaType}</p>
                          </div>

                          {/* Status */}
                          <StatusBadge status={s.status} />

                          {/* Menu */}
                          <div className="relative flex items-center justify-end">
                            {s.status === "in-progress" && (
                              <span className="mr-1 flex h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: "var(--accent)" }} />
                            )}
                            <button
                              onClick={e => { e.stopPropagation(); setOpenMenuId(id => id === s.id ? null : s.id); }}
                              aria-label="Actions"
                              className="flex h-7 w-7 items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-muted">
                              <PiDotsThreeVertical className="size-3.5" />
                            </button>
                            <AnimatePresence>
                              {openMenuId === s.id && (
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.92, y: -4 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.92, y: -4 }}
                                  transition={POP_SPRING}
                                  className="absolute right-0 top-6 z-30 min-w-[160px] overflow-hidden rounded-2xl border border-border/60 bg-popover shadow-xl"
                                  onClick={e => e.stopPropagation()}>
                                  {[
                                    s.status === "scheduled" && { label: "Move to Pre-Op", act: "preop" },
                                    s.status === "pre-op"    && { label: "Start Procedure", act: "start" },
                                    s.status === "in-progress" && { label: "Mark Complete", act: "complete" },
                                    s.status === "post-op"  && { label: "Discharge from Recovery", act: "finish" },
                                    !["completed","cancelled"].includes(s.status) && { label: "Mark Delayed", act: "delay" },
                                    !["completed","cancelled"].includes(s.status) && { label: "Cancel", act: "cancel", color: "oklch(0.55 0.22 27)" },
                                    { label: "View Details", act: "view" },
                                  ].filter(Boolean).map((a, i) => a && (
                                    <button key={i}
                                      onClick={() => {
                                        if (a.act === "view") setDetail(s);
                                        else handleAction(s.id, a.act);
                                        setOpenMenuId(null);
                                      }}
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
                    })
                  )}
                </AnimatePresence>
              </div>
              <div className="border-t border-border/30 px-4 py-3">
                <p className="font-sans text-[9.5px] text-muted-foreground">
                  Showing <span className="font-bold text-foreground">{filtered.length}</span> of{" "}
                  <span className="font-bold text-foreground">{surgeries.length}</span> procedures
                </p>
              </div>
            </div>
          </div>

          {/* ── Right: Surgical Team + Analytics ── */}
          <div className="col-span-3 flex flex-col gap-4">

            {/* Surgical Team Status */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Surgical Team
              </p>
              <div className="space-y-2">
                {SURGEONS.map(s => {
                  const statusColor = s.status === "available" ? "oklch(0.65 0.22 145)"
                    : s.status === "in-or" ? "var(--accent)"
                    : s.status === "scrubbing" ? "oklch(0.62 0.16 80)"
                    : "oklch(0.50 0.00 0)";
                  const statusLabel = { available: "Available", "in-or": "In OR", scrubbing: "Scrubbing", off: "Off Duty" }[s.status];
                  return (
                    <div key={s.id} className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-black"
                        style={{ background: `color-mix(in oklch, ${statusColor} 18%, var(--muted))`, color: statusColor }}>
                        {s.avatar}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-sans text-[11px] font-bold text-foreground truncate">{s.name}</p>
                        <p className="font-sans text-[9px] text-muted-foreground">{s.specialty}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="flex h-2 w-2 rounded-full"
                          style={{ background: statusColor, boxShadow: s.status === "in-or" ? `0 0 5px ${statusColor}` : "none" }} />
                        <span className="font-sans text-[9px] font-bold" style={{ color: statusColor }}>
                          {statusLabel}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* OT Utilization */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                OT Utilization
              </p>
              <ResponsiveContainer width="100%" height={120}>
                <BarChart data={OT_UTILIZATION} layout="vertical" barSize={10}>
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 8, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={36} />
                  <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "12px", fontSize: 10 }} cursor={{ fill: "var(--muted)", opacity: 0.3 }} />
                  <Bar dataKey="util" name="Utilization %" radius={[0, 4, 4, 0]}>
                    {OT_UTILIZATION.map((entry, i) => (
                      <Cell key={i} fill={entry.util === 100 ? "var(--accent)" : entry.util === 0 ? "oklch(0.55 0.22 27)" : "color-mix(in oklch, var(--accent) 45%, var(--muted))"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* WHO Checklist Summary */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                WHO Checklist — Today
              </p>
              <div className="space-y-2.5">
                {[
                  { label: "Consent Signed",    count: surgeries.filter(s => s.consentSigned).length   },
                  { label: "Blood Available",   count: surgeries.filter(s => s.bloodAvailable).length  },
                  { label: "NPO Confirmed",     count: surgeries.filter(s => s.npoConfirmed).length    },
                  { label: "Site Marking",      count: surgeries.filter(s => s.markingDone).length     },
                  { label: "Team Timeout",      count: surgeries.filter(s => s.timeoutDone).length     },
                ].map(item => {
                  const pct = Math.round(item.count / surgeries.length * 100);
                  return (
                    <div key={item.label} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-sans text-[10px] text-foreground/70">{item.label}</span>
                        <span className="font-mono text-[10px] font-bold" style={{ color: pct >= 80 ? "oklch(0.65 0.22 145)" : "oklch(0.55 0.22 27)" }}>
                          {item.count}/{surgeries.length}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <motion.div className="h-full rounded-full"
                          style={{ background: pct >= 80 ? "oklch(0.65 0.22 145)" : "oklch(0.55 0.22 27)" }}
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* No-show trend */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-1 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Cancellation Trend
              </p>
              <p className="mb-3 font-mono text-[11px] font-bold text-muted-foreground">{kpis.cancelled} cancelled today</p>
              <ResponsiveContainer width="100%" height={70}>
                <LineChart data={WEEKLY_OT}>
                  <XAxis dataKey="day" tick={{ fontSize: 8, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                  <YAxis hide />
                  <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "12px", fontSize: 10 }} cursor={false} />
                  <Line type="monotone" dataKey="cancelled" name="Cancelled"
                    stroke="oklch(0.55 0.22 27)" strokeWidth={2}
                    dot={{ fill: "oklch(0.55 0.22 27)", r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

      {/* ── Drawers ── */}
      <SurgeryDetailDrawer
        surgery={detailSurgery}
        onClose={() => setDetail(null)}
        onAction={handleAction}
      />
      <ScheduleDrawer
        open={scheduleOpen}
        onClose={() => setSchedule(false)}
        onSubmit={() => setSchedule(false)}
      />

      {openMenuId && (
        <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
      )}
    </div>
  );
}
