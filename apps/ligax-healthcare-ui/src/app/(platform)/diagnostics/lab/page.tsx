"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiMagnifyingGlass, PiX, PiPlus, PiDownloadSimple,
  PiPaperclipHorizontal, PiWarning, PiCheckCircle,
  PiArrowRight, PiPrinter, PiUser, PiCalendarCheck,
  PiKanban, PiListBullets, PiArrowsClockwise, PiSpinnerGap,
  PiFilePdf, PiFileText, PiTray, PiCheck,
  PiTestTube, PiDropHalfBottom,
  PiEye,
} from "react-icons/pi";

// ─── Health Icon helper ───────────────────────────────────────────────────────
function HIcon({ src, size = 12 }: { src: string; size?: number }) {
  return (
    <span aria-hidden="true" style={{
      display:"inline-block", width:size, height:size,
      maskImage:`url('${src}')`, WebkitMaskImage:`url('${src}')`,
      maskSize:"contain", WebkitMaskSize:"contain",
      maskRepeat:"no-repeat", WebkitMaskRepeat:"no-repeat",
      maskPosition:"center", WebkitMaskPosition:"center",
      backgroundColor:"currentColor",
    }} />
  );
}
function hi(folder: string, name: string) { return `/health-icons/filled/${folder}/${name}.svg`; }
import { PANEL_SPRING, SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type LabStatus   = "ordered" | "collected" | "processing" | "resulted" | "verified" | "dispatched";
type LabPriority = "STAT" | "ASAP" | "Routine";
type LabCategory = "Hematology" | "Biochemistry" | "Microbiology" | "Immunology" | "Pathology" | "Coagulation" | "Hormones" | "Genetics";

interface LabParameter {
  name: string; value: string; unit: string;
  refMin: number; refMax: number; critical?: boolean;
}

interface LabResult {
  parameters: LabParameter[];
  interpretation: string;
  reportedBy: string;
  reportedAt: string;
}

interface LabOrder {
  id: string;
  patientId: string;
  patientName: string;
  mrn: string;
  age: number;
  ward: string;
  room: string;
  testName: string;
  testCode: string;
  category: LabCategory;
  priority: LabPriority;
  orderedBy: string;
  orderedAt: string;
  status: LabStatus;
  sampleType: string;
  collectedAt?: string;
  collectedBy?: string;
  resultAt?: string;
  result?: LabResult;
  notes?: string;
  hasCritical?: boolean;
  attachments?: string[];
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const SAMPLE_TESTS: { code: string; name: string; category: LabCategory; sample: string }[] = [
  { code:"CBC", name:"Complete Blood Count", category:"Hematology", sample:"EDTA Blood" },
  { code:"PT-INR", name:"Prothrombin Time / INR", category:"Coagulation", sample:"Citrate Blood" },
  { code:"APTT", name:"Activated Partial Thromboplastin Time", category:"Coagulation", sample:"Citrate Blood" },
  { code:"BMP", name:"Basic Metabolic Panel", category:"Biochemistry", sample:"Serum" },
  { code:"CMP", name:"Comprehensive Metabolic Panel", category:"Biochemistry", sample:"Serum" },
  { code:"LFT", name:"Liver Function Tests", category:"Biochemistry", sample:"Serum" },
  { code:"KFT", name:"Kidney Function Tests", category:"Biochemistry", sample:"Serum" },
  { code:"LDL", name:"Lipid Profile", category:"Biochemistry", sample:"Serum" },
  { code:"TSH", name:"Thyroid Stimulating Hormone", category:"Hormones", sample:"Serum" },
  { code:"T3T4", name:"T3 / T4 Panel", category:"Hormones", sample:"Serum" },
  { code:"HBA1C", name:"Glycated Hemoglobin (HbA1c)", category:"Biochemistry", sample:"EDTA Blood" },
  { code:"CRPC", name:"C-Reactive Protein", category:"Immunology", sample:"Serum" },
  { code:"TROP", name:"Troponin I (High Sensitivity)", category:"Biochemistry", sample:"Serum" },
  { code:"PBNP", name:"NT-proBNP", category:"Biochemistry", sample:"Serum" },
  { code:"D-DIM", name:"D-Dimer", category:"Coagulation", sample:"Citrate Blood" },
  { code:"ABG", name:"Arterial Blood Gas", category:"Biochemistry", sample:"Arterial Blood" },
  { code:"BCX", name:"Blood Culture (Aerobic + Anaerobic)", category:"Microbiology", sample:"Blood" },
  { code:"UCX", name:"Urine Culture & Sensitivity", category:"Microbiology", sample:"MSU Urine" },
  { code:"WIDAL", name:"Widal Test", category:"Immunology", sample:"Serum" },
  { code:"HIV12", name:"HIV 1 & 2 Antibody", category:"Immunology", sample:"Serum" },
  { code:"HBSAG", name:"Hepatitis B Surface Antigen", category:"Immunology", sample:"Serum" },
  { code:"GS", name:"Gram Stain & Culture", category:"Microbiology", sample:"Sputum" },
  { code:"PAP", name:"PAP Smear", category:"Pathology", sample:"Cervical Swab" },
  { code:"BIOPSY", name:"Tissue Biopsy", category:"Pathology", sample:"Tissue" },
  { code:"KARY", name:"Karyotyping", category:"Genetics", sample:"Blood" },
];

const DOCTORS = ["Dr. Priya Ramesh","Dr. Arjun Mehta","Dr. Sarah Mitchell","Dr. Omar Al-Farsi","Dr. Elena Kovacs","Dr. James Wei","Dr. Ananya Krishnan","Dr. Samuel Osei"];
const TECHS   = ["Tech. Ravi Nair","Tech. Fatima Khan","Tech. Chen Wei","Tech. Aisha Patel","Tech. David Okonkwo"];

const SEED_ORDERS: LabOrder[] = [
  {
    id:"LB001", patientId:"P001", patientName:"James O'Brien", mrn:"MRN-4521", age:67,
    ward:"Cardiac ICU", room:"ICU-1",
    testName:"Complete Blood Count", testCode:"CBC", category:"Hematology",
    priority:"STAT", orderedBy:"Dr. Priya Ramesh", orderedAt:"2026-05-21 08:12",
    status:"verified", sampleType:"EDTA Blood",
    collectedAt:"2026-05-21 08:25", collectedBy:"Tech. Ravi Nair",
    resultAt:"2026-05-21 09:40",
    hasCritical:true,
    result:{
      parameters:[
        { name:"WBC",  value:"14.8", unit:"×10³/µL", refMin:4.5,  refMax:11.0, critical:true },
        { name:"RBC",  value:"3.2",  unit:"×10⁶/µL", refMin:4.2,  refMax:5.9 },
        { name:"Hgb",  value:"9.4",  unit:"g/dL",    refMin:13.5, refMax:17.5, critical:true },
        { name:"Hct",  value:"28.1", unit:"%",        refMin:38.0, refMax:52.0 },
        { name:"MCV",  value:"81",   unit:"fL",       refMin:80.0, refMax:100.0 },
        { name:"PLT",  value:"412",  unit:"×10³/µL",  refMin:150,  refMax:400 },
        { name:"Neutrophils", value:"78.2", unit:"%", refMin:40,   refMax:75 },
        { name:"Lymphocytes", value:"14.6", unit:"%", refMin:20,   refMax:45 },
      ],
      interpretation:"Leukocytosis with left shift. Normocytic anaemia. Thrombocytosis. Suggest clinical correlation with infection/inflammation.",
      reportedBy:"Dr. Ananya Krishnan", reportedAt:"2026-05-21 10:05",
    },
    attachments:["CBC_Report_LB001.pdf"],
  },
  {
    id:"LB002", patientId:"P002", patientName:"Hassan Al-Rashid", mrn:"MRN-7834", age:48,
    ward:"Surgical ICU", room:"ICU-2",
    testName:"Troponin I (High Sensitivity)", testCode:"TROP", category:"Biochemistry",
    priority:"STAT", orderedBy:"Dr. Arjun Mehta", orderedAt:"2026-05-21 08:45",
    status:"resulted", sampleType:"Serum",
    collectedAt:"2026-05-21 09:00", collectedBy:"Tech. Fatima Khan",
    resultAt:"2026-05-21 09:55",
    hasCritical:false,
    result:{
      parameters:[
        { name:"hs-TnI", value:"0.008", unit:"ng/mL", refMin:0, refMax:0.04 },
      ],
      interpretation:"Troponin within normal range. Repeat in 3 hours as per protocol.",
      reportedBy:"Tech. Aisha Patel", reportedAt:"2026-05-21 09:58",
    },
    attachments:[],
  },
  {
    id:"LB003", patientId:"P003", patientName:"Meera Pillai", mrn:"MRN-2290", age:54,
    ward:"General Medicine", room:"Gen-2B",
    testName:"Glycated Hemoglobin (HbA1c)", testCode:"HBA1C", category:"Biochemistry",
    priority:"Routine", orderedBy:"Dr. Omar Al-Farsi", orderedAt:"2026-05-21 07:30",
    status:"dispatched", sampleType:"EDTA Blood",
    collectedAt:"2026-05-21 07:50", collectedBy:"Tech. Chen Wei",
    resultAt:"2026-05-21 10:20",
    hasCritical:false,
    result:{
      parameters:[
        { name:"HbA1c",      value:"9.2",  unit:"%",        refMin:0,   refMax:5.7 },
        { name:"eAG",        value:"216",  unit:"mg/dL",    refMin:0,   refMax:117 },
      ],
      interpretation:"HbA1c significantly elevated. Consistent with poorly controlled Type 2 DM. Recommend intensification of therapy.",
      reportedBy:"Dr. Elena Kovacs", reportedAt:"2026-05-21 10:45",
    },
    attachments:["HbA1c_Report_LB003.pdf"],
  },
  {
    id:"LB004", patientId:"P004", patientName:"Fatima Al-Zahra", mrn:"MRN-6651", age:52,
    ward:"Cardiology", room:"Cardio-3",
    testName:"NT-proBNP", testCode:"PBNP", category:"Biochemistry",
    priority:"STAT", orderedBy:"Dr. Priya Ramesh", orderedAt:"2026-05-21 09:10",
    status:"processing", sampleType:"Serum",
    collectedAt:"2026-05-21 09:22", collectedBy:"Tech. Ravi Nair",
    hasCritical:true,
    attachments:[],
  },
  {
    id:"LB005", patientId:"P005", patientName:"Rajiv Sharma", mrn:"MRN-3308", age:61,
    ward:"Cardiology", room:"Cardio-4A",
    testName:"Lipid Profile", testCode:"LDL", category:"Biochemistry",
    priority:"Routine", orderedBy:"Dr. Sarah Mitchell", orderedAt:"2026-05-21 07:00",
    status:"collected", sampleType:"Serum",
    collectedAt:"2026-05-21 07:18", collectedBy:"Tech. David Okonkwo",
    attachments:[],
  },
  {
    id:"LB006", patientId:"P006", patientName:"Arjun Das", mrn:"MRN-9120", age:38,
    ward:"Surgical", room:"Surgery-7C",
    testName:"Blood Culture (Aerobic + Anaerobic)", testCode:"BCX", category:"Microbiology",
    priority:"ASAP", orderedBy:"Dr. Arjun Mehta", orderedAt:"2026-05-21 10:00",
    status:"collected", sampleType:"Blood",
    collectedAt:"2026-05-21 10:15", collectedBy:"Tech. Fatima Khan",
    attachments:[],
  },
  {
    id:"LB007", patientId:"P007", patientName:"Sophia Müller", mrn:"MRN-5578", age:44,
    ward:"General Medicine", room:"Gen-3A",
    testName:"Liver Function Tests", testCode:"LFT", category:"Biochemistry",
    priority:"Routine", orderedBy:"Dr. James Wei", orderedAt:"2026-05-21 09:30",
    status:"ordered", sampleType:"Serum",
    attachments:[],
  },
  {
    id:"LB008", patientId:"P008", patientName:"Carlos Rivera", mrn:"MRN-4012", age:56,
    ward:"Cardiology", room:"Cardio-5B",
    testName:"Prothrombin Time / INR", testCode:"PT-INR", category:"Coagulation",
    priority:"STAT", orderedBy:"Dr. Priya Ramesh", orderedAt:"2026-05-21 11:00",
    status:"ordered", sampleType:"Citrate Blood",
    hasCritical:false,
    attachments:[],
  },
  {
    id:"LB009", patientId:"P001", patientName:"James O'Brien", mrn:"MRN-4521", age:67,
    ward:"Cardiac ICU", room:"ICU-1",
    testName:"Arterial Blood Gas", testCode:"ABG", category:"Biochemistry",
    priority:"STAT", orderedBy:"Dr. Priya Ramesh", orderedAt:"2026-05-21 11:20",
    status:"resulted", sampleType:"Arterial Blood",
    collectedAt:"2026-05-21 11:28", collectedBy:"Tech. Ravi Nair",
    resultAt:"2026-05-21 11:45",
    hasCritical:false,
    result:{
      parameters:[
        { name:"pH",    value:"7.38", unit:"",      refMin:7.35, refMax:7.45 },
        { name:"pCO₂",  value:"42",   unit:"mmHg",  refMin:35,   refMax:45 },
        { name:"pO₂",   value:"82",   unit:"mmHg",  refMin:75,   refMax:105 },
        { name:"HCO₃⁻", value:"24.2", unit:"mEq/L", refMin:22,   refMax:26 },
        { name:"BE",    value:"0.8",  unit:"mEq/L", refMin:-2,   refMax:2 },
        { name:"SaO₂",  value:"97",   unit:"%",     refMin:95,   refMax:100 },
      ],
      interpretation:"ABG within normal limits. Normal acid-base balance.",
      reportedBy:"Tech. Aisha Patel", reportedAt:"2026-05-21 11:47",
    },
    attachments:[],
  },
  {
    id:"LB010", patientId:"P009", patientName:"Aiko Tanaka", mrn:"MRN-8834", age:39,
    ward:"General Medicine", room:"Gen-4C",
    testName:"Thyroid Stimulating Hormone", testCode:"TSH", category:"Hormones",
    priority:"Routine", orderedBy:"Dr. Elena Kovacs", orderedAt:"2026-05-21 06:45",
    status:"dispatched", sampleType:"Serum",
    collectedAt:"2026-05-21 07:00", collectedBy:"Tech. Chen Wei",
    resultAt:"2026-05-21 08:30",
    result:{
      parameters:[
        { name:"TSH",   value:"0.12", unit:"µIU/mL", refMin:0.4,  refMax:4.0, critical:true },
        { name:"Free T4",value:"2.8", unit:"ng/dL",  refMin:0.8,  refMax:1.8 },
        { name:"Free T3",value:"5.9", unit:"pg/mL",  refMin:2.3,  refMax:4.2 },
      ],
      interpretation:"Suppressed TSH with elevated free T3/T4. Consistent with Hyperthyroidism. Clinical evaluation advised.",
      reportedBy:"Dr. Elena Kovacs", reportedAt:"2026-05-21 08:55",
    },
    hasCritical:true,
    attachments:["TSH_Report_LB010.pdf"],
  },
  {
    id:"LB011", patientId:"P010", patientName:"Emmanuel Osei", mrn:"MRN-1177", age:62,
    ward:"General Medicine", room:"Gen-1A",
    testName:"Kidney Function Tests", testCode:"KFT", category:"Biochemistry",
    priority:"ASAP", orderedBy:"Dr. Omar Al-Farsi", orderedAt:"2026-05-21 10:30",
    status:"processing", sampleType:"Serum",
    collectedAt:"2026-05-21 10:45", collectedBy:"Tech. David Okonkwo",
    hasCritical:false,
    attachments:[],
  },
];

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_COLUMNS: { id: LabStatus; label: string; color: string; icon: React.ReactNode }[] = [
  { id:"ordered",    label:"Ordered",         color:"oklch(0.55 0.10 250)", icon:<HIcon src={hi("symbols","order")} size={12} /> },
  { id:"collected",  label:"Sample Collected", color:"oklch(0.60 0.15 200)", icon:<HIcon src={hi("devices","blood_collection")} size={12} /> },
  { id:"processing", label:"Processing",       color:"oklch(0.65 0.18 80)",  icon:<PiSpinnerGap size={12} /> },
  { id:"resulted",   label:"Results Ready",    color:"oklch(0.65 0.22 145)", icon:<HIcon src={hi("devices","test_results")} size={12} /> },
  { id:"verified",   label:"Verified",         color:"oklch(0.65 0.22 155)", icon:<PiCheckCircle size={12} /> },
  { id:"dispatched", label:"Dispatched",       color:"oklch(0.72 0.20 35)",  icon:<PiArrowRight size={12} /> },
];

const PRIORITY_COLOR: Record<LabPriority, string> = {
  STAT:"oklch(0.65 0.22 25)",
  ASAP:"oklch(0.70 0.18 60)",
  Routine:"oklch(0.65 0.10 250)",
};

const CATEGORY_ICON: Record<LabCategory, React.ReactNode> = {
  Hematology:  <HIcon src={hi("blood","blood_bag")} size={12} />,
  Biochemistry:<HIcon src={hi("devices","test_tubes")} size={12} />,
  Microbiology:<HIcon src={hi("devices","microscope")} size={12} />,
  Immunology:  <HIcon src={hi("symbols","clinical_f")} size={12} />,
  Pathology:   <HIcon src={hi("devices","biopsy")} size={12} />,
  Coagulation: <HIcon src={hi("blood","bleeding")} size={12} />,
  Hormones:    <HIcon src={hi("symbols","pharmacy")} size={12} />,
  Genetics:    <HIcon src={hi("symbols","dna")} size={12} />,
};

function timeSince(ts: string): string {
  const diff = (Date.now() - new Date(ts).getTime()) / 60000;
  if (diff < 60) return `${Math.round(diff)}m ago`;
  if (diff < 1440) return `${Math.round(diff / 60)}h ago`;
  return `${Math.round(diff / 1440)}d ago`;
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiChip({ label, value, sub, accent }: { label:string; value:string|number; sub?:string; accent?:string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl px-4 py-3 border border-border/60 bg-background/80 min-w-[110px]">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/45">{label}</p>
      <p className="font-mono text-xl font-black text-foreground" style={accent ? { color:accent } : {}}>{value}</p>
      {sub && <p className="font-sans text-[9px] text-foreground/35">{sub}</p>}
    </div>
  );
}

// ─── Priority Badge ───────────────────────────────────────────────────────────

function PriorityBadge({ p }: { p: LabPriority }) {
  const c = PRIORITY_COLOR[p];
  return (
    <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-black uppercase tracking-wide"
      style={{ background:`${c}20`, color:c, border:`1px solid ${c}30` }}>
      {p}
    </span>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ s }: { s: LabStatus }) {
  const col = STATUS_COLUMNS.find(c => c.id === s)!;
  return (
    <span className="flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[8px] font-bold"
      style={{ background:`${col.color}18`, color:col.color, border:`1px solid ${col.color}28` }}>
      {col.icon}<span>{col.label}</span>
    </span>
  );
}

// ─── Kanban Card ─────────────────────────────────────────────────────────────

function KanbanCard({ order, onClick }: { order: LabOrder; onClick: () => void }) {
  return (
    <motion.div
      layout
      initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
      whileHover={{ y:-2, boxShadow:"0 8px 24px oklch(0 0 0 / 0.14)" }}
      transition={SPRING_HOVER}
      onClick={onClick}
      className="group relative cursor-pointer rounded-2xl p-3.5 border border-border/60 bg-card overflow-hidden"
    >
      {order.hasCritical && (
        <span className="absolute top-0 right-0 left-0 h-0.5 rounded-t-2xl"
          style={{ background:"oklch(0.65 0.22 25)" }} />
      )}
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div className="flex-1 min-w-0">
          <p className="font-sans text-[11px] font-bold text-foreground truncate">{order.patientName}</p>
          <p className="font-mono text-[9px] text-foreground/40">{order.mrn} · {order.room}</p>
        </div>
        <PriorityBadge p={order.priority} />
      </div>
      <div className="flex items-center gap-1.5 mb-2">
        <span className="text-foreground/40">{CATEGORY_ICON[order.category]}</span>
        <p className="font-sans text-[10px] font-semibold text-foreground/80 leading-tight">{order.testName}</p>
      </div>
      <div className="flex items-center justify-between mt-1">
        <p className="font-sans text-[8.5px] text-foreground/35">{order.orderedBy.replace("Dr. ","")}</p>
        <p className="font-sans text-[8.5px] text-foreground/35">{timeSince(order.orderedAt)}</p>
      </div>
      {order.hasCritical && (
        <div className="flex items-center gap-1 mt-2 rounded-lg px-2 py-1"
          style={{ background:"oklch(0.65 0.22 25 / 0.10)" }}>
          <PiWarning size={9} style={{ color:"oklch(0.65 0.22 25)" }} />
          <span className="font-sans text-[8px] font-bold" style={{ color:"oklch(0.65 0.22 25)" }}>Critical Value</span>
        </div>
      )}
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
        style={{ background:"oklch(0.72 0.20 35 / 0.03)" }} />
    </motion.div>
  );
}

// ─── Kanban Column ────────────────────────────────────────────────────────────

function KanbanColumn({
  col, orders, onCard
}: {
  col: typeof STATUS_COLUMNS[0];
  orders: LabOrder[];
  onCard: (o: LabOrder) => void;
}) {
  return (
    <div className="flex flex-col gap-2 min-w-[220px] max-w-[220px]">
      {/* Column header */}
      <div className="flex items-center justify-between px-3 py-2.5 rounded-2xl border border-border/50"
        style={{ background:`${col.color}0D` }}>
        <div className="flex items-center gap-1.5">
          <span style={{ color:col.color }}>{col.icon}</span>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.18em]"
            style={{ color:col.color }}>{col.label}</p>
        </div>
        <span className="rounded-full px-2 py-0.5 font-mono text-[9px] font-black"
          style={{ background:`${col.color}20`, color:col.color }}>
          {orders.length}
        </span>
      </div>
      {/* Cards */}
      <div className="flex flex-col gap-2 flex-1">
        <AnimatePresence>
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-border/40 py-8 text-foreground/20">
              <PiTray size={20} />
              <p className="font-sans text-[9px]">No orders</p>
            </div>
          ) : (
            orders.map(o => <KanbanCard key={o.id} order={o} onClick={() => onCard(o)} />)
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Parameter Row ────────────────────────────────────────────────────────────

function ParamRow({ p }: { p: LabParameter }) {
  const val = parseFloat(p.value);
  const isLow  = val < p.refMin;
  const isHigh = val > p.refMax;
  const isCrit = p.critical;
  const color  = isCrit ? "oklch(0.65 0.22 25)"
    : isLow || isHigh ? "oklch(0.65 0.22 50)"
    : "oklch(0.65 0.22 145)";

  return (
    <div className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl ${isCrit ? "border border-[oklch(0.65_0.22_25/0.3)]" : "border border-border/30"}`}
      style={{ background: isCrit ? "oklch(0.65 0.22 25 / 0.06)" : "oklch(0.5 0 0 / 0.04)" }}>
      <p className="font-sans text-[10.5px] font-semibold text-foreground/80 min-w-[120px]">{p.name}</p>
      <p className="font-mono text-[11px] font-black" style={{ color }}>
        {p.value} <span className="text-[8px] font-normal text-foreground/40">{p.unit}</span>
        {isHigh && <span className="ml-1 text-[8px]">▲</span>}
        {isLow  && <span className="ml-1 text-[8px]">▼</span>}
        {isCrit && <span className="ml-1.5 font-sans text-[7px] font-black rounded px-1 py-0.5" style={{ background:`${color}20`, color }}>CRITICAL</span>}
      </p>
      <p className="font-sans text-[9px] text-foreground/30 whitespace-nowrap">{p.refMin}–{p.refMax} {p.unit}</p>
    </div>
  );
}

// ─── Result Detail Drawer ─────────────────────────────────────────────────────

function ResultDetailDrawer({
  order, open, onClose, onAdvance
}: {
  order: LabOrder | null;
  open: boolean;
  onClose: () => void;
  onAdvance: (id: string, next: LabStatus) => void;
}) {
  const nextStatus: Partial<Record<LabStatus, LabStatus>> = {
    ordered:"collected", collected:"processing",
    processing:"resulted", resulted:"verified", verified:"dispatched",
  };

  if (!order) return null;
  const next = nextStatus[order.status];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          <motion.aside
            initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }}
            transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 w-[520px] max-w-full bg-background border-l border-border flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-border/50">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-0.5">Lab Report</p>
                <h2 className="font-display text-lg font-bold text-foreground">{order.testName}</h2>
                <p className="font-sans text-xs text-foreground/50">{order.testCode} · {order.id}</p>
              </div>
              <div className="flex items-center gap-2">
                {order.attachments && order.attachments.length > 0 && (
                  <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-sans text-[10px] font-bold border border-border/60 text-foreground/70 hover:text-foreground">
                    <PiDownloadSimple size={12} /> Download
                  </motion.button>
                )}
                <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }} onClick={onClose}
                  className="rounded-full p-2 hover:bg-foreground/8 text-foreground/50 hover:text-foreground">
                  <PiX size={16} />
                </motion.button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Patient info */}
              <div className="rounded-2xl border border-border/50 p-4 grid grid-cols-2 gap-3 bg-foreground/[0.02]">
                <div>
                  <p className="font-sans text-[8.5px] uppercase tracking-wide text-foreground/35 mb-0.5">Patient</p>
                  <p className="font-sans text-sm font-bold text-foreground">{order.patientName}</p>
                  <p className="font-mono text-[9px] text-foreground/40">{order.mrn} · {order.age}y · {order.ward}</p>
                </div>
                <div>
                  <p className="font-sans text-[8.5px] uppercase tracking-wide text-foreground/35 mb-0.5">Ordered by</p>
                  <p className="font-sans text-sm font-semibold text-foreground">{order.orderedBy}</p>
                  <p className="font-sans text-[9px] text-foreground/40">{order.orderedAt}</p>
                </div>
                <div>
                  <p className="font-sans text-[8.5px] uppercase tracking-wide text-foreground/35 mb-0.5">Sample Type</p>
                  <p className="font-sans text-sm font-semibold text-foreground">{order.sampleType}</p>
                  {order.collectedAt && <p className="font-sans text-[9px] text-foreground/40">Collected {order.collectedAt}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                  <StatusBadge s={order.status} />
                  <PriorityBadge p={order.priority} />
                </div>
              </div>

              {/* Timeline */}
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-3">Timeline</p>
                <div className="flex items-center gap-0 overflow-x-auto">
                  {STATUS_COLUMNS.map((col, i) => {
                    const done = STATUS_COLUMNS.findIndex(c => c.id === order.status) >= i;
                    return (
                      <div key={col.id} className="flex items-center gap-0">
                        <div className="flex flex-col items-center gap-0.5">
                          <div className="w-6 h-6 rounded-full flex items-center justify-center border-2 transition-colors"
                            style={{
                              borderColor: done ? col.color : "oklch(0.5 0 0 / 0.2)",
                              background:  done ? `${col.color}20` : "transparent",
                              color:       done ? col.color : "oklch(0.5 0 0 / 0.3)",
                            }}>
                            {done ? <PiCheck size={10} /> : col.icon}
                          </div>
                          <p className="font-sans text-[7px] text-foreground/35 whitespace-nowrap max-w-[52px] text-center leading-tight">{col.label}</p>
                        </div>
                        {i < STATUS_COLUMNS.length - 1 && (
                          <div className="w-8 h-px mb-4 mx-0.5"
                            style={{ background: done && STATUS_COLUMNS.findIndex(c => c.id === order.status) > i ? col.color : "oklch(0.5 0 0 / 0.15)" }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Results */}
              {order.result ? (
                <>
                  <div>
                    <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-2.5">Parameters</p>
                    <div className="flex flex-col gap-1.5">
                      {order.result.parameters.map(param => <ParamRow key={param.name} p={param} />)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border/50 p-4 bg-foreground/[0.02]">
                    <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-2">Interpretation</p>
                    <p className="font-sans text-[11px] text-foreground/75 leading-relaxed">{order.result.interpretation}</p>
                    <div className="mt-3 pt-3 border-t border-border/40 flex items-center justify-between">
                      <p className="font-sans text-[9px] text-foreground/35">Reported by <span className="font-bold text-foreground/55">{order.result.reportedBy}</span></p>
                      <p className="font-sans text-[9px] text-foreground/35">{order.result.reportedAt}</p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/40 py-10">
                  <PiSpinnerGap size={24} className="text-foreground/20" />
                  <p className="font-sans text-xs text-foreground/30">Results not yet available</p>
                  <p className="font-sans text-[9px] text-foreground/20">Status: <span className="font-bold">{order.status}</span></p>
                </div>
              )}

              {/* Attachments */}
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-2.5">Attachments</p>
                <div className="flex flex-col gap-1.5">
                  {order.attachments && order.attachments.length > 0 ? (
                    order.attachments.map(att => (
                      <div key={att} className="flex items-center gap-3 rounded-xl border border-border/50 px-3 py-2.5 bg-foreground/[0.02] hover:bg-foreground/[0.04] cursor-pointer transition-colors">
                        <PiFilePdf size={16} style={{ color:"oklch(0.65 0.22 25)" }} />
                        <p className="flex-1 font-sans text-[10.5px] font-semibold text-foreground/80 truncate">{att}</p>
                        <PiDownloadSimple size={14} className="text-foreground/35 hover:text-foreground/70" />
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-dashed border-border/40 px-3 py-3 text-foreground/30">
                      <PiPaperclipHorizontal size={14} />
                      <p className="font-sans text-[10px]">No attachments</p>
                    </div>
                  )}
                  <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                    className="flex items-center gap-2 rounded-xl border border-dashed border-border/50 px-3 py-2.5 text-foreground/40 hover:text-foreground/70 hover:border-border transition-colors">
                    <PiPaperclipHorizontal size={14} />
                    <p className="font-sans text-[10px]">Attach file</p>
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Footer actions */}
            <div className="px-6 py-4 border-t border-border/50 flex items-center gap-2">
              {next && (
                <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                  onClick={() => { onAdvance(order.id, next); onClose(); }}
                  className="flex-1 flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-sm font-bold text-white"
                  style={{ background:"oklch(0.72 0.20 35)" }}>
                  <PiArrowRight size={14} />
                  Move to {STATUS_COLUMNS.find(c => c.id === next)?.label}
                </motion.button>
              )}
              <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                className="flex items-center gap-1.5 rounded-full px-4 py-2.5 font-sans text-sm font-bold border border-border/60 text-foreground/70 hover:text-foreground">
                <PiPrinter size={14} /> Print
              </motion.button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Schedule Test Drawer ─────────────────────────────────────────────────────

interface ScheduleForm {
  patientName: string; mrn: string; ward: string; room: string;
  testCode: string; priority: LabPriority; orderedBy: string; notes: string;
}

const BLANK_FORM: ScheduleForm = { patientName:"", mrn:"", ward:"", room:"", testCode:"", priority:"Routine", orderedBy:"", notes:"" };

function ScheduleTestDrawer({ open, onClose, onSubmit }: {
  open: boolean; onClose: () => void;
  onSubmit: (form: ScheduleForm) => void;
}) {
  const [form, setForm] = useState<ScheduleForm>(BLANK_FORM);
  const [testSearch, setTestSearch] = useState("");
  const [showTestDrop, setShowTestDrop] = useState(false);
  const [doctorSearch, setDoctorSearch] = useState("");
  const [showDoctorDrop, setShowDoctorDrop] = useState(false);

  const filteredTests = useMemo(() =>
    SAMPLE_TESTS.filter(t =>
      t.name.toLowerCase().includes(testSearch.toLowerCase()) ||
      t.code.toLowerCase().includes(testSearch.toLowerCase())
    ).slice(0, 8),
  [testSearch]);

  const filteredDoctors = useMemo(() =>
    DOCTORS.filter(d => d.toLowerCase().includes(doctorSearch.toLowerCase())),
  [doctorSearch]);

  const selectedTest = SAMPLE_TESTS.find(t => t.code === form.testCode);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(form);
    setForm(BLANK_FORM);
    setTestSearch("");
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          <motion.aside
            initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }}
            transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 w-[460px] max-w-full bg-background border-l border-border flex flex-col"
          >
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-border/50">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-0.5">Laboratory</p>
                <h2 className="font-display text-lg font-bold text-foreground">Schedule Lab Test</h2>
              </div>
              <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }} onClick={onClose}
                className="rounded-full p-2 hover:bg-foreground/8 text-foreground/50 hover:text-foreground">
                <PiX size={16} />
              </motion.button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Patient details */}
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-3">Patient Details</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block font-sans text-[9px] font-bold uppercase tracking-wide text-foreground/40 mb-1">Patient Name</label>
                    <input value={form.patientName} onChange={e => setForm(f => ({ ...f, patientName:e.target.value }))}
                      placeholder="Full name" required
                      className="w-full rounded-xl border border-border/60 bg-foreground/[0.03] px-3 py-2.5 font-sans text-sm text-foreground placeholder:text-foreground/25 focus:outline-none focus:ring-1 focus:ring-[oklch(0.72_0.20_35/0.5)]" />
                  </div>
                  <div>
                    <label className="block font-sans text-[9px] font-bold uppercase tracking-wide text-foreground/40 mb-1">MRN / Health ID</label>
                    <input value={form.mrn} onChange={e => setForm(f => ({ ...f, mrn:e.target.value }))}
                      placeholder="MRN-XXXX"
                      className="w-full rounded-xl border border-border/60 bg-foreground/[0.03] px-3 py-2.5 font-sans text-sm text-foreground placeholder:text-foreground/25 focus:outline-none focus:ring-1 focus:ring-[oklch(0.72_0.20_35/0.5)]" />
                  </div>
                  <div>
                    <label className="block font-sans text-[9px] font-bold uppercase tracking-wide text-foreground/40 mb-1">Room</label>
                    <input value={form.room} onChange={e => setForm(f => ({ ...f, room:e.target.value }))}
                      placeholder="Ward / Room"
                      className="w-full rounded-xl border border-border/60 bg-foreground/[0.03] px-3 py-2.5 font-sans text-sm text-foreground placeholder:text-foreground/25 focus:outline-none focus:ring-1 focus:ring-[oklch(0.72_0.20_35/0.5)]" />
                  </div>
                </div>
              </div>

              {/* Test selection */}
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40 mb-3">Test Details</p>
                <div className="relative mb-3">
                  <label className="block font-sans text-[9px] font-bold uppercase tracking-wide text-foreground/40 mb-1">Select Test</label>
                  <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-foreground/[0.03] px-3 py-2.5"
                    onClick={() => setShowTestDrop(true)}>
                    <PiMagnifyingGlass size={14} className="text-foreground/30" />
                    <input value={selectedTest ? `${selectedTest.name}` : testSearch}
                      onChange={e => { setTestSearch(e.target.value); setForm(f => ({ ...f, testCode:"" })); setShowTestDrop(true); }}
                      placeholder="Search by test name or code…"
                      className="flex-1 bg-transparent font-sans text-sm text-foreground placeholder:text-foreground/25 focus:outline-none" />
                  </div>
                  <AnimatePresence>
                    {showTestDrop && filteredTests.length > 0 && (
                      <motion.div initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:4 }}
                        transition={POP_SPRING}
                        className="absolute z-50 w-full top-full mt-1 rounded-2xl border border-border/60 bg-[var(--popover)] shadow-xl overflow-hidden">
                        {filteredTests.map(t => (
                          <button key={t.code} type="button"
                            onMouseDown={() => { setForm(f => ({ ...f, testCode:t.code })); setTestSearch(""); setShowTestDrop(false); }}
                            className="w-full flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-foreground/[0.04] text-left">
                            <div>
                              <p className="font-sans text-[11px] font-semibold text-foreground">{t.name}</p>
                              <p className="font-sans text-[9px] text-foreground/40">{t.sample}</p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="rounded-full px-2 py-0.5 font-mono text-[8px] font-bold bg-foreground/8 text-foreground/50">{t.code}</span>
                              <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-medium bg-foreground/5 text-foreground/40">{t.category}</span>
                            </div>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                {selectedTest && (
                  <div className="rounded-xl border border-border/50 px-3 py-2.5 flex items-center gap-3 mb-3 bg-foreground/[0.02]">
                    <span className="text-foreground/50">{CATEGORY_ICON[selectedTest.category]}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-sans text-[10.5px] font-bold text-foreground">{selectedTest.name}</p>
                      <p className="font-sans text-[9px] text-foreground/40">{selectedTest.category} · Sample: {selectedTest.sample}</p>
                    </div>
                  </div>
                )}
                <div>
                  <label className="block font-sans text-[9px] font-bold uppercase tracking-wide text-foreground/40 mb-1">Priority</label>
                  <div className="flex gap-2">
                    {(["Routine","ASAP","STAT"] as LabPriority[]).map(p => (
                      <button key={p} type="button"
                        onClick={() => setForm(f => ({ ...f, priority:p }))}
                        className="flex-1 rounded-full py-2 font-sans text-[10px] font-bold border transition-colors"
                        style={{
                          borderColor: form.priority === p ? PRIORITY_COLOR[p] : "oklch(0.5 0 0 / 0.15)",
                          background:  form.priority === p ? `${PRIORITY_COLOR[p]}18` : "transparent",
                          color:       form.priority === p ? PRIORITY_COLOR[p] : "oklch(0.5 0 0 / 0.5)",
                        }}>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Ordered by */}
              <div className="relative">
                <label className="block font-sans text-[9px] font-bold uppercase tracking-wide text-foreground/40 mb-1">Ordered by (Physician)</label>
                <input value={form.orderedBy || doctorSearch}
                  onChange={e => { setDoctorSearch(e.target.value); setForm(f => ({ ...f, orderedBy:"" })); setShowDoctorDrop(true); }}
                  onFocus={() => setShowDoctorDrop(true)}
                  placeholder="Search physician…"
                  className="w-full rounded-xl border border-border/60 bg-foreground/[0.03] px-3 py-2.5 font-sans text-sm text-foreground placeholder:text-foreground/25 focus:outline-none focus:ring-1 focus:ring-[oklch(0.72_0.20_35/0.5)]" />
                <AnimatePresence>
                  {showDoctorDrop && filteredDoctors.length > 0 && !form.orderedBy && (
                    <motion.div initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:4 }}
                      transition={POP_SPRING}
                      className="absolute z-50 w-full top-full mt-1 rounded-2xl border border-border/60 bg-[var(--popover)] shadow-xl overflow-hidden">
                      {filteredDoctors.map(d => (
                        <button key={d} type="button"
                          onMouseDown={() => { setForm(f => ({ ...f, orderedBy:d })); setDoctorSearch(""); setShowDoctorDrop(false); }}
                          className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-foreground/[0.04] text-left">
                          <PiUser size={12} className="text-foreground/30" />
                          <p className="font-sans text-[11px] text-foreground">{d}</p>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Notes */}
              <div>
                <label className="block font-sans text-[9px] font-bold uppercase tracking-wide text-foreground/40 mb-1">Clinical Notes (optional)</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes:e.target.value }))}
                  rows={3} placeholder="Clinical context or special instructions…"
                  className="w-full rounded-xl border border-border/60 bg-foreground/[0.03] px-3 py-2.5 font-sans text-sm text-foreground placeholder:text-foreground/25 focus:outline-none focus:ring-1 focus:ring-[oklch(0.72_0.20_35/0.5)] resize-none" />
              </div>
            </form>

            <div className="px-6 py-4 border-t border-border/50 flex gap-2">
              <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }} onClick={onClose}
                className="rounded-full px-5 py-2.5 font-sans text-sm font-bold border border-border/60 text-foreground/70 hover:text-foreground">
                Cancel
              </motion.button>
              <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                onClick={() => { onSubmit(form); setForm(BLANK_FORM); setTestSearch(""); onClose(); }}
                disabled={!form.testCode || !form.patientName}
                className="flex-1 flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-sm font-bold text-white disabled:opacity-40"
                style={{ background:"oklch(0.72 0.20 35)" }}>
                <PiCalendarCheck size={14} /> Schedule Test
              </motion.button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Patient Search Panel ─────────────────────────────────────────────────────

function PatientSearchPanel({ orders, onSelect }: { orders: LabOrder[]; onSelect: (o: LabOrder) => void }) {
  const [query, setQuery] = useState("");
  const grouped = useMemo(() => {
    const q = query.toLowerCase();
    const filtered = q
      ? orders.filter(o => o.patientName.toLowerCase().includes(q) || o.mrn.toLowerCase().includes(q))
      : orders;
    const map = new Map<string, LabOrder[]>();
    filtered.forEach(o => {
      const key = o.patientId;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(o);
    });
    return map;
  }, [orders, query]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-foreground/[0.03] px-4 py-2.5">
        <PiMagnifyingGlass size={15} className="text-foreground/35" />
        <input value={query} onChange={e => setQuery(e.target.value)}
          placeholder="Search by patient name or MRN…"
          className="flex-1 bg-transparent font-sans text-sm text-foreground placeholder:text-foreground/30 focus:outline-none" />
        {query && <button onClick={() => setQuery("")}><PiX size={14} className="text-foreground/30" /></button>}
      </div>

      {grouped.size === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border/40 py-16 text-foreground/25">
          <PiMagnifyingGlass size={28} />
          <p className="font-sans text-sm">No patients found</p>
        </div>
      ) : (
        Array.from(grouped.entries()).map(([, patientOrders]) => {
          const p = patientOrders[0];
          const hasCrit = patientOrders.some(o => o.hasCritical);
          return (
            <div key={p.patientId} className="rounded-2xl border border-border/60 overflow-hidden">
              {/* Patient header */}
              <div className="flex items-center justify-between px-4 py-3 bg-foreground/[0.02] border-b border-border/40">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center font-sans text-xs font-black text-white"
                    style={{ background:"oklch(0.72 0.20 35)" }}>
                    {p.patientName.split(" ").map(n => n[0]).join("").slice(0,2)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-sans text-sm font-bold text-foreground">{p.patientName}</p>
                      {hasCrit && <span className="rounded-full px-1.5 py-0.5 font-sans text-[7.5px] font-black uppercase" style={{ background:"oklch(0.65 0.22 25/0.15)", color:"oklch(0.65 0.22 25)" }}>⚠ Critical</span>}
                    </div>
                    <p className="font-mono text-[9px] text-foreground/40">{p.mrn} · {p.age}y · {p.ward} · {p.room}</p>
                  </div>
                </div>
                <span className="rounded-full px-2.5 py-1 font-mono text-[9px] font-black bg-foreground/8 text-foreground/50">
                  {patientOrders.length} test{patientOrders.length > 1 ? "s" : ""}
                </span>
              </div>
              {/* Tests */}
              <div className="divide-y divide-border/30">
                {patientOrders.map(o => (
                  <div key={o.id} onClick={() => onSelect(o)}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-foreground/[0.03] cursor-pointer transition-colors group">
                    <div className="flex items-center gap-2.5">
                      <span className="text-foreground/40">{CATEGORY_ICON[o.category]}</span>
                      <div>
                        <p className="font-sans text-[10.5px] font-semibold text-foreground group-hover:text-[oklch(0.72_0.20_35)] transition-colors">{o.testName}</p>
                        <p className="font-sans text-[9px] text-foreground/35">{o.id} · {o.orderedAt}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge p={o.priority} />
                      <StatusBadge s={o.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

// ─── List View ────────────────────────────────────────────────────────────────

function ListView({ orders, onSelect }: { orders: LabOrder[]; onSelect: (o: LabOrder) => void }) {
  return (
    <div className="rounded-2xl border border-border/60 overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border/40 bg-foreground/[0.02]">
            {["Order ID","Patient","Test","Category","Priority","Status","Ordered By","Time",""].map(h => (
              <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/35">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/30">
          {orders.map(o => (
            <motion.tr key={o.id} onClick={() => onSelect(o)}
              whileHover={{ backgroundColor:"oklch(0.72 0.20 35 / 0.03)" }}
              className="cursor-pointer transition-colors">
              <td className="px-4 py-3">
                <p className="font-mono text-[9.5px] font-bold text-foreground/60">{o.id}</p>
              </td>
              <td className="px-4 py-3">
                <p className="font-sans text-[10.5px] font-semibold text-foreground">{o.patientName}</p>
                <p className="font-mono text-[8.5px] text-foreground/35">{o.mrn}</p>
              </td>
              <td className="px-4 py-3 max-w-[160px]">
                <p className="font-sans text-[10.5px] text-foreground/80 truncate">{o.testName}</p>
              </td>
              <td className="px-4 py-3">
                <span className="font-sans text-[9px] text-foreground/50">{o.category}</span>
              </td>
              <td className="px-4 py-3"><PriorityBadge p={o.priority} /></td>
              <td className="px-4 py-3"><StatusBadge s={o.status} /></td>
              <td className="px-4 py-3">
                <p className="font-sans text-[9.5px] text-foreground/55">{o.orderedBy.replace("Dr. ","Dr.")}</p>
              </td>
              <td className="px-4 py-3">
                <p className="font-sans text-[9px] text-foreground/35">{timeSince(o.orderedAt)}</p>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1">
                  {o.result && <PiEye size={13} className="text-foreground/35 hover:text-foreground/70" />}
                  {o.hasCritical && <PiWarning size={13} style={{ color:"oklch(0.65 0.22 25)" }} />}
                </div>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type Tab = "kanban" | "all" | "patients";

function useClock() {
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", second:"2-digit" })
  );
  useEffect(() => {
    const t = setInterval(() => setClock(new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", second:"2-digit" })), 1000);
    return () => clearInterval(t);
  }, []);
  return clock;
}

export default function LaboratoryPage() {
  const clock = useClock();
  const [orders, setOrders] = useState<LabOrder[]>(SEED_ORDERS);
  const [tab, setTab] = useState<Tab>("kanban");
  const [filterSearch, setFilterSearch] = useState("");
  const [filterPriority, setFilterPriority] = useState<LabPriority | "">("");
  const [filterCategory, setFilterCategory] = useState<LabCategory | "">("");
  const [selectedOrder, setSelectedOrder] = useState<LabOrder | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const filtered = useMemo(() => {
    let list = orders;
    if (filterSearch) {
      const q = filterSearch.toLowerCase();
      list = list.filter(o =>
        o.patientName.toLowerCase().includes(q) ||
        o.mrn.toLowerCase().includes(q) ||
        o.testName.toLowerCase().includes(q) ||
        o.testCode.toLowerCase().includes(q)
      );
    }
    if (filterPriority) list = list.filter(o => o.priority === filterPriority);
    if (filterCategory) list = list.filter(o => o.category === filterCategory);
    return list;
  }, [orders, filterSearch, filterPriority, filterCategory]);

  const kpi = useMemo(() => ({
    total:    orders.length,
    pending:  orders.filter(o => ["ordered","collected","processing"].includes(o.status)).length,
    resulted: orders.filter(o => ["resulted","verified"].includes(o.status)).length,
    critical: orders.filter(o => o.hasCritical).length,
    stat:     orders.filter(o => o.priority === "STAT").length,
    dispatched:orders.filter(o => o.status === "dispatched").length,
  }), [orders]);

  function handleAdvance(id: string, next: LabStatus) {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status:next } : o));
  }

  function handleSchedule(form: ScheduleForm) {
    const test = SAMPLE_TESTS.find(t => t.code === form.testCode);
    if (!test) return;
    const newOrder: LabOrder = {
      id: `LB${String(orders.length + 1).padStart(3,"0")}`,
      patientId: `P${Date.now()}`,
      patientName: form.patientName,
      mrn: form.mrn || "MRN-NEW",
      age: 0,
      ward: form.ward || "—",
      room: form.room || "—",
      testName: test.name,
      testCode: test.code,
      category: test.category,
      priority: form.priority,
      orderedBy: form.orderedBy || "—",
      orderedAt: new Date().toISOString().slice(0,16).replace("T"," "),
      status: "ordered",
      sampleType: test.sample,
      notes: form.notes,
      attachments: [],
    };
    setOrders(prev => [newOrder, ...prev]);
  }

  function openDetail(o: LabOrder) {
    setSelectedOrder(o);
    setDetailOpen(true);
  }

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id:"kanban",   label:"Kanban Board", icon:<PiKanban size={13} /> },
    { id:"all",      label:"All Tests",    icon:<PiListBullets size={13} /> },
    { id:"patients", label:"By Patient",   icon:<PiUser size={13} /> },
  ];

  return (
    <div className="flex flex-col gap-0 min-h-screen bg-background">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-6 pt-5 pb-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Diagnostics › Laboratory
          </p>
          <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
            Laboratory Information System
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
            <PiArrowsClockwise size={13} /> Refresh
          </motion.button>
          <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
            onClick={() => setScheduleOpen(true)}
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
            style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
            <PiPlus size={14} /> Schedule Test
          </motion.button>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="flex gap-2.5 px-6 pb-4 overflow-x-auto">
        <KpiChip label="Total Today"  value={kpi.total}     sub="lab orders" />
        <KpiChip label="Pending"      value={kpi.pending}   sub="in queue"     accent="oklch(0.65 0.18 80)" />
        <KpiChip label="Results Ready" value={kpi.resulted} sub="awaiting dispatch" accent="oklch(0.65 0.22 145)" />
        <KpiChip label="Critical"     value={kpi.critical}  sub="critical values"   accent="oklch(0.65 0.22 25)" />
        <KpiChip label="STAT Orders"  value={kpi.stat}      sub="high priority"     accent="oklch(0.72 0.20 35)" />
        <KpiChip label="Dispatched"   value={kpi.dispatched} sub="reported today"   accent="oklch(0.65 0.22 155)" />
      </div>

      {/* ── Search & Filters ── */}
      <div className="flex items-center gap-2 px-6 pb-4 flex-wrap">
        <div className="flex items-center gap-2 flex-1 min-w-[220px] rounded-2xl border border-border/60 bg-foreground/[0.03] px-4 py-2">
          <PiMagnifyingGlass size={14} className="text-foreground/35" />
          <input value={filterSearch} onChange={e => setFilterSearch(e.target.value)}
            placeholder="Search test, patient, MRN…"
            className="flex-1 bg-transparent font-sans text-sm text-foreground placeholder:text-foreground/30 focus:outline-none" />
          {filterSearch && <button onClick={() => setFilterSearch("")}><PiX size={12} className="text-foreground/30" /></button>}
        </div>
        <select value={filterPriority} onChange={e => setFilterPriority(e.target.value as LabPriority | "")}
          className="rounded-2xl border border-border/60 bg-[var(--popover)] px-3 py-2 font-sans text-[11px] text-foreground/70 focus:outline-none cursor-pointer">
          <option value="">All Priorities</option>
          {(["STAT","ASAP","Routine"] as LabPriority[]).map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={filterCategory} onChange={e => setFilterCategory(e.target.value as LabCategory | "")}
          className="rounded-2xl border border-border/60 bg-[var(--popover)] px-3 py-2 font-sans text-[11px] text-foreground/70 focus:outline-none cursor-pointer">
          <option value="">All Categories</option>
          {(["Hematology","Biochemistry","Microbiology","Immunology","Pathology","Coagulation","Hormones","Genetics"] as LabCategory[]).map(c =>
            <option key={c} value={c}>{c}</option>
          )}
        </select>
        {(filterPriority || filterCategory) && (
          <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
            onClick={() => { setFilterPriority(""); setFilterCategory(""); }}
            className="flex items-center gap-1 rounded-full px-3 py-2 font-sans text-[10px] font-bold border border-border/50 text-foreground/50 hover:text-foreground">
            <PiX size={10} /> Clear filters
          </motion.button>
        )}
      </div>

      {/* ── Tabs ── */}
      <div className="flex items-center gap-1 px-6 pb-4">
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
        <span className="ml-2 font-mono text-[9px] text-foreground/30">{filtered.length} results</span>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 px-6 pb-8">
        <AnimatePresence mode="wait">
          {tab === "kanban" && (
            <motion.div key="kanban" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
              className="flex gap-3 overflow-x-auto pb-4" style={{ minHeight:"50vh" }}>
              {STATUS_COLUMNS.map(col => (
                <KanbanColumn key={col.id} col={col}
                  orders={filtered.filter(o => o.status === col.id)}
                  onCard={openDetail} />
              ))}
            </motion.div>
          )}
          {tab === "all" && (
            <motion.div key="all" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <ListView orders={filtered} onSelect={openDetail} />
            </motion.div>
          )}
          {tab === "patients" && (
            <motion.div key="patients" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}>
              <PatientSearchPanel orders={filtered} onSelect={openDetail} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Drawers ── */}
      <ResultDetailDrawer
        order={selectedOrder}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        onAdvance={handleAdvance}
      />
      <ScheduleTestDrawer
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        onSubmit={handleSchedule}
      />
    </div>
  );
}
