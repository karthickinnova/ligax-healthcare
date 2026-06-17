"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";
import {
  PiMagnifyingGlass, PiX, PiPlus, PiArrowRight, PiCheck,
  PiWarning, PiArrowsClockwise, PiUser, PiCalendarPlus,
  PiChartBar, PiCaretDown, PiPrinter, PiPhone,
  PiMapPin, PiClock, PiBell, PiHeartbeat,
  PiArrowUpRight, PiDropHalfBottom, PiTray, PiList,
  PiTestTube, PiCheckCircle, PiProhibit,
  PiSpinnerGap, PiClipboardText, PiChartLine,
} from "react-icons/pi";
import { PANEL_SPRING, SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Health Icon helper ───────────────────────────────────────────────────────
function HIcon({ src, size = 14, className = "" }: { src: string; size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={className} style={{
      display: "inline-block", width: size, height: size, flexShrink: 0,
      maskImage: `url('${src}')`, WebkitMaskImage: `url('${src}')`,
      maskSize: "contain", WebkitMaskSize: "contain",
      maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat",
      maskPosition: "center", WebkitMaskPosition: "center",
      backgroundColor: "currentColor",
    }} />
  );
}
const hi = (f: string, n: string) => `/health-icons/filled/${f}/${n}.svg`;

// Blood-type → health icon
const BLOOD_ICON: Record<string, string> = {
  "A+": hi("blood", "blood_a_p"), "A-": hi("blood", "blood_a_n"),
  "B+": hi("blood", "blood_b_p"), "B-": hi("blood", "blood_b_n"),
  "AB+":hi("blood","blood_ab_p"),"AB-":hi("blood","blood_ab_n"),
  "O+": hi("blood", "blood_o_p"), "O-": hi("blood", "blood_o_n"),
};

// ─── Clock hook ───────────────────────────────────────────────────────────────
function useClock() {
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  );
  useEffect(() => {
    const t = setInterval(() =>
      setClock(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })), 1000);
    return () => clearInterval(t);
  }, []);
  return clock;
}

// ─── Types ────────────────────────────────────────────────────────────────────
type BloodType        = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
type RequestStatus    = "pending" | "approved" | "processing" | "dispatched" | "rejected";
type Urgency          = "Emergency" | "Urgent" | "Routine";
type DonorStatus      = "eligible" | "cooldown" | "deferred";
type DriveStatus      = "upcoming" | "active" | "completed" | "cancelled";
type CrossMatchResult = "compatible" | "incompatible" | "weakly-compatible" | "pending" | "in-progress";
type CrossMatchMethod = "Immediate Spin" | "Gel Card" | "Tube Method" | "Electronic";
type TxStatus         = "scheduled" | "in-progress" | "completed" | "reaction" | "stopped";
type TxReaction       = "None" | "Febrile" | "Allergic" | "Haemolytic" | "TRALI" | "TACO" | "Minor";

interface BloodInventory {
  type: BloodType;
  available: number;
  reserved: number;
  expiringSoon: number;
  maxCapacity: number;
}

interface BloodRequest {
  id: string;
  patientName: string;
  mrn: string;
  bloodType: BloodType;
  units: number;
  urgency: Urgency;
  status: RequestStatus;
  requestedBy: string;
  ward?: string;
  fromHospital?: string;
  isExternal: boolean;
  requestedAt: string;
  reason: string;
  notes?: string;
}

interface Donor {
  id: string;
  name: string;
  bloodType: BloodType;
  phone: string;
  age: number;
  lastDonation?: string;
  totalDonations: number;
  status: DonorStatus;
  deferralReason?: string;
  nextEligible?: string;
  location: string;
}

interface BloodDrive {
  id: string;
  name: string;
  location: string;
  date: string;
  time: string;
  organizer: string;
  targetUnits: number;
  collected: number;
  donors: number;
  status: DriveStatus;
}

interface CrossMatch {
  id: string;
  unitId: string;            // blood bag unit ID
  bloodType: BloodType;
  patientName: string;
  mrn: string;
  ward: string;
  requestId?: string;        // linked BloodRequest
  method: CrossMatchMethod;
  result: CrossMatchResult;
  performedBy?: string;
  orderedBy: string;
  orderedAt: string;
  completedAt?: string;
  aborhD?: string;           // patient ABO/Rh Typing result
  antibodyScreen?: string;   // "Negative" | "Positive — specify"
  remarks?: string;
}

interface VitalReading {
  time: string;
  bp: string;
  hr: number;
  temp: number;
  spo2: number;
}

interface TransfusionRecord {
  id: string;
  unitId: string;
  bloodType: BloodType;
  patientName: string;
  mrn: string;
  ward: string;
  room: string;
  indication: string;
  transfusedBy: string;
  orderedBy: string;
  crossMatchId?: string;
  startedAt: string;
  completedAt?: string;
  status: TxStatus;
  reaction: TxReaction;
  reactionNote?: string;
  hbPre?: number;            // Haemoglobin pre-transfusion
  hbPost?: number;
  volumeMl: number;
  vitals: VitalReading[];
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const BLOOD_INVENTORY: BloodInventory[] = [
  { type:"O+",  available:42, reserved:8,  expiringSoon:3, maxCapacity:60 },
  { type:"A+",  available:28, reserved:5,  expiringSoon:1, maxCapacity:50 },
  { type:"B+",  available:19, reserved:3,  expiringSoon:2, maxCapacity:40 },
  { type:"AB+", available:11, reserved:2,  expiringSoon:0, maxCapacity:25 },
  { type:"O-",  available:4,  reserved:2,  expiringSoon:1, maxCapacity:20 },
  { type:"A-",  available:7,  reserved:1,  expiringSoon:0, maxCapacity:20 },
  { type:"B-",  available:3,  reserved:0,  expiringSoon:2, maxCapacity:15 },
  { type:"AB-", available:2,  reserved:1,  expiringSoon:0, maxCapacity:10 },
];

const SEED_REQUESTS: BloodRequest[] = [
  { id:"BR001", patientName:"James O'Brien",    mrn:"MRN-4521",  bloodType:"O+",  units:2, urgency:"Emergency", status:"processing", requestedBy:"Dr. Priya Ramesh",  ward:"Cardiac ICU", isExternal:false, requestedAt:"2026-05-22 09:10", reason:"Post-cardiac arrest — haemorrhagic shock" },
  { id:"BR002", patientName:"Sophia Müller",    mrn:"MRN-5578",  bloodType:"A+",  units:1, urgency:"Urgent",    status:"approved",   requestedBy:"Dr. James Wei",     ward:"Gen-3A",      isExternal:false, requestedAt:"2026-05-22 08:45", reason:"Pre-operative transfusion — elective surgery" },
  { id:"BR003", patientName:"Kamala Devi",      mrn:"EXT-7821",  bloodType:"O-",  units:3, urgency:"Emergency", status:"pending",    requestedBy:"Dr. R. Krishnan",   fromHospital:"Apollo Hospitals, Chennai", isExternal:true, requestedAt:"2026-05-22 10:00", reason:"Major trauma — RTA, universal donor required", notes:"Patient on ventilator, critical" },
  { id:"BR004", patientName:"Arjun Verma",      mrn:"EXT-4490",  bloodType:"B+",  units:2, urgency:"Urgent",    status:"pending",    requestedBy:"Dr. S. Mehta",      fromHospital:"Fortis Memorial, Gurgaon",  isExternal:true, requestedAt:"2026-05-22 10:15", reason:"Thalassaemia — monthly transfusion" },
  { id:"BR005", patientName:"Fatima Al-Zahra",  mrn:"MRN-6651",  bloodType:"A+",  units:1, urgency:"Routine",   status:"dispatched", requestedBy:"Dr. Priya Ramesh",  ward:"Cardio-3",    isExternal:false, requestedAt:"2026-05-21 16:00", reason:"Post-NSTEMI anaemia correction" },
  { id:"BR006", patientName:"Carlos Rivera",    mrn:"EXT-9912",  bloodType:"AB+", units:2, urgency:"Urgent",    status:"approved",   requestedBy:"Dr. M. Osei",       fromHospital:"Max Super Speciality, Delhi", isExternal:true, requestedAt:"2026-05-22 07:30", reason:"Bone marrow transplant support" },
  { id:"BR007", patientName:"Emmanuel Osei",    mrn:"MRN-1177",  bloodType:"O+",  units:1, urgency:"Routine",   status:"pending",    requestedBy:"Dr. Omar Al-Farsi", ward:"Gen-1A",      isExternal:false, requestedAt:"2026-05-22 11:00", reason:"Chronic anaemia — ESRD patient" },
];

const SEED_DONORS: Donor[] = [
  { id:"DN001", name:"Ravi Kumar",        bloodType:"O+",  phone:"+91 98765 43210", age:32, lastDonation:"2025-11-22", totalDonations:8,  status:"eligible",  location:"Chennai, TN", nextEligible:"2026-02-22" },
  { id:"DN002", name:"Preethi Subramani", bloodType:"A-",  phone:"+91 98100 12345", age:27, lastDonation:"2026-02-10", totalDonations:4,  status:"cooldown",  location:"Chennai, TN", nextEligible:"2026-05-10", deferralReason:"Donated 3 months ago" },
  { id:"DN003", name:"Marcus Thompson",   bloodType:"O-",  phone:"+1 (555) 234-5678",age:45, lastDonation:"2025-09-15", totalDonations:18, status:"eligible",  location:"Remote donor" },
  { id:"DN004", name:"Zainab Al-Hassan",  bloodType:"B+",  phone:"+971 50 123 4567",age:29, lastDonation:"2026-01-20", totalDonations:3,  status:"eligible",  location:"Chennai, TN" },
  { id:"DN005", name:"Akira Nakamura",    bloodType:"AB+", phone:"+81 90-1234-5678",age:38, lastDonation:"2025-12-05", totalDonations:6,  status:"eligible",  location:"Remote donor" },
  { id:"DN006", name:"Sarah Mitchell",    bloodType:"A+",  phone:"+44 7700 900123", age:34, lastDonation:"2026-03-01", totalDonations:12, status:"cooldown",  location:"Remote donor", nextEligible:"2026-06-01" },
  { id:"DN007", name:"Kiran Patel",       bloodType:"B-",  phone:"+91 97000 55566", age:41, lastDonation:"2025-10-18", totalDonations:9,  status:"eligible",  location:"Chennai, TN" },
  { id:"DN008", name:"Amara Okafor",      bloodType:"O+",  phone:"+234 803 123 4567",age:26,lastDonation:"2026-04-05", totalDonations:2,  status:"deferred",  location:"Remote donor", deferralReason:"Haemoglobin below threshold (11.8 g/dL)", nextEligible:"2026-07-01" },
  { id:"DN009", name:"Elena Kovacs",      bloodType:"A+",  phone:"+36 70 123 4567", age:31, totalDonations:0,  status:"eligible",  location:"Chennai, TN" },
  { id:"DN010", name:"Vikram Sharma",     bloodType:"AB-", phone:"+91 99870 34512", age:39, lastDonation:"2025-08-22", totalDonations:14, status:"eligible",  location:"Chennai, TN" },
];

const SEED_DRIVES: BloodDrive[] = [
  { id:"DRV001", name:"World Blood Donor Day Drive", location:"LigaX Main Atrium", date:"2026-06-14", time:"09:00–17:00", organizer:"Blood Bank Dept.", targetUnits:120, collected:0, donors:0, status:"upcoming" },
  { id:"DRV002", name:"Corporate Donation — TCS", location:"TCS Siruseri Campus", date:"2026-05-28", time:"10:00–15:00", organizer:"CSR Partnership", targetUnits:50, collected:0, donors:0, status:"upcoming" },
  { id:"DRV003", name:"Emergency Stock Replenishment", location:"Blood Bank Unit", date:"2026-05-22", time:"08:00–20:00", organizer:"Pharm. Anita Sinha", targetUnits:30, collected:18, donors:22, status:"active" },
  { id:"DRV004", name:"IIT Madras Campus Drive", location:"IIT Madras, OAT", date:"2026-04-12", time:"10:00–16:00", organizer:"NSS Unit", targetUnits:80, collected:74, donors:81, status:"completed" },
  { id:"DRV005", name:"Anna University Drive", location:"AU College Grounds", date:"2026-03-08", time:"09:00–14:00", organizer:"Students' Union", targetUnits:60, collected:62, donors:65, status:"completed" },
];

const SEED_CROSSMATCHES: CrossMatch[] = [
  { id:"XM001", unitId:"BB-O+2024-0812", bloodType:"O+",  patientName:"James O'Brien",   mrn:"MRN-4521", ward:"Cardiac ICU", requestId:"BR001", method:"Gel Card",      result:"compatible",        performedBy:"Tech. Ravi Nair",  orderedBy:"Dr. Priya Ramesh", orderedAt:"2026-05-22 09:15", completedAt:"2026-05-22 09:48", aborhD:"O Rh(D) Positive", antibodyScreen:"Negative", remarks:"No irregular antibodies detected. Safe to transfuse." },
  { id:"XM002", unitId:"BB-O+2024-0813", bloodType:"O+",  patientName:"James O'Brien",   mrn:"MRN-4521", ward:"Cardiac ICU", requestId:"BR001", method:"Gel Card",      result:"compatible",        performedBy:"Tech. Ravi Nair",  orderedBy:"Dr. Priya Ramesh", orderedAt:"2026-05-22 09:15", completedAt:"2026-05-22 09:48", aborhD:"O Rh(D) Positive", antibodyScreen:"Negative" },
  { id:"XM003", unitId:"BB-A+2024-0441", bloodType:"A+",  patientName:"Sophia Müller",   mrn:"MRN-5578", ward:"Gen-3A",      requestId:"BR002", method:"Immediate Spin",result:"in-progress",       performedBy:"Tech. Aisha Patel",orderedBy:"Dr. James Wei",    orderedAt:"2026-05-22 09:50" },
  { id:"XM004", unitId:"BB-B+2024-0227", bloodType:"B+",  patientName:"Arjun Verma",     mrn:"EXT-4490", ward:"External",    requestId:"BR004", method:"Tube Method",   result:"pending",           orderedBy:"Dr. S. Mehta",      orderedAt:"2026-05-22 10:20" },
  { id:"XM005", unitId:"BB-O-2024-0055", bloodType:"O-",  patientName:"Kamala Devi",     mrn:"EXT-7821", ward:"External",    requestId:"BR003", method:"Gel Card",      result:"incompatible",      performedBy:"Tech. Chen Wei",  orderedBy:"Dr. R. Krishnan",  orderedAt:"2026-05-22 10:05", completedAt:"2026-05-22 10:52", aborhD:"O Rh(D) Negative", antibodyScreen:"Positive — Anti-K detected", remarks:"⚠ Anti-Kell antibody identified. Kell-negative unit required. Repeat with new unit." },
  { id:"XM006", unitId:"BB-AB+2024-0118",bloodType:"AB+", patientName:"Carlos Rivera",   mrn:"EXT-9912", ward:"External",    requestId:"BR006", method:"Electronic",    result:"compatible",        performedBy:"Tech. David O.",  orderedBy:"Dr. M. Osei",      orderedAt:"2026-05-22 07:35", completedAt:"2026-05-22 07:55", aborhD:"AB Rh(D) Positive", antibodyScreen:"Negative" },
  { id:"XM007", unitId:"BB-A+2024-0442", bloodType:"A+",  patientName:"Fatima Al-Zahra", mrn:"MRN-6651", ward:"Cardio-3",    method:"Gel Card",      result:"weakly-compatible",  performedBy:"Tech. Ravi Nair",  orderedBy:"Dr. Priya Ramesh", orderedAt:"2026-05-21 15:30", completedAt:"2026-05-21 16:10", aborhD:"A Rh(D) Positive", antibodyScreen:"Positive — Weak Anti-E", remarks:"Weak antibody of uncertain significance. Transfuse with caution — monitor closely." },
];

const SEED_TRANSFUSIONS: TransfusionRecord[] = [
  {
    id:"TX001", unitId:"BB-A+2024-0442", bloodType:"A+", patientName:"Fatima Al-Zahra", mrn:"MRN-6651",
    ward:"Cardiology", room:"Cardio-3", indication:"Post-NSTEMI anaemia — Hb 7.8 g/dL",
    transfusedBy:"Staff Nurse Meena", orderedBy:"Dr. Priya Ramesh",
    crossMatchId:"XM007", startedAt:"2026-05-21 17:00", completedAt:"2026-05-21 20:15",
    status:"completed", reaction:"Minor", reactionNote:"Mild urticaria at 45 min — slowed rate, antihistamine given. Continued under observation.",
    hbPre:7.8, hbPost:9.6, volumeMl:300,
    vitals:[
      { time:"17:00", bp:"122/78", hr:88, temp:37.1, spo2:97 },
      { time:"17:30", bp:"118/76", hr:92, temp:37.3, spo2:97 },
      { time:"18:00", bp:"120/78", hr:90, temp:37.2, spo2:98 },
      { time:"18:30", bp:"116/74", hr:95, temp:37.5, spo2:97 },
      { time:"19:00", bp:"118/76", hr:88, temp:37.2, spo2:98 },
      { time:"20:15", bp:"124/80", hr:82, temp:37.1, spo2:98 },
    ],
  },
  {
    id:"TX002", unitId:"BB-O+2024-0812", bloodType:"O+", patientName:"James O'Brien", mrn:"MRN-4521",
    ward:"Cardiac ICU", room:"ICU-1", indication:"Haemorrhagic shock — post cardiac arrest",
    transfusedBy:"Dr. Priya Ramesh", orderedBy:"Dr. Priya Ramesh",
    crossMatchId:"XM001", startedAt:"2026-05-22 10:05",
    status:"in-progress", reaction:"None",
    hbPre:6.2, volumeMl:300,
    vitals:[
      { time:"10:05", bp:"88/55",  hr:118, temp:36.8, spo2:94 },
      { time:"10:30", bp:"96/62",  hr:108, temp:36.9, spo2:95 },
      { time:"11:00", bp:"102/68", hr:98,  temp:37.0, spo2:96 },
    ],
  },
  {
    id:"TX003", unitId:"BB-AB+2024-0118", bloodType:"AB+", patientName:"Carlos Rivera", mrn:"EXT-9912",
    ward:"External", room:"—", indication:"Bone marrow transplant support",
    transfusedBy:"Staff Nurse Aditya", orderedBy:"Dr. M. Osei",
    crossMatchId:"XM006", startedAt:"2026-05-22 09:00", completedAt:"2026-05-22 12:20",
    status:"completed", reaction:"None",
    hbPre:8.1, hbPost:10.4, volumeMl:300,
    vitals:[
      { time:"09:00", bp:"110/70", hr:82, temp:36.7, spo2:98 },
      { time:"09:30", bp:"112/72", hr:80, temp:36.8, spo2:99 },
      { time:"10:30", bp:"114/74", hr:78, temp:36.8, spo2:99 },
      { time:"12:00", bp:"116/74", hr:76, temp:36.9, spo2:99 },
    ],
  },
  {
    id:"TX004", unitId:"BB-B+2024-0220", bloodType:"B+", patientName:"Emmanuel Osei", mrn:"MRN-1177",
    ward:"General Medicine", room:"Gen-1A", indication:"Chronic anaemia — ESRD, Hb 7.1 g/dL",
    transfusedBy:"Staff Nurse Priya", orderedBy:"Dr. Omar Al-Farsi",
    startedAt:"2026-05-22 13:00",
    status:"scheduled", reaction:"None",
    hbPre:7.1, volumeMl:300,
    vitals:[],
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeSince(ts: string) {
  const diff = (Date.now() - new Date(ts).getTime()) / 60000;
  if (diff < 60) return `${Math.round(diff)}m ago`;
  if (diff < 1440) return `${Math.round(diff / 60)}h ago`;
  return `${Math.round(diff / 1440)}d ago`;
}
function daysUntil(ts: string) {
  return Math.round((new Date(ts).getTime() - Date.now()) / 86400000);
}

function stockColor(inv: BloodInventory): string {
  const pct = inv.available / inv.maxCapacity;
  if (pct < 0.15) return "oklch(0.62 0.22 22)";
  if (pct < 0.4)  return "oklch(0.70 0.18 40)";
  return "oklch(0.58 0.20 18)";
}

function stockLabel(inv: BloodInventory): string {
  const pct = inv.available / inv.maxCapacity;
  if (pct < 0.15) return "Critical";
  if (pct < 0.4)  return "Low";
  return "Adequate";
}

// ─── Wave path generator ─────────────────────────────────────────────────────
// Builds a filled sine-wave shape: wavy top edge + solid fill down to y=80
// Period = 18px  |  Amplitude = A px  |  spans x = -18 to x = 90 (extra for seamless loop)
function wavePath(surfaceY: number, A: number, phaseShift = 0): string {
  const pts: string[] = [];
  const startX = -18 + phaseShift;
  pts.push(`M${startX},${surfaceY}`);
  for (let i = 0; i <= 6; i++) {
    const x0 = startX + i * 18;
    const ctrl = surfaceY - A;   // up
    const end  = surfaceY + A;   // down (next mid)
    pts.push(`Q${x0 + 9},${ctrl} ${x0 + 18},${surfaceY}`);
    if (i < 6) pts.push(`Q${x0 + 27},${end} ${x0 + 36},${surfaceY}`);
  }
  pts.push(`L${startX + 6 * 18 * 2},80 L${startX},80 Z`);
  return pts.join(" ");
}

// ─── Animated Blood Bag ───────────────────────────────────────────────────────

function BloodBag({ inv, onClick }: { inv: BloodInventory; onClick: () => void }) {
  const fillPct   = Math.max(0.04, inv.available / inv.maxCapacity);
  const color     = stockColor(inv);
  const label     = stockLabel(inv);
  const isCrit    = label === "Critical";
  const surfaceY  = 75 - 61 * fillPct;           // y of the blood surface in SVG units
  const bagId     = inv.type.replace("+","p").replace("-","n");

  // Static wave paths — computed once; animation is just translateX
  const wave1 = wavePath(surfaceY, 2.8, 0);
  const wave2 = wavePath(surfaceY, 2.0, 9);      // phase offset for interference
  const wave3 = wavePath(surfaceY, 1.4, 4);      // third subtle layer

  return (
    <motion.button
      onClick={onClick}
      whileHover={{ y: -4, boxShadow: `0 16px 40px ${color}30` }}
      whileTap={{ scale: 0.97 }}
      transition={SPRING_HOVER}
      className="relative flex flex-col items-center gap-3 rounded-3xl border p-5 bg-card cursor-pointer w-full overflow-hidden group"
      style={{ borderColor: isCrit ? `${color}50` : "oklch(0.5 0 0 / 0.1)" }}>

      {/* Critical pulse ring */}
      {isCrit && (
        <motion.div className="absolute inset-0 rounded-3xl pointer-events-none"
          animate={{ opacity: [0, 0.28, 0] }} transition={{ duration: 2, repeat: Infinity }}
          style={{ background: `radial-gradient(circle, ${color}20 0%, transparent 70%)` }} />
      )}

      {/* Blood type icon + label */}
      <div className="flex items-center gap-2">
        <HIcon src={BLOOD_ICON[inv.type]} size={22} className="text-foreground/70" />
        <span className="font-mono text-[15px] font-black text-foreground">{inv.type}</span>
      </div>

      {/* SVG Blood Bag */}
      <div className="relative w-16 h-20">
        <svg viewBox="0 0 64 80" className="w-full h-full" fill="none" overflow="hidden">
          <defs>
            {/* Bag-shaped clip — everything inside the bag outline */}
            <clipPath id={`bag-${bagId}`}>
              <path d="M10 14 Q8 14 8 16 L5 64 Q5 75 15 75 L49 75 Q59 75 59 64 L56 16 Q56 14 54 14 Z" />
            </clipPath>
            {/* Rect clip for the solid blood body (below waves) */}
            <clipPath id={`fill-${bagId}`}>
              <motion.rect x="5" width="54"
                initial={{ height: 0, y: 75 }}
                animate={{ height: 61 * fillPct + 6, y: surfaceY - 6 }}
                transition={{ duration: 1.4, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.2 }}
              />
            </clipPath>
          </defs>

          {/* Drip tube */}
          <rect x="29" y="0" width="6" height="11" rx="3" fill="oklch(0.5 0 0 / 0.2)" />

          {/* Drip drop */}
          <motion.circle cx="32" cy="7" r="2.2"
            animate={{ cy: [7, 20, 7], opacity: [0, 0.9, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, delay: 0.6 }}
            fill={color} />

          {/* Bag empty shell */}
          <path d="M10 14 Q8 14 8 16 L5 64 Q5 75 15 75 L49 75 Q59 75 59 64 L56 16 Q56 14 54 14 Z"
            fill="oklch(0.5 0 0 / 0.06)" stroke="oklch(0.5 0 0 / 0.14)" strokeWidth="1.5" />

          {/* Solid blood body — dark base, clipped to fill level */}
          <g clipPath={`url(#bag-${bagId})`}>
            <motion.rect x="5" y="0" width="54" height="80"
              fill={color}
              style={{ opacity: 0.65 }}
              clipPath={`url(#fill-${bagId})`}
            />
          </g>

          {/* ── Wave layer 1 — primary ripple (slowest, most opaque) ── */}
          <g clipPath={`url(#bag-${bagId})`}>
            <motion.path d={wave1} fill={color}
              style={{ opacity: 0.88 }}
              animate={{ x: [0, -18] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "linear", repeatType: "loop" }}
            />
          </g>

          {/* ── Wave layer 2 — secondary ripple (faster, opposite) ── */}
          <g clipPath={`url(#bag-${bagId})`}>
            <motion.path d={wave2} fill={color}
              style={{ opacity: 0.55 }}
              animate={{ x: [0, 18] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "linear", repeatType: "loop" }}
            />
          </g>

          {/* ── Wave layer 3 — high-frequency shimmer ── */}
          <g clipPath={`url(#bag-${bagId})`}>
            <motion.path d={wave3}
              fill="rgba(255,255,255,0.12)"
              animate={{ x: [0, -18] }}
              transition={{ duration: 1.9, repeat: Infinity, ease: "linear", repeatType: "loop" }}
            />
          </g>

          {/* Gloss highlight on left edge */}
          <path d="M15 18 L16 58 Q16 67 22 67" stroke="rgba(255,255,255,0.11)"
            strokeWidth="2" strokeLinecap="round" />

          {/* Bottom tube nozzle */}
          <rect x="28" y="74" width="8" height="7" rx="2" fill="oklch(0.5 0 0 / 0.2)" />
        </svg>
      </div>

      {/* Count */}
      <div className="text-center">
        <motion.p className="font-mono text-3xl font-black leading-none"
          style={{ color }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}>
          {inv.available}
        </motion.p>
        <p className="font-sans text-[9.5px] text-foreground/40 mt-0.5">units available</p>
      </div>

      {/* Status badge */}
      <div className="flex items-center gap-1.5">
        <span className="rounded-full px-2.5 py-0.5 font-sans text-[8px] font-black uppercase tracking-wide"
          style={{ background: `${color}18`, color, border: `1px solid ${color}30` }}>
          {isCrit && <span className="mr-0.5">⚠</span>}{label}
        </span>
        {inv.expiringSoon > 0 && (
          <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold"
            style={{ background: "oklch(0.70 0.18 60 / 0.15)", color: "oklch(0.70 0.18 60)", border: "1px solid oklch(0.70 0.18 60 / 0.25)" }}>
            {inv.expiringSoon} exp
          </span>
        )}
      </div>

      {/* Reserved bar */}
      {inv.reserved > 0 && (
        <p className="font-sans text-[8.5px] text-foreground/30">{inv.reserved} reserved</p>
      )}
    </motion.button>
  );
}

// ─── Badges ───────────────────────────────────────────────────────────────────

const URGENCY_COLOR: Record<Urgency, string> = {
  Emergency: "oklch(0.62 0.22 22)",
  Urgent:    "oklch(0.70 0.18 50)",
  Routine:   "oklch(0.60 0.10 250)",
};
const STATUS_META: Record<RequestStatus, { label: string; color: string }> = {
  pending:    { label:"Pending",    color:"oklch(0.55 0.10 250)" },
  approved:   { label:"Approved",   color:"oklch(0.60 0.16 200)" },
  processing: { label:"Processing", color:"oklch(0.65 0.18 80)"  },
  dispatched: { label:"Dispatched", color:"oklch(0.65 0.22 145)" },
  rejected:   { label:"Rejected",   color:"oklch(0.55 0.15 10)"  },
};
const DONOR_STATUS: Record<DonorStatus, { label: string; color: string }> = {
  eligible: { label:"Eligible",  color:"oklch(0.65 0.22 145)" },
  cooldown: { label:"Cooldown",  color:"oklch(0.70 0.18 50)"  },
  deferred: { label:"Deferred",  color:"oklch(0.55 0.15 10)"  },
};

function UrgencyBadge({ u }: { u: Urgency }) {
  const c = URGENCY_COLOR[u];
  return (
    <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-black uppercase tracking-wide"
      style={{ background:`${c}20`, color:c, border:`1px solid ${c}30` }}>{u}</span>
  );
}
function ReqStatusBadge({ s }: { s: RequestStatus }) {
  const m = STATUS_META[s];
  return (
    <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold"
      style={{ background:`${m.color}18`, color:m.color, border:`1px solid ${m.color}28` }}>{m.label}</span>
  );
}
function DonorStatusBadge({ s }: { s: DonorStatus }) {
  const m = DONOR_STATUS[s];
  return (
    <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold"
      style={{ background:`${m.color}18`, color:m.color, border:`1px solid ${m.color}28` }}>{m.label}</span>
  );
}
function KpiChip({ label, value, sub, accent }: { label:string; value:number|string; sub?:string; accent?:string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl px-4 py-3 border border-border/60 bg-background/80 min-w-[110px]">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/45">{label}</p>
      <p className="font-mono text-xl font-black" style={accent ? { color:accent } : { color:"var(--foreground)" }}>{value}</p>
      {sub && <p className="font-sans text-[9px] text-foreground/35">{sub}</p>}
    </div>
  );
}

// ─── Blood Request Drawer ─────────────────────────────────────────────────────

function RequestDrawer({ req, open, onClose, onAdvance }: {
  req: BloodRequest | null; open: boolean; onClose: () => void;
  onAdvance: (id: string, next: RequestStatus) => void;
}) {
  const next: Partial<Record<RequestStatus, RequestStatus>> = {
    pending:"approved", approved:"processing", processing:"dispatched",
  };
  if (!req) return null;
  const nxt = next[req.status];
  const inv = BLOOD_INVENTORY.find(i => i.type === req.bloodType);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          <motion.aside initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }} transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 w-[500px] max-w-full bg-background border-l border-border flex flex-col">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-border/50">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-0.5">
                  Blood Request · {req.isExternal ? "External Hospital" : "Internal Ward"}
                </p>
                <h2 className="font-display text-lg font-bold text-foreground">{req.patientName}</h2>
                <p className="font-mono text-xs text-foreground/45">{req.mrn}</p>
              </div>
              <button onClick={onClose} className="rounded-full p-2 hover:bg-foreground/8 text-foreground/50 hover:text-foreground">
                <PiX size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Request summary */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border/50 p-4 bg-foreground/[0.02]">
                <div>
                  <p className="font-sans text-[8px] uppercase tracking-wide text-foreground/35 mb-1">Blood Type Requested</p>
                  <div className="flex items-center gap-2">
                    <HIcon src={BLOOD_ICON[req.bloodType]} size={22} className="text-foreground/70" />
                    <p className="font-mono text-2xl font-black" style={{ color:"oklch(0.62 0.22 22)" }}>{req.bloodType}</p>
                    <span className="font-mono text-[13px] font-bold text-foreground/50">× {req.units}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <UrgencyBadge u={req.urgency} />
                  <ReqStatusBadge s={req.status} />
                  {req.isExternal && (
                    <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold border border-border/50 text-foreground/50 w-fit">
                      External
                    </span>
                  )}
                </div>
                <div>
                  <p className="font-sans text-[8px] uppercase tracking-wide text-foreground/35 mb-0.5">Requested by</p>
                  <p className="font-sans text-[11px] font-bold text-foreground">{req.requestedBy}</p>
                  <p className="font-sans text-[9px] text-foreground/40">{req.ward ?? req.fromHospital}</p>
                </div>
                <div>
                  <p className="font-sans text-[8px] uppercase tracking-wide text-foreground/35 mb-0.5">Time</p>
                  <p className="font-sans text-[11px] font-semibold text-foreground">{timeSince(req.requestedAt)}</p>
                  <p className="font-sans text-[9px] text-foreground/40">{req.requestedAt}</p>
                </div>
              </div>

              {/* Reason */}
              <div className="rounded-2xl border border-border/50 p-4 bg-foreground/[0.02]">
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/35 mb-1.5">Clinical Indication</p>
                <p className="font-sans text-[11.5px] text-foreground/75 leading-relaxed">{req.reason}</p>
                {req.notes && <p className="mt-2 font-sans text-[10px] text-foreground/45 italic border-t border-border/40 pt-2">{req.notes}</p>}
              </div>

              {/* Inventory check */}
              {inv && (
                <div className="rounded-2xl border p-4"
                  style={{ borderColor: inv.available >= req.units ? "oklch(0.65 0.22 145 / 0.3)" : "oklch(0.62 0.22 22 / 0.3)",
                           background:  inv.available >= req.units ? "oklch(0.65 0.22 145 / 0.05)" : "oklch(0.62 0.22 22 / 0.05)" }}>
                  <div className="flex items-center gap-2 mb-2">
                    <HIcon src={hi("blood","blood_bag")} size={14}
                      className={inv.available >= req.units ? "text-[oklch(0.65_0.22_145)]" : "text-[oklch(0.62_0.22_22)]"} />
                    <p className="font-sans text-[9.5px] font-bold uppercase tracking-wide"
                      style={{ color: inv.available >= req.units ? "oklch(0.65 0.22 145)" : "oklch(0.62 0.22 22)" }}>
                      Current Stock — {req.bloodType}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="font-mono text-2xl font-black" style={{ color: inv.available >= req.units ? "oklch(0.65 0.22 145)" : "oklch(0.62 0.22 22)" }}>
                        {inv.available}
                      </p>
                      <p className="font-sans text-[8.5px] text-foreground/40">available</p>
                    </div>
                    <PiArrowRight size={14} className="text-foreground/30" />
                    <div>
                      <p className="font-mono text-2xl font-black text-foreground/60">{inv.available - req.units}</p>
                      <p className="font-sans text-[8.5px] text-foreground/40">after dispatch</p>
                    </div>
                  </div>
                  {inv.available < req.units && (
                    <p className="mt-2 font-sans text-[10px] font-bold" style={{ color:"oklch(0.62 0.22 22)" }}>
                      ⚠ Insufficient stock — contact donor network or nearby blood banks
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-border/50 flex gap-2">
              {req.status !== "rejected" && req.status !== "dispatched" && (
                <>
                  <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                    onClick={() => { onAdvance(req.id, "rejected"); onClose(); }}
                    className="flex items-center gap-1.5 rounded-full px-4 py-2.5 font-sans text-sm font-bold border border-border/60 text-foreground/60 hover:text-foreground">
                    <PiX size={13} /> Reject
                  </motion.button>
                  {nxt && (
                    <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                      onClick={() => { onAdvance(req.id, nxt); onClose(); }}
                      className="flex-1 flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-sm font-bold text-white"
                      style={{ background:"oklch(0.72 0.20 35)" }}>
                      <PiArrowRight size={14} />
                      {nxt === "approved" ? "Approve Request" : nxt === "processing" ? "Begin Processing" : "Mark Dispatched"}
                    </motion.button>
                  )}
                </>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Requests Table ───────────────────────────────────────────────────────────

function RequestsPanel({ requests, onSelect }: { requests: BloodRequest[]; onSelect: (r: BloodRequest) => void }) {
  const [filter, setFilter] = useState<"all"|"internal"|"external">("all");
  const [urgFilter, setUrgFilter] = useState<Urgency | "">("");

  const filtered = useMemo(() => {
    let list = requests;
    if (filter === "internal") list = list.filter(r => !r.isExternal);
    if (filter === "external") list = list.filter(r => r.isExternal);
    if (urgFilter) list = list.filter(r => r.urgency === urgFilter);
    return list;
  }, [requests, filter, urgFilter]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 flex-wrap">
        {(["all","internal","external"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className="rounded-full px-3.5 py-1.5 font-sans text-[10.5px] font-bold border capitalize transition-colors"
            style={{
              background:  filter === f ? "oklch(0.72 0.20 35 / 0.12)" : "transparent",
              borderColor: filter === f ? "oklch(0.72 0.20 35 / 0.4)"  : "oklch(0.5 0 0 / 0.15)",
              color:       filter === f ? "oklch(0.72 0.20 35)"         : "oklch(0.5 0 0 / 0.6)",
            }}>{f === "all" ? "All Requests" : f.charAt(0).toUpperCase() + f.slice(1)}</button>
        ))}
        <div className="w-px h-4 bg-border/50 mx-1" />
        {(["Emergency","Urgent","Routine"] as Urgency[]).map(u => (
          <button key={u} onClick={() => setUrgFilter(v => v === u ? "" : u)}
            className="rounded-full px-3 py-1 font-sans text-[9.5px] font-bold border transition-colors"
            style={{
              background:  urgFilter === u ? `${URGENCY_COLOR[u]}18` : "transparent",
              borderColor: urgFilter === u ? `${URGENCY_COLOR[u]}40` : "oklch(0.5 0 0 / 0.12)",
              color:       urgFilter === u ? URGENCY_COLOR[u]         : "oklch(0.5 0 0 / 0.5)",
            }}>{u}</button>
        ))}
      </div>

      <div className="rounded-2xl border border-border/60 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border/40 bg-foreground/[0.02]">
              {["","Patient","Blood","Units","Urgency","Source","Status","Time",""].map(h => (
                <th key={h+Math.random()} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.16em] text-foreground/35">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/25">
            {filtered.map(req => (
              <motion.tr key={req.id} onClick={() => onSelect(req)}
                whileHover={{ backgroundColor:"oklch(0.72 0.20 35 / 0.03)" }}
                className="cursor-pointer transition-colors group">
                <td className="px-4 py-3 w-6">
                  {req.isExternal && (
                    <span className="w-1.5 h-1.5 rounded-full block" style={{ background:"oklch(0.60 0.16 200)" }} />
                  )}
                </td>
                <td className="px-4 py-3">
                  <p className="font-sans text-[10.5px] font-bold text-foreground">{req.patientName}</p>
                  <p className="font-mono text-[8.5px] text-foreground/35">{req.mrn}</p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <HIcon src={BLOOD_ICON[req.bloodType]} size={14} className="text-foreground/60" />
                    <span className="font-mono text-[11px] font-black" style={{ color:"oklch(0.62 0.22 22)" }}>{req.bloodType}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <p className="font-mono text-[12px] font-black text-foreground/70">{req.units}</p>
                </td>
                <td className="px-4 py-3"><UrgencyBadge u={req.urgency} /></td>
                <td className="px-4 py-3">
                  <p className="font-sans text-[9.5px] text-foreground/55 truncate max-w-[140px]">
                    {req.isExternal ? req.fromHospital : req.ward}
                  </p>
                  {req.isExternal && <p className="font-sans text-[8px] text-foreground/30">External</p>}
                </td>
                <td className="px-4 py-3"><ReqStatusBadge s={req.status} /></td>
                <td className="px-4 py-3">
                  <p className="font-sans text-[9px] text-foreground/35">{timeSince(req.requestedAt)}</p>
                </td>
                <td className="px-4 py-3">
                  <motion.div whileHover={SPRING_HOVER}
                    className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[9px] font-bold w-fit"
                    style={{ background:"oklch(0.72 0.20 35 / 0.1)", color:"oklch(0.72 0.20 35)" }}>
                    View <PiArrowUpRight size={10} />
                  </motion.div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Donors Panel ─────────────────────────────────────────────────────────────

function DonorsPanel({ donors }: { donors: Donor[] }) {
  const [search, setSearch] = useState("");
  const [btFilter, setBtFilter] = useState<BloodType | "">("");
  const [statusFilter, setStatusFilter] = useState<DonorStatus | "">("");

  const filtered = useMemo(() => {
    let list = donors;
    if (search) { const q = search.toLowerCase(); list = list.filter(d => d.name.toLowerCase().includes(q) || d.phone.includes(q)); }
    if (btFilter) list = list.filter(d => d.bloodType === btFilter);
    if (statusFilter) list = list.filter(d => d.status === statusFilter);
    return list;
  }, [donors, search, btFilter, statusFilter]);

  const bloodTypes: BloodType[] = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-foreground/[0.03] px-3 py-2">
          <PiMagnifyingGlass size={13} className="text-foreground/35" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search donor…"
            className="bg-transparent font-sans text-sm text-foreground placeholder:text-foreground/30 focus:outline-none w-44" />
          {search && <button onClick={() => setSearch("")}><PiX size={11} className="text-foreground/30" /></button>}
        </div>
        <select value={btFilter} onChange={e => setBtFilter(e.target.value as BloodType | "")}
          className="rounded-2xl border border-border/60 bg-[var(--popover)] px-3 py-2 font-mono text-[11px] text-foreground/70 focus:outline-none cursor-pointer">
          <option value="">All Types</option>
          {bloodTypes.map(b => <option key={b}>{b}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as DonorStatus | "")}
          className="rounded-2xl border border-border/60 bg-[var(--popover)] px-3 py-2 font-sans text-[11px] text-foreground/70 focus:outline-none cursor-pointer">
          <option value="">All Statuses</option>
          <option value="eligible">Eligible</option>
          <option value="cooldown">Cooldown</option>
          <option value="deferred">Deferred</option>
        </select>
        <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
          className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110 ml-auto"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiPlus size={13} /> Register Donor
        </motion.button>
      </div>

      <div className="rounded-2xl border border-border/60 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border/40 bg-foreground/[0.02]">
              {["Donor","Blood Type","Age","Contact","Location","Last Donation","Total","Status"].map(h => (
                <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.16em] text-foreground/35">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/25">
            {filtered.map(d => (
              <motion.tr key={d.id} whileHover={{ backgroundColor:"oklch(0.72 0.20 35 / 0.03)" }} className="transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center font-sans text-[10px] font-black text-white shrink-0"
                      style={{ background:"oklch(0.62 0.22 22 / 0.7)" }}>
                      {d.name.split(" ").map(n => n[0]).join("").slice(0,2)}
                    </div>
                    <div>
                      <p className="font-sans text-[10.5px] font-bold text-foreground">{d.name}</p>
                      {d.deferralReason && <p className="font-sans text-[8px] text-foreground/35 italic">{d.deferralReason}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <HIcon src={BLOOD_ICON[d.bloodType]} size={13} className="text-foreground/55" />
                    <span className="font-mono text-[11px] font-black" style={{ color:"oklch(0.62 0.22 22)" }}>{d.bloodType}</span>
                  </div>
                </td>
                <td className="px-4 py-3"><p className="font-mono text-[10px] text-foreground/55">{d.age}y</p></td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1 text-foreground/45">
                    <PiPhone size={10} />
                    <p className="font-sans text-[9.5px]">{d.phone}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1 text-foreground/35">
                    <PiMapPin size={10} />
                    <p className="font-sans text-[9px]">{d.location}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <p className="font-sans text-[9.5px] text-foreground/55">{d.lastDonation ?? "—"}</p>
                  {d.nextEligible && d.status !== "eligible" && (
                    <p className="font-sans text-[8px] text-foreground/30">Next: {d.nextEligible}</p>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <p className="font-mono text-[12px] font-black" style={{ color:"oklch(0.62 0.22 22)" }}>{d.totalDonations}</p>
                    <p className="font-sans text-[8.5px] text-foreground/30">times</p>
                  </div>
                </td>
                <td className="px-4 py-3"><DonorStatusBadge s={d.status} /></td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Drives Panel ─────────────────────────────────────────────────────────────

function DrivesPanel({ drives }: { drives: BloodDrive[] }) {
  const STATUS_COL: Record<DriveStatus, string> = {
    upcoming:"oklch(0.60 0.10 250)", active:"oklch(0.65 0.22 145)",
    completed:"oklch(0.55 0.10 200)", cancelled:"oklch(0.55 0.10 20)",
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">{drives.length} drives</p>
        <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
          className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiCalendarPlus size={13} /> Schedule Drive
        </motion.button>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {drives.map(drive => {
          const pct = drive.targetUnits > 0 ? Math.min(100, (drive.collected / drive.targetUnits) * 100) : 0;
          const col = STATUS_COL[drive.status];
          return (
            <motion.div key={drive.id} whileHover={{ y:-2, boxShadow:"0 8px 24px oklch(0 0 0 / 0.1)" }}
              transition={SPRING_HOVER}
              className="rounded-2xl border border-border/60 p-4 bg-card">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-sans text-sm font-bold text-foreground">{drive.name}</p>
                    {drive.status === "active" && (
                      <motion.span animate={{ opacity:[1,0.5,1] }} transition={{ duration:1.5, repeat:Infinity }}
                        className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background:"oklch(0.65 0.22 145)" }} />
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-foreground/40">
                    <span className="flex items-center gap-1 font-sans text-[9.5px]"><PiMapPin size={10}/>{drive.location}</span>
                    <span className="flex items-center gap-1 font-sans text-[9.5px]"><PiClock size={10}/>{drive.date} · {drive.time}</span>
                    <span className="font-sans text-[9.5px]">by {drive.organizer}</span>
                  </div>
                </div>
                <span className="rounded-full px-2.5 py-1 font-sans text-[8.5px] font-bold capitalize shrink-0"
                  style={{ background:`${col}18`, color:col, border:`1px solid ${col}28` }}>{drive.status}</span>
              </div>

              <div className="flex items-center gap-4 mb-3">
                <div>
                  <p className="font-mono text-2xl font-black" style={{ color: drive.status === "completed" ? "oklch(0.65 0.22 145)" : "oklch(0.62 0.22 22)" }}>
                    {drive.collected}
                  </p>
                  <p className="font-sans text-[8.5px] text-foreground/35">units collected</p>
                </div>
                <PiArrowRight size={12} className="text-foreground/20" />
                <div>
                  <p className="font-mono text-2xl font-black text-foreground/40">{drive.targetUnits}</p>
                  <p className="font-sans text-[8.5px] text-foreground/35">target</p>
                </div>
                {drive.donors > 0 && (
                  <>
                    <div className="w-px h-8 bg-border/40 mx-2" />
                    <div>
                      <p className="font-mono text-2xl font-black text-foreground/60">{drive.donors}</p>
                      <p className="font-sans text-[8.5px] text-foreground/35">donors</p>
                    </div>
                  </>
                )}
                {drive.status === "upcoming" && (
                  <div className="ml-auto">
                    <p className="font-sans text-[9px] text-foreground/35">Starts in</p>
                    <p className="font-sans text-[11px] font-bold" style={{ color:col }}>
                      {daysUntil(drive.date)} days
                    </p>
                  </div>
                )}
              </div>

              {(drive.status === "active" || drive.status === "completed") && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-sans text-[8.5px] text-foreground/35">Progress</p>
                    <p className="font-mono text-[8.5px] font-bold text-foreground/50">{pct.toFixed(0)}%</p>
                  </div>
                  <div className="h-2 rounded-full bg-foreground/8 overflow-hidden">
                    <motion.div className="h-full rounded-full"
                      initial={{ width:0 }} animate={{ width:`${pct}%` }}
                      transition={{ duration:1.0, ease:"easeOut", delay:0.2 }}
                      style={{ background: pct >= 100 ? "oklch(0.65 0.22 145)" : "oklch(0.62 0.22 22)" }} />
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Stats Panel ──────────────────────────────────────────────────────────────

function StatsPanel({ inventory, requests, donors, drives }: {
  inventory: BloodInventory[]; requests: BloodRequest[];
  donors: Donor[]; drives: BloodDrive[];
}) {
  const totalUnits    = inventory.reduce((s, i) => s + i.available, 0);
  const totalReserved = inventory.reduce((s, i) => s + i.reserved, 0);
  const totalExpiring = inventory.reduce((s, i) => s + i.expiringSoon, 0);
  const critical      = inventory.filter(i => i.available / i.maxCapacity < 0.15);
  const eligibleDonors = donors.filter(d => d.status === "eligible").length;

  const bloodByType = inventory.map(i => ({
    type: i.type,
    pct: (i.available / i.maxCapacity) * 100,
    color: stockColor(i),
    units: i.available,
  })).sort((a, b) => b.pct - a.pct);

  return (
    <div className="grid grid-cols-4 gap-4">
      {/* Total inventory */}
      <div className="col-span-1 rounded-2xl border border-border/60 p-5">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-3">Total Units</p>
        <p className="font-mono text-4xl font-black" style={{ color:"oklch(0.62 0.22 22)" }}>{totalUnits}</p>
        <p className="font-sans text-[9px] text-foreground/35 mt-1">{totalReserved} reserved · {totalExpiring} expiring</p>
        <div className="mt-3 h-px bg-border/40" />
        <p className="font-sans text-[9px] text-foreground/35 mt-3">{eligibleDonors} eligible donors</p>
      </div>

      {/* Blood type breakdown bar chart */}
      <div className="col-span-2 rounded-2xl border border-border/60 p-5">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-4">Inventory by Blood Type</p>
        <div className="flex flex-col gap-2.5">
          {bloodByType.map(b => (
            <div key={b.type} className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 w-14 shrink-0">
                <HIcon src={BLOOD_ICON[b.type]} size={12} className="text-foreground/50" />
                <span className="font-mono text-[10px] font-black text-foreground/70">{b.type}</span>
              </div>
              <div className="flex-1 h-2 rounded-full bg-foreground/8 overflow-hidden">
                <motion.div className="h-full rounded-full" initial={{ width:0 }}
                  animate={{ width:`${b.pct}%` }} transition={{ duration:0.8, ease:"easeOut", delay: 0.05 * bloodByType.indexOf(b) }}
                  style={{ background: b.color }} />
              </div>
              <span className="font-mono text-[10px] font-bold w-6 text-right shrink-0" style={{ color:b.color }}>{b.units}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Critical stock */}
      <div className="col-span-1 rounded-2xl border p-5"
        style={{ borderColor: critical.length > 0 ? "oklch(0.62 0.22 22 / 0.3)" : "oklch(0.5 0 0 / 0.12)",
                 background:  critical.length > 0 ? "oklch(0.62 0.22 22 / 0.04)" : undefined }}>
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] mb-3"
          style={{ color: critical.length > 0 ? "oklch(0.62 0.22 22)" : "oklch(0.5 0 0 / 0.4)" }}>
          {critical.length > 0 ? "⚠ Critical Stock" : "Stock Status"}
        </p>
        {critical.length === 0 ? (
          <div className="flex flex-col items-center gap-1.5 py-4 text-foreground/30">
            <PiHeartbeat size={24} />
            <p className="font-sans text-[10px]">All types adequate</p>
          </div>
        ) : critical.map(inv => (
          <div key={inv.type} className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5">
              <HIcon src={BLOOD_ICON[inv.type]} size={13} className="text-foreground/55" />
              <span className="font-mono text-[11px] font-black" style={{ color:"oklch(0.62 0.22 22)" }}>{inv.type}</span>
            </div>
            <div className="text-right">
              <p className="font-mono text-[13px] font-black" style={{ color:"oklch(0.62 0.22 22)" }}>{inv.available}</p>
              <p className="font-sans text-[7.5px] text-foreground/30">of {inv.maxCapacity}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Request stats */}
      <div className="col-span-2 rounded-2xl border border-border/60 p-5">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-4">Requests — Today</p>
        <div className="grid grid-cols-3 gap-4">
          {([
            { label:"Total",    value:requests.length, color:"oklch(0.6 0 0 / 0.7)" },
            { label:"Pending",  value:requests.filter(r => r.status === "pending").length, color:"oklch(0.55 0.10 250)" },
            { label:"External", value:requests.filter(r => r.isExternal).length, color:"oklch(0.60 0.16 200)" },
            { label:"Emergency",value:requests.filter(r => r.urgency === "Emergency").length, color:"oklch(0.62 0.22 22)" },
            { label:"Dispatched",value:requests.filter(r => r.status === "dispatched").length, color:"oklch(0.65 0.22 145)" },
            { label:"Rejected", value:requests.filter(r => r.status === "rejected").length, color:"oklch(0.55 0.15 10)" },
          ]).map(s => (
            <div key={s.label}>
              <p className="font-mono text-2xl font-black" style={{ color:s.color }}>{s.value}</p>
              <p className="font-sans text-[8.5px] text-foreground/35">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Drive stats */}
      <div className="col-span-2 rounded-2xl border border-border/60 p-5">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-4">Donation Drives</p>
        <div className="grid grid-cols-4 gap-4">
          {([
            { label:"Total Drives", value:drives.length, color:"oklch(0.6 0 0 / 0.7)" },
            { label:"Active",   value:drives.filter(d => d.status === "active").length,    color:"oklch(0.65 0.22 145)" },
            { label:"Upcoming", value:drives.filter(d => d.status === "upcoming").length,  color:"oklch(0.55 0.10 250)" },
            { label:"Collected", value:drives.reduce((s, d) => s + d.collected, 0),        color:"oklch(0.62 0.22 22)" },
          ]).map(s => (
            <div key={s.label}>
              <p className="font-mono text-2xl font-black" style={{ color:s.color }}>{s.value}</p>
              <p className="font-sans text-[8.5px] text-foreground/35">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Cross Match Panel ────────────────────────────────────────────────────────

const XM_RESULT_META: Record<CrossMatchResult, { label: string; color: string; icon: React.ReactNode }> = {
  compatible:         { label:"Compatible",          color:"oklch(0.65 0.22 145)", icon:<PiCheckCircle size={11}/> },
  incompatible:       { label:"Incompatible",        color:"oklch(0.62 0.22 22)",  icon:<PiProhibit size={11}/> },
  "weakly-compatible":{ label:"Weakly Compatible",   color:"oklch(0.70 0.18 50)",  icon:<PiWarning size={11}/> },
  pending:            { label:"Pending",             color:"oklch(0.55 0.10 250)", icon:<PiClock size={11}/> },
  "in-progress":      { label:"In Progress",         color:"oklch(0.65 0.18 80)",  icon:<PiSpinnerGap size={11}/> },
};

function CrossMatchBadge({ r }: { r: CrossMatchResult }) {
  const m = XM_RESULT_META[r];
  return (
    <span className="flex items-center gap-1 rounded-full px-2.5 py-0.5 font-sans text-[8px] font-bold"
      style={{ background:`${m.color}18`, color:m.color, border:`1px solid ${m.color}28` }}>
      {m.icon}{m.label}
    </span>
  );
}

function CrossMatchPanel({ crossmatches }: { crossmatches: CrossMatch[] }) {
  const [selected, setSelected] = useState<CrossMatch | null>(null);
  const [filter, setFilter] = useState<CrossMatchResult | "">("");

  const filtered = filter ? crossmatches.filter(x => x.result === filter) : crossmatches;

  return (
    <div className="flex flex-col gap-4">
      {/* Filter bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">
          {crossmatches.length} cross-match records
        </p>
        <div className="ml-auto flex items-center gap-1.5">
          {(Object.keys(XM_RESULT_META) as CrossMatchResult[]).map(r => {
            const m = XM_RESULT_META[r];
            return (
              <button key={r} onClick={() => setFilter(v => v === r ? "" : r)}
                className="flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[9px] font-bold border transition-colors"
                style={{
                  background:  filter === r ? `${m.color}18` : "transparent",
                  borderColor: filter === r ? `${m.color}40` : "oklch(0.5 0 0 / 0.12)",
                  color:       filter === r ? m.color : "oklch(0.5 0 0 / 0.5)",
                }}>
                {m.icon}{m.label}
              </button>
            );
          })}
          <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
            className="flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-bold ml-2 transition-all hover:brightness-110"
            style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
            <PiPlus size={12} /> New Cross Match
          </motion.button>
        </div>
      </div>

      {/* Incompatible alert */}
      {crossmatches.some(x => x.result === "incompatible" || x.result === "weakly-compatible") && (
        <div className="rounded-2xl border p-3.5 flex items-start gap-3"
          style={{ background:"oklch(0.62 0.22 22 / 0.07)", borderColor:"oklch(0.62 0.22 22 / 0.3)" }}>
          <PiWarning size={15} style={{ color:"oklch(0.62 0.22 22)" }} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-sans text-[10.5px] font-bold" style={{ color:"oklch(0.62 0.22 22)" }}>
              Incompatible / Weakly Compatible results detected
            </p>
            <p className="font-sans text-[9.5px] text-foreground/50 mt-0.5">
              {crossmatches.filter(x => x.result === "incompatible").map(x => `${x.patientName} — ${x.unitId}`).join(" · ")}
            </p>
          </div>
        </div>
      )}

      {/* Main table */}
      <div className="rounded-2xl border border-border/60 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border/40 bg-foreground/[0.02]">
              {["Unit ID","Patient","Blood Type","Method","ABO/Rh","Antibody Screen","Result","Performed By","Time",""].map(h => (
                <th key={h} className="px-3 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/25">
            {filtered.map(xm => (
              <motion.tr key={xm.id} onClick={() => setSelected(xm === selected ? null : xm)}
                whileHover={{ backgroundColor:"oklch(0.72 0.20 35 / 0.03)" }}
                className="cursor-pointer transition-colors group">
                <td className="px-3 py-3">
                  <p className="font-mono text-[9px] font-bold text-foreground/55">{xm.unitId}</p>
                </td>
                <td className="px-3 py-3">
                  <p className="font-sans text-[10.5px] font-bold text-foreground">{xm.patientName}</p>
                  <p className="font-mono text-[8.5px] text-foreground/35">{xm.mrn} · {xm.ward}</p>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-1.5">
                    <HIcon src={BLOOD_ICON[xm.bloodType]} size={13} className="text-foreground/55" />
                    <span className="font-mono text-[11px] font-black" style={{ color:"oklch(0.62 0.22 22)" }}>{xm.bloodType}</span>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <span className="font-sans text-[9px] text-foreground/55">{xm.method}</span>
                </td>
                <td className="px-3 py-3">
                  <p className="font-sans text-[9.5px] font-semibold text-foreground/65">{xm.aborhD ?? "—"}</p>
                </td>
                <td className="px-3 py-3">
                  {xm.antibodyScreen ? (
                    <span className="font-sans text-[9px] font-bold rounded-full px-2 py-0.5"
                      style={{
                        background: xm.antibodyScreen === "Negative" ? "oklch(0.65 0.22 145 / 0.12)" : "oklch(0.62 0.22 22 / 0.12)",
                        color:      xm.antibodyScreen === "Negative" ? "oklch(0.65 0.22 145)"          : "oklch(0.62 0.22 22)",
                      }}>
                      {xm.antibodyScreen === "Negative" ? "Negative" : "⚠ Positive"}
                    </span>
                  ) : <span className="text-foreground/25 text-[9px]">—</span>}
                </td>
                <td className="px-3 py-3"><CrossMatchBadge r={xm.result} /></td>
                <td className="px-3 py-3">
                  <p className="font-sans text-[9.5px] text-foreground/55">{xm.performedBy ?? "—"}</p>
                </td>
                <td className="px-3 py-3">
                  <p className="font-sans text-[9px] text-foreground/35">{timeSince(xm.orderedAt)}</p>
                  {xm.completedAt && <p className="font-sans text-[8px] text-foreground/25">Done {timeSince(xm.completedAt)}</p>}
                </td>
                <td className="px-3 py-3">
                  <motion.div whileHover={SPRING_HOVER}
                    className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <PiArrowUpRight size={13} className="text-foreground/40" />
                  </motion.div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Expanded remarks panel */}
      <AnimatePresence>
        {selected && selected.remarks && (
          <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }}
            exit={{ opacity:0, height:0 }} transition={{ duration:0.25 }}
            className="rounded-2xl border overflow-hidden"
            style={{
              borderColor: selected.result === "incompatible" ? "oklch(0.62 0.22 22 / 0.35)"
                : selected.result === "weakly-compatible"      ? "oklch(0.70 0.18 50 / 0.35)"
                : "oklch(0.65 0.22 145 / 0.35)",
              background:  selected.result === "incompatible" ? "oklch(0.62 0.22 22 / 0.06)"
                : selected.result === "weakly-compatible"      ? "oklch(0.70 0.18 50 / 0.06)"
                : "oklch(0.65 0.22 145 / 0.04)",
            }}>
            <div className="px-5 py-4">
              <div className="flex items-center gap-2 mb-2">
                <HIcon src={BLOOD_ICON[selected.bloodType]} size={14} className="text-foreground/60" />
                <p className="font-sans text-[10.5px] font-bold text-foreground">{selected.patientName} — Unit {selected.unitId}</p>
                <CrossMatchBadge r={selected.result} />
              </div>
              <p className="font-sans text-[11px] text-foreground/70 leading-relaxed">{selected.remarks}</p>
              <div className="mt-3 flex items-center gap-4 text-foreground/35 text-[9px] font-sans border-t border-border/30 pt-2">
                <span>Performed by <span className="font-bold text-foreground/55">{selected.performedBy}</span></span>
                <span>Method: <span className="font-bold text-foreground/55">{selected.method}</span></span>
                {selected.completedAt && <span>Completed: <span className="font-bold text-foreground/55">{selected.completedAt}</span></span>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Transfusion Records Panel ────────────────────────────────────────────────

const TX_STATUS_META: Record<TxStatus, { label:string; color:string }> = {
  scheduled:   { label:"Scheduled",   color:"oklch(0.55 0.10 250)" },
  "in-progress":{ label:"In Progress",color:"oklch(0.65 0.18 80)"  },
  completed:   { label:"Completed",   color:"oklch(0.65 0.22 145)" },
  reaction:    { label:"Reaction",    color:"oklch(0.62 0.22 22)"  },
  stopped:     { label:"Stopped",     color:"oklch(0.55 0.15 10)"  },
};

const REACTION_COLOR: Record<TxReaction, string> = {
  None:"oklch(0.65 0.22 145)", Febrile:"oklch(0.70 0.18 50)",
  Allergic:"oklch(0.70 0.18 50)", Minor:"oklch(0.70 0.18 70)",
  Haemolytic:"oklch(0.62 0.22 22)", TRALI:"oklch(0.62 0.22 22)",
  TACO:"oklch(0.62 0.22 22)",
};

function TxStatusBadge({ s }: { s: TxStatus }) {
  const m = TX_STATUS_META[s];
  return (
    <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold"
      style={{ background:`${m.color}18`, color:m.color, border:`1px solid ${m.color}28` }}>{m.label}</span>
  );
}

function VitalRow({ v }: { v: VitalReading }) {
  return (
    <div className="flex items-center gap-4 px-3 py-2 rounded-xl border border-border/30 bg-foreground/[0.02]">
      <p className="font-mono text-[9px] font-black text-foreground/50 w-12 shrink-0">{v.time}</p>
      <div className="flex items-center gap-1"><span className="font-sans text-[8.5px] text-foreground/35">BP</span><span className="font-mono text-[9.5px] font-bold text-foreground/70">{v.bp}</span></div>
      <div className="flex items-center gap-1"><span className="font-sans text-[8.5px] text-foreground/35">HR</span><span className="font-mono text-[9.5px] font-bold text-foreground/70">{v.hr}</span></div>
      <div className="flex items-center gap-1"><span className="font-sans text-[8.5px] text-foreground/35">T°</span><span className="font-mono text-[9.5px] font-bold text-foreground/70">{v.temp}</span></div>
      <div className="flex items-center gap-1"><span className="font-sans text-[8.5px] text-foreground/35">SpO₂</span><span className="font-mono text-[9.5px] font-bold text-foreground/70">{v.spo2}%</span></div>
    </div>
  );
}

function TransfusionDetailCard({ tx }: { tx: TransfusionRecord }) {
  const [expanded, setExpanded] = useState(false);
  const reactionColor = REACTION_COLOR[tx.reaction];
  const hasSeriousReaction = ["Haemolytic","TRALI","TACO"].includes(tx.reaction);

  return (
    <motion.div layout className="rounded-2xl border border-border/60 overflow-hidden bg-card">
      {/* Serious reaction stripe */}
      {hasSeriousReaction && <div className="h-0.5" style={{ background:"oklch(0.62 0.22 22)" }} />}

      <div className="p-4">
        {/* Header row */}
        <div className="flex items-start gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
              <p className="font-sans text-sm font-bold text-foreground">{tx.patientName}</p>
              <span className="font-mono text-[8.5px] text-foreground/40">{tx.mrn}</span>
              <div className="flex items-center gap-1.5">
                <HIcon src={BLOOD_ICON[tx.bloodType]} size={13} className="text-foreground/55" />
                <span className="font-mono text-[11px] font-black" style={{ color:"oklch(0.62 0.22 22)" }}>{tx.bloodType}</span>
              </div>
            </div>
            <p className="font-sans text-[9.5px] text-foreground/45">{tx.ward} · {tx.room} · {tx.indication}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <TxStatusBadge s={tx.status} />
            {tx.reaction !== "None" && (
              <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold"
                style={{ background:`${reactionColor}18`, color:reactionColor, border:`1px solid ${reactionColor}28` }}>
                {tx.reaction}
              </span>
            )}
          </div>
        </div>

        {/* Metrics row */}
        <div className="grid grid-cols-5 gap-2 mb-3">
          {[
            { label:"Unit ID",    value:tx.unitId, mono:true },
            { label:"Volume",     value:`${tx.volumeMl} mL`, mono:true },
            { label:"Hb Pre",     value:tx.hbPre  ? `${tx.hbPre} g/dL` : "—", mono:true, accent: tx.hbPre && tx.hbPre < 8 ? "oklch(0.62 0.22 22)" : undefined },
            { label:"Hb Post",    value:tx.hbPost ? `${tx.hbPost} g/dL` : "—", mono:true, accent:"oklch(0.65 0.22 145)" },
            { label:"Ordered by", value:tx.orderedBy.replace("Dr. ","Dr."), mono:false },
          ].map(m => (
            <div key={m.label} className="rounded-xl bg-foreground/[0.03] border border-border/40 px-2.5 py-2">
              <p className="font-sans text-[7.5px] uppercase tracking-wide text-foreground/30 mb-0.5">{m.label}</p>
              <p className={m.mono ? "font-mono text-[10px] font-bold" : "font-sans text-[10px] font-semibold"}
                style={{ color: m.accent ?? "var(--foreground)", opacity: m.accent ? 1 : 0.7 }}>
                {m.value}
              </p>
            </div>
          ))}
        </div>

        {/* Reaction note */}
        {tx.reactionNote && (
          <div className="rounded-xl border px-3 py-2 mb-3"
            style={{ background:`${reactionColor}08`, borderColor:`${reactionColor}30` }}>
            <p className="font-sans text-[9.5px] font-bold mb-0.5" style={{ color:reactionColor }}>
              Reaction Note
            </p>
            <p className="font-sans text-[10px] text-foreground/65 leading-relaxed">{tx.reactionNote}</p>
          </div>
        )}

        {/* Time + vitals expand */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-[9px] text-foreground/35 font-sans">
            <span>Started: <span className="font-bold text-foreground/50">{tx.startedAt}</span></span>
            {tx.completedAt && <span>Ended: <span className="font-bold text-foreground/50">{tx.completedAt}</span></span>}
            <span>By: <span className="font-bold text-foreground/50">{tx.transfusedBy}</span></span>
            {tx.crossMatchId && <span>XM: <span className="font-bold text-foreground/50">{tx.crossMatchId}</span></span>}
          </div>
          {tx.vitals.length > 0 && (
            <button onClick={() => setExpanded(v => !v)}
              className="flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-[9.5px] font-bold border border-border/50 text-foreground/50 hover:text-foreground transition-colors">
              <PiChartLine size={11} />
              {expanded ? "Hide" : "Show"} Vitals ({tx.vitals.length})
            </button>
          )}
        </div>

        {/* Vitals accordion */}
        <AnimatePresence>
          {expanded && tx.vitals.length > 0 && (
            <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }}
              exit={{ opacity:0, height:0 }} transition={{ duration:0.2 }}
              className="overflow-hidden">
              <div className="mt-3 pt-3 border-t border-border/40">
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/35 mb-2">
                  Vital Signs During Transfusion
                </p>
                <div className="flex flex-col gap-1.5">
                  {tx.vitals.map((v, i) => <VitalRow key={i} v={v} />)}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function TransfusionPanel({ transfusions }: { transfusions: TransfusionRecord[] }) {
  const [filter, setFilter] = useState<TxStatus | "">("");
  const [reactionFilter, setReactionFilter] = useState(false);

  const filtered = useMemo(() => {
    let list = transfusions;
    if (filter) list = list.filter(t => t.status === filter);
    if (reactionFilter) list = list.filter(t => t.reaction !== "None");
    return list;
  }, [transfusions, filter, reactionFilter]);

  const hasReactions = transfusions.some(t => t.reaction !== "None");
  const inProgress   = transfusions.filter(t => t.status === "in-progress");

  return (
    <div className="flex flex-col gap-4">
      {/* Alert: active transfusions */}
      {inProgress.length > 0 && (
        <div className="rounded-2xl border px-4 py-3 flex items-center gap-3"
          style={{ background:"oklch(0.65 0.18 80 / 0.07)", borderColor:"oklch(0.65 0.18 80 / 0.3)" }}>
          <motion.div animate={{ opacity:[1,0.4,1] }} transition={{ duration:1.5, repeat:Infinity }}
            className="w-2 h-2 rounded-full shrink-0" style={{ background:"oklch(0.65 0.18 80)" }} />
          <p className="font-sans text-sm font-bold" style={{ color:"oklch(0.65 0.18 80)" }}>
            {inProgress.length} transfusion{inProgress.length > 1 ? "s" : ""} in progress —{" "}
            {inProgress.map(t => t.patientName).join(", ")}
          </p>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        {(Object.keys(TX_STATUS_META) as TxStatus[]).map(s => {
          const m = TX_STATUS_META[s];
          return (
            <button key={s} onClick={() => setFilter(v => v === s ? "" : s)}
              className="rounded-full px-3 py-1.5 font-sans text-[9.5px] font-bold border transition-colors"
              style={{
                background:  filter === s ? `${m.color}18` : "transparent",
                borderColor: filter === s ? `${m.color}40` : "oklch(0.5 0 0 / 0.12)",
                color:       filter === s ? m.color : "oklch(0.5 0 0 / 0.5)",
              }}>{m.label}</button>
          );
        })}
        {hasReactions && (
          <button onClick={() => setReactionFilter(v => !v)}
            className="rounded-full px-3 py-1.5 font-sans text-[9.5px] font-bold border transition-colors ml-2"
            style={{
              background:  reactionFilter ? "oklch(0.62 0.22 22 / 0.15)" : "transparent",
              borderColor: reactionFilter ? "oklch(0.62 0.22 22 / 0.4)"  : "oklch(0.5 0 0 / 0.12)",
              color:       reactionFilter ? "oklch(0.62 0.22 22)"         : "oklch(0.5 0 0 / 0.5)",
            }}>⚠ Reactions Only</button>
        )}
        <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
          className="flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-bold ml-auto transition-all hover:brightness-110"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiPlus size={12} /> Record Transfusion
        </motion.button>
      </div>

      <div className="flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border/40 py-16 text-foreground/25">
            <PiClipboardText size={28} />
            <p className="font-sans text-sm">No transfusion records</p>
          </div>
        ) : (
          filtered.map(tx => <TransfusionDetailCard key={tx.id} tx={tx} />)
        )}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type Tab = "inventory" | "requests" | "donors" | "drives" | "crossmatch" | "transfusions" | "stats";

export default function BloodBankPage() {
  const clock = useClock();
  const [requests, setRequests] = useState<BloodRequest[]>(SEED_REQUESTS);
  const [crossmatches] = useState<CrossMatch[]>(SEED_CROSSMATCHES);
  const [transfusions] = useState<TransfusionRecord[]>(SEED_TRANSFUSIONS);
  const [tab, setTab] = useState<Tab>("inventory");
  const [search, setSearch] = useState("");
  const [selectedReq, setSelectedReq] = useState<BloodRequest | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedBT, setSelectedBT] = useState<BloodType | null>(null);

  const kpi = useMemo(() => ({
    total:     BLOOD_INVENTORY.reduce((s, i) => s + i.available, 0),
    critical:  BLOOD_INVENTORY.filter(i => i.available / i.maxCapacity < 0.15).length,
    expiring:  BLOOD_INVENTORY.reduce((s, i) => s + i.expiringSoon, 0),
    pending:   requests.filter(r => r.status === "pending").length,
    external:  requests.filter(r => r.isExternal && r.status === "pending").length,
    donors:    SEED_DONORS.filter(d => d.status === "eligible").length,
    todayReq:  requests.length,
  }), [requests]);

  function handleAdvance(id: string, next: RequestStatus) {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status:next } : r));
  }

  function openReq(r: BloodRequest) { setSelectedReq(r); setDrawerOpen(true); }

  const TABS: { id: Tab; label: string; icon: React.ReactNode; alert?: number }[] = [
    { id:"inventory",    label:"Blood Stock",   icon:<HIcon src={hi("blood","blood_bag")} size={13} /> },
    { id:"requests",     label:"Requests",      icon:<PiTray size={13} />, alert: kpi.pending },
    { id:"crossmatch",   label:"Cross Match",   icon:<PiTestTube size={13} />, alert: crossmatches.filter(x => x.result === "incompatible").length },
    { id:"transfusions", label:"Transfusions",  icon:<PiDropHalfBottom size={13} />, alert: transfusions.filter(t => t.reaction !== "None").length },
    { id:"donors",       label:"Donors",        icon:<PiUser size={13} /> },
    { id:"drives",       label:"Drives",        icon:<PiHeartbeat size={13} /> },
    { id:"stats",        label:"Analytics",     icon:<PiChartBar size={13} /> },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-6 pt-5 pb-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Diagnostics › Blood Bank
          </p>
          <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
            Blood Bank Management
          </h1>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-US", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
            className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold hover:bg-muted transition-colors">
            <PiArrowsClockwise size={13} /> Refresh
          </motion.button>
          <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold hover:brightness-110 transition-all"
            style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
            <PiPlus size={14} /> New Request
          </motion.button>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="flex gap-2.5 px-6 pb-4 overflow-x-auto">
        <KpiChip label="Total Units"    value={kpi.total}    sub="in stock" />
        <KpiChip label="Critical Types" value={kpi.critical} sub="below 15% capacity" accent="oklch(0.62 0.22 22)" />
        <KpiChip label="Expiring Soon"  value={kpi.expiring} sub="within 7 days"      accent="oklch(0.70 0.18 50)" />
        <KpiChip label="Pending Req"    value={kpi.pending}  sub="awaiting approval"  accent="oklch(0.55 0.10 250)" />
        <KpiChip label="External Req"   value={kpi.external} sub="other hospitals"    accent="oklch(0.60 0.16 200)" />
        <KpiChip label="Active Donors"  value={kpi.donors}   sub="eligible today"     accent="oklch(0.65 0.22 145)" />
        <KpiChip label="Today's Req"    value={kpi.todayReq} sub="total requests"     accent="oklch(0.72 0.20 35)" />
      </div>

      {/* ── Alert banner ── */}
      {(kpi.critical > 0 || kpi.external > 0) && (
        <div className="mx-6 mb-4 flex items-center gap-3 rounded-2xl px-4 py-2.5"
          style={{ background:"oklch(0.62 0.22 22 / 0.08)", border:"1px solid oklch(0.62 0.22 22 / 0.25)" }}>
          <PiWarning size={15} style={{ color:"oklch(0.62 0.22 22)" }} />
          <p className="font-sans text-sm font-bold" style={{ color:"oklch(0.62 0.22 22)" }}>
            {kpi.critical > 0 && `${kpi.critical} blood type${kpi.critical > 1 ? "s" : ""} critically low`}
            {kpi.critical > 0 && kpi.external > 0 && " · "}
            {kpi.external > 0 && `${kpi.external} external request${kpi.external > 1 ? "s" : ""} pending`}
          </p>
          <button onClick={() => setTab("requests")}
            className="ml-auto font-sans text-[10px] font-bold underline" style={{ color:"oklch(0.62 0.22 22)" }}>
            View Requests
          </button>
        </div>
      )}

      {/* ── Search + Tabs ── */}
      <div className="flex items-center gap-3 px-6 pb-4 flex-wrap">
        <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-foreground/[0.03] px-4 py-2">
          <PiMagnifyingGlass size={14} className="text-foreground/35 shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…"
            className="w-44 bg-transparent font-sans text-sm text-foreground placeholder:text-foreground/30 focus:outline-none" />
          {search && <button onClick={() => setSearch("")}><PiX size={12} className="text-foreground/30" /></button>}
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          {TABS.map(t => (
            <motion.button key={t.id} whileHover={SPRING_HOVER} whileTap={{ scale:0.97 }}
              onClick={() => setTab(t.id)}
              className="relative flex items-center gap-1.5 rounded-full px-4 py-1.5 font-sans text-xs font-bold transition-colors"
              style={{
                background: tab === t.id ? "oklch(0.72 0.20 35)" : "transparent",
                color:       tab === t.id ? "oklch(0.99 0 0)"     : "oklch(0.5 0 0 / 0.6)",
                border:      tab !== t.id ? "1px solid oklch(0.5 0 0 / 0.15)" : "1px solid transparent",
              }}>
              {t.icon}{t.label}
              {t.alert != null && t.alert > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center font-mono text-[8px] font-black text-white"
                  style={{ background:"oklch(0.62 0.22 22)" }}>{t.alert}</span>
              )}
            </motion.button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 px-6 pb-8">
        <AnimatePresence mode="wait">

          {/* ── Inventory ── */}
          {tab === "inventory" && (
            <motion.div key="inventory" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <div className="grid grid-cols-4 gap-4 mb-6">
                {BLOOD_INVENTORY.map(inv => (
                  <BloodBag key={inv.type} inv={inv} onClick={() => { setSelectedBT(inv.type); setTab("requests"); }} />
                ))}
              </div>

              {/* Expiring soon table */}
              {BLOOD_INVENTORY.some(i => i.expiringSoon > 0) && (
                <div className="rounded-2xl border border-border/60 overflow-hidden">
                  <div className="flex items-center gap-2 px-5 py-3.5 border-b border-border/40 bg-foreground/[0.02]">
                    <PiWarning size={13} style={{ color:"oklch(0.70 0.18 50)" }} />
                    <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.22em]"
                      style={{ color:"oklch(0.70 0.18 50)" }}>
                      Expiring within 7 days — action required
                    </p>
                  </div>
                  <div className="p-4 flex flex-wrap gap-3">
                    {BLOOD_INVENTORY.filter(i => i.expiringSoon > 0).map(inv => (
                      <div key={inv.type} className="flex items-center gap-2 rounded-xl border border-border/50 px-3 py-2 bg-foreground/[0.02]">
                        <HIcon src={BLOOD_ICON[inv.type]} size={16} className="text-foreground/60" />
                        <p className="font-mono text-[11px] font-black" style={{ color:"oklch(0.62 0.22 22)" }}>{inv.type}</p>
                        <span className="font-mono text-[13px] font-black" style={{ color:"oklch(0.70 0.18 50)" }}>{inv.expiringSoon}</span>
                        <p className="font-sans text-[9px] text-foreground/35">units expiring</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {tab === "requests" && (
            <motion.div key="requests" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <RequestsPanel requests={requests} onSelect={openReq} />
            </motion.div>
          )}

          {tab === "crossmatch" && (
            <motion.div key="crossmatch" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <CrossMatchPanel crossmatches={crossmatches} />
            </motion.div>
          )}

          {tab === "transfusions" && (
            <motion.div key="transfusions" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <TransfusionPanel transfusions={transfusions} />
            </motion.div>
          )}

          {tab === "donors" && (
            <motion.div key="donors" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <DonorsPanel donors={SEED_DONORS} />
            </motion.div>
          )}

          {tab === "drives" && (
            <motion.div key="drives" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <DrivesPanel drives={SEED_DRIVES} />
            </motion.div>
          )}

          {tab === "stats" && (
            <motion.div key="stats" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <StatsPanel inventory={BLOOD_INVENTORY} requests={requests} donors={SEED_DONORS} drives={SEED_DRIVES} />
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* ── Request Drawer ── */}
      <RequestDrawer req={selectedReq} open={drawerOpen}
        onClose={() => setDrawerOpen(false)} onAdvance={handleAdvance} />
    </div>
  );
}
