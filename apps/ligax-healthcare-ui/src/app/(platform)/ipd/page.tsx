"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from "recharts";
import {
  PiClock, PiX, PiPlus, PiCalendar, PiCheckCircle, PiCheck,
  PiArrowRight, PiMagnifyingGlass, PiCaretDown, PiUserPlus,
  PiArrowCounterClockwise, PiStethoscope, PiWarning, PiHourglass,
  PiUserCircle, PiArrowUp, PiClipboardText, PiHeartbeat,
  PiSignOut, PiArrowsLeftRight, PiSquaresFour, PiPhone,
} from "react-icons/pi";
import { PANEL_SPRING } from "@/lib/motion";
import { searchDiseases, type Disease } from "@/lib/diseases";
import { NursingNotesGrid } from "@/components/clinical/nursing-notes-grid";

// ─── Types ────────────────────────────────────────────────────────────────────

type IPDStatus    = "stable" | "critical" | "icu" | "pending-discharge" | "discharged";
type BedStatus    = "occupied" | "available" | "private" | "hazmat" | "reserved" | "maintenance";
type RoomType     = "General" | "Private" | "Hazmat";
type AdmitType    = "Emergency" | "Elective" | "Transfer" | "Referral";
type InsuranceType = "Government" | "Private" | "Self-pay" | "Corporate";
type Priority     = "routine" | "urgent" | "critical";

interface Ward {
  id: string;
  name: string;
  floor: number;
  totalBeds: number;
  occupied: number;
  available: number;
  reserved: number;
  maintenance: number;
  privateBeds: number;
  hazmatBeds: number;
  chargeNurse: string;
  specialty: string;
}

interface IPDPatient {
  id: string;
  bed: string;
  ward: string;
  name: string;
  age: number;
  gender: "M" | "F";
  mrn: string;
  healthId: string;
  admitDate: string;
  admitTime: string;
  los: number;
  diagnosis: string;
  secondaryDx?: string;
  doctor: string;
  specialty: string;
  status: IPDStatus;
  priority: Priority;
  bp: string;
  hr: number;
  temp: number;
  spo2: number;
  admitType: AdmitType;
  insurance: InsuranceType;
  pendingDischarge?: string;
  notes?: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const WARDS: Ward[] = [
  { id: "ICU",  name: "Intensive Care Unit",  floor: 3, totalBeds: 12, occupied: 10, available: 1, reserved: 1, maintenance: 0, privateBeds: 4,  hazmatBeds: 2, chargeNurse: "Sr. Meena Iyer",    specialty: "Critical Care"    },
  { id: "GMA",  name: "General Medicine — A", floor: 2, totalBeds: 30, occupied: 24, available: 4, reserved: 1, maintenance: 1, privateBeds: 6,  hazmatBeds: 2, chargeNurse: "Sr. Preethi Das",   specialty: "General Medicine" },
  { id: "GMB",  name: "General Medicine — B", floor: 2, totalBeds: 28, occupied: 18, available: 8, reserved: 2, maintenance: 0, privateBeds: 4,  hazmatBeds: 1, chargeNurse: "Sr. Kavitha Nair",  specialty: "General Medicine" },
  { id: "SUR",  name: "Surgical Ward",         floor: 4, totalBeds: 20, occupied: 16, available: 3, reserved: 0, maintenance: 1, privateBeds: 5,  hazmatBeds: 0, chargeNurse: "Sr. Anjali Rao",    specialty: "Surgery"          },
  { id: "MAT",  name: "Maternity Ward",        floor: 1, totalBeds: 16, occupied: 11, available: 5, reserved: 0, maintenance: 0, privateBeds: 4,  hazmatBeds: 0, chargeNurse: "Sr. Deepa Suresh",  specialty: "Obstetrics"       },
  { id: "PED",  name: "Pediatric Ward",        floor: 5, totalBeds: 20, occupied: 13, available: 6, reserved: 1, maintenance: 0, privateBeds: 3,  hazmatBeds: 1, chargeNurse: "Sr. Ramya Pillai",  specialty: "Pediatrics"       },
  { id: "CARD", name: "Cardiology Ward",       floor: 3, totalBeds: 14, occupied: 10, available: 3, reserved: 1, maintenance: 0, privateBeds: 4,  hazmatBeds: 0, chargeNurse: "Sr. Shalini Kumar", specialty: "Cardiology"       },
];

const PATIENTS: IPDPatient[] = [
  { id: "IP001", bed: "ICU-01", ward: "ICU",  name: "Olusegun Adeyemi", age: 72, gender: "M", mrn: "MRN-21001", healthId: "LX-2024-21001", admitDate: "2026-05-18", admitTime: "02:15", los: 3,  diagnosis: "ARDS — COVID-19", secondaryDx: "Septic shock",         doctor: "Dr. Kavya Reddy",    specialty: "Critical Care",   status: "critical",          priority: "critical", bp: "88/52",  hr: 118, temp: 38.9, spo2: 91, admitType: "Emergency", insurance: "Government",  notes: "On ventilator, vasopressors ongoing" },
  { id: "IP002", bed: "ICU-02", ward: "ICU",  name: "Ramesh Kumar",     age: 68, gender: "M", mrn: "MRN-21002", healthId: "LX-2024-21002", admitDate: "2026-05-19", admitTime: "14:30", los: 2,  diagnosis: "Acute STEMI",      secondaryDx: "Cardiogenic shock",    doctor: "Dr. Aryan Kapoor",   specialty: "Cardiology",      status: "critical",          priority: "critical", bp: "80/50",  hr: 124, temp: 37.2, spo2: 93, admitType: "Emergency", insurance: "Private",    notes: "Post-PCI, monitoring for arrhythmia" },
  { id: "IP003", bed: "ICU-03", ward: "ICU",  name: "Elena Rossi",      age: 58, gender: "F", mrn: "MRN-21003", healthId: "LX-2024-21003", admitDate: "2026-05-20", admitTime: "08:00", los: 1,  diagnosis: "Pneumonia (ICU)",   secondaryDx: "Type-2 respiratory failure", doctor: "Dr. Suresh Pillai","specialty": "Pulmonology",  status: "icu",               priority: "critical", bp: "102/68", hr: 108, temp: 38.4, spo2: 88, admitType: "Transfer",  insurance: "Corporate",  notes: "BiPAP support, improving" },
  { id: "IP004", bed: "GMA-01", ward: "GMA",  name: "Sunita Varma",     age: 52, gender: "F", mrn: "MRN-21004", healthId: "LX-2024-21004", admitDate: "2026-05-16", admitTime: "10:00", los: 5,  diagnosis: "Heart failure",     secondaryDx: "T2DM, Hypertension",   doctor: "Dr. Aryan Kapoor",   specialty: "Cardiology",      status: "stable",            priority: "routine",  bp: "138/88", hr: 78,  temp: 37.0, spo2: 97, admitType: "Elective",  insurance: "Government",  pendingDischarge: "2026-05-22" },
  { id: "IP005", bed: "GMA-02", ward: "GMA",  name: "Mohammed Iqbal",   age: 63, gender: "M", mrn: "MRN-21005", healthId: "LX-2024-21005", admitDate: "2026-05-17", admitTime: "16:45", los: 4,  diagnosis: "Atrial fibrillation", secondaryDx: "HTN, CKD Stage 3",  doctor: "Dr. Aryan Kapoor",   specialty: "Cardiology",      status: "stable",            priority: "urgent",   bp: "142/90", hr: 94,  temp: 36.8, spo2: 96, admitType: "Emergency", insurance: "Private"          },
  { id: "IP006", bed: "GMA-03", ward: "GMA",  name: "Liu Wei",          age: 49, gender: "M", mrn: "MRN-21006", healthId: "LX-2024-21006", admitDate: "2026-05-14", admitTime: "09:20", los: 7,  diagnosis: "Liver cirrhosis",    secondaryDx: "Hepatic encephalopathy", doctor: "Dr. Ravi Menon",    specialty: "Gastroenterology",status: "stable",            priority: "urgent",   bp: "110/70", hr: 82,  temp: 37.1, spo2: 98, admitType: "Elective",  insurance: "Self-pay"         },
  { id: "IP007", bed: "GMA-05", ward: "GMA",  name: "Nadia Petrov",     age: 41, gender: "F", mrn: "MRN-21007", healthId: "LX-2024-21007", admitDate: "2026-05-19", admitTime: "22:00", los: 2,  diagnosis: "Abdominal pain",     secondaryDx: "Query appendicitis",    doctor: "Dr. Ravi Menon",    specialty: "General Medicine",status: "stable",            priority: "urgent",   bp: "118/74", hr: 90,  temp: 37.5, spo2: 99, admitType: "Emergency", insurance: "Corporate"        },
  { id: "IP008", bed: "GMA-06", ward: "GMA",  name: "Carlos Rivera",    age: 58, gender: "M", mrn: "MRN-21008", healthId: "LX-2024-21008", admitDate: "2026-05-15", admitTime: "11:00", los: 6,  diagnosis: "Back pain",          secondaryDx: "L4-L5 disc prolapse",  doctor: "Dr. Ravi Menon",    specialty: "Neurology",       status: "pending-discharge", priority: "routine",  bp: "130/82", hr: 72,  temp: 36.6, spo2: 98, admitType: "Elective",  insurance: "Private",    pendingDischarge: "2026-05-21" },
  { id: "IP009", bed: "GMB-01", ward: "GMB",  name: "Hiroshi Tanaka",   age: 60, gender: "M", mrn: "MRN-21009", healthId: "LX-2024-21009", admitDate: "2026-05-18", admitTime: "07:30", los: 3,  diagnosis: "UTI — pyelonephritis",secondaryDx: "DM2, Hypertension",   doctor: "Dr. Ravi Menon",    specialty: "General Medicine",status: "stable",            priority: "routine",  bp: "128/80", hr: 76,  temp: 38.1, spo2: 98, admitType: "Emergency", insurance: "Government"       },
  { id: "IP010", bed: "GMB-03", ward: "GMB",  name: "Amara Diallo",     age: 31, gender: "F", mrn: "MRN-21010", healthId: "LX-2024-21010", admitDate: "2026-05-20", admitTime: "03:10", los: 1,  diagnosis: "Cellulitis",          secondaryDx: "R lower leg, septicemia", doctor: "Dr. Ravi Menon", specialty: "General Medicine",status: "stable",            priority: "urgent",   bp: "116/72", hr: 96,  temp: 38.6, spo2: 98, admitType: "Emergency", insurance: "Self-pay"         },
  { id: "IP011", bed: "GMB-04", ward: "GMB",  name: "Sven Karlsson",    age: 48, gender: "M", mrn: "MRN-21011", healthId: "LX-2024-21011", admitDate: "2026-05-19", admitTime: "17:00", los: 2,  diagnosis: "Chest pain",          secondaryDx: "Unstable angina, r/o NSTEMI", doctor: "Dr. Aryan Kapoor", specialty: "Cardiology",  status: "stable",            priority: "urgent",   bp: "148/92", hr: 88,  temp: 36.8, spo2: 97, admitType: "Emergency", insurance: "Private"          },
  { id: "IP012", bed: "SUR-01", ward: "SUR",  name: "James Okonkwo",    age: 39, gender: "M", mrn: "MRN-21012", healthId: "LX-2024-21012", admitDate: "2026-05-19", admitTime: "08:00", los: 2,  diagnosis: "Laparoscopic appendectomy", secondaryDx: "Post-op Day 2",  doctor: "Dr. Samuel Okafor", specialty: "Surgery",         status: "stable",            priority: "routine",  bp: "122/78", hr: 74,  temp: 36.9, spo2: 99, admitType: "Emergency", insurance: "Government"       },
  { id: "IP013", bed: "SUR-02", ward: "SUR",  name: "Preethi Rao",      age: 36, gender: "F", mrn: "MRN-21013", healthId: "LX-2024-21013", admitDate: "2026-05-17", admitTime: "06:00", los: 4,  diagnosis: "Cholecystectomy",      secondaryDx: "Post-op Day 4",         doctor: "Dr. Samuel Okafor", specialty: "Surgery",         status: "pending-discharge", priority: "routine",  bp: "118/74", hr: 70,  temp: 36.7, spo2: 99, admitType: "Elective",  insurance: "Corporate",  pendingDischarge: "2026-05-22" },
  { id: "IP014", bed: "SUR-04", ward: "SUR",  name: "David O'Brien",    age: 55, gender: "M", mrn: "MRN-21014", healthId: "LX-2024-21014", admitDate: "2026-05-20", admitTime: "11:00", los: 1,  diagnosis: "Right knee arthroplasty", secondaryDx: "Post-op Day 1",     doctor: "Dr. Samuel Okafor", specialty: "Orthopedics",     status: "stable",            priority: "routine",  bp: "136/84", hr: 80,  temp: 37.2, spo2: 98, admitType: "Elective",  insurance: "Private"          },
  { id: "IP015", bed: "MAT-01", ward: "MAT",  name: "Maria Santos",     age: 29, gender: "F", mrn: "MRN-21015", healthId: "LX-2024-21015", admitDate: "2026-05-20", admitTime: "00:30", los: 1,  diagnosis: "Normal vaginal delivery", secondaryDx: "G2P2, 38 weeks",    doctor: "Dr. Lisa Hernandez",specialty: "Obstetrics",      status: "stable",            priority: "routine",  bp: "112/68", hr: 72,  temp: 36.6, spo2: 99, admitType: "Elective",  insurance: "Government"       },
  { id: "IP016", bed: "MAT-03", ward: "MAT",  name: "Kaveri Krishnan",  age: 28, gender: "F", mrn: "MRN-21016", healthId: "LX-2024-21016", admitDate: "2026-05-18", admitTime: "14:00", los: 3,  diagnosis: "GDM — insulin management", secondaryDx: "28 wk, polyhydramnios", doctor: "Dr. Priya Sharma", specialty: "Obstetrics",      status: "stable",            priority: "urgent",   bp: "130/85", hr: 82,  temp: 36.9, spo2: 98, admitType: "Elective",  insurance: "Private"          },
  { id: "IP017", bed: "MAT-04", ward: "MAT",  name: "Fatou Diop",       age: 22, gender: "F", mrn: "MRN-21017", healthId: "LX-2024-21017", admitDate: "2026-05-19", admitTime: "10:00", los: 2,  diagnosis: "Severe menorrhagia",    secondaryDx: "Anemia (Hb 6.4)",      doctor: "Dr. Lisa Hernandez",specialty: "Gynecology",      status: "stable",            priority: "urgent",   bp: "100/62", hr: 104, temp: 37.1, spo2: 97, admitType: "Emergency", insurance: "Self-pay"         },
  { id: "IP018", bed: "PED-01", ward: "PED",  name: "Arun Tiwari Jr.",  age: 7,  gender: "M", mrn: "MRN-21018", healthId: "LX-2024-21018", admitDate: "2026-05-20", admitTime: "19:00", los: 1,  diagnosis: "Acute viral illness",   secondaryDx: "Febrile seizure",      doctor: "Dr. Ravi Menon",    specialty: "Pediatrics",      status: "stable",            priority: "urgent",   bp: "100/65", hr: 110, temp: 39.2, spo2: 97, admitType: "Emergency", insurance: "Government"       },
  { id: "IP019", bed: "PED-02", ward: "PED",  name: "Sanya Mehta",      age: 4,  gender: "F", mrn: "MRN-21019", healthId: "LX-2024-21019", admitDate: "2026-05-19", admitTime: "08:00", los: 2,  diagnosis: "Asthma — acute exacerbation", secondaryDx: "Salbutamol nebulization", doctor: "Dr. Suresh Pillai","specialty": "Pediatrics",   status: "stable",            priority: "urgent",   bp: "96/58",  hr: 120, temp: 37.8, spo2: 94, admitType: "Emergency", insurance: "Private"          },
  { id: "IP020", bed: "PED-03", ward: "PED",  name: "Nalini Sundaram Jr.", age: 9, gender: "F", mrn: "MRN-21020", healthId: "LX-2024-21020", admitDate: "2026-05-18", admitTime: "16:00", los: 3, diagnosis: "Gastroenteritis",     secondaryDx: "Dehydration, IV fluids", doctor: "Dr. Ravi Menon",   specialty: "Pediatrics",      status: "pending-discharge", priority: "routine",  bp: "98/60",  hr: 100, temp: 37.0, spo2: 99, admitType: "Emergency", insurance: "Self-pay",   pendingDischarge: "2026-05-22" },
  { id: "IP021", bed: "PED-05", ward: "PED",  name: "Eugene Park Jr.",  age: 11, gender: "M", mrn: "MRN-21021", healthId: "LX-2024-21021", admitDate: "2026-05-19", admitTime: "14:00", los: 2,  diagnosis: "Traumatic brain injury",secondaryDx: "GCS 14, CT: no bleed",  doctor: "Dr. Ravi Menon",    specialty: "Pediatrics",      status: "stable",            priority: "urgent",   bp: "110/68", hr: 88,  temp: 37.1, spo2: 98, admitType: "Emergency", insurance: "Corporate"        },
  { id: "IP022", bed: "CARD-01",ward: "CARD", name: "Deepa Menon",      age: 53, gender: "F", mrn: "MRN-21022", healthId: "LX-2024-21022", admitDate: "2026-05-17", admitTime: "12:00", los: 4,  diagnosis: "Dilated cardiomyopathy", secondaryDx: "Heart failure, LVEF 28%", doctor: "Dr. Aryan Kapoor", specialty: "Cardiology",      status: "critical",          priority: "critical", bp: "94/60",  hr: 114, temp: 36.9, spo2: 92, admitType: "Referral",  insurance: "Private"          },
  { id: "IP023", bed: "CARD-02",ward: "CARD", name: "Yusuf Bello",      age: 47, gender: "M", mrn: "MRN-21023", healthId: "LX-2024-21023", admitDate: "2026-05-20", admitTime: "09:30", los: 1,  diagnosis: "Chest pain — NSTEMI",   secondaryDx: "Troponin rising, echo ordered", doctor: "Dr. Aryan Kapoor","specialty": "Cardiology", status: "icu",               priority: "critical", bp: "102/66", hr: 102, temp: 36.7, spo2: 95, admitType: "Emergency", insurance: "Government"       },
  { id: "IP024", bed: "CARD-03",ward: "CARD", name: "Aisha Mohammed",   age: 29, gender: "F", mrn: "MRN-21024", healthId: "LX-2024-21024", admitDate: "2026-05-21", admitTime: "06:00", los: 0,  diagnosis: "Palpitations — SVT",    secondaryDx: "Post-cardioversion monitoring", doctor: "Dr. Aryan Kapoor","specialty": "Cardiology", status: "stable",            priority: "urgent",   bp: "118/72", hr: 68,  temp: 36.5, spo2: 99, admitType: "Emergency", insurance: "Private"          },
];

// ─── Analytics Data ────────────────────────────────────────────────────────────

const ADMISSION_TREND = [
  { day: "15 May", admissions: 8,  discharges: 6  },
  { day: "16 May", admissions: 12, discharges: 10 },
  { day: "17 May", admissions: 9,  discharges: 11 },
  { day: "18 May", admissions: 14, discharges: 8  },
  { day: "19 May", admissions: 11, discharges: 13 },
  { day: "20 May", admissions: 16, discharges: 9  },
  { day: "21 May", admissions: 7,  discharges: 4  },
];

const DIAGNOSIS_DIST = [
  { name: "Cardiac / Heart Failure",   count: 6 },
  { name: "Respiratory / Pneumonia",   count: 4 },
  { name: "Surgical Post-op",          count: 3 },
  { name: "Abdominal / GI",            count: 3 },
  { name: "Obstetric / Gynae",         count: 3 },
  { name: "Pediatric — Viral/Febrile", count: 4 },
  { name: "Neurological",              count: 2 },
  { name: "UTI / Renal",               count: 2 },
];

// ─── Constants ────────────────────────────────────────────────────────────────

const IPD_STATUS_META: Record<IPDStatus, { label: string; color: string; bg: string }> = {
  stable:             { label: "Stable",            color: "oklch(0.65 0.22 145)", bg: "oklch(0.65 0.22 145 / 0.12)" },
  critical:           { label: "Critical",          color: "oklch(0.55 0.22 27)",  bg: "oklch(0.55 0.22 27 / 0.12)"  },
  icu:                { label: "ICU",                color: "oklch(0.50 0.22 15)",  bg: "oklch(0.50 0.22 15 / 0.12)"  },
  "pending-discharge":{ label: "Pend. Discharge",   color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.12)" },
  discharged:         { label: "Discharged",        color: "oklch(0.50 0.00 0)",   bg: "oklch(0.50 0.00 0 / 0.08)"   },
};

const BED_COLOR: Record<BedStatus, string> = {
  occupied:    "var(--accent)",
  available:   "oklch(0.68 0.22 145)",
  private:     "oklch(0.55 0.15 250)",
  hazmat:      "oklch(0.62 0.16 80)",
  reserved:    "oklch(0.52 0.10 290)",
  maintenance: "oklch(0.45 0.00 0)",
};

const BED_LABEL: Record<BedStatus, string> = {
  occupied:    "Occupied",
  available:   "Available",
  private:     "Private",
  hazmat:      "Hazmat / Isolation",
  reserved:    "Reserved",
  maintenance: "Maintenance",
};

const ROOM_TYPE_META: Record<RoomType, { color: string; icon: string; desc: string }> = {
  General: { color: "oklch(0.68 0.22 145)", icon: "G",  desc: "Standard general ward bed" },
  Private: { color: "oklch(0.55 0.15 250)", icon: "P",  desc: "Private single-occupancy room" },
  Hazmat:  { color: "oklch(0.62 0.16 80)",  icon: "HZ", desc: "Isolation / infectious disease room" },
};

type FilterTab = "all" | IPDStatus;
const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "all",               label: "All"              },
  { key: "icu",               label: "ICU"              },
  { key: "critical",          label: "Critical"         },
  { key: "stable",            label: "Stable"           },
  { key: "pending-discharge", label: "Pend. Discharge"  },
  { key: "discharged",        label: "Discharged"       },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function liveClock() {
  return new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function StatusChip({ status }: { status: IPDStatus }) {
  const m = IPD_STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-[9px] font-bold uppercase tracking-[0.08em]"
      style={{ color: m.color, background: m.bg }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}

function VitalAlert({ label, value, warn }: { label: string; value: string | number; warn: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <span className="font-mono text-[11px] font-bold" style={{ color: warn ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>
        {value}
      </span>
      <span className="font-sans text-[8px] text-muted-foreground/60 uppercase tracking-wide">{label}</span>
    </div>
  );
}

// ─── Ward Card ────────────────────────────────────────────────────────────────

function WardCard({ w, selected, onClick }: { w: Ward; selected: boolean; onClick: () => void }) {
  const pct  = Math.round((w.occupied / w.totalBeds) * 100);
  const color = pct >= 90 ? "oklch(0.55 0.22 27)" : pct >= 70 ? "oklch(0.62 0.16 38)" : "oklch(0.65 0.22 145)";

  return (
    <motion.button
      onClick={onClick}
      className="relative flex w-[200px] shrink-0 flex-col overflow-hidden rounded-2xl border bg-card text-left transition-shadow hover:shadow-md"
      style={{ borderColor: selected ? "var(--accent)" : "var(--border)", borderRadius: "1rem" }}>
      <div className="h-[3px] w-full" style={{ background: selected ? "var(--accent)" : color }} />
      <div className="flex items-start justify-between px-4 pt-3 pb-1.5">
        <div className="min-w-0">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">Floor {w.floor}</p>
          <p className="mt-0.5 font-sans text-[12px] font-bold leading-tight text-foreground truncate">{w.name}</p>
          <p className="font-sans text-[9.5px] text-muted-foreground">{w.specialty}</p>
        </div>
        <span className="font-mono text-[22px] font-black leading-none shrink-0 ml-2" style={{ color: selected ? "var(--accent)" : color }}>
          {w.occupied}
        </span>
      </div>
      <div className="px-4 pb-3 pt-1 space-y-1.5">
        <div className="flex justify-between font-sans text-[9px]">
          <span className="text-muted-foreground">{w.available} available · {w.reserved} reserved</span>
          <span className="font-mono font-bold" style={{ color }}>{pct}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <motion.div className="h-full rounded-full"
            initial={{ width: 0 }} animate={{ width: `${pct}%` }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            style={{ background: selected ? "var(--accent)" : color }} />
        </div>
        <p className="font-sans text-[9px] text-muted-foreground/50 truncate">{w.chargeNurse}</p>
      </div>
      {selected && <div className="absolute bottom-0 left-0 right-0 h-[2px]" style={{ background: "var(--accent)" }} />}
    </motion.button>
  );
}

// ─── Ward Strip ───────────────────────────────────────────────────────────────

function WardStrip({ wards, selectedWard, onSelect, onManage }: {
  wards: Ward[];
  selectedWard: string;
  onSelect: (id: string) => void;
  onManage: () => void;
}) {
  const totalBeds  = wards.reduce((s, w) => s + w.totalBeds, 0);
  const totalOcc   = wards.reduce((s, w) => s + w.occupied, 0);
  const totalAvail = wards.reduce((s, w) => s + w.available, 0);

  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
        <div>
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Ward Overview — Live</p>
          <p className="mt-0.5 font-display text-[18px] font-black leading-none tracking-[-0.02em] text-foreground">
            {totalOcc} / {totalBeds}{" "}
            <span className="text-[13px] font-semibold text-muted-foreground">beds occupied</span>
          </p>
        </div>
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-4">
            {[
              { label: "Occupied",    count: totalOcc,   color: "var(--accent)"        },
              { label: "Available",   count: totalAvail, color: "oklch(0.65 0.22 145)" },
              { label: "ICU/Critical",count: wards.find(w => w.id === "ICU")?.occupied ?? 0, color: "oklch(0.55 0.22 27)" },
            ].map(x => (
              <div key={x.label} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: x.color }} />
                <span className="font-sans text-[10px] font-semibold" style={{ color: x.color }}>{x.count} {x.label}</span>
              </div>
            ))}
          </div>
          <button onClick={onManage}
            className="flex items-center gap-2 rounded-full border border-border/60 px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted shrink-0">
            <PiSquaresFour className="size-3.5" /> Manage Beds
          </button>
        </div>
      </div>
      <div className="flex gap-4 overflow-x-auto px-5 py-4">
        {wards.map((w, i) => (
          <motion.div key={w.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
            <WardCard w={w} selected={selectedWard === w.id} onClick={() => onSelect(w.id)} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Bed Grid Panel ───────────────────────────────────────────────────────────

const BED_STATUSES_ORDERED: BedStatus[] = ["occupied","available","private","hazmat","reserved","maintenance"];

function BedGridPanel({ wards, patients }: { wards: Ward[]; patients: IPDPatient[] }) {
  const [selected, setSelected] = useState("GMA");
  const [activeBed, setActiveBed] = useState<string | null>(null);

  const ward = wards.find(w => w.id === selected);

  const bedData = useMemo(() => {
    if (!ward) return [];
    return Array.from({ length: ward.totalBeds }, (_, i) => {
      const n     = i + 1;
      const bedId = `${ward.id}-${String(n).padStart(2, "0")}`;
      const patient = patients.find(p => p.bed === bedId);
      let status: BedStatus;
      if (patient && patient.status !== "discharged") status = "occupied";
      else if (n <= ward.hazmatBeds)                  status = "hazmat";
      else if (n <= ward.hazmatBeds + ward.privateBeds) status = "private";
      else if (n <= ward.hazmatBeds + ward.privateBeds + ward.maintenance) status = "maintenance";
      else if (n <= ward.hazmatBeds + ward.privateBeds + ward.maintenance + ward.reserved) status = "reserved";
      else                                             status = "available";
      return { id: bedId, num: String(n).padStart(2, "0"), status, patient };
    });
  }, [ward, patients]);

  const activeBedData = activeBed ? bedData.find(b => b.id === activeBed) : null;

  const summary = useMemo(() => {
    const counts: Partial<Record<BedStatus, number>> = {};
    bedData.forEach(b => { counts[b.status] = (counts[b.status] ?? 0) + 1; });
    return counts;
  }, [bedData]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-card">

      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/40 px-5 py-4 shrink-0">
        <div>
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Bed Status</p>
          <p className="mt-0.5 font-display text-[16px] font-black leading-none tracking-[-0.02em] text-foreground truncate">
            {ward?.name ?? "Select Ward"}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[15px] font-black" style={{ color: "oklch(0.68 0.22 145)" }}>
            {summary.available ?? 0}
          </p>
          <p className="font-sans text-[9px] text-muted-foreground">free beds</p>
        </div>
      </div>

      {/* Ward tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border/30 px-4 py-3 shrink-0">
        {wards.map(w => {
          const occ = w.occupied; const tot = w.totalBeds;
          const pct = Math.round(occ / tot * 100);
          const isSel = selected === w.id;
          return (
            <button key={w.id} onClick={() => { setSelected(w.id); setActiveBed(null); }}
              className="relative rounded-xl border px-3 py-1.5 font-mono text-[9.5px] font-bold transition-all"
              style={isSel
                ? { background: "var(--foreground)", color: "var(--background)", borderColor: "var(--foreground)" }
                : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
              {w.id}
              <span className="ml-1 font-sans text-[8px] opacity-60">{pct}%</span>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="grid grid-cols-3 gap-x-3 gap-y-1 border-b border-border/25 px-4 py-2.5 shrink-0">
        {BED_STATUSES_ORDERED.map(s => (
          <div key={s} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: BED_COLOR[s] }} />
            <span className="font-sans text-[8.5px] text-muted-foreground truncate">{BED_LABEL[s]}</span>
            {summary[s] !== undefined && (
              <span className="ml-auto font-mono text-[8px] font-bold" style={{ color: BED_COLOR[s] }}>
                {summary[s]}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Bed grid — fills remaining space */}
      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-2">
        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(5, 1fr)" }}>
          {bedData.map(b => {
            const isActive = activeBed === b.id;
            const isCritical = b.patient?.status === "critical" || b.patient?.status === "icu";
            const c = BED_COLOR[b.status];
            return (
              <motion.div key={b.id}
                onClick={() => setActiveBed(isActive ? null : b.id)}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.96 }}
                className="relative flex flex-col items-center justify-center gap-0.5 rounded-xl p-2 cursor-pointer select-none"
                style={{
                  background: isActive
                    ? `color-mix(in oklch, ${c} 35%, var(--card))`
                    : `color-mix(in oklch, ${c} 18%, var(--muted))`,
                  border: `2px solid ${isActive ? c : `color-mix(in oklch, ${c} 35%, var(--border))`}`,
                  boxShadow: isActive ? `0 0 0 3px color-mix(in oklch, ${c} 25%, transparent)` : isCritical ? `0 0 8px color-mix(in oklch, ${c} 40%, transparent)` : "none",
                  minHeight: "52px",
                }}>
                {/* Room type badge for private/hazmat */}
                {(b.status === "private" || b.status === "hazmat") && (
                  <span className="absolute -top-1.5 -left-1.5 flex h-4 w-4 items-center justify-center rounded-full font-sans text-[6.5px] font-black"
                    style={{ background: c, color: "#fff" }}>
                    {b.status === "private" ? "P" : "HZ"}
                  </span>
                )}
                <span className="font-mono text-[10px] font-black leading-none"
                  style={{ color: isActive ? c : "var(--foreground)" }}>
                  {b.num}
                </span>
                {b.patient ? (
                  <span className="font-sans text-[7px] font-semibold truncate w-full text-center leading-tight"
                    style={{ color: isActive ? c : "var(--muted-foreground)" }}>
                    {b.patient.name.split(" ")[0]}
                  </span>
                ) : (
                  <span className="font-sans text-[7px] text-muted-foreground/40 leading-tight">
                    {b.status === "available" ? "Free" : b.status === "private" ? "Free·P" : b.status === "hazmat" ? "Free·HZ" : b.status === "reserved" ? "Rsv" : "Maint"}
                  </span>
                )}
                {isCritical && (
                  <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border-2 border-card animate-pulse"
                    style={{ background: "oklch(0.55 0.22 27)" }} />
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Active bed detail */}
      <div className="shrink-0 border-t border-border/40 px-4 py-3" style={{ minHeight: "80px" }}>
        <AnimatePresence mode="wait">
          {activeBedData ? (
            <motion.div key={activeBedData.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[10.5px] font-black" style={{ color: BED_COLOR[activeBedData.status] }}>
                    {activeBedData.id}
                  </span>
                  <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold uppercase"
                    style={{ background: `color-mix(in oklch, ${BED_COLOR[activeBedData.status]} 15%, var(--card))`, color: BED_COLOR[activeBedData.status] }}>
                    {BED_LABEL[activeBedData.status]}
                  </span>
                </div>
                {activeBedData.patient && <StatusChip status={activeBedData.patient.status} />}
              </div>
              {activeBedData.patient ? (
                <>
                  <p className="font-sans text-[12.5px] font-bold text-foreground">{activeBedData.patient.name}</p>
                  <p className="font-sans text-[10.5px] text-muted-foreground leading-snug">{activeBedData.patient.diagnosis}</p>
                  <div className="flex items-center gap-3 font-mono text-[9px] text-muted-foreground/60">
                    <span>Day {activeBedData.patient.los}</span>
                    <span>·</span>
                    <span>{activeBedData.patient.doctor}</span>
                    <span>·</span>
                    <span>BP {activeBedData.patient.bp}</span>
                    <span>SpO₂ {activeBedData.patient.spo2}%</span>
                  </div>
                </>
              ) : (
                <p className="font-sans text-[11px] text-muted-foreground/50 italic">
                  {activeBedData.status === "available" ? "This bed is available for admission"
                   : activeBedData.status === "private" ? "Private single-occupancy room — available"
                   : activeBedData.status === "hazmat" ? "Isolation / hazmat room — available"
                   : activeBedData.status === "reserved" ? "Bed is reserved — pending admission"
                   : "Bed is under maintenance"}
                </p>
              )}
            </motion.div>
          ) : (
            <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="font-sans text-[10px] text-muted-foreground/35 text-center pt-2 italic">
              Click any bed to see details
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Action Menu ──────────────────────────────────────────────────────────────

function ActionMenu({ patient, onClose, onAction }: {
  patient: IPDPatient;
  onClose: () => void;
  onAction: (id: string, action: string) => void;
}) {
  const actions: { label: string; action: string; icon: React.ComponentType<{ className?: string }>; color?: string }[] = [
    { label: "Add Round Note",       action: "note",      icon: PiClipboardText,         color: "var(--foreground)"        },
    { label: "View Full Chart",      action: "chart",     icon: PiUserCircle                                                },
    { label: "Transfer Ward / Bed",  action: "transfer",  icon: PiArrowsLeftRight,        color: "oklch(0.55 0.15 250)"    },
    { label: "Discharge Patient",    action: "discharge", icon: PiSignOut,                color: "oklch(0.65 0.22 145)"    },
    ...(patient.status !== "critical" && patient.status !== "icu" ? [] : [
      { label: "Step Down from ICU", action: "stepdown",  icon: PiArrowUp,                color: "var(--accent)"           },
    ] as typeof actions),
  ];

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -4 }} transition={{ duration: 0.12 }}
      className="absolute right-0 top-full z-50 mt-1.5 w-52 overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl">
      <div className="h-[3px]" style={{ background: "var(--accent)" }} />
      <div className="py-1.5">
        {actions.map(a => (
          <button key={a.action} onClick={() => { onAction(patient.id, a.action); onClose(); }}
            className="flex w-full items-center gap-2.5 px-4 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted text-left"
            style={{ color: a.color ?? "var(--muted-foreground)" }}>
            <a.icon className="size-3.5 shrink-0" /> {a.label}
          </button>
        ))}
        <div className="mx-3 my-1 border-t border-border/40" />
        <button onClick={onClose} className="flex w-full items-center gap-2 px-4 py-2 font-sans text-[11px] text-muted-foreground hover:bg-muted">
          <PiX className="size-3.5" /> Dismiss
        </button>
      </div>
    </motion.div>
  );
}

// ─── Diagnosis Autocomplete ───────────────────────────────────────────────────

function DiagnosisInput({ value, onChange, placeholder = "Search diagnosis or ICD-10…", label, required }: {
  value: string; onChange: (v: string) => void;
  placeholder?: string; label?: string; required?: boolean;
}) {
  const [query, setQuery]     = useState(value);
  const [results, setResults] = useState<Disease[]>([]);
  const [open, setOpen]       = useState(false);
  const inputRef              = useRef<HTMLInputElement>(null);
  const dropRef               = useRef<HTMLDivElement>(null);
  const posRef                = useRef<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 0 });

  // Sync external value changes (e.g., form reset)
  useEffect(() => { setQuery(value); }, [value]);

  const handleInput = (v: string) => {
    setQuery(v);
    onChange(v);
    const hits = searchDiseases(v, 12);
    setResults(hits);
    if (inputRef.current) {
      const r = inputRef.current.getBoundingClientRect();
      posRef.current = { top: r.bottom + 4, left: r.left, width: r.width };
    }
    setOpen(hits.length > 0);
  };

  const pick = (d: Disease) => {
    const label = `${d.name}${d.icd10 ? ` (${d.icd10})` : ""}`;
    setQuery(label);
    onChange(label);
    setOpen(false);
    setResults([]);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!inputRef.current?.contains(t) && !dropRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown, true);
    return () => document.removeEventListener("mousedown", onDown, true);
  }, [open]);

  const { top, left, width } = posRef.current;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="font-sans text-[10.5px] font-bold text-foreground/70">
          {label}{required && <span className="ml-0.5" style={{ color: "var(--accent)" }}>*</span>}
        </label>
      )}
      <div className="relative">
        <PiMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/50" />
        <input
          ref={inputRef}
          value={query}
          onChange={e => handleInput(e.target.value)}
          onFocus={() => { if (results.length > 0) setOpen(true); }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-border/50 bg-background py-2.5 pl-9 pr-4 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors"
        />
        {query && (
          <button type="button" onClick={() => { setQuery(""); onChange(""); setResults([]); setOpen(false); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground transition-colors">
            <PiX className="size-3.5" />
          </button>
        )}
      </div>
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {open && results.length > 0 && (
            <motion.div
              ref={dropRef}
              key="diag-menu"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.1 }}
              style={{ position: "fixed", top, left, width, zIndex: 9999, maxHeight: "280px", overflowY: "auto" }}
              className="overflow-hidden rounded-2xl border border-border/60 bg-popover shadow-xl">
              {results.map(d => (
                <div key={d.name}
                  onMouseDown={e => { e.preventDefault(); pick(d); }}
                  className="flex cursor-pointer select-none items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-muted">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-sans text-[11.5px] font-semibold truncate text-foreground">{d.name}</span>
                    <span className="font-sans text-[9.5px] text-muted-foreground">{d.category}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {d.icd10 && (
                      <span className="rounded-full px-2 py-0.5 font-mono text-[8.5px] font-bold"
                        style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--card))", color: "var(--accent)" }}>
                        {d.icd10}
                      </span>
                    )}
                    {d.severity && (
                      <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold uppercase"
                        style={{
                          background: d.severity === "severe" ? "oklch(0.55 0.22 27 / 0.12)" : d.severity === "moderate" ? "oklch(0.62 0.16 80 / 0.12)" : "oklch(0.65 0.22 145 / 0.12)",
                          color: d.severity === "severe" ? "oklch(0.55 0.22 27)" : d.severity === "moderate" ? "oklch(0.62 0.16 80)" : "oklch(0.65 0.22 145)",
                        }}>
                        {d.severity}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

// ─── Themed Select ────────────────────────────────────────────────────────────

interface SelectOption { value: string; label: string; sub?: string; badge?: string; badgeColor?: string }

function ThemeSelect({ label, required, value, onChange, options, placeholder, disabled }: {
  label?: string; required?: boolean;
  value: string; onChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string; disabled?: boolean;
}) {
  const [open, setOpen]    = useState(false);
  const btnRef             = useRef<HTMLButtonElement>(null);
  const menuRef            = useRef<HTMLDivElement>(null);
  // Store position in a ref — updated before opening, never causes an extra render
  const posRef             = useRef<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 0 });

  const selected = options.find(o => o.value === value);

  const toggle = () => {
    if (disabled) return;
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      posRef.current = { top: r.bottom + 4, left: r.left, width: r.width };
    }
    setOpen(prev => !prev);
  };

  const pick = useCallback((v: string) => {
    onChange(v);
    setOpen(false);
  }, [onChange]);

  // Close on outside click (mousedown fires before click so option handler still fires)
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!btnRef.current?.contains(t) && !menuRef.current?.contains(t)) {
        setOpen(false);
      }
    };
    // Use capture:true so we intercept before any stopPropagation
    document.addEventListener("mousedown", onDown, true);
    return () => document.removeEventListener("mousedown", onDown, true);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const { top, left, width } = posRef.current;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="font-sans text-[10.5px] font-bold text-foreground/70">
          {label}{required && <span className="ml-0.5" style={{ color: "var(--accent)" }}>*</span>}
        </label>
      )}
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        disabled={disabled}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-border/50 bg-background px-4 py-2.5 text-left transition-colors hover:border-foreground/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40">
        <span className="font-sans text-[12px] truncate"
          style={{ color: selected ? "var(--foreground)" : "var(--muted-foreground)" }}>
          {selected ? selected.label : (placeholder ?? "Select…")}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.15 }}
          className="shrink-0">
          <PiCaretDown className="size-3.5 text-muted-foreground" />
        </motion.span>
      </button>
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.12 }}
              style={{ position: "fixed", top, left, width, zIndex: 9999, maxHeight: "260px", overflowY: "auto" }}
              className="overflow-hidden rounded-2xl border border-border/60 bg-popover shadow-xl"
              ref={menuRef}>
              {options.map(o => {
                const isSel = o.value === value;
                return (
                  <div key={o.value || "__empty__"}
                    onMouseDown={e => { e.preventDefault(); pick(o.value); }}
                    className="flex cursor-pointer select-none items-center justify-between gap-2 px-4 py-2.5 transition-colors hover:bg-muted"
                    style={isSel ? { background: "color-mix(in oklch, var(--accent) 10%, var(--muted))" } : {}}>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-sans text-[12px] font-semibold leading-none truncate"
                        style={{ color: isSel ? "var(--accent)" : "var(--foreground)" }}>
                        {o.label}
                      </span>
                      {o.sub && <span className="font-sans text-[9.5px] text-muted-foreground truncate">{o.sub}</span>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {o.badge && (
                        <span className="rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold"
                          style={{ background: `color-mix(in oklch, ${o.badgeColor ?? "var(--accent)"} 18%, var(--card))`, color: o.badgeColor ?? "var(--accent)" }}>
                          {o.badge}
                        </span>
                      )}
                      {isSel && <PiCheck className="size-3.5 shrink-0" style={{ color: "var(--accent)" }} />}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}


// ─── Admit Patient Drawer ─────────────────────────────────────────────────────

interface AdmitForm {
  name: string; age: string; gender: "M" | "F" | "";
  mrn: string; healthId: string; mobile: string;
  diagnosis: string; ward: string; bed: string; roomType: RoomType;
  doctor: string; admitType: AdmitType; insurance: InsuranceType;
  isNew: boolean;
}

const EMPTY_ADMIT: AdmitForm = {
  name: "", age: "", gender: "", mrn: "", healthId: "", mobile: "",
  diagnosis: "", ward: "", bed: "", roomType: "General",
  doctor: "", admitType: "Emergency", insurance: "Government", isNew: true,
};

const KNOWN_FOR_IPD = [
  { name: "Sunita Varma",    age: 52, gender: "F" as const, mrn: "MRN-11201", healthId: "LX-2024-11201", mobile: "98765 43210" },
  { name: "Mohammed Iqbal",  age: 63, gender: "M" as const, mrn: "MRN-11202", healthId: "LX-2024-11202", mobile: "98456 12300" },
  { name: "Ramesh Kumar",    age: 68, gender: "M" as const, mrn: "MRN-11209", healthId: "LX-2024-11209", mobile: "94567 89012" },
  { name: "Liu Wei",         age: 49, gender: "M" as const, mrn: "MRN-11207", healthId: "LX-2024-11207", mobile: "91122 33445" },
  { name: "Carlos Rivera",   age: 58, gender: "M" as const, mrn: "MRN-11214", healthId: "LX-2024-11214", mobile: "93456 78901" },
  { name: "Maria Santos",    age: 29, gender: "F" as const, mrn: "MRN-11215", healthId: "LX-2024-11215", mobile: "92345 67890" },
];

const ADMIT_DOCTORS = [
  "Dr. Aryan Kapoor", "Dr. Ravi Menon", "Dr. Suresh Pillai",
  "Dr. Kavya Reddy", "Dr. Lisa Hernandez", "Dr. Priya Sharma",
  "Dr. Samuel Okafor", "Dr. Deepa Krishnan",
];

function AdmitPatientDrawer({ open, onClose, wards, onSubmit }: {
  open: boolean; onClose: () => void;
  wards: Ward[];
  onSubmit: (form: AdmitForm) => void;
}) {
  const [form, setForm]   = useState<AdmitForm>(EMPTY_ADMIT);
  const [submitted, setSubmitted] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [results, setResults] = useState<typeof KNOWN_FOR_IPD>([]);
  const [selectedKnown, setSelectedKnown] = useState<typeof KNOWN_FOR_IPD[0] | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) { setForm(EMPTY_ADMIT); setSubmitted(false); setSearchQ(""); setResults([]); setSelectedKnown(null); document.body.style.overflow = "hidden"; }
    else { document.body.style.overflow = ""; }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) { setResults([]); return; }
    setResults(KNOWN_FOR_IPD.filter(p =>
      p.healthId.toLowerCase().includes(q) ||
      p.mobile.replace(/\s/g, "").includes(q.replace(/\s/g, "")) ||
      p.mrn.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q)
    ).slice(0, 4));
  }, [searchQ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const set = (k: keyof AdmitForm, v: AdmitForm[keyof AdmitForm]) => setForm(f => ({ ...f, [k]: v }));

  function selectKnown(p: typeof KNOWN_FOR_IPD[0]) {
    setSelectedKnown(p); setSearchQ(p.healthId); setResults([]);
    setForm(f => ({ ...f, name: p.name, age: String(p.age), gender: p.gender, mrn: p.mrn, healthId: p.healthId, mobile: p.mobile, isNew: false }));
  }

  const valid = form.name.trim() && form.age && form.gender && form.diagnosis.trim() && form.ward && form.doctor;

  const availBeds = useMemo(() => {
    if (!form.ward) return [];
    const ward = wards.find(w => w.id === form.ward);
    if (!ward) return [];
    return Array.from({ length: ward.available }, (_, i) => `${form.ward}-B${i + 1}`);
  }, [form.ward, wards]);

  const ADMIT_TYPES: AdmitType[] = ["Emergency", "Elective", "Transfer", "Referral"];
  const INSURANCE_TYPES: InsuranceType[] = ["Government", "Private", "Self-pay", "Corporate"];

  const content = (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }} className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col bg-card shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="h-[3px]" style={{ background: "var(--accent)" }} />
            <div className="flex items-center justify-between border-b border-border/40 px-8 py-5">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">IPD · Admission</p>
                <h2 className="mt-0.5 font-display text-[22px] font-black leading-none tracking-[-0.03em] text-foreground">Admit Patient</h2>
              </div>
              <button onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 text-muted-foreground hover:bg-muted transition-colors"><PiX className="size-4" /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-8 py-6 space-y-7">
              {!submitted ? (
                <>
                  {/* Search */}
                  <div>
                    <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Patient Lookup</p>
                    {selectedKnown ? (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="flex items-center gap-4 rounded-2xl border px-5 py-4"
                        style={{ borderColor: "oklch(0.65 0.22 145)", background: "oklch(0.65 0.22 145 / 0.06)" }}>
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-black"
                          style={{ background: "oklch(0.65 0.22 145 / 0.15)", color: "oklch(0.65 0.22 145)" }}>
                          {selectedKnown.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-sans text-[14px] font-bold text-foreground">{selectedKnown.name}</p>
                            <span className="rounded-full px-2 py-0.5 font-sans text-[8.5px] font-black uppercase"
                              style={{ background: "oklch(0.65 0.22 145 / 0.15)", color: "oklch(0.65 0.22 145)" }}>Existing</span>
                          </div>
                          <p className="font-mono text-[10px] text-muted-foreground mt-0.5">{selectedKnown.mrn} · {selectedKnown.healthId} · {selectedKnown.age}y {selectedKnown.gender}</p>
                        </div>
                        <button onClick={() => { setSelectedKnown(null); setSearchQ(""); setForm(EMPTY_ADMIT); }} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border/60 text-muted-foreground hover:bg-muted"><PiX className="size-3.5" /></button>
                      </motion.div>
                    ) : (
                      <div className="relative">
                        <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background px-4 py-3 focus-within:border-foreground/40 transition-colors">
                          <PiMagnifyingGlass className="size-4 shrink-0 text-muted-foreground" />
                          <input ref={searchRef} value={searchQ} onChange={e => setSearchQ(e.target.value)}
                            placeholder="Search by Health ID, mobile, or MRN"
                            className="flex-1 bg-transparent font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none" />
                          {searchQ && <button onClick={() => { setSearchQ(""); setResults([]); }}><PiX className="size-3.5 text-muted-foreground" /></button>}
                        </div>
                        <AnimatePresence>
                          {results.length > 0 && (
                            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                              className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl">
                              {results.map(p => (
                                <button key={p.mrn} onClick={() => selectKnown(p)}
                                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted border-b border-border/25 last:border-0">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-black"
                                    style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--muted))", color: "var(--accent)" }}>
                                    {p.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-sans text-[12.5px] font-semibold text-foreground">{p.name}</p>
                                    <p className="font-mono text-[9.5px] text-muted-foreground">{p.healthId} · {p.mobile} · {p.age}y {p.gender}</p>
                                  </div>
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>

                  {/* Patient details */}
                  <div>
                    <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Patient Details</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Full Name <span style={{ color: "var(--accent)" }}>*</span></label>
                        <input value={form.name} onChange={e => set("name", e.target.value)} placeholder="Patient full name"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Age <span style={{ color: "var(--accent)" }}>*</span></label>
                        <input type="number" min={0} max={120} value={form.age} onChange={e => set("age", e.target.value)} placeholder="e.g. 45"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Gender <span style={{ color: "var(--accent)" }}>*</span></label>
                        <div className="flex gap-2">
                          {(["M", "F"] as const).map(g => (
                            <button key={g} onClick={() => set("gender", g)} className="flex-1 rounded-xl border py-2.5 font-sans text-[12px] font-bold transition-all"
                              style={form.gender === g ? { background: "var(--accent)", color: "var(--accent-foreground)", borderColor: "var(--accent)" } : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                              {g === "M" ? "Male" : "Female"}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Health ID</label>
                        <input value={form.healthId} onChange={e => set("healthId", e.target.value)} readOnly={!!selectedKnown} placeholder="LX-2024-XXXXX"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors read-only:opacity-60" />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Mobile</label>
                        <input value={form.mobile} onChange={e => set("mobile", e.target.value)} placeholder="10-digit number"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                    </div>
                  </div>

                  {/* Clinical */}
                  <div>
                    <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Clinical Details</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <DiagnosisInput
                          label="Primary Diagnosis" required
                          value={form.diagnosis}
                          onChange={v => set("diagnosis", v)}
                          placeholder="Type to search diagnosis or ICD-10 code…"
                        />
                      </div>
                      <div>
                        <ThemeSelect
                          label="Attending Doctor" required
                          value={form.doctor} onChange={v => set("doctor", v)}
                          placeholder="Select doctor…"
                          options={ADMIT_DOCTORS.map(d => ({ value: d, label: d }))}
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">Admission Type <span style={{ color: "var(--accent)" }}>*</span></label>
                        <div className="flex flex-wrap gap-1.5">
                          {ADMIT_TYPES.map(t => (
                            <button key={t} onClick={() => set("admitType", t)}
                              className="rounded-full border px-3 py-1.5 font-sans text-[10.5px] font-semibold transition-all"
                              style={form.admitType === t ? { background: "var(--foreground)", color: "var(--background)", borderColor: "var(--foreground)" } : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Ward + Room Assignment + Bed + Insurance */}
                  <div>
                    <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Room Assignment &amp; Insurance</p>

                    {/* Room type visual selector */}
                    <div className="mb-4 grid grid-cols-3 gap-2.5">
                      {(["General", "Private", "Hazmat"] as RoomType[]).map(rt => {
                        const m = ROOM_TYPE_META[rt];
                        const isSel = form.roomType === rt;
                        return (
                          <button key={rt} onClick={() => set("roomType", rt)}
                            className="flex flex-col items-start gap-1.5 rounded-2xl border-2 p-4 text-left transition-all"
                            style={isSel
                              ? { borderColor: m.color, background: `color-mix(in oklch, ${m.color} 10%, var(--card))` }
                              : { borderColor: "var(--border)", background: "var(--card)" }}>
                            <span className="flex h-7 w-7 items-center justify-center rounded-xl font-mono text-[11px] font-black"
                              style={{ background: `color-mix(in oklch, ${m.color} 20%, var(--muted))`, color: m.color }}>
                              {m.icon}
                            </span>
                            <p className="font-sans text-[11.5px] font-bold" style={{ color: isSel ? m.color : "var(--foreground)" }}>{rt} Room</p>
                            <p className="font-sans text-[9.5px] text-muted-foreground leading-snug">{m.desc}</p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <ThemeSelect
                          label="Ward" required
                          value={form.ward} onChange={v => { set("ward", v); set("bed", ""); }}
                          placeholder="Select ward…"
                          options={wards.filter(w => w.available > 0).map(w => ({
                            value: w.id, label: w.name,
                            badge: `${w.available} free`,
                            badgeColor: "oklch(0.68 0.22 145)",
                          }))}
                        />
                      </div>
                      <div>
                        <ThemeSelect
                          label="Bed"
                          value={form.bed} onChange={v => set("bed", v)}
                          placeholder="Auto-assign"
                          disabled={!form.ward}
                          options={[
                            { value: "", label: "Auto-assign", sub: "System picks best available bed" },
                            ...availBeds.map(b => ({
                              value: b, label: b,
                              badge: form.roomType !== "General" ? form.roomType : undefined,
                              badgeColor: ROOM_TYPE_META[form.roomType].color,
                            })),
                          ]}
                        />
                      </div>
                      <div>
                        <ThemeSelect
                          label="Insurance"
                          value={form.insurance} onChange={v => set("insurance", v as InsuranceType)}
                          options={INSURANCE_TYPES.map(i => ({ value: i, label: i }))}
                        />
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center gap-5 py-16 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full"
                    style={{ background: "color-mix(in oklch, var(--accent) 15%, var(--card))", border: "2px solid var(--accent)" }}>
                    <PiCheckCircle className="size-8" style={{ color: "var(--accent)" }} />
                  </div>
                  <div>
                    <p className="font-display text-[22px] font-black tracking-[-0.02em] text-foreground">Patient Admitted</p>
                    <p className="mt-1 font-sans text-[12px] text-muted-foreground">{form.name} admitted to {form.ward}</p>
                  </div>
                  <div className="w-full max-w-sm rounded-2xl border border-border/40 bg-muted/30 divide-y divide-border/30 text-left">
                    {[
                      { label: "Patient",       value: form.name },
                      { label: "Ward / Bed",    value: `${form.ward} / ${form.bed || "Auto-assigned"}` },
                      { label: "Room Type",     value: form.roomType },
                      { label: "Diagnosis",     value: form.diagnosis },
                      { label: "Doctor",        value: form.doctor },
                      { label: "Admit Type",    value: form.admitType },
                      { label: "Insurance",     value: form.insurance },
                    ].map(r => (
                      <div key={r.label} className="flex items-center justify-between px-5 py-3">
                        <span className="font-sans text-[10.5px] text-muted-foreground">{r.label}</span>
                        <span className="font-sans text-[11px] font-semibold text-foreground text-right truncate max-w-[200px]">{r.value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex w-full max-w-sm gap-3">
                    <button onClick={() => { setForm(EMPTY_ADMIT); setSubmitted(false); setSearchQ(""); setSelectedKnown(null); }}
                      className="flex-1 rounded-full border border-border/60 py-2.5 font-sans text-[11.5px] font-semibold hover:bg-muted transition-colors">
                      Admit Another
                    </button>
                    <button onClick={onClose}
                      className="flex-1 rounded-full py-2.5 font-sans text-[11.5px] font-bold hover:brightness-110 transition-all"
                      style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                      Done
                    </button>
                  </div>
                </motion.div>
              )}
            </div>

            {!submitted && (
              <div className="border-t border-border/40 px-8 py-4">
                <button onClick={() => { if (valid) { onSubmit({ ...form }); setSubmitted(true); } }} disabled={!valid}
                  className="flex w-full items-center justify-center gap-2 rounded-full py-3 font-sans text-[13px] font-bold hover:brightness-110 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                  <PiUserPlus className="size-4" /> Confirm Admission
                </button>
                <p className="mt-2 text-center font-sans text-[9.5px] text-muted-foreground/45">
                  Patient will be assigned a bed and appear in the IPD census immediately
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  if (typeof window === "undefined") return null;
  return createPortal(content, document.body);
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function IPDPage() {
  const [clock, setClock]       = useState(liveClock());
  const [patients, setPatients] = useState<IPDPatient[]>(PATIENTS);
  const [wards, setWards]       = useState<Ward[]>(WARDS);
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [search, setSearch]     = useState("");
  const [wardFilter, setWardFilter] = useState("all");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [admitOpen, setAdmitOpen]   = useState(false);
  const [bedMgmtOpen, setBedMgmtOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setClock(liveClock()), 1000);
    return () => clearInterval(t);
  }, []);

  const handleAction = useCallback((id: string, action: string) => {
    setPatients(prev => prev.map(p => {
      if (p.id !== id) return p;
      if (action === "discharge") return { ...p, status: "discharged" as IPDStatus };
      if (action === "stepdown")  return { ...p, status: "stable"     as IPDStatus, ward: "GMA" };
      return p;
    }));
  }, []);

  const filtered = useMemo(() => {
    return patients.filter(p => {
      const matchTab  = filterTab === "all" || p.status === filterTab;
      const matchWard = wardFilter === "all" || p.ward === wardFilter;
      const matchQ    = !search || [p.name, p.mrn, p.diagnosis, p.doctor, p.bed].some(f => f.toLowerCase().includes(search.toLowerCase()));
      return matchTab && matchWard && matchQ;
    }).sort((a, b) => {
      const order: IPDStatus[] = ["icu","critical","stable","pending-discharge","discharged"];
      return order.indexOf(a.status) - order.indexOf(b.status);
    });
  }, [patients, filterTab, wardFilter, search]);

  const counts = useMemo(() => ({
    total:     patients.filter(p => p.status !== "discharged").length,
    icu:       patients.filter(p => p.status === "icu").length,
    critical:  patients.filter(p => p.status === "critical").length,
    stable:    patients.filter(p => p.status === "stable").length,
    pending:   patients.filter(p => p.status === "pending-discharge").length,
    discharged:patients.filter(p => p.status === "discharged").length,
    admToday:  3,
    avgLos:    Math.round(patients.filter(p => p.status !== "discharged").reduce((s, p) => s + p.los, 0) / Math.max(patients.filter(p => p.status !== "discharged").length, 1) * 10) / 10,
  }), [patients]);

  return (
    <div className="flex flex-col gap-5 px-6 py-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Dashboard › IPD</p>
          <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
            IPD Management
          </h1>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setBedMgmtOpen(true)}
            className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiSquaresFour className="size-3.5" /> Bed Management
          </button>
          <button onClick={() => setAdmitOpen(true)} aria-label="Admit patient"
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
            style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
            <PiPlus className="size-4" /> Admit Patient
          </button>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
        {[
          { label: "Inpatients",        value: counts.total,      color: "var(--foreground)"          },
          { label: "ICU",               value: counts.icu,        color: "oklch(0.50 0.22 15)"        },
          { label: "Critical",          value: counts.critical,   color: "oklch(0.55 0.22 27)"        },
          { label: "Stable",            value: counts.stable,     color: "oklch(0.65 0.22 145)"       },
          { label: "Pend. Discharge",   value: counts.pending,    color: "oklch(0.55 0.15 250)"       },
          { label: "Discharged Today",  value: counts.discharged, color: "oklch(0.50 0.00 0)"         },
          { label: "Admissions Today",  value: counts.admToday,   color: "var(--accent)"              },
          { label: "Avg LOS (days)",    value: counts.avgLos,     color: counts.avgLos > 5 ? "oklch(0.62 0.16 38)" : "var(--foreground)" },
        ].map(k => (
          <div key={k.label} className="col-span-2 sm:col-span-1 rounded-2xl bg-card px-4 py-3 sm:px-5 sm:py-4">
            <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.label}</p>
            <p className="mt-1.5 font-display text-[26px] font-black leading-none tracking-[-0.04em]"
              style={{ color: k.color }}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* ── Ward Strip ── */}
      <WardStrip wards={wards} selectedWard="ICU" onSelect={() => {}} onManage={() => setBedMgmtOpen(true)} />

      {/* ── Main Grid ── */}
      <div className="grid grid-cols-7 items-stretch gap-5">

        {/* Left: Bed Grid — stretches to match patient table height */}
        <div className="col-span-7 lg:col-span-2 flex flex-col" style={{ minHeight: "600px" }}>
          <BedGridPanel wards={wards} patients={patients} />
        </div>

        {/* Right: Patient Table */}
        <div className="col-span-7 flex flex-col gap-4 lg:col-span-5">

          {/* Filters */}
          <div className="flex flex-col gap-3 rounded-2xl bg-card px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1.5 flex-1">
              {FILTER_TABS.map(t => {
                const cnt = t.key === "all" ? patients.length : patients.filter(p => p.status === t.key).length;
                const active = filterTab === t.key;
                return (
                  <button key={t.key} onClick={() => setFilterTab(t.key)}
                    className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-sans text-[10.5px] font-semibold transition-all"
                    style={active
                      ? { background: "var(--foreground)", color: "var(--background)", borderColor: "var(--foreground)" }
                      : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                    {t.label} <span className="font-mono text-[8.5px] opacity-60">{cnt}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 overflow-hidden rounded-xl border border-border/50 bg-background px-3 py-2 focus-within:border-foreground/40 transition-colors min-w-[200px]">
              <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search patient, bed, diagnosis…"
                className="flex-1 bg-transparent font-sans text-[11.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none" />
              {search && <button onClick={() => setSearch("")}><PiX className="size-3.5 text-muted-foreground" /></button>}
            </div>
            <div className="relative">
              <select value={wardFilter} onChange={e => setWardFilter(e.target.value)}
                className="appearance-none rounded-xl border border-border/50 bg-background px-3 py-2 pr-8 font-sans text-[11.5px] text-foreground focus:border-foreground/30 focus:outline-none transition-colors cursor-pointer">
                <option value="all">All Wards</option>
                {wards.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
              <PiCaretDown className="pointer-events-none absolute right-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-2xl border border-border/50 bg-card">
            {/* Headers */}
            <div className="grid items-center gap-3 border-b border-border/40 px-5 py-3"
              style={{ gridTemplateColumns: "80px 2fr 1.5fr 1.4fr 80px 1fr 1fr 90px" }}>
              {["Bed","Patient","Diagnosis","Doctor","LOS","Vitals","Status","Actions"].map(h => (
                <span key={h} className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</span>
              ))}
            </div>

            {/* Rows */}
            <div className="max-h-[580px] overflow-y-auto divide-y divide-border/25">
              <AnimatePresence initial={false}>
                {filtered.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-12 text-center">
                    <PiHeartbeat className="size-8 text-muted-foreground/30" />
                    <p className="font-sans text-[12px] text-muted-foreground">No patients match this filter</p>
                  </div>
                ) : filtered.map(p => {
                  const warnHr  = p.hr > 100 || p.hr < 50;
                  const warnSp  = p.spo2 < 94;
                  const warnBp  = parseInt(p.bp) < 90;
                  const warnAny = warnHr || warnSp || warnBp;

                  return (
                    <motion.div key={p.id}
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      transition={{ duration: 0.1 }}
                      className="group relative grid items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/30"
                      style={{
                        gridTemplateColumns: "80px 2fr 1.5fr 1.4fr 80px 1fr 1fr 90px",
                        ...(p.status === "icu" ? { borderLeft: "3px solid oklch(0.50 0.22 15)" } :
                            p.status === "critical" ? { borderLeft: "3px solid oklch(0.55 0.22 27)" } :
                            p.status === "pending-discharge" ? { borderLeft: "3px solid oklch(0.55 0.15 250)" } : {}),
                      }}>

                      {/* Bed */}
                      <div>
                        <span className="font-mono text-[11px] font-black text-foreground">{p.bed}</span>
                        <p className="font-sans text-[8.5px] text-muted-foreground/60">{p.ward}</p>
                      </div>

                      {/* Patient */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-sans text-[12.5px] font-semibold text-foreground truncate">{p.name}</p>
                          {warnAny && <PiWarning className="size-3 shrink-0" style={{ color: "oklch(0.55 0.22 27)" }} />}
                        </div>
                        <p className="font-mono text-[9.5px] text-muted-foreground">{p.mrn} · {p.age}y {p.gender}</p>
                        <p className="font-sans text-[9px] text-muted-foreground/60">{p.admitType} · {p.insurance}</p>
                      </div>

                      {/* Diagnosis */}
                      <div className="min-w-0">
                        <p className="font-sans text-[11.5px] font-semibold text-foreground leading-snug line-clamp-2">{p.diagnosis}</p>
                        {p.secondaryDx && <p className="font-sans text-[9px] text-muted-foreground/60 truncate">{p.secondaryDx}</p>}
                      </div>

                      {/* Doctor */}
                      <div className="min-w-0">
                        <p className="font-sans text-[11.5px] font-semibold text-foreground truncate">{p.doctor}</p>
                        <p className="font-sans text-[9.5px] text-muted-foreground">{p.specialty}</p>
                      </div>

                      {/* LOS */}
                      <div>
                        <p className="font-mono text-[14px] font-black" style={{ color: p.los >= 7 ? "oklch(0.62 0.16 38)" : "var(--foreground)" }}>
                          {p.los}d
                        </p>
                        <p className="font-sans text-[9px] text-muted-foreground/60">{p.admitDate}</p>
                        {p.pendingDischarge && (
                          <p className="font-sans text-[8.5px]" style={{ color: "oklch(0.55 0.15 250)" }}>→ {p.pendingDischarge}</p>
                        )}
                      </div>

                      {/* Vitals */}
                      <div className="flex items-center gap-2">
                        <VitalAlert label="BP"   value={p.bp}   warn={warnBp} />
                        <VitalAlert label="HR"   value={p.hr}   warn={warnHr} />
                        <VitalAlert label="SpO₂" value={`${p.spo2}%`} warn={warnSp} />
                      </div>

                      {/* Status */}
                      <StatusChip status={p.status} />

                      {/* Actions */}
                      <div className="relative flex justify-end">
                        <button onClick={e => { e.stopPropagation(); setOpenMenuId(openMenuId === p.id ? null : p.id); }}
                          className="flex items-center gap-1 rounded-full border border-border/50 px-3 py-1.5 font-sans text-[10.5px] font-semibold transition-all hover:bg-muted hover:border-foreground/30">
                          Action <PiCaretDown className="size-3" />
                        </button>
                        <AnimatePresence>
                          {openMenuId === p.id && (
                            <ActionMenu patient={p} onClose={() => setOpenMenuId(null)} onAction={handleAction} />
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>

          <p className="text-right font-sans text-[10px] text-muted-foreground/50">
            {filtered.length} of {patients.length} patients
          </p>
        </div>
      </div>

      {/* ── Analytics Row ── */}
      <div className="grid grid-cols-2 gap-5">

        {/* Admission vs Discharge trend */}
        <div className="rounded-2xl bg-card p-5">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Admissions vs Discharges — Last 7 Days</p>
          <div className="mt-4 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ADMISSION_TREND} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barCategoryGap="30%">
                <XAxis dataKey="day" tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 11, fontFamily: "var(--font-mono)" }} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
                <Bar dataKey="admissions" name="Admissions" radius={[5, 5, 0, 0]} fill="var(--accent)" />
                <Bar dataKey="discharges"  name="Discharges"  radius={[5, 5, 0, 0]} fill="oklch(0.65 0.22 145)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex items-center gap-4">
            <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: "var(--accent)" }} /><span className="font-sans text-[9.5px] text-muted-foreground">Admissions</span></div>
            <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: "oklch(0.65 0.22 145)" }} /><span className="font-sans text-[9.5px] text-muted-foreground">Discharges</span></div>
          </div>
        </div>

        {/* Diagnosis Distribution */}
        <div className="rounded-2xl bg-card p-5">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Top Diagnoses — Current Inpatients</p>
          <div className="mt-4 space-y-2.5">
            {DIAGNOSIS_DIST.map((d, i) => {
              const max = Math.max(...DIAGNOSIS_DIST.map(x => x.count));
              const pct = Math.round((d.count / max) * 100);
              return (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-40 shrink-0 font-sans text-[10.5px] font-semibold text-foreground truncate">{d.name}</span>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <motion.div className="h-full rounded-full"
                      initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, delay: i * 0.07 }}
                      style={{ background: i === 0 ? "var(--accent)" : i < 3 ? "color-mix(in oklch, var(--accent) 60%, var(--muted))" : "var(--muted-foreground)" }} />
                  </div>
                  <span className="w-5 shrink-0 text-right font-mono text-[11px] font-bold text-foreground">{d.count}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 font-sans text-[10px] text-muted-foreground/60">
            Based on {patients.filter(p => p.status !== "discharged").length} active inpatients across {wards.length} wards
          </p>
        </div>
      </div>

      {/* ── Nursing Notes ── */}
      <NursingNotesGrid context="IPD" />

      {/* ── Admit Patient Drawer ── */}
      <AdmitPatientDrawer open={admitOpen} onClose={() => setAdmitOpen(false)} wards={wards} onSubmit={() => {}} />

      {/* ── Bed Management Drawer ── */}
      <AnimatePresence>
        {bedMgmtOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }} className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
              onClick={() => setBedMgmtOpen(false)} />
            <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={PANEL_SPRING}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col bg-card shadow-2xl"
              onClick={e => e.stopPropagation()}>
              <div className="h-[3px]" style={{ background: "var(--accent)" }} />
              <div className="flex items-center justify-between border-b border-border/40 px-8 py-5">
                <div>
                  <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">IPD · Configuration</p>
                  <h2 className="mt-0.5 font-display text-[22px] font-black leading-none tracking-[-0.03em] text-foreground">Bed Management</h2>
                </div>
                <button onClick={() => setBedMgmtOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 text-muted-foreground hover:bg-muted transition-colors"><PiX className="size-4" /></button>
              </div>

              <div className="flex-1 overflow-y-auto px-8 py-5 space-y-4">
                {/* Summary */}
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: "Total Beds",  value: wards.reduce((s, w) => s + w.totalBeds, 0),  color: "var(--foreground)"          },
                    { label: "Occupied",    value: wards.reduce((s, w) => s + w.occupied, 0),   color: "var(--accent)"              },
                    { label: "Available",   value: wards.reduce((s, w) => s + w.available, 0),  color: "oklch(0.65 0.22 145)"       },
                    { label: "Reserved",    value: wards.reduce((s, w) => s + w.reserved, 0),   color: "oklch(0.55 0.15 250)"       },
                  ].map(k => (
                    <div key={k.label} className="rounded-2xl bg-muted/40 px-4 py-3">
                      <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.18em] text-foreground/40">{k.label}</p>
                      <p className="mt-1 font-display text-[24px] font-black leading-none" style={{ color: k.color }}>{k.value}</p>
                    </div>
                  ))}
                </div>

                {/* Ward cards editable */}
                {wards.map(w => {
                  const pct = Math.round((w.occupied / w.totalBeds) * 100);
                  const color = pct >= 90 ? "oklch(0.55 0.22 27)" : pct >= 70 ? "oklch(0.62 0.16 38)" : "oklch(0.65 0.22 145)";
                  return (
                    <div key={w.id} className="rounded-2xl border border-border/50 bg-card overflow-hidden">
                      <div className="h-[3px]" style={{ background: color }} />
                      <div className="grid grid-cols-4 gap-4 items-center px-5 py-4">
                        <div className="col-span-2">
                          <p className="font-sans text-[13px] font-bold text-foreground">{w.name}</p>
                          <p className="font-sans text-[10px] text-muted-foreground">{w.specialty} · Floor {w.floor} · Charge: {w.chargeNurse}</p>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[9px] font-sans text-muted-foreground">
                            <span>{w.occupied} / {w.totalBeds}</span>
                            <span className="font-mono font-bold" style={{ color }}>{pct}%</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <div className="flex justify-between font-sans text-[9.5px]">
                            <span className="text-muted-foreground">Available</span>
                            <span className="font-mono font-bold" style={{ color: "oklch(0.65 0.22 145)" }}>{w.available}</span>
                          </div>
                          <div className="flex justify-between font-sans text-[9.5px]">
                            <span className="text-muted-foreground">Reserved</span>
                            <span className="font-mono font-bold" style={{ color: "oklch(0.55 0.15 250)" }}>{w.reserved}</span>
                          </div>
                          <div className="flex justify-between font-sans text-[9.5px]">
                            <span className="text-muted-foreground">Maintenance</span>
                            <span className="font-mono font-bold text-muted-foreground">{w.maintenance}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 border-t border-border/30 px-5 py-2.5">
                        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/30 mr-1">Quick adjust:</p>
                        <button onClick={() => setWards(prev => prev.map(x => x.id !== w.id ? x : { ...x, reserved: Math.max(0, x.reserved - 1), available: Math.min(x.totalBeds - x.occupied, x.available + 1) }))}
                          className="rounded-full border border-border/50 px-3 py-1 font-sans text-[10px] font-semibold transition-colors hover:bg-muted text-muted-foreground">
                          − Release Reserved
                        </button>
                        <button onClick={() => setWards(prev => prev.map(x => x.id !== w.id ? x : { ...x, reserved: x.reserved + 1, available: Math.max(0, x.available - 1) }))}
                          className="rounded-full border border-border/50 px-3 py-1 font-sans text-[10px] font-semibold transition-colors hover:bg-muted text-muted-foreground">
                          + Reserve Bed
                        </button>
                        <button onClick={() => setWards(prev => prev.map(x => x.id !== w.id ? x : { ...x, maintenance: x.maintenance + 1, available: Math.max(0, x.available - 1) }))}
                          className="rounded-full border border-border/50 px-3 py-1 font-sans text-[10px] font-semibold transition-colors hover:bg-muted text-muted-foreground">
                          Mark Maintenance
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-border/40 px-8 py-4 flex justify-end gap-2">
                <button onClick={() => setBedMgmtOpen(false)}
                  className="rounded-full border border-border/60 px-5 py-2 font-sans text-[11px] font-semibold hover:bg-muted transition-colors">
                  Close
                </button>
                <button onClick={() => setBedMgmtOpen(false)}
                  className="flex items-center gap-2 rounded-full px-5 py-2 font-sans text-[11.5px] font-bold hover:brightness-110 transition-all"
                  style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                  <PiCheck className="size-3.5" /> Save Changes
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
