"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiBell, PiWarningCircle, PiCheckCircle,
  PiX, PiArrowUp, PiArrowDown, PiMinus,
  PiWifiHigh, PiWifiSlash, PiBluetooth,
  PiPause, PiPlay, PiArrowsOut,
} from "react-icons/pi";

// ─── HIcon ────────────────────────────────────────────────────────────────────
function HIcon({ src, className = "", style }: { src: string; className?: string; style?: React.CSSProperties }) {
  return (
    <span aria-hidden="true" className={`inline-block ${className}`}
      style={{
        maskImage:`url('${src}')`, WebkitMaskImage:`url('${src}')`,
        maskSize:"contain", WebkitMaskSize:"contain",
        maskRepeat:"no-repeat", WebkitMaskRepeat:"no-repeat",
        maskPosition:"center", WebkitMaskPosition:"center",
        backgroundColor:"currentColor", ...style,
      }} />
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

type AlertSeverity = "critical" | "warning" | "info" | "resolved";
type DeviceType    = "bedside" | "apple-watch" | "whoop" | "cgm" | "ventilator" | "holter" | "pulse-ox" | "vital-patch" | "biobeat";
type RhythmLabel   = "Normal Sinus" | "Sinus Tach" | "Sinus Brady" | "Atrial Fibrillation" | "PAC" | "PVC" | "SVT" | "Bigeminy";

interface VitalsSnapshot {
  hr:    number;   // bpm
  spo2:  number;   // %
  bp_s:  number;   // systolic
  bp_d:  number;   // diastolic
  map:   number;   // mean arterial
  temp:  number;   // °C
  rr:    number;   // /min
  etco2: number;   // mmHg
  hrv:   number;   // ms RMSSD
  pi:    number;   // perfusion index %
  glucose?: number;// mg/dL
  rhythm:   RhythmLabel;
  // Wearable-grade
  recoveryScore?: number; // 0-100 Whoop
  strainScore?:   number; // 0-21 Whoop
  sleepDebt?:     number; // hours
  stressLevel?:   number; // 0-100 HRV-derived
  skinTempDelta?: number; // °C vs baseline
  vo2?: number;          // mL/kg/min
}

interface VitalAlert {
  id: string; patientId: string; patientName: string;
  room: string; metric: string; value: string;
  severity: AlertSeverity; message: string;
  ts: string; acknowledged: boolean;
}

interface Patient {
  id: string; name: string; age: number; gender: string;
  room: string; ward: string; diagnosis: string;
  devices: DeviceType[];
  deviceModels?: Partial<Record<DeviceType, string>>; // per-patient model override
  connected: boolean;
  vitals: VitalsSnapshot;
  trend: Partial<Record<keyof VitalsSnapshot, "up" | "down" | "stable">>;
}

// ─── ECG waveform data ────────────────────────────────────────────────────────
// Normalized PQRST cycle points [x, y] where y=0 is baseline, y=1 is peak

const PQRST: [number, number][] = [
  [0,0],[2,0],[4,0.05],[6,0.08],[8,0],[10,0],[12,-0.04],[14,0.85],
  [16,-0.2],[18,0],[20,0],[22,0.1],[24,0.15],[26,0.12],[28,0.08],[30,0],
  [34,0],[36,0],
];

function ecgPoints(width: number, height: number, offset: number, hr: number): string {
  const cycleWidth = (60 / hr) * 80; // px per beat, scaled
  const cycles = Math.ceil((width + cycleWidth) / cycleWidth) + 1;
  const mid = height / 2;
  const amp = height * 0.38;
  let pts = "";
  for (let c = 0; c < cycles; c++) {
    const cxBase = c * cycleWidth - (offset % cycleWidth);
    for (const [nx, ny] of PQRST) {
      const x = cxBase + (nx / 36) * cycleWidth;
      const y = mid - ny * amp;
      pts += `${x.toFixed(1)},${y.toFixed(1)} `;
    }
  }
  return pts.trim();
}

// ─── EcgWave component ────────────────────────────────────────────────────────

function EcgWave({ hr, color = "#00ff88", width = 380, height = 56, paused }: {
  hr: number; color?: string; width?: number; height?: number; paused?: boolean;
}) {
  const [offset, setOffset] = useState(0);
  const raf = useRef<number>(0);
  const last = useRef(0);
  const speed = (hr / 60) * 1.4; // px per ms * scale

  useEffect(() => {
    if (paused) { cancelAnimationFrame(raf.current); return; }
    const step = (ts: number) => {
      if (last.current) setOffset(o => o + (ts - last.current) * speed * 0.06);
      last.current = ts;
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [paused, speed]);

  const pts = ecgPoints(width, height, offset, hr);

  return (
    <svg width={width} height={height} style={{ display:"block", overflow:"hidden" }}>
      <defs>
        <linearGradient id={`ecg-fade-${color.replace("#","")}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%"   stopColor={color} stopOpacity="0" />
          <stop offset="15%"  stopColor={color} stopOpacity="1" />
          <stop offset="100%" stopColor={color} stopOpacity="1" />
        </linearGradient>
      </defs>
      {/* Grid lines */}
      {[0.25, 0.5, 0.75].map(f => (
        <line key={f} x1={0} y1={height * f} x2={width} y2={height * f}
          stroke={color} strokeOpacity="0.06" strokeWidth="1" />
      ))}
      {/* Waveform */}
      <polyline
        points={pts}
        fill="none"
        stroke={`url(#ecg-fade-${color.replace("#","")})`}
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ─── Device metadata ──────────────────────────────────────────────────────────

interface DeviceMeta {
  label: string; maker: string; model: string;
  color: string; icon: string; category: string;
}

const DEVICE_META: Record<DeviceType, DeviceMeta> = {
  "bedside":     { label:"Bedside Monitor",  maker:"Philips",  model:"IntelliVue MX750",       color:"oklch(0.65 0.22 145)", icon:"🖥️",  category:"ICU" },
  "apple-watch": { label:"Smartwatch",       maker:"Apple",    model:"Apple Watch Ultra 2",     color:"oklch(0.72 0.00 0)",   icon:"⌚",  category:"Wearable" },
  "whoop":       { label:"Recovery Band",    maker:"WHOOP",    model:"WHOOP 5.0",               color:"oklch(0.65 0.22 27)",  icon:"💪",  category:"Wearable" },
  "cgm":         { label:"CGM Sensor",       maker:"Dexcom",   model:"Dexcom G7",               color:"oklch(0.60 0.15 250)", icon:"🩸",  category:"Metabolic" },
  "ventilator":  { label:"Ventilator",       maker:"Dräger",   model:"Evita Infinity V500",     color:"oklch(0.60 0.18 220)", icon:"💨",  category:"Life Support" },
  "holter":      { label:"Holter ECG",       maker:"iRhythm",  model:"Zio AT Patch",            color:"oklch(0.65 0.16 290)", icon:"📋",  category:"Cardiac" },
  "pulse-ox":    { label:"Pulse Oximeter",   maker:"Masimo",   model:"Radical-7",               color:"oklch(0.65 0.16 80)",  icon:"🔴",  category:"SpO₂" },
  "vital-patch": { label:"Vital Signs Patch",maker:"VitalConnect", model:"VitalPatch RTM",      color:"oklch(0.62 0.18 160)", icon:"🩹",  category:"Telemetry" },
  "biobeat":     { label:"Cuffless Monitor", maker:"Biobeat",  model:"Biobeat Patch BB-613",    color:"oklch(0.65 0.20 310)", icon:"💡",  category:"NIBP" },
};

// Per-patient bedside model variants
const BEDSIDE_MODELS: Record<string, string> = {
  "V01": "Philips IntelliVue MX750",
  "V02": "GE CARESCAPE B650",
  "V03": "Mindray BeneVision N22",
  "V05": "Dräger Infinity Gamma XL",
  "V06": "Philips IntelliVue MX800",
  "V08": "GE CARESCAPE B450",
};

function DeviceBadge({ type, patientId }: { type: DeviceType; patientId?: string }) {
  const m = DEVICE_META[type];
  const model = (type === "bedside" && patientId && BEDSIDE_MODELS[patientId])
    ? BEDSIDE_MODELS[patientId]
    : m.model;
  const [tip, setTip] = useState(false);

  return (
    <div className="relative" onMouseEnter={() => setTip(true)} onMouseLeave={() => setTip(false)}>
      <span className="flex cursor-default items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-[8px] font-bold"
        style={{ background:`${m.color}18`, color:m.color, border:`1px solid ${m.color}28` }}>
        <span>{m.icon}</span>
        <span>{model}</span>
      </span>
      <AnimatePresence>
        {tip && (
          <motion.div initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }}
            exit={{ opacity:0, y:4 }} transition={{ duration:0.12 }}
            className="absolute bottom-full left-0 z-50 mb-2 whitespace-nowrap rounded-xl px-3 py-2 shadow-xl"
            style={{ background:"oklch(0.08 0 0)", border:"1px solid oklch(0.25 0 0)" }}>
            <p className="font-sans text-[9px] font-black text-white/40 uppercase tracking-wide">{m.category}</p>
            <p className="font-sans text-[10.5px] font-bold text-white">{model}</p>
            <p className="font-sans text-[9px] text-white/50">{m.maker} · {m.label}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Vital value helpers ──────────────────────────────────────────────────────

type WarnLevel = "normal" | "warning" | "critical";

function warnLevel(key: string, v: number): WarnLevel {
  if (key === "hr")    return v > 130 || v < 40 ? "critical" : v > 100 || v < 50 ? "warning" : "normal";
  if (key === "spo2")  return v < 90 ? "critical" : v < 95 ? "warning" : "normal";
  if (key === "bp_s")  return v > 180 || v < 80 ? "critical" : v > 160 || v < 90 ? "warning" : "normal";
  if (key === "temp")  return v > 39.5 || v < 35 ? "critical" : v > 38.5 || v < 36 ? "warning" : "normal";
  if (key === "etco2") return v > 50 || v < 25 ? "critical" : v > 45 || v < 30 ? "warning" : "normal";
  if (key === "rr")    return v > 28 || v < 8 ? "critical" : v > 22 || v < 12 ? "warning" : "normal";
  if (key === "glucose" && v) return v > 250 || v < 60 ? "critical" : v > 180 || v < 80 ? "warning" : "normal";
  return "normal";
}

const WARN_COLORS: Record<WarnLevel, string> = {
  normal:   "oklch(0.85 0.25 145)",
  warning:  "oklch(0.85 0.25 80)",
  critical: "oklch(0.85 0.28 27)",
};

const TREND_ICON = {
  up:     <PiArrowUp className="size-2.5" />,
  down:   <PiArrowDown className="size-2.5" />,
  stable: <PiMinus className="size-2.5" />,
};

// ─── Mock Patients ────────────────────────────────────────────────────────────

const INITIAL_PATIENTS: Patient[] = [
  {
    id:"V01", name:"James O'Brien",    age:67, gender:"M",
    room:"ICU-1", ward:"Cardiac ICU",
    diagnosis:"HFpEF Decompensation · Paroxysmal AF",
    devices:["bedside","apple-watch","vital-patch"],
    connected:true,
    vitals:{ hr:78, spo2:96, bp_s:132, bp_d:82, map:99, temp:36.9, rr:18, etco2:38, hrv:22, pi:1.8,
             rhythm:"Atrial Fibrillation", recoveryScore:31, strainScore:8, sleepDebt:2.4, stressLevel:72, skinTempDelta:-0.4 },
    trend:{ hr:"stable", spo2:"down", bp_s:"up", temp:"stable" },
  },
  {
    id:"V02", name:"Hassan Al-Rashid", age:48, gender:"M",
    room:"ICU-2", ward:"Surgical ICU",
    diagnosis:"Post Laparoscopic Cholecystectomy · Day 1",
    devices:["bedside","whoop","ventilator","biobeat"],
    connected:true,
    vitals:{ hr:88, spo2:98, bp_s:118, bp_d:72, map:87, temp:37.8, rr:16, etco2:36, hrv:28, pi:2.4,
             rhythm:"Sinus Tach", recoveryScore:22, strainScore:6, sleepDebt:4.1, stressLevel:65, skinTempDelta:0.8 },
    trend:{ hr:"up", spo2:"stable", temp:"up", rr:"stable" },
  },
  {
    id:"V03", name:"Rajiv Sharma",     age:61, gender:"M",
    room:"Cardio-4A", ward:"Cardiology",
    diagnosis:"Essential Hypertension · T2DM · CAD",
    devices:["bedside","apple-watch","pulse-ox"],
    connected:true,
    vitals:{ hr:82, spo2:97, bp_s:148, bp_d:94, map:112, temp:37.1, rr:16, etco2:37, hrv:18, pi:2.1,
             rhythm:"Normal Sinus", recoveryScore:48, strainScore:10, sleepDebt:1.2, stressLevel:58, skinTempDelta:0.1, vo2:28 },
    trend:{ hr:"stable", spo2:"stable", bp_s:"up", bp_d:"up" },
  },
  {
    id:"V04", name:"Meera Pillai",     age:54, gender:"F",
    room:"Gen-2B", ward:"General Medicine",
    diagnosis:"Type 2 DM — Uncontrolled · Hypertension",
    devices:["cgm","pulse-ox","apple-watch","biobeat"],
    connected:true,
    vitals:{ hr:76, spo2:98, bp_s:142, bp_d:88, map:106, temp:36.7, rr:14, etco2:36, hrv:32, pi:3.2,
             rhythm:"Normal Sinus", glucose:214, recoveryScore:55, strainScore:7, stressLevel:44, skinTempDelta:-0.2 },
    trend:{ hr:"stable", glucose:"up", bp_s:"stable" },
  },
  {
    id:"V05", name:"Arjun Das",        age:38, gender:"M",
    room:"Surgery-7C", ward:"Surgical",
    diagnosis:"Post-op Day 1 · Appendectomy",
    devices:["bedside","whoop"],
    connected:true,
    vitals:{ hr:72, spo2:99, bp_s:118, bp_d:74, map:89, temp:36.6, rr:14, etco2:35, hrv:52, pi:4.1,
             rhythm:"Normal Sinus", recoveryScore:38, strainScore:5, sleepDebt:3.0, stressLevel:38, skinTempDelta:0.2, vo2:38 },
    trend:{ hr:"down", spo2:"stable", temp:"stable" },
  },
  {
    id:"V06", name:"Fatima Al-Zahra",  age:52, gender:"F",
    room:"Cardio-3", ward:"Cardiology",
    diagnosis:"NSTEMI Rule-Out · Chest Pain Workup",
    devices:["bedside","holter","apple-watch","vital-patch"],
    connected:true,
    vitals:{ hr:96, spo2:97, bp_s:158, bp_d:98, map:118, temp:37.2, rr:17, etco2:38, hrv:15, pi:1.4,
             rhythm:"Sinus Tach", recoveryScore:29, strainScore:12, sleepDebt:5.0, stressLevel:88, skinTempDelta:0.6 },
    trend:{ hr:"up", bp_s:"up", stressLevel:"up", hrv:"down" },
  },
  {
    id:"V07", name:"Kavya Reddy",      age:34, gender:"F",
    room:"Endo-5", ward:"Endocrinology",
    diagnosis:"Hypothyroidism · T2DM Pre-Admission",
    devices:["whoop","apple-watch","cgm"],
    connected:true,
    vitals:{ hr:68, spo2:99, bp_s:116, bp_d:74, map:88, temp:36.5, rr:13, etco2:36, hrv:68, pi:4.8,
             rhythm:"Normal Sinus", glucose:102, recoveryScore:74, strainScore:8, sleepDebt:0.5, stressLevel:28, skinTempDelta:-0.1, vo2:35 },
    trend:{ hr:"stable", spo2:"stable", glucose:"down" },
  },
  {
    id:"V08", name:"David Chen",       age:71, gender:"M",
    room:"Neuro-5", ward:"Neurology",
    diagnosis:"Ischaemic Stroke Recovery · Day 4",
    devices:["bedside","pulse-ox"],
    connected:true,
    vitals:{ hr:84, spo2:95, bp_s:162, bp_d:96, map:118, temp:37.4, rr:19, etco2:40, hrv:14, pi:1.2,
             rhythm:"Normal Sinus" },
    trend:{ hr:"stable", spo2:"down", bp_s:"up", temp:"up", rr:"up" },
  },
];

const INITIAL_ALERTS: VitalAlert[] = [
  { id:"A01", patientId:"V01", patientName:"James O'Brien",  room:"ICU-1",     metric:"SpO₂",     value:"96%",    severity:"warning",  message:"SpO₂ declining — 96%, was 98%. O₂ flow reviewed.",           ts:"11:18", acknowledged:false },
  { id:"A02", patientId:"V06", patientName:"Fatima Al-Zahra",room:"Cardio-3",  metric:"BP",       value:"158/98", severity:"warning",  message:"Systolic BP 158 mmHg — borderline hypertensive alert.",      ts:"11:15", acknowledged:false },
  { id:"A03", patientId:"V08", patientName:"David Chen",     room:"Neuro-5",   metric:"SpO₂",     value:"95%",    severity:"warning",  message:"SpO₂ at threshold 95%. Repositioned patient, monitoring.",   ts:"11:12", acknowledged:false },
  { id:"A04", patientId:"V02", patientName:"Hassan Al-Rashid",room:"ICU-2",    metric:"Temp",     value:"37.8°C", severity:"warning",  message:"Temp rising post-op. Anti-pyretics reviewed.",               ts:"11:09", acknowledged:false },
  { id:"A05", patientId:"V06", patientName:"Fatima Al-Zahra",room:"Cardio-3",  metric:"HR",       value:"96 bpm", severity:"warning",  message:"Resting HR 96 bpm — elevated. ECG holter recording active.", ts:"11:07", acknowledged:false },
  { id:"A06", patientId:"V04", patientName:"Meera Pillai",   room:"Gen-2B",    metric:"Glucose",  value:"214 mg/dL",severity:"warning", message:"CGM: Blood glucose 214 mg/dL. Sliding scale insulin due.",   ts:"11:02", acknowledged:false },
  { id:"A07", patientId:"V01", patientName:"James O'Brien",  room:"ICU-1",     metric:"Rhythm",   value:"AF",     severity:"critical", message:"Atrial Fibrillation confirmed. Anticoagulation on review.",  ts:"10:58", acknowledged:false },
  { id:"A08", patientId:"V03", patientName:"Rajiv Sharma",   room:"Cardio-4A", metric:"BP",       value:"148/94", severity:"warning",  message:"BP 148/94 — medication adherence counselling in progress.",  ts:"10:44", acknowledged:true  },
];

// ─── Utility: randomize vitals slightly ──────────────────────────────────────

function jitter(v: number, range: number): number {
  return Math.round((v + (Math.random() - 0.5) * range * 2) * 10) / 10;
}

// ─── Alert Feed ───────────────────────────────────────────────────────────────

const SEV_META: Record<AlertSeverity, { color: string; bg: string; icon: React.ReactNode; label: string }> = {
  critical: { color:"oklch(0.85 0.28 27)",  bg:"oklch(0.45 0.22 15 / 0.15)", icon:<PiWarningCircle className="size-4" />, label:"CRITICAL" },
  warning:  { color:"oklch(0.80 0.24 60)",  bg:"oklch(0.62 0.20 70 / 0.12)",  icon:<PiWarningCircle className="size-4" />, label:"WARNING"  },
  info:     { color:"oklch(0.70 0.18 220)", bg:"oklch(0.55 0.15 250 / 0.10)", icon:<PiBell className="size-4" />,          label:"INFO"     },
  resolved: { color:"oklch(0.65 0.22 145)", bg:"oklch(0.65 0.22 145 / 0.08)", icon:<PiCheckCircle className="size-4" />, label:"RESOLVED" },
};

function AlertFeed({ alerts, onAck }: { alerts: VitalAlert[]; onAck: (id: string) => void }) {
  const active = alerts.filter(a => !a.acknowledged);
  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Live</p>
          <h3 className="font-display text-[15px] font-black tracking-[-0.03em] text-foreground flex items-center gap-2">
            Alert Feed
            {active.length > 0 && (
              <span className="animate-pulse rounded-full px-2 py-0.5 font-mono text-[10px] font-black"
                style={{ background:"oklch(0.45 0.22 15 / 0.18)", color:"oklch(0.85 0.28 27)" }}>
                {active.length}
              </span>
            )}
          </h3>
        </div>
        {active.length === 0 && (
          <PiCheckCircle className="size-5" style={{ color:"oklch(0.65 0.22 145)" }} />
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-2">
        <AnimatePresence initial={false}>
          {alerts.map((a) => {
            const m = SEV_META[a.acknowledged ? "resolved" : a.severity];
            return (
              <motion.div key={a.id}
                initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }}
                exit={{ opacity:0, x:-10 }} layout
                className="rounded-xl p-3"
                style={{ background: m.bg, border:`1px solid ${m.color}30` }}>
                <div className="flex items-start gap-2">
                  <span style={{ color:m.color }} className="mt-0.5 shrink-0">{m.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-sans text-[8px] font-black uppercase tracking-wide"
                        style={{ color:m.color }}>{a.acknowledged ? "RESOLVED" : m.label}</span>
                      <span className="font-mono text-[8.5px] text-muted-foreground/50">{a.ts}</span>
                    </div>
                    <p className="font-sans text-[10.5px] font-bold text-foreground mt-0.5 truncate">{a.patientName}</p>
                    <p className="font-sans text-[9px] text-muted-foreground/70">{a.room} · {a.metric}: <span className="font-mono font-bold" style={{ color:m.color }}>{a.value}</span></p>
                    <p className="font-sans text-[9.5px] text-foreground/60 mt-1 leading-snug">{a.message}</p>
                    {!a.acknowledged && (
                      <button onClick={() => onAck(a.id)}
                        className="mt-2 rounded-full border px-2.5 py-0.5 font-sans text-[8.5px] font-bold transition-colors hover:bg-foreground/10"
                        style={{ borderColor:`${m.color}50`, color:m.color }}>
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Vital Tile ───────────────────────────────────────────────────────────────

function VitalTile({ label, value, unit, wl, trend }: {
  label: string; value: string; unit: string;
  wl: WarnLevel; trend?: "up" | "down" | "stable";
}) {
  const color = WARN_COLORS[wl];
  const flash = wl === "critical";
  return (
    <div className="rounded-xl bg-muted/60 px-2.5 py-2">
      <p className="font-sans text-[7.5px] font-bold uppercase tracking-[0.18em] text-foreground/35">{label}</p>
      <div className="mt-1 flex items-baseline gap-1">
        <p className={`font-mono text-[18px] font-black leading-none ${flash ? "animate-pulse" : ""}`}
          style={{ color }}>{value}</p>
        <p className="font-sans text-[8.5px] text-foreground/45">{unit}</p>
        {trend && (
          <span className="ml-auto" style={{ color: trend === "up" ? WARN_COLORS[wl] : trend === "down" ? "oklch(0.60 0.20 220)" : "oklch(0.55 0 0)" }}>
            {TREND_ICON[trend]}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Wearable Tile ────────────────────────────────────────────────────────────

function WearTile({ label, value, unit, color, icon, sublabel }: {
  label: string; value: string | number; unit?: string;
  color: string; icon: string; sublabel?: string;
}) {
  return (
    <div className="rounded-xl bg-muted/40 px-2.5 py-2">
      <div className="flex items-center gap-1 mb-1">
        <span className="text-[9px]">{icon}</span>
        <p className="font-sans text-[7.5px] font-bold uppercase tracking-[0.15em] text-foreground/35">{label}</p>
      </div>
      <p className="font-mono text-[15px] font-black leading-none" style={{ color }}>{value}</p>
      {unit && <p className="font-sans text-[8px] text-foreground/40 mt-0.5">{unit}{sublabel ? ` · ${sublabel}` : ""}</p>}
    </div>
  );
}

// ─── Patient Monitor Card ─────────────────────────────────────────────────────

function MonitorCard({ patient, alerts, paused }: {
  patient: Patient; alerts: VitalAlert[]; paused: boolean;
}) {
  const v = patient.vitals;
  const t = patient.trend;
  const activeAlerts = alerts.filter(a => a.patientId === patient.id && !a.acknowledged);
  const hasWearable  = patient.devices.some(d => d === "whoop" || d === "apple-watch");
  const hasCgm       = patient.devices.includes("cgm");

  // Pick ECG color based on rhythm
  const ecgColor = v.rhythm === "Atrial Fibrillation" ? "#ff6b35"
    : v.rhythm === "Sinus Tach" ? "#ffd166"
    : v.rhythm === "Sinus Brady" ? "#74b3ce"
    : "#00e676";

  // Card border glow for critical patients — theme-aware
  const hasCritical = activeAlerts.some(a => a.severity === "critical");

  return (
    <motion.div layout
      className="flex flex-col rounded-2xl overflow-hidden bg-card"
      style={{
        border: hasCritical
          ? "2px solid oklch(0.85 0.28 27 / 0.6)"
          : activeAlerts.length > 0
            ? "1px solid oklch(0.80 0.24 60 / 0.45)"
            : "1px solid var(--border)",
        boxShadow: hasCritical ? "0 0 24px oklch(0.85 0.28 27 / 0.12)" : "none",
      }}>

      {/* Header */}
      <div className="flex items-start justify-between px-4 pt-3.5 pb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-[9.5px] font-black text-foreground/50">{patient.room}</span>
            <span className="h-2.5 w-px bg-foreground/15" />
            <span className="font-sans text-[9px] text-foreground/40">{patient.ward}</span>
          </div>
          <h3 className="font-display text-[14px] font-black text-foreground leading-tight mt-0.5 truncate">
            {patient.name}
          </h3>
          <p className="font-sans text-[9.5px] text-foreground/50 leading-snug mt-0.5 line-clamp-1">{patient.diagnosis}</p>
          <p className="font-sans text-[8.5px] font-bold mt-1.5"
            style={{ color: ecgColor }}>
            ◉ {v.rhythm}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          {/* Alert count */}
          {activeAlerts.length > 0 && (
            <span className="flex items-center gap-1 rounded-full px-1.5 py-0.5 font-sans text-[8px] font-black animate-pulse"
              style={{ background:"oklch(0.45 0.22 15 / 0.2)", color:"oklch(0.85 0.28 27)" }}>
              <PiWarningCircle className="size-3" />{activeAlerts.length}
            </span>
          )}
          {/* Connectivity */}
          {patient.connected
            ? <PiWifiHigh className="size-3.5" style={{ color:"oklch(0.65 0.22 145)" }} />
            : <PiWifiSlash className="size-3.5" style={{ color:"oklch(0.55 0.22 27)" }} />
          }
          {patient.devices.some(d => d !== "bedside" && d !== "ventilator") && (
            <PiBluetooth className="size-3" style={{ color:"oklch(0.65 0.15 250)" }} />
          )}
        </div>
      </div>

      {/* ECG Waveform */}
      <div className="px-3 pb-1 bg-muted/30">
        <div className="relative">
          <EcgWave hr={v.hr} color={ecgColor} width={340} height={52} paused={paused} />
        </div>
      </div>

      {/* Core vitals grid */}
      <div className="grid grid-cols-4 gap-1.5 px-3 pt-2">
        <VitalTile label="HR"   value={String(v.hr)}     unit="bpm"  wl={warnLevel("hr",   v.hr)}   trend={t.hr}   />
        <VitalTile label="SpO₂" value={String(v.spo2)}   unit="%"    wl={warnLevel("spo2", v.spo2)} trend={t.spo2} />
        <VitalTile label="NIBP" value={`${v.bp_s}/${v.bp_d}`} unit="mmHg" wl={warnLevel("bp_s", v.bp_s)} trend={t.bp_s} />
        <VitalTile label="Temp" value={String(v.temp)}   unit="°C"   wl={warnLevel("temp", v.temp)} trend={t.temp} />
      </div>

      {/* Secondary vitals */}
      <div className="grid grid-cols-4 gap-1.5 px-3 pt-1.5">
        <VitalTile label="RR"    value={String(v.rr)}    unit="/min" wl={warnLevel("rr",   v.rr)}   />
        <VitalTile label="EtCO₂" value={String(v.etco2)} unit="mmHg" wl={warnLevel("etco2",v.etco2)} />
        <VitalTile label="MAP"   value={String(v.map)}   unit="mmHg" wl={v.map < 65 ? "critical" : v.map < 70 ? "warning" : "normal"} />
        <VitalTile label="HRV"   value={String(v.hrv)}   unit="ms"   wl={v.hrv < 20 ? "warning" : "normal"} trend={t.hrv} />
      </div>

      {/* CGM glucose */}
      {hasCgm && v.glucose && (
        <div className="grid grid-cols-2 gap-1.5 px-3 pt-1.5">
          <VitalTile label="CGM Glucose" value={String(v.glucose)} unit="mg/dL" wl={warnLevel("glucose", v.glucose)} trend={t.glucose} />
          <div className="rounded-xl bg-muted/60 px-2.5 py-2 flex items-center gap-2">
            <span className="text-[14px]">🩸</span>
            <div>
              <p className="font-sans text-[7.5px] text-foreground/35 uppercase tracking-wide">Dexcom G7</p>
              <p className="font-sans text-[9px] font-bold" style={{ color:"oklch(0.65 0.22 145)" }}>Live · 5 min ago</p>
            </div>
          </div>
        </div>
      )}

      {/* Wearable metrics */}
      {hasWearable && (
        <>
          <div className="mx-3 mt-3 border-t border-border/40" />
          <div className="px-3 pt-2 pb-0.5">
            <p className="font-sans text-[7.5px] font-bold uppercase tracking-[0.20em] text-foreground/30 mb-1.5">
              Wearable · {patient.devices.includes("whoop")
                ? DEVICE_META["whoop"].model
                : DEVICE_META["apple-watch"].model}
            </p>
          </div>
          <div className="grid grid-cols-4 gap-1.5 px-3">
            {v.recoveryScore !== undefined && (
              <WearTile label="Recovery" value={v.recoveryScore} unit="%" icon="💚"
                color={v.recoveryScore >= 67 ? "oklch(0.72 0.25 145)" : v.recoveryScore >= 34 ? "oklch(0.80 0.24 60)" : "oklch(0.85 0.28 27)"} />
            )}
            {v.strainScore !== undefined && (
              <WearTile label="Strain" value={v.strainScore} unit="/21" icon="💪"
                color={v.strainScore > 14 ? "oklch(0.85 0.28 27)" : v.strainScore > 10 ? "oklch(0.80 0.24 60)" : "oklch(0.72 0.20 220)"} />
            )}
            {v.stressLevel !== undefined && (
              <WearTile label="Stress HRV" value={v.stressLevel} unit="/100" icon="🧠"
                color={v.stressLevel > 75 ? "oklch(0.85 0.28 27)" : v.stressLevel > 50 ? "oklch(0.80 0.24 60)" : "oklch(0.72 0.25 145)"} />
            )}
            {v.sleepDebt !== undefined && (
              <WearTile label="Sleep Debt" value={v.sleepDebt} unit="hrs" icon="🌙"
                color={v.sleepDebt > 3 ? "oklch(0.85 0.28 27)" : v.sleepDebt > 1.5 ? "oklch(0.80 0.24 60)" : "oklch(0.72 0.25 145)"} />
            )}
          </div>
          {v.skinTempDelta !== undefined && (
            <div className="grid grid-cols-3 gap-1.5 px-3 pt-1.5">
              <WearTile label="Skin Temp Δ" value={`${v.skinTempDelta > 0 ? "+" : ""}${v.skinTempDelta}`} unit="°C vs baseline" icon="🌡️"
                color={Math.abs(v.skinTempDelta) > 1 ? "oklch(0.85 0.28 27)" : "oklch(0.72 0.20 220)"} />
              <WearTile label="Perf. Index" value={v.pi} unit="%" icon="❤️‍🔥"
                color={v.pi < 1 ? "oklch(0.85 0.28 27)" : v.pi < 2 ? "oklch(0.80 0.24 60)" : "oklch(0.72 0.25 145)"} />
              {v.vo2 && (
                <WearTile label="VO₂ Est." value={v.vo2} unit="mL/kg/min" icon="🫁"
                  color="oklch(0.72 0.20 220)" />
              )}
            </div>
          )}
        </>
      )}

      {/* Device badges */}
      <div className="flex flex-wrap gap-1.5 px-3 py-3 mt-auto border-t border-border/40">
        <p className="w-full font-sans text-[7.5px] font-bold uppercase tracking-[0.18em] text-foreground/25 mb-0.5">
          Connected Devices · {patient.devices.length}
        </p>
        {patient.devices.map(d => <DeviceBadge key={d} type={d} patientId={patient.id} />)}
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function liveClock() {
  return new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", second:"2-digit" });
}

export default function VitalsMonitorPage() {
  const [clock, setClock]         = useState(liveClock());
  const [patients, setPatients]   = useState<Patient[]>(INITIAL_PATIENTS);
  const [alerts, setAlerts]       = useState<VitalAlert[]>(INITIAL_ALERTS);
  const [paused, setPaused]       = useState(false);
  const [filter, setFilter]       = useState<"all" | "critical" | "warning">("all");
  const [view, setView]           = useState<"3col" | "2col" | "1col">("3col");

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setClock(liveClock()), 1000);
    return () => clearInterval(t);
  }, []);

  // Simulate live vital updates
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setPatients(prev => prev.map(p => {
        const v = p.vitals;
        const newVitals: VitalsSnapshot = {
          ...v,
          hr:    Math.max(35, Math.min(180, jitter(v.hr, 1.5))),
          spo2:  Math.max(85, Math.min(100, jitter(v.spo2, 0.4))),
          bp_s:  Math.max(70, Math.min(200, jitter(v.bp_s, 1.2))),
          bp_d:  Math.max(40, Math.min(130, jitter(v.bp_d, 0.8))),
          temp:  Math.max(34, Math.min(41,  jitter(v.temp, 0.05))),
          rr:    Math.max(6,  Math.min(35,  jitter(v.rr, 0.6))),
          etco2: Math.max(20, Math.min(60,  jitter(v.etco2, 0.5))),
          hrv:   Math.max(5,  Math.min(100, jitter(v.hrv, 0.8))),
          pi:    Math.max(0.3,Math.min(8,   jitter(v.pi, 0.08))),
          map:   Math.round(jitter(v.bp_d + (v.bp_s - v.bp_d) / 3, 0.8)),
          glucose: v.glucose ? Math.max(55, Math.min(350, jitter(v.glucose, 1.5))) : undefined,
          stressLevel:  v.stressLevel  ? Math.max(0, Math.min(100, jitter(v.stressLevel, 0.5)))  : undefined,
          recoveryScore:v.recoveryScore ? Math.max(0, Math.min(100, jitter(v.recoveryScore, 0.2))) : undefined,
        };
        return { ...p, vitals: newVitals };
      }));
    }, 2200);
    return () => clearInterval(t);
  }, [paused]);

  // Auto-generate alerts when vitals cross thresholds
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      patients.forEach(p => {
        const v = p.vitals;
        const checks: Array<{ metric: string; value: number | undefined; key: string }> = [
          { metric:"SpO₂", value:v.spo2, key:"spo2" },
          { metric:"HR", value:v.hr, key:"hr" },
          { metric:"Systolic BP", value:v.bp_s, key:"bp_s" },
          { metric:"Temp", value:v.temp, key:"temp" },
        ];
        checks.forEach(({ metric, value, key }) => {
          if (value === undefined) return;
          const wl = warnLevel(key, value);
          if (wl === "critical") {
            const alreadyActive = alerts.some(a => a.patientId === p.id && a.metric === metric && !a.acknowledged);
            if (!alreadyActive) {
              const newAlert: VitalAlert = {
                id: `A${Date.now()}-${key}`,
                patientId: p.id, patientName: p.name, room: p.room,
                metric, value: `${value}`,
                severity: "critical",
                message: `${metric} critically out of range (${value}) — immediate review required.`,
                ts: new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit" }),
                acknowledged: false,
              };
              setAlerts(prev => [newAlert, ...prev].slice(0, 20));
            }
          }
        });
      });
    }, 6000);
    return () => clearInterval(t);
  }, [patients, alerts, paused]);

  const ackAlert = useCallback((id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged:true } : a));
  }, []);

  const activeAlerts = alerts.filter(a => !a.acknowledged);
  const criticalCount = activeAlerts.filter(a => a.severity === "critical").length;

  const visiblePatients = filter === "all" ? patients
    : filter === "critical"
      ? patients.filter(p => alerts.some(a => a.patientId === p.id && !a.acknowledged && a.severity === "critical"))
      : patients.filter(p => alerts.some(a => a.patientId === p.id && !a.acknowledged));

  const gridCols = view === "3col" ? "grid-cols-3" : view === "2col" ? "grid-cols-2" : "grid-cols-1";

  return (
    <div className="flex flex-col gap-0 px-6 py-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Dashboard › Clinical
          </p>
          <div className="mt-1 flex items-center gap-3">
            <HIcon src="/health-icons/filled/symbols/heart_cardiogram.svg" className="size-7 text-foreground/80" />
            <h1 className="font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
              Vital Monitor
            </h1>
            {/* Live indicator */}
            <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-[9.5px] font-black ${paused ? "opacity-50" : ""}`}
              style={{ background:"oklch(0.65 0.22 145 / 0.12)", color:"oklch(0.50 0.22 145)" }}>
              <span className={`h-2 w-2 rounded-full ${paused ? "" : "animate-pulse"}`}
                style={{ background:"oklch(0.65 0.22 145)" }} />
              {paused ? "PAUSED" : "LIVE"}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
            <span className="h-3 w-px bg-border/60" />
            <span>{patients.length} patients monitored</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center gap-1 rounded-full border border-border/50 bg-card p-1">
            {(["3col","2col","1col"] as const).map(v => (
              <button key={v} onClick={() => setView(v)}
                className="rounded-full px-2.5 py-1.5 font-sans text-[9.5px] font-bold transition-colors"
                style={view === v ? { background:"var(--foreground)", color:"var(--background)" } : { color:"var(--muted-foreground)" }}>
                {v === "3col" ? "⊞" : v === "2col" ? "⊟" : "☰"}
              </button>
            ))}
          </div>
          {/* Pause */}
          <button onClick={() => setPaused(p => !p)}
            className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            {paused ? <PiPlay className="size-3.5" /> : <PiPause className="size-3.5" />}
            {paused ? "Resume" : "Pause"}
          </button>
          <button aria-label="Fullscreen"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
            <PiArrowsOut className="size-4" />
          </button>
        </div>
      </div>

      {/* ── Status strip ── */}
      <div className="mb-5 grid grid-cols-5 gap-3">
        {[
          { label:"Monitored",      value:patients.length,             unit:"patients",  color:"var(--foreground)"            },
          { label:"Active Alerts",  value:activeAlerts.length,          unit:"alerts",    color: activeAlerts.length ? "oklch(0.80 0.24 60)"  : "oklch(0.65 0.22 145)" },
          { label:"Critical",       value:criticalCount,                unit:"critical",  color: criticalCount    ? "oklch(0.85 0.28 27)"  : "oklch(0.65 0.22 145)" },
          { label:"ICU Beds",        value:patients.filter(p => p.room.includes("ICU")).length, unit:"occupied", color:"var(--accent)" },
          { label:"Devices Online", value:patients.flatMap(p => p.devices).length, unit:"active",  color:"oklch(0.65 0.22 145)"  },
        ].map(k => (
          <div key={k.label} className="rounded-2xl bg-card px-4 py-3.5">
            <p className="font-sans text-[8.5px] font-black uppercase tracking-[0.22em] text-foreground/40">{k.label}</p>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <p className="font-display text-[26px] font-black leading-none tracking-[-0.04em]"
                style={{ color:k.color }}>{k.value}</p>
              <p className="font-sans text-[9px] text-muted-foreground">{k.unit}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filter + Legend ── */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {([["all","All Patients"],["warning","Has Alerts"],["critical","Critical Only"]] as const).map(([v,l]) => (
            <button key={v} onClick={() => setFilter(v)}
              className="rounded-full px-3.5 py-1.5 font-sans text-[10px] font-bold transition-colors"
              style={filter === v
                ? { background:"var(--foreground)", color:"var(--background)" }
                : { color:"var(--muted-foreground)" }}>
              {l}
            </button>
          ))}
          <span className="ml-2 font-sans text-[10px] text-muted-foreground">{visiblePatients.length} shown</span>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-4">
          {(["normal","warning","critical"] as WarnLevel[]).map(w => (
            <div key={w} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: WARN_COLORS[w] }} />
              <p className="font-sans text-[9px] capitalize text-muted-foreground">{w}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Main 2-panel layout ── */}
      <div className="flex gap-5">

        {/* ── Monitor grid ── */}
        <div className={`flex-1 min-w-0 grid gap-4 ${gridCols}`}>
          <AnimatePresence>
            {visiblePatients.map(p => (
              <motion.div key={p.id} layout
                initial={{ opacity:0, scale:0.97 }}
                animate={{ opacity:1, scale:1 }}
                exit={{ opacity:0, scale:0.97 }}
                transition={{ duration:0.2 }}>
                <MonitorCard patient={p} alerts={alerts} paused={paused} />
              </motion.div>
            ))}
          </AnimatePresence>
          {visiblePatients.length === 0 && (
            <div className="col-span-3 flex flex-col items-center gap-3 py-16 text-center">
              <PiCheckCircle className="size-12 text-muted-foreground/20" />
              <p className="font-sans text-[13px] text-muted-foreground/50">No patients match the current filter</p>
            </div>
          )}
        </div>

        {/* ── Alert Feed ── */}
        <div className="w-[280px] shrink-0">
          <div className="sticky top-6 max-h-[calc(100vh-140px)] overflow-hidden flex flex-col rounded-2xl bg-card p-4">
            <AlertFeed alerts={alerts} onAck={ackAlert} />
          </div>
        </div>

      </div>
    </div>
  );
}
