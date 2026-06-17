"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiMagnifyingGlass, PiX, PiPlus, PiCaretDown, PiTrash,
  PiCheck, PiWarningCircle, PiPrinter, PiShareNetwork,
  PiCopy, PiEnvelope, PiUser, PiClock, PiBell,
  PiVideoCamera, PiHospital, PiPencilSimple, PiNote,
  PiArrowRight, PiShieldCheck, PiWhatsappLogo,
} from "react-icons/pi";
import { PANEL_SPRING, POP_SPRING } from "@/lib/motion";

// ─── HIcon ────────────────────────────────────────────────────────────────────
function HIcon({ src, className = "", style }: { src: string; className?: string; style?: React.CSSProperties }) {
  return (
    <span aria-hidden="true" className={`inline-block ${className}`}
      style={{
        ...style,
        maskImage:`url('${src}')`, WebkitMaskImage:`url('${src}')`,
        maskSize:"contain", WebkitMaskSize:"contain",
        maskRepeat:"no-repeat", WebkitMaskRepeat:"no-repeat",
        maskPosition:"center", WebkitMaskPosition:"center",
        backgroundColor:"currentColor",
      }} />
  );
}
const HI = {
  rx:      "/health-icons/filled/symbols/rx.svg",
  pill:    "/health-icons/filled/medications/pill_1.svg",
  pills:   "/health-icons/filled/medications/pills_2.svg",
  blister: "/health-icons/filled/medications/blister_pills_round_x14.svg",
  doc:     "/health-icons/filled/objects/prescription_document.svg",
  meds:    "/health-icons/filled/medications/medicines.svg",
  icd:     "/health-icons/filled/symbols/icd_10.svg",
  heart:   "/health-icons/filled/symbols/heartbeat.svg",
} as const;

// ─── Types ────────────────────────────────────────────────────────────────────

type VisitType = "opd" | "tele" | "ipd" | "emergency";
type RxStatus  = "active" | "dispensed" | "expired" | "draft";

interface Drug {
  name: string; genericName: string; category: string;
  doses: string[]; routes: string[]; defaultFreq: string;
}

interface RxItem {
  id: string; drug: string; dose: string; route: string;
  frequency: string; duration: string; instructions: string; qty: string;
}

interface Prescription {
  id: string; patientId: string; date: string; time: string;
  visitType: VisitType; doctor: string; specialty: string;
  diagnosis: string; items: RxItem[];
  notes: string; status: RxStatus;
  sharedAt?: string; sharedVia?: string;
}

interface QueuePatient {
  id: string; name: string; age: number; gender: string;
  mrn: string; healthId: string; bloodGroup: string;
  visitType: VisitType; consultedBy: string; consultedAt: string;
  chiefComplaint: string; diagnosis: string;
  allergies: string[]; rxDone: boolean;
}

// ─── Drug Database ────────────────────────────────────────────────────────────

const DRUGS: Drug[] = [
  // Antihypertensives
  { name:"Amlodipine",        genericName:"Amlodipine besylate",    category:"Antihypertensive",   doses:["2.5mg","5mg","10mg"],             routes:["PO"],         defaultFreq:"OD" },
  { name:"Losartan",          genericName:"Losartan potassium",     category:"Antihypertensive",   doses:["25mg","50mg","100mg"],            routes:["PO"],         defaultFreq:"OD" },
  { name:"Ramipril",          genericName:"Ramipril",               category:"Antihypertensive",   doses:["1.25mg","2.5mg","5mg","10mg"],   routes:["PO"],         defaultFreq:"OD" },
  { name:"Metoprolol",        genericName:"Metoprolol succinate",   category:"Antihypertensive",   doses:["25mg","50mg","100mg"],            routes:["PO"],         defaultFreq:"OD" },
  { name:"Carvedilol",        genericName:"Carvedilol",             category:"Antihypertensive",   doses:["3.125mg","6.25mg","12.5mg","25mg"],routes:["PO"],        defaultFreq:"BD" },
  { name:"Furosemide",        genericName:"Furosemide",             category:"Diuretic",           doses:["20mg","40mg","80mg"],             routes:["PO","IV","IM"],defaultFreq:"OD" },
  { name:"Spironolactone",    genericName:"Spironolactone",         category:"Diuretic",           doses:["25mg","50mg","100mg"],            routes:["PO"],         defaultFreq:"OD" },
  { name:"Hydrochlorothiazide",genericName:"HCTZ",                 category:"Diuretic",           doses:["12.5mg","25mg"],                  routes:["PO"],         defaultFreq:"OD" },
  // Antidiabetics
  { name:"Metformin",         genericName:"Metformin HCl",          category:"Antidiabetic",       doses:["500mg","850mg","1000mg"],         routes:["PO"],         defaultFreq:"BD" },
  { name:"Glimepiride",       genericName:"Glimepiride",            category:"Antidiabetic",       doses:["1mg","2mg","3mg","4mg"],          routes:["PO"],         defaultFreq:"OD" },
  { name:"Sitagliptin",       genericName:"Sitagliptin",            category:"Antidiabetic",       doses:["25mg","50mg","100mg"],            routes:["PO"],         defaultFreq:"OD" },
  { name:"Empagliflozin",     genericName:"Empagliflozin",          category:"Antidiabetic",       doses:["10mg","25mg"],                    routes:["PO"],         defaultFreq:"OD" },
  { name:"Insulin Glargine",  genericName:"Insulin glargine",       category:"Antidiabetic",       doses:["10U","20U","30U","flexible"],     routes:["SC"],         defaultFreq:"HS" },
  { name:"Insulin Regular",   genericName:"Regular insulin",        category:"Antidiabetic",       doses:["4U","6U","8U","10U"],             routes:["SC","IV"],    defaultFreq:"AC" },
  // Antibiotics
  { name:"Amoxicillin",       genericName:"Amoxicillin trihydrate", category:"Antibiotic",         doses:["250mg","500mg","875mg"],          routes:["PO","IV"],    defaultFreq:"TDS" },
  { name:"Azithromycin",      genericName:"Azithromycin",           category:"Antibiotic",         doses:["250mg","500mg"],                  routes:["PO","IV"],    defaultFreq:"OD" },
  { name:"Cephalexin",        genericName:"Cefalexin",              category:"Antibiotic",         doses:["250mg","500mg"],                  routes:["PO"],         defaultFreq:"QDS" },
  { name:"Ciprofloxacin",     genericName:"Ciprofloxacin HCl",      category:"Antibiotic",         doses:["250mg","500mg","750mg"],          routes:["PO","IV"],    defaultFreq:"BD" },
  { name:"Doxycycline",       genericName:"Doxycycline hyclate",    category:"Antibiotic",         doses:["100mg"],                          routes:["PO"],         defaultFreq:"BD" },
  { name:"Metronidazole",     genericName:"Metronidazole",          category:"Antibiotic",         doses:["200mg","400mg","500mg"],          routes:["PO","IV","PR"],defaultFreq:"TDS"},
  { name:"Clindamycin",       genericName:"Clindamycin HCl",        category:"Antibiotic",         doses:["150mg","300mg"],                  routes:["PO","IV","IM"],defaultFreq:"QDS"},
  // Analgesics / NSAIDs
  { name:"Paracetamol",       genericName:"Acetaminophen",          category:"Analgesic",          doses:["325mg","500mg","650mg","1g"],     routes:["PO","IV","PR"],defaultFreq:"QDS"},
  { name:"Ibuprofen",         genericName:"Ibuprofen",              category:"NSAID",              doses:["200mg","400mg","600mg"],          routes:["PO"],         defaultFreq:"TDS" },
  { name:"Diclofenac",        genericName:"Diclofenac sodium",      category:"NSAID",              doses:["50mg","75mg"],                    routes:["PO","IM","TOP"],defaultFreq:"BD"},
  { name:"Tramadol",          genericName:"Tramadol HCl",           category:"Analgesic",          doses:["50mg","100mg"],                   routes:["PO","IV","IM"],defaultFreq:"BD"},
  { name:"Celecoxib",         genericName:"Celecoxib",              category:"NSAID",              doses:["100mg","200mg"],                  routes:["PO"],         defaultFreq:"OD" },
  // Cardiac
  { name:"Aspirin",           genericName:"Acetylsalicylic acid",   category:"Cardiac",            doses:["75mg","150mg","325mg"],           routes:["PO"],         defaultFreq:"OD" },
  { name:"Atorvastatin",      genericName:"Atorvastatin calcium",   category:"Statin",             doses:["10mg","20mg","40mg","80mg"],      routes:["PO"],         defaultFreq:"HS" },
  { name:"Rosuvastatin",      genericName:"Rosuvastatin calcium",   category:"Statin",             doses:["5mg","10mg","20mg","40mg"],       routes:["PO"],         defaultFreq:"OD" },
  { name:"Rivaroxaban",       genericName:"Rivaroxaban",            category:"Anticoagulant",      doses:["10mg","15mg","20mg"],             routes:["PO"],         defaultFreq:"OD" },
  { name:"Warfarin",          genericName:"Warfarin sodium",        category:"Anticoagulant",      doses:["1mg","2mg","3mg","5mg"],          routes:["PO"],         defaultFreq:"OD" },
  { name:"Digoxin",           genericName:"Digoxin",                category:"Cardiac",            doses:["0.125mg","0.25mg"],               routes:["PO","IV"],    defaultFreq:"OD" },
  { name:"Isosorbide mononitrate",genericName:"ISMN",               category:"Cardiac",            doses:["10mg","20mg","40mg"],             routes:["PO"],         defaultFreq:"BD" },
  // GI
  { name:"Omeprazole",        genericName:"Omeprazole",             category:"GI",                 doses:["10mg","20mg","40mg"],             routes:["PO","IV"],    defaultFreq:"OD" },
  { name:"Pantoprazole",      genericName:"Pantoprazole sodium",    category:"GI",                 doses:["20mg","40mg"],                    routes:["PO","IV"],    defaultFreq:"OD" },
  { name:"Ondansetron",       genericName:"Ondansetron HCl",        category:"Antiemetic",         doses:["4mg","8mg"],                      routes:["PO","IV","IM"],defaultFreq:"TDS"},
  { name:"Metoclopramide",    genericName:"Metoclopramide",         category:"Antiemetic",         doses:["5mg","10mg"],                     routes:["PO","IV","IM"],defaultFreq:"TDS"},
  { name:"Loperamide",        genericName:"Loperamide HCl",         category:"GI",                 doses:["2mg"],                            routes:["PO"],         defaultFreq:"BD" },
  { name:"Lactulose",         genericName:"Lactulose",              category:"Laxative",           doses:["10g/15mL"],                       routes:["PO"],         defaultFreq:"BD" },
  // Respiratory
  { name:"Salbutamol",        genericName:"Albuterol",              category:"Bronchodilator",     doses:["100mcg","200mcg","2.5mg/2.5mL"], routes:["INH","NEB"],  defaultFreq:"PRN"},
  { name:"Budesonide",        genericName:"Budesonide",             category:"Corticosteroid",     doses:["100mcg","200mcg","400mcg"],       routes:["INH"],        defaultFreq:"BD" },
  { name:"Montelukast",       genericName:"Montelukast sodium",     category:"Respiratory",        doses:["4mg","5mg","10mg"],               routes:["PO"],         defaultFreq:"HS" },
  { name:"Tiotropium",        genericName:"Tiotropium bromide",     category:"Bronchodilator",     doses:["18mcg"],                          routes:["INH"],        defaultFreq:"OD" },
  { name:"Prednisolone",      genericName:"Prednisolone",           category:"Corticosteroid",     doses:["5mg","10mg","20mg","40mg"],       routes:["PO","IV"],    defaultFreq:"OD" },
  // Endocrine
  { name:"Levothyroxine",     genericName:"Levothyroxine sodium",   category:"Thyroid",            doses:["25mcg","50mcg","75mcg","100mcg"],routes:["PO"],         defaultFreq:"OD" },
  { name:"Methimazole",       genericName:"Thiamazole",             category:"Thyroid",            doses:["5mg","10mg","20mg"],              routes:["PO"],         defaultFreq:"TDS" },
  { name:"Dexamethasone",     genericName:"Dexamethasone",          category:"Corticosteroid",     doses:["0.5mg","1mg","2mg","4mg","8mg"], routes:["PO","IV","IM"],defaultFreq:"OD"},
  // Neurology
  { name:"Amlodipine + Atorvastatin",genericName:"Combination",    category:"Combination",        doses:["5/10mg","5/20mg","10/10mg"],      routes:["PO"],         defaultFreq:"OD" },
  { name:"Levetiracetam",     genericName:"Levetiracetam",          category:"Anticonvulsant",     doses:["250mg","500mg","750mg","1000mg"],routes:["PO","IV"],    defaultFreq:"BD" },
  { name:"Valproate",         genericName:"Sodium valproate",       category:"Anticonvulsant",     doses:["200mg","500mg"],                  routes:["PO","IV"],    defaultFreq:"BD" },
  { name:"Gabapentin",        genericName:"Gabapentin",             category:"Neuropathic",        doses:["100mg","300mg","400mg"],          routes:["PO"],         defaultFreq:"TDS" },
  { name:"Pregabalin",        genericName:"Pregabalin",             category:"Neuropathic",        doses:["25mg","75mg","150mg"],            routes:["PO"],         defaultFreq:"BD" },
  { name:"Donepezil",         genericName:"Donepezil HCl",          category:"Cognitive",          doses:["5mg","10mg"],                     routes:["PO"],         defaultFreq:"HS" },
  // Psychiatry
  { name:"Sertraline",        genericName:"Sertraline HCl",         category:"Antidepressant",     doses:["25mg","50mg","100mg"],            routes:["PO"],         defaultFreq:"OD" },
  { name:"Escitalopram",      genericName:"Escitalopram oxalate",   category:"Antidepressant",     doses:["5mg","10mg","20mg"],              routes:["PO"],         defaultFreq:"OD" },
  { name:"Alprazolam",        genericName:"Alprazolam",             category:"Anxiolytic",         doses:["0.25mg","0.5mg"],                 routes:["PO"],         defaultFreq:"BD" },
  { name:"Clonazepam",        genericName:"Clonazepam",             category:"Anxiolytic",         doses:["0.25mg","0.5mg","1mg","2mg"],    routes:["PO"],         defaultFreq:"BD" },
  // Antihistamines
  { name:"Cetirizine",        genericName:"Cetirizine HCl",         category:"Antihistamine",      doses:["5mg","10mg"],                     routes:["PO"],         defaultFreq:"OD" },
  { name:"Fexofenadine",      genericName:"Fexofenadine HCl",       category:"Antihistamine",      doses:["60mg","120mg","180mg"],           routes:["PO"],         defaultFreq:"OD" },
  { name:"Loratadine",        genericName:"Loratadine",             category:"Antihistamine",      doses:["10mg"],                           routes:["PO"],         defaultFreq:"OD" },
  // Vitamins / Supplements
  { name:"Ferrous sulfate",   genericName:"Iron sulfate",           category:"Supplement",         doses:["325mg"],                          routes:["PO"],         defaultFreq:"OD" },
  { name:"Vitamin D3",        genericName:"Cholecalciferol",        category:"Supplement",         doses:["1000IU","2000IU","60000IU"],      routes:["PO"],         defaultFreq:"OD" },
  { name:"Folic Acid",        genericName:"Folate",                 category:"Supplement",         doses:["400mcg","1mg","5mg"],             routes:["PO"],         defaultFreq:"OD" },
  { name:"Calcium + Vit D3",  genericName:"Calcium carbonate + D3",category:"Supplement",         doses:["500+250IU","1000+500IU"],         routes:["PO"],         defaultFreq:"BD" },
  { name:"Methylcobalamin",   genericName:"Methylcobalamin B12",    category:"Supplement",         doses:["500mcg","1500mcg"],               routes:["PO","IM"],    defaultFreq:"OD" },
];

const FREQUENCIES = [
  "OD (Once daily)", "BD (Twice daily)", "TDS (Three times daily)", "QDS (Four times daily)",
  "HS (At bedtime)", "OM (Morning)", "PRN (As needed)", "AC (Before meals)",
  "PC (After meals)", "Q6H (Every 6 hours)", "Q8H (Every 8 hours)",
  "EOD (Every alternate day)", "OW (Weekly)",
];
const DURATIONS = [
  "3 days","5 days","7 days","10 days","14 days","21 days",
  "1 month","2 months","3 months","6 months","Ongoing","As directed",
];
const ROUTES_ALL = ["PO","IV","IM","SC","SL","INH","NEB","TOP","PR","NG","EXT"];

// ─── Category colors ──────────────────────────────────────────────────────────

const CAT_COLOR: Record<string, string> = {
  Antihypertensive:"oklch(0.55 0.22 27)", Diuretic:"oklch(0.55 0.18 220)",
  Antidiabetic:"oklch(0.62 0.16 80)",     Antibiotic:"oklch(0.48 0.22 15)",
  Analgesic:"oklch(0.55 0.20 350)",       NSAID:"oklch(0.58 0.20 340)",
  Cardiac:"oklch(0.55 0.22 27)",          Statin:"oklch(0.55 0.16 250)",
  Anticoagulant:"oklch(0.50 0.22 15)",    GI:"oklch(0.58 0.18 160)",
  Antiemetic:"oklch(0.60 0.16 200)",      Laxative:"oklch(0.62 0.12 100)",
  Bronchodilator:"oklch(0.55 0.18 200)",  Corticosteroid:"oklch(0.60 0.18 290)",
  Respiratory:"oklch(0.58 0.16 220)",     Thyroid:"oklch(0.60 0.20 80)",
  Anticonvulsant:"oklch(0.55 0.20 290)",  Neuropathic:"oklch(0.58 0.18 310)",
  Cognitive:"oklch(0.55 0.16 270)",       Antidepressant:"oklch(0.55 0.20 320)",
  Anxiolytic:"oklch(0.60 0.16 310)",      Antihistamine:"oklch(0.62 0.14 160)",
  Supplement:"oklch(0.65 0.22 145)",      Combination:"oklch(0.58 0.12 50)",
};

// ─── Mock Queue Patients ──────────────────────────────────────────────────────

const QUEUE: QueuePatient[] = [
  { id:"Q1", name:"Rajiv Sharma",    age:61, gender:"M", mrn:"MRN-EMR001", healthId:"LX-2024-EMR001", bloodGroup:"B+",  visitType:"opd",       consultedBy:"Dr. Arjun Mehta",  consultedAt:"10:22", chiefComplaint:"Dizziness, BP high", diagnosis:"Essential Hypertension (I10)",           allergies:["Penicillin","Sulfonamides"], rxDone:false },
  { id:"Q2", name:"Kavya Reddy",     age:34, gender:"F", mrn:"MRN-EMR002", healthId:"LX-2024-EMR002", bloodGroup:"O+",  visitType:"tele",      consultedBy:"Dr. Priya Nair",   consultedAt:"09:06", chiefComplaint:"Fatigue, cold intolerance", diagnosis:"Hypothyroidism (E03.9)",            allergies:["NSAIDs"],                   rxDone:false },
  { id:"Q3", name:"James O'Brien",   age:67, gender:"M", mrn:"MRN-EMR003", healthId:"LX-2024-EMR003", bloodGroup:"A+",  visitType:"ipd",       consultedBy:"Dr. Arjun Mehta",  consultedAt:"08:40", chiefComplaint:"Dyspnoea, leg swelling",    diagnosis:"HFpEF Decompensation (I50.9)",       allergies:["Codeine"],                  rxDone:false },
  { id:"Q4", name:"Ananya Krishnan", age:28, gender:"F", mrn:"MRN-OPD012", healthId:"LX-2024-OPD012", bloodGroup:"AB+", visitType:"opd",       consultedBy:"Dr. Riya Patel",   consultedAt:"11:15", chiefComplaint:"Sore throat, fever",        diagnosis:"Acute Pharyngitis (J02.9)",          allergies:[],                           rxDone:false },
  { id:"Q5", name:"Samuel Nwosu",    age:52, gender:"M", mrn:"MRN-OPD045", healthId:"LX-2024-OPD045", bloodGroup:"O-",  visitType:"tele",      consultedBy:"Dr. Arjun Mehta",  consultedAt:"10:55", chiefComplaint:"Joint pain, morning stiffness",diagnosis:"Rheumatoid Arthritis (M06.9)",      allergies:["Sulfa","Aspirin"],           rxDone:false },
  { id:"Q6", name:"Lena Hoffmann",   age:45, gender:"F", mrn:"MRN-OPD089", healthId:"LX-2024-OPD089", bloodGroup:"A-",  visitType:"opd",       consultedBy:"Dr. Priya Nair",   consultedAt:"09:50", chiefComplaint:"Thyroid review",            diagnosis:"Hypothyroidism, controlled (E03.9)", allergies:[],                           rxDone:true  },
];

// ─── Mock Prescription History ────────────────────────────────────────────────

const MOCK_RX: Record<string, Prescription[]> = {
  Q1: [
    {
      id:"RX001", patientId:"Q1", date:"2024-05-20", time:"10:30",
      visitType:"opd", doctor:"Dr. Arjun Mehta", specialty:"Cardiology",
      diagnosis:"Essential Hypertension (I10); Type 2 DM (E11.9)",
      items:[
        { id:"I1", drug:"Amlodipine",   dose:"5mg",   route:"PO", frequency:"OD (Once daily)",       duration:"1 month",  instructions:"Take in the morning", qty:"30" },
        { id:"I2", drug:"Losartan",     dose:"50mg",  route:"PO", frequency:"OD (Once daily)",       duration:"1 month",  instructions:"Monitor BP weekly",    qty:"30" },
        { id:"I3", drug:"Metformin",    dose:"500mg", route:"PO", frequency:"BD (Twice daily)",      duration:"3 months", instructions:"Take with meals",      qty:"180" },
        { id:"I4", drug:"Atorvastatin", dose:"40mg",  route:"PO", frequency:"HS (At bedtime)",       duration:"3 months", instructions:"Take at night",        qty:"90" },
        { id:"I5", drug:"Aspirin",      dose:"75mg",  route:"PO", frequency:"OD (Once daily)",       duration:"Ongoing",  instructions:"Take after breakfast", qty:"90" },
      ],
      notes:"Increase Losartan to 100mg at next visit if BP not controlled. Refer to dietitian.",
      status:"dispensed", sharedAt:"2024-05-20T10:45", sharedVia:"WhatsApp",
    },
    {
      id:"RX002", patientId:"Q1", date:"2024-04-22", time:"11:05",
      visitType:"opd", doctor:"Dr. Arjun Mehta", specialty:"Cardiology",
      diagnosis:"Hypertension, suboptimal control (I10)",
      items:[
        { id:"I6", drug:"Amlodipine",   dose:"5mg",   route:"PO", frequency:"OD (Once daily)",  duration:"1 month", instructions:"",             qty:"30" },
        { id:"I7", drug:"Atenolol",     dose:"50mg",  route:"PO", frequency:"OD (Once daily)",  duration:"1 month", instructions:"Taper if dizzy", qty:"30" },
      ],
      notes:"Review at next visit. Target BP <130/80.",
      status:"expired", sharedAt:"2024-04-22T11:20", sharedVia:"Email",
    },
  ],
  Q2: [
    {
      id:"RX003", patientId:"Q2", date:"2024-05-20", time:"09:15",
      visitType:"tele", doctor:"Dr. Priya Nair", specialty:"Endocrinology",
      diagnosis:"Hypothyroidism, stable (E03.9); T2DM improving (E11.9)",
      items:[
        { id:"I8",  drug:"Levothyroxine", dose:"50mcg", route:"PO", frequency:"OD (Once daily)",  duration:"6 months", instructions:"30 min before breakfast, empty stomach", qty:"180" },
        { id:"I9",  drug:"Metformin",     dose:"500mg", route:"PO", frequency:"BD (Twice daily)", duration:"3 months", instructions:"With meals",                            qty:"180" },
        { id:"I10", drug:"Vitamin D3",    dose:"2000IU",route:"PO", frequency:"OD (Once daily)",  duration:"3 months", instructions:"With meal",                             qty:"90"  },
      ],
      notes:"TSH and HbA1c repeat in 3 months. Maintain low-carb diet.",
      status:"active", sharedAt:"2024-05-20T09:30", sharedVia:"SMS",
    },
  ],
};

// ─── Mini select ──────────────────────────────────────────────────────────────

function MiniSelect({ value, options, onChange, placeholder = "Select" }: {
  value: string; options: string[]; onChange: (v: string) => void; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const fn = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="flex h-8 w-full items-center justify-between gap-1 rounded-lg border border-border/50 bg-background px-2.5 font-sans text-[10.5px] text-foreground transition-colors hover:border-foreground/30">
        <span className={value ? "text-foreground" : "text-muted-foreground/40"}>{value || placeholder}</span>
        <PiCaretDown className="size-3 shrink-0 text-muted-foreground/40" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity:0, y:3, scale:0.97 }} animate={{ opacity:1, y:0, scale:1 }}
            exit={{ opacity:0, y:3, scale:0.97 }} transition={{ duration:0.12 }}
            className="absolute left-0 top-full z-50 mt-1 max-h-40 overflow-y-auto rounded-xl border border-border shadow-xl"
            style={{ background:"var(--popover)", minWidth:"140px" }}>
            {options.map(o => (
              <button key={o} type="button"
                onMouseDown={e => { e.preventDefault(); onChange(o); setOpen(false); }}
                className="flex w-full items-center gap-2 px-3 py-2 font-sans text-[10.5px] text-left transition-colors hover:bg-muted/50"
                style={value === o ? { background:"color-mix(in oklch, var(--accent) 10%, transparent)", color:"var(--accent)" } : {}}>
                {value === o && <PiCheck className="size-3 shrink-0" />}
                {value !== o && <span className="w-3" />}
                {o}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Drug Search Input ────────────────────────────────────────────────────────

function DrugSearchInput({ onSelect }: { onSelect: (d: Drug) => void }) {
  const [q, setQ]       = useState("");
  const [open, setOpen] = useState(false);
  const ref             = useRef<HTMLDivElement>(null);
  const results = useMemo(() =>
    q.length < 1 ? DRUGS.slice(0, 12) :
    DRUGS.filter(d =>
      d.name.toLowerCase().includes(q.toLowerCase()) ||
      d.genericName.toLowerCase().includes(q.toLowerCase()) ||
      d.category.toLowerCase().includes(q.toLowerCase())
    ).slice(0, 10),
  [q]);

  useEffect(() => {
    if (!open) return;
    const fn = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, [open]);

  return (
    <div ref={ref} className="relative flex-1">
      <div className="flex h-9 items-center gap-2 rounded-xl border border-dashed border-border/60 bg-muted/20 px-3 focus-within:border-foreground/40 transition-colors">
        <HIcon src={HI.pill} className="size-3.5 text-muted-foreground/50 shrink-0" />
        <input value={q} onChange={e => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)} placeholder="Search medicine by name or category…"
          className="flex-1 bg-transparent font-sans text-[11.5px] placeholder:text-muted-foreground/35 focus:outline-none" />
        {q && <button onClick={() => { setQ(""); setOpen(false); }}><PiX className="size-3.5 text-muted-foreground/40" /></button>}
      </div>
      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.div initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }}
            exit={{ opacity:0, y:4 }} transition={{ duration:0.13 }}
            className="absolute left-0 top-full z-50 mt-1.5 w-full max-h-64 overflow-y-auto rounded-2xl border border-border shadow-xl"
            style={{ background:"var(--popover)" }}>
            <div className="divide-y divide-border/20">
              {results.map(d => {
                const cc = CAT_COLOR[d.category] ?? "var(--muted-foreground)";
                return (
                  <button key={d.name} type="button"
                    onMouseDown={e => { e.preventDefault(); onSelect(d); setQ(""); setOpen(false); }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40">
                    <HIcon src={HI.pill} className="size-4 shrink-0" style={{ color: cc } as React.CSSProperties} />
                    <div className="flex-1 min-w-0">
                      <p className="font-sans text-[12px] font-bold text-foreground">{d.name}</p>
                      <p className="font-sans text-[9.5px] text-muted-foreground">{d.genericName}</p>
                    </div>
                    <span className="shrink-0 rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold"
                      style={{ background:`${cc}15`, color:cc }}>{d.category}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Rx Item Row ──────────────────────────────────────────────────────────────

function RxItemRow({ item, index, onUpdate, onRemove }: {
  item: RxItem; index: number;
  onUpdate: (id: string, field: keyof RxItem, val: string) => void;
  onRemove: (id: string) => void;
}) {
  const drug = DRUGS.find(d => d.name === item.drug);
  const catColor = drug ? (CAT_COLOR[drug.category] ?? "var(--muted-foreground)") : "var(--muted-foreground)";

  return (
    <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }}
      className="rounded-2xl border border-border/40 bg-background overflow-hidden">
      {/* Drug name header */}
      <div className="flex items-center gap-3 border-b border-border/30 px-4 py-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-full font-mono text-[9px] font-black"
          style={{ background:"var(--foreground)", color:"var(--background)" }}>
          {index + 1}
        </span>
        <HIcon src={HI.pill} className="size-4 shrink-0" style={{ color: catColor } as React.CSSProperties} />
        <div className="flex-1">
          <p className="font-sans text-[12.5px] font-bold text-foreground">{item.drug}</p>
          {drug && <p className="font-sans text-[9px] text-muted-foreground/60">{drug.genericName}</p>}
        </div>
        {drug && (
          <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold"
            style={{ background:`${catColor}15`, color:catColor }}>{drug.category}</span>
        )}
        <button onClick={() => onRemove(item.id)} aria-label="Remove medicine"
          className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-red-50 dark:hover:bg-red-900/20">
          <PiTrash className="size-3.5 text-muted-foreground/50 hover:text-red-500" />
        </button>
      </div>

      {/* Fields grid */}
      <div className="grid grid-cols-12 gap-2.5 px-4 py-3">
        <div className="col-span-2">
          <p className="mb-1 font-sans text-[8.5px] font-bold uppercase tracking-wide text-muted-foreground/50">Dose</p>
          {drug ? (
            <MiniSelect value={item.dose} options={drug.doses} onChange={v => onUpdate(item.id, "dose", v)} placeholder="Dose" />
          ) : (
            <input value={item.dose} onChange={e => onUpdate(item.id, "dose", e.target.value)}
              className="h-8 w-full rounded-lg border border-border/50 bg-background px-2.5 font-sans text-[10.5px] focus:outline-none" />
          )}
        </div>
        <div className="col-span-2">
          <p className="mb-1 font-sans text-[8.5px] font-bold uppercase tracking-wide text-muted-foreground/50">Route</p>
          <MiniSelect value={item.route} options={drug?.routes ?? ROUTES_ALL} onChange={v => onUpdate(item.id, "route", v)} placeholder="Route" />
        </div>
        <div className="col-span-3">
          <p className="mb-1 font-sans text-[8.5px] font-bold uppercase tracking-wide text-muted-foreground/50">Frequency</p>
          <MiniSelect value={item.frequency} options={FREQUENCIES} onChange={v => onUpdate(item.id, "frequency", v)} placeholder="Frequency" />
        </div>
        <div className="col-span-2">
          <p className="mb-1 font-sans text-[8.5px] font-bold uppercase tracking-wide text-muted-foreground/50">Duration</p>
          <MiniSelect value={item.duration} options={DURATIONS} onChange={v => onUpdate(item.id, "duration", v)} placeholder="Duration" />
        </div>
        <div className="col-span-1">
          <p className="mb-1 font-sans text-[8.5px] font-bold uppercase tracking-wide text-muted-foreground/50">Qty</p>
          <input value={item.qty} onChange={e => onUpdate(item.id, "qty", e.target.value)}
            placeholder="—" className="h-8 w-full rounded-lg border border-border/50 bg-background px-2 font-mono text-[10.5px] focus:outline-none text-center" />
        </div>
        <div className="col-span-2">
          <p className="mb-1 font-sans text-[8.5px] font-bold uppercase tracking-wide text-muted-foreground/50">Instructions</p>
          <input value={item.instructions} onChange={e => onUpdate(item.id, "instructions", e.target.value)}
            placeholder="e.g. with food" className="h-8 w-full rounded-lg border border-border/50 bg-background px-2.5 font-sans text-[10.5px] focus:outline-none" />
        </div>
      </div>
    </motion.div>
  );
}

// ─── New Rx Drawer ────────────────────────────────────────────────────────────

function NewRxDrawer({ open, patient, onClose, onSave }: {
  open: boolean; patient: QueuePatient | null;
  onClose: () => void; onSave: (rx: Prescription) => void;
}) {
  const [items, setItems]       = useState<RxItem[]>([]);
  const [diagnosis, setDiag]    = useState("");
  const [notes, setNotes]       = useState("");
  const [saved, setSaved]       = useState(false);

  useEffect(() => {
    if (!open) { setItems([]); setDiag(""); setNotes(""); setSaved(false); }
    else if (patient) setDiag(patient.diagnosis);
  }, [open, patient]);

  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [open, onClose]);

  const addDrug = (d: Drug) => {
    setItems(prev => [...prev, {
      id: `I${Date.now()}`, drug: d.name,
      dose: d.doses[0] ?? "", route: d.routes[0] ?? "PO",
      frequency: d.defaultFreq, duration: "1 month",
      instructions: "", qty: "30",
    }]);
  };

  const updateItem = (id: string, field: keyof RxItem, val: string) =>
    setItems(prev => prev.map(i => i.id === id ? { ...i, [field]: val } : i));
  const removeItem = (id: string) =>
    setItems(prev => prev.filter(i => i.id !== id));

  const handleSave = (share = false) => {
    if (!patient || items.length === 0) return;
    const rx: Prescription = {
      id: `RX${Date.now()}`, patientId: patient.id,
      date: new Date().toISOString().split("T")[0],
      time: new Date().toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" }),
      visitType: patient.visitType, doctor: patient.consultedBy,
      specialty: "General",  diagnosis, items, notes,
      status: "active",
      ...(share ? { sharedAt: new Date().toISOString(), sharedVia:"WhatsApp" } : {}),
    };
    onSave(rx);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 1500);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} transition={{ duration:0.18 }}
            className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
          <motion.div initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }} transition={PANEL_SPRING}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-[680px] flex-col bg-background shadow-2xl"
            style={{ borderLeft:"1px solid var(--border)" }}>

            {/* Header */}
            <div className="flex shrink-0 items-start justify-between border-b border-border/40 px-6 py-4">
              <div>
                <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                  New Prescription
                </p>
                <h2 className="mt-0.5 font-display text-[20px] font-black leading-none tracking-[-0.03em]">
                  {patient?.name}
                </h2>
                {patient && (
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-sans text-[10.5px] text-muted-foreground">{patient.age}y · {patient.gender} · {patient.bloodGroup}</span>
                    <span className="h-3 w-px bg-border/50" />
                    <span className="font-mono text-[9.5px] text-muted-foreground/60">{patient.mrn}</span>
                    {patient.allergies.length > 0 && (
                      <>
                        <span className="h-3 w-px bg-border/50" />
                        <span className="flex items-center gap-1 font-sans text-[9.5px] font-bold" style={{ color:"oklch(0.45 0.22 15)" }}>
                          <PiWarningCircle className="size-3" />
                          Allergy: {patient.allergies.join(", ")}
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
              <button onClick={onClose} aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
                <PiX className="size-4" />
              </button>
            </div>

            {/* Diagnosis */}
            <div className="shrink-0 border-b border-border/30 px-6 py-3">
              <div className="flex items-center gap-2 mb-1.5">
                <HIcon src={HI.icd} className="size-3.5 text-muted-foreground/60" />
                <label className="font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">
                  Diagnosis / Indication
                </label>
              </div>
              <input value={diagnosis} onChange={e => setDiag(e.target.value)}
                placeholder="e.g. Essential Hypertension (I10); T2DM (E11.9)"
                className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 font-sans text-[12px] placeholder:text-muted-foreground/35 focus:border-foreground/40 focus:outline-none transition-colors" />
            </div>

            {/* Medicine list */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
              <div className="flex items-center justify-between mb-1">
                <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                  Medicines — {items.length}
                </p>
              </div>

              {items.length === 0 && (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border/50 py-10">
                  <HIcon src={HI.blister} className="size-10 text-muted-foreground/20" />
                  <p className="font-sans text-[11.5px] text-muted-foreground/40">Search and add medicines below</p>
                </div>
              )}

              <AnimatePresence>
                {items.map((item, i) => (
                  <RxItemRow key={item.id} item={item} index={i}
                    onUpdate={updateItem} onRemove={removeItem} />
                ))}
              </AnimatePresence>

              {/* Drug search */}
              <div className="flex items-center gap-2">
                <DrugSearchInput onSelect={addDrug} />
              </div>

              {/* Notes */}
              <div>
                <div className="flex items-center gap-2 mb-1.5 mt-2">
                  <PiNote className="size-3.5 text-muted-foreground/50" />
                  <label className="font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">
                    Prescription Notes
                  </label>
                </div>
                <textarea value={notes} onChange={e => setNotes(e.target.value)}
                  placeholder="e.g. Review in 4 weeks. Avoid NSAIDs. Low sodium diet. Pharmacy dispense 1 strip at a time…"
                  rows={3}
                  className="w-full resize-none rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12px] placeholder:text-muted-foreground/35 focus:border-foreground/40 focus:outline-none transition-colors" />
              </div>
            </div>

            {/* Footer actions */}
            <div className="shrink-0 border-t border-border/40 px-6 py-4">
              {saved ? (
                <div className="flex items-center justify-center gap-2 rounded-full py-3 font-sans text-[12px] font-bold"
                  style={{ background:"oklch(0.65 0.22 145 / 0.15)", color:"oklch(0.50 0.22 145)" }}>
                  <PiCheck className="size-4" /> Prescription Saved
                </div>
              ) : (
                <div className="flex gap-2">
                  <button onClick={onClose}
                    className="rounded-full border border-border/60 px-4 py-2.5 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
                    Cancel
                  </button>
                  <button onClick={() => handleSave(false)} disabled={items.length === 0}
                    className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2.5 font-sans text-[11px] font-semibold transition-colors hover:bg-muted disabled:opacity-40">
                    <PiCheck className="size-3.5" /> Save Draft
                  </button>
                  <button onClick={() => handleSave(true)} disabled={items.length === 0}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110 disabled:opacity-40"
                    style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
                    <PiShareNetwork className="size-4" /> Save & Share with Patient
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Share Modal ──────────────────────────────────────────────────────────────

function ShareModal({ open, rxId, patientName, onClose, onShare }: {
  open: boolean; rxId: string; patientName: string;
  onClose: () => void; onShare: (via: string) => void;
}) {
  const [sent, setSent] = useState(false);

  useEffect(() => { if (!open) setSent(false); }, [open]);

  const channels = [
    { id:"whatsapp", icon:<PiWhatsappLogo className="size-5" />, label:"WhatsApp",  color:"oklch(0.65 0.22 145)" },
    { id:"sms",      icon:<PiBell className="size-5" />,         label:"SMS",       color:"oklch(0.55 0.15 250)" },
    { id:"email",    icon:<PiEnvelope className="size-5" />,     label:"Email",     color:"oklch(0.55 0.18 220)" },
    { id:"print",    icon:<PiPrinter className="size-5" />,      label:"Print",     color:"oklch(0.55 0.00 0)"   },
    { id:"copy",     icon:<PiCopy className="size-5" />,         label:"Copy Link", color:"oklch(0.60 0.20 290)" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} transition={{ duration:0.15 }}
            className="fixed inset-0 z-50 bg-foreground/25 backdrop-blur-sm" onClick={onClose} />
          <motion.div initial={{ opacity:0, scale:0.95, y:10 }} animate={{ opacity:1, scale:1, y:0 }}
            exit={{ opacity:0, scale:0.95, y:10 }} transition={POP_SPRING}
            className="fixed left-1/2 top-1/2 z-50 w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-background p-6 shadow-2xl"
            style={{ border:"1px solid var(--border)" }}>

            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Share Prescription</p>
                <h3 className="mt-0.5 font-display text-[18px] font-black tracking-[-0.03em]">{patientName}</h3>
                <p className="font-mono text-[9.5px] text-muted-foreground/60 mt-0.5">{rxId}</p>
              </div>
              <button onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
                <PiX className="size-4" />
              </button>
            </div>

            {sent ? (
              <div className="flex flex-col items-center gap-3 py-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full"
                  style={{ background:"oklch(0.65 0.22 145 / 0.15)" }}>
                  <PiCheck className="size-6" style={{ color:"oklch(0.50 0.22 145)" }} />
                </div>
                <p className="font-sans text-[13px] font-bold text-foreground">Prescription Shared</p>
                <p className="font-sans text-[10.5px] text-muted-foreground">Patient notified successfully</p>
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {channels.map(ch => (
                  <button key={ch.id}
                    onClick={() => { onShare(ch.id); setSent(true); setTimeout(onClose, 1800); }}
                    className="flex flex-col items-center gap-2 rounded-2xl border border-border/40 py-4 px-2 transition-all hover:border-foreground/30 hover:bg-muted/30"
                    style={{ color: ch.color }}>
                    {ch.icon}
                    <p className="font-sans text-[9px] font-bold">{ch.label}</p>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Rx History Card ──────────────────────────────────────────────────────────

const VISIT_META: Record<VisitType, { label:string; icon: React.ReactNode; color:string }> = {
  opd:       { label:"OPD",       icon:<PiHospital className="size-3" />,      color:"oklch(0.55 0.15 250)" },
  tele:      { label:"Tele",      icon:<PiVideoCamera className="size-3" />,   color:"oklch(0.65 0.22 145)" },
  ipd:       { label:"IPD",       icon:<PiHospital className="size-3" />,       color:"oklch(0.55 0.22 27)"  },
  emergency: { label:"Emergency", icon:<PiWarningCircle className="size-3" />, color:"oklch(0.45 0.22 15)"  },
};

const STATUS_COLOR: Record<RxStatus, { bg:string; text:string; label:string }> = {
  active:    { bg:"oklch(0.65 0.22 145 / 0.12)", text:"oklch(0.50 0.22 145)", label:"Active"    },
  dispensed: { bg:"oklch(0.55 0.15 250 / 0.12)", text:"oklch(0.50 0.15 250)", label:"Dispensed" },
  expired:   { bg:"oklch(0.55 0.00 0 / 0.10)",   text:"oklch(0.50 0.00 0)",   label:"Expired"   },
  draft:     { bg:"oklch(0.60 0.16 80 / 0.12)",  text:"oklch(0.50 0.16 80)",  label:"Draft"     },
};

function RxHistoryCard({ rx, onShare }: { rx: Prescription; onShare: (rx: Prescription) => void }) {
  const [expanded, setExpanded] = useState(false);
  const vm = VISIT_META[rx.visitType];
  const sm = STATUS_COLOR[rx.status];

  return (
    <div className="rounded-2xl bg-card overflow-hidden" style={{ border:"1px solid var(--border)" }}>
      {/* Card header */}
      <button className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-muted/20 transition-colors"
        onClick={() => setExpanded(e => !e)}>
        {/* Date block */}
        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-foreground text-background">
          <p className="font-mono text-[14px] font-black leading-none">{rx.date.slice(8)}</p>
          <p className="font-sans text-[8px] font-bold uppercase">{new Date(rx.date).toLocaleString("en-US",{month:"short"})}</p>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold"
              style={{ background:`${vm.color}15`, color:vm.color }}>
              {vm.icon} {vm.label}
            </span>
            <span className="rounded-full px-2 py-0.5 font-sans text-[8.5px] font-black"
              style={{ background:sm.bg, color:sm.text }}>{sm.label}</span>
            {rx.sharedAt && (
              <span className="flex items-center gap-1 font-sans text-[8.5px] text-muted-foreground/60">
                <PiShareNetwork className="size-3" /> Shared via {rx.sharedVia}
              </span>
            )}
          </div>
          <p className="mt-1 font-sans text-[11.5px] font-bold text-foreground truncate">{rx.diagnosis}</p>
          <p className="font-sans text-[9.5px] text-muted-foreground">{rx.doctor} · {rx.time}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-sans text-[10px] text-muted-foreground">{rx.items.length} medicine{rx.items.length !== 1 ? "s" : ""}</span>
          <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration:0.15 }}>
            <PiCaretDown className="size-4 text-muted-foreground" />
          </motion.div>
        </div>
      </button>

      {/* Expanded content */}
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height:0, opacity:0 }} animate={{ height:"auto", opacity:1 }}
            exit={{ height:0, opacity:0 }} transition={{ duration:0.2 }}
            className="overflow-hidden border-t border-border/30">
            {/* Medicine table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/25">
                    {["#","Medicine","Dose","Route","Frequency","Duration","Qty","Instructions"].map(h => (
                      <th key={h} className="px-4 py-2 text-left font-sans text-[8.5px] font-bold uppercase tracking-wide text-muted-foreground/50">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {rx.items.map((item, i) => {
                    const drug = DRUGS.find(d => d.name === item.drug);
                    const cc   = drug ? (CAT_COLOR[drug.category] ?? "var(--muted-foreground)") : "var(--muted-foreground)";
                    return (
                      <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-2.5 font-mono text-[10px] text-muted-foreground/50">{i+1}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <HIcon src={HI.pill} className="size-3.5 shrink-0" style={{ color:cc } as React.CSSProperties} />
                            <div>
                              <p className="font-sans text-[11.5px] font-bold text-foreground">{item.drug}</p>
                              {drug && <p className="font-sans text-[8.5px] text-muted-foreground/60">{drug.genericName}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[11px] font-bold" style={{ color:"var(--accent)" }}>{item.dose}</td>
                        <td className="px-4 py-2.5 font-sans text-[10.5px] text-foreground/70">{item.route}</td>
                        <td className="px-4 py-2.5 font-sans text-[10.5px] text-foreground/70">{item.frequency}</td>
                        <td className="px-4 py-2.5 font-sans text-[10.5px] text-foreground/70">{item.duration}</td>
                        <td className="px-4 py-2.5 font-mono text-[10.5px]">{item.qty}</td>
                        <td className="px-4 py-2.5 font-sans text-[10px] text-muted-foreground">{item.instructions || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* Notes */}
            {rx.notes && (
              <div className="flex items-start gap-3 border-t border-border/25 px-5 py-3">
                <PiNote className="size-4 shrink-0 mt-0.5 text-muted-foreground/50" />
                <p className="font-sans text-[11.5px] text-foreground/70 leading-relaxed">{rx.notes}</p>
              </div>
            )}
            {/* Actions */}
            <div className="flex items-center gap-2 border-t border-border/25 px-5 py-3">
              <button onClick={() => onShare(rx)}
                className="flex items-center gap-1.5 rounded-full border border-border/50 px-3.5 py-1.5 font-sans text-[10.5px] font-semibold transition-colors hover:bg-muted">
                <PiShareNetwork className="size-3.5" /> Share
              </button>
              <button
                className="flex items-center gap-1.5 rounded-full border border-border/50 px-3.5 py-1.5 font-sans text-[10.5px] font-semibold transition-colors hover:bg-muted">
                <PiPrinter className="size-3.5" /> Print
              </button>
              <button
                className="flex items-center gap-1.5 rounded-full border border-border/50 px-3.5 py-1.5 font-sans text-[10.5px] font-semibold transition-colors hover:bg-muted">
                <PiPencilSimple className="size-3.5" /> Amend
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Visit type badge ─────────────────────────────────────────────────────────

function VisitBadge({ type }: { type: VisitType }) {
  const { label, icon, color } = VISIT_META[type];
  return (
    <span className="flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold"
      style={{ background:`${color}15`, color }}>
      {icon}{label}
    </span>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function liveClock() {
  return new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", second:"2-digit" });
}

export default function PrescriptionsPage() {
  const [clock, setClock]             = useState(liveClock());
  const [queue, setQueue]             = useState<QueuePatient[]>(QUEUE);
  const [rxHistory, setRxHistory]     = useState<Record<string, Prescription[]>>(MOCK_RX);
  const [selected, setSelected]       = useState<QueuePatient>(QUEUE[0]);
  const [search, setSearch]           = useState("");
  const [filter, setFilter]           = useState<"all"|VisitType>("all");
  const [newRxOpen, setNewRxOpen]     = useState(false);
  const [shareTarget, setShareTarget] = useState<Prescription | null>(null);

  useEffect(() => {
    const t = setInterval(() => setClock(liveClock()), 1000);
    return () => clearInterval(t);
  }, []);

  const filteredQueue = useMemo(() =>
    queue.filter(p =>
      (filter === "all" || p.visitType === filter) &&
      (!search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.mrn.toLowerCase().includes(search.toLowerCase()) ||
        p.healthId.toLowerCase().includes(search.toLowerCase())
      )
    ), [queue, search, filter]);

  const patientRx = useMemo(() => rxHistory[selected.id] ?? [], [rxHistory, selected.id]);
  const pendingCount = queue.filter(p => !p.rxDone).length;

  const handleSaveRx = (rx: Prescription) => {
    setRxHistory(prev => ({ ...prev, [rx.patientId]: [rx, ...(prev[rx.patientId] ?? [])] }));
    setQueue(prev => prev.map(p => p.id === rx.patientId ? { ...p, rxDone: true } : p));
  };

  const handleShare = (via: string) => {
    if (!shareTarget) return;
    setRxHistory(prev => ({
      ...prev,
      [shareTarget.patientId]: (prev[shareTarget.patientId] ?? []).map(r =>
        r.id === shareTarget.id ? { ...r, sharedAt: new Date().toISOString(), sharedVia: via } : r
      ),
    }));
  };

  return (
    <div className="flex flex-col gap-5 px-6 py-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Dashboard › Clinical
          </p>
          <div className="mt-1 flex items-center gap-3">
            <HIcon src={HI.rx} className="size-8 text-foreground/80" />
            <h1 className="font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
              Prescription Management
            </h1>
          </div>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 animate-pulse rounded-full" style={{ background:"var(--accent)" }} />
              {pendingCount} awaiting prescription
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button aria-label="Alerts"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
            <PiBell className="size-4" />
          </button>
          <button onClick={() => setNewRxOpen(true)}
            className="flex items-center gap-2 rounded-full px-5 py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110"
            style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
            <HIcon src={HI.rx} className="size-4" />
            New Prescription
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label:"Today's Queue",  value: queue.length,                              unit:"patients",    color:"var(--foreground)" },
          { label:"Awaiting Rx",    value: pendingCount,                              unit:"pending",     color:"var(--accent)"     },
          { label:"Rx Issued Today",value: queue.filter(p => p.rxDone).length,        unit:"prescriptions",color:"oklch(0.65 0.22 145)"},
          { label:"Via Telehealth", value: queue.filter(p => p.visitType==="tele").length, unit:"patients",color:"oklch(0.55 0.15 250)" },
        ].map(k => (
          <div key={k.label} className="rounded-2xl bg-card px-5 py-4">
            <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">{k.label}</p>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="font-display text-[28px] font-black leading-none tracking-[-0.04em]"
                style={{ color: k.color }}>{k.value}</p>
              <p className="font-sans text-[10px] text-muted-foreground">{k.unit}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── 2-panel layout ── */}
      <div className="flex gap-5">

        {/* ── Patient Queue (left) ── */}
        <div className="flex w-[280px] shrink-0 flex-col gap-3">
          {/* Search */}
          <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-card px-3 py-2 focus-within:border-foreground/40 transition-colors">
            <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground/50" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Name, MRN…"
              className="flex-1 bg-transparent font-sans text-[11.5px] placeholder:text-muted-foreground/40 focus:outline-none" />
            {search && <button onClick={() => setSearch("")}><PiX className="size-3.5 text-muted-foreground/40" /></button>}
          </div>

          {/* Visit type filter */}
          <div className="flex flex-wrap gap-1">
            {([["all","All"], ["opd","OPD"], ["tele","Tele"], ["ipd","IPD"]] as const).map(([v,l]) => (
              <button key={v} onClick={() => setFilter(v)}
                className="rounded-full px-3 py-1 font-sans text-[9.5px] font-bold transition-colors"
                style={filter === v ? { background:"var(--foreground)", color:"var(--background)" } : { color:"var(--muted-foreground)" }}>
                {l}
              </button>
            ))}
          </div>

          {/* Queue list */}
          <div className="flex flex-col gap-1.5">
            {filteredQueue.map(p => {
              const isSelected = p.id === selected.id;
              const vm = VISIT_META[p.visitType];
              return (
                <motion.button key={p.id} whileHover={{ x:2 }}
                  onClick={() => setSelected(p)}
                  className="flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all"
                  style={isSelected
                    ? { borderColor:"var(--accent)", background:"color-mix(in oklch, var(--accent) 8%, var(--card))" }
                    : { borderColor:"var(--border)", background:"var(--card)" }}>
                  {/* Avatar */}
                  <div className="relative">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-black"
                      style={isSelected
                        ? { background:"var(--accent)", color:"var(--accent-foreground)" }
                        : { background:"var(--muted)", color:"var(--foreground)" }}>
                      {p.name.split(" ").map(w => w[0]).join("").slice(0,2)}
                    </div>
                    {!p.rxDone && (
                      <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background"
                        style={{ background:"var(--accent)" }} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-sans text-[11.5px] font-bold text-foreground truncate">{p.name}</p>
                      {p.rxDone
                        ? <PiCheck className="size-3.5 shrink-0" style={{ color:"oklch(0.65 0.22 145)" }} />
                        : <span className="shrink-0 h-1.5 w-1.5 rounded-full" style={{ background:"var(--accent)" }} />
                      }
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <VisitBadge type={p.visitType} />
                      <span className="font-sans text-[9px] text-muted-foreground">{p.age}y</span>
                    </div>
                    <p className="mt-1 font-sans text-[9.5px] text-muted-foreground/70 line-clamp-1">{p.chiefComplaint}</p>
                    <p className="font-sans text-[9px] text-muted-foreground/50 mt-0.5">
                      {p.consultedBy} · {p.consultedAt}
                    </p>
                    {p.allergies.length > 0 && (
                      <p className="mt-1 flex items-center gap-1 font-sans text-[8.5px] font-bold" style={{ color:"oklch(0.45 0.22 15)" }}>
                        <PiWarningCircle className="size-3" />
                        {p.allergies.join(", ")}
                      </p>
                    )}
                  </div>
                </motion.button>
              );
            })}
            {filteredQueue.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <PiUser className="size-8 text-muted-foreground/25" />
                <p className="font-sans text-[11px] text-muted-foreground/50">No patients</p>
              </div>
            )}
          </div>
        </div>

        {/* ── Prescription workspace (right) ── */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">

          {/* Patient header */}
          <div className="rounded-2xl bg-card">
            {/* Allergy alert */}
            {selected.allergies.length > 0 && (
              <div className="flex items-center gap-3 rounded-t-2xl border-b border-border/40 px-5 py-2.5"
                style={{ background:"oklch(0.45 0.22 15 / 0.07)", borderTop:"2px solid oklch(0.45 0.22 15 / 0.4)" }}>
                <PiWarningCircle className="size-4 shrink-0" style={{ color:"oklch(0.45 0.22 15)" }} />
                <p className="font-sans text-[10.5px] font-bold" style={{ color:"oklch(0.45 0.22 15)" }}>
                  ALLERGY: {selected.allergies.join(", ")} — Avoid prescribing these drugs
                </p>
              </div>
            )}

            <div className="flex items-center gap-5 px-6 py-4">
              <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-foreground font-display text-[18px] font-black text-background"
                style={{ height:"52px", width:"52px" }}>
                {selected.name.split(" ").map(w => w[0]).join("").slice(0,2)}
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[22px] font-black leading-none tracking-[-0.03em]">{selected.name}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-sans text-[11px] text-muted-foreground">{selected.age}y · {selected.gender} · {selected.bloodGroup}</span>
                      <span className="h-3 w-px bg-border/60" />
                      <span className="font-mono text-[10px] text-muted-foreground/70">{selected.mrn}</span>
                      <span className="h-3 w-px bg-border/60" />
                      <span className="font-mono text-[10px] font-bold" style={{ color:"var(--accent)" }}>{selected.healthId}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                      <VisitBadge type={selected.visitType} />
                      <span className="font-sans text-[10.5px] text-muted-foreground">Consulted by {selected.consultedBy} at {selected.consultedAt}</span>
                    </div>
                  </div>
                  <button onClick={() => setNewRxOpen(true)}
                    className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
                    style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
                    <PiPlus className="size-3.5" /> New Rx
                  </button>
                </div>
                <div className="mt-2 rounded-xl border border-border/40 bg-background px-4 py-2">
                  <p className="font-sans text-[9px] font-bold uppercase tracking-wide text-muted-foreground/50 mb-0.5">Today's Complaint / Diagnosis</p>
                  <p className="font-sans text-[11.5px] text-foreground/80">{selected.diagnosis}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Prescription history */}
          <div className="flex items-center justify-between">
            <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              Prescription History — {patientRx.length} record{patientRx.length !== 1 ? "s" : ""}
            </p>
            {selected.rxDone && (
              <span className="flex items-center gap-1.5 font-sans text-[10px] font-bold" style={{ color:"oklch(0.65 0.22 145)" }}>
                <PiCheck className="size-3.5" /> Rx issued today
              </span>
            )}
          </div>

          {patientRx.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border/50 py-16">
              <HIcon src={HI.doc} className="size-12 text-muted-foreground/20" />
              <div className="text-center">
                <p className="font-sans text-[13px] font-bold text-foreground/60">No prescription history</p>
                <p className="font-sans text-[11px] text-muted-foreground/40 mt-1">Prescriptions will appear here once issued</p>
              </div>
              <button onClick={() => setNewRxOpen(true)}
                className="flex items-center gap-2 rounded-full px-5 py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110"
                style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
                <PiPlus className="size-3.5" /> Issue First Prescription
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {patientRx.map(rx => (
                <RxHistoryCard key={rx.id} rx={rx} onShare={rx => setShareTarget(rx)} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Drawers & Modals ── */}
      <NewRxDrawer
        open={newRxOpen}
        patient={selected}
        onClose={() => setNewRxOpen(false)}
        onSave={handleSaveRx}
      />
      <ShareModal
        open={!!shareTarget}
        rxId={shareTarget?.id ?? ""}
        patientName={selected.name}
        onClose={() => setShareTarget(null)}
        onShare={handleShare}
      />
    </div>
  );
}
