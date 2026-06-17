// ─── Clinical data types ──────────────────────────────────────────────────────

export type PatientStatus = "admitted" | "opd" | "emergency" | "icu" | "discharged" | "observation";

export interface VitalReading {
  [k: string]: string | number | undefined;
  ts: string;
  hr: number;          // bpm
  sbp: number;         // systolic mmHg
  dbp: number;         // diastolic mmHg
  spo2: number;        // %
  temp: number;        // °C
  rr: number;          // /min
  gcs: number;         // 3–15
  pain: number;        // 0–10 NRS
  weight?: number;     // kg
  bmi?: number;
}

export interface Diagnosis {
  icd10: string;
  description: string;
  type: "primary" | "secondary" | "chronic";
  onsetDate: string;
  status: "active" | "resolved" | "chronic";
}

export interface Medication {
  name: string;
  genericName: string;
  dose: string;
  route: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  prescriber: string;
  indication: string;
  status: "active" | "held" | "discontinued";
}

export interface LabPanel {
  category: string;
  collectedAt: string;
  results: LabResult[];
}

export interface LabResult {
  test: string;
  value: number | string;
  unit: string;
  refLow?: number;
  refHigh?: number;
  flag?: "H" | "L" | "HH" | "LL" | "N";
  trend?: "up" | "down" | "stable";
}

export interface Encounter {
  id: string;
  date: string;
  type: "OPD" | "IPD Admission" | "Emergency" | "Follow-up" | "Teleconsult" | "Discharge";
  chiefComplaint: string;
  physician: string;
  specialty: string;
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  duration?: string;
}

export interface Imaging {
  id: string;
  date: string;
  modality: "X-Ray" | "CT" | "MRI" | "Ultrasound" | "Echo" | "PET-CT" | "Fluoroscopy";
  region: string;
  indication: string;
  findings: string;
  impression: string;
  radiologist: string;
  status: "final" | "preliminary" | "pending";
}

export interface AllergyEntry {
  allergen: string;
  type: "Drug" | "Food" | "Environmental" | "Other";
  reaction: string;
  severity: "mild" | "moderate" | "severe" | "anaphylaxis";
  verified: boolean;
}

export interface Patient {
  id: string;
  mrn: string;
  firstName: string;
  lastName: string;
  dob: string;
  age: number;
  gender: "M" | "F" | "O";
  bloodGroup: string;
  phone: string;
  region: "IN" | "US";
  nationality: string;
  occupation: string;
  address: string;
  emergencyContact: { name: string; relation: string; phone: string };

  // Clinical status
  status: PatientStatus;
  ward?: string;
  bed?: string;
  attendingPhysician: string;
  attendingSpecialty: string;
  admitDate?: string;
  dischargeDate?: string;
  visitType: string;

  // Medical background
  allergies: AllergyEntry[];
  medicalHistory: string[];
  surgicalHistory: string[];
  familyHistory: string[];
  socialHistory: { smoking: string; alcohol: string; exercise: string; diet: string };

  // Active clinical data
  diagnoses: Diagnosis[];
  currentVitals: VitalReading;
  vitalsHistory: VitalReading[];
  medications: Medication[];
  labPanels: LabPanel[];
  encounters: Encounter[];
  imaging: Imaging[];
}

// ─── Vitals history generator ─────────────────────────────────────────────────

function vhGen(base: Partial<VitalReading>, count = 24): VitalReading[] {
  return Array.from({ length: count }, (_, i) => {
    const h = count - 1 - i;
    const d = new Date(Date.now() - h * 60 * 60 * 1000);
    const jitter = (range: number) => Math.round((Math.random() - 0.5) * range);
    return {
      ts: d.toISOString(),
      hr:   Math.max(40, (base.hr   ?? 78)  + jitter(10)),
      sbp:  Math.max(70, (base.sbp  ?? 120) + jitter(14)),
      dbp:  Math.max(40, (base.dbp  ?? 80)  + jitter(10)),
      spo2: Math.min(100, Math.max(80, (base.spo2 ?? 98) + jitter(3))),
      temp: parseFloat(((base.temp ?? 36.8) + (Math.random() - 0.5) * 0.6).toFixed(1)),
      rr:   Math.max(8, (base.rr ?? 16)   + jitter(4)),
      gcs:  base.gcs  ?? 15,
      pain: base.pain ?? 2,
    };
  });
}

// ─── Mock patients ────────────────────────────────────────────────────────────

export const MOCK_PATIENTS: Patient[] = [
  {
    id: "LHX-2026-K7M3P1", mrn: "MRN-001847",
    firstName: "Ananya", lastName: "Sharma",
    dob: "1983-04-12", age: 43, gender: "F",
    bloodGroup: "B+", phone: "+91 98765 43210",
    region: "IN", nationality: "Indian", occupation: "Software Engineer",
    address: "42 MG Road, Bangalore 560001",
    emergencyContact: { name: "Ramesh Sharma", relation: "Spouse", phone: "+91 98765 43211" },
    status: "admitted", ward: "Ward B", bed: "B-14",
    attendingPhysician: "Dr. Kavya Reddy", attendingSpecialty: "Endocrinology",
    admitDate: "2026-05-18", visitType: "IPD",
    allergies: [
      { allergen: "Penicillin", type: "Drug", reaction: "Urticaria, rash", severity: "moderate", verified: true },
      { allergen: "Shellfish", type: "Food", reaction: "Nausea, vomiting", severity: "mild", verified: true },
    ],
    medicalHistory: ["Type 2 Diabetes Mellitus (2018)", "Hypertension (2020)", "Dyslipidemia (2021)"],
    surgicalHistory: ["Appendectomy (2005)", "Laparoscopic Cholecystectomy (2019)"],
    familyHistory: ["Father: T2DM, HTN", "Mother: Hypertension, Stroke"],
    socialHistory: { smoking: "Never", alcohol: "Occasional", exercise: "30 min/day", diet: "Vegetarian" },
    diagnoses: [
      { icd10: "E11.65", description: "Type 2 Diabetes – Hyperglycemic crisis", type: "primary", onsetDate: "2026-05-18", status: "active" },
      { icd10: "I10", description: "Essential Hypertension", type: "chronic", onsetDate: "2020-03-01", status: "chronic" },
      { icd10: "E78.5", description: "Hyperlipidemia", type: "chronic", onsetDate: "2021-06-15", status: "chronic" },
    ],
    currentVitals: { ts: new Date().toISOString(), hr: 92, sbp: 148, dbp: 94, spo2: 97, temp: 37.2, rr: 18, gcs: 15, pain: 3, weight: 68, bmi: 27.2 },
    vitalsHistory: vhGen({ hr: 92, sbp: 148, dbp: 94, spo2: 97, temp: 37.2, rr: 18, gcs: 15, pain: 3 }),
    medications: [
      { name: "Metformin", genericName: "Metformin HCl", dose: "1000 mg", route: "PO", frequency: "BID", startDate: "2018-06-01", prescriber: "Dr. Kavya Reddy", indication: "T2DM", status: "active" },
      { name: "Glargine Insulin", genericName: "Insulin Glargine", dose: "20 units", route: "SC", frequency: "QHS", startDate: "2026-05-18", prescriber: "Dr. Kavya Reddy", indication: "T2DM – Hyperglycemic crisis", status: "active" },
      { name: "Amlodipine", genericName: "Amlodipine Besylate", dose: "5 mg", route: "PO", frequency: "OD", startDate: "2020-04-10", prescriber: "Dr. Kavya Reddy", indication: "Hypertension", status: "active" },
      { name: "Atorvastatin", genericName: "Atorvastatin Calcium", dose: "40 mg", route: "PO", frequency: "QHS", startDate: "2021-07-01", prescriber: "Dr. Kavya Reddy", indication: "Dyslipidemia", status: "active" },
    ],
    labPanels: [
      { category: "Metabolic", collectedAt: "2026-05-19 06:30", results: [
        { test: "FBS", value: 287, unit: "mg/dL", refLow: 70, refHigh: 100, flag: "HH", trend: "up" },
        { test: "HbA1c", value: 9.4, unit: "%", refHigh: 5.7, flag: "HH", trend: "up" },
        { test: "Creatinine", value: 1.1, unit: "mg/dL", refLow: 0.6, refHigh: 1.2, flag: "N", trend: "stable" },
        { test: "eGFR", value: 74, unit: "mL/min/1.73m²", refLow: 60, flag: "N", trend: "stable" },
        { test: "Sodium", value: 138, unit: "mEq/L", refLow: 136, refHigh: 145, flag: "N", trend: "stable" },
        { test: "Potassium", value: 4.1, unit: "mEq/L", refLow: 3.5, refHigh: 5.0, flag: "N", trend: "stable" },
      ]},
      { category: "Lipid Profile", collectedAt: "2026-05-19 06:30", results: [
        { test: "Total Cholesterol", value: 218, unit: "mg/dL", refHigh: 200, flag: "H", trend: "down" },
        { test: "LDL", value: 138, unit: "mg/dL", refHigh: 100, flag: "H", trend: "down" },
        { test: "HDL", value: 42, unit: "mg/dL", refLow: 50, flag: "L", trend: "stable" },
        { test: "Triglycerides", value: 192, unit: "mg/dL", refHigh: 150, flag: "H", trend: "stable" },
      ]},
    ],
    encounters: [
      { id: "E001", date: "2026-05-18", type: "IPD Admission", chiefComplaint: "Polyuria, polydipsia, altered sensorium ×2 days", physician: "Dr. Kavya Reddy", specialty: "Endocrinology", subjective: "43F known T2DM presents with worsening glycemic control, polyuria, polydipsia for 2 days. Skipped insulin for 3 days.", objective: "GCS 14/15. HR 98, BP 152/96, RR 20, Temp 37.4°C. BS 320 mg/dL. Kussmaul breathing absent.", assessment: "Hyperglycemic crisis in T2DM. Possible HHS given altered sensorium without ketonemia.", plan: "IV fluids, insulin infusion, electrolyte monitoring Q4h, nephrology consult, ophthalmology screening.", duration: "45 min" },
      { id: "E002", date: "2026-03-10", type: "OPD", chiefComplaint: "Routine follow-up – diabetes and hypertension", physician: "Dr. Kavya Reddy", specialty: "Endocrinology", subjective: "Patient well. Reports good adherence. No symptoms of hypo- or hyperglycemia.", objective: "BP 138/88. HR 76. BMI 27.1. FBS 142. No peripheral neuropathy on exam.", assessment: "T2DM – suboptimal control. Hypertension – borderline controlled.", plan: "Increase Metformin to 1000mg BID. Repeat HbA1c in 3 months. Continue Amlodipine. Diet counseling.", duration: "20 min" },
    ],
    imaging: [
      { id: "I001", date: "2026-05-19", modality: "X-Ray", region: "Chest PA", indication: "Admission workup – r/o pulmonary edema", findings: "Clear lung fields. No consolidation, pleural effusion, or cardiomegaly. Normal cardiac silhouette.", impression: "Normal chest X-ray.", radiologist: "Dr. Priya Iyer", status: "final" },
    ],
  },

  {
    id: "LHX-2026-R9X2T4", mrn: "MRN-002341",
    firstName: "James", lastName: "Chen",
    dob: "1970-11-14", age: 55, gender: "M",
    bloodGroup: "O+", phone: "+1 214-555-0192",
    region: "US", nationality: "US Citizen", occupation: "Truck Driver",
    address: "3821 Oak Avenue, Dallas TX 75201",
    emergencyContact: { name: "Linda Chen", relation: "Spouse", phone: "+1 214-555-0193" },
    status: "icu", ward: "MICU", bed: "ICU-3",
    attendingPhysician: "Dr. Marcus Webb", attendingSpecialty: "Cardiology",
    admitDate: "2026-05-20", visitType: "Emergency → ICU",
    allergies: [
      { allergen: "Sulfa drugs", type: "Drug", reaction: "Stevens-Johnson syndrome (historical)", severity: "anaphylaxis", verified: true },
      { allergen: "Codeine", type: "Drug", reaction: "Respiratory depression", severity: "severe", verified: true },
    ],
    medicalHistory: ["Hypertension (2015)", "Hyperlipidemia (2016)", "OSA on CPAP (2018)", "Obesity BMI 34"],
    surgicalHistory: ["Appendectomy (1998)"],
    familyHistory: ["Father: MI at 52, died", "Brother: HTN, Diabetes"],
    socialHistory: { smoking: "Former (20 pack-years, quit 2010)", alcohol: "Social (2–3 drinks/week)", exercise: "Sedentary", diet: "High sodium, processed foods" },
    diagnoses: [
      { icd10: "I21.01", description: "STEMI – LAD occlusion", type: "primary", onsetDate: "2026-05-20", status: "active" },
      { icd10: "I10", description: "Hypertension", type: "chronic", onsetDate: "2015-01-01", status: "chronic" },
      { icd10: "E78.5", description: "Hyperlipidemia", type: "chronic", onsetDate: "2016-03-10", status: "chronic" },
      { icd10: "G47.33", description: "Obstructive Sleep Apnea", type: "secondary", onsetDate: "2018-09-01", status: "active" },
    ],
    currentVitals: { ts: new Date().toISOString(), hr: 58, sbp: 98, dbp: 62, spo2: 95, temp: 36.9, rr: 22, gcs: 14, pain: 8, weight: 98, bmi: 34.1 },
    vitalsHistory: vhGen({ hr: 58, sbp: 98, dbp: 62, spo2: 95, rr: 22, gcs: 14, pain: 8 }),
    medications: [
      { name: "Aspirin", genericName: "Aspirin", dose: "325 mg", route: "PO", frequency: "Stat then 81mg OD", startDate: "2026-05-20", prescriber: "Dr. Marcus Webb", indication: "STEMI – antiplatelet", status: "active" },
      { name: "Ticagrelor", genericName: "Ticagrelor", dose: "180 mg", route: "PO", frequency: "Stat then 90mg BID", startDate: "2026-05-20", prescriber: "Dr. Marcus Webb", indication: "STEMI – dual antiplatelet", status: "active" },
      { name: "Heparin", genericName: "Unfractionated Heparin", dose: "60 U/kg bolus", route: "IV", frequency: "Per protocol", startDate: "2026-05-20", prescriber: "Dr. Marcus Webb", indication: "STEMI – anticoagulation", status: "active" },
      { name: "Metoprolol", genericName: "Metoprolol Succinate", dose: "25 mg", route: "PO", frequency: "BID", startDate: "2026-05-20", prescriber: "Dr. Marcus Webb", indication: "Post-MI beta-blockade", status: "active" },
      { name: "Atorvastatin", genericName: "Atorvastatin", dose: "80 mg", route: "PO", frequency: "QHS", startDate: "2026-05-20", prescriber: "Dr. Marcus Webb", indication: "High-intensity statin – ACS", status: "active" },
      { name: "Lisinopril", genericName: "Lisinopril", dose: "2.5 mg", route: "PO", frequency: "OD", startDate: "2026-05-20", prescriber: "Dr. Marcus Webb", indication: "Post-MI ACE inhibitor", status: "active" },
      { name: "Morphine", genericName: "Morphine Sulfate", dose: "2–4 mg", route: "IV", frequency: "Q4h PRN severe pain", startDate: "2026-05-20", prescriber: "Dr. Marcus Webb", indication: "Chest pain relief", status: "held" },
      { name: "Norepinephrine", genericName: "Norepinephrine", dose: "0.1 mcg/kg/min", route: "IV", frequency: "Continuous infusion", startDate: "2026-05-20", prescriber: "Dr. Marcus Webb", indication: "Cardiogenic shock – vasopressor", status: "active" },
    ],
    labPanels: [
      { category: "Cardiac Biomarkers", collectedAt: "2026-05-20 14:00", results: [
        { test: "Troponin I", value: 28.4, unit: "ng/mL", refHigh: 0.04, flag: "HH", trend: "up" },
        { test: "CK-MB", value: 87, unit: "U/L", refHigh: 25, flag: "HH", trend: "up" },
        { test: "BNP", value: 1240, unit: "pg/mL", refHigh: 100, flag: "HH", trend: "up" },
        { test: "D-Dimer", value: 1.8, unit: "µg/mL FEU", refHigh: 0.5, flag: "HH", trend: "up" },
      ]},
      { category: "CBC", collectedAt: "2026-05-20 14:00", results: [
        { test: "WBC", value: 14.2, unit: "×10³/µL", refLow: 4.5, refHigh: 11.0, flag: "H", trend: "stable" },
        { test: "Hemoglobin", value: 12.8, unit: "g/dL", refLow: 13.5, refHigh: 17.5, flag: "L", trend: "stable" },
        { test: "Hematocrit", value: 38, unit: "%", refLow: 40, flag: "L", trend: "stable" },
        { test: "Platelets", value: 198, unit: "×10³/µL", refLow: 150, refHigh: 400, flag: "N", trend: "stable" },
      ]},
      { category: "Coagulation", collectedAt: "2026-05-20 14:00", results: [
        { test: "PT/INR", value: 1.3, unit: "INR", refHigh: 1.1, flag: "H", trend: "stable" },
        { test: "aPTT", value: 78, unit: "sec", refLow: 25, refHigh: 35, flag: "HH", trend: "up" },
        { test: "Fibrinogen", value: 380, unit: "mg/dL", refLow: 200, refHigh: 400, flag: "N", trend: "stable" },
      ]},
    ],
    encounters: [
      { id: "E010", date: "2026-05-20", type: "Emergency", chiefComplaint: "Crushing chest pain, diaphoresis, radiation to left arm ×90 min", physician: "Dr. Marcus Webb", specialty: "Cardiology", subjective: "55M FHMI presents with sudden onset crushing substernal chest pain 8/10, diaphoresis, nausea, radiation to left arm. Onset at rest ~90 min ago.", objective: "BP 98/62, HR 58 irregular, RR 22, SpO2 95% 2L NC. Diaphoretic, pallor. ECG: ST elevation V1-V4, reciprocal changes in III, aVF.", assessment: "STEMI – anterior wall (LAD territory). Cardiogenic shock.", plan: "Activate cath lab. Dual antiplatelet loading, heparin, emergent PCI. Vasopressor support. ICU post-procedure.", duration: "15 min" },
    ],
    imaging: [
      { id: "I010", date: "2026-05-20", modality: "Echo", region: "Transthoracic Echocardiogram", indication: "Post-STEMI assessment – LV function", findings: "LVEF 32%. Anterior wall hypokinesis/akinesis involving mid-anterior, apical anterior segments. Mild MR. No pericardial effusion.", impression: "Severely reduced EF. Anterior wall motion abnormality consistent with LAD territory infarction.", radiologist: "Dr. Marcus Webb", status: "final" },
      { id: "I011", date: "2026-05-20", modality: "X-Ray", region: "Portable Chest AP", indication: "Post-procedure, cardiogenic shock", findings: "Cardiomegaly. Pulmonary vascular congestion, early interstitial edema. ETT in place at 3cm from carina. CVL right SVC.", impression: "Cardiogenic pulmonary edema. ET tube and CVL appropriately positioned.", radiologist: "Dr. Priya Iyer", status: "final" },
    ],
  },

  {
    id: "LHX-2025-BQ4NW8", mrn: "MRN-003129",
    firstName: "Priya", lastName: "Nair",
    dob: "1993-07-22", age: 32, gender: "F",
    bloodGroup: "A−", phone: "+91 90123 45678",
    region: "IN", nationality: "Indian", occupation: "Schoolteacher",
    address: "18 Nehru Street, Chennai 600010",
    emergencyContact: { name: "Suresh Nair", relation: "Father", phone: "+91 90123 45679" },
    status: "observation", ward: "Surgical HDU", bed: "S-07",
    attendingPhysician: "Dr. Vikram Rao", attendingSpecialty: "General Surgery",
    admitDate: "2026-05-21", visitType: "Emergency → Surgical",
    allergies: [],
    medicalHistory: ["No significant PMH"],
    surgicalHistory: [],
    familyHistory: ["Mother: Hypertension"],
    socialHistory: { smoking: "Never", alcohol: "Never", exercise: "Yoga 3×/week", diet: "Vegetarian" },
    diagnoses: [
      { icd10: "K37", description: "Unspecified Appendicitis – Post-lap appendectomy", type: "primary", onsetDate: "2026-05-21", status: "active" },
    ],
    currentVitals: { ts: new Date().toISOString(), hr: 84, sbp: 112, dbp: 74, spo2: 99, temp: 37.8, rr: 16, gcs: 15, pain: 5, weight: 54, bmi: 21.3 },
    vitalsHistory: vhGen({ hr: 84, sbp: 112, dbp: 74, spo2: 99, temp: 37.8, rr: 16, gcs: 15, pain: 5 }),
    medications: [
      { name: "Ceftriaxone", genericName: "Ceftriaxone", dose: "1g", route: "IV", frequency: "BD", startDate: "2026-05-21", prescriber: "Dr. Vikram Rao", indication: "Perioperative antibiosis", status: "active" },
      { name: "Metronidazole", genericName: "Metronidazole", dose: "500 mg", route: "IV", frequency: "TID", startDate: "2026-05-21", prescriber: "Dr. Vikram Rao", indication: "Anaerobic coverage", status: "active" },
      { name: "Ketorolac", genericName: "Ketorolac Tromethamine", dose: "30 mg", route: "IV", frequency: "Q8h PRN", startDate: "2026-05-21", prescriber: "Dr. Vikram Rao", indication: "Post-op analgesia", status: "active" },
    ],
    labPanels: [
      { category: "CBC", collectedAt: "2026-05-21 03:00", results: [
        { test: "WBC", value: 18.4, unit: "×10³/µL", refLow: 4.5, refHigh: 11.0, flag: "HH", trend: "up" },
        { test: "Neutrophils", value: 88, unit: "%", refHigh: 70, flag: "H", trend: "up" },
        { test: "Hemoglobin", value: 11.2, unit: "g/dL", refLow: 12.0, flag: "L", trend: "stable" },
        { test: "CRP", value: 142, unit: "mg/L", refHigh: 5, flag: "HH", trend: "up" },
      ]},
    ],
    encounters: [
      { id: "E020", date: "2026-05-21", type: "Emergency", chiefComplaint: "Severe RIF pain, fever, vomiting ×12h", physician: "Dr. Vikram Rao", specialty: "General Surgery", subjective: "32F presents with acute onset RIF pain 7/10, nausea, vomiting, low-grade fever for 12 hours. Pain started periumbilically and migrated to RIF (McBurney's).", objective: "Temp 38.6°C. RIF tenderness, Rovsing's sign positive, Psoas sign positive. Rebound tenderness present.", assessment: "Acute appendicitis. Alvarado score 8/10.", plan: "IV antibiotics, NPO, urgent laparoscopic appendectomy.", duration: "20 min" },
    ],
    imaging: [
      { id: "I020", date: "2026-05-21", modality: "Ultrasound", region: "Abdomen – RIF focus", indication: "Query appendicitis", findings: "Non-compressible, aperistaltic tubular structure in RIF 8.4mm diameter. Surrounding hyperechogenic fat, minimal free fluid. No perforation.", impression: "Ultrasound features consistent with acute appendicitis.", radiologist: "Dr. Deepa Krishnan", status: "final" },
    ],
  },

  {
    id: "LHX-2026-DW6Y1F", mrn: "MRN-004087",
    firstName: "David", lastName: "Williams",
    dob: "1954-08-03", age: 71, gender: "M",
    bloodGroup: "AB+", phone: "+1 832-555-0347",
    region: "US", nationality: "US Citizen", occupation: "Retired (Veteran)",
    address: "910 Westheimer Rd, Houston TX 77006",
    emergencyContact: { name: "Patricia Williams", relation: "Spouse", phone: "+1 832-555-0348" },
    status: "icu", ward: "CICU", bed: "CICU-1",
    attendingPhysician: "Dr. Angela Torres", attendingSpecialty: "Cardiac Surgery",
    admitDate: "2026-05-17", visitType: "Elective → CABG",
    allergies: [
      { allergen: "Iodine contrast", type: "Drug", reaction: "Urticaria, bronchospasm", severity: "moderate", verified: true },
    ],
    medicalHistory: ["CAD – triple vessel (2024)", "Hypertension (2009)", "T2DM (2012)", "Peripheral vascular disease (2023)"],
    surgicalHistory: ["Appendectomy (1975)", "PTCA LAD (2024) – restenosed"],
    familyHistory: ["Father: MI × 2, CABG", "Mother: HTN, stroke"],
    socialHistory: { smoking: "Former (30 pack-years, quit 1995)", alcohol: "Rare", exercise: "Limited by angina", diet: "Low sodium, cardiac diet" },
    diagnoses: [
      { icd10: "I25.10", description: "CAD – Post CABG ×3 (Day 4)", type: "primary", onsetDate: "2026-05-17", status: "active" },
      { icd10: "I11.0", description: "Hypertensive Heart Disease", type: "chronic", onsetDate: "2009-01-01", status: "chronic" },
      { icd10: "E11.9", description: "Type 2 Diabetes Mellitus", type: "chronic", onsetDate: "2012-05-01", status: "chronic" },
    ],
    currentVitals: { ts: new Date().toISOString(), hr: 72, sbp: 118, dbp: 68, spo2: 97, temp: 37.1, rr: 16, gcs: 15, pain: 4, weight: 82, bmi: 28.4 },
    vitalsHistory: vhGen({ hr: 72, sbp: 118, dbp: 68, spo2: 97, temp: 37.1, rr: 16, gcs: 15, pain: 4 }),
    medications: [
      { name: "Aspirin", genericName: "Aspirin", dose: "81 mg", route: "PO", frequency: "OD", startDate: "2026-05-17", prescriber: "Dr. Angela Torres", indication: "Post-CABG antiplatelet", status: "active" },
      { name: "Metoprolol", genericName: "Metoprolol", dose: "25 mg", route: "PO", frequency: "BID", startDate: "2026-05-17", prescriber: "Dr. Angela Torres", indication: "Rate control, post-CABG", status: "active" },
      { name: "Furosemide", genericName: "Furosemide", dose: "40 mg", route: "IV", frequency: "BID", startDate: "2026-05-17", prescriber: "Dr. Angela Torres", indication: "Post-op fluid overload", status: "active" },
      { name: "Insulin Glargine", genericName: "Insulin Glargine", dose: "18 units", route: "SC", frequency: "QHS", startDate: "2026-05-17", prescriber: "Dr. Angela Torres", indication: "Perioperative DM control", status: "active" },
    ],
    labPanels: [
      { category: "Cardiac", collectedAt: "2026-05-21 06:00", results: [
        { test: "Troponin I", value: 1.8, unit: "ng/mL", refHigh: 0.04, flag: "HH", trend: "down" },
        { test: "CK-MB", value: 12, unit: "U/L", refHigh: 25, flag: "N", trend: "down" },
        { test: "BNP", value: 410, unit: "pg/mL", refHigh: 100, flag: "HH", trend: "down" },
      ]},
      { category: "Metabolic", collectedAt: "2026-05-21 06:00", results: [
        { test: "Creatinine", value: 1.4, unit: "mg/dL", refLow: 0.6, refHigh: 1.2, flag: "H", trend: "stable" },
        { test: "Potassium", value: 3.3, unit: "mEq/L", refLow: 3.5, refHigh: 5.0, flag: "L", trend: "down" },
        { test: "Sodium", value: 136, unit: "mEq/L", refLow: 136, refHigh: 145, flag: "N", trend: "stable" },
      ]},
    ],
    encounters: [
      { id: "E030", date: "2026-05-17", type: "IPD Admission", chiefComplaint: "Elective CABG ×3 for triple vessel CAD", physician: "Dr. Angela Torres", specialty: "Cardiac Surgery", subjective: "71M with known triple vessel CAD (LAD, RCA, LCx), prior failed PTCA, admitted for elective CABG × 3.", objective: "Stable vitals pre-op. Cardiology, anesthesia, and cardiac surgery cleared.", assessment: "Triple vessel CAD, appropriate for CABG.", plan: "CABG × 3 using LIMA-LAD, SVG-RCA, SVG-LCx. On-pump. ICU post-op.", duration: "60 min (pre-op)" },
    ],
    imaging: [
      { id: "I030", date: "2026-05-17", modality: "CT", region: "Coronary CT Angiography", indication: "Pre-CABG anatomy", findings: "Severe stenosis LAD proximal (95%), RCA mid (90%), LCx proximal (80%). Calcified plaques throughout. LIMA patent, suitable for grafting.", impression: "Triple vessel CAD with dominant involvement of proximal LAD. LIMA-LAD preferred strategy.", radiologist: "Dr. Singh", status: "final" },
    ],
  },

  {
    id: "LHX-2026-FN8P3Q", mrn: "MRN-005234",
    firstName: "Rajesh", lastName: "Kumar",
    dob: "1958-02-28", age: 68, gender: "M",
    bloodGroup: "O−", phone: "+91 70981 23456",
    region: "IN", nationality: "Indian", occupation: "Retired Teacher",
    address: "7 Shastri Nagar, Delhi 110052",
    emergencyContact: { name: "Meena Kumar", relation: "Spouse", phone: "+91 70981 23457" },
    status: "icu", ward: "Respiratory ICU", bed: "RICU-2",
    attendingPhysician: "Dr. Suresh Pillai", attendingSpecialty: "Pulmonology",
    admitDate: "2026-05-19", visitType: "Emergency → ICU",
    allergies: [
      { allergen: "NSAIDs", type: "Drug", reaction: "Bronchospasm, worsening dyspnea", severity: "severe", verified: true },
    ],
    medicalHistory: ["COPD Stage III (2018)", "Cor Pulmonale (2023)", "Hypertension (2010)"],
    surgicalHistory: [],
    familyHistory: ["Father: Emphysema"],
    socialHistory: { smoking: "Former (45 pack-years, quit 2018)", alcohol: "Never", exercise: "Very limited (MRC Grade 4 dyspnea)", diet: "Normal" },
    diagnoses: [
      { icd10: "J44.1", description: "COPD with Acute Exacerbation", type: "primary", onsetDate: "2026-05-19", status: "active" },
      { icd10: "I27.9", description: "Cor Pulmonale – Right Heart Failure", type: "secondary", onsetDate: "2023-08-01", status: "active" },
      { icd10: "J96.00", description: "Acute Hypercapnic Respiratory Failure", type: "secondary", onsetDate: "2026-05-19", status: "active" },
    ],
    currentVitals: { ts: new Date().toISOString(), hr: 108, sbp: 138, dbp: 88, spo2: 88, temp: 38.1, rr: 28, gcs: 13, pain: 4, weight: 62, bmi: 22.8 },
    vitalsHistory: vhGen({ hr: 108, sbp: 138, dbp: 88, spo2: 88, temp: 38.1, rr: 28, gcs: 13, pain: 4 }),
    medications: [
      { name: "BiPAP", genericName: "Non-Invasive Ventilation", dose: "IPAP 16 / EPAP 8 cmH₂O", route: "NIV mask", frequency: "Continuous", startDate: "2026-05-19", prescriber: "Dr. Suresh Pillai", indication: "Hypercapnic resp failure", status: "active" },
      { name: "Salbutamol Nebulisation", genericName: "Salbutamol", dose: "5 mg", route: "Nebuliser", frequency: "Q4h", startDate: "2026-05-19", prescriber: "Dr. Suresh Pillai", indication: "Bronchodilation – AECOPD", status: "active" },
      { name: "Ipratropium Nebulisation", genericName: "Ipratropium Bromide", dose: "0.5 mg", route: "Nebuliser", frequency: "Q6h", startDate: "2026-05-19", prescriber: "Dr. Suresh Pillai", indication: "Bronchodilation – AECOPD", status: "active" },
      { name: "Prednisolone", genericName: "Prednisolone", dose: "40 mg", route: "PO", frequency: "OD (5-day course)", startDate: "2026-05-19", prescriber: "Dr. Suresh Pillai", indication: "AECOPD – anti-inflammatory", status: "active" },
      { name: "Moxifloxacin", genericName: "Moxifloxacin HCl", dose: "400 mg", route: "PO", frequency: "OD", startDate: "2026-05-19", prescriber: "Dr. Suresh Pillai", indication: "Infective exacerbation", status: "active" },
    ],
    labPanels: [
      { category: "ABG (on BiPAP)", collectedAt: "2026-05-21 08:00", results: [
        { test: "pH", value: 7.32, unit: "", refLow: 7.35, refHigh: 7.45, flag: "L", trend: "up" },
        { test: "PaCO₂", value: 61, unit: "mmHg", refLow: 35, refHigh: 45, flag: "HH", trend: "down" },
        { test: "PaO₂", value: 62, unit: "mmHg", refLow: 80, flag: "L", trend: "up" },
        { test: "HCO₃", value: 30, unit: "mEq/L", refLow: 22, refHigh: 26, flag: "H", trend: "stable" },
        { test: "SpO₂ (ABG)", value: 91, unit: "%", refLow: 95, flag: "L", trend: "up" },
      ]},
      { category: "Infection Markers", collectedAt: "2026-05-19 10:00", results: [
        { test: "WBC", value: 16.8, unit: "×10³/µL", refHigh: 11.0, flag: "HH", trend: "down" },
        { test: "CRP", value: 188, unit: "mg/L", refHigh: 5, flag: "HH", trend: "down" },
        { test: "Procalcitonin", value: 0.9, unit: "ng/mL", refHigh: 0.5, flag: "H", trend: "down" },
      ]},
    ],
    encounters: [
      { id: "E040", date: "2026-05-19", type: "Emergency", chiefComplaint: "Severe dyspnea, altered sensorium, cyanosis", physician: "Dr. Suresh Pillai", specialty: "Pulmonology", subjective: "68M known COPD stage III presents with worsening dyspnea × 3 days, productive cough, fever, confused since morning.", objective: "Accessory muscle use, pursed-lip breathing. SpO2 82% on room air. HR 112, RR 30. ABG shows hypercapnic respiratory failure pH 7.28.", assessment: "AECOPD with type II respiratory failure. Infective exacerbation likely.", plan: "BiPAP, bronchodilators, steroids, antibiotics. RICU admission. ICU escalation if no improvement in 2h.", duration: "30 min" },
    ],
    imaging: [
      { id: "I040", date: "2026-05-19", modality: "X-Ray", region: "Chest PA", indication: "AECOPD – r/o consolidation", findings: "Hyperinflated lungs. Flattened diaphragm. Increased AP diameter. No significant consolidation. Cardiomegaly with RV prominence.", impression: "COPD features. Possible cor pulmonale. No consolidation to suggest pneumonia.", radiologist: "Dr. Priya Iyer", status: "final" },
    ],
  },

  {
    id: "LHX-2026-MT3L9V", mrn: "MRN-006418",
    firstName: "Maria", lastName: "Santos",
    dob: "1997-01-15", age: 29, gender: "F",
    bloodGroup: "A+", phone: "+1 305-555-0281",
    region: "US", nationality: "US Citizen", occupation: "Nurse",
    address: "2204 SW 8th St, Miami FL 33135",
    emergencyContact: { name: "Carlos Santos", relation: "Spouse", phone: "+1 305-555-0282" },
    status: "opd", attendingPhysician: "Dr. Lisa Hernandez", attendingSpecialty: "Obstetrics",
    visitType: "OPD – Antenatal", admitDate: undefined,
    allergies: [],
    medicalHistory: ["G2P1 (previous LSCS 2023)"],
    surgicalHistory: ["LSCS (2023 – previous pregnancy)"],
    familyHistory: ["Mother: GDM"],
    socialHistory: { smoking: "Never", alcohol: "None (pregnant)", exercise: "Walking 30 min/day", diet: "Balanced" },
    diagnoses: [
      { icd10: "Z34.32", description: "32 weeks gestation – ANC visit", type: "primary", onsetDate: "2026-05-21", status: "active" },
      { icd10: "O24.410", description: "GDM – A1 (diet controlled)", type: "secondary", onsetDate: "2026-04-10", status: "active" },
    ],
    currentVitals: { ts: new Date().toISOString(), hr: 88, sbp: 118, dbp: 76, spo2: 99, temp: 36.6, rr: 16, gcs: 15, pain: 1, weight: 72, bmi: 28.1 },
    vitalsHistory: vhGen({ hr: 88, sbp: 118, dbp: 76, spo2: 99, temp: 36.6, rr: 16, gcs: 15, pain: 1 }),
    medications: [
      { name: "Folic Acid", genericName: "Folic Acid", dose: "5 mg", route: "PO", frequency: "OD", startDate: "2025-12-01", prescriber: "Dr. Lisa Hernandez", indication: "Antenatal supplementation", status: "active" },
      { name: "Iron Sucrose", genericName: "Iron Sucrose", dose: "200 mg", route: "IV", frequency: "Weekly ×4", startDate: "2026-04-15", prescriber: "Dr. Lisa Hernandez", indication: "Iron deficiency anemia in pregnancy", status: "active" },
    ],
    labPanels: [
      { category: "Antenatal Screen", collectedAt: "2026-05-18 09:00", results: [
        { test: "Hemoglobin", value: 10.8, unit: "g/dL", refLow: 11.0, flag: "L", trend: "up" },
        { test: "FBS", value: 94, unit: "mg/dL", refHigh: 92, flag: "H", trend: "stable" },
        { test: "1h OGTT (50g)", value: 162, unit: "mg/dL", refHigh: 140, flag: "H", trend: "stable" },
        { test: "Urine Protein", value: "Trace", unit: "", flag: "H", trend: "stable" },
        { test: "Platelet count", value: 184, unit: "×10³/µL", refLow: 150, refHigh: 400, flag: "N", trend: "stable" },
      ]},
    ],
    encounters: [
      { id: "E050", date: "2026-05-21", type: "OPD", chiefComplaint: "32-week ANC visit – GDM monitoring", physician: "Dr. Lisa Hernandez", specialty: "Obstetrics", subjective: "29F G2P1 at 32+2 weeks. GDM diagnosed at 28 weeks – diet controlled. No headache, visual disturbance, or epigastric pain. Active fetal movements.", objective: "BP 118/76. Uterus fundal height 32 cm. FHR 144 bpm. No peripheral edema.", assessment: "32-week uncomplicated pregnancy with GDM A1.", plan: "Continue ANC protocol. Kick count monitoring. Repeat FBS monthly. Repeat GCT at 36 weeks. NST weekly from 34 weeks.", duration: "25 min" },
    ],
    imaging: [
      { id: "I050", date: "2026-05-10", modality: "Ultrasound", region: "Obstetric (30 weeks)", indication: "Fetal growth and wellbeing", findings: "Single live fetus in cephalic presentation. BPD, HC, AC, FL consistent with 30+3 weeks. EFW 1480g (50th centile). AFI 14cm. Grade II placenta, posterior. Fetal movements present.", impression: "Appropriate fetal growth. Normal amniotic fluid index.", radiologist: "Dr. Maria Chen", status: "final" },
    ],
  },

  {
    id: "LHX-2026-AS7K2R", mrn: "MRN-007523",
    firstName: "Arjun", lastName: "Patel",
    dob: "1988-09-04", age: 37, gender: "M",
    bloodGroup: "B−", phone: "+91 80234 56789",
    region: "IN", nationality: "Indian", occupation: "Restaurant Owner",
    address: "9 Park Street, Mumbai 400021",
    emergencyContact: { name: "Neha Patel", relation: "Spouse", phone: "+91 80234 56790" },
    status: "icu", ward: "SICU", bed: "SICU-4",
    attendingPhysician: "Dr. Ravi Menon", attendingSpecialty: "Critical Care",
    admitDate: "2026-05-20", visitType: "Emergency → SICU",
    allergies: [
      { allergen: "Cephalosporins", type: "Drug", reaction: "Rash, itching", severity: "mild", verified: false },
    ],
    medicalHistory: ["No significant PMH"],
    surgicalHistory: [],
    familyHistory: [],
    socialHistory: { smoking: "Social", alcohol: "Regular (daily)", exercise: "None", diet: "High fat" },
    diagnoses: [
      { icd10: "A41.9", description: "Sepsis – unknown source", type: "primary", onsetDate: "2026-05-20", status: "active" },
      { icd10: "R65.21", description: "Severe Sepsis with Septic Shock", type: "secondary", onsetDate: "2026-05-20", status: "active" },
      { icd10: "K70.10", description: "Alcoholic Hepatitis (chronic underlying)", type: "secondary", onsetDate: "2026-05-20", status: "active" },
    ],
    currentVitals: { ts: new Date().toISOString(), hr: 118, sbp: 82, dbp: 48, spo2: 93, temp: 39.4, rr: 26, gcs: 11, pain: 6, weight: 74, bmi: 25.6 },
    vitalsHistory: vhGen({ hr: 118, sbp: 82, dbp: 48, spo2: 93, temp: 39.4, rr: 26, gcs: 11, pain: 6 }),
    medications: [
      { name: "Piperacillin-Tazobactam", genericName: "Pip-Tazo", dose: "4.5g", route: "IV", frequency: "Q6h", startDate: "2026-05-20", prescriber: "Dr. Ravi Menon", indication: "Empirical sepsis coverage", status: "active" },
      { name: "Vancomycin", genericName: "Vancomycin HCl", dose: "1.5g", route: "IV", frequency: "Q12h (adjusted for levels)", startDate: "2026-05-20", prescriber: "Dr. Ravi Menon", indication: "MRSA coverage – empirical", status: "active" },
      { name: "Norepinephrine", genericName: "Norepinephrine", dose: "0.15 mcg/kg/min", route: "IV", frequency: "Continuous", startDate: "2026-05-20", prescriber: "Dr. Ravi Menon", indication: "Septic shock – vasopressor", status: "active" },
      { name: "Hydrocortisone", genericName: "Hydrocortisone", dose: "200 mg", route: "IV", frequency: "OD continuous infusion", startDate: "2026-05-20", prescriber: "Dr. Ravi Menon", indication: "Refractory septic shock", status: "active" },
    ],
    labPanels: [
      { category: "Sepsis / Inflammatory", collectedAt: "2026-05-21 08:00", results: [
        { test: "WBC", value: 22.4, unit: "×10³/µL", refHigh: 11.0, flag: "HH", trend: "stable" },
        { test: "Procalcitonin", value: 38.4, unit: "ng/mL", refHigh: 0.5, flag: "HH", trend: "stable" },
        { test: "Lactate", value: 4.8, unit: "mmol/L", refHigh: 2.0, flag: "HH", trend: "down" },
        { test: "CRP", value: 312, unit: "mg/L", refHigh: 5, flag: "HH", trend: "stable" },
      ]},
      { category: "Liver Function", collectedAt: "2026-05-21 08:00", results: [
        { test: "ALT", value: 284, unit: "U/L", refHigh: 55, flag: "HH", trend: "up" },
        { test: "AST", value: 392, unit: "U/L", refHigh: 40, flag: "HH", trend: "up" },
        { test: "Total Bilirubin", value: 4.8, unit: "mg/dL", refHigh: 1.2, flag: "HH", trend: "up" },
        { test: "Albumin", value: 2.1, unit: "g/dL", refLow: 3.5, flag: "LL", trend: "down" },
      ]},
    ],
    encounters: [
      { id: "E060", date: "2026-05-20", type: "Emergency", chiefComplaint: "Altered sensorium, hypotension, high fever ×8h", physician: "Dr. Ravi Menon", specialty: "Critical Care", subjective: "37M brought by family. Fever 39.8°C, altered sensorium, hypotension, tachycardia × 8 hours. Consumed alcohol heavily last 2 weeks.", objective: "GCS 10. BP 76/42 on arrival. HR 124. Temp 39.6°C. Jaundice. Tender hepatomegaly. No meningismus.", assessment: "Septic shock – source unclear (SBP vs cholangitis vs pneumonia). Alcoholic hepatitis with acute decompensation.", plan: "ICU admission. Broad-spectrum antibiotics. Vasopressors. Fluid resuscitation per protocol. GI and hepatology consult. Blood cultures × 2 sets.", duration: "35 min" },
    ],
    imaging: [
      { id: "I060", date: "2026-05-20", modality: "CT", region: "Abdomen + Pelvis (contrast pending allergy clearance)", indication: "Source identification – sepsis", findings: "CT deferred pending allergy workup. Ultrasound: hepatomegaly with coarsened echotexture. No ascites. Biliary system mildly dilated CBD 8mm.", impression: "Hepatomegaly consistent with alcoholic hepatitis. Mild CBD dilation – cholangitis cannot be excluded.", radiologist: "Dr. Deepa Krishnan", status: "final" },
    ],
  },

  {
    id: "LHX-2026-SJ1X8P", mrn: "MRN-008619",
    firstName: "Sarah", lastName: "Johnson",
    dob: "1968-12-30", age: 57, gender: "F",
    bloodGroup: "A+", phone: "+1 617-555-0412",
    region: "US", nationality: "US Citizen", occupation: "Professor",
    address: "77 Commonwealth Ave, Boston MA 02215",
    emergencyContact: { name: "Daniel Johnson", relation: "Spouse", phone: "+1 617-555-0413" },
    status: "admitted", ward: "Oncology", bed: "ONC-11",
    attendingPhysician: "Dr. Rachel Kim", attendingSpecialty: "Oncology",
    admitDate: "2026-05-15", visitType: "Chemo Admission (Cycle 4)",
    allergies: [
      { allergen: "Paclitaxel (Cremophor EL)", type: "Drug", reaction: "Hypersensitivity reaction grade 2", severity: "moderate", verified: true },
    ],
    medicalHistory: ["Breast Cancer IDC Grade 3 (2025)", "BRCA2 mutation carrier", "Hypothyroidism (2015)"],
    surgicalHistory: ["Left mastectomy + SLNB (2025-08)"],
    familyHistory: ["Mother: Ovarian cancer", "Sister: Breast cancer"],
    socialHistory: { smoking: "Never", alcohol: "Rare", exercise: "Pre-diagnosis: 4×/week; currently limited by fatigue", diet: "Balanced, high protein" },
    diagnoses: [
      { icd10: "C50.912", description: "IDC Left Breast – Cycle 4 AC-T (nab-Paclitaxel)", type: "primary", onsetDate: "2025-07-14", status: "active" },
      { icd10: "Z79.899", description: "Hormone therapy – Tamoxifen ongoing", type: "secondary", onsetDate: "2025-09-01", status: "active" },
      { icd10: "E03.9", description: "Hypothyroidism", type: "chronic", onsetDate: "2015-02-01", status: "chronic" },
    ],
    currentVitals: { ts: new Date().toISOString(), hr: 78, sbp: 114, dbp: 72, spo2: 99, temp: 36.8, rr: 14, gcs: 15, pain: 2, weight: 64, bmi: 23.7 },
    vitalsHistory: vhGen({ hr: 78, sbp: 114, dbp: 72, spo2: 99, temp: 36.8, rr: 14, gcs: 15, pain: 2 }),
    medications: [
      { name: "nab-Paclitaxel", genericName: "Nab-Paclitaxel (Abraxane)", dose: "260 mg/m²", route: "IV", frequency: "Q3W (Day 1 of cycle)", startDate: "2026-05-15", prescriber: "Dr. Rachel Kim", indication: "Breast cancer chemotherapy", status: "active" },
      { name: "Cyclophosphamide", genericName: "Cyclophosphamide", dose: "600 mg/m²", route: "IV", frequency: "Q3W (Day 1 of cycle)", startDate: "2026-05-15", prescriber: "Dr. Rachel Kim", indication: "Breast cancer chemotherapy – AC", status: "active" },
      { name: "Ondansetron", genericName: "Ondansetron", dose: "8 mg", route: "IV", frequency: "TID PRN nausea", startDate: "2026-05-15", prescriber: "Dr. Rachel Kim", indication: "Antiemetic – chemo-induced", status: "active" },
      { name: "Tamoxifen", genericName: "Tamoxifen Citrate", dose: "20 mg", route: "PO", frequency: "OD", startDate: "2025-09-01", prescriber: "Dr. Rachel Kim", indication: "Hormone receptor + breast cancer", status: "active" },
      { name: "Levothyroxine", genericName: "Levothyroxine Sodium", dose: "100 mcg", route: "PO", frequency: "OD (fasting)", startDate: "2015-03-01", prescriber: "Dr. Rachel Kim", indication: "Hypothyroidism", status: "active" },
    ],
    labPanels: [
      { category: "Pre-Chemo CBC", collectedAt: "2026-05-15 07:00", results: [
        { test: "WBC", value: 3.8, unit: "×10³/µL", refLow: 4.5, flag: "L", trend: "stable" },
        { test: "ANC", value: 1.9, unit: "×10³/µL", refLow: 2.0, flag: "L", trend: "stable" },
        { test: "Hemoglobin", value: 9.6, unit: "g/dL", refLow: 12.0, flag: "LL", trend: "down" },
        { test: "Platelets", value: 142, unit: "×10³/µL", refLow: 150, flag: "L", trend: "stable" },
        { test: "CA 15-3", value: 38, unit: "U/mL", refHigh: 25, flag: "H", trend: "down" },
      ]},
    ],
    encounters: [
      { id: "E070", date: "2026-05-15", type: "IPD Admission", chiefComplaint: "Cycle 4 AC chemotherapy – day admission", physician: "Dr. Rachel Kim", specialty: "Oncology", subjective: "57F post left mastectomy, Cycle 4 nab-Paclitaxel + Cyclophosphamide. Reports fatigue, mild nausea from Cycle 3. No fever, no infections.", objective: "ECOG PS 1. Surgical site healed. CBC acceptable for treatment. No neutropenic fever.", assessment: "IDC Left Breast – responding to chemotherapy (CA 15-3 declining trend).", plan: "Proceed with Cycle 4. Antiemetics, hydration, GCSF if ANC nadir <1.0. Radiation oncology referral post chemotherapy.", duration: "30 min" },
    ],
    imaging: [
      { id: "I070", date: "2026-03-20", modality: "MRI", region: "Left Breast MRI", indication: "Response assessment post 2 cycles", findings: "Original mass near-complete response. Primary site 6mm residual enhancement (from 28mm at diagnosis). No new axillary nodes.", impression: "Excellent treatment response. Near-pCR at primary site.", radiologist: "Dr. Amanda Foster", status: "final" },
    ],
  },
];

// ─── Helper getters ────────────────────────────────────────────────────────────

export function getPatientById(id: string): Patient | undefined {
  return MOCK_PATIENTS.find(p => p.id === id);
}

export const STATUS_LABEL: Record<PatientStatus, string> = {
  admitted:    "Admitted",
  opd:         "OPD",
  emergency:   "Emergency",
  icu:         "ICU",
  discharged:  "Discharged",
  observation: "Observation",
};

export const STATUS_COLOR: Record<PatientStatus, string> = {
  icu:         "oklch(0.55 0.22 27)",    // red-orange
  emergency:   "oklch(0.58 0.20 35)",    // orange
  admitted:    "oklch(0.55 0.15 250)",   // blue
  observation: "oklch(0.60 0.13 285)",   // purple
  opd:         "oklch(0.50 0.12 170)",   // green
  discharged:  "oklch(0.50 0.00 0)",     // gray
};

export const FLAG_COLOR = {
  HH: "oklch(0.55 0.22 27)",
  H:  "oklch(0.62 0.16 38)",
  LL: "oklch(0.50 0.18 270)",
  L:  "oklch(0.55 0.14 250)",
  N:  "oklch(0.50 0.00 0)",
};
