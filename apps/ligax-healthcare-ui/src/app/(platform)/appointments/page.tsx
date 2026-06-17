"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell,
  LineChart, Line, AreaChart, Area,
} from "recharts";
import {
  PiCalendarBlank, PiCalendarPlus,
  PiUserPlus, PiStethoscope,
  PiCaretLeft,
  PiMagnifyingGlass, PiX, PiCheck, PiCheckCircle,
  PiArrowCounterClockwise, PiPhone,
  PiDotsThreeVertical, PiBell,
  PiArrowRight, PiSquaresFour, PiListBullets, PiPrinter, PiWifiHigh,
} from "react-icons/pi";
import { PANEL_SPRING, SPRING_HOVER, POP_SPRING } from "@/lib/motion";
import { WalkInDrawer, type WalkInDoctor } from "@/components/patients/walk-in-drawer";

// ─── Types ────────────────────────────────────────────────────────────────────

type ApptStatus = "scheduled" | "arrived" | "checked-in" | "waiting"
  | "consulting" | "billing" | "completed" | "no-show" | "cancelled" | "rescheduled";
type VisitType = "New" | "Follow-up" | "Referral" | "Emergency" | "Procedure" | "Telehealth";
type ConsultMode = "in-person" | "telehealth";

interface Appointment {
  id: string; token: number; date: string; time: string;
  patientName: string; age: number; gender: "M" | "F";
  mrn: string; healthId: string; mobile: string;
  doctorId: string; specialty: string; room: string;
  visitType: VisitType; consultMode: ConsultMode;
  status: ApptStatus; priority: "routine" | "urgent" | "emergency";
  waitMins?: number; checkedInAt?: string;
  consultStart?: string; consultEnd?: string;
  notes?: string; insurance?: string;
  rescheduleDate?: string; cancelReason?: string;
}

interface Doctor {
  id: string; name: string; specialty: string; room: string;
  status: "available" | "consulting" | "break" | "absent";
  todayTotal: number; completed: number; remaining: number;
  avgMins: number; nextSlot?: string; avatar: string;
}

// ─── Status meta ─────────────────────────────────────────────────────────────

const STATUS_META: Record<ApptStatus, { label: string; color: string; bg: string }> = {
  scheduled:   { label: "Scheduled",   color: "oklch(0.55 0.00 0)",   bg: "oklch(0.55 0.00 0 / 0.08)"   },
  arrived:     { label: "Arrived",     color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.10)" },
  "checked-in":{ label: "Checked In",  color: "oklch(0.65 0.22 145)", bg: "oklch(0.65 0.22 145 / 0.10)" },
  waiting:     { label: "Waiting",     color: "oklch(0.62 0.16 80)",  bg: "oklch(0.62 0.16 80 / 0.10)"  },
  consulting:  { label: "Consulting",  color: "var(--accent)",        bg: "color-mix(in oklch, var(--accent) 12%, var(--card))" },
  billing:     { label: "Billing",     color: "oklch(0.55 0.16 290)", bg: "oklch(0.55 0.16 290 / 0.10)" },
  completed:   { label: "Completed",   color: "oklch(0.65 0.22 145)", bg: "oklch(0.65 0.22 145 / 0.08)" },
  "no-show":   { label: "No Show",     color: "oklch(0.55 0.22 27)",  bg: "oklch(0.55 0.22 27 / 0.10)"  },
  cancelled:   { label: "Cancelled",   color: "oklch(0.45 0.00 0)",   bg: "oklch(0.45 0.00 0 / 0.08)"   },
  rescheduled: { label: "Rescheduled", color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.10)" },
};

const DR_STATUS_META: Record<string, { color: string; label: string }> = {
  available:  { color: "oklch(0.65 0.22 145)", label: "Available"  },
  consulting: { color: "var(--accent)",        label: "Consulting" },
  break:      { color: "oklch(0.62 0.16 80)",  label: "On Break"   },
  absent:     { color: "oklch(0.50 0.00 0)",   label: "Off Duty"   },
};

const VISIT_COLORS: Record<VisitType, string> = {
  "New":       "oklch(0.55 0.15 250)",
  "Follow-up": "oklch(0.65 0.22 145)",
  "Referral":  "oklch(0.55 0.16 290)",
  "Emergency": "oklch(0.55 0.22 27)",
  "Procedure": "oklch(0.62 0.16 38)",
  "Telehealth":"oklch(0.50 0.12 170)",
};

// ─── Mock Doctors ─────────────────────────────────────────────────────────────

const DOCTORS: Doctor[] = [
  { id:"D01", name:"Dr. Aryan Kapoor",    specialty:"Cardiology",      room:"OPD-102", status:"consulting", todayTotal:12, completed:5,  remaining:7,  avgMins:18, avatar:"AK" },
  { id:"D02", name:"Dr. Kavya Reddy",     specialty:"Endocrinology",   room:"OPD-101", status:"consulting", todayTotal:14, completed:6,  remaining:8,  avgMins:15, avatar:"KR" },
  { id:"D03", name:"Dr. Priya Sharma",    specialty:"Obstetrics",      room:"OPD-104", status:"available",  todayTotal:9,  completed:4,  remaining:5,  avgMins:20, nextSlot:"11:30", avatar:"PS" },
  { id:"D04", name:"Dr. Ravi Menon",      specialty:"General Med.",    room:"OPD-105", status:"consulting", todayTotal:18, completed:8,  remaining:10, avgMins:12, avatar:"RM" },
  { id:"D05", name:"Dr. Suresh Pillai",   specialty:"Pulmonology",     room:"OPD-103", status:"consulting", todayTotal:10, completed:5,  remaining:5,  avgMins:22, avatar:"SP" },
  { id:"D06", name:"Dr. Lisa Hernandez",  specialty:"Gynaecology",     room:"OPD-108", status:"break",      todayTotal:8,  completed:3,  remaining:5,  avgMins:18, nextSlot:"11:15", avatar:"LH" },
  { id:"D07", name:"Dr. Samuel Okafor",   specialty:"Orthopaedics",    room:"OPD-107", status:"available",  todayTotal:7,  completed:2,  remaining:5,  avgMins:25, nextSlot:"11:00", avatar:"SO" },
  { id:"D08", name:"Dr. Deepa Krishnan",  specialty:"Radiology",       room:"OPD-106", status:"absent",     todayTotal:0,  completed:0,  remaining:0,  avgMins:0,  avatar:"DK" },
  { id:"D09", name:"Dr. Elena Vasquez",   specialty:"Neurology",       room:"OPD-109", status:"available",  todayTotal:6,  completed:2,  remaining:4,  avgMins:30, nextSlot:"10:45", avatar:"EV" },
  { id:"D10", name:"Dr. Wei Chen",        specialty:"Oncology",        room:"OPD-110", status:"consulting", todayTotal:5,  completed:2,  remaining:3,  avgMins:35, avatar:"WC" },
];

// ─── Mock Appointments ────────────────────────────────────────────────────────

const ALL_APPTS: Appointment[] = [
  { id:"A001", token:1,  date:"2026-05-21", time:"08:00", patientName:"Priya Nair",         age:45, gender:"F", mrn:"MRN-21001", healthId:"LX-2024-21001", mobile:"98765 43210", doctorId:"D01", specialty:"Cardiology",    room:"OPD-102", visitType:"Follow-up",  consultMode:"in-person",  status:"completed",  priority:"routine",   waitMins:2,  checkedInAt:"07:52", consultStart:"08:01", consultEnd:"08:19", insurance:"Government" },
  { id:"A002", token:2,  date:"2026-05-21", time:"08:15", patientName:"Rajan Mehta",        age:62, gender:"M", mrn:"MRN-21002", healthId:"LX-2024-21002", mobile:"98456 12300", doctorId:"D02", specialty:"Endocrinology", room:"OPD-101", visitType:"Follow-up",  consultMode:"in-person",  status:"completed",  priority:"routine",   waitMins:5,  checkedInAt:"08:09", consultStart:"08:16" },
  { id:"A003", token:3,  date:"2026-05-21", time:"08:30", patientName:"Sunita Varma",       age:38, gender:"F", mrn:"MRN-21003", healthId:"LX-2024-21003", mobile:"94123 56789", doctorId:"D03", specialty:"Obstetrics",    room:"OPD-104", visitType:"Follow-up",  consultMode:"in-person",  status:"completed",  priority:"routine",   waitMins:0 },
  { id:"A004", token:4,  date:"2026-05-21", time:"08:45", patientName:"Mohammed Iqbal",     age:55, gender:"M", mrn:"MRN-21004", healthId:"LX-2024-21004", mobile:"98765 00001", doctorId:"D04", specialty:"General Med.",  room:"OPD-105", visitType:"New",        consultMode:"in-person",  status:"billing",    priority:"routine",   waitMins:8,  checkedInAt:"08:38", consultStart:"08:47", insurance:"Government" },
  { id:"A005", token:5,  date:"2026-05-21", time:"09:00", patientName:"Ananya Krishnan",    age:29, gender:"F", mrn:"MRN-21005", healthId:"LX-2024-21005", mobile:"97654 32100", doctorId:"D01", specialty:"Cardiology",    room:"OPD-102", visitType:"New",        consultMode:"in-person",  status:"consulting", priority:"routine",   waitMins:0,  checkedInAt:"08:53", consultStart:"09:03" },
  { id:"A006", token:6,  date:"2026-05-21", time:"09:15", patientName:"Vikas Sharma",       age:47, gender:"M", mrn:"MRN-21006", healthId:"LX-2024-21006", mobile:"91234 56789", doctorId:"D05", specialty:"Pulmonology",   room:"OPD-103", visitType:"Follow-up",  consultMode:"in-person",  status:"consulting", priority:"urgent",    waitMins:0,  checkedInAt:"09:10", consultStart:"09:18" },
  { id:"A007", token:7,  date:"2026-05-21", time:"09:30", patientName:"Elena Fernandez",    age:34, gender:"F", mrn:"MRN-21007", healthId:"LX-2024-21007", mobile:"96789 01234", doctorId:"D06", specialty:"Gynaecology",   room:"OPD-108", visitType:"New",        consultMode:"in-person",  status:"waiting",    priority:"routine",   waitMins:18, checkedInAt:"09:25" },
  { id:"A008", token:8,  date:"2026-05-21", time:"09:45", patientName:"Arun Tiwari",        age:60, gender:"M", mrn:"MRN-21008", healthId:"LX-2024-21008", mobile:"93456 78901", doctorId:"D02", specialty:"Endocrinology", room:"OPD-101", visitType:"Follow-up",  consultMode:"in-person",  status:"waiting",    priority:"routine",   waitMins:25, checkedInAt:"09:40" },
  { id:"A009", token:9,  date:"2026-05-21", time:"10:00", patientName:"Fathima Begum",      age:41, gender:"F", mrn:"MRN-21009", healthId:"LX-2024-21009", mobile:"92345 67890", doctorId:"D04", specialty:"General Med.",  room:"OPD-105", visitType:"Follow-up",  consultMode:"in-person",  status:"waiting",    priority:"routine",   waitMins:14, checkedInAt:"09:55" },
  { id:"A010", token:10, date:"2026-05-21", time:"10:00", patientName:"James Okonkwo",      age:52, gender:"M", mrn:"MRN-21010", healthId:"LX-2024-21010", mobile:"91122 33445", doctorId:"D01", specialty:"Cardiology",    room:"OPD-102", visitType:"Referral",   consultMode:"in-person",  status:"arrived",    priority:"urgent",    waitMins:0 },
  { id:"A011", token:11, date:"2026-05-21", time:"10:15", patientName:"Nalini Sundaram",    age:36, gender:"F", mrn:"MRN-21011", healthId:"LX-2024-21011", mobile:"98901 23456", doctorId:"D07", specialty:"Orthopaedics",  room:"OPD-107", visitType:"New",        consultMode:"in-person",  status:"checked-in", priority:"routine",   waitMins:5,  checkedInAt:"10:10" },
  { id:"A012", token:12, date:"2026-05-21", time:"10:30", patientName:"Liu Wei",            age:49, gender:"M", mrn:"MRN-21012", healthId:"LX-2024-21012", mobile:"95678 90123", doctorId:"D04", specialty:"General Med.",  room:"OPD-105", visitType:"Follow-up",  consultMode:"in-person",  status:"checked-in", priority:"routine",   waitMins:8,  checkedInAt:"10:25" },
  { id:"A013", token:13, date:"2026-05-21", time:"10:45", patientName:"Deepa Menon",        age:53, gender:"F", mrn:"MRN-21013", healthId:"LX-2024-21013", mobile:"94567 89012", doctorId:"D02", specialty:"Endocrinology", room:"OPD-101", visitType:"Follow-up",  consultMode:"in-person",  status:"scheduled",  priority:"routine",   insurance:"Private" },
  { id:"A014", token:14, date:"2026-05-21", time:"11:00", patientName:"Carlos Rivera",      age:58, gender:"M", mrn:"MRN-21014", healthId:"LX-2024-21014", mobile:"93456 78901", doctorId:"D05", specialty:"Pulmonology",   room:"OPD-103", visitType:"Follow-up",  consultMode:"in-person",  status:"scheduled",  priority:"routine" },
  { id:"A015", token:15, date:"2026-05-21", time:"11:00", patientName:"Maria Santos",       age:29, gender:"F", mrn:"MRN-21015", healthId:"LX-2024-21015", mobile:"92345 67890", doctorId:"D06", specialty:"Gynaecology",   room:"OPD-108", visitType:"Follow-up",  consultMode:"in-person",  status:"scheduled",  priority:"routine" },
  { id:"A016", token:16, date:"2026-05-21", time:"11:15", patientName:"Hiroshi Tanaka",     age:66, gender:"M", mrn:"MRN-21016", healthId:"LX-2024-21016", mobile:"97890 12345", doctorId:"D01", specialty:"Cardiology",    room:"OPD-102", visitType:"Follow-up",  consultMode:"in-person",  status:"no-show",    priority:"routine" },
  { id:"A017", token:17, date:"2026-05-21", time:"11:30", patientName:"Preethi Rao",        age:33, gender:"F", mrn:"MRN-21017", healthId:"LX-2024-21017", mobile:"96789 01234", doctorId:"D02", specialty:"Endocrinology", room:"OPD-101", visitType:"New",        consultMode:"in-person",  status:"scheduled",  priority:"routine" },
  { id:"A018", token:18, date:"2026-05-21", time:"11:30", patientName:"Liu Xin",            age:38, gender:"F", mrn:"MRN-21027", healthId:"LX-2024-21027", mobile:"94001 23456", doctorId:"D09", specialty:"Neurology",     room:"OPD-109", visitType:"New",        consultMode:"in-person",  status:"scheduled",  priority:"urgent" },
  { id:"A019", token:19, date:"2026-05-21", time:"12:00", patientName:"Olusegun Adeyemi",   age:72, gender:"M", mrn:"MRN-21018", healthId:"LX-2024-21018", mobile:"95678 90123", doctorId:"D04", specialty:"General Med.",  room:"OPD-105", visitType:"Referral",   consultMode:"in-person",  status:"scheduled",  priority:"routine" },
  { id:"A020", token:20, date:"2026-05-21", time:"12:00", patientName:"Nadia Petrov",       age:41, gender:"F", mrn:"MRN-21019", healthId:"LX-2024-21019", mobile:"94567 89012", doctorId:"D07", specialty:"Orthopaedics",  room:"OPD-107", visitType:"New",        consultMode:"in-person",  status:"scheduled",  priority:"routine" },
  { id:"A021", token:21, date:"2026-05-21", time:"14:00", patientName:"Amara Diallo",       age:31, gender:"F", mrn:"MRN-21021", healthId:"LX-2024-21021", mobile:"90123 45678", doctorId:"D06", specialty:"Gynaecology",   room:"OPD-108", visitType:"New",        consultMode:"in-person",  status:"cancelled",  priority:"routine",   cancelReason:"Patient called to cancel" },
  { id:"A022", token:22, date:"2026-05-21", time:"14:30", patientName:"David O'Brien",      age:55, gender:"M", mrn:"MRN-21022", healthId:"LX-2024-21022", mobile:"98012 34567", doctorId:"D01", specialty:"Cardiology",    room:"OPD-102", visitType:"Follow-up",  consultMode:"in-person",  status:"scheduled",  priority:"routine",   insurance:"Corporate" },
  { id:"A023", token:23, date:"2026-05-21", time:"14:30", patientName:"Sven Karlsson",      age:48, gender:"M", mrn:"MRN-21020", healthId:"LX-2024-21020", mobile:"91234 56789", doctorId:"D05", specialty:"Pulmonology",   room:"OPD-103", visitType:"Follow-up",  consultMode:"in-person",  status:"scheduled",  priority:"routine" },
  { id:"A024", token:24, date:"2026-05-21", time:"15:00", patientName:"Kaveri Singh",       age:27, gender:"F", mrn:"MRN-21024", healthId:"LX-2024-21024", mobile:"96890 12345", doctorId:"D03", specialty:"Obstetrics",    room:"OPD-104", visitType:"New",        consultMode:"in-person",  status:"scheduled",  priority:"routine" },
  { id:"A025", token:25, date:"2026-05-21", time:"15:30", patientName:"Eugene Park",        age:67, gender:"M", mrn:"MRN-21025", healthId:"LX-2024-21025", mobile:"95789 01234", doctorId:"D02", specialty:"Endocrinology", room:"OPD-101", visitType:"Follow-up",  consultMode:"telehealth",  status:"scheduled",  priority:"routine" },
  { id:"A026", token:26, date:"2026-05-21", time:"16:00", patientName:"Sarah O'Connor",     age:44, gender:"F", mrn:"MRN-21026", healthId:"LX-2024-21026", mobile:"91234 00001", doctorId:"D10", specialty:"Oncology",      room:"OPD-110", visitType:"Follow-up",  consultMode:"in-person",  status:"scheduled",  priority:"urgent" },
  { id:"A027", token:27, date:"2026-05-21", time:"16:30", patientName:"Yusuf Bello",        age:47, gender:"M", mrn:"MRN-21023", healthId:"LX-2024-21023", mobile:"97901 23456", doctorId:"D04", specialty:"General Med.",  room:"OPD-105", visitType:"New",        consultMode:"in-person",  status:"rescheduled", priority:"routine",  rescheduleDate:"2026-05-22 10:00" },
  { id:"A028", token:28, date:"2026-05-21", time:"17:00", patientName:"Tanaka Yuki",        age:35, gender:"F", mrn:"MRN-21028", healthId:"LX-2024-21028", mobile:"99001 22334", doctorId:"D09", specialty:"Neurology",     room:"OPD-109", visitType:"Procedure",  consultMode:"in-person",  status:"scheduled",  priority:"routine" },
];

// ─── Hourly chart data ────────────────────────────────────────────────────────

const HOURLY_DATA = [
  { hour:"08:00", booked:4,  completed:3, noShow:0 },
  { hour:"09:00", booked:5,  completed:2, noShow:0 },
  { hour:"10:00", booked:5,  completed:0, noShow:1 },
  { hour:"11:00", booked:5,  completed:0, noShow:0 },
  { hour:"12:00", booked:3,  completed:0, noShow:0 },
  { hour:"13:00", booked:0,  completed:0, noShow:0 },
  { hour:"14:00", booked:4,  completed:0, noShow:0 },
  { hour:"15:00", booked:3,  completed:0, noShow:0 },
  { hour:"16:00", booked:3,  completed:0, noShow:0 },
  { hour:"17:00", booked:1,  completed:0, noShow:0 },
];

const WEEKLY_DATA = [
  { day:"Mon", appts:28, noShows:2 },
  { day:"Tue", appts:32, noShows:3 },
  { day:"Wed", appts:30, noShows:1 },
  { day:"Thu", appts:28, noShows:2 },
  { day:"Fri", appts:35, noShows:4 },
  { day:"Sat", appts:20, noShows:1 },
  { day:"Sun", appts:8,  noShows:0 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function liveClock() {
  return new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", second:"2-digit" });
}

function initials(name: string) {
  return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: ApptStatus }) {
  const m = STATUS_META[status];
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 font-sans text-[9px] font-bold uppercase tracking-[0.06em]"
      style={{ color: m.color, background: m.bg }}>
      {m.label}
    </span>
  );
}

function KpiCard({ label, value, sub, color, pulse, delta }: {
  label: string; value: string | number; sub?: string;
  color?: string; pulse?: boolean; delta?: { val: string; up: boolean };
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
      <div className="flex items-center justify-between">
        {sub && <p className="font-sans text-[9.5px] text-muted-foreground">{sub}</p>}
        {delta && (
          <span className="ml-auto font-sans text-[9.5px] font-bold"
            style={{ color: delta.up ? "oklch(0.65 0.22 145)" : "oklch(0.55 0.22 27)" }}>
            {delta.up ? "▲" : "▼"} {delta.val}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Row action menu ──────────────────────────────────────────────────────────

function ActionMenu({
  appt, onAction, onClose,
}: { appt: Appointment; onAction: (id: string, act: string) => void; onClose: () => void }) {
  const actions: { label: string; act: string; color?: string; disabled?: boolean }[] = [];
  if (appt.status === "scheduled" || appt.status === "arrived")
    actions.push({ label: "Check In", act: "checkin" });
  if (appt.status === "checked-in" || appt.status === "waiting")
    actions.push({ label: "Start Consultation", act: "start" });
  if (appt.status === "consulting")
    actions.push({ label: "Complete", act: "complete" });
  if (!["completed","cancelled","no-show","rescheduled"].includes(appt.status)) {
    actions.push({ label: "Reschedule", act: "reschedule" });
    actions.push({ label: "Mark No-Show", act: "noshow", color: "oklch(0.55 0.22 27)" });
    actions.push({ label: "Cancel", act: "cancel", color: "oklch(0.55 0.22 27)" });
  }
  actions.push({ label: "View Details", act: "view" });
  actions.push({ label: "Print Slip", act: "print" });

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: -4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: -4 }}
      transition={POP_SPRING}
      className="absolute right-0 top-6 z-30 min-w-[180px] overflow-hidden rounded-2xl border border-border/60 bg-popover shadow-xl"
      onClick={e => e.stopPropagation()}>
      {actions.map((a, i) => (
        <button key={i}
          onClick={() => { onAction(appt.id, a.act); onClose(); }}
          className="flex w-full items-center px-4 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted text-left border-b border-border/30 last:border-0"
          style={{ color: a.color ?? "var(--foreground)" }}>
          {a.label}
        </button>
      ))}
    </motion.div>
  );
}

// ─── Appointment Detail Drawer ────────────────────────────────────────────────

function ApptDetailDrawer({
  appt, onClose, onAction,
}: { appt: Appointment | null; onClose: () => void; onAction: (id: string, act: string) => void }) {
  useEffect(() => {
    if (appt) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [appt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const doctor = appt ? DOCTORS.find(d => d.id === appt.doctorId) : null;

  const content = (
    <AnimatePresence>
      {appt && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            onClick={onClose} />
          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col bg-card shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <div className="h-[3px]" style={{ background: "var(--accent)" }} />

            {/* Header */}
            <div className="flex items-start justify-between border-b border-border/40 px-7 py-5">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">
                  Appointment · T{appt.token}
                </p>
                <h2 className="mt-0.5 font-display text-[22px] font-black leading-none tracking-[-0.03em] text-foreground">
                  {appt.patientName}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={appt.status} />
                  <span className="rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold uppercase"
                    style={{ background: `color-mix(in oklch, ${VISIT_COLORS[appt.visitType]} 12%, var(--card))`, color: VISIT_COLORS[appt.visitType] }}>
                    {appt.visitType}
                  </span>
                  {appt.consultMode === "telehealth" && (
                    <span className="flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold uppercase"
                      style={{ background: "oklch(0.50 0.12 170 / 0.12)", color: "oklch(0.50 0.12 170)" }}>
                      <PiWifiHigh className="size-2.5" /> Telehealth
                    </span>
                  )}
                </div>
              </div>
              <button onClick={onClose} aria-label="Close"
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/50 text-muted-foreground hover:bg-muted transition-colors">
                <PiX className="size-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-7 py-5 space-y-6">

              {/* Patient Info */}
              <div>
                <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Patient</p>
                <div className="flex items-center gap-4 rounded-2xl border border-border/40 bg-muted/20 px-5 py-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-[14px] font-black"
                    style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--muted))", color: "var(--accent)" }}>
                    {initials(appt.patientName)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-sans text-[14px] font-bold text-foreground">{appt.patientName}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[10px] text-muted-foreground">
                      <span>{appt.age}y · {appt.gender === "M" ? "Male" : "Female"}</span>
                      <span className="h-3 w-px bg-border" />
                      <span>{appt.mrn}</span>
                      <span className="h-3 w-px bg-border" />
                      <span>{appt.healthId}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-border/40 px-4 py-2.5">
                  <PiPhone className="size-3.5 text-muted-foreground" />
                  <span className="font-mono text-[11px] text-foreground">{appt.mobile}</span>
                </div>
              </div>

              {/* Appointment Info */}
              <div>
                <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Appointment Details</p>
                <div className="rounded-2xl border border-border/40 divide-y divide-border/30">
                  {[
                    { label: "Date",        value: appt.date },
                    { label: "Time Slot",   value: appt.time },
                    { label: "Doctor",      value: doctor?.name ?? "—" },
                    { label: "Department",  value: appt.specialty },
                    { label: "Room",        value: appt.room },
                    { label: "Visit Type",  value: appt.visitType },
                    { label: "Mode",        value: appt.consultMode === "telehealth" ? "Telehealth" : "In-Person" },
                    ...(appt.insurance ? [{ label: "Insurance", value: appt.insurance }] : []),
                    ...(appt.waitMins != null ? [{ label: "Wait Time", value: `${appt.waitMins} min` }] : []),
                    ...(appt.checkedInAt ? [{ label: "Checked In", value: appt.checkedInAt }] : []),
                    ...(appt.consultStart ? [{ label: "Started", value: appt.consultStart }] : []),
                    ...(appt.consultEnd   ? [{ label: "Ended",   value: appt.consultEnd   }] : []),
                    ...(appt.cancelReason ? [{ label: "Cancel Reason", value: appt.cancelReason }] : []),
                    ...(appt.rescheduleDate ? [{ label: "Rescheduled To", value: appt.rescheduleDate }] : []),
                  ].map(r => (
                    <div key={r.label} className="flex items-center justify-between px-5 py-3">
                      <span className="font-sans text-[10.5px] text-muted-foreground">{r.label}</span>
                      <span className="font-sans text-[11px] font-semibold text-foreground">{r.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notes */}
              {appt.notes && (
                <div>
                  <p className="mb-2 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Notes</p>
                  <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-3">
                    <p className="font-sans text-[12px] text-muted-foreground">{appt.notes}</p>
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              {!["completed", "cancelled", "no-show"].includes(appt.status) && (
                <div>
                  <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Quick Actions</p>
                  <div className="grid grid-cols-2 gap-2">
                    {appt.status === "scheduled" && (
                      <button onClick={() => { onAction(appt.id, "checkin"); onClose(); }}
                        className="flex items-center justify-center gap-2 rounded-full border border-border/60 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted">
                        <PiCheck className="size-3.5" /> Check In
                      </button>
                    )}
                    {(appt.status === "checked-in" || appt.status === "waiting") && (
                      <button onClick={() => { onAction(appt.id, "start"); onClose(); }}
                        className="col-span-2 flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
                        style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                        <PiStethoscope className="size-3.5" /> Start Consultation
                      </button>
                    )}
                    {appt.status === "consulting" && (
                      <button onClick={() => { onAction(appt.id, "complete"); onClose(); }}
                        className="col-span-2 flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
                        style={{ background: "oklch(0.65 0.22 145)", color: "white" }}>
                        <PiCheckCircle className="size-3.5" /> Mark Complete
                      </button>
                    )}
                    <button onClick={() => { onAction(appt.id, "reschedule"); onClose(); }}
                      className="flex items-center justify-center gap-2 rounded-full border border-border/60 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted">
                      <PiArrowCounterClockwise className="size-3.5" /> Reschedule
                    </button>
                    <button onClick={() => { onAction(appt.id, "cancel"); onClose(); }}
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

// ─── New Appointment Drawer ───────────────────────────────────────────────────

type NewApptForm = {
  patientName: string; age: string; gender: "M" | "F" | "";
  mrn: string; healthId: string; mobile: string;
  doctorId: string; date: string; time: string;
  visitType: VisitType; consultMode: ConsultMode;
  notes: string; insurance: string; priority: "routine" | "urgent" | "emergency";
};

const EMPTY_NEW: NewApptForm = {
  patientName: "", age: "", gender: "", mrn: "", healthId: "", mobile: "",
  doctorId: "", date: "2026-05-21", time: "10:00",
  visitType: "New", consultMode: "in-person",
  notes: "", insurance: "", priority: "routine",
};

const TIME_SLOTS = [
  "08:00","08:15","08:30","08:45","09:00","09:15","09:30","09:45",
  "10:00","10:15","10:30","10:45","11:00","11:15","11:30","11:45",
  "12:00","12:15","12:30","12:45","14:00","14:15","14:30","14:45",
  "15:00","15:15","15:30","15:45","16:00","16:15","16:30","16:45",
  "17:00","17:15","17:30","17:45",
];

const KNOWN_PATIENTS_APPT = [
  { name:"Sunita Varma",     healthId:"LX-2024-11201", mrn:"MRN-11201", mobile:"98765 43210", age:52, gender:"F" as const },
  { name:"Mohammed Iqbal",   healthId:"LX-2024-11202", mrn:"MRN-11202", mobile:"98456 12300", age:63, gender:"M" as const },
  { name:"Kaveri Krishnan",  healthId:"LX-2024-11203", mrn:"MRN-11203", mobile:"91234 56789", age:28, gender:"F" as const },
  { name:"Arun Tiwari",      healthId:"LX-2024-11204", mrn:"MRN-11204", mobile:"99887 76655", age:44, gender:"M" as const },
  { name:"Fathima Begum",    healthId:"LX-2024-11205", mrn:"MRN-11205", mobile:"95678 90123", age:38, gender:"F" as const },
  { name:"Ananya Sharma",    healthId:"LX-2024-11212", mrn:"MRN-11212", mobile:"98001 23456", age:43, gender:"F" as const },
  { name:"Liu Wei",          healthId:"LX-2024-11207", mrn:"MRN-11207", mobile:"91122 33445", age:49, gender:"M" as const },
  { name:"Carlos Rivera",    healthId:"LX-2024-11214", mrn:"MRN-11214", mobile:"93456 78901", age:58, gender:"M" as const },
];

function NewApptDrawer({
  open, onClose, onSubmit,
}: { open: boolean; onClose: () => void; onSubmit: () => void }) {
  const [form, setForm] = useState<NewApptForm>(EMPTY_NEW);
  const [step, setStep] = useState<1 | 2>(1);
  const [patientSearch, setPatientSearch] = useState("");
  const [searchResults, setSearchResults] = useState<typeof KNOWN_PATIENTS_APPT>([]);
  const [selectedPatient, setSelectedPatient] = useState<typeof KNOWN_PATIENTS_APPT[0] | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof NewApptForm, v: string) =>
    setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (open) {
      setForm(EMPTY_NEW); setStep(1); setPatientSearch("");
      setSearchResults([]); setSelectedPatient(null);
      document.body.style.overflow = "hidden";
      setTimeout(() => searchRef.current?.focus(), 120);
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) { setSearchResults([]); return; }
    setSearchResults(
      KNOWN_PATIENTS_APPT.filter(p =>
        p.name.toLowerCase().includes(q) || p.healthId.toLowerCase().includes(q) ||
        p.mobile.replace(/\s/g, "").includes(q.replace(/\s/g, "")) || p.mrn.toLowerCase().includes(q)
      ).slice(0, 5)
    );
  }, [patientSearch]);

  function selectPatient(p: typeof KNOWN_PATIENTS_APPT[0]) {
    setSelectedPatient(p);
    setForm(f => ({ ...f, patientName: p.name, age: String(p.age), gender: p.gender, mrn: p.mrn, healthId: p.healthId, mobile: p.mobile }));
    setPatientSearch(""); setSearchResults([]);
  }

  const step1Valid = form.patientName.trim() && form.age && form.gender;
  const step2Valid = form.doctorId && form.date && form.time;

  const content = (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            onClick={onClose} />
          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col bg-card shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <div className="h-[3px]" style={{ background: "var(--accent)" }} />

            {/* Header with stepper */}
            <div className="flex items-center justify-between border-b border-border/40 px-8 py-5">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">
                  New Appointment
                </p>
                <h2 className="mt-0.5 font-display text-[22px] font-black leading-none tracking-[-0.03em] text-foreground">
                  {step === 1 ? "Patient Details" : "Schedule & Assign"}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                {/* Step indicators */}
                {[1, 2].map(s => (
                  <div key={s} className="flex items-center gap-1.5">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full font-sans text-[10px] font-black transition-all"
                      style={step >= s
                        ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                        : { background: "var(--muted)", color: "var(--muted-foreground)" }}>
                      {step > s ? <PiCheck className="size-3" /> : s}
                    </div>
                    {s < 2 && <div className="h-px w-4 bg-border" />}
                  </div>
                ))}
                <button onClick={onClose} aria-label="Close"
                  className="ml-2 flex h-8 w-8 items-center justify-center rounded-full border border-border/50 text-muted-foreground hover:bg-muted transition-colors">
                  <PiX className="size-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-8 py-6">
              <AnimatePresence mode="wait">
                {step === 1 ? (
                  <motion.div key="s1" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.18 }}
                    className="space-y-7">

                    {/* Patient lookup */}
                    <div>
                      <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                        Find Existing Patient
                      </p>
                      {selectedPatient ? (
                        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                          className="flex items-center gap-4 rounded-2xl border px-5 py-4"
                          style={{ borderColor: "oklch(0.65 0.22 145)", background: "oklch(0.65 0.22 145 / 0.06)" }}>
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-black"
                            style={{ background: "oklch(0.65 0.22 145 / 0.15)", color: "oklch(0.65 0.22 145)" }}>
                            {initials(selectedPatient.name)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-sans text-[14px] font-bold text-foreground">{selectedPatient.name}</p>
                              <span className="rounded-full px-2 py-0.5 font-sans text-[8.5px] font-black uppercase tracking-wide"
                                style={{ background: "oklch(0.65 0.22 145 / 0.15)", color: "oklch(0.65 0.22 145)" }}>
                                Returning
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[10px] text-muted-foreground">
                              <span>{selectedPatient.mrn}</span>
                              <span className="h-3 w-px bg-border" />
                              <span>{selectedPatient.healthId}</span>
                              <span className="h-3 w-px bg-border" />
                              <span>{selectedPatient.age}y · {selectedPatient.gender}</span>
                            </div>
                          </div>
                          <button onClick={() => { setSelectedPatient(null); setForm(EMPTY_NEW); setTimeout(() => searchRef.current?.focus(), 80); }}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border/60 text-muted-foreground hover:bg-muted transition-colors"
                            aria-label="Clear">
                            <PiX className="size-3.5" />
                          </button>
                        </motion.div>
                      ) : (
                        <div className="relative">
                          <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background px-4 py-3 focus-within:border-foreground/40 transition-colors">
                            <PiMagnifyingGlass className="size-4 shrink-0 text-muted-foreground" />
                            <input ref={searchRef} value={patientSearch}
                              onChange={e => setPatientSearch(e.target.value)}
                              placeholder="Search by name, Health ID, mobile, or MRN…"
                              className="flex-1 bg-transparent font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none" />
                            {patientSearch && (
                              <button onClick={() => { setPatientSearch(""); setSearchResults([]); }}>
                                <PiX className="size-3.5 text-muted-foreground" />
                              </button>
                            )}
                          </div>
                          <AnimatePresence>
                            {searchResults.length > 0 && (
                              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.12 }}
                                className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl">
                                {searchResults.map(p => (
                                  <button key={p.mrn} onClick={() => selectPatient(p)}
                                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted border-b border-border/25 last:border-0">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-black"
                                      style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--muted))", color: "var(--accent)" }}>
                                      {initials(p.name)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="font-sans text-[12.5px] font-semibold text-foreground">{p.name}</p>
                                      <div className="flex items-center gap-2 font-mono text-[9.5px] text-muted-foreground">
                                        <span>{p.healthId}</span>
                                        <span>·</span><span>{p.mobile}</span>
                                        <span>·</span><span>{p.age}y {p.gender}</span>
                                      </div>
                                    </div>
                                  </button>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>

                    {/* Patient details form */}
                    <div>
                      <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                        Patient Details <span className="text-muted-foreground/40 font-normal normal-case">(or fill for new patient)</span>
                      </p>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">
                            Full Name <span style={{ color: "var(--accent)" }}>*</span>
                          </label>
                          <input value={form.patientName} onChange={e => set("patientName", e.target.value)}
                            placeholder="Patient full name"
                            className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                        </div>
                        <div>
                          <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Age <span style={{ color: "var(--accent)" }}>*</span></label>
                          <input type="number" min={0} max={120} value={form.age} onChange={e => set("age", e.target.value)}
                            placeholder="e.g. 42"
                            className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                        </div>
                        <div>
                          <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Gender <span style={{ color: "var(--accent)" }}>*</span></label>
                          <div className="flex gap-2">
                            {(["M", "F"] as const).map(g => (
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
                          <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Mobile Number</label>
                          <input value={form.mobile} onChange={e => set("mobile", e.target.value)} placeholder="10-digit"
                            className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                        </div>
                        <div>
                          <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Health ID</label>
                          <input value={form.healthId} onChange={e => set("healthId", e.target.value)} placeholder="LX-2024-XXXXX"
                            readOnly={!!selectedPatient}
                            className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors read-only:opacity-60" />
                        </div>
                        <div className="col-span-2">
                          <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">MRN / Patient ID</label>
                          <input value={form.mrn} onChange={e => set("mrn", e.target.value)} placeholder="Leave blank to auto-generate"
                            readOnly={!!selectedPatient}
                            className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors read-only:opacity-60" />
                        </div>
                        <div className="col-span-2">
                          <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Insurance / TPA</label>
                          <input value={form.insurance} onChange={e => set("insurance", e.target.value)} placeholder="Insurance provider (optional)"
                            className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="s2" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.18 }}
                    className="space-y-7">

                    {/* Date + Time */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">
                          Date <span style={{ color: "var(--accent)" }}>*</span>
                        </label>
                        <input type="date" value={form.date} onChange={e => set("date", e.target.value)}
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">
                          Time Slot <span style={{ color: "var(--accent)" }}>*</span>
                        </label>
                        <div className="grid grid-cols-4 gap-1.5 max-h-[120px] overflow-y-auto rounded-xl border border-border/50 bg-background p-2">
                          {TIME_SLOTS.map(t => (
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

                    {/* Doctor selection */}
                    <div>
                      <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                        Select Doctor <span style={{ color: "var(--accent)" }}>*</span>
                      </p>
                      <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                        {DOCTORS.filter(d => d.status !== "absent").map(d => {
                          const sm  = DR_STATUS_META[d.status];
                          const sel = form.doctorId === d.id;
                          return (
                            <button key={d.id} onClick={() => set("doctorId", d.id)}
                              className="flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all"
                              style={sel
                                ? { borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 8%, var(--card))" }
                                : { borderColor: "var(--border)" }}>
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-black"
                                style={{ background: `color-mix(in oklch, ${sm.color} 18%, var(--muted))`, color: sm.color }}>
                                {d.avatar}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-sans text-[12px] font-bold text-foreground truncate">{d.name}</p>
                                <p className="font-sans text-[9.5px] text-muted-foreground">{d.specialty} · {d.room}</p>
                              </div>
                              <div className="flex flex-col items-end gap-0.5 shrink-0">
                                <span className="font-mono text-[9px] text-muted-foreground">{d.remaining} left</span>
                                {d.nextSlot && <span className="font-mono text-[9px]" style={{ color: "var(--accent)" }}>Next: {d.nextSlot}</span>}
                              </div>
                              <span className="flex h-2 w-2 rounded-full"
                                style={{ background: sm.color, boxShadow: d.status === "consulting" ? `0 0 4px ${sm.color}` : "none" }} />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Visit type + Mode + Priority */}
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Visit Type</label>
                        <div className="space-y-1.5">
                          {(["New","Follow-up","Referral","Procedure","Telehealth"] as VisitType[]).map(vt => (
                            <button key={vt} onClick={() => set("visitType", vt)}
                              className="flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all"
                              style={form.visitType === vt
                                ? { borderColor: VISIT_COLORS[vt], background: `color-mix(in oklch, ${VISIT_COLORS[vt]} 8%, var(--card))` }
                                : { borderColor: "var(--border)" }}>
                              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: VISIT_COLORS[vt] }} />
                              <span className="font-sans text-[11px] font-semibold" style={{ color: form.visitType === vt ? VISIT_COLORS[vt] : "var(--foreground)" }}>
                                {vt}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Consult Mode</label>
                        <div className="space-y-1.5">
                          {[
                            { v: "in-person" as ConsultMode, label: "In-Person" },
                            { v: "telehealth" as ConsultMode, label: "Telehealth" },
                          ].map(m => (
                            <button key={m.v} onClick={() => set("consultMode", m.v)}
                              className="flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all"
                              style={form.consultMode === m.v
                                ? { borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 8%, var(--card))" }
                                : { borderColor: "var(--border)" }}>
                              <span className="font-sans text-[11px] font-semibold"
                                style={{ color: form.consultMode === m.v ? "var(--accent)" : "var(--foreground)" }}>
                                {m.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Priority</label>
                        <div className="space-y-1.5">
                          {[
                            { v: "routine"   as const, label: "Routine",   color: "oklch(0.50 0.12 170)" },
                            { v: "urgent"    as const, label: "Urgent",    color: "oklch(0.62 0.16 38)"  },
                            { v: "emergency" as const, label: "Emergency", color: "oklch(0.55 0.22 27)"  },
                          ].map(p => (
                            <button key={p.v} onClick={() => set("priority", p.v)}
                              className="flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all"
                              style={form.priority === p.v
                                ? { borderColor: p.color, background: `color-mix(in oklch, ${p.color} 8%, var(--card))` }
                                : { borderColor: "var(--border)" }}>
                              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: p.color }} />
                              <span className="font-sans text-[11px] font-semibold"
                                style={{ color: form.priority === p.v ? p.color : "var(--foreground)" }}>
                                {p.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Notes */}
                    <div>
                      <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Notes (optional)</label>
                      <textarea value={form.notes} onChange={e => set("notes", e.target.value)}
                        placeholder="Pre-appointment notes, referral reason, symptoms…"
                        rows={3}
                        className="w-full rounded-xl border border-border/50 bg-background px-4 py-3 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors resize-none" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="border-t border-border/40 px-8 py-4">
              <div className="flex gap-3">
                {step === 2 && (
                  <button onClick={() => setStep(1)}
                    className="flex items-center gap-2 rounded-full border border-border/60 px-5 py-2.5 font-sans text-[12px] font-semibold transition-colors hover:bg-muted">
                    <PiCaretLeft className="size-3.5" /> Back
                  </button>
                )}
                {step === 1 ? (
                  <button onClick={() => setStep(2)} disabled={!step1Valid}
                    className="flex-1 flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[13px] font-bold transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                    Continue <PiArrowRight className="size-4" />
                  </button>
                ) : (
                  <button onClick={onSubmit} disabled={!step2Valid}
                    className="flex-1 flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[13px] font-bold transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                    <PiCalendarPlus className="size-4" /> Book Appointment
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

// ─── Tab types ────────────────────────────────────────────────────────────────

type FilterTab = "all" | ApptStatus;
const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "all",         label: "All"        },
  { key: "scheduled",   label: "Scheduled"  },
  { key: "arrived",     label: "Arrived"    },
  { key: "checked-in",  label: "Checked In" },
  { key: "waiting",     label: "Waiting"    },
  { key: "consulting",  label: "Consulting" },
  { key: "billing",     label: "Billing"    },
  { key: "completed",   label: "Completed"  },
  { key: "no-show",     label: "No Show"    },
  { key: "cancelled",   label: "Cancelled"  },
];

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AppointmentsPage() {
  const [clock, setClock] = useState(liveClock());
  const [appts, setAppts] = useState<Appointment[]>(ALL_APPTS);
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("all");
  const [visitFilter, setVisitFilter] = useState<VisitType | "all">("all");
  const [viewMode, setViewMode] = useState<"list" | "timeline">("list");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [detailAppt, setDetailAppt] = useState<Appointment | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [walkInOpen, setWalkInOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setClock(liveClock()), 1000);
    return () => clearInterval(t);
  }, []);

  const handleAction = useCallback((id: string, act: string) => {
    setAppts(prev => prev.map(a => {
      if (a.id !== id) return a;
      const now = new Date().toTimeString().slice(0, 5);
      if (act === "checkin")    return { ...a, status: "checked-in" as ApptStatus, checkedInAt: now, waitMins: 0 };
      if (act === "start")      return { ...a, status: "consulting"  as ApptStatus, consultStart: now };
      if (act === "complete")   return { ...a, status: "completed"   as ApptStatus, consultEnd: now };
      if (act === "noshow")     return { ...a, status: "no-show"     as ApptStatus };
      if (act === "cancel")     return { ...a, status: "cancelled"   as ApptStatus, cancelReason: "Cancelled by staff" };
      if (act === "reschedule") return { ...a, status: "rescheduled" as ApptStatus, rescheduleDate: "2026-05-22" };
      if (act === "view")       { setDetailAppt(a); return a; }
      return a;
    }));
  }, []);

  // KPI calculations
  const kpis = useMemo(() => {
    const total      = appts.length;
    const completed  = appts.filter(a => a.status === "completed").length;
    const waiting    = appts.filter(a => ["arrived","checked-in","waiting"].includes(a.status)).length;
    const consulting = appts.filter(a => a.status === "consulting").length;
    const noShow     = appts.filter(a => a.status === "no-show").length;
    const cancelled  = appts.filter(a => a.status === "cancelled").length;
    const scheduled  = appts.filter(a => a.status === "scheduled").length;
    const waitAppts  = appts.filter(a => a.waitMins != null && a.waitMins > 0);
    const avgWait    = waitAppts.length
      ? Math.round(waitAppts.reduce((s, a) => s + (a.waitMins ?? 0), 0) / waitAppts.length)
      : 0;
    const utilization = Math.round((completed + consulting) / total * 100);
    return { total, completed, waiting, consulting, noShow, cancelled, scheduled, avgWait, utilization };
  }, [appts]);

  // Filtered appointments
  const filtered = useMemo(() => {
    return appts
      .filter(a => filterTab === "all" || a.status === filterTab)
      .filter(a => doctorFilter === "all" || a.doctorId === doctorFilter)
      .filter(a => visitFilter === "all" || a.visitType === visitFilter)
      .filter(a => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return a.patientName.toLowerCase().includes(q)
          || a.mrn.toLowerCase().includes(q)
          || a.healthId.toLowerCase().includes(q)
          || a.mobile.replace(/\s/g, "").includes(q.replace(/\s/g, ""));
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [appts, filterTab, doctorFilter, visitFilter, search]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: appts.length };
    appts.forEach(a => { counts[a.status] = (counts[a.status] ?? 0) + 1; });
    return counts;
  }, [appts]);

  // Doctors as WalkInDoctor
  const walkInDoctors: WalkInDoctor[] = DOCTORS.map(d => ({
    name: d.name, room: d.room, specialty: d.specialty, status: d.status,
  }));

  return (
    <div className="flex min-h-screen flex-col bg-background">

      {/* ── Header ── */}
      <div className="sticky top-0 z-20 border-b border-border/40 bg-background/95 backdrop-blur-sm">
        <div className="flex items-center justify-between px-8 py-4">
          <div>
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">
              LigaX Health · Appointments
            </p>
            <h1 className="mt-0.5 font-display text-[22px] font-black leading-none tracking-[-0.03em] text-foreground">
              Appointments Management
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {/* Live clock */}
            <div className="hidden rounded-xl border border-border/40 px-3 py-1.5 lg:block">
              <p className="font-mono text-[11px] font-bold text-foreground/60">{clock}</p>
              <p className="font-sans text-[8.5px] text-muted-foreground/50">Thu, May 21 2026</p>
            </div>
            {/* Alerts */}
            <button aria-label="Alerts"
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-border/50 text-muted-foreground hover:bg-muted transition-colors">
              <PiBell className="size-4" />
              {kpis.noShow > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full font-mono text-[8px] font-black text-white"
                  style={{ background: "oklch(0.55 0.22 27)" }}>
                  {kpis.noShow}
                </span>
              )}
            </button>
            {/* View mode toggle */}
            <div className="flex items-center rounded-xl border border-border/40 bg-muted/30 p-0.5">
              {([
                { mode: "list"     as const, icon: PiListBullets  },
                { mode: "timeline" as const, icon: PiSquaresFour },
              ]).map(({ mode, icon: Icon }) => (
                <button key={mode} onClick={() => setViewMode(mode)}
                  aria-label={mode}
                  className="flex h-7 w-7 items-center justify-center rounded-lg transition-all"
                  style={viewMode === mode
                    ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                    : { color: "var(--muted-foreground)" }}>
                  <Icon className="size-3.5" />
                </button>
              ))}
            </div>
            <button onClick={() => setWalkInOpen(true)}
              className="flex items-center gap-2 rounded-full border border-border/60 px-4 py-2 font-sans text-[12px] font-semibold transition-colors hover:bg-muted">
              <PiUserPlus className="size-3.5" /> Walk-in
            </button>
            <button onClick={() => setNewOpen(true)}
              className="flex items-center gap-2 rounded-full px-5 py-2 font-sans text-[12px] font-bold transition-all hover:brightness-110"
              style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
              <PiCalendarPlus className="size-3.5" /> New Appointment
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-5 px-8 py-5">

        {/* ── KPI Strip ── */}
        <div className="grid grid-cols-4 gap-4 lg:grid-cols-8">
          <KpiCard label="Today Total"   value={kpis.total}       sub="appointments"      color="var(--foreground)" />
          <KpiCard label="Scheduled"     value={kpis.scheduled}   sub="upcoming"          color="oklch(0.55 0.15 250)" />
          <KpiCard label="Active"        value={kpis.consulting}  sub="in consultation"   color="var(--accent)"        pulse={kpis.consulting > 0} />
          <KpiCard label="Waiting"       value={kpis.waiting}     sub="checked-in"        color="oklch(0.62 0.16 80)" />
          <KpiCard label="Completed"     value={kpis.completed}   sub="today"             color="oklch(0.65 0.22 145)" delta={{ val: "+3 vs yesterday", up: true }} />
          <KpiCard label="No-shows"      value={kpis.noShow}      sub="today"             color={kpis.noShow > 2 ? "oklch(0.55 0.22 27)" : "var(--muted-foreground)"} />
          <KpiCard label="Avg Wait"      value={`${kpis.avgWait}m`} sub="per patient"     color="oklch(0.62 0.16 80)" />
          <KpiCard label="Utilization"   value={`${kpis.utilization}%`} sub="slot fill"   color="var(--accent)" />
        </div>

        {/* ── Main 3-Panel Grid ── */}
        <div className="grid grid-cols-12 gap-5">

          {/* ── Left: Doctor Schedule ── */}
          <div className="col-span-3 flex flex-col gap-3">
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Doctors Today
              </p>
              <div className="space-y-2">
                {DOCTORS.map(d => {
                  const sm = DR_STATUS_META[d.status];
                  const pct = d.todayTotal > 0 ? Math.round(d.completed / d.todayTotal * 100) : 0;
                  return (
                    <motion.button
                      key={d.id}
                      whileHover={SPRING_HOVER}
                      onClick={() => setDoctorFilter(f => f === d.id ? "all" : d.id)}
                      className="flex w-full flex-col gap-2 rounded-xl border p-3 text-left transition-colors"
                      style={doctorFilter === d.id
                        ? { borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 6%, var(--card))" }
                        : { borderColor: "var(--border)/60" }}>
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-black"
                          style={{ background: `color-mix(in oklch, ${sm.color} 18%, var(--muted))`, color: sm.color }}>
                          {d.avatar}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-sans text-[11px] font-bold text-foreground truncate">{d.name}</p>
                          <p className="font-sans text-[9px] text-muted-foreground">{d.specialty}</p>
                        </div>
                        <span className="flex h-2 w-2 shrink-0 rounded-full"
                          style={{ background: sm.color, boxShadow: d.status === "consulting" ? `0 0 5px ${sm.color}` : "none" }} />
                      </div>
                      {d.status !== "absent" && (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between">
                            <span className="font-sans text-[8.5px] text-muted-foreground">{d.completed}/{d.todayTotal} done</span>
                            <span className="font-mono text-[8.5px] font-bold" style={{ color: sm.color }}>{pct}%</span>
                          </div>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                            <motion.div className="h-full rounded-full"
                              style={{ background: sm.color }}
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.8, ease: "easeOut" }} />
                          </div>
                        </div>
                      )}
                      {d.status === "absent" && (
                        <span className="font-sans text-[9px] font-bold uppercase tracking-wide"
                          style={{ color: sm.color }}>Off Duty</span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
              {doctorFilter !== "all" && (
                <button onClick={() => setDoctorFilter("all")}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border border-border/50 py-2 font-sans text-[10.5px] font-semibold text-muted-foreground transition-colors hover:bg-muted">
                  <PiX className="size-3" /> Clear filter
                </button>
              )}
            </div>

            {/* Hourly load chart */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Hourly Load — Today
              </p>
              <ResponsiveContainer width="100%" height={120}>
                <BarChart data={HOURLY_DATA} barSize={10} barGap={2}>
                  <XAxis dataKey="hour" tick={{ fontSize: 8, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={1} />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "12px", fontSize: 10 }}
                    itemStyle={{ color: "var(--foreground)" }}
                    cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                  <Bar dataKey="booked" name="Booked" radius={[3, 3, 0, 0]}>
                    {HOURLY_DATA.map((_, i) => (
                      <Cell key={i} fill={`color-mix(in oklch, var(--accent) ${70 + i * 2}%, var(--muted))`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ── Center: Appointment Table ── */}
          <div className="col-span-6 flex flex-col gap-4">

            {/* Filter bar */}
            <div className="flex flex-col gap-3 rounded-2xl bg-card p-4">
              {/* Status tabs */}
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

              {/* Search + filters row */}
              <div className="flex items-center gap-2">
                <div className="flex flex-1 items-center gap-2 rounded-xl border border-border/50 bg-background px-3 py-2 focus-within:border-foreground/40 transition-colors">
                  <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground" />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="Patient name, Health ID, MRN…"
                    className="flex-1 bg-transparent font-sans text-[11.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none" />
                  {search && (
                    <button onClick={() => setSearch("")}>
                      <PiX className="size-3.5 text-muted-foreground" />
                    </button>
                  )}
                </div>
                {/* Visit type filter */}
                <select value={visitFilter} onChange={e => setVisitFilter(e.target.value as VisitType | "all")}
                  className="rounded-xl border border-border/50 bg-background px-3 py-2 font-sans text-[11px] text-foreground focus:border-foreground/40 focus:outline-none appearance-none cursor-pointer">
                  <option value="all">All Types</option>
                  {(["New","Follow-up","Referral","Emergency","Procedure","Telehealth"] as VisitType[]).map(v =>
                    <option key={v} value={v}>{v}</option>
                  )}
                </select>
                <button className="flex items-center gap-1.5 rounded-xl border border-border/50 bg-background px-3 py-2 font-sans text-[11px] text-muted-foreground hover:bg-muted transition-colors">
                  <PiPrinter className="size-3.5" /> Print
                </button>
              </div>
            </div>

            {/* Appointment list */}
            <div className="flex-1 rounded-2xl bg-card overflow-hidden">
              {/* Table header */}
              <div className="grid grid-cols-[40px_60px_1fr_1fr_80px_90px_64px] items-center gap-3 border-b border-border/40 px-4 py-3">
                {["#","Time","Patient","Doctor","Type","Status",""].map((h, i) => (
                  <p key={i} className="font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/40">{h}</p>
                ))}
              </div>

              {/* Rows */}
              <div className="divide-y divide-border/25">
                <AnimatePresence initial={false}>
                  {filtered.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-16 text-center">
                      <PiCalendarBlank className="size-10 text-muted-foreground/25" />
                      <p className="font-sans text-[12px] text-muted-foreground">No appointments match the current filters</p>
                    </div>
                  ) : (
                    filtered.map(a => {
                      const doctor = DOCTORS.find(d => d.id === a.doctorId);
                      const sm = STATUS_META[a.status];
                      const isPriority = a.priority !== "routine";
                      return (
                        <motion.div key={a.id}
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.15 }}
                          className={`group grid grid-cols-[40px_60px_1fr_1fr_80px_90px_64px] items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30 cursor-pointer ${isPriority ? "border-l-2" : ""}`}
                          style={{ borderLeftColor: isPriority ? (a.priority === "emergency" ? "oklch(0.55 0.22 27)" : "oklch(0.62 0.16 38)") : undefined }}
                          onClick={() => setDetailAppt(a)}>

                          {/* Token */}
                          <div className="flex h-7 w-7 items-center justify-center rounded-full font-mono text-[9px] font-black"
                            style={{ background: "color-mix(in oklch, var(--accent) 10%, var(--muted))", color: "var(--accent)" }}>
                            {a.token}
                          </div>

                          {/* Time */}
                          <div>
                            <p className="font-mono text-[11px] font-bold text-foreground">{a.time}</p>
                            {a.waitMins != null && a.waitMins > 0 && (
                              <p className="font-sans text-[8.5px] text-muted-foreground">{a.waitMins}m wait</p>
                            )}
                          </div>

                          {/* Patient */}
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[8.5px] font-black"
                              style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--muted))", color: "var(--accent)" }}>
                              {initials(a.patientName)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-sans text-[11.5px] font-bold text-foreground truncate leading-tight">{a.patientName}</p>
                              <p className="font-mono text-[8.5px] text-muted-foreground">{a.age}y · {a.gender}</p>
                            </div>
                          </div>

                          {/* Doctor */}
                          <div className="min-w-0">
                            <p className="font-sans text-[11px] font-semibold text-foreground truncate leading-tight">{doctor?.name ?? "—"}</p>
                            <p className="font-sans text-[8.5px] text-muted-foreground truncate">{a.specialty}</p>
                          </div>

                          {/* Visit type */}
                          <span className="inline-flex w-fit items-center rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold"
                            style={{ background: `color-mix(in oklch, ${VISIT_COLORS[a.visitType]} 12%, var(--card))`, color: VISIT_COLORS[a.visitType] }}>
                            {a.visitType}
                          </span>

                          {/* Status */}
                          <StatusBadge status={a.status} />

                          {/* Actions */}
                          <div className="flex items-center justify-end gap-1 relative">
                            {a.status === "consulting" && (
                              <span className="flex h-1.5 w-1.5 animate-pulse rounded-full"
                                style={{ background: "var(--accent)" }} />
                            )}
                            <button
                              onClick={e => { e.stopPropagation(); setOpenMenuId(id => id === a.id ? null : a.id); }}
                              aria-label="Actions"
                              className="flex h-7 w-7 items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-muted">
                              <PiDotsThreeVertical className="size-3.5" />
                            </button>
                            <AnimatePresence>
                              {openMenuId === a.id && (
                                <ActionMenu
                                  appt={a}
                                  onAction={handleAction}
                                  onClose={() => setOpenMenuId(null)}
                                />
                              )}
                            </AnimatePresence>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </AnimatePresence>
              </div>

              {/* Footer */}
              <div className="border-t border-border/30 px-4 py-3">
                <p className="font-sans text-[9.5px] text-muted-foreground">
                  Showing <span className="font-bold text-foreground">{filtered.length}</span> of{" "}
                  <span className="font-bold text-foreground">{appts.length}</span> appointments
                </p>
              </div>
            </div>
          </div>

          {/* ── Right: Quick Info ── */}
          <div className="col-span-3 flex flex-col gap-4">

            {/* Weekly trend */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Weekly Volume
              </p>
              <ResponsiveContainer width="100%" height={100}>
                <AreaChart data={WEEKLY_DATA}>
                  <defs>
                    <linearGradient id="wkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="var(--accent)" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" tick={{ fontSize: 8, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "12px", fontSize: 10 }}
                    cursor={false} />
                  <Area type="monotone" dataKey="appts" name="Appointments"
                    stroke="var(--accent)" strokeWidth={2}
                    fill="url(#wkGrad)" dot={{ fill: "var(--accent)", r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Status breakdown */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Status Breakdown
              </p>
              <div className="space-y-2.5">
                {([
                  { key: "completed",  label: "Completed"  },
                  { key: "consulting", label: "Consulting" },
                  { key: "waiting",    label: "Waiting"    },
                  { key: "scheduled",  label: "Scheduled"  },
                  { key: "cancelled",  label: "Cancelled"  },
                  { key: "no-show",    label: "No Show"    },
                ] as { key: ApptStatus; label: string }[]).map(({ key, label }) => {
                  const cnt = tabCounts[key] ?? 0;
                  const pct = Math.round(cnt / appts.length * 100);
                  const { color } = STATUS_META[key];
                  return (
                    <div key={key} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-sans text-[10px] text-foreground/70">{label}</span>
                        <span className="font-mono text-[10px] font-bold" style={{ color }}>{cnt}</span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                        <motion.div className="h-full rounded-full"
                          style={{ background: color }}
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top doctors */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Top Doctors Today
              </p>
              <div className="space-y-2">
                {[...DOCTORS]
                  .sort((a, b) => b.todayTotal - a.todayTotal)
                  .slice(0, 5)
                  .map((d, i) => {
                    const sm = DR_STATUS_META[d.status];
                    return (
                      <div key={d.id} className="flex items-center gap-2.5">
                        <span className="font-mono text-[9px] font-black text-muted-foreground/50 w-3">{i + 1}</span>
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[8px] font-black"
                          style={{ background: `color-mix(in oklch, ${sm.color} 18%, var(--muted))`, color: sm.color }}>
                          {d.avatar}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-sans text-[10.5px] font-semibold text-foreground truncate">{d.name}</p>
                          <p className="font-sans text-[8.5px] text-muted-foreground">{d.specialty}</p>
                        </div>
                        <span className="font-mono text-[11px] font-black">{d.todayTotal}</span>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Upcoming — next 3 */}
            <div className="rounded-2xl bg-card p-5">
              <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                Upcoming Next
              </p>
              <div className="space-y-2.5">
                {appts
                  .filter(a => a.status === "scheduled")
                  .sort((a, b) => a.time.localeCompare(b.time))
                  .slice(0, 4)
                  .map(a => (
                    <button key={a.id}
                      onClick={() => setDetailAppt(a)}
                      className="flex w-full items-center gap-3 rounded-xl border border-border/40 px-3 py-2.5 text-left transition-colors hover:bg-muted">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-black"
                        style={{ background: "color-mix(in oklch, var(--accent) 10%, var(--muted))", color: "var(--accent)" }}>
                        {initials(a.patientName)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-sans text-[11px] font-bold text-foreground truncate">{a.patientName}</p>
                        <p className="font-sans text-[9px] text-muted-foreground truncate">{DOCTORS.find(d => d.id === a.doctorId)?.name}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-[10px] font-bold" style={{ color: "var(--accent)" }}>{a.time}</p>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Analytics Row ── */}
        <div className="grid grid-cols-3 gap-5 pb-8">
          {/* No-show trend */}
          <div className="rounded-2xl bg-card p-5">
            <p className="mb-1 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              No-Show Trend — This Week
            </p>
            <p className="mb-3 font-mono text-[11px] font-bold" style={{ color: "oklch(0.55 0.22 27)" }}>
              Avg {Math.round(WEEKLY_DATA.reduce((s, d) => s + d.noShows, 0) / WEEKLY_DATA.length * 10) / 10} / day
            </p>
            <ResponsiveContainer width="100%" height={80}>
              <LineChart data={WEEKLY_DATA}>
                <XAxis dataKey="day" tick={{ fontSize: 8, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                <YAxis hide />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "12px", fontSize: 10 }} cursor={false} />
                <Line type="monotone" dataKey="noShows" name="No Shows"
                  stroke="oklch(0.55 0.22 27)" strokeWidth={2} dot={{ fill: "oklch(0.55 0.22 27)", r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Visit type distribution */}
          <div className="rounded-2xl bg-card p-5">
            <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              Visit Type Distribution
            </p>
            {(["New","Follow-up","Referral","Emergency","Procedure","Telehealth"] as VisitType[]).map(vt => {
              const cnt = appts.filter(a => a.visitType === vt).length;
              if (cnt === 0) return null;
              const pct = Math.round(cnt / appts.length * 100);
              return (
                <div key={vt} className="mb-2 flex items-center gap-3">
                  <span className="w-[72px] font-sans text-[9.5px] text-foreground/70 shrink-0">{vt}</span>
                  <div className="flex-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <motion.div className="h-full rounded-full"
                      style={{ background: VISIT_COLORS[vt] }}
                      initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }} />
                  </div>
                  <span className="font-mono text-[9px] font-bold w-6 text-right" style={{ color: VISIT_COLORS[vt] }}>{pct}%</span>
                </div>
              );
            })}
          </div>

          {/* Slot utilization by hour */}
          <div className="rounded-2xl bg-card p-5">
            <p className="mb-1 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              Slot Utilization — Hourly
            </p>
            <p className="mb-3 font-mono text-[11px] font-bold" style={{ color: "var(--accent)" }}>
              Peak: 09:00–11:00
            </p>
            <ResponsiveContainer width="100%" height={80}>
              <BarChart data={HOURLY_DATA} barSize={12}>
                <XAxis dataKey="hour" tick={{ fontSize: 7, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={1} />
                <YAxis hide />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "12px", fontSize: 10 }} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                <Bar dataKey="booked" name="Booked" radius={[3, 3, 0, 0]}>
                  {HOURLY_DATA.map((_, i) => (
                    <Cell key={i} fill={i >= 1 && i <= 3 ? "var(--accent)" : "color-mix(in oklch, var(--accent) 40%, var(--muted))"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ── Drawers ── */}
      <ApptDetailDrawer
        appt={detailAppt}
        onClose={() => setDetailAppt(null)}
        onAction={handleAction}
      />
      <NewApptDrawer
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onSubmit={() => setNewOpen(false)}
      />
      <WalkInDrawer
        open={walkInOpen}
        onClose={() => setWalkInOpen(false)}
        onSubmit={() => setWalkInOpen(false)}
        doctors={walkInDoctors}
        source="Appointments"
      />

      {/* Click-away for action menus */}
      {openMenuId && (
        <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
      )}
    </div>
  );
}
