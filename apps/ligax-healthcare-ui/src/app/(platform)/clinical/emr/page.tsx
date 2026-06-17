"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiMagnifyingGlass, PiX, PiPlus, PiCaretDown,
  PiCheck, PiWarningCircle,
  PiPrinter, PiBell, PiPencilSimple,
  PiUser, PiUsers, PiCalendar,
  PiArrowUp, PiArrowDown,
  PiShieldCheck, PiClockCounterClockwise, PiTrash,
  PiLock, PiCaretRight,
} from "react-icons/pi";
import {
  LineChart, Line, XAxis, YAxis, ResponsiveContainer,
  Tooltip, AreaChart, Area,
} from "recharts";
import { PANEL_SPRING, POP_SPRING } from "@/lib/motion";

// ─── HIcon ────────────────────────────────────────────────────────────────────
function HIcon({ src, className = "" }: { src: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-block ${className}`}
      style={{
        maskImage: `url('${src}')`, WebkitMaskImage: `url('${src}')`,
        maskSize: "contain", WebkitMaskSize: "contain",
        maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat",
        maskPosition: "center", WebkitMaskPosition: "center",
        backgroundColor: "currentColor",
      }} />
  );
}

const HI = {
  clinical:    "/health-icons/filled/symbols/clinical_f.svg",
  rx:          "/health-icons/filled/symbols/rx.svg",
  heart:       "/health-icons/filled/symbols/heartbeat.svg",
  labSearch:   "/health-icons/filled/symbols/lab_search.svg",
  referral:    "/health-icons/filled/symbols/referral.svg",
  discharge:   "/health-icons/filled/symbols/discharge.svg",
  medical:     "/health-icons/filled/symbols/medical_advice.svg",
  icd:         "/health-icons/filled/symbols/icd_10.svg",
  bloodDrop:   "/health-icons/filled/body/blood_drop.svg",
  lungs:       "/health-icons/filled/body/lungs.svg",
  heartOrgan:  "/health-icons/filled/body/heart_organ.svg",
  kidneys:     "/health-icons/filled/body/kidneys.svg",
  dna:         "/health-icons/filled/body/dna.svg",
  pill:        "/health-icons/filled/medications/pill_1.svg",
  pills:       "/health-icons/filled/medications/pills_2.svg",
  prescription:"/health-icons/filled/objects/prescription_document.svg",
  register:    "/health-icons/filled/objects/register_book.svg",
} as const;

// ─── Types ────────────────────────────────────────────────────────────────────

type Gender  = "M" | "F";
type BloodGrp = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
type AllergyLevel = "severe" | "moderate" | "mild";
type MedStatus = "active" | "discontinued" | "on-hold";
type LabFlag = "high" | "low" | "normal" | "critical";
type NoteType = "soap" | "progress" | "discharge" | "referral";
type VitalKey = "bp_sys" | "bp_dia" | "hr" | "spo2" | "temp" | "rr" | "weight" | "bmi";

interface Patient {
  id: string; mrn: string; healthId: string;
  name: string; age: number; dob: string; gender: Gender;
  bloodGroup: BloodGrp; phone: string; address: string;
  primaryDoctor: string; specialty: string;
  allergies: Allergy[]; insuranceId?: string;
  lastVisit: string; nextAppointment?: string;
  activeConditions: Condition[];
  medications: Medication[];
  vitals: VitalEntry[];
  labs: LabResult[];
  notes: ClinicalNote[];
  history: MedicalHistory;
}

interface Allergy { substance: string; reaction: string; level: AllergyLevel }
interface Condition { icd: string; name: string; since: string; status: "active" | "resolved" | "chronic"; severity: string }
interface Medication { name: string; dose: string; route: string; frequency: string; prescribedBy: string; since: string; status: MedStatus; indication: string }
interface VitalEntry { date: string; time: string; bp_sys: number; bp_dia: number; hr: number; spo2: number; temp: number; rr: number; weight: number; bmi: number; recordedBy: string }
interface LabResult { id: string; date: string; panel: string; test: string; value: string; unit: string; refRange: string; flag: LabFlag; delta?: number }
interface ClinicalNote { id: string; date: string; type: NoteType; author: string; specialty: string; content: NoteContent }
interface NoteContent { subjective?: string; objective?: string; assessment?: string; plan?: string; body?: string }
interface MedicalHistory {
  pmh: { condition: string; since: string; notes: string }[];
  surgical: { procedure: string; date: string; surgeon: string; notes: string }[];
  family: { relation: string; condition: string }[];
  social: { smoking: string; alcohol: string; exercise: string; occupation: string; diet: string };
  immunizations: { vaccine: string; date: string; dose: string }[];
}

// ─── Audit ────────────────────────────────────────────────────────────────────

type AuditAction =
  | "PATIENT_ACCESSED" | "NOTE_CREATED"   | "NOTE_VIEWED"
  | "RECORD_ACCESSED"  | "LAB_ACCESSED"   | "MED_ACCESSED"
  | "RECORD_DELETED"   | "NOTE_AMENDED"   | "EXPORT_PRINTED";

interface AuditEntry {
  id: string; ts: string; action: AuditAction;
  user: string; role: string;
  patientId: string; patientName: string;
  detail: string; ipAddress: string;
}

// ─── ICD-10 Codes ─────────────────────────────────────────────────────────────

interface ICD10Code { code: string; description: string; category: string }

const ICD10_CODES: ICD10Code[] = [
  // Cardiovascular
  { code:"I10",    description:"Essential (primary) hypertension",                    category:"Cardiovascular" },
  { code:"I11.9",  description:"Hypertensive heart disease without heart failure",    category:"Cardiovascular" },
  { code:"I25.10", description:"Atherosclerotic heart disease of native coronary artery", category:"Cardiovascular" },
  { code:"I48.0",  description:"Paroxysmal atrial fibrillation",                     category:"Cardiovascular" },
  { code:"I48.2",  description:"Chronic atrial fibrillation, unspecified",            category:"Cardiovascular" },
  { code:"I50.9",  description:"Heart failure, unspecified",                          category:"Cardiovascular" },
  { code:"I50.31", description:"Acute diastolic (congestive) heart failure",          category:"Cardiovascular" },
  { code:"I63.9",  description:"Cerebral infarction, unspecified",                   category:"Cardiovascular" },
  { code:"I21.9",  description:"Acute myocardial infarction, unspecified",            category:"Cardiovascular" },
  { code:"I35.0",  description:"Aortic (valve) stenosis",                            category:"Cardiovascular" },
  { code:"I20.9",  description:"Angina pectoris, unspecified",                        category:"Cardiovascular" },
  // Endocrine
  { code:"E11.9",  description:"Type 2 diabetes mellitus without complications",      category:"Endocrine" },
  { code:"E11.65", description:"Type 2 diabetes mellitus with hyperglycaemia",        category:"Endocrine" },
  { code:"E10.9",  description:"Type 1 diabetes mellitus without complications",      category:"Endocrine" },
  { code:"E03.9",  description:"Hypothyroidism, unspecified",                         category:"Endocrine" },
  { code:"E05.90", description:"Thyrotoxicosis, unspecified",                         category:"Endocrine" },
  { code:"E78.5",  description:"Hyperlipidaemia, unspecified",                        category:"Endocrine" },
  { code:"E11.40", description:"Type 2 DM with diabetic neuropathy, unspecified",     category:"Endocrine" },
  { code:"E66.9",  description:"Obesity, unspecified",                                category:"Endocrine" },
  { code:"E87.1",  description:"Hypo-osmolality and hyponatraemia",                   category:"Endocrine" },
  // Respiratory
  { code:"J45.20", description:"Mild intermittent asthma, uncomplicated",             category:"Respiratory" },
  { code:"J44.1",  description:"COPD with acute exacerbation",                        category:"Respiratory" },
  { code:"J18.9",  description:"Pneumonia, unspecified organism",                     category:"Respiratory" },
  { code:"J06.9",  description:"Acute upper respiratory infection, unspecified",      category:"Respiratory" },
  { code:"J20.9",  description:"Acute bronchitis, unspecified",                       category:"Respiratory" },
  { code:"J96.00", description:"Acute respiratory failure, unspecified",              category:"Respiratory" },
  { code:"J38.5",  description:"Laryngeal spasm",                                     category:"Respiratory" },
  // Renal
  { code:"N18.1",  description:"Chronic kidney disease, stage 1",                    category:"Renal" },
  { code:"N18.2",  description:"Chronic kidney disease, stage 2 (mild)",             category:"Renal" },
  { code:"N18.3",  description:"Chronic kidney disease, stage 3 (moderate)",         category:"Renal" },
  { code:"N18.4",  description:"Chronic kidney disease, stage 4 (severe)",           category:"Renal" },
  { code:"N18.5",  description:"Chronic kidney disease, stage 5",                    category:"Renal" },
  { code:"N39.0",  description:"Urinary tract infection, site not specified",         category:"Renal" },
  { code:"N20.0",  description:"Calculus of kidney",                                  category:"Renal" },
  // Gastrointestinal
  { code:"K21.0",  description:"GORD with oesophagitis",                              category:"Gastro" },
  { code:"K57.30", description:"Diverticulosis of large intestine without perforation",category:"Gastro" },
  { code:"K92.1",  description:"Melaena",                                             category:"Gastro" },
  { code:"K76.0",  description:"Fatty liver, not elsewhere classified",               category:"Gastro" },
  { code:"K29.70", description:"Gastritis, unspecified, without bleeding",            category:"Gastro" },
  { code:"K80.20", description:"Calculus of gallbladder without cholecystitis",       category:"Gastro" },
  { code:"K25.9",  description:"Gastric ulcer, unspecified as acute or chronic",      category:"Gastro" },
  // Neurology
  { code:"G43.909",description:"Migraine, unspecified, not intractable",              category:"Neurology" },
  { code:"G20",    description:"Parkinson's disease",                                 category:"Neurology" },
  { code:"G35",    description:"Multiple sclerosis",                                  category:"Neurology" },
  { code:"G40.909",description:"Epilepsy, unspecified, not intractable",              category:"Neurology" },
  { code:"G47.00", description:"Insomnia, unspecified",                               category:"Neurology" },
  { code:"G25.9",  description:"Extrapyramidal and movement disorder, unspecified",   category:"Neurology" },
  // Psychiatry
  { code:"F32.9",  description:"Major depressive disorder, single episode, unspecified", category:"Psychiatry" },
  { code:"F41.1",  description:"Generalised anxiety disorder",                        category:"Psychiatry" },
  { code:"F10.20", description:"Alcohol dependence, uncomplicated",                   category:"Psychiatry" },
  { code:"F20.9",  description:"Schizophrenia, unspecified",                          category:"Psychiatry" },
  // Musculoskeletal
  { code:"M16.11", description:"Primary osteoarthritis, right hip",                  category:"Musculoskeletal" },
  { code:"M17.11", description:"Primary osteoarthritis, right knee",                 category:"Musculoskeletal" },
  { code:"M54.5",  description:"Low back pain",                                       category:"Musculoskeletal" },
  { code:"M06.9",  description:"Rheumatoid arthritis, unspecified",                   category:"Musculoskeletal" },
  { code:"M81.0",  description:"Age-related osteoporosis without pathological fracture", category:"Musculoskeletal" },
  { code:"M79.3",  description:"Panniculitis, unspecified",                           category:"Musculoskeletal" },
  // Infectious
  { code:"A41.9",  description:"Sepsis, unspecified organism",                        category:"Infectious" },
  { code:"B34.9",  description:"Viral infection, unspecified",                        category:"Infectious" },
  { code:"A09",    description:"Other gastroenteritis and colitis of infectious origin", category:"Infectious" },
  { code:"B20",    description:"Human immunodeficiency virus [HIV] disease",          category:"Infectious" },
  { code:"A15.0",  description:"Tuberculosis of lung",                                category:"Infectious" },
  // Oncology
  { code:"C50.919",description:"Malignant neoplasm of unspecified site of breast",    category:"Oncology" },
  { code:"C34.10", description:"Malignant neoplasm of upper lobe, unspecified bronchus or lung", category:"Oncology" },
  { code:"C18.9",  description:"Malignant neoplasm of colon, unspecified",           category:"Oncology" },
  { code:"C61",    description:"Malignant neoplasm of prostate",                      category:"Oncology" },
  { code:"C25.9",  description:"Malignant neoplasm of pancreas, unspecified",        category:"Oncology" },
  // Haematology
  { code:"D50.9",  description:"Iron deficiency anaemia, unspecified",               category:"Haematology" },
  { code:"D64.9",  description:"Anaemia, unspecified",                               category:"Haematology" },
  { code:"D69.6",  description:"Thrombocytopenia, unspecified",                      category:"Haematology" },
  { code:"D68.9",  description:"Coagulation defect, unspecified",                    category:"Haematology" },
  // Preventive / Encounters
  { code:"Z00.00", description:"General adult medical examination, no abnormal findings", category:"Preventive" },
  { code:"Z12.11", description:"Screening for malignant neoplasm of colon",          category:"Preventive" },
  { code:"Z23",    description:"Encounter for immunization",                          category:"Preventive" },
  { code:"Z51.11", description:"Encounter for antineoplastic chemotherapy",           category:"Preventive" },
  { code:"Z87.39", description:"Personal history of other endocrine, nutritional and metabolic diseases", category:"Preventive" },
];

// ─── Seed audit entries ───────────────────────────────────────────────────────

const SEED_AUDIT: AuditEntry[] = [
  { id:"AU01", ts:"2024-05-21T10:14:22", action:"PATIENT_ACCESSED", user:"Dr. Arjun Mehta", role:"Consultant", patientId:"P01", patientName:"Rajiv Sharma",   detail:"Patient chart opened",                      ipAddress:"10.1.2.41" },
  { id:"AU02", ts:"2024-05-21T10:15:04", action:"NOTE_VIEWED",      user:"Dr. Arjun Mehta", role:"Consultant", patientId:"P01", patientName:"Rajiv Sharma",   detail:"SOAP note N01 viewed",                      ipAddress:"10.1.2.41" },
  { id:"AU03", ts:"2024-05-21T10:22:48", action:"NOTE_CREATED",     user:"Dr. Arjun Mehta", role:"Consultant", patientId:"P01", patientName:"Rajiv Sharma",   detail:"SOAP note created — ICD I10, E11.9, I25.10",ipAddress:"10.1.2.41" },
  { id:"AU04", ts:"2024-05-21T09:00:11", action:"PATIENT_ACCESSED", user:"Dr. Priya Nair",  role:"Consultant", patientId:"P02", patientName:"Kavya Reddy",     detail:"Patient chart opened",                      ipAddress:"10.1.3.12" },
  { id:"AU05", ts:"2024-05-21T09:03:55", action:"LAB_ACCESSED",     user:"Dr. Priya Nair",  role:"Consultant", patientId:"P02", patientName:"Kavya Reddy",     detail:"Labs tab viewed — Thyroid Panel, Metabolic", ipAddress:"10.1.3.12" },
  { id:"AU06", ts:"2024-05-21T09:06:30", action:"NOTE_CREATED",     user:"Dr. Priya Nair",  role:"Consultant", patientId:"P02", patientName:"Kavya Reddy",     detail:"SOAP note created — ICD E11.9, E03.9",      ipAddress:"10.1.3.12" },
  { id:"AU07", ts:"2024-05-21T08:30:00", action:"PATIENT_ACCESSED", user:"Dr. Arjun Mehta", role:"Consultant", patientId:"P03", patientName:"James O'Brien",   detail:"Patient chart opened",                      ipAddress:"10.1.2.41" },
  { id:"AU08", ts:"2024-05-21T08:35:18", action:"RECORD_ACCESSED",  user:"Dr. Arjun Mehta", role:"Consultant", patientId:"P03", patientName:"James O'Brien",   detail:"Medications tab viewed",                    ipAddress:"10.1.2.41" },
  { id:"AU09", ts:"2024-05-21T08:40:02", action:"NOTE_CREATED",     user:"Dr. Arjun Mehta", role:"Consultant", patientId:"P03", patientName:"James O'Brien",   detail:"SOAP note created — ICD I50.9, I48.0, N18.3",ipAddress:"10.1.2.41"},
  { id:"AU10", ts:"2024-05-21T07:55:10", action:"EXPORT_PRINTED",   user:"Nurse Priya S.",  role:"Nurse",      patientId:"P01", patientName:"Rajiv Sharma",   detail:"Vitals report printed",                     ipAddress:"10.1.1.5" },
  { id:"AU11", ts:"2024-05-20T14:10:34", action:"RECORD_DELETED",   user:"Dr. Arjun Mehta", role:"Consultant", patientId:"P01", patientName:"Rajiv Sharma",   detail:"Draft note (N00-DRAFT) soft-deleted — reason: duplicate entry", ipAddress:"10.1.2.41" },
  { id:"AU12", ts:"2024-05-20T11:02:17", action:"MED_ACCESSED",     user:"Pharmacist Rajan",role:"Pharmacist", patientId:"P01", patientName:"Rajiv Sharma",   detail:"Medication list reviewed for dispensing",    ipAddress:"10.1.4.22" },
];

// ─── Mock Patients ────────────────────────────────────────────────────────────

const PATIENTS: Patient[] = [
  {
    id:"P01", mrn:"MRN-EMR001", healthId:"LX-2024-EMR001",
    name:"Rajiv Sharma", age:61, dob:"1963-04-12", gender:"M",
    bloodGroup:"B+", phone:"+91 98765 43210", address:"42, Raj Nagar, New Delhi — 110001",
    primaryDoctor:"Dr. Arjun Mehta", specialty:"Cardiology",
    lastVisit:"2024-05-20", nextAppointment:"2024-06-05",
    insuranceId:"INS-GRP-4521",
    allergies:[
      { substance:"Penicillin", reaction:"Anaphylaxis", level:"severe" },
      { substance:"Sulfonamides", reaction:"Rash, urticaria", level:"moderate" },
    ],
    activeConditions:[
      { icd:"I10", name:"Essential Hypertension", since:"2018-03", status:"chronic", severity:"Moderate" },
      { icd:"E11.9", name:"Type 2 Diabetes Mellitus", since:"2020-07", status:"chronic", severity:"Controlled" },
      { icd:"I25.10", name:"Coronary Artery Disease", since:"2022-01", status:"active", severity:"Stable" },
    ],
    medications:[
      { name:"Amlodipine",    dose:"5mg",   route:"PO", frequency:"Once daily",  prescribedBy:"Dr. Arjun Mehta",  since:"2023-01", status:"active",       indication:"Hypertension"   },
      { name:"Losartan",      dose:"50mg",  route:"PO", frequency:"Once daily",  prescribedBy:"Dr. Arjun Mehta",  since:"2022-06", status:"active",       indication:"Hypertension"   },
      { name:"Metformin",     dose:"500mg", route:"PO", frequency:"Twice daily", prescribedBy:"Dr. Priya Nair",   since:"2020-08", status:"active",       indication:"T2DM"           },
      { name:"Aspirin",       dose:"75mg",  route:"PO", frequency:"Once daily",  prescribedBy:"Dr. Arjun Mehta",  since:"2022-01", status:"active",       indication:"CAD, prophylaxis"},
      { name:"Atorvastatin",  dose:"40mg",  route:"PO", frequency:"At bedtime",  prescribedBy:"Dr. Arjun Mehta",  since:"2022-01", status:"active",       indication:"Dyslipidaemia"  },
      { name:"Atenolol",      dose:"50mg",  route:"PO", frequency:"Once daily",  prescribedBy:"Dr. Arjun Mehta",  since:"2020-03", status:"discontinued", indication:"Hypertension"   },
    ],
    vitals:[
      { date:"2024-05-21", time:"10:14", bp_sys:148, bp_dia:94, hr:82, spo2:97, temp:37.1, rr:16, weight:78, bmi:27.2, recordedBy:"Nurse Priya S." },
      { date:"2024-05-10", time:"09:30", bp_sys:142, bp_dia:90, hr:79, spo2:98, temp:36.9, rr:15, weight:78.5, bmi:27.3, recordedBy:"Nurse Arun K." },
      { date:"2024-04-22", time:"11:00", bp_sys:155, bp_dia:96, hr:85, spo2:97, temp:37.0, rr:17, weight:79, bmi:27.5, recordedBy:"Nurse Priya S." },
      { date:"2024-04-01", time:"10:45", bp_sys:138, bp_dia:88, hr:76, spo2:98, temp:36.8, rr:14, weight:79.5, bmi:27.7, recordedBy:"Nurse Arun K." },
      { date:"2024-03-15", time:"09:15", bp_sys:160, bp_dia:100, hr:90, spo2:96, temp:37.2, rr:18, weight:80, bmi:27.8, recordedBy:"Nurse Priya S." },
    ],
    labs:[
      { id:"L01", date:"2024-05-20", panel:"Metabolic Panel", test:"Fasting Glucose", value:"118",  unit:"mg/dL", refRange:"70–99",    flag:"high",   delta:+5  },
      { id:"L02", date:"2024-05-20", panel:"Metabolic Panel", test:"HbA1c",           value:"7.2",  unit:"%",     refRange:"<5.7",     flag:"high",   delta:-0.3},
      { id:"L03", date:"2024-05-20", panel:"Metabolic Panel", test:"Creatinine",      value:"1.1",  unit:"mg/dL", refRange:"0.7–1.2",  flag:"normal", delta:0   },
      { id:"L04", date:"2024-05-20", panel:"Metabolic Panel", test:"eGFR",            value:"72",   unit:"mL/min/1.73m²", refRange:">60", flag:"normal",delta:0 },
      { id:"L05", date:"2024-05-20", panel:"Lipid Profile",   test:"Total Cholesterol",value:"198", unit:"mg/dL", refRange:"<200",     flag:"normal", delta:-14 },
      { id:"L06", date:"2024-05-20", panel:"Lipid Profile",   test:"LDL",             value:"118",  unit:"mg/dL", refRange:"<100",     flag:"high",   delta:-10 },
      { id:"L07", date:"2024-05-20", panel:"Lipid Profile",   test:"HDL",             value:"42",   unit:"mg/dL", refRange:">40",      flag:"normal", delta:0   },
      { id:"L08", date:"2024-05-20", panel:"Lipid Profile",   test:"Triglycerides",   value:"185",  unit:"mg/dL", refRange:"<150",     flag:"high",   delta:-20 },
      { id:"L09", date:"2024-05-10", panel:"CBC",             test:"Haemoglobin",     value:"13.8", unit:"g/dL",  refRange:"13–17",    flag:"normal", delta:0   },
      { id:"L10", date:"2024-05-10", panel:"CBC",             test:"WBC",             value:"7.2",  unit:"×10³/µL",refRange:"4.5–11", flag:"normal", delta:0   },
      { id:"L11", date:"2024-05-10", panel:"CBC",             test:"Platelets",       value:"224",  unit:"×10³/µL",refRange:"150–400",flag:"normal", delta:0   },
    ],
    notes:[
      {
        id:"N01", date:"2024-05-21", type:"soap", author:"Dr. Arjun Mehta", specialty:"Cardiology",
        content:{
          subjective: "Patient presents for routine follow-up of hypertension and CAD. Reports mild dizziness in the mornings, worsened over the past 2 weeks. Denies chest pain, dyspnoea, or palpitations. Compliance with medication reported as regular except Losartan missed twice last week.",
          objective:  "BP 148/94 mmHg (R arm), HR 82 bpm, SpO₂ 97%, Weight 78 kg. CVS: S1 S2 heard, no murmur. Lungs clear to auscultation. No peripheral oedema.",
          assessment: "1. Essential Hypertension — suboptimally controlled, likely medication non-compliance. 2. T2DM — HbA1c 7.2%, glucose 118 mg/dL, improvement from previous 7.5%. 3. CAD — Stable, no new symptoms.",
          plan:       "1. Increase Losartan to 100mg OD. 2. Reinforce medication compliance counselling. 3. Refer dietitian for low-sodium diet review. 4. Repeat BP check in 4 weeks. 5. Continue current medications. 6. Next HbA1c in 3 months.",
        }
      },
      {
        id:"N02", date:"2024-04-22", type:"progress", author:"Dr. Arjun Mehta", specialty:"Cardiology",
        content:{ body: "Follow-up visit. BP improved slightly compared to March. LDL trending down with Atorvastatin. Advised to continue current plan. No new complaints. ECG stable, sinus rhythm. Next visit in 4 weeks." }
      },
    ],
    history:{
      pmh:[
        { condition:"Hypertension", since:"2018", notes:"On antihypertensives since 2018" },
        { condition:"Type 2 Diabetes", since:"2020", notes:"Diet-controlled initially, now pharmacotherapy" },
        { condition:"GERD", since:"2015", notes:"Resolved with lifestyle modification" },
      ],
      surgical:[
        { procedure:"Appendectomy", date:"1994-06", surgeon:"Unknown", notes:"Uneventful, no complications" },
        { procedure:"Coronary Angiogram", date:"2022-01", surgeon:"Dr. Arjun Mehta", notes:"Single vessel disease, LAD 60% stenosis. Medical management continued." },
      ],
      family:[
        { relation:"Father", condition:"Hypertension, MI at 58" },
        { relation:"Mother", condition:"Type 2 Diabetes" },
        { relation:"Brother", condition:"Hypertension" },
      ],
      social:{ smoking:"Ex-smoker (quit 2015, 15 pack-year history)", alcohol:"Occasional (1–2 units/week)", exercise:"Walks 30 min daily", occupation:"Retired civil servant", diet:"South Indian, high sodium" },
      immunizations:[
        { vaccine:"COVID-19 (Covishield)", date:"2021-04", dose:"Both doses + Booster" },
        { vaccine:"Influenza",             date:"2023-11", dose:"Annual" },
        { vaccine:"Pneumococcal (PPSV23)", date:"2021-09", dose:"Single dose" },
      ],
    }
  },
  {
    id:"P02", mrn:"MRN-EMR002", healthId:"LX-2024-EMR002",
    name:"Kavya Reddy", age:34, dob:"1990-08-25", gender:"F",
    bloodGroup:"O+", phone:"+91 87654 32109", address:"15, Banjara Hills, Hyderabad — 500034",
    primaryDoctor:"Dr. Priya Nair", specialty:"Endocrinology",
    lastVisit:"2024-05-20", nextAppointment:"2024-08-20",
    allergies:[{ substance:"NSAIDs", reaction:"GI upset, mild urticaria", level:"mild" }],
    activeConditions:[
      { icd:"E11.9", name:"Type 2 Diabetes Mellitus", since:"2022-01", status:"chronic", severity:"Controlled" },
      { icd:"E03.9", name:"Hypothyroidism", since:"2019-06", status:"chronic", severity:"Stable on Levothyroxine" },
    ],
    medications:[
      { name:"Metformin",     dose:"500mg", route:"PO", frequency:"Twice daily", prescribedBy:"Dr. Priya Nair", since:"2022-02", status:"active", indication:"T2DM" },
      { name:"Levothyroxine", dose:"50mcg", route:"PO", frequency:"Once daily (empty stomach)", prescribedBy:"Dr. Priya Nair", since:"2019-07", status:"active", indication:"Hypothyroidism" },
    ],
    vitals:[
      { date:"2024-05-20", time:"09:00", bp_sys:118, bp_dia:76, hr:72, spo2:99, temp:36.6, rr:14, weight:62, bmi:23.4, recordedBy:"Nurse Fatima H." },
    ],
    labs:[
      { id:"L12", date:"2024-05-20", panel:"Thyroid Panel",   test:"TSH",         value:"2.8", unit:"mIU/L",  refRange:"0.4–4.0",  flag:"normal", delta:-0.4 },
      { id:"L13", date:"2024-05-20", panel:"Thyroid Panel",   test:"Free T4",     value:"1.2", unit:"ng/dL",  refRange:"0.9–1.7",  flag:"normal", delta:0    },
      { id:"L14", date:"2024-05-20", panel:"Metabolic Panel", test:"HbA1c",       value:"6.4", unit:"%",      refRange:"<5.7",     flag:"high",   delta:-0.5 },
      { id:"L15", date:"2024-05-20", panel:"Metabolic Panel", test:"Fasting Glucose",value:"102",unit:"mg/dL",refRange:"70–99",  flag:"high",   delta:-8   },
    ],
    notes:[
      {
        id:"N03", date:"2024-05-20", type:"soap", author:"Dr. Priya Nair", specialty:"Endocrinology",
        content:{
          subjective:"Patient comes for 6-month diabetes review. Reports no hypoglycaemic episodes. Energy levels improved. Following diet plan. No polyuria or polydipsia.",
          objective:"BP 118/76, HR 72, Weight 62 kg, BMI 23.4. No goitre. No signs of thyrotoxicosis.",
          assessment:"1. T2DM — HbA1c improving (6.4% from 6.9%). Well controlled on current regimen. 2. Hypothyroidism — TSH 2.8, well controlled on Levothyroxine 50mcg.",
          plan:"1. Continue current medications. 2. Repeat HbA1c in 3 months. 3. Annual eye and foot check arranged. 4. TSH repeat in 6 months.",
        }
      },
    ],
    history:{
      pmh:[{ condition:"Gestational Diabetes (2021)", since:"2021", notes:"Resolved post-partum, now T2DM" }],
      surgical:[], family:[{ relation:"Mother", condition:"T2DM, Hypothyroidism" }],
      social:{ smoking:"Never", alcohol:"None", exercise:"Yoga 4×/week", occupation:"Software Engineer", diet:"Vegetarian" },
      immunizations:[
        { vaccine:"COVID-19 (Covaxin)", date:"2021-06", dose:"Both doses" },
        { vaccine:"HPV (Gardasil)",     date:"2018-03", dose:"3 doses completed" },
      ],
    }
  },
  {
    id:"P03", mrn:"MRN-EMR003", healthId:"LX-2024-EMR003",
    name:"James O'Brien", age:67, dob:"1957-11-03", gender:"M",
    bloodGroup:"A+", phone:"+1 (312) 555-0142", address:"847 N Michigan Ave, Chicago, IL 60611",
    primaryDoctor:"Dr. Arjun Mehta", specialty:"Cardiology",
    lastVisit:"2024-05-21", insuranceId:"BCBS-IL-29341",
    allergies:[{ substance:"Codeine", reaction:"Nausea, vomiting, dizziness", level:"moderate" }],
    activeConditions:[
      { icd:"I50.9", name:"Heart Failure (HFpEF)", since:"2023-06", status:"active", severity:"NYHA Class II" },
      { icd:"I48.0", name:"Atrial Fibrillation", since:"2023-08", status:"active", severity:"Paroxysmal" },
      { icd:"I10",   name:"Hypertension", since:"2015-01", status:"chronic", severity:"Moderate" },
      { icd:"N18.3", name:"Chronic Kidney Disease Stage 3", since:"2021-09", status:"chronic", severity:"Stable" },
    ],
    medications:[
      { name:"Furosemide",  dose:"40mg",  route:"PO", frequency:"Once daily", prescribedBy:"Dr. Arjun Mehta",since:"2023-06",status:"active",indication:"HFpEF, fluid overload" },
      { name:"Spironolactone",dose:"25mg",route:"PO", frequency:"Once daily", prescribedBy:"Dr. Arjun Mehta",since:"2023-07",status:"active",indication:"HFpEF" },
      { name:"Rivaroxaban", dose:"20mg",  route:"PO", frequency:"Once daily with evening meal",prescribedBy:"Dr. Arjun Mehta",since:"2023-09",status:"active",indication:"AF, stroke prophylaxis" },
      { name:"Carvedilol",  dose:"6.25mg",route:"PO", frequency:"Twice daily",prescribedBy:"Dr. Arjun Mehta",since:"2023-06",status:"active",indication:"HFpEF, HR control" },
      { name:"Ramipril",    dose:"5mg",   route:"PO", frequency:"Once daily", prescribedBy:"Dr. Arjun Mehta",since:"2015-02",status:"active",indication:"Hypertension, CKD protection" },
    ],
    vitals:[
      { date:"2024-05-21", time:"08:30", bp_sys:132, bp_dia:82, hr:74, spo2:96, temp:36.9, rr:16, weight:85, bmi:28.9, recordedBy:"ICU Nurse Lead" },
      { date:"2024-04-10", time:"10:00", bp_sys:138, bp_dia:86, hr:78, spo2:95, temp:36.8, rr:17, weight:87, bmi:29.6, recordedBy:"Nurse Arun K." },
    ],
    labs:[
      { id:"L16", date:"2024-05-21", panel:"Renal Panel", test:"Creatinine",  value:"1.8", unit:"mg/dL",   refRange:"0.7–1.2", flag:"high",   delta:+0.1 },
      { id:"L17", date:"2024-05-21", panel:"Renal Panel", test:"eGFR",        value:"38",  unit:"mL/min/1.73m²", refRange:">60", flag:"low", delta:-2 },
      { id:"L18", date:"2024-05-21", panel:"Renal Panel", test:"Potassium",   value:"4.8", unit:"mEq/L",   refRange:"3.5–5.0", flag:"normal", delta:+0.3 },
      { id:"L19", date:"2024-05-21", panel:"Cardiac",    test:"BNP",          value:"420", unit:"pg/mL",   refRange:"<100",    flag:"critical",delta:-80 },
      { id:"L20", date:"2024-05-21", panel:"Cardiac",    test:"Troponin I",   value:"0.04",unit:"ng/mL",   refRange:"<0.04",   flag:"high",   delta:0    },
    ],
    notes:[
      {
        id:"N04", date:"2024-05-21", type:"soap", author:"Dr. Arjun Mehta", specialty:"Cardiology",
        content:{
          subjective:"Patient presents with worsening dyspnoea on exertion over 3 days. Reports 2-pillow orthopnoea. No chest pain. Mild bilateral ankle swelling noted. Weight gain of 2kg in 5 days.",
          objective:"BP 132/82, HR 74 irreg, SpO₂ 96% RA. JVP elevated at 4cm above sternal angle. Fine bibasal crepitations. Pitting oedema 1+ bilateral ankles.",
          assessment:"1. HFpEF decompensation — likely fluid overload. 2. AF — rate controlled. 3. CKD Stage 3 — creatinine mildly worsened, monitor closely with diuresis.",
          plan:"1. IV Furosemide 80mg STAT, then monitor fluid balance. 2. Daily weights. 3. Strict fluid restriction 1.5L/day. 4. Reduce oral Furosemide to 20mg post-stabilisation. 5. Repeat U&E in 24h. 6. Echo arranged for tomorrow. 7. Cardiology review in 48h.",
        }
      },
    ],
    history:{
      pmh:[
        { condition:"Hypertension", since:"2015", notes:"On Ramipril" },
        { condition:"Hypercholesterolaemia", since:"2018", notes:"On statin, stopped due to myopathy" },
      ],
      surgical:[{ procedure:"Right Hip Replacement", date:"2019-03", surgeon:"Dr. Stefan Müller", notes:"Uneventful recovery" }],
      family:[{ relation:"Father", condition:"MI at 62, Hypertension" }, { relation:"Sister", condition:"Atrial Fibrillation" }],
      social:{ smoking:"Ex-smoker (quit 2000, 30 pack-year history)", alcohol:"Moderate (10 units/week)", exercise:"Limited due to dyspnoea", occupation:"Retired teacher", diet:"Western, high sodium" },
      immunizations:[
        { vaccine:"COVID-19 (Pfizer)", date:"2021-03", dose:"Both doses + 2 boosters" },
        { vaccine:"Influenza", date:"2023-11", dose:"Annual" },
      ],
    }
  },
];

// ─── Vitals config ────────────────────────────────────────────────────────────

const VITALS_META: Record<VitalKey, { label: string; unit: string; normal: [number, number]; icon?: string }> = {
  bp_sys:  { label:"Systolic BP",  unit:"mmHg",  normal:[90,130]  },
  bp_dia:  { label:"Diastolic BP", unit:"mmHg",  normal:[60,80]   },
  hr:      { label:"Heart Rate",   unit:"bpm",   normal:[60,100]  },
  spo2:    { label:"SpO₂",         unit:"%",     normal:[95,100]  },
  temp:    { label:"Temperature",  unit:"°C",    normal:[36.1,37.2]},
  rr:      { label:"Resp. Rate",   unit:"/min",  normal:[12,20]   },
  weight:  { label:"Weight",       unit:"kg",    normal:[50,100]  },
  bmi:     { label:"BMI",          unit:"kg/m²", normal:[18.5,24.9]},
};

// ─── Lab flag helper ──────────────────────────────────────────────────────────

function labColor(flag: LabFlag): string {
  return flag === "critical" ? "oklch(0.45 0.22 15)"
       : flag === "high"     ? "oklch(0.55 0.22 27)"
       : flag === "low"      ? "oklch(0.55 0.15 250)"
       : "oklch(0.65 0.22 145)";
}

// ─── SOAP Note Drawer ─────────────────────────────────────────────────────────

function AddNoteDrawer({ open, patientName, onClose, onSave, onAudit }: {
  open: boolean; patientName: string;
  onClose: () => void;
  onSave: (n: ClinicalNote) => void;
  onAudit: (action: AuditAction, detail: string) => void;
}) {
  const [type, setType]         = useState<NoteType>("soap");
  const [subj, setSubj]         = useState("");
  const [obj, setObj]           = useState("");
  const [assess, setAssess]     = useState("");
  const [plan, setPlan]         = useState("");
  const [body, setBody]         = useState("");
  const [icdCodes, setIcdCodes] = useState<ICD10Code[]>([]);
  const [saved, setSaved]       = useState(false);
  const [touched, setTouched]   = useState(false);

  useEffect(() => {
    if (!open) {
      setSubj(""); setObj(""); setAssess(""); setPlan(""); setBody("");
      setIcdCodes([]); setSaved(false); setTouched(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [open, onClose]);

  // NABH: SOAP enforcement — S, A, P are required; O is recommended
  const soapErrors = type === "soap" ? {
    S: !subj.trim(),
    A: !assess.trim(),
    P: !plan.trim(),
  } : { S:false, A:false, P:false };
  const hasErrors  = Object.values(soapErrors).some(Boolean);
  const canSave    = type === "soap" ? !hasErrors : !!body.trim();

  const handleSave = () => {
    setTouched(true);
    if (!canSave) return;
    const icdSuffix = icdCodes.length > 0 ? ` — ICD ${icdCodes.map(c => c.code).join(", ")}` : "";
    const note: ClinicalNote = {
      id: `N${Date.now()}`,
      date: new Date().toISOString().split("T")[0],
      type, author: "Dr. (Current User)", specialty: "General",
      content: type === "soap"
        ? { subjective: subj, objective: obj, assessment: assess, plan }
        : { body },
    };
    onSave(note);
    onAudit("NOTE_CREATED", `${type.toUpperCase()} note created${icdSuffix}`);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 1500);
  };

  const ta = (err: boolean) =>
    `w-full resize-none rounded-xl border px-3 py-2.5 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/35 focus:outline-none transition-colors bg-background ${
      err ? "border-[oklch(0.55_0.22_27/0.6)] focus:border-[oklch(0.55_0.22_27)]" : "border-border/50 focus:border-foreground/40"
    }`;

  const SOAP_FIELDS = [
    { key:"S" as const, label:"Subjective",  required:true,  rows:3, placeholder:"Chief complaint, history of presenting illness, patient's symptoms in their own words…",     val:subj,   set:setSubj   },
    { key:"O" as const, label:"Objective",   required:false, rows:3, placeholder:"Physical exam findings, vital signs, investigations, observations… (recommended)",          val:obj,    set:setObj    },
    { key:"A" as const, label:"Assessment",  required:true,  rows:3, placeholder:"Diagnosis, differential diagnoses, clinical impression…",                                   val:assess, set:setAssess },
    { key:"P" as const, label:"Plan",        required:true,  rows:4, placeholder:"Management plan, medications, referrals, follow-up, patient education…",                    val:plan,   set:setPlan   },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} transition={{ duration:0.18 }}
            className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
          <motion.div initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }} transition={PANEL_SPRING}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-[560px] flex-col bg-background shadow-2xl"
            style={{ borderLeft:"1px solid var(--border)" }}>

            <div className="flex shrink-0 items-center justify-between border-b border-border/40 px-6 py-4">
              <div>
                <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                  {patientName} · New Note
                </p>
                <h2 className="mt-0.5 font-display text-[20px] font-black leading-none tracking-[-0.03em]">Clinical Note</h2>
              </div>
              <div className="flex items-center gap-2">
                {/* NABH indicator */}
                <div className="flex items-center gap-1.5 rounded-full border border-border/40 px-2.5 py-1">
                  <PiShieldCheck className="size-3" style={{ color:"oklch(0.50 0.22 145)" }} />
                  <p className="font-sans text-[8.5px] font-bold" style={{ color:"oklch(0.50 0.22 145)" }}>NABH</p>
                </div>
                <button onClick={onClose} aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
                  <PiX className="size-4" />
                </button>
              </div>
            </div>

            {/* Note type */}
            <div className="flex shrink-0 items-center justify-between border-b border-border/40 px-4 py-3">
              <div className="flex items-center gap-1.5">
                {(["soap","progress","discharge","referral"] as NoteType[]).map(t => (
                  <button key={t} onClick={() => setType(t)}
                    className="rounded-full px-3 py-1.5 font-sans text-[10.5px] font-bold capitalize transition-colors"
                    style={type === t ? { background:"var(--foreground)", color:"var(--background)" } : { color:"var(--muted-foreground)" }}>
                    {t === "soap" ? "SOAP" : t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
              {type === "soap" && (
                <p className="font-sans text-[9px] text-muted-foreground/50">
                  <span style={{ color:"oklch(0.55 0.22 27)" }}>*</span> S, A, P required · NABH enforced
                </p>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {type === "soap" ? (
                <>
                  {SOAP_FIELDS.map(s => {
                    const err = touched && s.required && !s.val.trim();
                    return (
                      <div key={s.key}>
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-black"
                            style={err
                              ? { background:"oklch(0.55 0.22 27)", color:"oklch(0.99 0 0)" }
                              : { background:"var(--foreground)", color:"var(--background)" }}>
                            {s.key}
                          </span>
                          <label className="font-sans text-[10.5px] font-bold text-foreground/70">{s.label}</label>
                          {s.required
                            ? <span className="font-sans text-[9px] font-bold" style={{ color:"oklch(0.55 0.22 27)" }}>required</span>
                            : <span className="font-sans text-[9px] text-muted-foreground/40">recommended</span>}
                          {/* ICD-10 picker on Assessment */}
                          {s.key === "A" && (
                            <div className="ml-auto">
                              <ICD10Picker onSelect={c => {
                                setIcdCodes(prev => prev.find(p => p.code === c.code) ? prev : [...prev, c]);
                                setAssess(prev => prev ? `${prev}\n${c.code} — ${c.description}` : `${c.code} — ${c.description}`);
                              }} />
                            </div>
                          )}
                        </div>
                        <textarea value={s.val} onChange={e => s.set(e.target.value)}
                          placeholder={s.placeholder} rows={s.rows} className={ta(err)} />
                        {err && (
                          <p className="mt-1 font-sans text-[9.5px]" style={{ color:"oklch(0.55 0.22 27)" }}>
                            {s.label} is required per NABH SOAP standard
                          </p>
                        )}
                      </div>
                    );
                  })}

                  {/* ICD codes added */}
                  {icdCodes.length > 0 && (
                    <div>
                      <p className="mb-2 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                        ICD-10 Coded Diagnoses
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {icdCodes.map(c => (
                          <span key={c.code} className="flex items-center gap-1.5 rounded-full border border-border/40 px-2.5 py-1">
                            <span className="font-mono text-[9.5px] font-black" style={{ color:"var(--accent)" }}>{c.code}</span>
                            <span className="font-sans text-[9.5px] text-foreground/70">{c.description}</span>
                            <button onClick={() => setIcdCodes(prev => prev.filter(p => p.code !== c.code))}>
                              <PiX className="size-3 text-muted-foreground/40 hover:text-foreground" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <label className="block font-sans text-[10.5px] font-bold text-foreground/70 mb-1.5">Note Content</label>
                  <textarea value={body} onChange={e => setBody(e.target.value)}
                    placeholder={`Write your ${type} note here…`} rows={14} className={ta(false)} />
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-border/40 px-6 py-4">
              {saved ? (
                <div className="flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12px] font-bold"
                  style={{ background:"oklch(0.65 0.22 145 / 0.15)", color:"oklch(0.50 0.22 145)" }}>
                  <PiCheck className="size-4" /> Note Saved & Audit Logged
                </div>
              ) : (
                <div className="flex gap-2">
                  <button onClick={onClose}
                    className="rounded-full border border-border/60 px-5 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted">
                    Cancel
                  </button>
                  <button onClick={handleSave}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110 disabled:opacity-40"
                    style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}
                    disabled={touched && type === "soap" && hasErrors}>
                    <PiCheck className="size-4" /> Save & Audit Log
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

// ─── NABH Compliance Banner ──────────────────────────────────────────────────

function NabhBanner() {
  const checks = [
    { label:"SOAP format enforced",   ok:true },
    { label:"ICD-10 coded diagnoses", ok:true },
    { label:"HIPAA deletion logs",    ok:true },
    { label:"Audit trail active",     ok:true },
  ];
  return (
    <div className="flex items-center justify-between rounded-2xl border border-border/40 bg-card px-5 py-3">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          style={{ background:"oklch(0.65 0.22 145 / 0.12)" }}>
          <PiShieldCheck className="size-4" style={{ color:"oklch(0.50 0.22 145)" }} />
        </div>
        <div>
          <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Compliance</p>
          <p className="font-sans text-[11px] font-bold text-foreground">NABH EMR Standard</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        {checks.map(c => (
          <div key={c.label} className="flex items-center gap-1.5">
            <span className="flex h-4 w-4 items-center justify-center rounded-full"
              style={{ background: c.ok ? "oklch(0.65 0.22 145 / 0.15)" : "oklch(0.55 0.22 27 / 0.15)" }}>
              <PiCheck className="size-2.5" style={{ color: c.ok ? "oklch(0.50 0.22 145)" : "oklch(0.45 0.22 27)" }} />
            </span>
            <p className="font-sans text-[10px] text-muted-foreground">{c.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── ICD-10 Picker ────────────────────────────────────────────────────────────

function ICD10Picker({ onSelect }: { onSelect: (code: ICD10Code) => void }) {
  const [q, setQ]         = useState("");
  const [open, setOpen]   = useState(false);
  const [cat, setCat]     = useState<string | null>(null);

  const categories = Array.from(new Set(ICD10_CODES.map(c => c.category)));

  const filtered = ICD10_CODES.filter(c =>
    (!cat || c.category === cat) &&
    (!q || c.code.toLowerCase().includes(q.toLowerCase()) || c.description.toLowerCase().includes(q.toLowerCase()))
  ).slice(0, 12);

  const catColor: Record<string, string> = {
    Cardiovascular:"oklch(0.55 0.22 27)", Endocrine:"oklch(0.62 0.16 80)",
    Respiratory:"oklch(0.55 0.15 250)", Renal:"oklch(0.55 0.18 220)",
    Gastro:"oklch(0.60 0.18 160)", Neurology:"oklch(0.55 0.20 290)",
    Psychiatry:"oklch(0.55 0.18 320)", Musculoskeletal:"oklch(0.55 0.16 40)",
    Infectious:"oklch(0.48 0.22 15)", Oncology:"oklch(0.45 0.22 15)",
    Haematology:"oklch(0.55 0.20 350)", Preventive:"oklch(0.65 0.22 145)",
  };

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 rounded-full border border-border/50 bg-background px-3 py-1.5 font-sans text-[10px] font-bold transition-colors hover:bg-muted">
        <HIcon src={HI.icd} className="size-3" />
        Add ICD-10 Code
        <PiCaretDown className="size-3 text-muted-foreground" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity:0, y:4, scale:0.97 }} animate={{ opacity:1, y:0, scale:1 }}
            exit={{ opacity:0, y:4, scale:0.97 }} transition={{ duration:0.15 }}
            className="absolute left-0 top-full z-50 mt-2 w-[480px] rounded-2xl border border-border bg-popover shadow-xl overflow-hidden"
            style={{ background:"var(--popover)" }}>
            {/* Search */}
            <div className="flex items-center gap-2 border-b border-border/40 px-3 py-2.5">
              <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground/50" />
              <input autoFocus value={q} onChange={e => setQ(e.target.value)}
                placeholder="Search ICD-10 code or diagnosis…"
                className="flex-1 bg-transparent font-sans text-[11.5px] placeholder:text-muted-foreground/40 focus:outline-none" />
              {q && <button onClick={() => setQ("")}><PiX className="size-3.5 text-muted-foreground/40" /></button>}
            </div>
            {/* Category filter */}
            <div className="flex gap-1 overflow-x-auto border-b border-border/30 px-3 py-2">
              <button onClick={() => setCat(null)}
                className="shrink-0 rounded-full px-2.5 py-1 font-sans text-[9px] font-bold transition-colors"
                style={!cat ? { background:"var(--foreground)", color:"var(--background)" } : { color:"var(--muted-foreground)" }}>
                All
              </button>
              {categories.map(c => (
                <button key={c} onClick={() => setCat(cc => cc === c ? null : c)}
                  className="shrink-0 rounded-full px-2.5 py-1 font-sans text-[9px] font-bold transition-colors"
                  style={cat === c
                    ? { background: catColor[c] ?? "var(--foreground)", color:"oklch(0.99 0 0)" }
                    : { color:"var(--muted-foreground)" }}>
                  {c}
                </button>
              ))}
            </div>
            {/* Results */}
            <div className="max-h-[240px] overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="py-6 text-center font-sans text-[11px] text-muted-foreground/50">No ICD-10 codes found</p>
              ) : (
                <div className="divide-y divide-border/25">
                  {filtered.map(c => (
                    <button key={c.code} type="button"
                      onClick={() => { onSelect(c); setOpen(false); setQ(""); setCat(null); }}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/40">
                      <span className="shrink-0 font-mono text-[10px] font-black px-2 py-0.5 rounded-full"
                        style={{ background:`${catColor[c.category] ?? "oklch(0.55 0.0 0)"}18`, color: catColor[c.category] ?? "var(--foreground)" }}>
                        {c.code}
                      </span>
                      <span className="flex-1 font-sans text-[11px] text-foreground/80">{c.description}</span>
                      <span className="shrink-0 font-sans text-[8.5px] text-muted-foreground/50">{c.category}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Audit Trail Drawer ───────────────────────────────────────────────────────

const AUDIT_ACTION_META: Record<AuditAction, { label:string; color:string }> = {
  PATIENT_ACCESSED: { label:"Patient Accessed", color:"oklch(0.55 0.15 250)" },
  NOTE_CREATED:     { label:"Note Created",     color:"oklch(0.65 0.22 145)" },
  NOTE_VIEWED:      { label:"Note Viewed",      color:"oklch(0.60 0.18 200)" },
  RECORD_ACCESSED:  { label:"Record Accessed",  color:"oklch(0.60 0.16 80)"  },
  LAB_ACCESSED:     { label:"Labs Accessed",    color:"oklch(0.58 0.16 120)" },
  MED_ACCESSED:     { label:"Meds Accessed",    color:"oklch(0.58 0.18 160)" },
  RECORD_DELETED:   { label:"Record Deleted",   color:"oklch(0.45 0.22 15)"  },
  NOTE_AMENDED:     { label:"Note Amended",     color:"oklch(0.62 0.16 290)" },
  EXPORT_PRINTED:   { label:"Printed / Exported",color:"oklch(0.55 0.00 0)"  },
};

function AuditDrawer({ open, log, onClose }: { open:boolean; log:AuditEntry[]; onClose:()=>void }) {
  const [filter, setFilter] = useState<AuditAction | "ALL">("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [open, onClose]);

  const visible = log.filter(e =>
    (filter === "ALL" || e.action === filter) &&
    (!search || e.user.toLowerCase().includes(search.toLowerCase()) ||
     e.patientName.toLowerCase().includes(search.toLowerCase()) ||
     e.detail.toLowerCase().includes(search.toLowerCase()))
  ).sort((a,b) => b.ts.localeCompare(a.ts));

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} transition={{ duration:0.18 }}
            className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
          <motion.div initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }} transition={PANEL_SPRING}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-[580px] flex-col bg-background shadow-2xl"
            style={{ borderLeft:"1px solid var(--border)" }}>

            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-border/40 px-6 py-4">
              <div>
                <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">HIPAA Compliant</p>
                <h2 className="mt-0.5 font-display text-[20px] font-black leading-none tracking-[-0.03em]">
                  Audit Trail
                </h2>
                <p className="mt-0.5 font-sans text-[10.5px] text-muted-foreground">{log.length} entries · append-only · immutable</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full"
                  style={{ background:"oklch(0.45 0.22 15 / 0.10)" }}>
                  <PiLock className="size-3.5" style={{ color:"oklch(0.45 0.22 15)" }} />
                </div>
                <button onClick={onClose} aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
                  <PiX className="size-4" />
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="shrink-0 border-b border-border/30 px-4 py-2.5">
              <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-muted/30 px-3 py-2">
                <PiMagnifyingGlass className="size-3.5 text-muted-foreground/40" />
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Search user, patient, action detail…"
                  className="flex-1 bg-transparent font-sans text-[11.5px] placeholder:text-muted-foreground/40 focus:outline-none" />
              </div>
            </div>

            {/* Action filter pills */}
            <div className="flex shrink-0 flex-wrap gap-1 border-b border-border/30 px-4 py-2.5">
              <button onClick={() => setFilter("ALL")}
                className="rounded-full px-2.5 py-1 font-sans text-[9px] font-bold transition-colors"
                style={filter === "ALL" ? { background:"var(--foreground)", color:"var(--background)" } : { color:"var(--muted-foreground)" }}>
                All
              </button>
              {(Object.keys(AUDIT_ACTION_META) as AuditAction[]).map(a => (
                <button key={a} onClick={() => setFilter(aa => aa === a ? "ALL" : a)}
                  className="rounded-full px-2.5 py-1 font-sans text-[9px] font-bold transition-colors"
                  style={filter === a
                    ? { background: AUDIT_ACTION_META[a].color, color:"oklch(0.99 0 0)" }
                    : { color:"var(--muted-foreground)" }}>
                  {AUDIT_ACTION_META[a].label}
                </button>
              ))}
            </div>

            {/* Log entries */}
            <div className="flex-1 overflow-y-auto divide-y divide-border/20">
              {visible.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-12">
                  <PiShieldCheck className="size-10 text-muted-foreground/20" />
                  <p className="font-sans text-[11px] text-muted-foreground/40">No matching audit entries</p>
                </div>
              ) : (
                visible.map(e => {
                  const meta = AUDIT_ACTION_META[e.action];
                  const isDelete = e.action === "RECORD_DELETED";
                  return (
                    <div key={e.id} className="px-5 py-3.5 hover:bg-muted/20 transition-colors"
                      style={isDelete ? { background:"oklch(0.45 0.22 15 / 0.03)" } : {}}>
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 shrink-0 rounded-full px-2 py-0.5 font-sans text-[7.5px] font-black uppercase"
                          style={{ background:`${meta.color}15`, color: meta.color }}>
                          {meta.label}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <p className="font-sans text-[11.5px] font-bold text-foreground">{e.user}</p>
                            <span className="font-sans text-[9.5px] text-muted-foreground/60">{e.role}</span>
                            <PiCaretRight className="size-2.5 text-muted-foreground/30" />
                            <p className="font-sans text-[11px] text-foreground/70">{e.patientName}</p>
                          </div>
                          <p className="font-sans text-[10.5px] text-muted-foreground mt-0.5">{e.detail}</p>
                          <div className="mt-1 flex items-center gap-2">
                            <p className="font-mono text-[9px] text-muted-foreground/50">{e.ts.replace("T"," ")}</p>
                            <span className="h-2 w-px bg-border/40" />
                            <p className="font-mono text-[9px] text-muted-foreground/50">{e.ipAddress}</p>
                            {isDelete && (
                              <span className="flex items-center gap-1 font-sans text-[9px] font-bold"
                                style={{ color:"oklch(0.45 0.22 15)" }}>
                                <PiTrash className="size-3" /> Soft delete · reason logged
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer stamp */}
            <div className="shrink-0 border-t border-border/40 px-5 py-3">
              <div className="flex items-center justify-between">
                <p className="font-sans text-[9px] text-muted-foreground/40">
                  Audit log is append-only and immutable per HIPAA §164.312(b)
                </p>
                <div className="flex items-center gap-1.5">
                  <PiShieldCheck className="size-3.5" style={{ color:"oklch(0.65 0.22 145)" }} />
                  <p className="font-sans text-[9px] font-bold" style={{ color:"oklch(0.65 0.22 145)" }}>HIPAA Compliant</p>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Tab components ───────────────────────────────────────────────────────────

function OverviewTab({ p }: { p: Patient }) {
  const latest = p.vitals[0];
  const flaggedLabs = p.labs.filter(l => l.flag !== "normal");

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* Active Conditions */}
      <div className="col-span-12 md:col-span-4 rounded-2xl bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <HIcon src={HI.icd} className="size-4 text-muted-foreground" />
          <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Active Conditions</p>
        </div>
        <div className="space-y-2.5">
          {p.activeConditions.map(c => (
            <div key={c.icd} className="flex items-start gap-3 rounded-xl border border-border/40 px-3 py-2.5">
              <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full"
                style={{ background: c.status === "active" ? "var(--accent)" : "oklch(0.55 0.00 0)" }} />
              <div className="min-w-0">
                <p className="font-sans text-[11.5px] font-bold text-foreground leading-snug">{c.name}</p>
                <p className="font-sans text-[9px] text-muted-foreground/60">{c.icd} · Since {c.since} · {c.severity}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Current Vitals */}
      <div className="col-span-12 md:col-span-4 rounded-2xl bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <HIcon src={HI.heart} className="size-4 text-muted-foreground" />
          <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Latest Vitals · {latest?.date}</p>
        </div>
        {latest ? (
          <div className="grid grid-cols-2 gap-2">
            {([
              { label:"BP",     value:`${latest.bp_sys}/${latest.bp_dia}`, unit:"mmHg", warn: latest.bp_sys > 130 || latest.bp_dia > 80 },
              { label:"HR",     value:`${latest.hr}`,        unit:"bpm",  warn: latest.hr > 100 || latest.hr < 60 },
              { label:"SpO₂",   value:`${latest.spo2}`,      unit:"%",    warn: latest.spo2 < 95 },
              { label:"Temp",   value:`${latest.temp}`,      unit:"°C",   warn: latest.temp > 37.5 },
              { label:"Weight", value:`${latest.weight}`,    unit:"kg",   warn: false },
              { label:"BMI",    value:`${latest.bmi}`,       unit:"",     warn: latest.bmi > 25 },
            ]).map(v => (
              <div key={v.label} className="rounded-xl bg-background border border-border/30 px-3 py-2.5">
                <p className="font-sans text-[8.5px] text-muted-foreground/60 uppercase tracking-wide">{v.label}</p>
                <p className="font-mono text-[16px] font-black leading-none mt-1"
                  style={{ color: v.warn ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>
                  {v.value}
                  <span className="font-sans text-[9px] font-normal text-muted-foreground ml-1">{v.unit}</span>
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center font-sans text-[11px] text-muted-foreground/50 py-6">No vitals recorded</p>
        )}
      </div>

      {/* Allergies + Flagged Labs */}
      <div className="col-span-12 md:col-span-4 flex flex-col gap-4">
        {/* Allergies */}
        <div className="rounded-2xl bg-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <PiWarningCircle className="size-4" style={{ color: "oklch(0.55 0.22 27)" }} />
            <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Allergies</p>
          </div>
          {p.allergies.length === 0 ? (
            <p className="font-sans text-[11px] text-muted-foreground/50">No known allergies</p>
          ) : (
            <div className="space-y-2">
              {p.allergies.map((a, i) => {
                const c = a.level === "severe" ? "oklch(0.45 0.22 15)" : a.level === "moderate" ? "oklch(0.55 0.22 27)" : "oklch(0.62 0.16 80)";
                return (
                  <div key={i} className="flex items-start gap-2.5 rounded-xl border px-3 py-2"
                    style={{ borderColor:`${c}40`, background:`${c}0A` }}>
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background:c }} />
                    <div>
                      <p className="font-sans text-[11.5px] font-bold" style={{ color:c }}>{a.substance}</p>
                      <p className="font-sans text-[9.5px] text-muted-foreground">{a.reaction}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Flagged Labs */}
        <div className="rounded-2xl bg-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <HIcon src={HI.labSearch} className="size-4 text-muted-foreground" />
            <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Flagged Results</p>
          </div>
          {flaggedLabs.length === 0 ? (
            <p className="font-sans text-[11px] text-muted-foreground/50">All results normal</p>
          ) : (
            <div className="space-y-1.5">
              {flaggedLabs.slice(0,5).map(l => (
                <div key={l.id} className="flex items-center justify-between gap-2">
                  <p className="font-sans text-[10.5px] text-foreground/70 truncate">{l.test}</p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[11px] font-black" style={{ color: labColor(l.flag) }}>{l.value}</span>
                    <span className="font-sans text-[9px] text-muted-foreground">{l.unit}</span>
                    {l.flag === "high"     && <PiArrowUp   className="size-3" style={{ color: labColor(l.flag) }} />}
                    {l.flag === "low"      && <PiArrowDown className="size-3" style={{ color: labColor(l.flag) }} />}
                    {l.flag === "critical" && <PiWarningCircle className="size-3" style={{ color: labColor(l.flag) }} />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Current Medications summary */}
      <div className="col-span-12 rounded-2xl bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <HIcon src={HI.pill} className="size-4 text-muted-foreground" />
            <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              Current Medications — {p.medications.filter(m => m.status === "active").length} active
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4">
          {p.medications.filter(m => m.status === "active").map((m, i) => (
            <div key={i} className="rounded-xl border border-border/40 bg-background px-3 py-2.5">
              <p className="font-sans text-[12px] font-bold text-foreground">{m.name}</p>
              <p className="font-mono text-[10px] font-bold" style={{ color:"var(--accent)" }}>{m.dose} · {m.frequency}</p>
              <p className="font-sans text-[9px] text-muted-foreground/60 mt-0.5">{m.indication}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function VitalsTab({ p }: { p: Patient }) {
  const chartData = [...p.vitals].reverse().map(v => ({
    date: v.date.slice(5), bp_sys: v.bp_sys, bp_dia: v.bp_dia,
    hr: v.hr, spo2: v.spo2, weight: v.weight,
  }));

  return (
    <div className="space-y-5">
      {/* Latest values grid */}
      {p.vitals[0] && (
        <div className="rounded-2xl bg-card p-5">
          <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
            Latest Vitals — {p.vitals[0].date} {p.vitals[0].time} · {p.vitals[0].recordedBy}
          </p>
          <div className="grid grid-cols-4 gap-3 md:grid-cols-8">
            {(Object.entries(VITALS_META) as [VitalKey, typeof VITALS_META[VitalKey]][]).map(([key, m]) => {
              const val = p.vitals[0][key];
              const warn = val < m.normal[0] || val > m.normal[1];
              return (
                <div key={key} className="col-span-2 md:col-span-1 rounded-xl bg-background border border-border/30 px-3 py-3">
                  <p className="font-sans text-[8px] font-bold uppercase tracking-wide text-muted-foreground/60">{m.label}</p>
                  <p className="mt-1.5 font-mono text-[20px] font-black leading-none"
                    style={{ color: warn ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>
                    {val}
                  </p>
                  <p className="font-sans text-[8.5px] text-muted-foreground/50 mt-0.5">{m.unit}</p>
                  <div className="mt-1.5 h-1 rounded-full overflow-hidden bg-muted">
                    <div className="h-full rounded-full" style={{
                      width:`${Math.min(100, ((val - m.normal[0]) / (m.normal[1] - m.normal[0])) * 100)}%`,
                      background: warn ? "oklch(0.55 0.22 27)" : "oklch(0.65 0.22 145)",
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-2 gap-5">
        <div className="rounded-2xl bg-card p-5">
          <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Blood Pressure Trend</p>
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={chartData}>
              <XAxis dataKey="date" tick={{ fontSize:8, fill:"var(--muted-foreground)" }} tickLine={false} axisLine={false} />
              <YAxis domain={[60,180]} tick={{ fontSize:8, fill:"var(--muted-foreground)" }} tickLine={false} axisLine={false} width={30} />
              <Tooltip contentStyle={{ background:"var(--popover)", border:"1px solid var(--border)", borderRadius:"12px", fontSize:10 }} />
              <Area type="monotone" dataKey="bp_sys" name="Systolic"  stroke="oklch(0.55 0.22 27)" fill="oklch(0.55 0.22 27 / 0.08)" strokeWidth={2} />
              <Area type="monotone" dataKey="bp_dia" name="Diastolic" stroke="oklch(0.55 0.15 250)" fill="oklch(0.55 0.15 250 / 0.08)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-2xl bg-card p-5">
          <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Heart Rate Trend</p>
          <ResponsiveContainer width="100%" height={140}>
            <LineChart data={chartData}>
              <XAxis dataKey="date" tick={{ fontSize:8, fill:"var(--muted-foreground)" }} tickLine={false} axisLine={false} />
              <YAxis domain={[50,120]} tick={{ fontSize:8, fill:"var(--muted-foreground)" }} tickLine={false} axisLine={false} width={30} />
              <Tooltip contentStyle={{ background:"var(--popover)", border:"1px solid var(--border)", borderRadius:"12px", fontSize:10 }} />
              <Line type="monotone" dataKey="hr" name="Heart Rate" stroke="var(--accent)" strokeWidth={2} dot={{ fill:"var(--accent)", r:3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Vitals history table */}
      <div className="rounded-2xl bg-card overflow-hidden">
        <div className="border-b border-border/40 px-5 py-3">
          <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Vitals History</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/30">
                {["Date & Time","BP (mmHg)","HR (bpm)","SpO₂ (%)","Temp (°C)","RR (/min)","Weight (kg)","Recorded By"].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-wide text-muted-foreground/50">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/25">
              {p.vitals.map((v, i) => (
                <tr key={i} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-[10.5px] font-bold text-foreground/70">{v.date} {v.time}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] font-bold" style={{ color: v.bp_sys > 130 ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>{v.bp_sys}/{v.bp_dia}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]" style={{ color: v.hr > 100 ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>{v.hr}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]" style={{ color: v.spo2 < 95 ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>{v.spo2}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]" style={{ color: v.temp > 37.5 ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>{v.temp}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">{v.rr}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">{v.weight}</td>
                  <td className="px-4 py-2.5 font-sans text-[10px] text-muted-foreground">{v.recordedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MedicationsTab({ p }: { p: Patient }) {
  const active = p.medications.filter(m => m.status === "active");
  const other  = p.medications.filter(m => m.status !== "active");

  const medStatusColor = (s: MedStatus) =>
    s === "active" ? "oklch(0.65 0.22 145)" : s === "on-hold" ? "oklch(0.62 0.16 80)" : "oklch(0.50 0.00 0)";

  return (
    <div className="space-y-5">
      {/* Allergy alert */}
      {p.allergies.filter(a => a.level === "severe").length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border px-5 py-4"
          style={{ borderColor:"oklch(0.45 0.22 15 / 0.5)", background:"oklch(0.45 0.22 15 / 0.06)" }}>
          <PiWarningCircle className="size-5 mt-0.5 shrink-0" style={{ color:"oklch(0.45 0.22 15)" }} />
          <div>
            <p className="font-sans text-[11.5px] font-black" style={{ color:"oklch(0.45 0.22 15)" }}>Severe Allergy Alert</p>
            <p className="font-sans text-[10.5px] text-muted-foreground mt-0.5">
              {p.allergies.filter(a => a.level === "severe").map(a => `${a.substance} (${a.reaction})`).join("; ")}
            </p>
          </div>
        </div>
      )}

      {/* Active medications */}
      <div className="rounded-2xl bg-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-border/40 px-5 py-3">
          <div className="flex items-center gap-2">
            <HIcon src={HI.pills} className="size-4 text-muted-foreground" />
            <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              Active Medications — {active.length}
            </p>
          </div>
          <button className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-sans text-[10px] font-bold transition-all hover:brightness-110"
            style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
            <PiPlus className="size-3" /> Add
          </button>
        </div>
        <div className="divide-y divide-border/25">
          {active.map((m, i) => (
            <div key={i} className="grid grid-cols-12 items-center gap-3 px-5 py-3.5 hover:bg-muted/20 transition-colors">
              <div className="col-span-3">
                <p className="font-sans text-[12.5px] font-bold text-foreground">{m.name}</p>
                <p className="font-sans text-[9.5px] text-muted-foreground/60">{m.indication}</p>
              </div>
              <div className="col-span-2">
                <p className="font-mono text-[11px] font-black" style={{ color:"var(--accent)" }}>{m.dose}</p>
                <p className="font-sans text-[9.5px] text-muted-foreground">{m.route}</p>
              </div>
              <div className="col-span-3">
                <p className="font-sans text-[11px] text-foreground/80">{m.frequency}</p>
              </div>
              <div className="col-span-2">
                <p className="font-sans text-[10px] text-muted-foreground truncate">{m.prescribedBy}</p>
                <p className="font-sans text-[9px] text-muted-foreground/50">Since {m.since}</p>
              </div>
              <div className="col-span-2 flex items-center justify-end gap-2">
                <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-black uppercase"
                  style={{ background:`${medStatusColor(m.status)}15`, color: medStatusColor(m.status) }}>
                  {m.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Discontinued */}
      {other.length > 0 && (
        <div className="rounded-2xl bg-card overflow-hidden opacity-60">
          <div className="border-b border-border/40 px-5 py-3">
            <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              Discontinued / On Hold — {other.length}
            </p>
          </div>
          <div className="divide-y divide-border/25">
            {other.map((m, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="font-sans text-[11.5px] font-semibold text-foreground">{m.name} {m.dose}</p>
                  <p className="font-sans text-[9.5px] text-muted-foreground">{m.indication} · {m.frequency}</p>
                </div>
                <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-black uppercase"
                  style={{ background:`${medStatusColor(m.status)}15`, color: medStatusColor(m.status) }}>
                  {m.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function LabsTab({ p }: { p: Patient }) {
  const panels = useMemo(() => {
    const map = new Map<string, LabResult[]>();
    p.labs.forEach(l => {
      if (!map.has(l.panel)) map.set(l.panel, []);
      map.get(l.panel)!.push(l);
    });
    return map;
  }, [p.labs]);

  return (
    <div className="space-y-4">
      {Array.from(panels.entries()).map(([panel, results]) => (
        <div key={panel} className="rounded-2xl bg-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border/40 px-5 py-3">
            <HIcon src={HI.labSearch} className="size-4 text-muted-foreground" />
            <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">{panel}</p>
            <span className="ml-auto font-sans text-[9.5px] text-muted-foreground">{results[0].date}</span>
          </div>
          <div className="divide-y divide-border/25">
            {results.map(l => (
              <div key={l.id} className="grid grid-cols-12 items-center gap-2 px-5 py-3 hover:bg-muted/20 transition-colors"
                style={l.flag === "critical" ? { background:"oklch(0.45 0.22 15 / 0.04)" } : {}}>
                <div className="col-span-4">
                  <p className="font-sans text-[11.5px] font-semibold text-foreground">{l.test}</p>
                </div>
                <div className="col-span-2 flex items-center gap-1.5">
                  <p className="font-mono text-[14px] font-black" style={{ color: labColor(l.flag) }}>{l.value}</p>
                  <p className="font-sans text-[9px] text-muted-foreground">{l.unit}</p>
                  {l.flag === "high"     && <PiArrowUp   className="size-3.5" style={{ color: labColor(l.flag) }} />}
                  {l.flag === "low"      && <PiArrowDown className="size-3.5" style={{ color: labColor(l.flag) }} />}
                  {l.flag === "critical" && <PiWarningCircle className="size-4 animate-pulse" style={{ color: labColor(l.flag) }} />}
                </div>
                <div className="col-span-2">
                  <p className="font-sans text-[9.5px] text-muted-foreground">Ref: {l.refRange}</p>
                </div>
                <div className="col-span-2">
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[8px] font-black uppercase"
                    style={{ background:`${labColor(l.flag)}15`, color: labColor(l.flag) }}>
                    {l.flag}
                  </span>
                </div>
                <div className="col-span-2">
                  {l.delta !== undefined && l.delta !== 0 && (
                    <span className="flex items-center gap-1 font-sans text-[9.5px]"
                      style={{ color: (l.flag === "high" && l.delta > 0) || (l.flag === "low" && l.delta < 0) ? "oklch(0.55 0.22 27)" : "oklch(0.65 0.22 145)" }}>
                      {l.delta > 0 ? <PiArrowUp className="size-3" /> : <PiArrowDown className="size-3" />}
                      {Math.abs(l.delta)} vs prior
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function NotesTab({ p, onAdd }: { p: Patient; onAdd: () => void }) {
  const [openId, setOpenId] = useState<string | null>(p.notes[0]?.id ?? null);

  const typeLabel: Record<NoteType, string> = { soap:"SOAP", progress:"Progress", discharge:"Discharge", referral:"Referral" };
  const typeColor: Record<NoteType, string> = {
    soap: "var(--accent)", progress:"oklch(0.55 0.15 250)",
    discharge:"oklch(0.65 0.22 145)", referral:"oklch(0.62 0.16 290)",
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
          {p.notes.length} clinical note{p.notes.length !== 1 ? "s" : ""}
        </p>
        <button onClick={onAdd}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-sans text-[10.5px] font-bold transition-all hover:brightness-110"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiPlus className="size-3" /> New Note
        </button>
      </div>

      {p.notes.map(note => (
        <div key={note.id} className="rounded-2xl bg-card overflow-hidden">
          <button className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-muted/20 transition-colors"
            onClick={() => setOpenId(o => o === note.id ? null : note.id)}>
            <div className="flex items-center gap-3">
              <span className="rounded-full px-2.5 py-1 font-sans text-[8.5px] font-black uppercase tracking-wide"
                style={{ background:`${typeColor[note.type]}15`, color: typeColor[note.type] }}>
                {typeLabel[note.type]}
              </span>
              <div>
                <p className="font-sans text-[12px] font-bold text-foreground">{note.date}</p>
                <p className="font-sans text-[9.5px] text-muted-foreground">{note.author} · {note.specialty}</p>
              </div>
            </div>
            <motion.div animate={{ rotate: openId === note.id ? 180 : 0 }} transition={{ duration:0.15 }}>
              <PiCaretDown className="size-4 text-muted-foreground" />
            </motion.div>
          </button>

          <AnimatePresence>
            {openId === note.id && (
              <motion.div initial={{ height:0, opacity:0 }} animate={{ height:"auto", opacity:1 }}
                exit={{ height:0, opacity:0 }} transition={{ duration:0.2 }}
                className="overflow-hidden border-t border-border/30">
                <div className="px-5 py-4 space-y-4">
                  {note.content.body ? (
                    <p className="font-sans text-[12px] leading-relaxed text-foreground/80 whitespace-pre-wrap">{note.content.body}</p>
                  ) : (
                    <>
                      {([
                        { key:"S", label:"Subjective", val: note.content.subjective },
                        { key:"O", label:"Objective",  val: note.content.objective  },
                        { key:"A", label:"Assessment", val: note.content.assessment },
                        { key:"P", label:"Plan",       val: note.content.plan       },
                      ] as const).filter(s => s.val).map(s => (
                        <div key={s.key}>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full font-mono text-[8px] font-black"
                              style={{ background:"var(--foreground)", color:"var(--background)" }}>{s.key}</span>
                            <p className="font-sans text-[9.5px] font-black uppercase tracking-wide text-foreground/50">{s.label}</p>
                          </div>
                          <p className="font-sans text-[12px] leading-relaxed text-foreground/80 pl-7">{s.val}</p>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

function HistoryTab({ p }: { p: Patient }) {
  return (
    <div className="grid grid-cols-12 gap-5">
      {/* PMH */}
      <div className="col-span-12 md:col-span-6 rounded-2xl bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <HIcon src={HI.medical} className="size-4 text-muted-foreground" />
          <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Past Medical History</p>
        </div>
        <div className="space-y-2.5">
          {p.history.pmh.map((h, i) => (
            <div key={i} className="flex items-start gap-3 rounded-xl border border-border/40 px-4 py-3">
              <div className="flex-1">
                <p className="font-sans text-[12px] font-bold text-foreground">{h.condition}</p>
                <p className="font-sans text-[9.5px] text-muted-foreground">Since {h.since} · {h.notes}</p>
              </div>
            </div>
          ))}
          {p.history.pmh.length === 0 && <p className="font-sans text-[11px] text-muted-foreground/50">No PMH recorded</p>}
        </div>
      </div>

      {/* Surgical History */}
      <div className="col-span-12 md:col-span-6 rounded-2xl bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <HIcon src={HI.discharge} className="size-4 text-muted-foreground" />
          <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Surgical History</p>
        </div>
        <div className="space-y-2.5">
          {p.history.surgical.map((s, i) => (
            <div key={i} className="flex items-start gap-3 rounded-xl border border-border/40 px-4 py-3">
              <div className="flex-1">
                <p className="font-sans text-[12px] font-bold text-foreground">{s.procedure}</p>
                <p className="font-sans text-[9.5px] text-muted-foreground">{s.date} · {s.surgeon}</p>
                <p className="font-sans text-[9.5px] text-muted-foreground/60 mt-0.5">{s.notes}</p>
              </div>
            </div>
          ))}
          {p.history.surgical.length === 0 && <p className="font-sans text-[11px] text-muted-foreground/50">No surgical history</p>}
        </div>
      </div>

      {/* Family History */}
      <div className="col-span-12 md:col-span-4 rounded-2xl bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <PiUsers className="size-4 text-muted-foreground" />
          <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Family History</p>
        </div>
        <div className="space-y-2">
          {p.history.family.map((f, i) => (
            <div key={i} className="flex items-center justify-between rounded-xl border border-border/40 px-4 py-2.5">
              <p className="font-sans text-[10.5px] font-bold text-muted-foreground">{f.relation}</p>
              <p className="font-sans text-[10.5px] text-foreground/80">{f.condition}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Social History */}
      <div className="col-span-12 md:col-span-4 rounded-2xl bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <PiUser className="size-4 text-muted-foreground" />
          <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Social History</p>
        </div>
        <div className="space-y-2.5">
          {Object.entries(p.history.social).map(([k, v]) => (
            <div key={k}>
              <p className="font-sans text-[9px] text-muted-foreground/50 uppercase tracking-wide mb-0.5">{k}</p>
              <p className="font-sans text-[11px] text-foreground/80">{v}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Immunizations */}
      <div className="col-span-12 md:col-span-4 rounded-2xl bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <HIcon src={HI.dna} className="size-4 text-muted-foreground" />
          <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">Immunizations</p>
        </div>
        <div className="space-y-2.5">
          {p.history.immunizations.map((im, i) => (
            <div key={i} className="flex items-start gap-3 rounded-xl border border-border/40 px-4 py-2.5">
              <PiCheck className="size-4 shrink-0 mt-0.5" style={{ color:"oklch(0.65 0.22 145)" }} />
              <div>
                <p className="font-sans text-[11px] font-bold text-foreground">{im.vaccine}</p>
                <p className="font-sans text-[9.5px] text-muted-foreground">{im.date} · {im.dose}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type ChartTab = "overview" | "vitals" | "medications" | "labs" | "notes" | "history";

function liveClock() {
  return new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", second:"2-digit" });
}

export default function EMRPage() {
  const [clock, setClock]             = useState(liveClock());
  const [search, setSearch]           = useState("");
  const [selectedId, setSelectedId]   = useState<string>("P01");
  const [activeTab, setActiveTab]     = useState<ChartTab>("overview");
  const [patients, setPatients]       = useState<Patient[]>(PATIENTS);
  const [noteOpen, setNoteOpen]       = useState(false);
  const [auditOpen, setAuditOpen]     = useState(false);
  const [auditLog, setAuditLog]       = useState<AuditEntry[]>(SEED_AUDIT);

  const logEvent = (action: AuditAction, patientId: string, patientName: string, detail: string) => {
    setAuditLog(prev => [{
      id: `AU${Date.now()}`,
      ts: new Date().toISOString().replace("Z",""),
      action, user:"Dr. (Current User)", role:"Consultant",
      patientId, patientName, detail,
      ipAddress:"10.1.2.41",
    }, ...prev]);
  };

  useEffect(() => {
    const t = setInterval(() => setClock(liveClock()), 1000);
    return () => clearInterval(t);
  }, []);

  const filteredPatients = useMemo(() =>
    patients.filter(p =>
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.mrn.toLowerCase().includes(search.toLowerCase()) ||
      p.healthId.toLowerCase().includes(search.toLowerCase())
    ), [patients, search]);

  const patient = useMemo(() => patients.find(p => p.id === selectedId) ?? patients[0], [patients, selectedId]);

  const selectPatient = (id: string) => {
    const p = patients.find(pp => pp.id === id);
    if (p) {
      setSelectedId(id);
      setActiveTab("overview");
      logEvent("PATIENT_ACCESSED", id, p.name, "Patient chart opened");
    }
  };

  const switchTab = (tab: ChartTab) => {
    setActiveTab(tab);
    const actionMap: Record<ChartTab, AuditAction> = {
      overview:"RECORD_ACCESSED", vitals:"RECORD_ACCESSED",
      medications:"MED_ACCESSED", labs:"LAB_ACCESSED",
      notes:"NOTE_VIEWED", history:"RECORD_ACCESSED",
    };
    const detailMap: Record<ChartTab, string> = {
      overview:"Overview tab viewed", vitals:"Vitals tab viewed",
      medications:"Medications tab viewed", labs:"Labs tab viewed",
      notes:"Notes tab viewed", history:"History tab viewed",
    };
    logEvent(actionMap[tab], patient.id, patient.name, detailMap[tab]);
  };

  const TABS: { key: ChartTab; label: string; icon?: string }[] = [
    { key:"overview",    label:"Overview"    },
    { key:"vitals",      label:"Vitals"      },
    { key:"medications", label:"Medications" },
    { key:"labs",        label:"Labs"        },
    { key:"notes",       label:"Notes"       },
    { key:"history",     label:"History"     },
  ];

  const handleAddNote = (note: ClinicalNote) => {
    setPatients(prev => prev.map(p =>
      p.id === patient.id ? { ...p, notes: [note, ...p.notes] } : p
    ));
  };

  return (
    <div className="flex flex-col gap-5 px-6 py-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Dashboard › Clinical
          </p>
          <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
            EMR / EHR
          </h1>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
            <span className="h-3 w-px bg-border/60" />
            <span>{patients.length} patient records</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button aria-label="Alerts"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
            <PiBell className="size-4" />
          </button>
          <button onClick={() => setAuditOpen(true)} aria-label="Audit Trail"
            className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiShieldCheck className="size-3.5" style={{ color:"oklch(0.50 0.22 145)" }} />
            Audit Trail
            <span className="ml-1 rounded-full px-1.5 font-mono text-[8px] font-black"
              style={{ background:"oklch(0.65 0.22 145 / 0.15)", color:"oklch(0.50 0.22 145)" }}>
              {auditLog.length}
            </span>
          </button>
          <button
            className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted"
            onClick={() => logEvent("EXPORT_PRINTED", patient.id, patient.name, "Chart printed")}>
            <PiPrinter className="size-3.5" /> Print Chart
          </button>
          <button
            onClick={() => setNoteOpen(true)}
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
            style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
            <PiPlus className="size-3.5" /> Add Note
          </button>
        </div>
      </div>

      {/* ── NABH Banner ── */}
      <NabhBanner />

      {/* ── 2-panel layout ── */}
      <div className="flex gap-5">

        {/* ── Patient List sidebar ── */}
        <div className="flex w-[260px] shrink-0 flex-col gap-3">
          {/* Search */}
          <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-card px-3 py-2 focus-within:border-foreground/40 transition-colors">
            <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground/50" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Name, MRN, Health ID…"
              className="flex-1 bg-transparent font-sans text-[11.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none" />
            {search && (
              <button onClick={() => setSearch("")} className="text-muted-foreground/40 hover:text-foreground">
                <PiX className="size-3.5" />
              </button>
            )}
          </div>

          {/* Patient list */}
          <div className="flex flex-col gap-1.5">
            {filteredPatients.map(p => {
              const isSelected = p.id === selectedId;
              const hasCritical = p.labs.some(l => l.flag === "critical");
              const hasSevereAllergy = p.allergies.some(a => a.level === "severe");
              return (
                <motion.button key={p.id}
                  onClick={() => selectPatient(p.id)}
                  whileHover={{ x: 2 }}
                  className="flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all"
                  style={isSelected
                    ? { borderColor:"var(--accent)", background:"color-mix(in oklch, var(--accent) 8%, var(--card))" }
                    : { borderColor:"var(--border)", background:"var(--card)" }}>
                  {/* Avatar */}
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-black"
                    style={isSelected
                      ? { background:"var(--accent)", color:"var(--accent-foreground)" }
                      : { background:"var(--muted)", color:"var(--foreground)" }}>
                    {p.name.split(" ").map(w => w[0]).join("").slice(0,2)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="font-sans text-[11.5px] font-bold text-foreground truncate">{p.name}</p>
                      {hasCritical && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full" style={{ background:"oklch(0.45 0.22 15)" }} />}
                      {hasSevereAllergy && <PiWarningCircle className="size-3 shrink-0" style={{ color:"oklch(0.55 0.22 27)" }} />}
                    </div>
                    <p className="font-mono text-[9px] text-muted-foreground/60">{p.mrn}</p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="font-sans text-[9px] text-muted-foreground">{p.age}y {p.gender}</span>
                      <span className="h-2 w-px bg-border/60" />
                      <span className="font-sans text-[9px] text-muted-foreground">{p.bloodGroup}</span>
                    </div>
                    <p className="font-sans text-[9px] text-muted-foreground/50 truncate mt-0.5">{p.specialty}</p>
                  </div>
                </motion.button>
              );
            })}
            {filteredPatients.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <PiUser className="size-8 text-muted-foreground/25" />
                <p className="font-sans text-[11px] text-muted-foreground/50">No patients found</p>
              </div>
            )}
          </div>
        </div>

        {/* ── Patient Chart ── */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">

          {/* Patient Header */}
          <div className="rounded-2xl bg-card">
            {/* Allergy banner */}
            {patient.allergies.some(a => a.level === "severe") && (
              <div className="flex items-center gap-3 rounded-t-2xl border-b border-border/40 px-5 py-2"
                style={{ background:"oklch(0.45 0.22 15 / 0.08)", borderTop:"2px solid oklch(0.45 0.22 15 / 0.5)" }}>
                <PiWarningCircle className="size-4 shrink-0" style={{ color:"oklch(0.45 0.22 15)" }} />
                <p className="font-sans text-[10.5px] font-bold" style={{ color:"oklch(0.45 0.22 15)" }}>
                  ALLERGY: {patient.allergies.filter(a => a.level === "severe").map(a => a.substance).join(", ")}
                </p>
              </div>
            )}

            <div className="flex items-start gap-5 px-6 py-5">
              {/* Avatar */}
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl font-display text-[18px] font-black bg-foreground text-background">
                {patient.name.split(" ").map(w => w[0]).join("").slice(0,2)}
              </div>

              {/* Demographics */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[22px] font-black leading-none tracking-[-0.03em] text-foreground">
                      {patient.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-sans text-[11px] text-muted-foreground">{patient.age}y · {patient.gender === "M" ? "Male" : "Female"} · {patient.dob}</span>
                      <span className="h-3 w-px bg-border/60" />
                      <span className="font-mono text-[10px] font-bold text-muted-foreground">{patient.mrn}</span>
                      <span className="h-3 w-px bg-border/60" />
                      <span className="font-mono text-[10px] font-bold" style={{ color:"var(--accent)" }}>{patient.healthId}</span>
                      <span className="h-3 w-px bg-border/60" />
                      <span className="flex items-center gap-1 font-sans text-[11px] text-muted-foreground">
                        <HIcon src={HI.bloodDrop} className="size-3.5" />
                        {patient.bloodGroup}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      className="flex items-center gap-1.5 rounded-full border border-border/50 px-3 py-1.5 font-sans text-[10px] font-semibold transition-colors hover:bg-muted">
                      <PiPencilSimple className="size-3.5" /> Edit
                    </button>
                  </div>
                </div>

                {/* Meta row */}
                <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 md:grid-cols-4">
                  {[
                    { icon:<HIcon src={HI.clinical} className="size-3.5" />,     label:"Primary Doctor", value:patient.primaryDoctor },
                    { icon:<PiCalendar className="size-3.5" />,                   label:"Last Visit",     value:patient.lastVisit },
                    { icon:<PiCalendar className="size-3.5" />,                   label:"Next Appt",      value:patient.nextAppointment ?? "—" },
                    { icon:<HIcon src={HI.prescription} className="size-3.5" />, label:"Insurance",      value:patient.insuranceId ?? "Self-pay" },
                  ].map(r => (
                    <div key={r.label} className="flex items-center gap-1.5">
                      <span className="text-muted-foreground/50">{r.icon}</span>
                      <div>
                        <p className="font-sans text-[8.5px] text-muted-foreground/50 uppercase tracking-wide">{r.label}</p>
                        <p className="font-sans text-[10.5px] font-semibold text-foreground">{r.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Chart tabs */}
            <div className="flex items-center gap-0.5 border-t border-border/40 px-4 py-2">
              {TABS.map(t => {
                const badge = t.key === "medications"
                  ? patient.medications.filter(m => m.status === "active").length
                  : t.key === "labs"
                    ? patient.labs.filter(l => l.flag !== "normal").length
                    : t.key === "notes"
                      ? patient.notes.length
                      : null;
                return (
                  <button key={t.key} onClick={() => switchTab(t.key)}
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-sans text-[10.5px] font-bold transition-colors"
                    style={activeTab === t.key
                      ? { background:"var(--foreground)", color:"var(--background)" }
                      : { color:"var(--muted-foreground)" }}>
                    {t.label}
                    {badge !== null && badge > 0 && (
                      <span className="rounded-full px-1.5 font-mono text-[8px] font-black"
                        style={activeTab === t.key
                          ? { background:"oklch(0 0 0 / 0.2)", color:"var(--background)" }
                          : { background:"var(--muted)", color:"var(--muted-foreground)" }}>
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab content */}
          <AnimatePresence mode="wait">
            <motion.div key={`${patient.id}-${activeTab}`}
              initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }}
              exit={{ opacity:0, y:-6 }} transition={{ duration:0.15 }}>
              {activeTab === "overview"    && <OverviewTab     p={patient} />}
              {activeTab === "vitals"      && <VitalsTab       p={patient} />}
              {activeTab === "medications" && <MedicationsTab  p={patient} />}
              {activeTab === "labs"        && <LabsTab         p={patient} />}
              {activeTab === "notes"       && <NotesTab        p={patient} onAdd={() => setNoteOpen(true)} />}
              {activeTab === "history"     && <HistoryTab      p={patient} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Add Note Drawer */}
      <AddNoteDrawer
        open={noteOpen}
        patientName={patient.name}
        onClose={() => setNoteOpen(false)}
        onSave={handleAddNote}
        onAudit={(action, detail) => logEvent(action, patient.id, patient.name, detail)}
      />

      {/* Audit Trail Drawer */}
      <AuditDrawer
        open={auditOpen}
        log={auditLog}
        onClose={() => setAuditOpen(false)}
      />
    </div>
  );
}
