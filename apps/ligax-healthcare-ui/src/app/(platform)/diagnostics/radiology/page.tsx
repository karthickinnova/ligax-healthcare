"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiMagnifyingGlass, PiX, PiPlus, PiArrowRight,
  PiWarning, PiCheckCircle, PiClock, PiPrinter,
  PiUser, PiCalendarCheck, PiDownloadSimple, PiArrowsClockwise,
  PiListBullets, PiKanban, PiCheck, PiCaretDown,
  PiArrowLeft, PiArrowsOut, PiArrowsIn,
  PiPencilSimpleLine, PiRuler, PiCircle, PiArrowCounterClockwise,
  PiArrowClockwise, PiBracketsSquare,
  PiFilePdf, PiFloppyDisk, PiSeal, PiMonitor,
  PiBroadcast, PiRows, PiColumns, PiScreencast,
  PiArrowUpRight, PiTag, PiSpinnerGap,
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

// ─── Types ────────────────────────────────────────────────────────────────────

type Modality    = "CT" | "MRI" | "X-Ray" | "Ultrasound" | "PET-CT" | "Echo" | "Mammography" | "Fluoroscopy";
type StudyStatus = "pending" | "assigned" | "in-progress" | "draft" | "final" | "critical";
type Priority    = "STAT" | "ASAP" | "Routine";
type SignatureTier = "SES" | "AES" | "QES" | "Digital";

interface RadiologyReport {
  technique: string;
  findings: string;
  impression: string;
  isCritical: boolean;
  signatureType: SignatureTier;
  status: "draft" | "final";
  reportedBy: string;
  reportedAt: string;
}

interface RadiologyStudy {
  id: string;
  patientName: string;
  mrn: string;
  dob: string;
  age: number;
  gender: string;
  ward: string;
  room: string;
  modality: Modality;
  studyDescription: string;
  bodyPart: string;
  indication: string;
  orderedBy: string;
  orderedAt: string;
  priority: Priority;
  status: StudyStatus;
  assignedTo?: string;
  accessionNo: string;
  studyUID: string;
  seriesCount: number;
  imageCount: number;
  report?: RadiologyReport;
  hasCritical?: boolean;
  contrastUsed?: boolean;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const RADIOLOGISTS = [
  "Dr. Neha Agarwal","Dr. Marcus Chen","Dr. Fatima Khalid",
  "Dr. James Whitfield","Dr. Priya Subramaniam",
];

const REPORT_TEMPLATES: Record<Modality, string[]> = {
  "CT":           ["CT Chest — Standard","CT Chest — PE Protocol","CT Abdomen & Pelvis","CT Brain Non-Contrast","CT Brain with Contrast","CT Angiography — Aorta","CT KUB","HRCT Chest — ILD Protocol","CT Neck — Soft Tissue"],
  "MRI":          ["MRI Brain — Routine","MRI Brain — Stroke Protocol","MRI Spine — Lumbar","MRI Spine — Cervical","MRI Knee","MRI Shoulder","MRI Abdomen — Liver","MRI Pelvis","MRI Brachial Plexus"],
  "X-Ray":        ["Chest PA View","Chest AP View","Chest Lateral","Abdomen Erect & Supine","Pelvis AP","Spine AP & Lateral","Extremity — Long Bone","Skull AP & Lateral"],
  "Ultrasound":   ["USG Abdomen — Whole","USG Liver & Biliary","USG Kidney & Urinary","USG Thyroid","USG Pelvis — Female","USG Scrotal","USG Obstetric — 1st Trimester","Doppler — Venous Lower Limb"],
  "PET-CT":       ["PET-CT Whole Body — FDG","PET-CT Brain","PET-CT Restaging"],
  "Echo":         ["2D Echo — Standard","Stress Echo","Transesophageal Echo","Doppler Echo"],
  "Mammography":  ["Mammography Bilateral — Screening","Mammography — Diagnostic","Tomosynthesis"],
  "Fluoroscopy":  ["Barium Swallow","Barium Enema","IVU — Intravenous Urogram","Myelogram"],
};

const MODALITY_COLOR: Record<Modality, string> = {
  "CT":          "oklch(0.65 0.18 230)",
  "MRI":         "oklch(0.65 0.20 290)",
  "X-Ray":       "oklch(0.65 0.16 200)",
  "Ultrasound":  "oklch(0.65 0.20 165)",
  "PET-CT":      "oklch(0.65 0.22 50)",
  "Echo":        "oklch(0.65 0.22 25)",
  "Mammography": "oklch(0.65 0.18 320)",
  "Fluoroscopy": "oklch(0.65 0.15 90)",
};

const PRIORITY_COLOR: Record<Priority, string> = {
  STAT:"oklch(0.65 0.22 25)",
  ASAP:"oklch(0.70 0.18 60)",
  Routine:"oklch(0.60 0.10 250)",
};

const STATUS_META: Record<StudyStatus, { label: string; color: string }> = {
  "pending":     { label:"Pending",     color:"oklch(0.55 0.10 250)" },
  "assigned":    { label:"Assigned",    color:"oklch(0.60 0.16 200)" },
  "in-progress": { label:"In Progress", color:"oklch(0.65 0.18 80)" },
  "draft":       { label:"Draft Report",color:"oklch(0.65 0.18 290)" },
  "final":       { label:"Final",       color:"oklch(0.65 0.22 145)" },
  "critical":    { label:"Critical",    color:"oklch(0.65 0.22 25)" },
};

const SEED_STUDIES: RadiologyStudy[] = [
  {
    id:"RD001", patientName:"Kamala Devi",    mrn:"DGN-2026-904789", dob:"1958-03-14", age:68, gender:"F",
    ward:"Cardiology", room:"Cardio-3", modality:"CT", studyDescription:"HRCT Chest — PE Protocol",
    bodyPart:"Chest", indication:"Chest pain, dyspnoea, elevated D-Dimer",
    orderedBy:"Dr. Priya Ramesh", orderedAt:"2026-05-21 08:00",
    priority:"STAT", status:"draft", assignedTo:"Dr. Neha Agarwal",
    accessionNo:"ACC-2026-00128", studyUID:"1.2.840.10008.5.1.4.1.1.2.1",
    seriesCount:4, imageCount:312, hasCritical:true, contrastUsed:true,
    report:{
      technique:"HRCT chest performed in supine position using 64-slice MDCT. Intravenous contrast (Omnipaque 350) administered at 3 mL/s. Thin-section axial images at 1mm, coronal and sagittal reconstructions.",
      findings:"Filling defect identified in right main pulmonary artery extending into right upper lobe branch. No saddle embolism. Right lower lobe subsegmental atelectasis. Mild pleural effusion right side. Heart size normal. No pneumothorax.",
      impression:"Acute Pulmonary Embolism — right main pulmonary artery. Recommend immediate anticoagulation therapy. Correlate with Wells score and clinical picture.",
      isCritical:true, signatureType:"AES", status:"draft",
      reportedBy:"Dr. Neha Agarwal", reportedAt:"2026-05-21 09:30",
    },
  },
  {
    id:"RD002", patientName:"James O'Brien",  mrn:"MRN-4521", dob:"1959-06-22", age:67, gender:"M",
    ward:"Cardiac ICU", room:"ICU-1", modality:"X-Ray", studyDescription:"Chest PA View",
    bodyPart:"Chest", indication:"Cardiomegaly assessment, post-diuresis",
    orderedBy:"Dr. Arjun Mehta", orderedAt:"2026-05-21 07:30",
    priority:"Routine", status:"final", assignedTo:"Dr. Marcus Chen",
    accessionNo:"ACC-2026-00119", studyUID:"1.2.840.10008.5.1.4.1.1.1",
    seriesCount:1, imageCount:2,
    report:{
      technique:"PA chest radiograph taken in standing position at full inspiration.",
      findings:"Cardiomegaly — CTR 0.58. Bilateral perihilar haziness and Kerley B lines consistent with pulmonary venous hypertension. No pneumothorax. No pleural effusion. Costophrenic angles clear.",
      impression:"Cardiomegaly with features of mild pulmonary venous hypertension. Correlate clinically. Suggest repeat post-diuretic therapy.",
      isCritical:false, signatureType:"SES", status:"final",
      reportedBy:"Dr. Marcus Chen", reportedAt:"2026-05-21 08:10",
    },
  },
  {
    id:"RD003", patientName:"Aiko Tanaka",     mrn:"MRN-8834", dob:"1987-09-05", age:39, gender:"F",
    ward:"General Medicine", room:"Gen-4C", modality:"Ultrasound", studyDescription:"USG Thyroid",
    bodyPart:"Neck", indication:"Palpable nodule right lobe thyroid",
    orderedBy:"Dr. Elena Kovacs", orderedAt:"2026-05-21 09:00",
    priority:"Routine", status:"in-progress", assignedTo:"Dr. Priya Subramaniam",
    accessionNo:"ACC-2026-00131", studyUID:"1.2.840.10008.5.1.4.1.1.6.1",
    seriesCount:3, imageCount:24, contrastUsed:false,
  },
  {
    id:"RD004", patientName:"Rajiv Sharma",   mrn:"MRN-3308", dob:"1965-11-30", age:61, gender:"M",
    ward:"Cardiology", room:"Cardio-4A", modality:"MRI", studyDescription:"MRI Brain — Stroke Protocol",
    bodyPart:"Brain", indication:"New onset left hemiplegia, NIHSS 8",
    orderedBy:"Dr. Omar Al-Farsi", orderedAt:"2026-05-21 10:30",
    priority:"STAT", status:"assigned", assignedTo:"Dr. Fatima Khalid",
    accessionNo:"ACC-2026-00137", studyUID:"1.2.840.10008.5.1.4.1.1.4",
    seriesCount:6, imageCount:480, hasCritical:true, contrastUsed:true,
  },
  {
    id:"RD005", patientName:"Carlos Rivera",  mrn:"MRN-4012", dob:"1970-04-17", age:56, gender:"M",
    ward:"Cardiology", room:"Cardio-5B", modality:"Echo", studyDescription:"2D Echo — Standard",
    bodyPart:"Heart", indication:"Assess EF, valvular disease post-NSTEMI",
    orderedBy:"Dr. Priya Ramesh", orderedAt:"2026-05-21 11:00",
    priority:"ASAP", status:"pending", assignedTo:undefined,
    accessionNo:"ACC-2026-00142", studyUID:"1.2.840.10008.5.1.4.1.1.6.1.2",
    seriesCount:0, imageCount:0,
  },
  {
    id:"RD006", patientName:"Sophia Müller",  mrn:"MRN-5578", dob:"1982-07-12", age:44, gender:"F",
    ward:"General Medicine", room:"Gen-3A", modality:"CT", studyDescription:"CT Abdomen & Pelvis",
    bodyPart:"Abdomen", indication:"Acute abdominal pain, elevated WBC, r/o appendicitis",
    orderedBy:"Dr. James Wei", orderedAt:"2026-05-21 09:45",
    priority:"ASAP", status:"final", assignedTo:"Dr. Neha Agarwal",
    accessionNo:"ACC-2026-00133", studyUID:"1.2.840.10008.5.1.4.1.1.2.2",
    seriesCount:3, imageCount:228, contrastUsed:true,
    report:{
      technique:"Triple-phase CT abdomen and pelvis post-IV contrast (Omnipaque 300, 100mL).",
      findings:"Normal appearing appendix. Mild free fluid in pelvis. Moderate hepatomegaly. No bowel obstruction. No lymphadenopathy. Kidneys normal.",
      impression:"No evidence of acute appendicitis. Mild pelvic ascites — non-specific. Hepatomegaly — correlate with LFTs.",
      isCritical:false, signatureType:"SES", status:"final",
      reportedBy:"Dr. Neha Agarwal", reportedAt:"2026-05-21 11:20",
    },
  },
  {
    id:"RD007", patientName:"Emmanuel Osei",  mrn:"MRN-1177", dob:"1964-02-28", age:62, gender:"M",
    ward:"General Medicine", room:"Gen-1A", modality:"X-Ray", studyDescription:"Chest PA View",
    bodyPart:"Chest", indication:"Cough, fever, r/o pneumonia",
    orderedBy:"Dr. Omar Al-Farsi", orderedAt:"2026-05-21 10:00",
    priority:"Routine", status:"pending",
    accessionNo:"ACC-2026-00136", studyUID:"1.2.840.10008.5.1.4.1.1.1.2",
    seriesCount:0, imageCount:0,
  },
  {
    id:"RD008", patientName:"Meera Pillai",   mrn:"MRN-2290", dob:"1972-08-03", age:54, gender:"F",
    ward:"General Medicine", room:"Gen-2B", modality:"Ultrasound", studyDescription:"USG Abdomen — Whole",
    bodyPart:"Abdomen", indication:"Fatty liver surveillance, HbA1c 9.2",
    orderedBy:"Dr. Omar Al-Farsi", orderedAt:"2026-05-21 07:00",
    priority:"Routine", status:"final", assignedTo:"Dr. James Whitfield",
    accessionNo:"ACC-2026-00112", studyUID:"1.2.840.10008.5.1.4.1.1.6.1.3",
    seriesCount:2, imageCount:48,
    report:{
      technique:"B-mode USG abdomen performed with 3.5 MHz convex probe.",
      findings:"Liver mildly enlarged (15.8 cm). Diffusely increased echogenicity consistent with fatty infiltration. No focal lesion. CBD 4mm. GB — contracted, no stones. Spleen 10.2cm. Kidneys normal. No ascites.",
      impression:"Grade II Fatty Liver (NAFLD). No focal hepatic lesion. Correlate with LFTs and BMI.",
      isCritical:false, signatureType:"SES", status:"final",
      reportedBy:"Dr. James Whitfield", reportedAt:"2026-05-21 08:45",
    },
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeSince(ts: string) {
  const diff = (Date.now() - new Date(ts).getTime()) / 60000;
  if (diff < 60) return `${Math.round(diff)}m ago`;
  if (diff < 1440) return `${Math.round(diff / 60)}h ago`;
  return `${Math.round(diff / 1440)}d ago`;
}

// ─── Badges ───────────────────────────────────────────────────────────────────

function ModalityBadge({ m }: { m: Modality }) {
  const c = MODALITY_COLOR[m];
  return (
    <span className="rounded-full px-2.5 py-0.5 font-mono text-[8.5px] font-black tracking-wide"
      style={{ background:`${c}20`, color:c, border:`1px solid ${c}30` }}>{m}</span>
  );
}
function PriorityBadge({ p }: { p: Priority }) {
  const c = PRIORITY_COLOR[p];
  return (
    <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-black uppercase tracking-wide"
      style={{ background:`${c}20`, color:c, border:`1px solid ${c}30` }}>{p}</span>
  );
}
function StatusBadge({ s }: { s: StudyStatus }) {
  const m = STATUS_META[s];
  return (
    <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold"
      style={{ background:`${m.color}18`, color:m.color, border:`1px solid ${m.color}28` }}>{m.label}</span>
  );
}

// ─── KPI Chip ─────────────────────────────────────────────────────────────────

function KpiChip({ label, value, sub, accent }: { label:string; value:number|string; sub?:string; accent?:string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl px-4 py-3 border border-border/60 bg-background/80 min-w-[110px]">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/45">{label}</p>
      <p className="font-mono text-xl font-black text-foreground" style={accent ? { color:accent } : {}}>{value}</p>
      {sub && <p className="font-sans text-[9px] text-foreground/35">{sub}</p>}
    </div>
  );
}

// ─── DICOM Viewer Simulation ──────────────────────────────────────────────────

const ANATOMY_SVG: Record<string, string> = {
  Chest: `<svg viewBox="0 0 300 380" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="150" cy="190" rx="110" ry="145" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="2"/>
    <path d="M95 130 C85 100 95 70 120 65 C130 62 140 68 150 80 C160 68 170 62 180 65 C205 70 215 100 205 130" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
    <path d="M120 140 C115 160 112 185 114 200 C116 215 130 228 150 230 C170 228 184 215 186 200 C188 185 185 160 180 140" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
    <path d="M125 145 C110 150 100 165 102 180 C103 190 110 198 118 200" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
    <path d="M175 145 C190 150 200 165 198 180 C197 190 190 198 182 200" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
    <ellipse cx="117" cy="195" rx="22" ry="35" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.15)" stroke-width="1" stroke-dasharray="3 2"/>
    <ellipse cx="183" cy="195" rx="22" ry="35" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.15)" stroke-width="1" stroke-dasharray="3 2"/>
    <ellipse cx="150" cy="190" rx="16" ry="22" fill="rgba(255,80,80,0.12)" stroke="rgba(255,80,80,0.3)" stroke-width="1.5"/>
    <path d="M142 185 C142 180 148 176 150 182 C152 176 158 180 158 185 C158 194 150 202 150 202 C150 202 142 194 142 185Z" fill="rgba(255,80,80,0.25)" stroke="rgba(255,80,80,0.4)" stroke-width="1"/>
    <line x1="150" y1="60" x2="150" y2="320" stroke="rgba(255,255,255,0.05)" stroke-width="1" stroke-dasharray="4 4"/>
    <text x="8" y="20" fill="rgba(255,255,255,0.35)" font-family="monospace" font-size="9">R</text>
    <text x="280" y="20" fill="rgba(255,255,255,0.35)" font-family="monospace" font-size="9">L</text>
  </svg>`,
  Brain: `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="150" cy="140" rx="105" ry="95" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="2"/>
    <path d="M45 140 C45 75 150 40 150 40 C150 40 255 75 255 140 C255 210 205 240 150 245 C95 240 45 210 45 140Z" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
    <path d="M150 40 C150 40 150 245 150 245" stroke="rgba(255,255,255,0.07)" stroke-width="1" stroke-dasharray="3 3"/>
    <path d="M70 100 C85 80 115 70 140 78" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
    <path d="M80 130 C90 115 110 108 135 110" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
    <path d="M75 160 C88 145 108 140 135 142" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
    <path d="M230 100 C215 80 185 70 160 78" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
    <path d="M220 130 C210 115 190 108 165 110" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
    <path d="M225 160 C212 145 192 140 165 142" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
    <ellipse cx="102" cy="150" rx="30" ry="38" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    <ellipse cx="198" cy="150" rx="30" ry="38" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    <text x="8" y="20" fill="rgba(255,255,255,0.35)" font-family="monospace" font-size="9">R</text>
    <text x="278" y="20" fill="rgba(255,255,255,0.35)" font-family="monospace" font-size="9">L</text>
  </svg>`,
  Abdomen: `<svg viewBox="0 0 300 380" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="150" cy="200" rx="105" ry="145" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="2"/>
    <ellipse cx="130" cy="160" rx="55" ry="38" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.13)" stroke-width="1.5"/>
    <ellipse cx="165" cy="180" rx="18" ry="24" fill="rgba(255,150,50,0.08)" stroke="rgba(255,150,50,0.2)" stroke-width="1"/>
    <path d="M145 200 C145 190 155 185 155 195 C165 180 175 190 168 205 C162 220 148 228 148 228 C148 228 138 218 145 200Z" fill="rgba(255,80,80,0.1)" stroke="rgba(255,80,80,0.25)" stroke-width="1"/>
    <path d="M90 230 C90 215 95 208 100 205 C115 198 135 200 140 208" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
    <path d="M210 230 C210 215 205 208 200 205 C185 198 165 200 160 208" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
    <ellipse cx="108" cy="195" rx="20" ry="22" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.1)" stroke-width="1" stroke-dasharray="3 2"/>
    <ellipse cx="192" cy="195" rx="20" ry="22" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.1)" stroke-width="1" stroke-dasharray="3 2"/>
    <ellipse cx="150" cy="255" rx="35" ry="30" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.09)" stroke-width="1"/>
  </svg>`,
  Heart: `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
    <path d="M150 240 C60 175 40 120 55 88 C70 56 105 50 130 68 C140 74 148 82 150 90 C152 82 160 74 170 68 C195 50 230 56 245 88 C260 120 240 175 150 240Z" fill="rgba(255,80,80,0.1)" stroke="rgba(255,80,80,0.3)" stroke-width="2"/>
    <path d="M130 140 L130 100 L170 100 L170 140 M130 140 L110 140 L110 180 L190 180 L190 140 L170 140" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
    <path d="M120 140 C120 130 125 125 130 128" fill="none" stroke="rgba(255,80,80,0.4)" stroke-width="1.5"/>
    <path d="M180 140 C180 130 175 125 170 128" fill="none" stroke="rgba(255,80,80,0.4)" stroke-width="1.5"/>
    <line x1="70" y1="30" x2="245" y2="30" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>
    <polyline points="70,30 90,20 110,35 130,18 150,30 170,22 190,32 210,18 230,30" fill="none" stroke="rgba(0,220,120,0.4)" stroke-width="1.5"/>
    <text x="8" y="20" fill="rgba(255,255,255,0.35)" font-family="monospace" font-size="9">ECG</text>
  </svg>`,
  Neck: `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
    <rect x="115" y="30" width="70" height="120" rx="35" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
    <ellipse cx="150" cy="165" rx="45" ry="30" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
    <ellipse cx="150" cy="168" rx="28" ry="18" fill="rgba(255,150,50,0.08)" stroke="rgba(255,150,50,0.25)" stroke-width="1.5"/>
    <ellipse cx="162" cy="158" rx="9" ry="11" fill="rgba(255,150,50,0.12)" stroke="rgba(255,150,50,0.4)" stroke-width="1.5" stroke-dasharray="2 1"/>
    <line x1="150" y1="50" x2="150" y2="190" stroke="rgba(255,255,255,0.06)" stroke-width="1" stroke-dasharray="3 3"/>
    <text x="10" y="280" fill="rgba(255,150,50,0.7)" font-family="monospace" font-size="8">NODULE 0.9cm</text>
  </svg>`,
};

function DicomViewer({ study, layout }: { study: RadiologyStudy; layout: "1x1"|"1x2"|"2x2" }) {
  const [wl, setWl] = useState(400);
  const [ww, setWw] = useState(1500);
  const [zoom, setZoom] = useState(100);
  const [activeTool, setActiveTool] = useState<"pan"|"zoom"|"measure"|"annotate">("pan");
  const panels = layout === "1x1" ? 1 : layout === "1x2" ? 2 : 4;
  const bodyPart = study.bodyPart as keyof typeof ANATOMY_SVG;
  const svgContent = ANATOMY_SVG[bodyPart] || ANATOMY_SVG["Chest"];

  const tools = [
    { id:"pan",      icon:<PiArrowsOut size={13} />,         tip:"Pan" },
    { id:"zoom",     icon:<PiArrowsIn size={13} />,          tip:"Zoom" },
    { id:"measure",  icon:<PiRuler size={13} />,             tip:"Measure" },
    { id:"annotate", icon:<PiPencilSimpleLine size={13} />,  tip:"Annotate" },
  ] as const;

  return (
    <div className="flex flex-col h-full" style={{ background:"#050a0f" }}>
      {/* Tool bar */}
      <div className="flex items-center gap-1 px-3 py-1.5 border-b border-white/8">
        <div className="flex items-center gap-0.5 mr-3">
          {tools.map(t => (
            <button key={t.id} onClick={() => setActiveTool(t.id as typeof activeTool)}
              title={t.tip}
              className="rounded-lg p-1.5 transition-colors"
              style={{
                background: activeTool === t.id ? "oklch(0.72 0.20 35 / 0.25)" : "transparent",
                color: activeTool === t.id ? "oklch(0.72 0.20 35)" : "rgba(255,255,255,0.4)",
              }}>
              {t.icon}
            </button>
          ))}
        </div>
        <div className="w-px h-4 bg-white/10 mx-1" />
        <button onClick={() => setZoom(z => Math.min(z + 10, 200))}
          className="rounded-lg p-1.5 text-white/40 hover:text-white/70 transition-colors">
          <PiArrowsOut size={13} />
        </button>
        <button onClick={() => setZoom(z => Math.max(z - 10, 50))}
          className="rounded-lg p-1.5 text-white/40 hover:text-white/70 transition-colors">
          <PiArrowsIn size={13} />
        </button>
        <span className="font-mono text-[9px] text-white/30 mx-1">{zoom}%</span>
        <div className="w-px h-4 bg-white/10 mx-1" />
        <button onClick={() => { setWl(400); setWw(1500); }}
          className="rounded-lg px-2 py-1 font-mono text-[8px] text-white/40 hover:text-white/70 border border-white/10 hover:border-white/20 transition-colors">
          WL:{wl} WW:{ww}
        </button>
        <div className="w-px h-4 bg-white/10 mx-1" />
        <button className="rounded-lg p-1.5 text-white/40 hover:text-white/70 transition-colors"><PiArrowCounterClockwise size={13} /></button>
        <button className="rounded-lg p-1.5 text-white/40 hover:text-white/70 transition-colors"><PiArrowClockwise size={13} /></button>
        <div className="ml-auto flex items-center gap-1">
          {(["1x1","1x2","2x2"] as const).map(l => (
            <button key={l} onClick={() => {}}
              className="rounded-lg px-2 py-1 font-mono text-[8px] transition-colors"
              style={{
                background: layout === l ? "rgba(255,255,255,0.1)" : "transparent",
                color: layout === l ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.3)",
              }}>{l}</button>
          ))}
        </div>
      </div>

      {/* Viewer panels */}
      <div className={`flex-1 grid gap-0.5 p-0.5 ${panels === 1 ? "grid-cols-1" : panels === 2 ? "grid-cols-2" : "grid-cols-2 grid-rows-2"}`}>
        {Array.from({ length: panels }).map((_, i) => (
          <div key={i} className="relative overflow-hidden rounded-sm group"
            style={{ background:"#090e14", cursor: activeTool === "pan" ? "grab" : activeTool === "zoom" ? "zoom-in" : "crosshair" }}>
            {/* Scan info overlay */}
            <div className="absolute top-2 left-2 z-10 pointer-events-none">
              <p className="font-mono text-[7.5px] text-white/30">{study.patientName}</p>
              <p className="font-mono text-[7.5px] text-white/20">{study.accessionNo}</p>
              <p className="font-mono text-[7.5px] text-white/20">{study.modality} · {study.studyDescription}</p>
            </div>
            <div className="absolute top-2 right-2 z-10 text-right pointer-events-none">
              <p className="font-mono text-[7.5px] text-white/25">WL:{wl} WW:{ww}</p>
              <p className="font-mono text-[7.5px] text-white/20">Zoom:{zoom}%</p>
            </div>
            {/* Series label */}
            <div className="absolute bottom-2 left-2 z-10 pointer-events-none">
              <p className="font-mono text-[7.5px] text-white/25">
                {i === 0 ? "AX" : i === 1 ? "COR" : i === 2 ? "SAG" : "3D"} · {study.bodyPart}
              </p>
            </div>
            <div className="absolute bottom-2 right-2 z-10 pointer-events-none">
              <p className="font-mono text-[7.5px] text-white/20">IMG {Math.floor(study.imageCount / (i + 1))}/{study.imageCount}</p>
            </div>
            {/* SVG Anatomy */}
            <div className="w-full h-full flex items-center justify-center p-4"
              style={{ transform:`scale(${zoom / 100})` }}>
              {study.imageCount > 0 ? (
                <div className="w-full h-full flex items-center justify-center"
                  dangerouslySetInnerHTML={{ __html: svgContent }} />
              ) : (
                <div className="flex flex-col items-center gap-2 text-white/15">
                  <PiMonitor size={32} />
                  <p className="font-mono text-[9px]">No images acquired</p>
                </div>
              )}
            </div>
            {/* Critical overlay */}
            {study.hasCritical && i === 0 && (
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
                <div className="rounded-full px-3 py-1 font-mono text-[8px] font-black text-white"
                  style={{ background:"oklch(0.65 0.22 25 / 0.3)", border:"1px solid oklch(0.65 0.22 25 / 0.5)" }}>
                  ⚠ CRITICAL FINDING
                </div>
              </div>
            )}
            {/* Hover border */}
            <div className="absolute inset-0 rounded-sm border border-transparent group-hover:border-white/15 transition-colors pointer-events-none" />
          </div>
        ))}
      </div>

      {/* Series strip */}
      {study.seriesCount > 0 && (
        <div className="flex items-center gap-1.5 px-3 py-2 border-t border-white/8 overflow-x-auto">
          {Array.from({ length: Math.min(study.seriesCount, 8) }).map((_, i) => (
            <div key={i}
              className="shrink-0 w-12 h-12 rounded-lg flex items-center justify-center text-white/20 cursor-pointer hover:border-white/30 transition-colors"
              style={{ background:"#0d1319", border: i === 0 ? "1px solid oklch(0.72 0.20 35)" : "1px solid rgba(255,255,255,0.1)" }}>
              <div className="w-7 h-7 opacity-40"
                dangerouslySetInnerHTML={{ __html: svgContent }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Report Editor ────────────────────────────────────────────────────────────

interface ReportEditorProps {
  study: RadiologyStudy;
  onSaveDraft: (r: RadiologyReport) => void;
  onSignFinal: (r: RadiologyReport) => void;
}

function ReportEditor({ study, onSaveDraft, onSignFinal }: ReportEditorProps) {
  const templates = REPORT_TEMPLATES[study.modality];
  const existing = study.report;
  const [template, setTemplate] = useState(existing ? study.studyDescription : templates[0]);
  const [technique, setTechnique] = useState(existing?.technique ?? "");
  const [findings, setFindings] = useState(existing?.findings ?? "");
  const [impression, setImpression] = useState(existing?.impression ?? "");
  const [isCritical, setIsCritical] = useState(existing?.isCritical ?? false);
  const [sigTier, setSigTier] = useState<SignatureTier>(existing?.signatureType ?? "SES");
  const [showTemplateDrop, setShowTemplateDrop] = useState(false);
  const [signing, setSigning] = useState(false);

  const SIG_DESC: Record<SignatureTier, string> = {
    SES:"Simple — SHA-256 hash only (lowest assurance)",
    AES:"Advanced — PKI-based, identity-verified",
    QES:"Qualified — Legal equivalent of wet signature",
    Digital:"Digital — X.509 Certificate, HSM-backed",
  };

  function buildReport(status: "draft"|"final"): RadiologyReport {
    return {
      technique, findings, impression, isCritical,
      signatureType: sigTier, status,
      reportedBy: study.assignedTo ?? RADIOLOGISTS[0],
      reportedAt: new Date().toISOString().slice(0,16).replace("T"," "),
    };
  }

  async function handleSign() {
    if (!findings.trim() || !impression.trim()) return;
    setSigning(true);
    await new Promise(r => setTimeout(r, 1200));
    setSigning(false);
    onSignFinal(buildReport("final"));
  }

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ background:"#0d1319" }}>
      {/* Report header */}
      <div className="px-4 pt-3 pb-2 border-b border-white/8">
        <p className="font-mono text-[7.5px] text-white/30 uppercase tracking-[0.18em] mb-0.5">Radiology Report</p>
        <p className="font-sans text-[11px] font-bold text-white">{study.studyDescription}</p>
        <p className="font-mono text-[8.5px] text-white/30">{study.patientName} · {study.mrn}</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* Template */}
        <div className="relative">
          <p className="font-sans text-[8px] font-bold uppercase tracking-[0.18em] text-white/35 mb-1.5">Report Template</p>
          <button onClick={() => setShowTemplateDrop(v => !v)}
            className="w-full flex items-center justify-between gap-2 rounded-xl border border-white/12 bg-white/4 px-3 py-2 text-left hover:border-white/20 transition-colors">
            <span className="font-sans text-[11px] text-white/80">{template}</span>
            <PiCaretDown size={11} className="text-white/35 shrink-0" />
          </button>
          <AnimatePresence>
            {showTemplateDrop && (
              <motion.div initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
                transition={POP_SPRING}
                className="absolute z-50 w-full top-full mt-1 rounded-xl border border-white/12 overflow-hidden shadow-2xl"
                style={{ background:"#131c25" }}>
                {templates.map(t => (
                  <button key={t} onMouseDown={() => { setTemplate(t); setShowTemplateDrop(false); }}
                    className="w-full px-3 py-2 text-left font-sans text-[10.5px] hover:bg-white/5 transition-colors"
                    style={{ color: t === template ? "oklch(0.72 0.20 35)" : "rgba(255,255,255,0.65)" }}>
                    {t}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Technique */}
        <div>
          <p className="font-sans text-[8px] font-bold uppercase tracking-[0.18em] text-white/35 mb-1.5">Technique</p>
          <textarea value={technique} onChange={e => setTechnique(e.target.value)} rows={3}
            placeholder="Describe the imaging technique used…"
            className="w-full rounded-xl border border-white/10 bg-white/4 px-3 py-2 font-sans text-[11px] text-white/80 placeholder:text-white/20 focus:outline-none focus:border-white/20 resize-none leading-relaxed" />
        </div>

        {/* Findings */}
        <div>
          <div className="flex items-center gap-1.5 mb-1.5">
            <p className="font-sans text-[8px] font-bold uppercase tracking-[0.18em]"
              style={{ color:"oklch(0.72 0.20 35)" }}>Findings</p>
            <span className="font-mono text-[8px] font-bold" style={{ color:"oklch(0.72 0.20 35)" }}>*</span>
          </div>
          <textarea value={findings} onChange={e => setFindings(e.target.value)} rows={6}
            placeholder="Describe imaging findings systematically…"
            className="w-full rounded-xl border px-3 py-2 font-sans text-[11px] text-white/80 placeholder:text-white/20 focus:outline-none resize-none leading-relaxed"
            style={{ background:"rgba(255,255,255,0.04)", borderColor: findings ? "oklch(0.72 0.20 35 / 0.4)" : "rgba(255,255,255,0.10)" }} />
        </div>

        {/* Impression */}
        <div>
          <div className="flex items-center gap-1.5 mb-1.5">
            <p className="font-sans text-[8px] font-bold uppercase tracking-[0.18em]"
              style={{ color:"oklch(0.72 0.20 35)" }}>Impression</p>
            <span className="font-mono text-[8px] font-bold" style={{ color:"oklch(0.72 0.20 35)" }}>*</span>
          </div>
          <textarea value={impression} onChange={e => setImpression(e.target.value)} rows={4}
            placeholder="Summarise the radiological impression…"
            className="w-full rounded-xl border px-3 py-2 font-sans text-[11px] text-white/80 placeholder:text-white/20 focus:outline-none resize-none leading-relaxed"
            style={{ background:"rgba(255,255,255,0.04)", borderColor: impression ? "oklch(0.72 0.20 35 / 0.4)" : "rgba(255,255,255,0.10)" }} />
        </div>

        {/* Critical finding */}
        <label className="flex items-center gap-2.5 cursor-pointer group">
          <input type="checkbox" checked={isCritical} onChange={e => setIsCritical(e.target.checked)}
            className="sr-only" />
          <div className="w-4 h-4 rounded-md border-2 flex items-center justify-center transition-all shrink-0"
            style={{ borderColor: isCritical ? "oklch(0.65 0.22 25)" : "rgba(255,255,255,0.2)",
                     background: isCritical ? "oklch(0.65 0.22 25 / 0.2)" : "transparent" }}>
            {isCritical && <PiCheck size={10} style={{ color:"oklch(0.65 0.22 25)" }} />}
          </div>
          <div className="flex items-center gap-1.5">
            <PiWarning size={11} style={{ color:"oklch(0.65 0.22 25)" }} />
            <span className="font-sans text-[10px] font-bold" style={{ color:"oklch(0.65 0.22 25)" }}>
              Critical Finding — notify ordering physician immediately
            </span>
          </div>
        </label>

        {/* E-signature tier */}
        <div>
          <p className="font-sans text-[8px] font-bold uppercase tracking-[0.18em] text-white/35 mb-2">Electronic Signature Tier</p>
          <div className="flex gap-1.5 mb-2">
            {(["SES","AES","QES","Digital"] as SignatureTier[]).map(tier => (
              <button key={tier} onClick={() => setSigTier(tier)}
                className="flex-1 rounded-full py-1.5 font-mono text-[9px] font-bold border transition-colors"
                style={{
                  borderColor: sigTier === tier ? "oklch(0.72 0.20 35)" : "rgba(255,255,255,0.12)",
                  background:  sigTier === tier ? "oklch(0.72 0.20 35 / 0.18)" : "transparent",
                  color:       sigTier === tier ? "oklch(0.72 0.20 35)" : "rgba(255,255,255,0.35)",
                }}>
                {tier}
              </button>
            ))}
          </div>
          <p className="font-sans text-[8.5px] text-white/25 italic">{SIG_DESC[sigTier]}</p>
        </div>

        {/* HIMSS compliance note */}
        <div className="rounded-xl border border-white/8 px-3 py-2 flex items-center gap-2">
          <PiSeal size={12} style={{ color:"oklch(0.65 0.22 145)" }} />
          <p className="font-sans text-[8.5px] text-white/35">
            This report complies with <span className="font-bold text-white/50">HIMSS Stage VI</span> &amp; <span className="font-bold text-white/50">ACR Recommendations</span>.
            Auto-saves every 60 seconds.
          </p>
        </div>
      </div>

      {/* Footer actions */}
      <div className="px-4 py-3 border-t border-white/8 flex gap-2">
        <button onClick={() => onSaveDraft(buildReport("draft"))}
          className="flex items-center justify-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-bold border border-white/15 text-white/60 hover:text-white/90 hover:border-white/25 transition-colors">
          <PiFloppyDisk size={13} /> Save Draft
        </button>
        <motion.button
          whileHover={SPRING_HOVER} whileTap={{ scale:0.97 }}
          onClick={handleSign}
          disabled={!findings.trim() || !impression.trim() || signing}
          className="flex-1 flex items-center justify-center gap-2 rounded-full py-2 font-sans text-[11px] font-bold text-white disabled:opacity-40 transition-opacity"
          style={{ background:"oklch(0.72 0.20 35)" }}>
          {signing ? <PiSpinnerGap size={13} className="animate-spin" /> : <PiSeal size={13} />}
          {signing ? "Signing…" : `Sign Final Report (${sigTier})`}
        </motion.button>
      </div>
    </div>
  );
}

// ─── PACS Workstation ─────────────────────────────────────────────────────────

function PacsWorkstation({
  study, allStudies, onClose, onUpdate,
}: {
  study: RadiologyStudy;
  allStudies: RadiologyStudy[];
  onClose: () => void;
  onUpdate: (s: RadiologyStudy) => void;
}) {
  const [layout, setLayout] = useState<"1x1"|"1x2"|"2x2">("1x1");
  const [reportOpen, setReportOpen] = useState(true);
  const idx = allStudies.findIndex(s => s.id === study.id);

  function handleSaveDraft(r: RadiologyReport) {
    onUpdate({ ...study, report:r, status:"draft" });
  }
  function handleSignFinal(r: RadiologyReport) {
    onUpdate({ ...study, report:r, status: r.isCritical ? "critical" : "final", hasCritical: r.isCritical });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background:"#07101a" }}>
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 py-2 border-b border-white/8 shrink-0"
        style={{ background:"#0a1520" }}>
        {/* Logo + title */}
        <div className="flex items-center gap-2 mr-2">
          <div className="w-6 h-6 rounded-md flex items-center justify-center"
            style={{ background:"oklch(0.72 0.20 35 / 0.2)" }}>
            <HIcon src={hi("devices","xray")} size={14} className="text-[oklch(0.72_0.20_35)]" />
          </div>
          <span className="font-display text-[11px] font-black text-white/70 tracking-tight">LigaX PACS</span>
        </div>
        <div className="w-px h-5 bg-white/10" />
        {/* Patient info */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div>
            <p className="font-sans text-[11px] font-bold text-white truncate">{study.patientName}</p>
            <p className="font-mono text-[8.5px] text-white/35">{study.mrn} · DOB {study.dob} · {study.gender}</p>
          </div>
          <div className="w-px h-5 bg-white/10" />
          <div>
            <p className="font-sans text-[9px] font-bold text-white/60">{study.studyDescription}</p>
            <p className="font-mono text-[8px] text-white/30">{study.accessionNo} · {study.modality} · {study.seriesCount}S / {study.imageCount}I</p>
          </div>
          {study.contrastUsed && (
            <span className="rounded-full px-2 py-0.5 font-mono text-[7.5px] font-bold border border-white/12 text-white/40">+ CONTRAST</span>
          )}
          {study.hasCritical && (
            <span className="flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[7.5px] font-black"
              style={{ background:"oklch(0.65 0.22 25 / 0.2)", color:"oklch(0.65 0.22 25)", border:"1px solid oklch(0.65 0.22 25 / 0.3)" }}>
              <PiWarning size={9} /> CRITICAL
            </span>
          )}
        </div>
        {/* Actions */}
        <div className="flex items-center gap-1 ml-auto">
          {/* Navigate */}
          <button onClick={() => onUpdate(allStudies[idx - 1] ?? study)}
            disabled={idx === 0}
            className="rounded-lg p-1.5 text-white/30 hover:text-white/70 disabled:opacity-20 transition-colors">
            <PiArrowLeft size={14} />
          </button>
          <button onClick={() => onUpdate(allStudies[idx + 1] ?? study)}
            disabled={idx === allStudies.length - 1}
            className="rounded-lg p-1.5 text-white/30 hover:text-white/70 disabled:opacity-20 transition-colors">
            <PiArrowRight size={14} />
          </button>
          <div className="w-px h-4 bg-white/10 mx-1" />
          {/* Layout */}
          {(["1x1","1x2","2x2"] as const).map(l => (
            <button key={l} onClick={() => setLayout(l)}
              className="rounded-lg px-2 py-1 font-mono text-[8px] border transition-colors"
              style={{
                borderColor: layout === l ? "oklch(0.72 0.20 35 / 0.5)" : "rgba(255,255,255,0.08)",
                background:  layout === l ? "oklch(0.72 0.20 35 / 0.15)" : "transparent",
                color:       layout === l ? "oklch(0.72 0.20 35)" : "rgba(255,255,255,0.3)",
              }}>{l}</button>
          ))}
          <div className="w-px h-4 bg-white/10 mx-1" />
          <button onClick={() => setReportOpen(v => !v)}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-sans text-[10px] font-bold border border-white/12 transition-colors"
            style={{ color:"rgba(255,255,255,0.55)", background: reportOpen ? "rgba(255,255,255,0.06)" : "transparent" }}>
            <PiScreencast size={12} /> Report
          </button>
          <div className="rounded-full px-2 py-0.5 font-sans text-[7.5px] font-black border border-white/15"
            style={{ color:"oklch(0.65 0.22 145)" }}>HIMSS STAGE VI</div>
          <button onClick={onClose}
            className="ml-1 flex items-center gap-1 rounded-full px-3 py-1.5 font-sans text-[10px] font-bold border border-white/12 text-white/50 hover:text-white/90 hover:border-white/25 transition-colors">
            <PiX size={12} /> Close
          </button>
        </div>
      </div>

      {/* Body: viewer + report */}
      <div className="flex flex-1 min-h-0">
        <div className={`flex-1 min-w-0 transition-all duration-300 ${reportOpen ? "" : "w-full"}`}>
          <DicomViewer study={study} layout={layout} />
        </div>
        <AnimatePresence>
          {reportOpen && (
            <motion.div
              initial={{ width:0, opacity:0 }} animate={{ width:380, opacity:1 }}
              exit={{ width:0, opacity:0 }} transition={{ type:"spring", damping:28, stiffness:260 }}
              className="border-l border-white/8 overflow-hidden shrink-0"
              style={{ minWidth:0 }}>
              <div style={{ width:380 }} className="h-full">
                <ReportEditor study={study} onSaveDraft={handleSaveDraft} onSignFinal={handleSignFinal} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Worklist Row ─────────────────────────────────────────────────────────────

function WorklistRow({ study, onOpen }: { study: RadiologyStudy; onOpen: () => void }) {
  return (
    <motion.tr whileHover={{ backgroundColor:"oklch(0.72 0.20 35 / 0.03)" }}
      className="cursor-pointer border-b border-border/25 transition-colors group" onClick={onOpen}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1">
          {study.hasCritical && <PiWarning size={11} style={{ color:"oklch(0.65 0.22 25)" }} />}
          <p className="font-mono text-[9.5px] font-bold text-foreground/55">{study.accessionNo}</p>
        </div>
      </td>
      <td className="px-4 py-3">
        <p className="font-sans text-[10.5px] font-semibold text-foreground">{study.patientName}</p>
        <p className="font-mono text-[8.5px] text-foreground/35">{study.mrn} · {study.age}y · {study.gender}</p>
      </td>
      <td className="px-4 py-3"><ModalityBadge m={study.modality} /></td>
      <td className="px-4 py-3 max-w-[180px]">
        <p className="font-sans text-[10px] text-foreground/75 truncate">{study.studyDescription}</p>
        <p className="font-sans text-[8.5px] text-foreground/35">{study.bodyPart}</p>
      </td>
      <td className="px-4 py-3"><PriorityBadge p={study.priority} /></td>
      <td className="px-4 py-3"><StatusBadge s={study.status} /></td>
      <td className="px-4 py-3">
        <p className="font-sans text-[10px] text-foreground/55">{study.assignedTo?.replace("Dr. ","Dr.") ?? "—"}</p>
      </td>
      <td className="px-4 py-3">
        <p className="font-sans text-[9px] text-foreground/35">{timeSince(study.orderedAt)}</p>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1.5">
          <span className="font-sans text-[8.5px] text-foreground/30">{study.seriesCount}S/{study.imageCount}I</span>
          {study.report && <PiFilePdf size={12} style={{ color:"oklch(0.65 0.22 25)" }} />}
        </div>
      </td>
      <td className="px-4 py-3">
        <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
          onClick={e => { e.stopPropagation(); onOpen(); }}
          className="flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[9px] font-bold border border-border/50 text-foreground/60 hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ background:"oklch(0.72 0.20 35 / 0.08)", borderColor:"oklch(0.72 0.20 35 / 0.3)", color:"oklch(0.72 0.20 35)" }}>
          Open <PiArrowUpRight size={10} />
        </motion.button>
      </td>
    </motion.tr>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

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

export default function RadiologyPage() {
  const clock = useClock();
  const [studies, setStudies] = useState<RadiologyStudy[]>(SEED_STUDIES);
  const [activeStudy, setActiveStudy] = useState<RadiologyStudy | null>(null);
  const [search, setSearch] = useState("");
  const [filterModality, setFilterModality] = useState<Modality | "">("");
  const [filterStatus,   setFilterStatus]   = useState<StudyStatus | "">("");
  const [filterPriority, setFilterPriority] = useState<Priority | "">("");

  const filtered = useMemo(() => {
    let list = studies;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s =>
        s.patientName.toLowerCase().includes(q) ||
        s.mrn.toLowerCase().includes(q) ||
        s.studyDescription.toLowerCase().includes(q) ||
        s.accessionNo.toLowerCase().includes(q)
      );
    }
    if (filterModality) list = list.filter(s => s.modality === filterModality);
    if (filterStatus)   list = list.filter(s => s.status   === filterStatus);
    if (filterPriority) list = list.filter(s => s.priority === filterPriority);
    return list;
  }, [studies, search, filterModality, filterStatus, filterPriority]);

  const kpi = useMemo(() => ({
    total:    studies.length,
    pending:  studies.filter(s => ["pending","assigned"].includes(s.status)).length,
    inProgress:studies.filter(s => s.status === "in-progress").length,
    draft:    studies.filter(s => s.status === "draft").length,
    final:    studies.filter(s => ["final","critical"].includes(s.status)).length,
    critical: studies.filter(s => s.hasCritical).length,
    stat:     studies.filter(s => s.priority === "STAT").length,
  }), [studies]);

  function handleUpdate(updated: RadiologyStudy) {
    setStudies(prev => prev.map(s => s.id === updated.id ? updated : s));
    setActiveStudy(updated);
  }

  return (
    <>
      {/* ── Workstation overlay ── */}
      <AnimatePresence>
        {activeStudy && (
          <motion.div key="workstation" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}>
            <PacsWorkstation
              study={activeStudy}
              allStudies={filtered}
              onClose={() => setActiveStudy(null)}
              onUpdate={handleUpdate}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Worklist ── */}
      <div className="flex flex-col min-h-screen bg-background">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4">
          <div>
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
              Diagnostics › Radiology
            </p>
            <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
              Radiology Information System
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
              className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
              style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
              <PiPlus size={14} /> New Study
            </motion.button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="flex gap-2.5 px-6 pb-4 overflow-x-auto">
          <KpiChip label="Total Studies"  value={kpi.total} sub="today" />
          <KpiChip label="Pending"        value={kpi.pending}     sub="unread / assigned"  accent="oklch(0.60 0.10 250)" />
          <KpiChip label="In Progress"    value={kpi.inProgress}  sub="being read"         accent="oklch(0.65 0.18 80)" />
          <KpiChip label="Draft Reports"  value={kpi.draft}       sub="awaiting sign-off"  accent="oklch(0.65 0.18 290)" />
          <KpiChip label="Final Reports"  value={kpi.final}       sub="signed &amp; sent"  accent="oklch(0.65 0.22 145)" />
          <KpiChip label="Critical"       value={kpi.critical}    sub="needs attention"    accent="oklch(0.65 0.22 25)" />
          <KpiChip label="STAT Orders"    value={kpi.stat}        sub="high priority"      accent="oklch(0.72 0.20 35)" />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 px-6 pb-4 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[240px] rounded-2xl border border-border/60 bg-foreground/[0.03] px-4 py-2">
            <PiMagnifyingGlass size={14} className="text-foreground/35 shrink-0" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search patient, accession, study…"
              className="flex-1 bg-transparent font-sans text-sm text-foreground placeholder:text-foreground/30 focus:outline-none" />
            {search && <button onClick={() => setSearch("")}><PiX size={12} className="text-foreground/30" /></button>}
          </div>
          <select value={filterModality} onChange={e => setFilterModality(e.target.value as Modality | "")}
            className="rounded-2xl border border-border/60 bg-[var(--popover)] px-3 py-2 font-sans text-[11px] text-foreground/70 focus:outline-none cursor-pointer">
            <option value="">All Modalities</option>
            {(["CT","MRI","X-Ray","Ultrasound","PET-CT","Echo","Mammography","Fluoroscopy"] as Modality[]).map(m => <option key={m}>{m}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as StudyStatus | "")}
            className="rounded-2xl border border-border/60 bg-[var(--popover)] px-3 py-2 font-sans text-[11px] text-foreground/70 focus:outline-none cursor-pointer">
            <option value="">All Statuses</option>
            {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value as Priority | "")}
            className="rounded-2xl border border-border/60 bg-[var(--popover)] px-3 py-2 font-sans text-[11px] text-foreground/70 focus:outline-none cursor-pointer">
            <option value="">All Priorities</option>
            {(["STAT","ASAP","Routine"] as Priority[]).map(p => <option key={p}>{p}</option>)}
          </select>
          {(filterModality || filterStatus || filterPriority) && (
            <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
              onClick={() => { setFilterModality(""); setFilterStatus(""); setFilterPriority(""); }}
              className="flex items-center gap-1 rounded-full px-3 py-2 font-sans text-[10px] font-bold border border-border/50 text-foreground/50 hover:text-foreground">
              <PiX size={10} /> Clear
            </motion.button>
          )}
          <span className="font-mono text-[9px] text-foreground/30 ml-1">{filtered.length} studies</span>
        </div>

        {/* Critical banner */}
        {kpi.critical > 0 && (
          <div className="mx-6 mb-4 rounded-2xl px-4 py-3 flex items-center gap-3"
            style={{ background:"oklch(0.65 0.22 25 / 0.08)", border:"1px solid oklch(0.65 0.22 25 / 0.25)" }}>
            <PiWarning size={16} style={{ color:"oklch(0.65 0.22 25)" }} />
            <p className="font-sans text-sm font-bold" style={{ color:"oklch(0.65 0.22 25)" }}>
              {kpi.critical} critical finding{kpi.critical > 1 ? "s" : ""} require immediate physician notification
            </p>
            <button className="ml-auto font-sans text-[10px] font-bold underline" style={{ color:"oklch(0.65 0.22 25)" }}>
              View All
            </button>
          </div>
        )}

        {/* Worklist Table */}
        <div className="px-6 pb-8 flex-1">
          <div className="rounded-2xl border border-border/60 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-foreground/[0.02]">
                  {["Accession","Patient","Modality","Study","Priority","Status","Radiologist","Time","Images",""].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/35">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-2 text-foreground/25">
                        <HIcon src={hi("devices","xray")} size={28} />
                        <p className="font-sans text-sm">No studies found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map(s => (
                    <WorklistRow key={s.id} study={s} onOpen={() => setActiveStudy(s)} />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
