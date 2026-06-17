"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { RegisterPatientDrawer } from "@/components/patients/register-patient-drawer";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, ResponsiveContainer, Tooltip,
} from "recharts";
import {
  PiUserPlus, PiX, PiCheckCircle, PiClock,
  PiBell, PiMapPin, PiShield, PiFileText, PiList,
  PiGridFour, PiClipboardText, PiHandshake, PiArrowRight,
  PiFloppyDisk, PiSiren, PiEye, PiWarningOctagon,
  PiWifiHigh,
} from "react-icons/pi";
import { SPRING_HOVER, POP_SPRING, PANEL_SPRING } from "@/lib/motion";

// ─── Health icon via CSS mask-image ──────────────────────────────────────────

function HIcon({ src, className = "", style = {} }: { src: string; className?: string; style?: React.CSSProperties }) {
  return (
    <span
      aria-hidden
      className={`inline-block ${className}`}
      style={{
        maskImage: `url('${src}')`,
        WebkitMaskImage: `url('${src}')`,
        maskSize: "contain", WebkitMaskSize: "contain",
        maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat",
        maskPosition: "center", WebkitMaskPosition: "center",
        backgroundColor: "currentColor",
        ...style,
      }}
    />
  );
}

const hi = (folder: string, name: string) => `/health-icons/filled-24px/${folder}/${name}.svg`;

// ─── Colour tokens (OKLCH only) ───────────────────────────────────────────────

const C = {
  critical:   "oklch(0.52 0.22 15)",
  emergent:   "oklch(0.70 0.27 38)",   // brand orange
  urgent:     "oklch(0.75 0.18 75)",
  lessUrgent: "oklch(0.55 0.17 148)",
  nonUrgent:  "oklch(0.52 0 0)",
  blue:       "oklch(0.48 0.17 255)",
  purple:     "oklch(0.52 0.16 290)",
} as const;

function mix(color: string, pct = 10) {
  return `color-mix(in oklch, ${color} ${pct}%, var(--card))`;
}
function mixBorder(color: string, pct = 22) {
  return `color-mix(in oklch, ${color} ${pct}%, var(--border))`;
}

// ─── Types ────────────────────────────────────────────────────────────────────

type ESI        = 1 | 2 | 3 | 4 | 5;
type BayStatus  = "occupied" | "free" | "dirty" | "resus";
type CodeKind   = "blue" | "red" | "rrt" | "trauma" | "stemi" | "stroke" | "sepsis" | "mci";
type Tab        = "triage" | "bays" | "mlc" | "handover" | "protocols" | "audit";

interface TriagePatient {
  id: string; mrn: string; esi: ESI; chief: string;
  arrivalMin: number; bp: string; spo2: number; hr: number;
  temp: number; assigned: string; bay: string; mlc: boolean;
}
interface Bay {
  id: string; label: string; status: BayStatus;
  patientId?: string; chief?: string; esi?: ESI; waitMin?: number; doctor?: string;
}
interface MlcCase {
  id: string; caseNo: string; type: string; policeRef?: string;
  notified: boolean; docReady: boolean; bay: string;
}
interface IncomingUnit { unit: string; eta: number; chief: string; esi?: ESI; }
interface AuditEntry   { ts: string; actor: string; action: string; subject: string; phi: boolean; }
interface ActiveCode   { kind: CodeKind; location: string; activatedBy: string; startedAt: Date; }

// ─── Code metadata ────────────────────────────────────────────────────────────

const CODE_META: Record<CodeKind, {
  label: string; short: string; color: string; desc: string;
  icon: string;          // health-icon path
}> = {
  blue:   { label: "Code Blue",      short: "Blue",    color: C.blue,       desc: "Cardiac / respiratory arrest",          icon: hi("devices",   "defibrillator")       },
  red:    { label: "Code Red",       short: "Red",     color: C.critical,   desc: "Fire or smoke detected",                icon: hi("symbols",   "hazardous")           },
  rrt:    { label: "Rapid Response", short: "RRT",     color: C.emergent,   desc: "Deteriorating patient — RRT team",      icon: hi("symbols",   "heartbeat")           },
  trauma: { label: "Trauma Alert",   short: "Trauma",  color: C.emergent,   desc: "Major trauma — activate trauma team",   icon: hi("vehicles",  "ambulance")           },
  stemi:  { label: "STEMI Alert",    short: "STEMI",   color: C.critical,   desc: "ST-elevation MI — cath lab activation", icon: hi("symbols",   "heart_cardiogram")    },
  stroke: { label: "Stroke Alert",   short: "Stroke",  color: C.purple,     desc: "Stroke protocol — tPA window active",   icon: hi("symbols",   "cardiogram")          },
  sepsis: { label: "Sepsis Alert",   short: "Sepsis",  color: C.lessUrgent, desc: "Sepsis bundle — ABx within 1 hour",     icon: hi("symbols",   "risk_analysis")       },
  mci:    { label: "MCI Alert",      short: "MCI",     color: C.critical,   desc: "Mass casualty incident — surge plan",   icon: hi("vehicles",  "helicopter")          },
};

const ESI_META: Record<ESI, { label: string; color: string; bg: string }> = {
  1: { label: "Critical",    color: C.critical,   bg: mix(C.critical,   12) },
  2: { label: "Emergent",    color: C.emergent,   bg: mix(C.emergent,   12) },
  3: { label: "Urgent",      color: C.urgent,     bg: mix(C.urgent,     12) },
  4: { label: "Less Urgent", color: C.lessUrgent, bg: mix(C.lessUrgent, 10) },
  5: { label: "Non-Urgent",  color: C.nonUrgent,  bg: mix(C.nonUrgent,   8) },
};

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_TRIAGE: TriagePatient[] = [
  { id: "PT-0041", mrn: "MRN-****1", esi: 1, chief: "Chest pain, diaphoresis, BP 70/40",     arrivalMin: 4,  bp: "70/40",  spo2: 88,  hr: 118, temp: 36.2, assigned: "Dr. Ramesh",   bay: "Resus-1", mlc: false },
  { id: "PT-0087", mrn: "MRN-****7", esi: 2, chief: "Acute dyspnoea, SpO₂ 84%",             arrivalMin: 9,  bp: "148/90", spo2: 84,  hr: 124, temp: 37.8, assigned: "Dr. Chen",     bay: "Bay-2",   mlc: false },
  { id: "PT-0112", mrn: "MRN-****2", esi: 2, chief: "Altered mental status, GCS 10",        arrivalMin: 12, bp: "90/60",  spo2: 94,  hr: 102, temp: 38.9, assigned: "Dr. Sharma",   bay: "Bay-3",   mlc: false },
  { id: "PT-0065", mrn: "MRN-****5", esi: 3, chief: "RTA — scalp laceration, conscious",    arrivalMin: 18, bp: "128/82", spo2: 98,  hr: 88,  temp: 36.8, assigned: "Dr. Okafor",   bay: "Bay-4",   mlc: true  },
  { id: "PT-0033", mrn: "MRN-****3", esi: 3, chief: "Acute abdomen, guarding present",      arrivalMin: 22, bp: "110/70", spo2: 97,  hr: 94,  temp: 38.1, assigned: "Dr. Ramesh",   bay: "Bay-5",   mlc: false },
  { id: "PT-0099", mrn: "MRN-****9", esi: 3, chief: "Febrile seizure, post-ictal phase",    arrivalMin: 31, bp: "122/78", spo2: 96,  hr: 100, temp: 39.4, assigned: "Unassigned",   bay: "Bay-6",   mlc: false },
  { id: "PT-0078", mrn: "MRN-****8", esi: 4, chief: "Ankle sprain with swelling",           arrivalMin: 45, bp: "120/80", spo2: 99,  hr: 76,  temp: 36.5, assigned: "Dr. Patel",    bay: "Bay-7",   mlc: false },
  { id: "PT-0054", mrn: "MRN-****4", esi: 4, chief: "Dysuria and urinary frequency",        arrivalMin: 58, bp: "118/76", spo2: 99,  hr: 72,  temp: 37.2, assigned: "Dr. Nakamura", bay: "Bay-8",   mlc: false },
  { id: "PT-0021", mrn: "MRN-****1", esi: 5, chief: "Prescription refill request",          arrivalMin: 72, bp: "124/82", spo2: 100, hr: 68,  temp: 36.6, assigned: "Dr. Patel",    bay: "Bay-9",   mlc: false },
];

const MOCK_BAYS: Bay[] = [
  { id: "r1", label: "Resus 1",  status: "resus",    patientId: "PT-0041", chief: "Cardiogenic shock",           esi: 1, waitMin: 4,  doctor: "Dr. Ramesh"   },
  { id: "r2", label: "Resus 2",  status: "occupied", patientId: "PT-0087", chief: "Acute respiratory failure",   esi: 2, waitMin: 9,  doctor: "Dr. Chen"     },
  { id: "b1", label: "Bay 3",    status: "occupied", patientId: "PT-0112", chief: "AMS / GCS 10",               esi: 2, waitMin: 12, doctor: "Dr. Sharma"   },
  { id: "b2", label: "Bay 4",    status: "occupied", patientId: "PT-0065", chief: "RTA — scalp laceration",     esi: 3, waitMin: 18, doctor: "Dr. Okafor"   },
  { id: "b3", label: "Bay 5",    status: "occupied", patientId: "PT-0033", chief: "Acute abdomen",              esi: 3, waitMin: 22, doctor: "Dr. Ramesh"   },
  { id: "b4", label: "Bay 6",    status: "occupied", patientId: "PT-0099", chief: "Febrile seizure",            esi: 3, waitMin: 31, doctor: "Unassigned"   },
  { id: "b5", label: "Bay 7",    status: "occupied", patientId: "PT-0078", chief: "Ankle sprain",               esi: 4, waitMin: 45, doctor: "Dr. Patel"    },
  { id: "b6", label: "Bay 8",    status: "free"    },
  { id: "b7", label: "Bay 9",    status: "dirty"   },
  { id: "b8", label: "Bay 10",   status: "free"    },
  { id: "b9", label: "Bay 11",   status: "free"    },
  { id: "b10",label: "Bay 12",   status: "dirty"   },
];

const MOCK_MLC: MlcCase[] = [
  { id: "m1", caseNo: "MLC-2026-0047", type: "Road Traffic Accident",  policeRef: "FIR #4421", notified: true,  docReady: true,  bay: "Bay-4"   },
  { id: "m2", caseNo: "MLC-2026-0046", type: "Alleged Assault",        policeRef: undefined,   notified: false, docReady: false, bay: "Bay-2"   },
  { id: "m3", caseNo: "MLC-2026-0045", type: "Suspected Poisoning",    policeRef: "FIR #4418", notified: true,  docReady: false, bay: "Resus-2" },
];

const MOCK_INCOMING: IncomingUnit[] = [
  { unit: "Ambulance-07", eta: 3,  chief: "STEMI suspected, 62M",         esi: 1 },
  { unit: "Ambulance-12", eta: 8,  chief: "Poly-trauma RTA — 3 victims",  esi: 2 },
  { unit: "Paramedic-03", eta: 14, chief: "Paediatric febrile convulsion", esi: 3 },
];

const MOCK_AUDIT: AuditEntry[] = [
  { ts: "17:58:02", actor: "Dr. Ramesh",  action: "Activated Code Blue",        subject: "Bay Resus-1", phi: false },
  { ts: "17:55:41", actor: "Nurse Kavya", action: "Viewed patient vitals",      subject: "PT-0041",     phi: true  },
  { ts: "17:52:18", actor: "Dr. Chen",    action: "Ordered portable CXR",       subject: "PT-0087",     phi: true  },
  { ts: "17:49:03", actor: "System",      action: "Triage auto-assigned bay",   subject: "PT-0112",     phi: false },
  { ts: "17:44:55", actor: "Dr. Okafor",  action: "Filed MLC report",           subject: "PT-0065",     phi: true  },
  { ts: "17:40:12", actor: "Nurse Rana",  action: "Registered patient",         subject: "PT-0033",     phi: true  },
  { ts: "17:36:07", actor: "Dr. Sharma",  action: "Ended Rapid Response",       subject: "Bay-3",       phi: false },
];

const PROTOCOLS = [
  { icon: hi("devices",  "defibrillator"),        title: "Code Blue Protocol",    sub: "Cardiac arrest response",    tags: ["CPR","Defib","ACLS"]         },
  { icon: hi("devices",  "stethoscope"),           title: "ACLS / ATLS",          sub: "Advanced cardiac / trauma",  tags: ["Airway","Circulation"]       },
  { icon: hi("vehicles", "ambulance"),             title: "Trauma Bay Activation", sub: "Major trauma protocol",     tags: ["Surgery","Blood","Imaging"]  },
  { icon: hi("people",   "pregnant"),              title: "Obstetric Emergency",   sub: "OB emergency escalation",   tags: ["OB","Neonatal","ICU"]        },
  { icon: hi("symbols",  "cardiogram"),            title: "Stroke Fast-Track",     sub: "tPA window — 4.5 h clock",  tags: ["CT","tPA","Neurology"]       },
  { icon: hi("ppe",      "ppe_suit"),              title: "Isolation Protocol",    sub: "Infection control steps",   tags: ["PPE","Cohort","Lab"]         },
  { icon: hi("devices",  "intravenous_bag"),       title: "Sepsis Bundle",         sub: "Hour-1 bundle adherence",   tags: ["Cultures","IV-ABX","Fluids"] },
  { icon: hi("vehicles", "helicopter"),            title: "MCI Surge Plan",        sub: "Mass casualty escalation",  tags: ["Surge","Comms","Triage"]     },
];

// Sparkline data per metric card (last 8 hours)
const SPARK_PATIENTS = [5, 7, 6, 9, 8, 11, 9, 9];
const SPARK_BEDS     = [4, 5, 4, 3, 4, 5, 5, 5];

const THROUGHPUT = [
  { h: "08", arrivals: 4,  discharged: 2  },
  { h: "09", arrivals: 6,  discharged: 3  },
  { h: "10", arrivals: 5,  discharged: 5  },
  { h: "11", arrivals: 9,  discharged: 4  },
  { h: "12", arrivals: 7,  discharged: 6  },
  { h: "13", arrivals: 8,  discharged: 7  },
  { h: "14", arrivals: 6,  discharged: 8  },
  { h: "15", arrivals: 5,  discharged: 5  },
  { h: "16", arrivals: 11, discharged: 4  },
  { h: "17", arrivals: 9,  discharged: 3  },
];

// ─── Simple KPI card (matches screenshot top row — no border) ─────────────────

interface SimpleKpiProps {
  eyebrow:  string;
  value:    string | number;
  unit?:    string;
  delta?:   string;
  positive?: boolean;
  link?:    string;
  linkLabel?: string;
  icon?:    string;    // health-icon path
  accent?:  boolean;  // highlight value in brand color
}

function SimpleKpiCard({ eyebrow, value, unit, delta, positive, link, linkLabel, icon, accent }: SimpleKpiProps) {
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl bg-card p-5">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">{eyebrow}</p>

      {/* Value + inline delta */}
      <div className="flex items-baseline gap-2">
        <span
          className="font-mono text-[40px] font-black leading-none tracking-[-0.03em]"
          style={{ color: accent ? "var(--accent)" : "var(--foreground)" }}
        >
          {value}
        </span>
        {unit && <span className="font-sans text-[12px] text-muted-foreground">{unit}</span>}
        {delta && (
          <span
            className="flex items-center gap-0.5 font-sans text-[11px] font-bold"
            style={{ color: positive ? C.lessUrgent : C.critical }}
          >
            {positive ? "↑" : "↓"} {delta}
          </span>
        )}
      </div>

      {link && (
        <a href={link} className="mt-1 font-sans text-[10px] font-semibold transition-opacity hover:opacity-70"
          style={{ color: "var(--accent)" }}>
          {linkLabel} →
        </a>
      )}
    </div>
  );
}

// ─── Metric card with sparkline + progress + breakdown (screenshot lower row) ─

interface BreakdownItem { label: string; value: number; color?: string; }
interface MetricCardProps {
  eyebrow:    string;
  value:      string | number;
  unit?:      string;
  delta?:     string;
  positive?:  boolean;
  sub:        string;
  sparkData:  number[];
  sparkColor: string;
  progress:   number;   // 0–100
  progressLabel?: string;
  breakdown:  BreakdownItem[];
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const pts = data.map((v, i) => ({ i, v }));
  // unique gradient id safe across multiple cards
  const gradId = `spk-${color.replace(/[^a-z0-9]/gi, "").slice(0, 10)}`;
  return (
    <ResponsiveContainer width="100%" height={52}>
      <AreaChart data={pts} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"   stopColor={color} stopOpacity={0.18} />
            <stop offset="100%" stopColor={color} stopOpacity={0}    />
          </linearGradient>
        </defs>
        <Area
          type="monotone" dataKey="v"
          stroke={color} strokeWidth={1.5}
          fill={`url(#${gradId})`}
          dot={false} isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function MetricCard({ eyebrow, value, unit, delta, positive, sub, sparkData, sparkColor, progress, progressLabel, breakdown }: MetricCardProps) {
  return (
    <div className="flex flex-col gap-0 rounded-2xl bg-card p-5">

      {/* Eyebrow */}
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">{eyebrow}</p>

      {/* Value row — number + inline delta (exact screenshot layout) */}
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-mono text-[40px] font-black leading-none tracking-[-0.03em] text-foreground">{value}</span>
        {unit && <span className="font-sans text-[12px] text-muted-foreground">{unit}</span>}
        {delta && (
          <span
            className="flex items-center gap-0.5 font-sans text-[11px] font-bold"
            style={{ color: positive ? C.lessUrgent : C.critical }}
          >
            {positive ? "↑" : "↓"} {delta}
          </span>
        )}
      </div>

      {/* Subtitle */}
      <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">{sub}</p>

      {/* Sparkline — full bleed, 52 px tall */}
      <div className="mt-4 -mx-5">
        <Sparkline data={sparkData} color={sparkColor} />
      </div>

      {/* Progress row */}
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-sans text-[8.5px] font-bold uppercase tracking-[0.2em] text-foreground/35">Progress</span>
          <span className="font-mono text-[10px] font-bold text-foreground">{progressLabel ?? `${progress}%`}</span>
        </div>
        <div className="h-[3px] w-full overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full"
            style={{ background: "var(--accent)" }}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      {/* Breakdown */}
      <div className="mt-4 divide-y divide-border/40">
        {breakdown.map(item => (
          <div key={item.label} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
            <span className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">
              {item.label}
            </span>
            <span className="font-mono text-[13px] font-black" style={{ color: item.color ?? "var(--foreground)" }}>
              {item.value}
            </span>
          </div>
        ))}
      </div>

    </div>
  );
}

// ─── Incoming ambulance card (dedicated, no border) ───────────────────────────

function IncomingCard() {
  const sorted = [...MOCK_INCOMING].sort((a, b) => a.eta - b.eta);
  return (
    <div className="rounded-2xl bg-card p-5">
      {/* Header */}
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: mix(C.emergent, 12) }}>
          <HIcon src={hi("vehicles", "ambulance")} className="h-4 w-4" style={{ color: C.emergent }} />
        </span>
        <div>
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">En Route</p>
          <p className="font-display text-[15px] font-black leading-tight tracking-[-0.02em] text-foreground">
            Incoming Units
          </p>
        </div>
        <span
          className="ml-auto flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-sans text-[8.5px] font-bold uppercase tracking-[0.1em]"
          style={{ background: mix(C.emergent, 10), color: C.emergent }}
        >
          <PulseDot color={C.emergent} size={5} />
          {sorted.length} unit{sorted.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Unit rows */}
      <div className="space-y-0">
        {sorted.map((unit, i) => {
          const esiM = unit.esi ? ESI_META[unit.esi] : null;
          const urgent = unit.eta <= 5;
          return (
            <motion.div
              key={unit.unit}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="flex items-center gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-muted/50"
            >
              {/* ETA bubble */}
              <div
                className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl py-2"
                style={{ background: urgent ? mix(C.critical, 14) : mix(C.emergent, 10) }}
              >
                <span
                  className="font-mono text-[18px] font-black leading-none tracking-[-0.02em]"
                  style={{ color: urgent ? C.critical : C.emergent }}
                >
                  {unit.eta}
                </span>
                <span
                  className="font-sans text-[8px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: urgent ? C.critical : C.emergent, opacity: 0.7 }}
                >
                  min
                </span>
              </div>

              {/* Info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-sans text-[12px] font-bold text-foreground">{unit.unit}</span>
                  {esiM && (
                    <span
                      className="font-mono text-[8.5px] font-bold uppercase"
                      style={{ color: esiM.color, background: esiM.bg, padding: "2px 6px", borderRadius: 3 }}
                    >
                      ESI-{unit.esi}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate font-sans text-[11px] text-muted-foreground">{unit.chief}</p>
              </div>

              {/* urgency indicator */}
              {urgent && <PulseDot color={C.critical} size={6} />}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pad2(n: number) { return n.toString().padStart(2, "0"); }
function liveClock()     { const d = new Date(); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`; }
function esiCount(e: ESI){ return MOCK_TRIAGE.filter(p => p.esi === e).length; }
function useElapsed(startedAt: Date | null) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!startedAt) { setSecs(0); return; }
    const update = () => setSecs(Math.floor((Date.now() - startedAt.getTime()) / 1000));
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [startedAt]);
  const m = Math.floor(secs / 60), s = secs % 60;
  return m > 0 ? `${m}m ${pad2(s)}s` : `${secs}s`;
}

// ─── Pulse dot ────────────────────────────────────────────────────────────────

function PulseDot({ color, size = 8 }: { color: string; size?: number }) {
  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: size + 10, height: size + 10 }}>
      <span className="absolute inset-0 animate-ping rounded-full opacity-25" style={{ background: color }} />
      <span className="relative rounded-full" style={{ width: size, height: size, background: color }} />
    </span>
  );
}

// ─── ESI badge ────────────────────────────────────────────────────────────────

function EsiBadge({ esi, compact }: { esi: ESI; compact?: boolean }) {
  const m = ESI_META[esi];
  return (
    <span
      className="inline-flex items-center font-mono font-bold uppercase"
      style={{
        fontSize: compact ? 8.5 : 9.5,
        padding: compact ? "2px 6px" : "3px 7px",
        background: m.bg, color: m.color, borderRadius: 4,
      }}
    >
      ESI-{esi}
    </span>
  );
}

// ─── Code toggle card ─────────────────────────────────────────────────────────

function CodeToggleCard({
  kind,
  active,
  onTrigger,
  onEnd,
}: {
  kind: CodeKind;
  active: ActiveCode | null;
  onTrigger: () => void;
  onEnd: () => void;
}) {
  const m         = CODE_META[kind];
  const isMe      = active?.kind === kind;
  const elapsed   = useElapsed(isMe ? active!.startedAt : null);
  const anyActive = active !== null;

  // Full-color card — white text on solid background
  // Active: full color + shimmer + pulse; Inactive: full color, slightly dimmed when another is active
  return (
    <motion.div
      layout
      whileHover={!isMe && !anyActive ? { scale: 1.03 } : {}}
      whileTap={{ scale: 0.97 }}
      transition={SPRING_HOVER}
      className="relative flex flex-col overflow-hidden rounded-2xl"
      style={{
        background: m.color,
        opacity: anyActive && !isMe ? 0.45 : 1,
        cursor: anyActive && !isMe ? "not-allowed" : "default",
      }}
    >
      {/* Active shimmer sweep */}
      {isMe && (
        <motion.div
          className="pointer-events-none absolute inset-0"
          animate={{ x: ["-120%", "220%"] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut", repeatDelay: 0.8 }}
          style={{ background: "linear-gradient(90deg, transparent, oklch(1 0 0 / 0.18), transparent)" }}
        />
      )}

      <div className="flex flex-col gap-3 p-4">
        {/* Icon + status row */}
        <div className="flex items-start justify-between">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: "oklch(1 0 0 / 0.15)" }}>
            <HIcon src={m.icon} className="h-5 w-5" style={{ color: "oklch(1 0 0)" }} />
          </span>
          {isMe
            ? <PulseDot color="oklch(1 0 0)" size={7} />
            : (
              <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold uppercase tracking-[0.12em]"
                style={{ background: "oklch(1 0 0 / 0.15)", color: "oklch(1 0 0 / 0.85)" }}>
                READY
              </span>
            )
          }
        </div>

        {/* Label + desc */}
        <div>
          <p className="font-display text-[13.5px] font-black leading-tight tracking-[-0.02em]"
            style={{ color: "oklch(1 0 0)" }}>
            {m.label}
          </p>
          <p className="mt-0.5 font-sans text-[9.5px] leading-snug" style={{ color: "oklch(1 0 0 / 0.65)" }}>
            {isMe
              ? <><span style={{ color: "oklch(1 0 0 / 0.9)", fontWeight: 600 }}>{active!.location}</span> · {elapsed}</>
              : m.desc}
          </p>
        </div>

        {/* Action button */}
        {isMe ? (
          <button
            onClick={onEnd}
            className="mt-1 flex items-center justify-center gap-1.5 rounded-xl py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110"
            style={{ background: "oklch(1 0 0 / 0.20)", color: "oklch(1 0 0)" }}
          >
            <PiCheckCircle className="size-3.5" /> End Code
          </button>
        ) : (
          <button
            onClick={onTrigger}
            disabled={anyActive}
            className="mt-1 flex items-center justify-center gap-1.5 rounded-xl py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110 disabled:pointer-events-none"
            style={{ background: "oklch(1 0 0 / 0.15)", color: "oklch(1 0 0)" }}
          >
            <PiSiren className="size-3.5" /> Activate
          </button>
        )}
      </div>
    </motion.div>
  );
}

// ─── Code activation modal ─────────────────────────────────────────────────────

function CodeModal({ kind, onConfirm, onClose }: { kind: CodeKind; onConfirm: (loc: string) => void; onClose: () => void; }) {
  const m = CODE_META[kind];
  const [step, setStep]       = useState<1 | 2>(1);
  const [location, setLoc]    = useState("");
  const [confirm, setConfirm] = useState("");
  const valid = confirm.toUpperCase() === "ACTIVATE" && location.trim().length > 0;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[500] flex items-center justify-center"
      style={{ background: "oklch(0 0 0 / 0.65)", backdropFilter: "blur(6px)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ scale: 0.93, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.93, y: 16 }}
        transition={POP_SPRING}
        className="w-full max-w-[420px] overflow-hidden rounded-2xl border bg-card shadow-2xl"
        style={{ borderColor: mixBorder(m.color, 40) }}
      >
        {/* Top stripe */}
        <div className="flex items-center gap-3 px-6 py-4" style={{ background: mix(m.color, 10) }}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: mix(m.color, 20) }}>
            <HIcon src={m.icon} className="h-5 w-5" style={{ color: m.color }} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">
              Universal Event Trigger
            </p>
            <h2 className="font-display text-[18px] font-black leading-tight tracking-[-0.03em]" style={{ color: m.color }}>
              {m.label}
            </h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-muted">
            <PiX className="size-4 text-muted-foreground" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <p className="font-sans text-[12px] text-muted-foreground">{m.desc}</p>

          {/* Step pills */}
          <div className="flex items-center gap-2">
            {[1, 2].map(n => (
              <span key={n} className="flex items-center gap-1.5">
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-bold"
                  style={{ background: step >= n ? m.color : "var(--muted)", color: step >= n ? "#fff" : "var(--muted-foreground)" }}
                >{n}</span>
                <span className="font-sans text-[10px] text-muted-foreground">
                  {n === 1 ? "Location" : "Confirm"}
                </span>
                {n < 2 && <span className="mx-1 h-px w-5 bg-border" />}
              </span>
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {step === 1 ? (
              <motion.div key="s1" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}>
                <label className="mb-1.5 block font-sans text-[9.5px] font-bold uppercase tracking-[0.15em] text-foreground/40">
                  Location / Bay
                </label>
                <input
                  autoFocus value={location} onChange={e => setLoc(e.target.value)}
                  placeholder="e.g. Resus-1, Bay 3, Ward 4B…"
                  onKeyDown={e => e.key === "Enter" && location.trim() && setStep(2)}
                  className="w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 font-sans text-[13px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none transition-colors"
                  onFocus={e => (e.currentTarget.style.borderColor = m.color)}
                  onBlur={e  => (e.currentTarget.style.borderColor = "")}
                  style={{ borderRadius: 12 }}
                />
              </motion.div>
            ) : (
              <motion.div key="s2" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} className="space-y-3">
                <div className="flex items-center gap-2 rounded-xl border border-border/40 bg-muted/40 px-4 py-2.5">
                  <PiMapPin className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="font-sans text-[13px] font-semibold text-foreground">{location}</span>
                </div>
                <div>
                  <label className="mb-1.5 block font-sans text-[9.5px] font-bold uppercase tracking-[0.15em] text-foreground/40">
                    Type <span style={{ color: m.color }}>ACTIVATE</span> to confirm
                  </label>
                  <input
                    autoFocus value={confirm} onChange={e => setConfirm(e.target.value.toUpperCase())}
                    placeholder="ACTIVATE"
                    onKeyDown={e => e.key === "Enter" && valid && onConfirm(location)}
                    className="w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 font-mono text-[13px] font-bold uppercase tracking-[0.15em] placeholder:text-muted-foreground/30 focus:outline-none transition-colors"
                    onFocus={e => (e.currentTarget.style.borderColor = m.color)}
                    onBlur={e  => (e.currentTarget.style.borderColor = "")}
                    style={{ borderRadius: 12, color: m.color }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-between pt-1">
            {step === 2
              ? <button onClick={() => setStep(1)} className="font-sans text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors">← Back</button>
              : <span />
            }
            {step === 1 ? (
              <button
                onClick={() => location.trim() && setStep(2)}
                disabled={!location.trim()}
                className="flex items-center gap-2 rounded-full px-5 py-2 font-sans text-[12px] font-bold disabled:opacity-40"
                style={{ background: m.color, color: "#fff" }}
              >
                Continue <PiArrowRight className="size-3.5" />
              </button>
            ) : (
              <button
                onClick={() => valid && onConfirm(location)}
                disabled={!valid}
                className="flex items-center gap-2 rounded-full px-5 py-2 font-sans text-[12px] font-bold disabled:opacity-40"
                style={{ background: m.color, color: "#fff" }}
              >
                <PiSiren className="size-4" /> Trigger {m.label}
              </button>
            )}
          </div>

          <p className="border-t border-border/40 pt-3 font-sans text-[9px] text-muted-foreground/50">
            <PiShield className="mr-1 inline size-3" />
            HIPAA audit entry created on activation. Actor identity and timestamp are immutably logged.
          </p>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}

// ─── Active code banner ───────────────────────────────────────────────────────

function ActiveCodeBanner({ code, onEnd }: { code: ActiveCode; onEnd: () => void }) {
  const m       = CODE_META[code.kind];
  const elapsed = useElapsed(code.startedAt);
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
      transition={PANEL_SPRING}
      className="flex flex-wrap items-center gap-3 overflow-hidden rounded-2xl px-5 py-4"
      style={{ background: mix(m.color, 10) }}
    >
      {/* Left stripe */}
      <span className="absolute left-0 top-0 h-full w-1 rounded-l-2xl" style={{ background: m.color }} />
      <PulseDot color={m.color} size={9} />
      <div>
        <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.2em] text-foreground/40">Active Universal Event</p>
        <p className="font-display text-[16px] font-black tracking-[-0.03em]" style={{ color: m.color }}>
          {m.label}
          <span className="ml-2 font-sans text-[12px] font-normal text-muted-foreground">— {code.location}</span>
        </p>
      </div>
      <div className="flex items-center gap-1.5 rounded-full border border-border/50 bg-card px-3 py-1">
        <PiClock className="size-3 text-muted-foreground" />
        <span className="font-mono text-[11px] font-bold tabular-nums">{elapsed}</span>
      </div>
      <div className="flex items-center gap-1.5 rounded-full border border-border/50 bg-card px-3 py-1">
        <PiWifiHigh className="size-3" style={{ color: m.color }} />
        <span className="font-sans text-[10px] font-semibold">Broadcast · {code.activatedBy}</span>
      </div>
      <div className="ml-auto">
        <button
          onClick={onEnd}
          className="flex items-center gap-1.5 rounded-full border border-border/50 bg-card px-4 py-1.5 font-sans text-[11px] font-bold transition-colors hover:bg-muted"
        >
          <PiCheckCircle className="size-3.5" /> End {m.short}
        </button>
      </div>
    </motion.div>
  );
}

// ─── Bay cell ─────────────────────────────────────────────────────────────────

function BayCell({ bay }: { bay: Bay }) {
  type SI = { color: string; label: string; icon: string };
  const STATUS: Record<BayStatus, SI> = {
    resus:    { color: C.critical,   label: "RESUS",    icon: hi("devices",  "defibrillator") },
    occupied: { color: C.emergent,   label: "OCCUPIED", icon: hi("devices",  "hospitalized")  },
    free:     { color: C.lessUrgent, label: "FREE",     icon: hi("devices",  "inpatient")     },
    dirty:    { color: C.urgent,     label: "DIRTY",    icon: hi("devices",  "observation")   },
  };
  const s = STATUS[bay.status];

  return (
    <motion.div
      whileHover={{ scale: 1.02 }} transition={SPRING_HOVER}
      className="relative flex flex-col gap-3 overflow-hidden rounded-2xl border p-4"
      style={{ background: mix(s.color, bay.status === "free" ? 5 : 7), borderColor: mixBorder(s.color, bay.status === "resus" ? 35 : 18) }}
    >
      {/* Status accent line */}
      <span className="absolute left-0 top-0 h-full w-0.5 rounded-full" style={{ background: s.color }} />

      {/* Top row */}
      <div className="flex items-center justify-between pl-2">
        <span className="font-display text-[13px] font-black tracking-[-0.02em] text-foreground">
          {bay.label}
        </span>
        <span
          className="rounded font-mono text-[8px] font-bold uppercase px-1.5 py-0.5"
          style={{ background: mix(s.color, 14), color: s.color, borderRadius: 3 }}
        >
          {s.label}
        </span>
      </div>

      {/* Icon */}
      <span
        className="flex h-9 w-9 items-center justify-center rounded-xl pl-2"
        style={{ background: mix(s.color, 12) }}
      >
        <HIcon src={s.icon} className="h-5 w-5" style={{ color: s.color }} />
      </span>

      {/* Content */}
      <div className="pl-2 min-w-0">
        {bay.esi && <EsiBadge esi={bay.esi} compact />}
        {bay.chief && (
          <p className="mt-1.5 font-sans text-[10.5px] font-semibold text-foreground line-clamp-2 leading-snug">
            {bay.chief}
          </p>
        )}
        {bay.doctor && (
          <p className="mt-1 font-sans text-[9.5px] text-muted-foreground">{bay.doctor}</p>
        )}
        {bay.waitMin !== undefined && (
          <p className="mt-0.5 font-mono text-[9px] text-muted-foreground/60">{bay.waitMin}m</p>
        )}
        {bay.status === "free" && (
          <p className="mt-1 font-sans text-[10px] text-muted-foreground/60">Available</p>
        )}
        {bay.status === "dirty" && (
          <p className="mt-1 font-sans text-[10px]" style={{ color: C.urgent }}>Cleaning required</p>
        )}
      </div>
    </motion.div>
  );
}

// ─── Tabs config ──────────────────────────────────────────────────────────────

const TABS: { key: Tab; label: string; Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }> }[] = [
  { key: "triage",    label: "Triage Queue",   Icon: PiList          },
  { key: "bays",      label: "ER Bays",        Icon: PiGridFour      },
  { key: "mlc",       label: "MLC Cases",      Icon: PiFileText      },
  { key: "handover",  label: "Shift Handover", Icon: PiHandshake     },
  { key: "protocols", label: "Protocols",      Icon: PiClipboardText },
  { key: "audit",     label: "Audit Trail",    Icon: PiShield        },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function EmergencyPage() {
  const [clock, setClock]         = useState(liveClock());
  const [tab, setTab]             = useState<Tab>("triage");
  const [hoverTab, setHoverTab]   = useState({ x: 0, w: 0, visible: false });
  const [activeCode, setActiveCode] = useState<ActiveCode | null>(null);
  const [triggerModal, setTrigger] = useState<CodeKind | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [mounted, setMounted]     = useState(false);
  const [sortBy, setSortBy]       = useState<"esi" | "wait">("esi");
  const tabBarRef = useRef<HTMLDivElement>(null);
  const bcRef     = useRef<BroadcastChannel | null>(null);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { const t = setInterval(() => setClock(liveClock()), 1000); return () => clearInterval(t); }, []);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    bcRef.current = new BroadcastChannel("ligax-er-events");
    bcRef.current.onmessage = e => {
      if (e.data.type === "CODE_ACTIVATE") setActiveCode({ ...e.data.payload, startedAt: new Date(e.data.payload.startedAt) });
      if (e.data.type === "CODE_END")      setActiveCode(null);
    };
    return () => bcRef.current?.close();
  }, []);

  const handleTabHover = (el: HTMLButtonElement) => {
    const bar = tabBarRef.current;
    if (!bar) return;
    const br = bar.getBoundingClientRect(), er = el.getBoundingClientRect();
    setHoverTab({ x: er.left - br.left, w: er.width, visible: true });
  };

  const activateCode = useCallback((kind: CodeKind, location: string) => {
    const code: ActiveCode = { kind, location, activatedBy: "Dr. Ramesh", startedAt: new Date() };
    setActiveCode(code);
    bcRef.current?.postMessage({ type: "CODE_ACTIVATE", payload: { ...code, startedAt: code.startedAt.toISOString() } });
    setTrigger(null);
  }, []);

  const endCode = useCallback(() => {
    bcRef.current?.postMessage({ type: "CODE_END" });
    setActiveCode(null);
  }, []);

  const sortedTriage = useMemo(() =>
    [...MOCK_TRIAGE].sort((a, b) => sortBy === "esi" ? a.esi - b.esi : a.arrivalMin - b.arrivalMin),
    [sortBy]);

  const freeBeds = MOCK_BAYS.filter(b => b.status === "free").length;
  const avgWait  = Math.round(MOCK_TRIAGE.reduce((s, p) => s + p.arrivalMin, 0) / MOCK_TRIAGE.length);
  const mlcPending = MOCK_MLC.filter(m => !m.notified).length;

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Dashboard › Patients › Emergency
          </p>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="font-display text-[28px] font-black leading-none tracking-[-0.04em] text-foreground">
              Emergency &amp; Casualty
            </h1>
          </div>
          <p className="mt-1.5 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span className="font-mono tabular-nums">{clock}</span>
            <span className="h-3 w-px bg-border/50" />
            <span>Shift B</span>
            <span className="h-3 w-px bg-border/50" />
            <span>Dr. Ramesh on Duty</span>
            <span className="h-3 w-px bg-border/50" />
            <span style={{ color: C.lessUrgent }}>ESI Triage Active</span>
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button
            onClick={() => setRegisterOpen(true)}
            aria-label="Register new patient"
            className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted"
          >
            <PiUserPlus className="size-3.5" /> Register Patient
          </button>
        </div>
      </div>

      {/* ── Active code banner ── */}
      <AnimatePresence>
        {activeCode && <ActiveCodeBanner code={activeCode} onEnd={endCode} />}
      </AnimatePresence>

      {/* ── Universal Event Triggers — top row, full-color ── */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Universal Event Triggers
          </p>
          {activeCode && (
            <span className="flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-[9px] font-bold uppercase tracking-[0.1em]"
              style={{ background: mix(CODE_META[activeCode.kind].color, 12), color: CODE_META[activeCode.kind].color }}>
              <PulseDot color={CODE_META[activeCode.kind].color} size={5} />
              {CODE_META[activeCode.kind].label} active
            </span>
          )}
        </div>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {(Object.keys(CODE_META) as CodeKind[]).map(kind => (
            <CodeToggleCard
              key={kind}
              kind={kind}
              active={activeCode?.kind === kind ? activeCode : null}
              onTrigger={() => setTrigger(kind)}
              onEnd={endCode}
            />
          ))}
        </div>
      </div>

      {/* ── KPI row 1 — ESI counts + key metrics ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <SimpleKpiCard
          eyebrow="ESI-1 Critical"
          value={esiCount(1)} accent
          delta="+1" positive={false}
          link="/patients/emergency#triage" linkLabel="View triage"
          icon={hi("symbols", "heartbeat")}
        />
        <SimpleKpiCard
          eyebrow="ESI-2 Emergent"
          value={esiCount(2)}
          delta="+0" positive
          link="/patients/emergency#triage" linkLabel="View queue"
          icon={hi("symbols", "heart_cardiogram")}
        />
        <SimpleKpiCard
          eyebrow="ESI-3 Urgent"
          value={esiCount(3)}
          delta="+2" positive={false}
          link="/patients/emergency#triage" linkLabel="View queue"
          icon={hi("symbols", "risk_analysis")}
        />
        <SimpleKpiCard
          eyebrow="Avg Door-to-Doc"
          value={4} unit="min"
          delta="-1 min" positive
          link="/patients/emergency#triage" linkLabel="Full triage"
          icon={hi("symbols", "cardiogram")}
        />
        <SimpleKpiCard
          eyebrow="MLC Cases"
          value={MOCK_MLC.length}
          delta={mlcPending > 0 ? `${mlcPending} pending` : "All notified"} positive={mlcPending === 0}
          link="/patients/emergency#mlc" linkLabel="View MLC"
          icon={hi("symbols", "i_documents_accepted")}
        />
      </div>

      {/* ── KPI row 2 — operational status cards ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* Divert status */}
        <div className="flex flex-col gap-2.5 rounded-2xl bg-card p-5">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Divert Status</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-[40px] font-black leading-none tracking-[-0.03em]" style={{ color: C.lessUrgent }}>
              OPEN
            </span>
            <span className="flex items-center gap-0.5 font-sans text-[11px] font-bold" style={{ color: C.lessUrgent }}>
              ↑ Accepting
            </span>
          </div>
          <p className="font-sans text-[11px] text-muted-foreground">All ambulances</p>
          <div className="mt-2 divide-y divide-border/40">
            {[
              { label: "Ambulances",  value: "Active" },
              { label: "Walk-in",     value: "Active" },
              { label: "Air Medevac", value: "Standby"},
            ].map(r => (
              <div key={r.label} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
                <span className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{r.label}</span>
                <span className="font-mono text-[13px] font-black text-foreground">{r.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Ventilators */}
        <div className="flex flex-col gap-2.5 rounded-2xl bg-card p-5">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Ventilators</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-[40px] font-black leading-none tracking-[-0.03em] text-foreground">3</span>
            <span className="font-sans text-[12px] text-muted-foreground">/ 6 in use</span>
            <span className="font-sans text-[11px] font-bold" style={{ color: C.lessUrgent }}>↑ 3 free</span>
          </div>
          <p className="font-sans text-[11px] text-muted-foreground">ER ventilators</p>
          <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-muted">
            <motion.div className="h-full rounded-full" style={{ background: "var(--accent)" }}
              initial={{ width: 0 }} animate={{ width: "50%" }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
          </div>
          <div className="mt-2 divide-y divide-border/40">
            {[
              { label: "In Use",     value: 3 },
              { label: "Available",  value: 3 },
              { label: "ICU Shared", value: 2 },
            ].map(r => (
              <div key={r.label} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
                <span className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{r.label}</span>
                <span className="font-mono text-[13px] font-black text-foreground">{r.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Pending orders */}
        <div className="flex flex-col gap-2.5 rounded-2xl bg-card p-5">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Pending Orders</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-[40px] font-black leading-none tracking-[-0.03em] text-foreground">134</span>
            <span className="flex items-center gap-0.5 font-sans text-[11px] font-bold" style={{ color: C.critical }}>
              ↑ +18
            </span>
          </div>
          <p className="font-sans text-[11px] text-muted-foreground">Lab · Imaging · Meds</p>
          <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-muted">
            <motion.div className="h-full rounded-full" style={{ background: "var(--accent)" }}
              initial={{ width: 0 }} animate={{ width: "38%" }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
          </div>
          <div className="mt-2 divide-y divide-border/40">
            {[
              { label: "Lab",        value: 67 },
              { label: "Imaging",    value: 42 },
              { label: "Medication", value: 25 },
            ].map(r => (
              <div key={r.label} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
                <span className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{r.label}</span>
                <span className="font-mono text-[13px] font-black text-foreground">{r.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Blood bank */}
        <div className="flex flex-col gap-2.5 rounded-2xl bg-card p-5">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Blood Bank</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-[40px] font-black leading-none tracking-[-0.03em] text-foreground">42</span>
            <span className="font-sans text-[12px] text-muted-foreground">units</span>
            <span className="flex items-center gap-0.5 font-sans text-[11px] font-bold" style={{ color: C.critical }}>
              ↓ O− low
            </span>
          </div>
          <p className="font-sans text-[11px] text-muted-foreground">Cross-matched ready</p>
          <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-muted">
            <motion.div className="h-full rounded-full" style={{ background: "var(--accent)" }}
              initial={{ width: 0 }} animate={{ width: "70%" }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
          </div>
          <div className="mt-2 divide-y divide-border/40">
            {[
              { label: "O−",  value: 6,  warn: true  },
              { label: "A+",  value: 18, warn: false },
              { label: "B+",  value: 12, warn: false },
            ].map(r => (
              <div key={r.label} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
                <span className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">{r.label}</span>
                <span className="font-mono text-[13px] font-black" style={{ color: r.warn ? C.critical : "var(--foreground)" }}>
                  {r.value}{r.warn ? " ⚠" : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── KPI row 3 — metric cards with sparkline + breakdown ── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <MetricCard
          eyebrow="Active Patients in ER"
          value={MOCK_TRIAGE.length}
          delta="+3" positive={false}
          sub="All bays combined"
          sparkData={SPARK_PATIENTS}
          sparkColor={C.emergent}
          progress={Math.round((MOCK_TRIAGE.length / MOCK_BAYS.length) * 100)}
          progressLabel={`${MOCK_TRIAGE.length} / ${MOCK_BAYS.length}`}
          breakdown={[
            { label: "Critical (ESI-1)", value: esiCount(1), color: C.critical   },
            { label: "Emergent (ESI-2)", value: esiCount(2), color: C.emergent   },
            { label: "Urgent (ESI-3)",   value: esiCount(3), color: C.urgent     },
          ]}
        />
        <MetricCard
          eyebrow="ER Bed Occupancy"
          value={MOCK_BAYS.filter(b => b.status !== "free").length}
          unit={`/ ${MOCK_BAYS.length}`}
          delta="-2 free" positive={false}
          sub="Beds occupied right now"
          sparkData={SPARK_BEDS}
          sparkColor={C.blue}
          progress={Math.round(((MOCK_BAYS.length - freeBeds) / MOCK_BAYS.length) * 100)}
          breakdown={[
            { label: "Resus / Critical", value: MOCK_BAYS.filter(b => b.status === "resus").length,    color: C.critical   },
            { label: "Occupied",         value: MOCK_BAYS.filter(b => b.status === "occupied").length, color: C.emergent   },
            { label: "Needs Cleaning",   value: MOCK_BAYS.filter(b => b.status === "dirty").length,    color: C.urgent     },
          ]}
        />
        {/* Incoming ambulance card */}
        <IncomingCard />
      </div>

      {/* ── Tabs ── */}
      <div
        ref={tabBarRef}
        className="relative flex items-center gap-0.5 self-start rounded-full bg-muted p-1"
        onMouseLeave={() => setHoverTab(h => ({ ...h, visible: false }))}
      >
        <motion.div
          aria-hidden
          className="pointer-events-none absolute top-1 h-[calc(100%-8px)] rounded-full bg-background/70"
          animate={{ x: hoverTab.x, width: hoverTab.w, opacity: hoverTab.visible ? 1 : 0 }}
          transition={SPRING_HOVER}
        />
        {TABS.map(({ key, label, Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              onClick={() => setTab(key)}
              aria-pressed={active}
              onMouseEnter={e => handleTabHover(e.currentTarget)}
              className="relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-sans text-[11.5px] font-semibold transition-colors"
            >
              <AnimatePresence initial={false}>
                {active && (
                  <motion.div
                    key="pill" layoutId="er-tab" className="absolute inset-0 rounded-full"
                    style={{ background: "var(--accent)" }} transition={SPRING_HOVER}
                  />
                )}
              </AnimatePresence>
              <Icon className="relative z-10 size-3.5 shrink-0"
                style={{ color: active ? "var(--accent-foreground)" : "var(--muted-foreground)" }} />
              <span className="relative z-10 whitespace-nowrap"
                style={{ color: active ? "var(--accent-foreground)" : "var(--muted-foreground)" }}>
                {label}
              </span>
              {key === "mlc" && mlcPending > 0 && (
                <span className="relative z-10 ml-0.5 flex h-4 w-4 items-center justify-center rounded-full font-mono text-[8px] font-bold"
                  style={{ background: C.critical, color: "#fff" }}>
                  {mlcPending}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Tab panels ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.15 }}
        >

          {/* TRIAGE QUEUE */}
          {tab === "triage" && (
            <div className="overflow-hidden rounded-2xl border border-border/50 bg-card">
              <div className="flex items-center gap-3 border-b border-border/40 px-5 py-3">
                <p className="flex-1 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                  {MOCK_TRIAGE.length} patients in queue
                </p>
                <span className="font-sans text-[10px] text-muted-foreground">Sort:</span>
                {(["esi", "wait"] as const).map(f => (
                  <button key={f} onClick={() => setSortBy(f)}
                    className="rounded-full px-3 py-1 font-sans text-[10px] font-semibold transition-colors"
                    style={sortBy === f ? { background: "var(--foreground)", color: "var(--background)" } : { color: "var(--muted-foreground)" }}
                  >
                    {f === "esi" ? "ESI Priority" : "Wait Time"}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-[64px_80px_1fr_96px_100px_72px_56px] gap-3 border-b border-border/30 px-5 py-2">
                {["ID", "ESI", "Chief Complaint", "Vitals", "Assigned", "Bay", "Wait"].map(h => (
                  <p key={h} className="font-sans text-[8.5px] font-bold uppercase tracking-[0.12em] text-foreground/30">{h}</p>
                ))}
              </div>
              {sortedTriage.map((p, i) => {
                const crit = p.spo2 < 90 || parseInt(p.bp.split("/")[1]) < 50;
                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.025 }}
                    className="grid grid-cols-[64px_80px_1fr_96px_100px_72px_56px] items-center gap-3 border-b border-border/25 px-5 py-3 last:border-0 transition-colors hover:bg-muted/40"
                  >
                    <span className="font-mono text-[10px] font-bold text-foreground/50">{p.id}</span>
                    <EsiBadge esi={p.esi} compact />
                    <div className="min-w-0">
                      <p className="truncate font-sans text-[11px] font-semibold text-foreground">{p.chief}</p>
                      {p.mlc && (
                        <span className="inline-flex items-center gap-0.5 font-sans text-[8.5px] font-bold uppercase" style={{ color: C.critical }}>
                          <PiWarningOctagon className="size-2.5" /> MLC
                        </span>
                      )}
                    </div>
                    <div className="space-y-0.5 font-mono text-[10px]">
                      <p style={{ color: crit ? C.critical : "var(--foreground)" }}>BP {p.bp}</p>
                      <p style={{ color: p.spo2 < 92 ? C.critical : "var(--muted-foreground)" }}>SpO₂ {p.spo2}%</p>
                    </div>
                    <p className="truncate font-sans text-[10.5px] text-muted-foreground">{p.assigned}</p>
                    <p className="font-sans text-[10.5px] font-semibold text-foreground">{p.bay}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{p.arrivalMin}m</p>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* ER BAYS */}
          {tab === "bays" && (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-4">
                {(["resus","occupied","free","dirty"] as BayStatus[]).map(s => {
                  const cols: Record<BayStatus, string> = { resus: C.critical, occupied: C.emergent, free: C.lessUrgent, dirty: C.urgent };
                  const lbs:  Record<BayStatus, string> = { resus: "Resus / Critical", occupied: "Occupied", free: "Available", dirty: "Needs Cleaning" };
                  return (
                    <span key={s} className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
                      <span className="h-2 w-2 rounded-full" style={{ background: cols[s] }} />{lbs[s]}
                    </span>
                  );
                })}
                <span className="ml-auto font-sans text-[10px] text-muted-foreground">
                  {freeBeds} of {MOCK_BAYS.length} beds available
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-6">
                {MOCK_BAYS.map(bay => <BayCell key={bay.id} bay={bay} />)}
              </div>
            </div>
          )}

          {/* MLC CASES */}
          {tab === "mlc" && (
            <div className="overflow-hidden rounded-2xl border border-border/50 bg-card">
              <div className="flex items-center gap-3 border-b border-border/40 px-5 py-3">
                <HIcon src={hi("symbols", "i_documents_accepted")} className="h-4 w-4 text-muted-foreground" />
                <p className="flex-1 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                  Medico-Legal Cases — Police Notification Required
                </p>
                {mlcPending > 0 && (
                  <span className="font-sans text-[10px] font-semibold" style={{ color: C.critical }}>
                    {mlcPending} pending police notification
                  </span>
                )}
              </div>
              {MOCK_MLC.map(mlc => (
                <div key={mlc.id} className="flex items-center gap-4 border-b border-border/25 last:border-0 px-5 py-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-mono text-[11px] font-bold text-foreground">{mlc.caseNo}</span>
                      <span className="font-sans text-[10px] text-muted-foreground">{mlc.type}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-sans text-[9.5px] text-muted-foreground">
                        <PiMapPin className="mr-0.5 inline size-2.5" />{mlc.bay}
                      </span>
                      {mlc.policeRef && <span className="font-mono text-[9.5px] text-muted-foreground">{mlc.policeRef}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {[
                      { ok: mlc.notified, okLabel: "Police Notified", noLabel: "Notify Police", icon: PiBell },
                      { ok: mlc.docReady, okLabel: "Docs Ready",      noLabel: "Docs Pending",  icon: PiFileText },
                    ].map(({ ok, okLabel, noLabel, icon: Icon }, i) => (
                      <span key={i}
                        className="flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-[10px] font-semibold"
                        style={{
                          background: ok ? mix(C.lessUrgent, 12) : mix(C.critical, 10),
                          color: ok ? C.lessUrgent : C.critical,
                        }}
                      >
                        <Icon className="size-3" />
                        {ok ? okLabel : noLabel}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SHIFT HANDOVER */}
          {tab === "handover" && (
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-border/50 bg-card p-5">
                <p className="mb-4 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Current Shift</p>
                <div className="space-y-2">
                  {[
                    ["Shift",        "B  ·  14:00 – 22:00"],
                    ["Attending",    "Dr. Ramesh Kumar"],
                    ["Registrar",    "Dr. Priya Sharma"],
                    ["Charge Nurse", "RN Kavya Pillai"],
                    ["Patients seen","23"],
                    ["Admissions",   "6"],
                    ["Discharges",   "9"],
                    ["Transfers",    "3"],
                  ].map(([l, v]) => (
                    <div key={l} className="flex items-center justify-between border-b border-border/25 pb-2 last:border-0">
                      <span className="font-sans text-[10.5px] text-muted-foreground">{l}</span>
                      <span className="font-sans text-[11px] font-semibold text-foreground">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-border/50 bg-card p-5">
                <p className="mb-4 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Pending Handover Items</p>
                <div className="space-y-2">
                  {[
                    { text: "PT-0041 — Cardiology consult requested, pending echo",  esi: 1 as ESI },
                    { text: "PT-0087 — BIPAP initiated, re-assess in 30 min",        esi: 2 as ESI },
                    { text: "PT-0065 — MLC filed, neurosurgery review pending",      esi: 2 as ESI },
                    { text: "Bay-9 — cleaning requested, porter needed",             esi: 4 as ESI },
                    { text: "Pharmacy — IV morphine low, requisition sent",          esi: 3 as ESI },
                  ].map((item, i) => (
                    <div key={i} className="flex items-start gap-2.5 border-b border-border/25 pb-2 last:border-0">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: ESI_META[item.esi].color }} />
                      <p className="font-sans text-[11px] leading-snug text-foreground">{item.text}</p>
                    </div>
                  ))}
                </div>
                <button
                  className="mt-4 flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11px] font-bold"
                  style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}
                >
                  <PiFloppyDisk className="size-3.5" /> Submit Handover Note
                </button>
              </div>
            </div>
          )}

          {/* PROTOCOLS */}
          {tab === "protocols" && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PROTOCOLS.map((p, i) => (
                <motion.div
                  key={p.title}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, ...SPRING_HOVER }}
                  whileHover={{ scale: 1.02 }}
                  className="flex cursor-pointer flex-col gap-4 rounded-2xl border border-border/50 bg-card p-5 transition-colors hover:border-border"
                >
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{ background: "var(--muted)" }}
                  >
                    <HIcon src={p.icon} className="h-5 w-5 text-foreground" />
                  </span>
                  <div>
                    <p className="font-display text-[13px] font-black leading-tight tracking-[-0.02em] text-foreground">{p.title}</p>
                    <p className="mt-0.5 font-sans text-[10.5px] text-muted-foreground">{p.sub}</p>
                  </div>
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    {p.tags.map(t => (
                      <span key={t}
                        className="font-mono text-[8px] font-bold uppercase"
                        style={{ background: "var(--muted)", color: "var(--muted-foreground)", padding: "2px 6px", borderRadius: 3 }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* AUDIT TRAIL */}
          {tab === "audit" && (
            <div className="overflow-hidden rounded-2xl border border-border/50 bg-card">
              <div className="flex items-center gap-2 border-b border-border/40 px-5 py-3">
                <PiShield className="size-3.5 text-muted-foreground" />
                <p className="flex-1 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                  HIPAA Audit Log — ER Module — Immutable
                </p>
                <span className="font-sans text-[9.5px] text-muted-foreground/50">Append-only · read-only</span>
              </div>
              {MOCK_AUDIT.map((e, i) => (
                <div key={i} className="grid grid-cols-[60px_110px_1fr_90px_52px] items-center gap-4 border-b border-border/25 last:border-0 px-5 py-3">
                  <span className="font-mono text-[9.5px] tabular-nums text-muted-foreground">{e.ts}</span>
                  <span className="truncate font-sans text-[11px] font-semibold text-foreground">{e.actor}</span>
                  <span className="truncate font-sans text-[11px] text-muted-foreground">{e.action}</span>
                  <span className="font-mono text-[9.5px] text-foreground/50">{e.subject}</span>
                  {e.phi ? (
                    <span
                      className="inline-flex items-center gap-1 rounded font-sans text-[8px] font-bold uppercase px-1.5 py-0.5"
                      style={{ background: mix(C.emergent, 12), color: C.emergent, borderRadius: 3 }}
                    >
                      <PiEye className="size-2.5" />PHI
                    </span>
                  ) : <span className="text-[9px] text-muted-foreground/30">—</span>}
                </div>
              ))}
              <div className="border-t border-border/30 px-5 py-3">
                <p className="font-sans text-[9px] text-muted-foreground/45">
                  <PiShield className="mr-1 inline size-3" />
                  PHI entries require role-based access. Logs are immutable per HIPAA §164.312(b).
                </p>
              </div>
            </div>
          )}

        </motion.div>
      </AnimatePresence>

      {/* ── Throughput chart — white light / black dark ── */}
      <div className="overflow-hidden rounded-2xl bg-card">
        <div className="flex items-center justify-between border-b border-border/40 px-6 py-4">
          <div>
            <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.25em] text-foreground/40">
              Throughput Analysis
            </p>
            <p className="mt-0.5 font-display text-[15px] font-black tracking-[-0.02em] text-foreground">
              Arrivals vs Discharged — Today
            </p>
          </div>
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
              <span className="h-2 w-2 rounded-full" style={{ background: C.emergent }} />
              Arrivals
            </span>
            <span className="flex items-center gap-1.5 font-sans text-[10px] text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-foreground/30 rounded-full" />
              Discharged
            </span>
          </div>
        </div>
        <div className="px-6 py-5">
          <ResponsiveContainer width="100%" height={130}>
            <BarChart data={THROUGHPUT} barGap={3} barCategoryGap="28%">
              <XAxis
                dataKey="h"
                tick={{ fontSize: 9, fontFamily: "var(--font-mono)", fill: "var(--color-muted-foreground)" }}
                axisLine={false} tickLine={false}
              />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: "var(--color-muted)", opacity: 0.5 }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="rounded-xl border border-border/60 bg-card px-3 py-2 shadow-xl">
                      <p className="mb-1 font-mono text-[9px] text-muted-foreground">{label}:00</p>
                      {payload.map(p => (
                        <p key={p.name} className="font-sans text-[11px] font-semibold" style={{ color: p.fill as string }}>
                          {p.name}: {p.value}
                        </p>
                      ))}
                    </div>
                  );
                }}
              />
              <Bar dataKey="arrivals"   name="Arrivals"   radius={[4, 4, 0, 0]} fill={C.emergent} />
              <Bar dataKey="discharged" name="Discharged" radius={[4, 4, 0, 0]} fill="var(--color-foreground)" opacity={0.25} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Code activation modal ── */}
      <AnimatePresence>
        {triggerModal && mounted && (
          <CodeModal
            key={triggerModal}
            kind={triggerModal}
            onConfirm={loc => activateCode(triggerModal, loc)}
            onClose={() => setTrigger(null)}
          />
        )}
      </AnimatePresence>

      {/* Register Patient drawer */}
      <RegisterPatientDrawer
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        initialPatientType="Emergency"
      />

    </div>
  );
}
