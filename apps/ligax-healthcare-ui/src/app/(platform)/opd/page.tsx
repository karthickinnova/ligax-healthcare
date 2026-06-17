"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell,
} from "recharts";
import {
  PiClock, PiUser, PiStethoscope, PiCheckCircle, PiX,
  PiArrowRight, PiCalendar, PiPlus, PiBell, PiWarning,
  PiArrowCounterClockwise, PiPause, PiPlay,
  PiMagnifyingGlass, PiCaretDown, PiCheck, PiPhone,
  PiChartBar, PiHourglass, PiUserCircle, PiDoor,
  PiLightningA, PiArrowsDownUp, PiHeartbeat,
} from "react-icons/pi";
import { PANEL_SPRING } from "@/lib/motion";
import { WalkInDrawer, type WalkInForm } from "@/components/patients/walk-in-drawer";
import { NursingNotesGrid } from "@/components/clinical/nursing-notes-grid";

// ─── Types ────────────────────────────────────────────────────────────────────

type ApptStatus = "waiting" | "consulting" | "completed" | "no-show" | "cancelled" | "rescheduled";
type DoctorStatus = "available" | "consulting" | "break" | "absent";
type Priority = "routine" | "urgent" | "emergency";
type VisitType = "New" | "Follow-up" | "Referral" | "Emergency";

interface Appt {
  id: string;
  token: number;
  patientName: string;
  age: number;
  gender: "M" | "F";
  mrn: string;
  doctor: string;
  specialty: string;
  room: string;
  scheduledTime: string;
  arrivalTime?: string;
  consultStart?: string;
  consultEnd?: string;
  status: ApptStatus;
  visitType: VisitType;
  chiefComplaint: string;
  priority: Priority;
  isNew: boolean;
  cancelReason?: string;
  rescheduleDate?: string;
  waitMins?: number;
}

interface Doctor {
  name: string;
  specialty: string;
  room: string;
  status: DoctorStatus;
  currentToken?: number;
  currentPatient?: string;
  currentComplaint?: string;
  consultStart?: string;
  avgConsultMins: number;
  completedToday: number;
  totalToday: number;
  breakUntil?: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const DOCTORS: Doctor[] = [
  { name: "Dr. Kavya Reddy",    specialty: "Endocrinology",    room: "OPD-101", status: "consulting",  currentToken: 12, currentPatient: "Ananya Sharma",  currentComplaint: "T2DM – glycemic control",         consultStart: "11:00", avgConsultMins: 14, completedToday: 8,  totalToday: 18 },
  { name: "Dr. Aryan Kapoor",   specialty: "Cardiology",       room: "OPD-102", status: "available",   avgConsultMins: 18, completedToday: 6,  totalToday: 14 },
  { name: "Dr. Suresh Pillai",  specialty: "Pulmonology",      room: "OPD-103", status: "consulting",  currentToken: 9,  currentPatient: "Ramesh Kumar",   currentComplaint: "COPD – BiPAP compliance",         consultStart: "10:45", avgConsultMins: 16, completedToday: 7,  totalToday: 12 },
  { name: "Dr. Priya Sharma",   specialty: "Obstetrics",       room: "OPD-104", status: "break",       breakUntil: "15:30", avgConsultMins: 20, completedToday: 10, totalToday: 16 },
  { name: "Dr. Ravi Menon",     specialty: "General Medicine", room: "OPD-105", status: "consulting",  currentToken: 7,  currentPatient: "Liu Wei",        currentComplaint: "Liver cirrhosis – MELD review",   consultStart: "10:22", avgConsultMins: 12, completedToday: 14, totalToday: 22 },
  { name: "Dr. Deepa Krishnan", specialty: "Radiology",        room: "OPD-106", status: "available",   avgConsultMins: 10, completedToday: 5,  totalToday: 10 },
  { name: "Dr. Samuel Okafor",  specialty: "Orthopedics",      room: "OPD-107", status: "absent",      avgConsultMins: 20, completedToday: 0,  totalToday: 8  },
  { name: "Dr. Lisa Hernandez", specialty: "Gynecology",       room: "OPD-108", status: "consulting",  currentToken: 15, currentPatient: "Maria Santos",   currentComplaint: "32-wk ANC – GDM monitoring",      consultStart: "11:05", avgConsultMins: 18, completedToday: 9,  totalToday: 14 },
];

const TODAY_APPOINTMENTS: Appt[] = [
  { id: "A001", token: 1,  patientName: "Sunita Varma",      age: 52, gender: "F", mrn: "MRN-11201", doctor: "Dr. Kavya Reddy",    specialty: "Endocrinology",    room: "OPD-101", scheduledTime: "09:00", arrivalTime: "08:48", consultStart: "09:05", consultEnd: "09:19", status: "completed",  visitType: "Follow-up",  chiefComplaint: "Diabetes follow-up, HbA1c review",        priority: "routine",   isNew: false },
  { id: "A002", token: 2,  patientName: "Mohammed Iqbal",    age: 63, gender: "M", mrn: "MRN-11202", doctor: "Dr. Aryan Kapoor",   specialty: "Cardiology",       room: "OPD-102", scheduledTime: "09:15", arrivalTime: "09:10", consultStart: "09:18", consultEnd: "09:36", status: "completed",  visitType: "Follow-up",  chiefComplaint: "Post-MI follow-up, medication review",     priority: "routine",   isNew: false },
  { id: "A003", token: 3,  patientName: "Kaveri Krishnan",   age: 28, gender: "F", mrn: "MRN-11203", doctor: "Dr. Priya Sharma",   specialty: "Obstetrics",       room: "OPD-104", scheduledTime: "09:30", arrivalTime: "09:25", consultStart: "09:32", consultEnd: "09:54", status: "completed",  visitType: "Follow-up",  chiefComplaint: "28 wk ANC visit, GDM screening",           priority: "routine",   isNew: false },
  { id: "A004", token: 4,  patientName: "Arun Tiwari",       age: 44, gender: "M", mrn: "MRN-11204", doctor: "Dr. Ravi Menon",     specialty: "General Medicine", room: "OPD-105", scheduledTime: "09:30", arrivalTime: "09:28", consultStart: "09:33", consultEnd: "09:45", status: "completed",  visitType: "New",        chiefComplaint: "Persistent headache, fatigue × 2 wks",     priority: "routine",   isNew: true  },
  { id: "A005", token: 5,  patientName: "Fathima Begum",     age: 38, gender: "F", mrn: "MRN-11205", doctor: "Dr. Suresh Pillai",  specialty: "Pulmonology",      room: "OPD-103", scheduledTime: "09:45", arrivalTime: "09:40", consultStart: "09:50", consultEnd: "10:08", status: "completed",  visitType: "Follow-up",  chiefComplaint: "Asthma review, spirometry results",         priority: "routine",   isNew: false },
  { id: "A006", token: 6,  patientName: "Nikhil Joshi",      age: 55, gender: "M", mrn: "MRN-11206", doctor: "Dr. Kavya Reddy",    specialty: "Endocrinology",    room: "OPD-101", scheduledTime: "10:00", arrivalTime: "09:55", consultStart: "10:04", consultEnd: "10:18", status: "completed",  visitType: "Follow-up",  chiefComplaint: "Thyroid check, TSH results",                priority: "routine",   isNew: false },
  { id: "A007", token: 7,  patientName: "Liu Wei",           age: 49, gender: "M", mrn: "MRN-11207", doctor: "Dr. Ravi Menon",     specialty: "General Medicine", room: "OPD-105", scheduledTime: "10:00", arrivalTime: "09:58", consultStart: "10:22", status: "consulting", visitType: "Follow-up",  chiefComplaint: "Liver cirrhosis – MELD score review",       priority: "urgent",    isNew: false, waitMins: 24 },
  { id: "A008", token: 8,  patientName: "Elena Rossi",       age: 34, gender: "F", mrn: "MRN-11208", doctor: "Dr. Lisa Hernandez", specialty: "Gynecology",       room: "OPD-108", scheduledTime: "10:15", arrivalTime: "10:08", consultStart: "10:20", consultEnd: "10:40", status: "completed",  visitType: "New",        chiefComplaint: "Irregular menstrual cycle, PCOS query",     priority: "routine",   isNew: true  },
  { id: "A009", token: 9,  patientName: "Ramesh Kumar",      age: 68, gender: "M", mrn: "MRN-11209", doctor: "Dr. Suresh Pillai",  specialty: "Pulmonology",      room: "OPD-103", scheduledTime: "10:15", arrivalTime: "10:10", consultStart: "10:45", status: "consulting", visitType: "Follow-up",  chiefComplaint: "COPD – BiPAP compliance review, ABG",       priority: "urgent",    isNew: false, waitMins: 35 },
  { id: "A010", token: 10, patientName: "Aisha Mohammed",    age: 29, gender: "F", mrn: "MRN-11210", doctor: "Dr. Aryan Kapoor",   specialty: "Cardiology",       room: "OPD-102", scheduledTime: "10:30", status: "no-show",    visitType: "Follow-up",  chiefComplaint: "Palpitations, Holter review",               priority: "routine",   isNew: false },
  { id: "A011", token: 11, patientName: "Yusuf Bello",       age: 47, gender: "M", mrn: "MRN-11211", doctor: "Dr. Ravi Menon",     specialty: "General Medicine", room: "OPD-105", scheduledTime: "10:30", arrivalTime: "10:25", status: "waiting",    visitType: "New",        chiefComplaint: "Chest pain on exertion, shortness of breath", priority: "urgent",  isNew: true,  waitMins: 42 },
  { id: "A012", token: 12, patientName: "Ananya Sharma",     age: 43, gender: "F", mrn: "MRN-11212", doctor: "Dr. Kavya Reddy",    specialty: "Endocrinology",    room: "OPD-101", scheduledTime: "10:45", arrivalTime: "10:40", consultStart: "11:00", status: "consulting", visitType: "Follow-up",  chiefComplaint: "T2DM – post-admission glycemic control",    priority: "routine",   isNew: false, waitMins: 20 },
  { id: "A013", token: 13, patientName: "Nadia Petrov",      age: 41, gender: "F", mrn: "MRN-11213", doctor: "Dr. Deepa Krishnan", specialty: "Radiology",        room: "OPD-106", scheduledTime: "10:45", arrivalTime: "10:38", status: "waiting",    visitType: "Referral",   chiefComplaint: "Breast lump – ultrasound + mammography review", priority: "urgent", isNew: true, waitMins: 28 },
  { id: "A014", token: 14, patientName: "Carlos Rivera",     age: 58, gender: "M", mrn: "MRN-11214", doctor: "Dr. Aryan Kapoor",   specialty: "Cardiology",       room: "OPD-102", scheduledTime: "11:00", arrivalTime: "10:55", status: "waiting",    visitType: "Follow-up",  chiefComplaint: "Hypertension, medication titration",         priority: "routine",   isNew: false, waitMins: 18 },
  { id: "A015", token: 15, patientName: "Maria Santos",      age: 29, gender: "F", mrn: "MRN-11215", doctor: "Dr. Lisa Hernandez", specialty: "Gynecology",       room: "OPD-108", scheduledTime: "11:00", arrivalTime: "10:50", consultStart: "11:05", status: "consulting", visitType: "Follow-up",  chiefComplaint: "32-week ANC – GDM monitoring, fetal kick", priority: "routine",   isNew: false, waitMins: 15 },
  { id: "A016", token: 16, patientName: "Prakash Nair",      age: 66, gender: "M", mrn: "MRN-11216", doctor: "Dr. Ravi Menon",     specialty: "General Medicine", room: "OPD-105", scheduledTime: "11:15", status: "cancelled",  visitType: "Follow-up",  chiefComplaint: "Hypertension + CKD follow-up",              priority: "routine",   isNew: false, cancelReason: "Patient called – travel" },
  { id: "A017", token: 17, patientName: "James Okonkwo",     age: 39, gender: "M", mrn: "MRN-11217", doctor: "Dr. Suresh Pillai",  specialty: "Pulmonology",      room: "OPD-103", scheduledTime: "11:15", arrivalTime: "11:10", status: "waiting",    visitType: "New",        chiefComplaint: "Chronic cough × 6 weeks, hemoptysis",       priority: "urgent",    isNew: true,  waitMins: 12 },
  { id: "A018", token: 18, patientName: "Deepa Menon",       age: 53, gender: "F", mrn: "MRN-11218", doctor: "Dr. Kavya Reddy",    specialty: "Endocrinology",    room: "OPD-101", scheduledTime: "11:30", status: "waiting",    visitType: "Follow-up",  chiefComplaint: "Hypothyroidism – Levothyroxine dose review", priority: "routine",   isNew: false, waitMins: 8  },
  { id: "A019", token: 19, patientName: "Olusegun Adeyemi",  age: 72, gender: "M", mrn: "MRN-11219", doctor: "Dr. Aryan Kapoor",   specialty: "Cardiology",       room: "OPD-102", scheduledTime: "11:30", status: "waiting",    visitType: "Referral",   chiefComplaint: "Referred from GP – progressive exertional dyspnea", priority: "urgent", isNew: true, waitMins: 5 },
  { id: "A020", token: 20, patientName: "Sanya Mehta",       age: 24, gender: "F", mrn: "MRN-11220", doctor: "Dr. Lisa Hernandez", specialty: "Gynecology",       room: "OPD-108", scheduledTime: "11:45", status: "rescheduled",visitType: "New",        chiefComplaint: "Fertility counselling, PCOS",               priority: "routine",   isNew: true,  rescheduleDate: "2026-05-23 10:30" },
  { id: "A021", token: 21, patientName: "Hiroshi Tanaka",    age: 60, gender: "M", mrn: "MRN-11221", doctor: "Dr. Ravi Menon",     specialty: "General Medicine", room: "OPD-105", scheduledTime: "11:45", status: "waiting",    visitType: "Follow-up",  chiefComplaint: "Rheumatoid arthritis – DMARDs review",      priority: "routine",   isNew: false, waitMins: 3  },
  { id: "A022", token: 22, patientName: "Amara Diallo",      age: 31, gender: "F", mrn: "MRN-11222", doctor: "Dr. Deepa Krishnan", specialty: "Radiology",        room: "OPD-106", scheduledTime: "12:00", status: "waiting",    visitType: "New",        chiefComplaint: "Abdominal pain, query appendiceal mass",     priority: "urgent",    isNew: true,  waitMins: 0  },
  { id: "A023", token: 23, patientName: "Sven Karlsson",     age: 48, gender: "M", mrn: "MRN-11223", doctor: "Dr. Aryan Kapoor",   specialty: "Cardiology",       room: "OPD-102", scheduledTime: "12:00", status: "cancelled",  visitType: "Follow-up",  chiefComplaint: "Echo follow-up – dilated cardiomyopathy",   priority: "routine",   isNew: false, cancelReason: "Rescheduled by clinic – doctor unavailable" },
  { id: "A024", token: 24, patientName: "Preethi Rao",       age: 36, gender: "F", mrn: "MRN-11224", doctor: "Dr. Kavya Reddy",    specialty: "Endocrinology",    room: "OPD-101", scheduledTime: "14:00", status: "rescheduled",visitType: "Follow-up",  chiefComplaint: "T1DM insulin pump review",                  priority: "routine",   isNew: false, rescheduleDate: "2026-05-22 09:30" },
  { id: "A025", token: 25, patientName: "David O'Brien",     age: 55, gender: "M", mrn: "MRN-11225", doctor: "Dr. Suresh Pillai",  specialty: "Pulmonology",      room: "OPD-103", scheduledTime: "14:00", status: "waiting",    visitType: "Follow-up",  chiefComplaint: "Post-AECOPD discharge review, PFT results", priority: "routine",   isNew: false, waitMins: 0  },
  { id: "A026", token: 26, patientName: "Nalini Sundaram",   age: 45, gender: "F", mrn: "MRN-11226", doctor: "Dr. Samuel Okafor",  specialty: "Orthopedics",      room: "OPD-107", scheduledTime: "14:30", status: "cancelled",  visitType: "New",        chiefComplaint: "Knee pain, r/o meniscal tear",               priority: "routine",   isNew: true,  cancelReason: "Doctor absent – rescheduled next week" },
  { id: "A027", token: 27, patientName: "Eugene Park",       age: 67, gender: "M", mrn: "MRN-11227", doctor: "Dr. Ravi Menon",     specialty: "General Medicine", room: "OPD-105", scheduledTime: "14:30", status: "waiting",    visitType: "Follow-up",  chiefComplaint: "T2DM + HTN multi-morbidity review",         priority: "routine",   isNew: false, waitMins: 0  },
  { id: "A028", token: 28, patientName: "Fatou Diop",        age: 22, gender: "F", mrn: "MRN-11228", doctor: "Dr. Lisa Hernandez", specialty: "Gynecology",       room: "OPD-108", scheduledTime: "14:45", status: "waiting",    visitType: "New",        chiefComplaint: "Menorrhagia, dysmenorrhea",                  priority: "routine",   isNew: true,  waitMins: 0  },
  { id: "A029", token: 0,  patientName: "Walk-in",           age: 35, gender: "M", mrn: "WALK-IN",   doctor: "Dr. Ravi Menon",     specialty: "General Medicine", room: "OPD-105", scheduledTime: "11:35", arrivalTime: "11:35", status: "waiting",    visitType: "Emergency",  chiefComplaint: "Sudden severe abdominal pain",               priority: "emergency", isNew: true,  waitMins: 6  },
];

const HOURLY_DATA = [
  { hour: "08:00", patients: 2  },
  { hour: "09:00", patients: 8  },
  { hour: "10:00", patients: 14 },
  { hour: "11:00", patients: 11 },
  { hour: "12:00", patients: 6  },
  { hour: "13:00", patients: 3  },
  { hour: "14:00", patients: 9  },
  { hour: "15:00", patients: 7  },
  { hour: "16:00", patients: 4  },
];

const AILMENT_DATA = [
  { name: "Diabetes / Endocrine",   count: 7  },
  { name: "Cardiac / HTN",          count: 6  },
  { name: "Pulmonary / Respiratory",count: 5  },
  { name: "General Medicine",       count: 7  },
  { name: "Obs / Gynae",            count: 5  },
  { name: "Oncology / Radiology",   count: 3  },
  { name: "Orthopedics",            count: 1  },
];

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_META: Record<ApptStatus, { label: string; color: string; bg: string }> = {
  waiting:     { label: "Waiting",     color: "oklch(0.62 0.16 80)",  bg: "oklch(0.62 0.16 80 / 0.12)"  },
  consulting:  { label: "Consulting",  color: "var(--accent)",         bg: "color-mix(in oklch, var(--accent) 12%, transparent)" },
  completed:   { label: "Completed",   color: "oklch(0.50 0.12 170)", bg: "oklch(0.50 0.12 170 / 0.12)"  },
  "no-show":   { label: "No-show",     color: "oklch(0.55 0.22 27)",  bg: "oklch(0.55 0.22 27 / 0.12)"   },
  cancelled:   { label: "Cancelled",   color: "oklch(0.50 0.00 0)",   bg: "oklch(0.50 0.00 0 / 0.08)"    },
  rescheduled: { label: "Rescheduled", color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.12)"  },
};

const PRIORITY_META: Record<Priority, { label: string; color: string }> = {
  routine:   { label: "Routine",   color: "var(--muted-foreground)" },
  urgent:    { label: "Urgent",    color: "oklch(0.62 0.16 38)"     },
  emergency: { label: "Emergency", color: "oklch(0.55 0.22 27)"     },
};

const DR_STATUS_META: Record<DoctorStatus, { label: string; color: string }> = {
  available:  { label: "Available",  color: "oklch(0.50 0.12 170)" },
  consulting: { label: "Consulting", color: "var(--accent)"         },
  break:      { label: "On Break",   color: "oklch(0.62 0.16 80)"  },
  absent:     { label: "Off Duty",    color: "oklch(0.50 0.00 0)"   },
};

// ─── Tab config ───────────────────────────────────────────────────────────────

type FilterTab = "all" | ApptStatus;
const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "all",         label: "All"         },
  { key: "waiting",     label: "Waiting"     },
  { key: "consulting",  label: "Consulting"  },
  { key: "completed",   label: "Completed"   },
  { key: "no-show",     label: "No-show"     },
  { key: "cancelled",   label: "Cancelled"   },
  { key: "rescheduled", label: "Rescheduled" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function liveClock() {
  return new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function StatusChip({ status }: { status: ApptStatus }) {
  const m = STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-[9.5px] font-bold uppercase tracking-[0.08em]"
      style={{ color: m.color, background: m.bg }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}

function PriorityDot({ priority }: { priority: Priority }) {
  if (priority === "routine") return null;
  return (
    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-sans text-[8px] font-black"
      style={{ background: PRIORITY_META[priority].color, color: "#fff" }}>
      {priority === "emergency" ? "!" : "↑"}
    </span>
  );
}

// ─── Doctor room card ─────────────────────────────────────────────────────────

function RoomCard({ d }: { d: Doctor }) {
  const sm = DR_STATUS_META[d.status];
  const pct = d.totalToday > 0 ? Math.round((d.completedToday / d.totalToday) * 100) : 0;
  const isConsulting = d.status === "consulting";
  const isAvailable  = d.status === "available";
  const initials = d.name.replace("Dr. ", "").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="relative flex w-[218px] shrink-0 flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-md"
      style={{
        borderColor: isConsulting
          ? "color-mix(in oklch, var(--accent) 35%, var(--border))"
          : "var(--border)",
      }}>

      {/* Status stripe */}
      <div className="h-[3px] w-full" style={{ background: sm.color }} />

      {/* Room header */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2.5">
        <div className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              background: sm.color,
              boxShadow: isConsulting ? `0 0 6px ${sm.color}` : "none",
              animation: isConsulting ? "pulse 2s infinite" : "none",
            }}
          />
          <span className="font-sans text-[9px] font-black uppercase tracking-[0.18em]" style={{ color: sm.color }}>
            {sm.label}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <PiDoor className="size-3.5 text-muted-foreground/60" />
          <span className="font-mono text-[10px] font-bold text-muted-foreground">{d.room}</span>
        </div>
      </div>

      {/* Doctor */}
      <div className="flex items-center gap-3 border-b border-border/30 px-4 pb-3.5">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-black"
          style={{
            background: `color-mix(in oklch, ${sm.color} 18%, var(--muted))`,
            color: sm.color,
          }}>
          {initials}
        </div>
        <div className="min-w-0">
          <p className="font-sans text-[12.5px] font-bold leading-tight text-foreground truncate">
            {d.name}
          </p>
          <p className="font-sans text-[9.5px] text-muted-foreground leading-tight">{d.specialty}</p>
        </div>
      </div>

      {/* Patient / status body */}
      <div className="flex-1 px-4 py-3">
        {isConsulting && d.currentPatient ? (
          <div className="space-y-1.5">
            <p className="font-sans text-[8px] font-bold uppercase tracking-[0.2em] text-foreground/30">Now Consulting</p>
            <div className="flex items-center gap-2">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-black"
                style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                T{d.currentToken}
              </span>
              <p className="font-sans text-[12.5px] font-bold text-foreground truncate">{d.currentPatient}</p>
            </div>
            {d.currentComplaint && (
              <p className="font-sans text-[9.5px] text-muted-foreground leading-snug line-clamp-2">{d.currentComplaint}</p>
            )}
            {d.consultStart && (
              <p className="flex items-center gap-1 font-mono text-[9px] text-muted-foreground/60">
                <PiClock className="size-3" /> Since {d.consultStart}
              </p>
            )}
          </div>
        ) : isAvailable ? (
          <div className="flex items-center gap-2 py-1">
            <span className="h-2 w-2 rounded-full animate-pulse" style={{ background: sm.color }} />
            <p className="font-sans text-[11px] font-semibold" style={{ color: sm.color }}>Ready for next patient</p>
          </div>
        ) : d.status === "break" ? (
          <div className="space-y-0.5">
            <p className="font-sans text-[8px] font-bold uppercase tracking-[0.2em] text-foreground/30">On Break</p>
            <p className="font-sans text-[12px] font-semibold text-foreground">
              {d.breakUntil ? `Resumes ${d.breakUntil}` : "Break in progress"}
            </p>
          </div>
        ) : (
          <p className="font-sans text-[11px] italic text-muted-foreground/50">Off duty today</p>
        )}
      </div>

      {/* Progress footer */}
      <div className="border-t border-border/30 px-4 pb-4 pt-3">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="font-sans text-[9px] text-muted-foreground">{d.completedToday} / {d.totalToday} consulted</span>
          <span className="font-mono text-[9.5px] font-bold" style={{ color: pct > 50 ? sm.color : "var(--muted-foreground)" }}>
            {pct}%
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full"
            initial={{ width: 0 }} animate={{ width: `${pct}%` }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            style={{ background: sm.color }}
          />
        </div>
        <p className="mt-1.5 font-sans text-[8.5px] text-muted-foreground/50">avg {d.avgConsultMins} min / consult</p>
      </div>
    </motion.div>
  );
}

function ConsultationRoomsStrip({ doctors, onManage }: { doctors: Doctor[]; onManage: () => void }) {
  const activeCount     = doctors.filter(d => d.status === "available" || d.status === "consulting").length;
  const consultingCount = doctors.filter(d => d.status === "consulting").length;
  const availableCount  = doctors.filter(d => d.status === "available").length;
  const breakCount      = doctors.filter(d => d.status === "break").length;
  const absentCount     = doctors.filter(d => d.status === "absent").length;

  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
        <div>
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">
            Consultation Rooms — Live
          </p>
          <p className="mt-0.5 font-display text-[18px] font-black leading-none tracking-[-0.02em] text-foreground">
            {activeCount} / {doctors.length}{" "}
            <span className="text-[13px] font-semibold text-muted-foreground">rooms active</span>
          </p>
        </div>
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-4">
            {[
              { label: "Consulting", count: consultingCount, color: "var(--accent)" },
              { label: "Available",  count: availableCount,  color: "oklch(0.50 0.12 170)" },
              { label: "Break",      count: breakCount,      color: "oklch(0.62 0.16 80)"  },
              { label: "Off Duty",   count: absentCount,     color: "oklch(0.50 0.00 0)"   },
            ].filter(x => x.count > 0).map(x => (
              <div key={x.label} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: x.color,
                  boxShadow: x.label === "Consulting" ? `0 0 5px ${x.color}` : "none" }} />
                <span className="font-sans text-[10px] font-semibold" style={{ color: x.color }}>
                  {x.count} {x.label}
                </span>
              </div>
            ))}
          </div>
          <button onClick={onManage}
            className="flex items-center gap-2 rounded-full border border-border/60 px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted shrink-0">
            <PiDoor className="size-3.5" /> Manage Rooms
          </button>
        </div>
      </div>

      {/* Horizontal scroll row */}
      <div
        className="flex gap-4 overflow-x-auto px-5 py-4">
        {doctors.map((d, i) => (
          <motion.div
            key={d.name}
            initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}>
            <RoomCard d={d} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Queue strip ──────────────────────────────────────────────────────────────

function QueueRow({ a, rank }: { a: Appt; rank?: number }) {
  const consulting = a.status === "consulting";
  const waitColor  = !a.waitMins ? "var(--muted-foreground)"
    : a.waitMins > 30 ? "oklch(0.55 0.22 27)"
    : a.waitMins > 15 ? "oklch(0.62 0.16 38)"
    : "oklch(0.50 0.12 170)";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      transition={{ duration: 0.18 }}
      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
      style={consulting ? { background: "color-mix(in oklch, var(--accent) 7%, transparent)" } : {}}>

      {/* Rank / token badge */}
      <div className="flex w-8 shrink-0 flex-col items-center gap-0.5">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full font-mono text-[10px] font-black"
          style={consulting
            ? { background: "var(--accent)", color: "var(--accent-foreground)", boxShadow: "0 0 8px color-mix(in oklch, var(--accent) 50%, transparent)" }
            : a.priority === "emergency"
              ? { background: "oklch(0.55 0.22 27)", color: "#fff" }
              : a.priority === "urgent"
                ? { background: "oklch(0.62 0.16 38 / 0.18)", color: "oklch(0.62 0.16 38)" }
                : { background: "var(--muted)", color: "var(--muted-foreground)" }}>
          {a.token === 0 ? "WI" : a.token}
        </span>
        {!consulting && rank !== undefined && (
          <span className="font-mono text-[8px] text-muted-foreground/50">#{rank}</span>
        )}
      </div>

      {/* Name + complaint */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="font-sans text-[12px] font-semibold text-foreground truncate">{a.patientName}</p>
          <PriorityDot priority={a.priority} />
          {a.isNew && (
            <span className="rounded-full px-1.5 font-sans text-[7.5px] font-black uppercase tracking-wide"
              style={{ background: "color-mix(in oklch, var(--accent) 10%, var(--card))", color: "var(--accent)" }}>
              New
            </span>
          )}
        </div>
        <p className="font-sans text-[9.5px] text-muted-foreground truncate leading-tight">{a.chiefComplaint}</p>
        <p className="font-sans text-[9px] text-muted-foreground/55 truncate">{a.room}</p>
      </div>

      {/* Right: doctor + wait */}
      <div className="shrink-0 text-right space-y-0.5">
        <p className="font-sans text-[10px] font-semibold text-foreground truncate max-w-[90px]">
          {a.doctor}
        </p>
        {consulting ? (
          <span className="flex items-center justify-end gap-1 font-sans text-[9px] font-bold" style={{ color: "var(--accent)" }}>
            <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: "var(--accent)" }} />
            In Room
          </span>
        ) : a.waitMins !== undefined ? (
          <p className="font-mono text-[10px] font-bold" style={{ color: waitColor }}>
            {a.waitMins}m
          </p>
        ) : (
          <p className="font-mono text-[9px] text-muted-foreground/40">—</p>
        )}
      </div>
    </motion.div>
  );
}

function QueuePanel({ appts }: { appts: Appt[] }) {
  const consulting = appts
    .filter(a => a.status === "consulting")
    .sort((a, b) => a.token - b.token);

  // Waiting sorted: emergency first → urgent → routine, then by shortest wait
  const waiting = appts
    .filter(a => a.status === "waiting")
    .sort((a, b) => {
      const pOrder: Record<Priority, number> = { emergency: 0, urgent: 1, routine: 2 };
      if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority];
      return (b.waitMins ?? 0) - (a.waitMins ?? 0); // longest waiting first = next up
    });

  const totalActive = consulting.length + waiting.length;
  const avgWait = waiting.length
    ? Math.round(waiting.reduce((s, a) => s + (a.waitMins ?? 0), 0) / waiting.length)
    : 0;

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-card">

      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
        <div>
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Live Queue</p>
          <p className="mt-0.5 font-display text-[18px] font-black leading-none tracking-[-0.02em] text-foreground">
            {totalActive} Active
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-[9px] font-bold"
            style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--card))", color: "var(--accent)" }}>
            <span className="h-2 w-2 rounded-full animate-pulse" style={{ background: "var(--accent)" }} />
            Live
          </span>
          {waiting.length > 0 && (
            <p className="font-mono text-[9px] text-muted-foreground">
              avg wait <span className="font-bold" style={{ color: avgWait > 20 ? "oklch(0.62 0.16 38)" : "var(--foreground)" }}>{avgWait}m</span>
            </p>
          )}
        </div>
      </div>

      <div className="max-h-[640px] overflow-y-auto">

        {/* ── Group 1: Currently Consulting ── */}
        {consulting.length > 0 && (
          <>
            <div className="sticky top-0 z-10 flex items-center gap-2 px-4 py-2"
              style={{ background: "color-mix(in oklch, var(--accent) 8%, var(--card))" }}>
              <span className="h-2 w-2 rounded-full animate-pulse" style={{ background: "var(--accent)" }} />
              <span className="font-sans text-[9px] font-black uppercase tracking-[0.2em]" style={{ color: "var(--accent)" }}>
                Consulting Now
              </span>
              <span className="ml-auto font-mono text-[9px] font-bold" style={{ color: "var(--accent)" }}>
                {consulting.length}
              </span>
            </div>
            <div className="divide-y divide-border/25">
              <AnimatePresence>
                {consulting.map(a => <QueueRow key={a.id} a={a} />)}
              </AnimatePresence>
            </div>
          </>
        )}

        {/* ── Group 2: Waiting — sorted by next up ── */}
        {waiting.length > 0 && (
          <>
            <div className="sticky top-0 z-10 flex items-center gap-2 border-t border-border/40 px-4 py-2 bg-card">
              <PiHourglass className="size-3 text-muted-foreground" />
              <span className="font-sans text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                Waiting — Next Up First
              </span>
              <span className="ml-auto font-mono text-[9px] font-bold text-muted-foreground">{waiting.length}</span>
            </div>
            <div className="divide-y divide-border/25">
              <AnimatePresence>
                {waiting.map((a, i) => <QueueRow key={a.id} a={a} rank={i + 1} />)}
              </AnimatePresence>
            </div>
          </>
        )}

        {totalActive === 0 && (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <PiCheckCircle className="size-7 text-muted-foreground/25" />
            <p className="font-sans text-[11px] text-muted-foreground/50">Queue is clear</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Appointment action menu ──────────────────────────────────────────────────

function ActionMenu({ appt, onClose, onAction }: {
  appt: Appt;
  onClose: () => void;
  onAction: (id: string, action: string) => void;
}) {
  const actions: { label: string; action: string; icon: React.ComponentType<{className?: string}>; color?: string }[] = [];
  if (appt.status === "waiting") {
    actions.push({ label: "Call In – Start Consultation", action: "start",    icon: PiPlay, color: "var(--accent)" });
    actions.push({ label: "Mark as No-show",              action: "no-show",  icon: PiX    });
    actions.push({ label: "Reschedule",                   action: "reschedule",icon: PiArrowCounterClockwise });
  }
  if (appt.status === "consulting") {
    actions.push({ label: "Complete Consultation", action: "complete", icon: PiCheckCircle, color: "oklch(0.50 0.12 170)" });
    actions.push({ label: "Refer to Specialist",  action: "refer",    icon: PiArrowRight });
  }
  if (appt.status === "completed") {
    actions.push({ label: "Book Follow-up",  action: "followup", icon: PiCalendar, color: "var(--accent)" });
    actions.push({ label: "View Full Chart", action: "chart",    icon: PiUserCircle });
  }
  if (appt.status === "no-show" || appt.status === "cancelled") {
    actions.push({ label: "Reschedule",      action: "reschedule", icon: PiArrowCounterClockwise, color: "var(--accent)" });
    actions.push({ label: "Contact Patient", action: "contact",   icon: PiPhone });
  }
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -4 }} transition={{ duration: 0.12 }}
      className="absolute right-0 top-full z-50 mt-1.5 w-52 overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl">
      <div className="h-[3px]" style={{ background: "var(--accent)" }} />
      <div className="py-1.5">
        {actions.map(a => (
          <button key={a.action} onClick={() => { onAction(appt.id, a.action); onClose(); }}
            className="flex w-full items-center gap-2.5 px-4 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted text-left"
            style={{ color: a.color ?? "var(--foreground)" }}>
            <a.icon className="size-3.5 shrink-0" />
            {a.label}
          </button>
        ))}
        <div className="mx-3 my-1 border-t border-border/40" />
        <button onClick={onClose} className="flex w-full items-center gap-2.5 px-4 py-2 font-sans text-[11px] text-muted-foreground transition-colors hover:bg-muted">
          <PiX className="size-3.5" /> Dismiss
        </button>
      </div>
    </motion.div>
  );
}

// ─── Room Management Drawer ───────────────────────────────────────────────────

const ALL_DOCTOR_NAMES = DOCTORS.map(d => d.name);

function RoomManagementDrawer({
  open, onClose, doctors, onUpdate,
}: {
  open: boolean;
  onClose: () => void;
  doctors: Doctor[];
  onUpdate: (updated: Doctor[]) => void;
}) {
  const [local, setLocal]     = useState<Doctor[]>([]);
  const [editId, setEditId]   = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newRoom, setNewRoom] = useState({ roomId: "", doctorName: "", specialty: "" });

  useEffect(() => {
    if (open) {
      setLocal(doctors.map(d => ({ ...d })));
      setEditId(null);
      setAddOpen(false);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open, doctors]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function updateDoctor(name: string, patch: Partial<Doctor>) {
    setLocal(prev => prev.map(d => d.name === name ? { ...d, ...patch } : d));
  }

  function removeRoom(name: string) {
    setLocal(prev => prev.filter(d => d.name !== name));
  }

  function addRoom() {
    if (!newRoom.roomId.trim() || !newRoom.doctorName.trim()) return;
    const fresh: Doctor = {
      name: newRoom.doctorName.trim(),
      specialty: newRoom.specialty.trim() || "General Medicine",
      room: newRoom.roomId.trim().toUpperCase(),
      status: "available",
      avgConsultMins: 15,
      completedToday: 0,
      totalToday: 0,
    };
    setLocal(prev => [...prev, fresh]);
    setNewRoom({ roomId: "", doctorName: "", specialty: "" });
    setAddOpen(false);
  }

  function save() {
    onUpdate(local);
    onClose();
  }

  const statusOptions: DoctorStatus[] = ["available", "consulting", "break", "absent"];

  const content = (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col bg-card shadow-2xl"
            onClick={e => e.stopPropagation()}>

            <div className="h-[3px]" style={{ background: "var(--accent)" }} />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/40 px-8 py-5">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">OPD · Configuration</p>
                <h2 className="mt-0.5 font-display text-[22px] font-black leading-none tracking-[-0.03em] text-foreground">
                  Room Management
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setAddOpen(v => !v)}
                  className="flex items-center gap-2 rounded-full border border-border/60 px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
                  <PiPlus className="size-3.5" /> Add Room
                </button>
                <button onClick={onClose} aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 text-muted-foreground transition-colors hover:bg-muted">
                  <PiX className="size-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-8 py-5 space-y-3">

              {/* Add room inline form */}
              <AnimatePresence>
                {addOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}
                    className="overflow-hidden">
                    <div className="rounded-2xl border-2 border-dashed px-5 py-5 space-y-4 mb-1"
                      style={{ borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 4%, var(--card))" }}>
                      <p className="font-sans text-[9.5px] font-black uppercase tracking-[0.2em]" style={{ color: "var(--accent)" }}>
                        New Room
                      </p>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="mb-1.5 block font-sans text-[10px] font-bold text-foreground/60">Room ID *</label>
                          <input value={newRoom.roomId} onChange={e => setNewRoom(n => ({ ...n, roomId: e.target.value }))}
                            placeholder="OPD-109"
                            className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                        </div>
                        <div>
                          <label className="mb-1.5 block font-sans text-[10px] font-bold text-foreground/60">Doctor Name *</label>
                          <input value={newRoom.doctorName} onChange={e => setNewRoom(n => ({ ...n, doctorName: e.target.value }))}
                            placeholder="Dr. First Last"
                            className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                        </div>
                        <div>
                          <label className="mb-1.5 block font-sans text-[10px] font-bold text-foreground/60">Specialty</label>
                          <input value={newRoom.specialty} onChange={e => setNewRoom(n => ({ ...n, specialty: e.target.value }))}
                            placeholder="e.g. Cardiology"
                            className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setAddOpen(false)}
                          className="rounded-full border border-border/60 px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
                          Cancel
                        </button>
                        <button onClick={addRoom}
                          disabled={!newRoom.roomId.trim() || !newRoom.doctorName.trim()}
                          className="rounded-full px-4 py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110 disabled:opacity-40"
                          style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                          Add Room
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Summary bar */}
              <div className="flex items-center gap-4 rounded-xl bg-muted/40 px-4 py-3">
                {(["consulting","available","break","absent"] as DoctorStatus[]).map(s => {
                  const cnt = local.filter(d => d.status === s).length;
                  if (!cnt) return null;
                  return (
                    <div key={s} className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ background: DR_STATUS_META[s].color }} />
                      <span className="font-sans text-[10px] font-semibold" style={{ color: DR_STATUS_META[s].color }}>
                        {cnt} {DR_STATUS_META[s].label}
                      </span>
                    </div>
                  );
                })}
                <span className="ml-auto font-mono text-[10px] text-muted-foreground">{local.length} rooms total</span>
              </div>

              {/* Room cards */}
              {local.map(d => {
                const sm      = DR_STATUS_META[d.status];
                const isEdit  = editId === d.name;
                const initials = d.name.replace("Dr. ", "").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
                const pct     = d.totalToday > 0 ? Math.round((d.completedToday / d.totalToday) * 100) : 0;

                return (
                  <motion.div key={d.name} layout transition={{ duration: 0.18 }}
                    className="overflow-hidden rounded-2xl border bg-card"
                    style={{ borderColor: isEdit ? "var(--accent)" : "var(--border)" }}>

                    {/* Status stripe */}
                    <div className="h-[3px]" style={{ background: sm.color }} />

                    {/* Row */}
                    <div className="flex items-center gap-4 px-5 py-4">
                      {/* Avatar */}
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-black"
                        style={{ background: `color-mix(in oklch, ${sm.color} 15%, var(--muted))`, color: sm.color }}>
                        {initials}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-sans text-[13px] font-bold text-foreground truncate">{d.name}</p>
                          <span className="font-mono text-[9px] font-bold rounded-full border border-border/50 px-2 py-0.5 text-muted-foreground shrink-0">
                            {d.room}
                          </span>
                        </div>
                        <p className="font-sans text-[10px] text-muted-foreground">{d.specialty}</p>
                      </div>

                      {/* Status badge */}
                      <span className="flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-[9.5px] font-bold shrink-0"
                        style={{ background: `color-mix(in oklch, ${sm.color} 12%, var(--card))`, color: sm.color }}>
                        <span className="h-2 w-2 rounded-full"
                          style={{ background: sm.color, boxShadow: d.status === "consulting" ? `0 0 5px ${sm.color}` : "none" }} />
                        {sm.label}
                      </span>

                      {/* Edit toggle */}
                      <button onClick={() => setEditId(isEdit ? null : d.name)}
                        className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-sans text-[10px] font-semibold transition-all hover:bg-muted shrink-0"
                        style={isEdit ? { borderColor: "var(--accent)", color: "var(--accent)" } : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                        {isEdit ? <PiCheck className="size-3" /> : <PiStethoscope className="size-3" />}
                        {isEdit ? "Done" : "Edit"}
                      </button>
                    </div>

                    {/* Consulting patient info */}
                    {d.status === "consulting" && d.currentPatient && (
                      <div className="mx-5 mb-3 flex items-center gap-3 rounded-xl px-4 py-2.5"
                        style={{ background: "color-mix(in oklch, var(--accent) 7%, var(--card))", border: "1px solid color-mix(in oklch, var(--accent) 25%, var(--border))" }}>
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-black"
                          style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                          T{d.currentToken}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="font-sans text-[11.5px] font-semibold text-foreground truncate">{d.currentPatient}</p>
                          {d.consultStart && <p className="font-mono text-[9px] text-muted-foreground">Since {d.consultStart}</p>}
                        </div>
                        <p className="font-sans text-[9px] text-muted-foreground/60 shrink-0 truncate max-w-[160px]">{d.currentComplaint}</p>
                      </div>
                    )}

                    {/* Quick action strip (outside edit mode) */}
                    {!isEdit && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-border/30 px-5 py-3">
                        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/30 mr-1">Quick:</p>
                        {d.status !== "available" && (
                          <button onClick={() => updateDoctor(d.name, { status: "available", currentPatient: undefined, currentToken: undefined, consultStart: undefined, breakUntil: undefined })}
                            className="rounded-full border border-border/50 px-3 py-1 font-sans text-[10px] font-semibold transition-colors hover:bg-muted"
                            style={{ color: "oklch(0.50 0.12 170)" }}>
                            → Available
                          </button>
                        )}
                        {d.status !== "break" && d.status !== "absent" && (
                          <button onClick={() => updateDoctor(d.name, { status: "break", breakUntil: "15:30", currentPatient: undefined, currentToken: undefined })}
                            className="rounded-full border border-border/50 px-3 py-1 font-sans text-[10px] font-semibold transition-colors hover:bg-muted"
                            style={{ color: "oklch(0.62 0.16 80)" }}>
                            → Break
                          </button>
                        )}
                        {d.status !== "absent" && (
                          <button onClick={() => updateDoctor(d.name, { status: "absent", currentPatient: undefined, currentToken: undefined, breakUntil: undefined })}
                            className="rounded-full border border-border/50 px-3 py-1 font-sans text-[10px] font-semibold transition-colors hover:bg-muted"
                            style={{ color: "oklch(0.50 0.00 0)" }}>
                            → Off Duty
                          </button>
                        )}
                        <div className="ml-auto flex items-center gap-3 text-muted-foreground/50">
                          <span className="font-sans text-[9px]">{d.completedToday}/{d.totalToday} consulted</span>
                          <div className="w-20 h-1 rounded-full bg-muted overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: sm.color }} />
                          </div>
                          <span className="font-mono text-[9px]">{pct}%</span>
                        </div>
                      </div>
                    )}

                    {/* Expanded edit panel */}
                    <AnimatePresence>
                      {isEdit && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                          className="overflow-hidden">
                          <div className="space-y-4 border-t border-border/40 px-5 py-5"
                            style={{ background: "color-mix(in oklch, var(--accent) 3%, var(--card))" }}>

                            <p className="font-sans text-[9px] font-black uppercase tracking-[0.2em]"
                              style={{ color: "var(--accent)" }}>
                              Doctor &amp; Room Details
                            </p>

                            {/* Doctor name + Specialty */}
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="mb-1.5 block font-sans text-[10px] font-bold text-foreground/60">
                                  Doctor Name
                                </label>
                                <input
                                  value={d.name}
                                  onChange={e => {
                                    const next = e.target.value;
                                    updateDoctor(d.name, { name: next });
                                    setEditId(next);
                                  }}
                                  placeholder="Dr. First Last"
                                  className="w-full rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12.5px] font-semibold text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors"
                                />
                              </div>
                              <div>
                                <label className="mb-1.5 block font-sans text-[10px] font-bold text-foreground/60">
                                  Specialty
                                </label>
                                <input
                                  value={d.specialty}
                                  onChange={e => updateDoctor(d.name, { specialty: e.target.value })}
                                  placeholder="e.g. Cardiology"
                                  className="w-full rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors"
                                />
                              </div>
                            </div>

                            {/* Divider */}
                            <div className="border-t border-border/30" />

                            {/* Room ID + Status + Break Until */}
                            <div className="grid grid-cols-3 gap-4">
                              <div>
                                <label className="mb-1.5 block font-sans text-[10px] font-bold text-foreground/60">Room ID</label>
                                <input value={d.room} onChange={e => updateDoctor(d.name, { room: e.target.value })}
                                  className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 font-mono text-[12px] text-foreground focus:border-foreground/40 focus:outline-none transition-colors" />
                              </div>

                              <div>
                                <label className="mb-1.5 block font-sans text-[10px] font-bold text-foreground/60">Status</label>
                                <div className="flex flex-wrap gap-1.5">
                                  {statusOptions.map(s => {
                                    const c = DR_STATUS_META[s].color;
                                    return (
                                      <button key={s} onClick={() => updateDoctor(d.name, { status: s })}
                                        className="rounded-full border px-2.5 py-1 font-sans text-[9.5px] font-bold transition-all"
                                        style={d.status === s
                                          ? { background: `color-mix(in oklch, ${c} 15%, var(--card))`, borderColor: c, color: c }
                                          : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                                        {DR_STATUS_META[s].label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div>
                                <label className="mb-1.5 block font-sans text-[10px] font-bold text-foreground/60">Break Until</label>
                                <input type="time" value={d.breakUntil ?? ""} onChange={e => updateDoctor(d.name, { breakUntil: e.target.value })}
                                  disabled={d.status !== "break"}
                                  className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 font-mono text-[12px] text-foreground focus:border-foreground/40 focus:outline-none transition-colors disabled:opacity-40" />
                              </div>
                            </div>

                            {/* Avg consult + Total slots */}
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="mb-1.5 block font-sans text-[10px] font-bold text-foreground/60">Avg Consult (min)</label>
                                <input type="number" min={1} max={120}
                                  value={d.avgConsultMins}
                                  onChange={e => updateDoctor(d.name, { avgConsultMins: parseInt(e.target.value) || d.avgConsultMins })}
                                  className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 font-mono text-[12px] text-foreground focus:border-foreground/40 focus:outline-none transition-colors" />
                              </div>
                              <div>
                                <label className="mb-1.5 block font-sans text-[10px] font-bold text-foreground/60">Total Slots Today</label>
                                <input type="number" min={0}
                                  value={d.totalToday}
                                  onChange={e => updateDoctor(d.name, { totalToday: parseInt(e.target.value) || 0 })}
                                  className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 font-mono text-[12px] text-foreground focus:border-foreground/40 focus:outline-none transition-colors" />
                              </div>
                            </div>

                            {/* Remove room */}
                            <div className="flex justify-between items-center pt-1">
                              <button onClick={() => removeRoom(d.name)}
                                className="flex items-center gap-1.5 rounded-full border border-red-500/30 px-3 py-1.5 font-sans text-[10.5px] font-semibold text-red-500/70 transition-colors hover:bg-red-500/10">
                                <PiX className="size-3" /> Remove Room
                              </button>
                              <p className="font-mono text-[9.5px] text-muted-foreground/40">{d.room}</p>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-border/40 px-8 py-4">
              <p className="font-sans text-[10px] text-muted-foreground/50">
                Changes are applied to this session's OPD view
              </p>
              <div className="flex gap-2">
                <button onClick={onClose}
                  className="rounded-full border border-border/60 px-5 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
                  Discard
                </button>
                <button onClick={save}
                  className="flex items-center gap-2 rounded-full px-5 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
                  style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                  <PiCheck className="size-3.5" /> Save Changes
                </button>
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

// ─── Main page ────────────────────────────────────────────────────────────────

export default function OPDPage() {
  const [clock, setClock] = useState(liveClock());
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("all");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [appts, setAppts]     = useState<Appt[]>(TODAY_APPOINTMENTS);
  const [doctors, setDoctors] = useState<Doctor[]>(DOCTORS);
  const [walkInOpen, setWalkInOpen]   = useState(false);
  const [roomMgmtOpen, setRoomMgmtOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setClock(liveClock()), 1000);
    return () => clearInterval(t);
  }, []);

  const handleAction = useCallback((id: string, action: string) => {
    setAppts(prev => prev.map(a => {
      if (a.id !== id) return a;
      if (action === "start")      return { ...a, status: "consulting" as ApptStatus, consultStart: new Date().toTimeString().slice(0, 5) };
      if (action === "complete")   return { ...a, status: "completed"  as ApptStatus, consultEnd: new Date().toTimeString().slice(0, 5) };
      if (action === "no-show")    return { ...a, status: "no-show"    as ApptStatus };
      if (action === "reschedule") return { ...a, status: "rescheduled"as ApptStatus, rescheduleDate: "2026-05-22 09:00" };
      return a;
    }));
  }, []);

  const handleWalkIn = useCallback((form: WalkInForm) => {
    const doc = doctors.find(d => d.name === form.doctorName);
    const nextToken = Math.max(...appts.map(a => a.token), 0) + 1;
    const now = new Date().toTimeString().slice(0, 5);
    const newAppt: Appt = {
      id: `WALKIN-${Date.now()}`,
      token: nextToken,
      patientName: form.patientName.trim(),
      age: parseInt(form.age, 10),
      gender: form.gender as "M" | "F",
      mrn: form.mrn.trim() || `MRN-WI-${nextToken}`,
      doctor: form.doctorName,
      specialty: doc?.specialty ?? "General Medicine",
      room: doc?.room ?? "OPD-105",
      scheduledTime: now,
      arrivalTime: now,
      status: "waiting",
      visitType: "Emergency",
      chiefComplaint: form.chiefComplaint.trim(),
      priority: form.priority,
      isNew: !form.mrn.trim(),
      waitMins: 0,
    };
    setAppts(prev => [...prev, newAppt]);
  }, [appts]);

  const doctorNames = useMemo(() => ["all", ...doctors.map(d => d.name)], [doctors]);

  const filteredAppts = useMemo(() => {
    return appts.filter(a => {
      const matchTab = filterTab === "all" || a.status === filterTab;
      const matchSearch = !search || [a.patientName, a.mrn, a.chiefComplaint, a.doctor, a.specialty]
        .some(f => f.toLowerCase().includes(search.toLowerCase()));
      const matchDoctor = doctorFilter === "all" || a.doctor === doctorFilter;
      return matchTab && matchSearch && matchDoctor;
    }).sort((a, b) => {
      const order: ApptStatus[] = ["consulting","waiting","completed","no-show","cancelled","rescheduled"];
      const ai = order.indexOf(a.status), bi = order.indexOf(b.status);
      if (ai !== bi) return ai - bi;
      return a.scheduledTime.localeCompare(b.scheduledTime);
    });
  }, [appts, filterTab, search, doctorFilter]);

  const counts = useMemo(() => ({
    total:       appts.length,
    waiting:     appts.filter(a => a.status === "waiting").length,
    consulting:  appts.filter(a => a.status === "consulting").length,
    completed:   appts.filter(a => a.status === "completed").length,
    noShow:      appts.filter(a => a.status === "no-show").length,
    cancelled:   appts.filter(a => a.status === "cancelled").length,
    rescheduled: appts.filter(a => a.status === "rescheduled").length,
    emergency:   appts.filter(a => a.priority === "emergency").length,
  }), [appts]);

  const avgWait = useMemo(() => {
    const w = appts.filter(a => a.status === "waiting" && a.waitMins !== undefined);
    if (!w.length) return 0;
    return Math.round(w.reduce((s, a) => s + (a.waitMins ?? 0), 0) / w.length);
  }, [appts]);

  return (
    <div className="flex flex-col gap-5 px-6 py-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Dashboard › OPD</p>
          <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
            OPD Management
          </h1>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiCalendar className="size-3.5" /> View Schedule
          </button>
          <button
            onClick={() => setWalkInOpen(true)}
            aria-label="Register walk-in patient"
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
            style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
            <PiPlus className="size-4" /> Add Walk-in
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
        {[
          { label: "Total Today",  value: counts.total,      color: "var(--foreground)"          },
          { label: "Waiting",      value: counts.waiting,    color: "oklch(0.62 0.16 80)"         },
          { label: "Consulting",   value: counts.consulting,  color: "var(--accent)"              },
          { label: "Completed",    value: counts.completed,  color: "oklch(0.50 0.12 170)"        },
          { label: "No-show",      value: counts.noShow,     color: "oklch(0.55 0.22 27)"         },
          { label: "Cancelled",    value: counts.cancelled,  color: "oklch(0.50 0.00 0)"          },
          { label: "Rescheduled",  value: counts.rescheduled,color: "oklch(0.55 0.15 250)"        },
          { label: "Avg Wait",     value: `${avgWait}m`,     color: avgWait > 20 ? "oklch(0.62 0.16 38)" : "var(--foreground)" },
        ].map(k => (
          <div key={k.label} className="col-span-2 sm:col-span-1 rounded-2xl bg-card px-4 py-3 sm:px-5 sm:py-4">
            <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.label}</p>
            <p className="mt-1.5 font-display text-[26px] font-black leading-none tracking-[-0.04em]"
              style={{ color: k.color }}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* ── Consultation Rooms — full width horizontal ── */}
      <ConsultationRoomsStrip doctors={doctors} onManage={() => setRoomMgmtOpen(true)} />

      {/* ── Main grid ── */}
      <div className="grid grid-cols-7 gap-5">

        {/* Left: Live Queue only */}
        <div className="col-span-7 lg:col-span-2">
          <QueuePanel appts={appts} />
        </div>

        {/* Right: Appointment list */}
        <div className="col-span-7 flex flex-col gap-4 lg:col-span-5">

          {/* Filters */}
          <div className="flex flex-col gap-3 rounded-2xl bg-card px-5 py-4 sm:flex-row sm:items-center">
            {/* Status tabs */}
            <div className="flex flex-wrap gap-1.5 flex-1">
              {FILTER_TABS.map(t => {
                const cnt = t.key === "all" ? appts.length : appts.filter(a => a.status === t.key).length;
                const active = filterTab === t.key;
                return (
                  <button key={t.key} onClick={() => setFilterTab(t.key)}
                    className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-sans text-[10.5px] font-semibold transition-all"
                    style={active
                      ? { background: "var(--foreground)", color: "var(--background)", borderColor: "var(--foreground)" }
                      : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                    {t.label}
                    <span className="font-mono text-[8.5px] opacity-60">{cnt}</span>
                  </button>
                );
              })}
            </div>

            {/* Search */}
            <div className="flex items-center gap-2 overflow-hidden rounded-xl border border-border/50 bg-background px-3 py-2 focus-within:border-foreground/40 transition-colors min-w-[200px]">
              <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search patient, complaint…"
                className="flex-1 bg-transparent font-sans text-[11.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
              />
              {search && <button onClick={() => setSearch("")}><PiX className="size-3.5 text-muted-foreground" /></button>}
            </div>

            {/* Doctor filter */}
            <select value={doctorFilter} onChange={e => setDoctorFilter(e.target.value)}
              className="rounded-xl border border-border/50 bg-background px-3 py-2 font-sans text-[11.5px] text-foreground focus:outline-none focus:border-foreground/40 transition-colors">
              <option value="all">All Doctors</option>
              {doctors.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}
            </select>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-2xl border border-border/50 bg-card">
            {/* Column headers */}
            <div className="grid items-center gap-3 border-b border-border/40 px-5 py-3"
              style={{ gridTemplateColumns: "48px 2fr 1.6fr 1.4fr 1fr 1fr 100px" }}>
              {["Token","Patient","Doctor / Room","Chief Complaint","Time","Status","Actions"].map(h => (
                <span key={h} className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</span>
              ))}
            </div>

            {/* Rows */}
            <div className="max-h-[580px] overflow-y-auto divide-y divide-border/25">
              <AnimatePresence initial={false}>
                {filteredAppts.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-12 text-center">
                    <PiCalendar className="size-8 text-muted-foreground/30" />
                    <p className="font-sans text-[12px] text-muted-foreground">No appointments match this filter</p>
                  </div>
                ) : filteredAppts.map(a => (
                  <motion.div key={a.id}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.1 }}
                    className="group relative grid items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/30"
                    style={{
                      gridTemplateColumns: "48px 2fr 1.6fr 1.4fr 1fr 1fr 100px",
                      ...(a.priority === "emergency" ? { borderLeft: "3px solid oklch(0.55 0.22 27)" } : a.priority === "urgent" ? { borderLeft: "3px solid oklch(0.62 0.16 38)" } : {}),
                    }}>

                    {/* Token */}
                    <span className="flex h-8 w-8 items-center justify-center rounded-full font-mono text-[10px] font-black"
                      style={a.status === "consulting"
                        ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                        : a.priority === "emergency"
                          ? { background: "oklch(0.55 0.22 27)", color: "#fff" }
                          : { background: "var(--muted)", color: "var(--muted-foreground)" }}>
                      {a.token === 0 ? "WI" : a.token}
                    </span>

                    {/* Patient */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-sans text-[12.5px] font-semibold text-foreground truncate">{a.patientName}</p>
                        <PriorityDot priority={a.priority} />
                        {a.isNew && (
                          <span className="font-sans text-[8px] font-bold uppercase rounded-full px-1.5 py-0.5"
                            style={{ background: "color-mix(in oklch, var(--accent) 10%, var(--card))", color: "var(--accent)" }}>
                            New
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-[9.5px] text-muted-foreground">{a.mrn} · {a.age}y {a.gender} · {a.visitType}</p>
                    </div>

                    {/* Doctor */}
                    <div className="min-w-0">
                      <p className="font-sans text-[11.5px] font-semibold text-foreground truncate">{a.doctor}</p>
                      <p className="font-mono text-[9px] text-muted-foreground">{a.room} · {a.specialty.split(" ")[0]}</p>
                    </div>

                    {/* Chief complaint */}
                    <p className="font-sans text-[11px] text-muted-foreground leading-snug line-clamp-2">{a.chiefComplaint}</p>

                    {/* Time */}
                    <div>
                      <p className="font-mono text-[11.5px] font-semibold text-foreground">{a.scheduledTime}</p>
                      {a.arrivalTime && <p className="font-sans text-[9px] text-muted-foreground">Arr. {a.arrivalTime}</p>}
                      {a.consultEnd && <p className="font-sans text-[9px] text-green-400">Done {a.consultEnd}</p>}
                      {a.status === "rescheduled" && a.rescheduleDate && (
                        <p className="font-sans text-[9px]" style={{ color: "oklch(0.55 0.15 250)" }}>→ {a.rescheduleDate}</p>
                      )}
                      {a.status === "cancelled" && a.cancelReason && (
                        <p className="font-sans text-[9px] text-muted-foreground/60 truncate" title={a.cancelReason}>{a.cancelReason}</p>
                      )}
                      {a.status === "waiting" && a.waitMins !== undefined && (
                        <p className="font-mono text-[9px] font-bold"
                          style={{ color: a.waitMins > 30 ? "oklch(0.55 0.22 27)" : a.waitMins > 15 ? "oklch(0.62 0.16 38)" : "var(--muted-foreground)" }}>
                          {a.waitMins}m waiting
                        </p>
                      )}
                    </div>

                    {/* Status */}
                    <StatusChip status={a.status} />

                    {/* Actions */}
                    <div className="relative flex justify-end">
                      <button onClick={e => { e.stopPropagation(); setOpenMenuId(openMenuId === a.id ? null : a.id); }}
                        disabled={a.status === "completed" && false}
                        className="flex items-center gap-1 rounded-full border border-border/50 px-3 py-1.5 font-sans text-[10.5px] font-semibold transition-all hover:bg-muted hover:border-foreground/30">
                        Action <PiCaretDown className="size-3" />
                      </button>
                      <AnimatePresence>
                        {openMenuId === a.id && (
                          <ActionMenu appt={a} onClose={() => setOpenMenuId(null)} onAction={handleAction} />
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* Footer row count */}
          <p className="text-right font-sans text-[10px] text-muted-foreground/50">
            {filteredAppts.length} of {appts.length} appointments
          </p>
        </div>
      </div>

      {/* ── Analytics row ── */}
      <div className="grid grid-cols-2 gap-5">

        {/* Hourly throughput */}
        <div className="rounded-2xl bg-card p-5">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Hourly Patient Throughput — Today</p>
          <div className="mt-4 h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={HOURLY_DATA} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="hour" tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 11, fontFamily: "var(--font-mono)" }}
                  cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                />
                <Bar dataKey="patients" radius={[6, 6, 0, 0]}>
                  {HOURLY_DATA.map((d, i) => (
                    <Cell key={i} fill={i === 2 ? "var(--accent)" : i === 3 ? "color-mix(in oklch, var(--accent) 70%, var(--muted))" : "var(--muted)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 font-sans text-[10px] text-muted-foreground/60">Peak hour: 10:00–11:00 with 14 patients</p>
        </div>

        {/* Ailment distribution */}
        <div className="rounded-2xl bg-card p-5">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Top Ailments / Specialties — Today</p>
          <div className="mt-4 space-y-2.5">
            {AILMENT_DATA.map((a, i) => {
              const maxCount = Math.max(...AILMENT_DATA.map(x => x.count));
              const pct = Math.round((a.count / maxCount) * 100);
              return (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-36 shrink-0 font-sans text-[10.5px] font-semibold text-foreground truncate">{a.name}</span>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <motion.div className="h-full rounded-full"
                      initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, delay: i * 0.07 }}
                      style={{ background: i === 0 ? "var(--accent)" : i < 3 ? "color-mix(in oklch, var(--accent) 60%, var(--muted))" : "var(--muted-foreground)" }}
                    />
                  </div>
                  <span className="w-6 shrink-0 text-right font-mono text-[11px] font-bold text-foreground">{a.count}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 font-sans text-[10px] text-muted-foreground/60">
            Total: {AILMENT_DATA.reduce((s, a) => s + a.count, 0)} unique complaints across {doctors.length} specialties
          </p>
        </div>
      </div>

      {/* ── Nursing Notes ── */}
      <NursingNotesGrid context="OPD" />

      {/* ── Walk-in Drawer ── */}
      <WalkInDrawer
        open={walkInOpen}
        onClose={() => setWalkInOpen(false)}
        onSubmit={handleWalkIn}
        doctors={doctors}
        source="OPD"
      />

      {/* ── Room Management Drawer ── */}
      <RoomManagementDrawer
        open={roomMgmtOpen}
        onClose={() => setRoomMgmtOpen(false)}
        doctors={doctors}
        onUpdate={setDoctors}
      />

    </div>
  );
}
