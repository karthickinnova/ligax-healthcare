"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiMagnifyingGlass, PiX, PiPlus, PiArrowRight, PiCheck,
  PiWarning, PiCheckCircle, PiArrowsClockwise,
  PiUser, PiListBullets, PiCaretDown, PiPrinter,
  PiPackage, PiTray, PiReceipt, PiChartBar,
  PiClipboardText, PiPill, PiDropHalfBottom,
  PiArrowUp, PiArrowDown, PiMinus, PiTag,
  PiClock, PiFloppyDisk, PiSeal,
} from "react-icons/pi";
import { PANEL_SPRING, SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Health Icon helper ───────────────────────────────────────────────────────
function HIcon({ src, size = 14, className = "" }: { src: string; size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={className} style={{
      display:"inline-block", width:size, height:size, flexShrink:0,
      maskImage:`url('${src}')`, WebkitMaskImage:`url('${src}')`,
      maskSize:"contain", WebkitMaskSize:"contain",
      maskRepeat:"no-repeat", WebkitMaskRepeat:"no-repeat",
      maskPosition:"center", WebkitMaskPosition:"center",
      backgroundColor:"currentColor",
    }} />
  );
}
const hi = (f: string, n: string) => `/health-icons/filled/${f}/${n}.svg`;

// ─── Clock hook ───────────────────────────────────────────────────────────────
function useClock() {
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", second:"2-digit" })
  );
  useEffect(() => {
    const t = setInterval(() =>
      setClock(new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", second:"2-digit" })), 1000);
    return () => clearInterval(t);
  }, []);
  return clock;
}

// ─── Types ────────────────────────────────────────────────────────────────────

type RxStatus    = "received" | "verified" | "dispensing" | "ready" | "collected" | "on-hold";
type DrugForm    = "Tablet" | "Capsule" | "Syrup" | "Injection" | "Cream" | "Drops" | "Inhaler" | "Patch" | "Powder";
type DrugCategory = "Antibiotic" | "Analgesic" | "Antihypertensive" | "Antidiabetic" | "Anticoagulant" | "Cardiac" | "Respiratory" | "Neurological" | "GIT" | "Hormones" | "Other";

interface Drug {
  id: string;
  name: string;
  genericName: string;
  form: DrugForm;
  strength: string;
  category: DrugCategory;
  stock: number;
  minStock: number;
  unit: string;
  expiryDate: string;
  batchNo: string;
  pricePerUnit: number;
  supplier: string;
  location: string;
}

interface PrescribedDrug {
  drugId: string;
  name: string;
  strength: string;
  form: DrugForm;
  dose: string;
  frequency: string;
  duration: string;
  qty: number;
  dispensedQty?: number;
  interaction?: string;
  notes?: string;
}

interface Prescription {
  id: string;
  patientId: string;
  patientName: string;
  mrn: string;
  age: number;
  ward: string;
  room: string;
  prescribedBy: string;
  prescribedAt: string;
  status: RxStatus;
  drugs: PrescribedDrug[];
  notes?: string;
  assignedTo?: string;
  collectedAt?: string;
  counselingNote?: string;
  insuranceCovered?: boolean;
  totalAmount?: number;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const PHARMACISTS = ["Pharm. Anita Sinha","Pharm. Ravi Nair","Pharm. Chen Wei","Pharm. Aisha Patel"];

const DRUG_DB: Drug[] = [
  { id:"D001", name:"Metoprolol Succinate", genericName:"Metoprolol", form:"Tablet", strength:"50mg", category:"Cardiac", stock:240, minStock:50, unit:"Tab", expiryDate:"2027-03-01", batchNo:"MT2024A", pricePerUnit:4.50, supplier:"Cipla", location:"A-12" },
  { id:"D002", name:"Warfarin Sodium", genericName:"Warfarin", form:"Tablet", strength:"5mg", category:"Anticoagulant", stock:18, minStock:30, unit:"Tab", expiryDate:"2026-08-15", batchNo:"WF2024B", pricePerUnit:8.00, supplier:"Abbott", location:"A-14" },
  { id:"D003", name:"Amlodipine Besylate", genericName:"Amlodipine", form:"Tablet", strength:"5mg", category:"Antihypertensive", stock:320, minStock:60, unit:"Tab", expiryDate:"2027-06-01", batchNo:"AM2025C", pricePerUnit:2.80, supplier:"Sun Pharma", location:"B-03" },
  { id:"D004", name:"Metformin HCl", genericName:"Metformin", form:"Tablet", strength:"500mg", category:"Antidiabetic", stock:450, minStock:80, unit:"Tab", expiryDate:"2027-01-20", batchNo:"MF2025A", pricePerUnit:1.20, supplier:"USV", location:"B-07" },
  { id:"D005", name:"Atorvastatin Calcium", genericName:"Atorvastatin", form:"Tablet", strength:"40mg", category:"Cardiac", stock:280, minStock:50, unit:"Tab", expiryDate:"2027-04-10", batchNo:"AT2025B", pricePerUnit:5.60, supplier:"Lupin", location:"A-08" },
  { id:"D006", name:"Furosemide", genericName:"Furosemide", form:"Tablet", strength:"40mg", category:"Cardiac", stock:8, minStock:40, unit:"Tab", expiryDate:"2026-07-01", batchNo:"FR2024A", pricePerUnit:3.00, supplier:"Cipla", location:"A-15" },
  { id:"D007", name:"Amoxicillin + Clavulanate", genericName:"Co-amoxiclav", form:"Tablet", strength:"625mg", category:"Antibiotic", stock:145, minStock:30, unit:"Tab", expiryDate:"2027-02-28", batchNo:"AX2025A", pricePerUnit:18.00, supplier:"GSK", location:"C-01" },
  { id:"D008", name:"Omeprazole", genericName:"Omeprazole", form:"Capsule", strength:"20mg", category:"GIT", stock:390, minStock:60, unit:"Cap", expiryDate:"2027-05-15", batchNo:"OM2025B", pricePerUnit:2.50, supplier:"AstraZeneca", location:"C-05" },
  { id:"D009", name:"Paracetamol", genericName:"Acetaminophen", form:"Tablet", strength:"500mg", category:"Analgesic", stock:820, minStock:100, unit:"Tab", expiryDate:"2028-01-01", batchNo:"PC2025C", pricePerUnit:0.80, supplier:"Cipla", location:"D-01" },
  { id:"D010", name:"Insulin Glargine", genericName:"Insulin Glargine", form:"Injection", strength:"100 IU/mL", category:"Antidiabetic", stock:22, minStock:15, unit:"Vial", expiryDate:"2026-09-30", batchNo:"IG2025A", pricePerUnit:850.00, supplier:"Sanofi", location:"COLD-01" },
  { id:"D011", name:"Enoxaparin Sodium", genericName:"Enoxaparin", form:"Injection", strength:"40mg/0.4mL", category:"Anticoagulant", stock:48, minStock:20, unit:"Syringe", expiryDate:"2027-03-15", batchNo:"EN2025B", pricePerUnit:180.00, supplier:"Sanofi", location:"COLD-03" },
  { id:"D012", name:"Salbutamol", genericName:"Salbutamol", form:"Inhaler", strength:"100mcg/dose", category:"Respiratory", stock:36, minStock:20, unit:"Inhaler", expiryDate:"2027-08-01", batchNo:"SB2025A", pricePerUnit:220.00, supplier:"GSK", location:"E-02" },
  { id:"D013", name:"Levothyroxine", genericName:"Levothyroxine", form:"Tablet", strength:"50mcg", category:"Hormones", stock:260, minStock:40, unit:"Tab", expiryDate:"2027-07-10", batchNo:"LT2025C", pricePerUnit:3.20, supplier:"Abbott", location:"B-11" },
  { id:"D014", name:"Clopidogrel", genericName:"Clopidogrel", form:"Tablet", strength:"75mg", category:"Anticoagulant", stock:5, minStock:30, unit:"Tab", expiryDate:"2026-06-30", batchNo:"CL2024A", pricePerUnit:12.00, supplier:"Sun Pharma", location:"A-16" },
  { id:"D015", name:"Azithromycin", genericName:"Azithromycin", form:"Tablet", strength:"500mg", category:"Antibiotic", stock:90, minStock:25, unit:"Tab", expiryDate:"2027-09-01", batchNo:"AZ2025A", pricePerUnit:22.00, supplier:"Cipla", location:"C-03" },
  { id:"D016", name:"Pantoprazole", genericName:"Pantoprazole", form:"Injection", strength:"40mg", category:"GIT", stock:64, minStock:20, unit:"Vial", expiryDate:"2027-01-15", batchNo:"PP2025B", pricePerUnit:45.00, supplier:"Wyeth", location:"C-08" },
  { id:"D017", name:"Heparin Sodium", genericName:"Heparin", form:"Injection", strength:"5000 IU/mL", category:"Anticoagulant", stock:30, minStock:15, unit:"Vial", expiryDate:"2026-12-01", batchNo:"HP2025A", pricePerUnit:120.00, supplier:"Pfizer", location:"COLD-05" },
  { id:"D018", name:"Prednisolone", genericName:"Prednisolone", form:"Tablet", strength:"10mg", category:"Other", stock:175, minStock:30, unit:"Tab", expiryDate:"2027-04-20", batchNo:"PR2025A", pricePerUnit:4.00, supplier:"Cipla", location:"B-09" },
];

const SEED_RX: Prescription[] = [
  {
    id:"RX001", patientId:"P001", patientName:"James O'Brien", mrn:"MRN-4521", age:67,
    ward:"Cardiac ICU", room:"ICU-1", prescribedBy:"Dr. Priya Ramesh",
    prescribedAt:"2026-05-22 08:05", status:"dispensing", assignedTo:"Pharm. Anita Sinha",
    insuranceCovered:true, totalAmount:328.50,
    drugs:[
      { drugId:"D001", name:"Metoprolol Succinate", strength:"50mg", form:"Tablet", dose:"1 Tab", frequency:"Once daily", duration:"30 days", qty:30, dispensedQty:30 },
      { drugId:"D011", name:"Enoxaparin Sodium", strength:"40mg/0.4mL", form:"Injection", dose:"0.4mL SC", frequency:"Once daily", duration:"7 days", qty:7, dispensedQty:7,
        interaction:"Monitor bleeding risk — concurrent Warfarin on hold" },
      { drugId:"D008", name:"Omeprazole", strength:"20mg", form:"Capsule", dose:"1 Cap", frequency:"Twice daily", duration:"14 days", qty:28 },
      { drugId:"D009", name:"Paracetamol", strength:"500mg", form:"Tablet", dose:"2 Tab", frequency:"Every 8h PRN", duration:"5 days", qty:15 },
    ],
    notes:"Patient allergic to Penicillin. Monitor HR and BP hourly.",
    counselingNote:"Take Metoprolol with food. Do not crush. Injection site should be alternated.",
  },
  {
    id:"RX002", patientId:"P002", patientName:"Meera Pillai", mrn:"MRN-2290", age:54,
    ward:"General Medicine", room:"Gen-2B", prescribedBy:"Dr. Omar Al-Farsi",
    prescribedAt:"2026-05-22 07:30", status:"ready", assignedTo:"Pharm. Ravi Nair",
    insuranceCovered:false, totalAmount:156.20,
    drugs:[
      { drugId:"D004", name:"Metformin HCl", strength:"500mg", form:"Tablet", dose:"1 Tab", frequency:"Twice daily with meals", duration:"90 days", qty:180 },
      { drugId:"D003", name:"Amlodipine Besylate", strength:"5mg", form:"Tablet", dose:"1 Tab", frequency:"Once daily", duration:"90 days", qty:90 },
      { drugId:"D013", name:"Levothyroxine", strength:"50mcg", form:"Tablet", dose:"1 Tab", frequency:"Once daily fasting", duration:"90 days", qty:90,
        notes:"Take 30 min before breakfast" },
      { drugId:"D010", name:"Insulin Glargine", strength:"100 IU/mL", form:"Injection", dose:"10 IU SC", frequency:"Bedtime", duration:"30 days", qty:1 },
    ],
  },
  {
    id:"RX003", patientId:"P003", patientName:"Rajiv Sharma", mrn:"MRN-3308", age:61,
    ward:"Cardiology", room:"Cardio-4A", prescribedBy:"Dr. Sarah Mitchell",
    prescribedAt:"2026-05-22 09:00", status:"verified",
    insuranceCovered:true,
    drugs:[
      { drugId:"D005", name:"Atorvastatin Calcium", strength:"40mg", form:"Tablet", dose:"1 Tab", frequency:"Once daily at night", duration:"90 days", qty:90 },
      { drugId:"D002", name:"Warfarin Sodium", strength:"5mg", form:"Tablet", dose:"1 Tab", frequency:"Once daily", duration:"30 days", qty:30,
        interaction:"⚠ Warfarin + Aspirin — increased haemorrhage risk. Confirm with prescriber." },
      { drugId:"D014", name:"Clopidogrel", strength:"75mg", form:"Tablet", dose:"1 Tab", frequency:"Once daily", duration:"30 days", qty:30,
        interaction:"⚠ Clopidogrel + Warfarin — dual antiplatelet/anticoagulant. Review needed." },
    ],
    notes:"Check INR before dispensing Warfarin.",
  },
  {
    id:"RX004", patientId:"P004", patientName:"Hassan Al-Rashid", mrn:"MRN-7834", age:48,
    ward:"Surgical ICU", room:"ICU-2", prescribedBy:"Dr. Arjun Mehta",
    prescribedAt:"2026-05-22 10:15", status:"received",
    drugs:[
      { drugId:"D007", name:"Amoxicillin + Clavulanate", strength:"625mg", form:"Tablet", dose:"1 Tab", frequency:"Three times daily", duration:"7 days", qty:21 },
      { drugId:"D016", name:"Pantoprazole", strength:"40mg", form:"Injection", dose:"40mg IV", frequency:"Once daily", duration:"3 days", qty:3 },
      { drugId:"D018", name:"Prednisolone", strength:"10mg", form:"Tablet", dose:"3 Tab", frequency:"Once daily morning", duration:"5 days", qty:15 },
    ],
  },
  {
    id:"RX005", patientId:"P005", patientName:"Fatima Al-Zahra", mrn:"MRN-6651", age:52,
    ward:"Cardiology", room:"Cardio-3", prescribedBy:"Dr. Priya Ramesh",
    prescribedAt:"2026-05-22 08:45", status:"collected",
    collectedAt:"2026-05-22 11:30",
    insuranceCovered:true, totalAmount:89.60,
    drugs:[
      { drugId:"D012", name:"Salbutamol", strength:"100mcg/dose", form:"Inhaler", dose:"2 puffs", frequency:"Every 4–6h PRN", duration:"30 days", qty:1, dispensedQty:1 },
      { drugId:"D009", name:"Paracetamol", strength:"500mg", form:"Tablet", dose:"2 Tab", frequency:"Every 8h PRN", duration:"5 days", qty:15, dispensedQty:15 },
    ],
  },
  {
    id:"RX006", patientId:"P006", patientName:"Carlos Rivera", mrn:"MRN-4012", age:56,
    ward:"Cardiology", room:"Cardio-5B", prescribedBy:"Dr. Priya Ramesh",
    prescribedAt:"2026-05-22 11:00", status:"on-hold",
    drugs:[
      { drugId:"D002", name:"Warfarin Sodium", strength:"5mg", form:"Tablet", dose:"1 Tab", frequency:"Once daily", duration:"30 days", qty:30 },
      { drugId:"D017", name:"Heparin Sodium", strength:"5000 IU/mL", form:"Injection", dose:"5000 IU SC", frequency:"Every 8h", duration:"3 days", qty:9,
        interaction:"⚠ Heparin + Warfarin — bridging therapy. Confirm INR target and timing with cardiology." },
    ],
    notes:"On-hold: Pending cardiology review of anticoagulation bridging plan.",
  },
];

// ─── Constants ────────────────────────────────────────────────────────────────

const RX_COLUMNS: { id: RxStatus; label: string; color: string }[] = [
  { id:"received",   label:"Received",   color:"oklch(0.55 0.10 250)" },
  { id:"verified",   label:"Verified",   color:"oklch(0.60 0.16 200)" },
  { id:"dispensing", label:"Dispensing", color:"oklch(0.65 0.18 80)"  },
  { id:"ready",      label:"Ready",      color:"oklch(0.65 0.22 145)" },
  { id:"collected",  label:"Collected",  color:"oklch(0.65 0.22 155)" },
  { id:"on-hold",    label:"On Hold",    color:"oklch(0.65 0.22 25)"  },
];

const FORM_ICON: Record<DrugForm, React.ReactNode> = {
  Tablet:   <HIcon src={hi("medications","pill_1")} size={11} />,
  Capsule:  <HIcon src={hi("medications","capsule_pill")} size={11} />,
  Syrup:    <HIcon src={hi("medications","syrup")} size={11} />,
  Injection:<HIcon src={hi("medications","syringe")} size={11} />,
  Cream:    <HIcon src={hi("medications","ointment")} size={11} />,
  Drops:    <HIcon src={hi("medications","drops")} size={11} />,
  Inhaler:  <HIcon src={hi("medications","inhaler")} size={11} />,
  Patch:    <HIcon src={hi("medications","pill_1")} size={11} />,
  Powder:   <HIcon src={hi("medications","pill_1")} size={11} />,
};

function timeSince(ts: string) {
  const diff = (Date.now() - new Date(ts).getTime()) / 60000;
  if (diff < 60) return `${Math.round(diff)}m ago`;
  if (diff < 1440) return `${Math.round(diff / 60)}h ago`;
  return `${Math.round(diff / 1440)}d ago`;
}

function daysToExpiry(dateStr: string) {
  return Math.round((new Date(dateStr).getTime() - Date.now()) / 86400000);
}

function stockLevel(drug: Drug): "ok" | "low" | "critical" {
  if (drug.stock === 0) return "critical";
  if (drug.stock <= drug.minStock * 0.5) return "critical";
  if (drug.stock <= drug.minStock) return "low";
  return "ok";
}

// ─── Small Components ─────────────────────────────────────────────────────────

function KpiChip({ label, value, sub, accent }: { label:string; value:number|string; sub?:string; accent?:string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl px-4 py-3 border border-border/60 bg-background/80 min-w-[110px]">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/45">{label}</p>
      <p className="font-mono text-xl font-black text-foreground" style={accent ? { color:accent } : {}}>{value}</p>
      {sub && <p className="font-sans text-[9px] text-foreground/35">{sub}</p>}
    </div>
  );
}

function StatusBadge({ s }: { s: RxStatus }) {
  const col = RX_COLUMNS.find(c => c.id === s)!;
  return (
    <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold"
      style={{ background:`${col.color}18`, color:col.color, border:`1px solid ${col.color}28` }}>
      {col.label}
    </span>
  );
}

function StockBar({ drug }: { drug: Drug }) {
  const pct = Math.min(100, (drug.stock / (drug.minStock * 3)) * 100);
  const lvl = stockLevel(drug);
  const color = lvl === "critical" ? "oklch(0.65 0.22 25)" : lvl === "low" ? "oklch(0.70 0.18 60)" : "oklch(0.65 0.22 145)";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-foreground/8">
        <motion.div className="h-full rounded-full" initial={{ width:0 }}
          animate={{ width:`${pct}%` }} transition={{ duration:0.6, ease:"easeOut" }}
          style={{ background:color }} />
      </div>
      <span className="font-mono text-[9px] font-bold shrink-0" style={{ color }}>
        {drug.stock}
      </span>
    </div>
  );
}

// ─── Prescription Queue Card ──────────────────────────────────────────────────

function RxCard({ rx, onClick }: { rx: Prescription; onClick: () => void }) {
  const hasInteraction = rx.drugs.some(d => d.interaction);
  const col = RX_COLUMNS.find(c => c.id === rx.status)!;
  return (
    <motion.div layout initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
      whileHover={{ y:-2, boxShadow:"0 8px 24px oklch(0 0 0 / 0.12)" }}
      transition={SPRING_HOVER}
      onClick={onClick}
      className="relative cursor-pointer rounded-2xl p-3.5 border border-border/60 bg-card overflow-hidden group">
      {hasInteraction && (
        <span className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
          style={{ background:"oklch(0.65 0.22 25)" }} />
      )}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="font-sans text-[11px] font-bold text-foreground truncate">{rx.patientName}</p>
          <p className="font-mono text-[9px] text-foreground/40">{rx.mrn} · {rx.room}</p>
        </div>
        <StatusBadge s={rx.status} />
      </div>
      <div className="flex items-center gap-1 mb-2 flex-wrap">
        {rx.drugs.slice(0, 3).map(d => (
          <span key={d.drugId} className="flex items-center gap-1 rounded-full px-1.5 py-0.5 bg-foreground/6 font-sans text-[8px] text-foreground/55">
            {FORM_ICON[d.form]}<span className="truncate max-w-[70px]">{d.name.split(" ")[0]}</span>
          </span>
        ))}
        {rx.drugs.length > 3 && (
          <span className="rounded-full px-1.5 py-0.5 bg-foreground/6 font-mono text-[8px] text-foreground/40">+{rx.drugs.length - 3}</span>
        )}
      </div>
      <div className="flex items-center justify-between">
        <p className="font-sans text-[8.5px] text-foreground/35">{rx.prescribedBy.replace("Dr. ","")}</p>
        <p className="font-sans text-[8.5px] text-foreground/35">{timeSince(rx.prescribedAt)}</p>
      </div>
      {hasInteraction && (
        <div className="flex items-center gap-1 mt-2 rounded-lg px-2 py-1"
          style={{ background:"oklch(0.65 0.22 25 / 0.10)" }}>
          <PiWarning size={9} style={{ color:"oklch(0.65 0.22 25)" }} />
          <span className="font-sans text-[8px] font-bold" style={{ color:"oklch(0.65 0.22 25)" }}>Drug Interaction Alert</span>
        </div>
      )}
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
        style={{ background:"oklch(0.72 0.20 35 / 0.03)" }} />
    </motion.div>
  );
}

// ─── Dispense Drawer ──────────────────────────────────────────────────────────

function DispenseDrawer({ rx, open, onClose, onAdvance, onUpdate }: {
  rx: Prescription | null;
  open: boolean;
  onClose: () => void;
  onAdvance: (id: string, next: RxStatus) => void;
  onUpdate: (rx: Prescription) => void;
}) {
  const [counseling, setCounseling] = useState(rx?.counselingNote ?? "");
  const [checkedDrugs, setCheckedDrugs] = useState<Set<string>>(new Set());
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (rx) {
      setCounseling(rx.counselingNote ?? "");
      setCheckedDrugs(new Set(rx.drugs.filter(d => d.dispensedQty != null).map(d => d.drugId)));
    }
  }, [rx?.id]);

  const nextStatus: Partial<Record<RxStatus, RxStatus>> = {
    received:"verified", verified:"dispensing",
    dispensing:"ready", ready:"collected",
  };

  if (!rx) return null;
  const next = nextStatus[rx.status];
  const allChecked = rx.drugs.every(d => checkedDrugs.has(d.drugId));
  const hasInteraction = rx.drugs.some(d => d.interaction);
  const total = rx.drugs.reduce((s, d) => {
    const drug = DRUG_DB.find(x => x.id === d.drugId);
    return s + (drug ? drug.pricePerUnit * d.qty : 0);
  }, 0);

  async function handlePrint() {
    setPrinting(true);
    await new Promise(r => setTimeout(r, 800));
    setPrinting(false);
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          <motion.aside initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }}
            transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 w-[560px] max-w-full bg-background border-l border-border flex flex-col">

            {/* Header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-border/50">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-0.5">Pharmacy · Dispense</p>
                <h2 className="font-display text-lg font-bold text-foreground">{rx.patientName}</h2>
                <p className="font-mono text-xs text-foreground/45">{rx.mrn} · {rx.age}y · {rx.ward} · {rx.room}</p>
              </div>
              <div className="flex items-center gap-2">
                <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }} onClick={handlePrint}
                  className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-sans text-[10px] font-bold border border-border/60 text-foreground/60 hover:text-foreground">
                  {printing ? <PiClock size={12} className="animate-spin" /> : <PiPrinter size={12} />}
                  Label
                </motion.button>
                <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }} onClick={onClose}
                  className="rounded-full p-2 hover:bg-foreground/8 text-foreground/50 hover:text-foreground">
                  <PiX size={16} />
                </motion.button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Rx meta */}
              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border/50 p-4 bg-foreground/[0.02]">
                <div>
                  <p className="font-sans text-[8px] uppercase tracking-wide text-foreground/35 mb-0.5">Prescribed by</p>
                  <p className="font-sans text-[11px] font-bold text-foreground">{rx.prescribedBy}</p>
                  <p className="font-sans text-[9px] text-foreground/40">{rx.prescribedAt}</p>
                </div>
                <div>
                  <p className="font-sans text-[8px] uppercase tracking-wide text-foreground/35 mb-0.5">Status</p>
                  <StatusBadge s={rx.status} />
                  {rx.assignedTo && <p className="font-sans text-[9px] text-foreground/35 mt-1">{rx.assignedTo}</p>}
                </div>
                <div>
                  <p className="font-sans text-[8px] uppercase tracking-wide text-foreground/35 mb-0.5">Billing</p>
                  <p className="font-mono text-[13px] font-black text-foreground">
                    ₹{total.toFixed(2)}
                  </p>
                  {rx.insuranceCovered && (
                    <span className="font-sans text-[8px] font-bold rounded-full px-1.5 py-0.5"
                      style={{ background:"oklch(0.65 0.22 145 / 0.15)", color:"oklch(0.65 0.22 145)" }}>
                      Insurance
                    </span>
                  )}
                </div>
              </div>

              {/* Drug interaction alert */}
              {hasInteraction && (
                <div className="rounded-2xl border p-3.5 space-y-2"
                  style={{ background:"oklch(0.65 0.22 25 / 0.07)", borderColor:"oklch(0.65 0.22 25 / 0.3)" }}>
                  <div className="flex items-center gap-2 mb-1">
                    <PiWarning size={14} style={{ color:"oklch(0.65 0.22 25)" }} />
                    <p className="font-sans text-[10px] font-black" style={{ color:"oklch(0.65 0.22 25)" }}>Drug Interaction Alerts</p>
                  </div>
                  {rx.drugs.filter(d => d.interaction).map(d => (
                    <div key={d.drugId} className="flex items-start gap-2">
                      <span className="shrink-0 mt-0.5 font-mono text-[8px] font-bold rounded px-1 py-0.5"
                        style={{ background:"oklch(0.65 0.22 25 / 0.2)", color:"oklch(0.65 0.22 25)" }}>!</span>
                      <p className="font-sans text-[10px] text-foreground/70 leading-relaxed">{d.interaction}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Drug checklist */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">
                    Medications · {rx.drugs.length} item{rx.drugs.length > 1 ? "s" : ""}
                  </p>
                  <p className="font-sans text-[9px] text-foreground/35">
                    {checkedDrugs.size}/{rx.drugs.length} verified
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  {rx.drugs.map(drug => {
                    const dbDrug = DRUG_DB.find(d => d.id === drug.drugId);
                    const checked = checkedDrugs.has(drug.drugId);
                    const isLowStock = dbDrug && stockLevel(dbDrug) !== "ok";
                    return (
                      <motion.div key={drug.drugId} layout
                        onClick={() => {
                          setCheckedDrugs(prev => {
                            const n = new Set(prev);
                            if (n.has(drug.drugId)) n.delete(drug.drugId); else n.add(drug.drugId);
                            return n;
                          });
                        }}
                        className="relative cursor-pointer rounded-2xl border p-3.5 transition-colors"
                        style={{
                          borderColor: checked ? "oklch(0.65 0.22 145 / 0.4)" : drug.interaction ? "oklch(0.65 0.22 25 / 0.3)" : "oklch(0.5 0 0 / 0.12)",
                          background:  checked ? "oklch(0.65 0.22 145 / 0.05)" : "transparent",
                        }}>
                        <div className="flex items-start gap-3">
                          {/* Checkbox */}
                          <div className="mt-0.5 w-4 h-4 rounded-md border-2 flex items-center justify-center shrink-0 transition-all"
                            style={{
                              borderColor: checked ? "oklch(0.65 0.22 145)" : "oklch(0.5 0 0 / 0.2)",
                              background:  checked ? "oklch(0.65 0.22 145 / 0.2)" : "transparent",
                            }}>
                            {checked && <PiCheck size={9} style={{ color:"oklch(0.65 0.22 145)" }} />}
                          </div>
                          {/* Drug info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-foreground/50">{FORM_ICON[drug.form]}</span>
                              <p className="font-sans text-[11px] font-bold text-foreground">{drug.name}</p>
                              <span className="font-mono text-[8px] text-foreground/40 bg-foreground/6 rounded px-1">{drug.strength}</span>
                              {isLowStock && (
                                <span className="rounded-full px-1.5 py-0.5 font-sans text-[7.5px] font-bold"
                                  style={{ background:"oklch(0.65 0.22 25 / 0.15)", color:"oklch(0.65 0.22 25)" }}>
                                  Low Stock
                                </span>
                              )}
                            </div>
                            <p className="font-sans text-[10px] text-foreground/55">
                              {drug.dose} · {drug.frequency} · {drug.duration}
                            </p>
                            {drug.notes && (
                              <p className="font-sans text-[9px] text-foreground/40 mt-0.5 italic">{drug.notes}</p>
                            )}
                          </div>
                          {/* Qty */}
                          <div className="text-right shrink-0">
                            <p className="font-mono text-[13px] font-black text-foreground">{drug.qty}</p>
                            <p className="font-sans text-[8px] text-foreground/35">{drug.form}s</p>
                            {dbDrug && (
                              <p className="font-sans text-[8px] text-foreground/30">₹{(dbDrug.pricePerUnit * drug.qty).toFixed(0)}</p>
                            )}
                          </div>
                        </div>
                        {dbDrug && (
                          <div className="mt-2 pt-2 border-t border-border/30 flex items-center gap-3 text-[8.5px] text-foreground/30">
                            <span>Bin: <span className="font-bold text-foreground/50">{dbDrug.location}</span></span>
                            <span>Batch: <span className="font-bold text-foreground/50">{dbDrug.batchNo}</span></span>
                            <span>Expiry: <span className={`font-bold ${daysToExpiry(dbDrug.expiryDate) < 90 ? "text-[oklch(0.65_0.22_50)]" : "text-foreground/50"}`}>{dbDrug.expiryDate}</span></span>
                            <span className="ml-auto">Stock: <span className="font-bold text-foreground/50">{dbDrug.stock} {dbDrug.unit}</span></span>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Prescriber notes */}
              {rx.notes && (
                <div className="rounded-2xl border border-border/50 p-4 bg-foreground/[0.02]">
                  <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/35 mb-1.5">Prescriber Notes</p>
                  <p className="font-sans text-[11px] text-foreground/65 leading-relaxed">{rx.notes}</p>
                </div>
              )}

              {/* Counseling */}
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-2">Patient Counseling Notes</p>
                <textarea value={counseling} onChange={e => setCounseling(e.target.value)} rows={3}
                  placeholder="Add counseling instructions for the patient…"
                  className="w-full rounded-xl border border-border/60 bg-foreground/[0.03] px-3 py-2.5 font-sans text-[11px] text-foreground placeholder:text-foreground/25 focus:outline-none focus:ring-1 focus:ring-[oklch(0.72_0.20_35/0.5)] resize-none" />
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-border/50 flex items-center gap-2">
              {rx.status === "on-hold" && (
                <span className="flex-1 flex items-center gap-1.5 text-[10px] font-bold rounded-full px-3 py-2 border"
                  style={{ color:"oklch(0.65 0.22 25)", borderColor:"oklch(0.65 0.22 25 / 0.3)", background:"oklch(0.65 0.22 25 / 0.07)" }}>
                  <PiWarning size={12} /> On Hold — Resolve interaction before advancing
                </span>
              )}
              {next && rx.status !== "on-hold" && (
                <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                  disabled={rx.status === "dispensing" && !allChecked}
                  onClick={() => { onAdvance(rx.id, next); onUpdate({ ...rx, counselingNote: counseling }); onClose(); }}
                  className="flex-1 flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-sm font-bold text-white disabled:opacity-40"
                  style={{ background:"oklch(0.72 0.20 35)" }}>
                  <PiArrowRight size={14} />
                  {next === "collected" ? "Mark Collected" : `Move to ${RX_COLUMNS.find(c => c.id === next)?.label}`}
                </motion.button>
              )}
              {rx.status === "dispensing" && !allChecked && (
                <p className="text-[9px] text-foreground/35 ml-1">Check all drugs to advance</p>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Kanban Board ─────────────────────────────────────────────────────────────

function KanbanBoard({ prescriptions, onCard }: { prescriptions: Prescription[]; onCard: (rx: Prescription) => void }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-4" style={{ minHeight:"50vh" }}>
      {RX_COLUMNS.map(col => {
        const cards = prescriptions.filter(rx => rx.status === col.id);
        return (
          <div key={col.id} className="flex flex-col gap-2 min-w-[210px] max-w-[210px]">
            <div className="flex items-center justify-between px-3 py-2.5 rounded-2xl border border-border/50"
              style={{ background:`${col.color}0D` }}>
              <p className="font-sans text-[9px] font-bold uppercase tracking-[0.18em]"
                style={{ color:col.color }}>{col.label}</p>
              <span className="rounded-full px-2 py-0.5 font-mono text-[9px] font-black"
                style={{ background:`${col.color}20`, color:col.color }}>{cards.length}</span>
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <AnimatePresence>
                {cards.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-border/40 py-8 text-foreground/20">
                    <PiTray size={20} />
                    <p className="font-sans text-[9px]">Empty</p>
                  </div>
                ) : cards.map(rx => <RxCard key={rx.id} rx={rx} onClick={() => onCard(rx)} />)}
              </AnimatePresence>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Inventory Panel ──────────────────────────────────────────────────────────

function InventoryPanel({ drugs, search }: { drugs: Drug[]; search: string }) {
  const [catFilter, setCatFilter] = useState<DrugCategory | "">("");
  const [stockFilter, setStockFilter] = useState<"all"|"low"|"critical"|"expiring">("all");

  const filtered = useMemo(() => {
    let list = drugs;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(d => d.name.toLowerCase().includes(q) || d.genericName.toLowerCase().includes(q) || d.batchNo.toLowerCase().includes(q));
    }
    if (catFilter) list = list.filter(d => d.category === catFilter);
    if (stockFilter === "low")     list = list.filter(d => stockLevel(d) === "low");
    if (stockFilter === "critical") list = list.filter(d => stockLevel(d) === "critical");
    if (stockFilter === "expiring") list = list.filter(d => daysToExpiry(d.expiryDate) <= 90);
    return list;
  }, [drugs, search, catFilter, stockFilter]);

  const categories = Array.from(new Set(drugs.map(d => d.category))) as DrugCategory[];

  return (
    <div className="flex flex-col gap-4">
      {/* Sub-filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <select value={catFilter} onChange={e => setCatFilter(e.target.value as DrugCategory | "")}
          className="rounded-2xl border border-border/60 bg-[var(--popover)] px-3 py-2 font-sans text-[11px] text-foreground/70 focus:outline-none cursor-pointer">
          <option value="">All Categories</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
        <div className="flex items-center gap-1">
          {(["all","low","critical","expiring"] as const).map(f => (
            <button key={f} onClick={() => setStockFilter(f)}
              className="rounded-full px-3 py-1.5 font-sans text-[10px] font-bold border transition-colors capitalize"
              style={{
                background:  stockFilter === f ? "oklch(0.72 0.20 35 / 0.12)" : "transparent",
                borderColor: stockFilter === f ? "oklch(0.72 0.20 35 / 0.4)" : "oklch(0.5 0 0 / 0.15)",
                color:       stockFilter === f ? "oklch(0.72 0.20 35)" : "oklch(0.5 0 0 / 0.6)",
              }}>{f === "all" ? "All" : f === "expiring" ? "Expiring Soon" : f.charAt(0).toUpperCase() + f.slice(1) + " Stock"}</button>
          ))}
        </div>
        <span className="font-mono text-[9px] text-foreground/30 ml-auto">{filtered.length} drugs</span>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border/60 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border/40 bg-foreground/[0.02]">
              {["Drug Name","Form","Category","Stock","Min","Expiry","Batch","Location","Unit Price"].map(h => (
                <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.16em] text-foreground/35">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/25">
            {filtered.map(drug => {
              const lvl = stockLevel(drug);
              const expDays = daysToExpiry(drug.expiryDate);
              const expColor = expDays < 30 ? "oklch(0.65 0.22 25)" : expDays < 90 ? "oklch(0.70 0.18 60)" : "oklch(0.65 0.22 145)";
              return (
                <motion.tr key={drug.id} whileHover={{ backgroundColor:"oklch(0.72 0.20 35 / 0.03)" }}
                  className="transition-colors group cursor-default">
                  <td className="px-4 py-2.5">
                    <div>
                      <p className="font-sans text-[10.5px] font-bold text-foreground">{drug.name}</p>
                      <p className="font-sans text-[8.5px] text-foreground/40">{drug.genericName} · {drug.strength}</p>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1.5 text-foreground/50">
                      {FORM_ICON[drug.form]}
                      <span className="font-sans text-[9.5px]">{drug.form}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-sans text-[9px] text-foreground/50">{drug.category}</span>
                  </td>
                  <td className="px-4 py-2.5 w-[130px]">
                    <StockBar drug={drug} />
                    {lvl !== "ok" && (
                      <span className="inline-block mt-0.5 font-sans text-[7.5px] font-bold rounded-full px-1.5 py-0.5"
                        style={{ background: lvl === "critical" ? "oklch(0.65 0.22 25 / 0.15)" : "oklch(0.70 0.18 60 / 0.15)",
                                 color:      lvl === "critical" ? "oklch(0.65 0.22 25)"           : "oklch(0.70 0.18 60)" }}>
                        {lvl === "critical" ? "⚠ Reorder Now" : "Reorder Soon"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-mono text-[9.5px] text-foreground/45">{drug.minStock}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-sans text-[9.5px] font-bold" style={{ color:expColor }}>{drug.expiryDate}</p>
                    <p className="font-sans text-[8px] text-foreground/30">{expDays}d left</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-mono text-[9px] text-foreground/45">{drug.batchNo}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-lg px-2 py-0.5 font-mono text-[9px] font-bold bg-foreground/6 text-foreground/55">{drug.location}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-mono text-[10px] font-bold text-foreground/70">₹{drug.pricePerUnit.toFixed(2)}</p>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Patient Medication History ───────────────────────────────────────────────

function PatientHistoryPanel({ prescriptions }: { prescriptions: Prescription[] }) {
  const [query, setQuery] = useState("");
  const grouped = useMemo(() => {
    const q = query.toLowerCase();
    const list = q
      ? prescriptions.filter(rx => rx.patientName.toLowerCase().includes(q) || rx.mrn.toLowerCase().includes(q))
      : prescriptions;
    const map = new Map<string, Prescription[]>();
    list.forEach(rx => {
      if (!map.has(rx.patientId)) map.set(rx.patientId, []);
      map.get(rx.patientId)!.push(rx);
    });
    return map;
  }, [prescriptions, query]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-foreground/[0.03] px-4 py-2.5">
        <PiMagnifyingGlass size={15} className="text-foreground/35" />
        <input value={query} onChange={e => setQuery(e.target.value)}
          placeholder="Search by patient name or MRN…"
          className="flex-1 bg-transparent font-sans text-sm text-foreground placeholder:text-foreground/30 focus:outline-none" />
        {query && <button onClick={() => setQuery("")}><PiX size={13} className="text-foreground/30" /></button>}
      </div>
      {Array.from(grouped.entries()).map(([, rxList]) => {
        const p = rxList[0];
        const allDrugs = rxList.flatMap(rx => rx.drugs);
        const uniqueDrugs = Array.from(new Set(allDrugs.map(d => d.name)));
        return (
          <div key={p.patientId} className="rounded-2xl border border-border/60 overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 bg-foreground/[0.02] border-b border-border/40">
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-sans text-xs font-black text-white"
                style={{ background:"oklch(0.72 0.20 35)" }}>
                {p.patientName.split(" ").map(n => n[0]).join("").slice(0,2)}
              </div>
              <div className="flex-1">
                <p className="font-sans text-sm font-bold text-foreground">{p.patientName}</p>
                <p className="font-mono text-[9px] text-foreground/40">{p.mrn} · {p.age}y · {p.ward}</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[10px] font-bold text-foreground/60">{rxList.length} Rx</p>
                <p className="font-sans text-[8.5px] text-foreground/35">{uniqueDrugs.length} unique drugs</p>
              </div>
            </div>
            <div className="divide-y divide-border/25">
              {rxList.map(rx => (
                <div key={rx.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="font-sans text-[10px] font-bold text-foreground/70">{rx.prescribedBy} · {rx.prescribedAt}</p>
                    <StatusBadge s={rx.status} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {rx.drugs.map(d => (
                      <span key={d.drugId} className="flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[9px] font-medium bg-foreground/6 text-foreground/65 border border-border/40">
                        {FORM_ICON[d.form]}
                        <span>{d.name} {d.strength}</span>
                        <span className="text-foreground/35">· {d.frequency}</span>
                      </span>
                    ))}
                  </div>
                  {rx.notes && <p className="mt-1.5 font-sans text-[9px] text-foreground/35 italic">{rx.notes}</p>}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Analytics Panel ──────────────────────────────────────────────────────────

function AnalyticsPanel({ drugs, prescriptions }: { drugs: Drug[]; prescriptions: Prescription[] }) {
  const categoryBreakdown = useMemo(() => {
    const map: Partial<Record<DrugCategory, number>> = {};
    prescriptions.flatMap(rx => rx.drugs).forEach(d => {
      const drug = drugs.find(x => x.id === d.drugId);
      if (drug) map[drug.category] = (map[drug.category] ?? 0) + d.qty;
    });
    return Object.entries(map).sort((a, b) => (b[1] as number) - (a[1] as number));
  }, [drugs, prescriptions]);

  const totalValue = drugs.reduce((s, d) => s + d.stock * d.pricePerUnit, 0);
  const expiringCount = drugs.filter(d => daysToExpiry(d.expiryDate) <= 90).length;
  const reorderCount  = drugs.filter(d => stockLevel(d) !== "ok").length;

  return (
    <div className="grid grid-cols-3 gap-4">
      {/* Stock value */}
      <div className="col-span-1 rounded-2xl border border-border/60 p-5">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-3">Inventory Value</p>
        <p className="font-mono text-3xl font-black text-foreground">₹{(totalValue / 1000).toFixed(1)}k</p>
        <p className="font-sans text-[9px] text-foreground/35 mt-1">Across {drugs.length} drug lines</p>
      </div>
      <div className="col-span-1 rounded-2xl border border-border/60 p-5">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-3">Reorder Alerts</p>
        <p className="font-mono text-3xl font-black" style={{ color:"oklch(0.65 0.22 25)" }}>{reorderCount}</p>
        <p className="font-sans text-[9px] text-foreground/35 mt-1">Drugs at or below min stock</p>
      </div>
      <div className="col-span-1 rounded-2xl border border-border/60 p-5">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-3">Expiring ≤ 90 Days</p>
        <p className="font-mono text-3xl font-black" style={{ color:"oklch(0.70 0.18 60)" }}>{expiringCount}</p>
        <p className="font-sans text-[9px] text-foreground/35 mt-1">Needs immediate attention</p>
      </div>

      {/* Category breakdown */}
      <div className="col-span-2 rounded-2xl border border-border/60 p-5">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-4">Dispensed by Category</p>
        <div className="flex flex-col gap-2.5">
          {categoryBreakdown.map(([cat, qty]) => {
            const maxQty = categoryBreakdown[0]?.[1] as number;
            const pct = ((qty as number) / maxQty) * 100;
            return (
              <div key={cat} className="flex items-center gap-3">
                <p className="font-sans text-[10px] text-foreground/60 w-28 shrink-0">{cat}</p>
                <div className="flex-1 h-2 rounded-full bg-foreground/8 overflow-hidden">
                  <motion.div className="h-full rounded-full" initial={{ width:0 }}
                    animate={{ width:`${pct}%` }} transition={{ duration:0.7, ease:"easeOut" }}
                    style={{ background:"oklch(0.72 0.20 35)" }} />
                </div>
                <p className="font-mono text-[9.5px] font-bold text-foreground/50 w-8 text-right">{qty}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Critical stock list */}
      <div className="col-span-1 rounded-2xl border border-border/60 p-5">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-3">Critical Stock</p>
        <div className="flex flex-col gap-2">
          {drugs.filter(d => stockLevel(d) !== "ok").slice(0, 6).map(d => (
            <div key={d.id} className="flex items-center justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="font-sans text-[10px] font-semibold text-foreground truncate">{d.name.split(" ")[0]}</p>
                <p className="font-sans text-[8.5px] text-foreground/35">{d.strength}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono text-[11px] font-black"
                  style={{ color: stockLevel(d) === "critical" ? "oklch(0.65 0.22 25)" : "oklch(0.70 0.18 60)" }}>
                  {d.stock}
                </p>
                <p className="font-sans text-[7.5px] text-foreground/30">min {d.minStock}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type Tab = "queue" | "inventory" | "patients" | "analytics";

export default function PharmacyPage() {
  const clock = useClock();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>(SEED_RX);
  const [tab, setTab] = useState<Tab>("queue");
  const [search, setSearch] = useState("");
  const [selectedRx, setSelectedRx] = useState<Prescription | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const filteredRx = useMemo(() => {
    if (!search) return prescriptions;
    const q = search.toLowerCase();
    return prescriptions.filter(rx =>
      rx.patientName.toLowerCase().includes(q) ||
      rx.mrn.toLowerCase().includes(q) ||
      rx.prescribedBy.toLowerCase().includes(q) ||
      rx.drugs.some(d => d.name.toLowerCase().includes(q))
    );
  }, [prescriptions, search]);

  const kpi = useMemo(() => ({
    total:       prescriptions.length,
    pending:     prescriptions.filter(rx => ["received","verified"].includes(rx.status)).length,
    dispensing:  prescriptions.filter(rx => rx.status === "dispensing").length,
    ready:       prescriptions.filter(rx => rx.status === "ready").length,
    collected:   prescriptions.filter(rx => rx.status === "collected").length,
    onHold:      prescriptions.filter(rx => rx.status === "on-hold").length,
    interactions:prescriptions.filter(rx => rx.drugs.some(d => d.interaction)).length,
    lowStock:    DRUG_DB.filter(d => stockLevel(d) !== "ok").length,
  }), [prescriptions]);

  function handleAdvance(id: string, next: RxStatus) {
    setPrescriptions(prev => prev.map(rx => rx.id === id ? { ...rx, status:next } : rx));
    setSelectedRx(prev => prev?.id === id ? { ...prev, status:next } : prev);
  }

  function handleUpdate(updated: Prescription) {
    setPrescriptions(prev => prev.map(rx => rx.id === updated.id ? updated : rx));
  }

  function openRx(rx: Prescription) {
    setSelectedRx(rx);
    setDrawerOpen(true);
  }

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id:"queue",     label:"Rx Queue",  icon:<PiClipboardText size={13} /> },
    { id:"inventory", label:"Inventory", icon:<PiPackage size={13} /> },
    { id:"patients",  label:"By Patient",icon:<PiUser size={13} /> },
    { id:"analytics", label:"Analytics", icon:<PiChartBar size={13} /> },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-6 pt-5 pb-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Diagnostics › Pharmacy
          </p>
          <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
            In-House Pharmacy
          </h1>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-US", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
            className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiTag size={13} /> Drug Labels
          </motion.button>
          <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
            style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
            <PiPlus size={14} /> New Rx
          </motion.button>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="flex gap-2.5 px-6 pb-4 overflow-x-auto">
        <KpiChip label="Total Rx"      value={kpi.total}        sub="today" />
        <KpiChip label="Pending"       value={kpi.pending}      sub="new orders"            accent="oklch(0.60 0.10 250)" />
        <KpiChip label="Dispensing"    value={kpi.dispensing}   sub="in progress"           accent="oklch(0.65 0.18 80)" />
        <KpiChip label="Ready"         value={kpi.ready}        sub="awaiting collection"   accent="oklch(0.65 0.22 145)" />
        <KpiChip label="Collected"     value={kpi.collected}    sub="dispensed today"       accent="oklch(0.65 0.22 155)" />
        <KpiChip label="On Hold"       value={kpi.onHold}       sub="needs review"          accent="oklch(0.65 0.22 25)" />
        <KpiChip label="Interactions"  value={kpi.interactions} sub="flagged Rx"            accent="oklch(0.65 0.22 25)" />
        <KpiChip label="Low Stock"     value={kpi.lowStock}     sub="drugs to reorder"      accent="oklch(0.70 0.18 60)" />
      </div>

      {/* ── Alerts bar ── */}
      {(kpi.onHold > 0 || kpi.interactions > 0) && (
        <div className="mx-6 mb-4 flex items-center gap-3 rounded-2xl px-4 py-2.5"
          style={{ background:"oklch(0.65 0.22 25 / 0.08)", border:"1px solid oklch(0.65 0.22 25 / 0.25)" }}>
          <PiWarning size={15} style={{ color:"oklch(0.65 0.22 25)" }} />
          <p className="font-sans text-sm font-bold" style={{ color:"oklch(0.65 0.22 25)" }}>
            {kpi.interactions} prescription{kpi.interactions > 1 ? "s" : ""} with drug interaction alerts
            {kpi.onHold > 0 && ` · ${kpi.onHold} on hold`}
          </p>
        </div>
      )}

      {/* ── Search + Tabs ── */}
      <div className="flex items-center gap-3 px-6 pb-4">
        <div className="flex items-center gap-2 w-72 rounded-2xl border border-border/60 bg-foreground/[0.03] px-4 py-2">
          <PiMagnifyingGlass size={14} className="text-foreground/35 shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search Rx, patient, drug…"
            className="flex-1 bg-transparent font-sans text-sm text-foreground placeholder:text-foreground/30 focus:outline-none" />
          {search && <button onClick={() => setSearch("")}><PiX size={12} className="text-foreground/30" /></button>}
        </div>
        <div className="flex items-center gap-1">
          {TABS.map(t => (
            <motion.button key={t.id} whileHover={SPRING_HOVER} whileTap={{ scale:0.97 }}
              onClick={() => setTab(t.id)}
              className="flex items-center gap-1.5 rounded-full px-4 py-1.5 font-sans text-xs font-bold transition-colors"
              style={{
                background: tab === t.id ? "oklch(0.72 0.20 35)" : "transparent",
                color:       tab === t.id ? "oklch(0.99 0 0)"     : "oklch(0.5 0 0 / 0.6)",
                border:      tab !== t.id ? "1px solid oklch(0.5 0 0 / 0.15)" : "1px solid transparent",
              }}>
              {t.icon}{t.label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 px-6 pb-8">
        <AnimatePresence mode="wait">
          {tab === "queue" && (
            <motion.div key="queue" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <KanbanBoard prescriptions={filteredRx} onCard={openRx} />
            </motion.div>
          )}
          {tab === "inventory" && (
            <motion.div key="inventory" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <InventoryPanel drugs={DRUG_DB} search={search} />
            </motion.div>
          )}
          {tab === "patients" && (
            <motion.div key="patients" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <PatientHistoryPanel prescriptions={filteredRx} />
            </motion.div>
          )}
          {tab === "analytics" && (
            <motion.div key="analytics" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <AnalyticsPanel drugs={DRUG_DB} prescriptions={prescriptions} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Dispense Drawer ── */}
      <DispenseDrawer
        rx={selectedRx}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onAdvance={handleAdvance}
        onUpdate={handleUpdate}
      />
    </div>
  );
}
