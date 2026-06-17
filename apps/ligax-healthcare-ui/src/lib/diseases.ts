// ─── Disease / Condition Reference Data ──────────────────────────────────────
// Source: NHS Inform A–Z, NHS UK A–Z, ICD-10 clinical reference
// Used for diagnosis autocomplete across OPD, IPD, Emergency, and Patient Record modules

export interface Disease {
  name: string;
  category: DiseaseCategory;
  icd10?: string;
  aliases?: string[];
  severity?: "mild" | "moderate" | "severe" | "variable";
  specialties?: string[];
}

export type DiseaseCategory =
  | "Blood & Lymph"
  | "Brain, Nerves & Spinal Cord"
  | "Cancer"
  | "Cardiovascular"
  | "Diabetes & Endocrine"
  | "Ear, Nose & Throat"
  | "Eyes"
  | "Gastrointestinal"
  | "Infections"
  | "Injuries & Trauma"
  | "Kidney, Bladder & Urinary"
  | "Lungs & Airways"
  | "Mental Health"
  | "Musculoskeletal"
  | "Nutritional & Metabolic"
  | "Obstetric & Gynaecology"
  | "Paediatric"
  | "Sexual & Reproductive"
  | "Skin, Hair & Nails"
  | "Other";

export const DISEASES: Disease[] = [

  // ── A ─────────────────────────────────────────────────────────────────────

  { name: "Abdominal Aortic Aneurysm (AAA)",       category: "Cardiovascular",           icd10: "I71.4", severity: "severe",   specialties: ["Vascular Surgery", "Cardiology"] },
  { name: "Abscess (Skin / Soft Tissue)",           category: "Infections",               icd10: "L02.9", severity: "moderate", specialties: ["General Surgery", "Dermatology"] },
  { name: "Achalasia",                              category: "Gastrointestinal",         icd10: "K22.0", severity: "moderate", specialties: ["Gastroenterology"] },
  { name: "Acid Reflux / GERD",                    category: "Gastrointestinal",         icd10: "K21.0", severity: "mild",     specialties: ["Gastroenterology", "General Medicine"], aliases: ["Heartburn", "GORD", "Gastro-oesophageal Reflux"] },
  { name: "Acne Vulgaris",                          category: "Skin, Hair & Nails",       icd10: "L70.0", severity: "mild",     specialties: ["Dermatology"] },
  { name: "Acoustic Neuroma",                      category: "Brain, Nerves & Spinal Cord", icd10: "D33.3", severity: "moderate", specialties: ["ENT", "Neurosurgery"] },
  { name: "Acute Kidney Injury (AKI)",             category: "Kidney, Bladder & Urinary", icd10: "N17.9", severity: "severe",  specialties: ["Nephrology", "Critical Care"] },
  { name: "Acute Pancreatitis",                    category: "Gastrointestinal",         icd10: "K85.9", severity: "severe",   specialties: ["Gastroenterology", "General Surgery"] },
  { name: "Addison's Disease",                     category: "Diabetes & Endocrine",     icd10: "E27.1", severity: "severe",   specialties: ["Endocrinology"], aliases: ["Primary Adrenal Insufficiency"] },
  { name: "ADHD",                                   category: "Mental Health",            icd10: "F90.0", severity: "variable", specialties: ["Psychiatry", "Paediatrics"], aliases: ["Attention Deficit Hyperactivity Disorder"] },
  { name: "Age-Related Macular Degeneration",      category: "Eyes",                     icd10: "H35.3", severity: "moderate", specialties: ["Ophthalmology"], aliases: ["AMD"] },
  { name: "Agoraphobia",                            category: "Mental Health",            icd10: "F40.0", severity: "moderate", specialties: ["Psychiatry"] },
  { name: "Alcoholic Liver Disease",               category: "Gastrointestinal",         icd10: "K70.9", severity: "severe",   specialties: ["Gastroenterology", "Hepatology"] },
  { name: "Allergic Rhinitis",                     category: "Ear, Nose & Throat",       icd10: "J30.4", severity: "mild",     specialties: ["ENT", "Allergy"], aliases: ["Hay Fever"] },
  { name: "Alzheimer's Disease",                   category: "Brain, Nerves & Spinal Cord", icd10: "G30.9", severity: "severe", specialties: ["Neurology", "Geriatrics"] },
  { name: "Anaemia",                               category: "Blood & Lymph",            icd10: "D64.9", severity: "variable", specialties: ["Haematology", "General Medicine"] },
  { name: "Anaphylaxis",                           category: "Infections",               icd10: "T78.2", severity: "severe",   specialties: ["Emergency Medicine", "Allergy"] },
  { name: "Angina Pectoris",                       category: "Cardiovascular",           icd10: "I20.9", severity: "moderate", specialties: ["Cardiology"] },
  { name: "Ankylosing Spondylitis",                category: "Musculoskeletal",          icd10: "M45.0", severity: "moderate", specialties: ["Rheumatology"] },
  { name: "Anorexia Nervosa",                      category: "Mental Health",            icd10: "F50.0", severity: "severe",   specialties: ["Psychiatry", "Nutrition"] },
  { name: "Anxiety Disorder",                      category: "Mental Health",            icd10: "F41.9", severity: "variable", specialties: ["Psychiatry"] },
  { name: "Aortic Valve Stenosis",                 category: "Cardiovascular",           icd10: "I35.0", severity: "severe",   specialties: ["Cardiology", "Cardiac Surgery"] },
  { name: "Appendicitis",                          category: "Gastrointestinal",         icd10: "K37",   severity: "severe",   specialties: ["General Surgery"] },
  { name: "Arrhythmia",                            category: "Cardiovascular",           icd10: "I49.9", severity: "variable", specialties: ["Cardiology"] },
  { name: "Asbestosis",                            category: "Lungs & Airways",          icd10: "J61",   severity: "severe",   specialties: ["Pulmonology", "Occupational Medicine"] },
  { name: "Asthma",                                category: "Lungs & Airways",          icd10: "J45.9", severity: "variable", specialties: ["Pulmonology", "Allergy"] },
  { name: "Atrial Fibrillation (AF)",              category: "Cardiovascular",           icd10: "I48.9", severity: "moderate", specialties: ["Cardiology"], aliases: ["AFib"] },
  { name: "Atopic Eczema",                         category: "Skin, Hair & Nails",       icd10: "L20.9", severity: "variable", specialties: ["Dermatology"], aliases: ["Atopic Dermatitis"] },
  { name: "Autism Spectrum Disorder",              category: "Mental Health",            icd10: "F84.0", severity: "variable", specialties: ["Psychiatry", "Paediatrics"], aliases: ["ASD"] },
  { name: "Autoimmune Hepatitis",                  category: "Gastrointestinal",         icd10: "K75.4", severity: "severe",   specialties: ["Hepatology", "Gastroenterology"] },

  // ── B ─────────────────────────────────────────────────────────────────────

  { name: "Back Pain (Mechanical)",                category: "Musculoskeletal",          icd10: "M54.5", severity: "variable", specialties: ["Orthopaedics", "General Medicine"] },
  { name: "Bacterial Endocarditis",                category: "Cardiovascular",           icd10: "I33.0", severity: "severe",   specialties: ["Cardiology", "Infectious Disease"] },
  { name: "Bacterial Meningitis",                  category: "Infections",               icd10: "G00.9", severity: "severe",   specialties: ["Infectious Disease", "Neurology"] },
  { name: "Bacterial Pneumonia",                   category: "Lungs & Airways",          icd10: "J15.9", severity: "severe",   specialties: ["Pulmonology", "Infectious Disease"] },
  { name: "Bacterial Vaginosis",                   category: "Sexual & Reproductive",    icd10: "N76.0", severity: "mild",     specialties: ["Gynaecology"] },
  { name: "Bell's Palsy",                          category: "Brain, Nerves & Spinal Cord", icd10: "G51.0", severity: "moderate", specialties: ["Neurology", "ENT"] },
  { name: "Benign Prostatic Hyperplasia (BPH)",    category: "Kidney, Bladder & Urinary", icd10: "N40.0", severity: "moderate", specialties: ["Urology"] },
  { name: "Bipolar Disorder",                      category: "Mental Health",            icd10: "F31.9", severity: "severe",   specialties: ["Psychiatry"] },
  { name: "Bladder Cancer",                        category: "Cancer",                   icd10: "C67.9", severity: "severe",   specialties: ["Urology", "Oncology"] },
  { name: "Bladder Stones",                        category: "Kidney, Bladder & Urinary", icd10: "N21.0", severity: "moderate", specialties: ["Urology"] },
  { name: "Bowel Cancer",                          category: "Cancer",                   icd10: "C18.9", severity: "severe",   specialties: ["Colorectal Surgery", "Oncology"], aliases: ["Colorectal Cancer", "Colon Cancer"] },
  { name: "Brain Abscess",                         category: "Brain, Nerves & Spinal Cord", icd10: "G06.0", severity: "severe", specialties: ["Neurosurgery", "Infectious Disease"] },
  { name: "Brain Tumour",                          category: "Cancer",                   icd10: "C71.9", severity: "severe",   specialties: ["Neurosurgery", "Oncology"] },
  { name: "Breast Cancer",                         category: "Cancer",                   icd10: "C50.9", severity: "severe",   specialties: ["Oncology", "Breast Surgery"] },
  { name: "Bronchiectasis",                        category: "Lungs & Airways",          icd10: "J47",   severity: "moderate", specialties: ["Pulmonology"] },
  { name: "Bronchitis (Acute)",                    category: "Lungs & Airways",          icd10: "J20.9", severity: "mild",     specialties: ["General Medicine", "Pulmonology"] },
  { name: "Bulimia Nervosa",                       category: "Mental Health",            icd10: "F50.2", severity: "severe",   specialties: ["Psychiatry", "Nutrition"] },
  { name: "Bursitis",                              category: "Musculoskeletal",          icd10: "M71.9", severity: "moderate", specialties: ["Orthopaedics", "Rheumatology"] },

  // ── C ─────────────────────────────────────────────────────────────────────

  { name: "Cardiac Arrest",                        category: "Cardiovascular",           icd10: "I46.9", severity: "severe",   specialties: ["Cardiology", "Emergency Medicine"] },
  { name: "Carpal Tunnel Syndrome",                category: "Brain, Nerves & Spinal Cord", icd10: "G56.0", severity: "moderate", specialties: ["Neurology", "Orthopaedics"] },
  { name: "Cataracts",                             category: "Eyes",                     icd10: "H26.9", severity: "moderate", specialties: ["Ophthalmology"] },
  { name: "Cellulitis",                            category: "Skin, Hair & Nails",       icd10: "L03.9", severity: "moderate", specialties: ["Dermatology", "Infectious Disease"] },
  { name: "Cerebral Palsy",                        category: "Brain, Nerves & Spinal Cord", icd10: "G80.9", severity: "severe", specialties: ["Neurology", "Paediatrics"] },
  { name: "Cervical Cancer",                       category: "Cancer",                   icd10: "C53.9", severity: "severe",   specialties: ["Gynaecology", "Oncology"] },
  { name: "Chickenpox (Varicella)",                category: "Infections",               icd10: "B01.9", severity: "mild",     specialties: ["Infectious Disease", "General Medicine"], aliases: ["Varicella"] },
  { name: "Chlamydia",                             category: "Sexual & Reproductive",    icd10: "A56.0", severity: "mild",     specialties: ["Sexual Health", "Gynaecology"] },
  { name: "Cholangitis",                           category: "Gastrointestinal",         icd10: "K83.0", severity: "severe",   specialties: ["Gastroenterology", "General Surgery"] },
  { name: "Cholecystitis (Acute)",                 category: "Gastrointestinal",         icd10: "K81.0", severity: "severe",   specialties: ["General Surgery", "Gastroenterology"] },
  { name: "Cholelithiasis / Gallstones",           category: "Gastrointestinal",         icd10: "K80.2", severity: "moderate", specialties: ["General Surgery", "Gastroenterology"] },
  { name: "Chronic Fatigue Syndrome (ME/CFS)",     category: "Other",                    icd10: "G93.3", severity: "severe",   specialties: ["General Medicine"] },
  { name: "Chronic Kidney Disease (CKD)",          category: "Kidney, Bladder & Urinary", icd10: "N18.9", severity: "severe",  specialties: ["Nephrology"] },
  { name: "Chronic Obstructive Pulmonary Disease", category: "Lungs & Airways",          icd10: "J44.1", severity: "severe",   specialties: ["Pulmonology"], aliases: ["COPD"] },
  { name: "Chronic Pancreatitis",                  category: "Gastrointestinal",         icd10: "K86.1", severity: "severe",   specialties: ["Gastroenterology"] },
  { name: "Cirrhosis of the Liver",               category: "Gastrointestinal",         icd10: "K74.6", severity: "severe",   specialties: ["Hepatology", "Gastroenterology"] },
  { name: "Coeliac Disease",                       category: "Gastrointestinal",         icd10: "K90.0", severity: "moderate", specialties: ["Gastroenterology"] },
  { name: "Community-Acquired Pneumonia (CAP)",    category: "Lungs & Airways",          icd10: "J18.9", severity: "severe",   specialties: ["Pulmonology", "Infectious Disease"] },
  { name: "Congenital Heart Disease",              category: "Cardiovascular",           icd10: "Q24.9", severity: "severe",   specialties: ["Cardiology", "Cardiac Surgery", "Paediatrics"] },
  { name: "Conjunctivitis",                        category: "Eyes",                     icd10: "H10.9", severity: "mild",     specialties: ["Ophthalmology", "General Medicine"] },
  { name: "Constipation",                          category: "Gastrointestinal",         icd10: "K59.0", severity: "mild",     specialties: ["General Medicine", "Gastroenterology"] },
  { name: "Coronary Artery Disease (CAD)",         category: "Cardiovascular",           icd10: "I25.1", severity: "severe",   specialties: ["Cardiology"], aliases: ["Ischaemic Heart Disease", "IHD"] },
  { name: "COVID-19 (Active Infection)",           category: "Infections",               icd10: "U07.1", severity: "variable", specialties: ["Infectious Disease", "Pulmonology"] },
  { name: "Crohn's Disease",                       category: "Gastrointestinal",         icd10: "K50.9", severity: "severe",   specialties: ["Gastroenterology"] },
  { name: "Croup",                                 category: "Paediatric",               icd10: "J05.0", severity: "moderate", specialties: ["Paediatrics", "ENT"] },
  { name: "Cushing's Syndrome",                    category: "Diabetes & Endocrine",     icd10: "E24.9", severity: "severe",   specialties: ["Endocrinology"] },
  { name: "Cystic Fibrosis",                       category: "Lungs & Airways",          icd10: "E84.9", severity: "severe",   specialties: ["Pulmonology", "Paediatrics"] },

  // ── D ─────────────────────────────────────────────────────────────────────

  { name: "Deep Vein Thrombosis (DVT)",            category: "Cardiovascular",           icd10: "I82.4", severity: "severe",   specialties: ["Vascular Medicine", "Haematology"] },
  { name: "Delirium",                              category: "Brain, Nerves & Spinal Cord", icd10: "F05.9", severity: "severe", specialties: ["Geriatrics", "Psychiatry"] },
  { name: "Dementia",                              category: "Brain, Nerves & Spinal Cord", icd10: "F03",   severity: "severe", specialties: ["Neurology", "Geriatrics"] },
  { name: "Depression",                            category: "Mental Health",            icd10: "F32.9", severity: "variable", specialties: ["Psychiatry", "General Medicine"] },
  { name: "Dermatomyositis",                       category: "Musculoskeletal",          icd10: "M33.1", severity: "severe",   specialties: ["Rheumatology"] },
  { name: "Diabetes Insipidus",                    category: "Diabetes & Endocrine",     icd10: "E23.2", severity: "moderate", specialties: ["Endocrinology"] },
  { name: "Diabetes Mellitus Type 1",              category: "Diabetes & Endocrine",     icd10: "E10.9", severity: "severe",   specialties: ["Endocrinology", "General Medicine"] },
  { name: "Diabetes Mellitus Type 2",              category: "Diabetes & Endocrine",     icd10: "E11.9", severity: "variable", specialties: ["Endocrinology", "General Medicine"] },
  { name: "Diabetic Ketoacidosis (DKA)",           category: "Diabetes & Endocrine",     icd10: "E10.1", severity: "severe",   specialties: ["Endocrinology", "Emergency Medicine"] },
  { name: "Diabetic Nephropathy",                  category: "Kidney, Bladder & Urinary", icd10: "N08.3", severity: "severe",  specialties: ["Nephrology", "Endocrinology"] },
  { name: "Diabetic Neuropathy",                   category: "Brain, Nerves & Spinal Cord", icd10: "E11.4", severity: "moderate", specialties: ["Endocrinology", "Neurology"] },
  { name: "Diabetic Retinopathy",                  category: "Eyes",                     icd10: "H36.0", severity: "severe",   specialties: ["Ophthalmology", "Endocrinology"] },
  { name: "Diverticular Disease",                  category: "Gastrointestinal",         icd10: "K57.9", severity: "variable", specialties: ["Gastroenterology", "General Surgery"], aliases: ["Diverticulitis", "Diverticulosis"] },
  { name: "Down's Syndrome (Trisomy 21)",          category: "Paediatric",               icd10: "Q90.9", severity: "variable", specialties: ["Paediatrics", "Genetics"] },
  { name: "Drug Overdose / Poisoning",             category: "Injuries & Trauma",        icd10: "T50.9", severity: "severe",   specialties: ["Emergency Medicine", "Toxicology"] },
  { name: "Dysphagia",                             category: "Gastrointestinal",         icd10: "R13.1", severity: "moderate", specialties: ["Gastroenterology", "ENT"] },

  // ── E ─────────────────────────────────────────────────────────────────────

  { name: "Ear Infection (Otitis Media)",          category: "Ear, Nose & Throat",       icd10: "H66.9", severity: "moderate", specialties: ["ENT", "General Medicine"] },
  { name: "Ectopic Pregnancy",                     category: "Obstetric & Gynaecology",  icd10: "O00.9", severity: "severe",   specialties: ["Gynaecology", "Emergency Medicine"] },
  { name: "Emphysema",                             category: "Lungs & Airways",          icd10: "J43.9", severity: "severe",   specialties: ["Pulmonology"] },
  { name: "Endocarditis",                          category: "Cardiovascular",           icd10: "I38",   severity: "severe",   specialties: ["Cardiology", "Infectious Disease"] },
  { name: "Endometriosis",                         category: "Obstetric & Gynaecology",  icd10: "N80.9", severity: "moderate", specialties: ["Gynaecology"] },
  { name: "Epilepsy",                              category: "Brain, Nerves & Spinal Cord", icd10: "G40.9", severity: "variable", specialties: ["Neurology"] },
  { name: "Erysipelas",                            category: "Skin, Hair & Nails",       icd10: "A46",   severity: "moderate", specialties: ["Dermatology", "Infectious Disease"] },
  { name: "Erythema Multiforme",                   category: "Skin, Hair & Nails",       icd10: "L51.9", severity: "moderate", specialties: ["Dermatology"] },

  // ── F ─────────────────────────────────────────────────────────────────────

  { name: "Femur Fracture (Hip Fracture)",         category: "Injuries & Trauma",        icd10: "S72.0", severity: "severe",   specialties: ["Orthopaedics", "Geriatrics"] },
  { name: "Fibromyalgia",                          category: "Musculoskeletal",          icd10: "M79.7", severity: "moderate", specialties: ["Rheumatology", "Pain Management"] },
  { name: "Fracture (Wrist / Colles')",            category: "Injuries & Trauma",        icd10: "S52.5", severity: "moderate", specialties: ["Orthopaedics"] },
  { name: "Fracture (Vertebral / Spinal)",         category: "Injuries & Trauma",        icd10: "S22.0", severity: "severe",   specialties: ["Orthopaedics", "Neurosurgery"] },

  // ── G ─────────────────────────────────────────────────────────────────────

  { name: "Gastric Cancer",                        category: "Cancer",                   icd10: "C16.9", severity: "severe",   specialties: ["Oncology", "GI Surgery"], aliases: ["Stomach Cancer"] },
  { name: "Gastroenteritis",                       category: "Infections",               icd10: "A09",   severity: "mild",     specialties: ["General Medicine", "Gastroenterology"] },
  { name: "Genital Herpes (HSV-2)",                category: "Sexual & Reproductive",    icd10: "A60.0", severity: "moderate", specialties: ["Sexual Health", "Infectious Disease"] },
  { name: "Glandular Fever (EBV)",                 category: "Infections",               icd10: "B27.0", severity: "moderate", specialties: ["Infectious Disease"], aliases: ["Infectious Mononucleosis", "Mono"] },
  { name: "Glaucoma",                              category: "Eyes",                     icd10: "H40.9", severity: "severe",   specialties: ["Ophthalmology"] },
  { name: "Gonorrhoea",                            category: "Sexual & Reproductive",    icd10: "A54.9", severity: "moderate", specialties: ["Sexual Health"] },
  { name: "Gout",                                  category: "Musculoskeletal",          icd10: "M10.9", severity: "moderate", specialties: ["Rheumatology", "General Medicine"] },
  { name: "Guillain-Barré Syndrome",               category: "Brain, Nerves & Spinal Cord", icd10: "G61.0", severity: "severe", specialties: ["Neurology"] },

  // ── H ─────────────────────────────────────────────────────────────────────

  { name: "Haemophilia",                           category: "Blood & Lymph",            icd10: "D66",   severity: "severe",   specialties: ["Haematology"] },
  { name: "Haemorrhoids (Piles)",                  category: "Gastrointestinal",         icd10: "K64.9", severity: "mild",     specialties: ["Colorectal Surgery", "General Surgery"] },
  { name: "Head Injury (TBI)",                     category: "Injuries & Trauma",        icd10: "S09.9", severity: "variable", specialties: ["Neurosurgery", "Emergency Medicine"] },
  { name: "Heart Failure (Congestive)",            category: "Cardiovascular",           icd10: "I50.9", severity: "severe",   specialties: ["Cardiology"], aliases: ["CHF", "Cardiac Failure"] },
  { name: "Hepatitis A",                           category: "Infections",               icd10: "B15.9", severity: "moderate", specialties: ["Infectious Disease", "Hepatology"] },
  { name: "Hepatitis B",                           category: "Infections",               icd10: "B16.9", severity: "variable", specialties: ["Infectious Disease", "Hepatology"] },
  { name: "Hepatitis C",                           category: "Infections",               icd10: "B17.1", severity: "variable", specialties: ["Infectious Disease", "Hepatology"] },
  { name: "Hepatic Encephalopathy",                category: "Gastrointestinal",         icd10: "K72.9", severity: "severe",   specialties: ["Hepatology", "Gastroenterology"] },
  { name: "Hernia (Inguinal)",                     category: "Gastrointestinal",         icd10: "K40.9", severity: "moderate", specialties: ["General Surgery"] },
  { name: "Hernia (Hiatus / Sliding)",             category: "Gastrointestinal",         icd10: "K44.9", severity: "mild",     specialties: ["General Surgery", "Gastroenterology"] },
  { name: "Herpes Simplex (HSV-1)",                category: "Infections",               icd10: "B00.9", severity: "mild",     specialties: ["Infectious Disease", "Dermatology"] },
  { name: "Herpes Zoster (Shingles)",              category: "Infections",               icd10: "B02.9", severity: "moderate", specialties: ["Infectious Disease", "Dermatology"] },
  { name: "HIV / AIDS",                            category: "Infections",               icd10: "B24",   severity: "severe",   specialties: ["Infectious Disease", "Immunology"] },
  { name: "Hodgkin Lymphoma",                      category: "Cancer",                   icd10: "C81.9", severity: "severe",   specialties: ["Haematology", "Oncology"] },
  { name: "Hospital-Acquired Pneumonia (HAP)",     category: "Lungs & Airways",          icd10: "J18.0", severity: "severe",   specialties: ["Pulmonology", "Infectious Disease"] },
  { name: "Huntington's Disease",                  category: "Brain, Nerves & Spinal Cord", icd10: "G10", severity: "severe",  specialties: ["Neurology", "Genetics"] },
  { name: "Hydrocephalus",                         category: "Brain, Nerves & Spinal Cord", icd10: "G91.9", severity: "severe", specialties: ["Neurosurgery", "Neurology"] },
  { name: "Hypercalcaemia",                        category: "Nutritional & Metabolic",  icd10: "E83.5", severity: "severe",   specialties: ["Endocrinology", "Nephrology"] },
  { name: "Hyperkalaemia",                         category: "Nutritional & Metabolic",  icd10: "E87.5", severity: "severe",   specialties: ["Nephrology", "Cardiology"] },
  { name: "Hypertension (Essential)",              category: "Cardiovascular",           icd10: "I10",   severity: "variable", specialties: ["Cardiology", "General Medicine"], aliases: ["High Blood Pressure"] },
  { name: "Hypertensive Crisis",                   category: "Cardiovascular",           icd10: "I16.9", severity: "severe",   specialties: ["Cardiology", "Emergency Medicine"] },
  { name: "Hyperthyroidism",                       category: "Diabetes & Endocrine",     icd10: "E05.9", severity: "moderate", specialties: ["Endocrinology"], aliases: ["Thyrotoxicosis", "Graves' Disease"] },
  { name: "Hypoglycaemia",                         category: "Diabetes & Endocrine",     icd10: "E16.0", severity: "severe",   specialties: ["Endocrinology", "Emergency Medicine"] },
  { name: "Hyponatraemia",                         category: "Nutritional & Metabolic",  icd10: "E87.1", severity: "severe",   specialties: ["Nephrology", "General Medicine"] },
  { name: "Hypothyroidism",                        category: "Diabetes & Endocrine",     icd10: "E03.9", severity: "moderate", specialties: ["Endocrinology"], aliases: ["Underactive Thyroid", "Hashimoto's Thyroiditis"] },

  // ── I ─────────────────────────────────────────────────────────────────────

  { name: "Idiopathic Pulmonary Fibrosis (IPF)",   category: "Lungs & Airways",          icd10: "J84.1", severity: "severe",   specialties: ["Pulmonology"] },
  { name: "Infective Endocarditis",                category: "Cardiovascular",           icd10: "I33.0", severity: "severe",   specialties: ["Cardiology", "Infectious Disease"] },
  { name: "Infertility (Female)",                  category: "Obstetric & Gynaecology",  icd10: "N97.9", severity: "variable", specialties: ["Gynaecology", "Reproductive Medicine"] },
  { name: "Inflammatory Bowel Disease (IBD)",      category: "Gastrointestinal",         icd10: "K51.9", severity: "severe",   specialties: ["Gastroenterology"] },
  { name: "Influenza (Flu)",                       category: "Infections",               icd10: "J11.1", severity: "variable", specialties: ["Infectious Disease", "General Medicine"] },
  { name: "Inguinal Hernia",                       category: "Gastrointestinal",         icd10: "K40.9", severity: "moderate", specialties: ["General Surgery"] },
  { name: "Insomnia",                              category: "Mental Health",            icd10: "G47.0", severity: "moderate", specialties: ["Psychiatry", "Neurology"] },
  { name: "Interstitial Nephritis",                category: "Kidney, Bladder & Urinary", icd10: "N12",  severity: "severe",   specialties: ["Nephrology"] },
  { name: "Iron Deficiency Anaemia",               category: "Blood & Lymph",            icd10: "D50.9", severity: "moderate", specialties: ["Haematology", "General Medicine"] },
  { name: "Irritable Bowel Syndrome (IBS)",        category: "Gastrointestinal",         icd10: "K58.9", severity: "moderate", specialties: ["Gastroenterology"] },
  { name: "Ischaemic Stroke",                      category: "Brain, Nerves & Spinal Cord", icd10: "I63.9", severity: "severe", specialties: ["Neurology", "Stroke Medicine"] },

  // ── J ─────────────────────────────────────────────────────────────────────

  { name: "Jaundice",                              category: "Gastrointestinal",         icd10: "R17",   severity: "variable", specialties: ["Hepatology", "General Medicine"] },

  // ── K ─────────────────────────────────────────────────────────────────────

  { name: "Kidney Cancer (Renal Cell Carcinoma)",  category: "Cancer",                   icd10: "C64",   severity: "severe",   specialties: ["Urology", "Oncology"] },
  { name: "Kidney Stones (Nephrolithiasis)",       category: "Kidney, Bladder & Urinary", icd10: "N20.0", severity: "moderate", specialties: ["Urology", "Nephrology"] },

  // ── L ─────────────────────────────────────────────────────────────────────

  { name: "Leukaemia (AML)",                       category: "Cancer",                   icd10: "C91.0", severity: "severe",   specialties: ["Haematology", "Oncology"], aliases: ["Acute Myeloid Leukaemia"] },
  { name: "Leukaemia (CML)",                       category: "Cancer",                   icd10: "C92.1", severity: "severe",   specialties: ["Haematology", "Oncology"], aliases: ["Chronic Myeloid Leukaemia"] },
  { name: "Leukaemia (ALL)",                       category: "Cancer",                   icd10: "C91.0", severity: "severe",   specialties: ["Haematology", "Oncology", "Paediatrics"], aliases: ["Acute Lymphoblastic Leukaemia"] },
  { name: "Liver Cancer (Hepatocellular)",         category: "Cancer",                   icd10: "C22.0", severity: "severe",   specialties: ["Hepatology", "Oncology"], aliases: ["HCC"] },
  { name: "Liver Failure (Acute)",                 category: "Gastrointestinal",         icd10: "K72.0", severity: "severe",   specialties: ["Hepatology", "Critical Care"] },
  { name: "Low Back Pain with Sciatica",           category: "Musculoskeletal",          icd10: "M54.4", severity: "moderate", specialties: ["Orthopaedics", "Neurology"] },
  { name: "Lung Cancer (NSCLC)",                   category: "Cancer",                   icd10: "C34.9", severity: "severe",   specialties: ["Oncology", "Pulmonology"], aliases: ["Non-Small Cell Lung Cancer"] },
  { name: "Lung Cancer (SCLC)",                    category: "Cancer",                   icd10: "C34.9", severity: "severe",   specialties: ["Oncology", "Pulmonology"], aliases: ["Small Cell Lung Cancer"] },
  { name: "Lyme Disease",                          category: "Infections",               icd10: "A69.2", severity: "variable", specialties: ["Infectious Disease"] },
  { name: "Lymphoedema",                           category: "Blood & Lymph",            icd10: "I89.0", severity: "moderate", specialties: ["Vascular Medicine", "Oncology"] },

  // ── M ─────────────────────────────────────────────────────────────────────

  { name: "Malaria",                               category: "Infections",               icd10: "B54",   severity: "severe",   specialties: ["Infectious Disease", "Tropical Medicine"] },
  { name: "Measles",                               category: "Infections",               icd10: "B05.9", severity: "moderate", specialties: ["Infectious Disease", "Paediatrics"] },
  { name: "Meningitis (Bacterial)",                category: "Infections",               icd10: "G00.9", severity: "severe",   specialties: ["Infectious Disease", "Neurology"] },
  { name: "Meningitis (Viral)",                    category: "Infections",               icd10: "A87.9", severity: "moderate", specialties: ["Infectious Disease", "Neurology"] },
  { name: "Meningococcal Disease",                 category: "Infections",               icd10: "A39.4", severity: "severe",   specialties: ["Infectious Disease"] },
  { name: "Migraine",                              category: "Brain, Nerves & Spinal Cord", icd10: "G43.9", severity: "moderate", specialties: ["Neurology"] },
  { name: "Miscarriage (Spontaneous Abortion)",    category: "Obstetric & Gynaecology",  icd10: "O03.9", severity: "moderate", specialties: ["Obstetrics", "Gynaecology"] },
  { name: "Motor Neurone Disease (MND)",           category: "Brain, Nerves & Spinal Cord", icd10: "G12.2", severity: "severe", specialties: ["Neurology"], aliases: ["ALS", "Amyotrophic Lateral Sclerosis"] },
  { name: "Multiple Myeloma",                      category: "Cancer",                   icd10: "C90.0", severity: "severe",   specialties: ["Haematology", "Oncology"] },
  { name: "Multiple Sclerosis (MS)",               category: "Brain, Nerves & Spinal Cord", icd10: "G35",   severity: "severe", specialties: ["Neurology"] },
  { name: "Mumps",                                 category: "Infections",               icd10: "B26.9", severity: "moderate", specialties: ["Infectious Disease", "Paediatrics"] },
  { name: "Myasthenia Gravis",                     category: "Brain, Nerves & Spinal Cord", icd10: "G70.0", severity: "severe", specialties: ["Neurology"] },
  { name: "Myocardial Infarction (NSTEMI)",        category: "Cardiovascular",           icd10: "I21.4", severity: "severe",   specialties: ["Cardiology"], aliases: ["Non-ST Elevation MI", "Heart Attack"] },
  { name: "Myocardial Infarction (STEMI)",         category: "Cardiovascular",           icd10: "I21.0", severity: "severe",   specialties: ["Cardiology"], aliases: ["ST-Elevation MI", "Heart Attack"] },
  { name: "Myocarditis",                           category: "Cardiovascular",           icd10: "I40.9", severity: "severe",   specialties: ["Cardiology"] },

  // ── N ─────────────────────────────────────────────────────────────────────

  { name: "Necrotising Fasciitis",                 category: "Skin, Hair & Nails",       icd10: "M72.6", severity: "severe",   specialties: ["General Surgery", "Infectious Disease"] },
  { name: "Nephrotic Syndrome",                    category: "Kidney, Bladder & Urinary", icd10: "N04.9", severity: "severe",  specialties: ["Nephrology"] },
  { name: "Non-Hodgkin Lymphoma",                  category: "Cancer",                   icd10: "C85.9", severity: "severe",   specialties: ["Haematology", "Oncology"] },
  { name: "NSTEMI / Unstable Angina",              category: "Cardiovascular",           icd10: "I21.4", severity: "severe",   specialties: ["Cardiology"] },

  // ── O ─────────────────────────────────────────────────────────────────────

  { name: "Obesity (Class I–III)",                 category: "Nutritional & Metabolic",  icd10: "E66.0", severity: "variable", specialties: ["Endocrinology", "Bariatric Surgery"] },
  { name: "Obsessive-Compulsive Disorder (OCD)",   category: "Mental Health",            icd10: "F42.9", severity: "moderate", specialties: ["Psychiatry"] },
  { name: "Oesophageal Cancer",                    category: "Cancer",                   icd10: "C15.9", severity: "severe",   specialties: ["Oncology", "GI Surgery"] },
  { name: "Osteoarthritis",                        category: "Musculoskeletal",          icd10: "M19.9", severity: "moderate", specialties: ["Rheumatology", "Orthopaedics"] },
  { name: "Osteoporosis",                          category: "Musculoskeletal",          icd10: "M81.0", severity: "moderate", specialties: ["Rheumatology", "Geriatrics"] },
  { name: "Ovarian Cancer",                        category: "Cancer",                   icd10: "C56.9", severity: "severe",   specialties: ["Gynaecology", "Oncology"] },
  { name: "Ovarian Cysts",                         category: "Obstetric & Gynaecology",  icd10: "N83.2", severity: "variable", specialties: ["Gynaecology"] },

  // ── P ─────────────────────────────────────────────────────────────────────

  { name: "Pancreatic Cancer",                     category: "Cancer",                   icd10: "C25.9", severity: "severe",   specialties: ["Oncology", "GI Surgery"] },
  { name: "Parkinson's Disease",                   category: "Brain, Nerves & Spinal Cord", icd10: "G20",   severity: "severe", specialties: ["Neurology", "Geriatrics"] },
  { name: "Pelvic Inflammatory Disease (PID)",     category: "Obstetric & Gynaecology",  icd10: "N73.9", severity: "moderate", specialties: ["Gynaecology", "Infectious Disease"] },
  { name: "Peptic Ulcer Disease",                  category: "Gastrointestinal",         icd10: "K27.9", severity: "moderate", specialties: ["Gastroenterology", "General Surgery"] },
  { name: "Peripheral Arterial Disease (PAD)",     category: "Cardiovascular",           icd10: "I73.9", severity: "severe",   specialties: ["Vascular Surgery", "Cardiology"] },
  { name: "Peripheral Neuropathy",                 category: "Brain, Nerves & Spinal Cord", icd10: "G62.9", severity: "moderate", specialties: ["Neurology"] },
  { name: "Peritonitis",                           category: "Gastrointestinal",         icd10: "K65.0", severity: "severe",   specialties: ["General Surgery"] },
  { name: "Pleural Effusion",                      category: "Lungs & Airways",          icd10: "J90",   severity: "moderate", specialties: ["Pulmonology", "Cardiology"] },
  { name: "Polycystic Kidney Disease (PKD)",       category: "Kidney, Bladder & Urinary", icd10: "Q61.3", severity: "severe",  specialties: ["Nephrology"] },
  { name: "Polycystic Ovary Syndrome (PCOS)",      category: "Obstetric & Gynaecology",  icd10: "E28.2", severity: "moderate", specialties: ["Gynaecology", "Endocrinology"] },
  { name: "Post-Operative Infection",              category: "Infections",               icd10: "T81.4", severity: "severe",   specialties: ["General Surgery", "Infectious Disease"] },
  { name: "Post-Traumatic Stress Disorder (PTSD)", category: "Mental Health",            icd10: "F43.1", severity: "severe",   specialties: ["Psychiatry"] },
  { name: "Pre-eclampsia",                         category: "Obstetric & Gynaecology",  icd10: "O14.9", severity: "severe",   specialties: ["Obstetrics"] },
  { name: "Prostate Cancer",                       category: "Cancer",                   icd10: "C61",   severity: "variable", specialties: ["Urology", "Oncology"] },
  { name: "Prostatitis (Acute Bacterial)",         category: "Kidney, Bladder & Urinary", icd10: "N41.0", severity: "moderate", specialties: ["Urology"] },
  { name: "Psoriasis",                             category: "Skin, Hair & Nails",       icd10: "L40.0", severity: "variable", specialties: ["Dermatology", "Rheumatology"] },
  { name: "Psoriatic Arthritis",                   category: "Musculoskeletal",          icd10: "M07.3", severity: "moderate", specialties: ["Rheumatology"] },
  { name: "Pulmonary Embolism (PE)",               category: "Lungs & Airways",          icd10: "I26.9", severity: "severe",   specialties: ["Pulmonology", "Cardiology", "Emergency Medicine"] },
  { name: "Pulmonary Hypertension",                category: "Cardiovascular",           icd10: "I27.0", severity: "severe",   specialties: ["Cardiology", "Pulmonology"] },

  // ── R ─────────────────────────────────────────────────────────────────────

  { name: "Renal Cell Carcinoma",                  category: "Cancer",                   icd10: "C64",   severity: "severe",   specialties: ["Urology", "Oncology"] },
  { name: "Renal Failure (Acute)",                 category: "Kidney, Bladder & Urinary", icd10: "N17.9", severity: "severe",  specialties: ["Nephrology", "Critical Care"] },
  { name: "Renal Failure (Chronic / End-Stage)",   category: "Kidney, Bladder & Urinary", icd10: "N18.6", severity: "severe",  specialties: ["Nephrology"] },
  { name: "Respiratory Failure (Type I)",          category: "Lungs & Airways",          icd10: "J96.0", severity: "severe",   specialties: ["Pulmonology", "Critical Care"] },
  { name: "Respiratory Failure (Type II)",         category: "Lungs & Airways",          icd10: "J96.0", severity: "severe",   specialties: ["Pulmonology", "Critical Care"] },
  { name: "Rheumatoid Arthritis",                  category: "Musculoskeletal",          icd10: "M05.9", severity: "moderate", specialties: ["Rheumatology"] },
  { name: "Rosacea",                               category: "Skin, Hair & Nails",       icd10: "L71.9", severity: "mild",     specialties: ["Dermatology"] },
  { name: "Rotator Cuff Tear",                     category: "Musculoskeletal",          icd10: "M75.1", severity: "moderate", specialties: ["Orthopaedics"] },

  // ── S ─────────────────────────────────────────────────────────────────────

  { name: "Scarlet Fever",                         category: "Infections",               icd10: "A38.9", severity: "moderate", specialties: ["Infectious Disease", "Paediatrics"] },
  { name: "Schizophrenia",                         category: "Mental Health",            icd10: "F20.9", severity: "severe",   specialties: ["Psychiatry"] },
  { name: "Scoliosis",                             category: "Musculoskeletal",          icd10: "M41.9", severity: "variable", specialties: ["Orthopaedics"] },
  { name: "Sepsis",                                category: "Infections",               icd10: "A41.9", severity: "severe",   specialties: ["Infectious Disease", "Critical Care", "Emergency Medicine"] },
  { name: "Septicaemia",                           category: "Infections",               icd10: "A41.9", severity: "severe",   specialties: ["Infectious Disease", "Critical Care"] },
  { name: "Sexually Transmitted Infection (STI)",  category: "Sexual & Reproductive",    icd10: "Z20.2", severity: "variable", specialties: ["Sexual Health"] },
  { name: "Sickle Cell Disease",                   category: "Blood & Lymph",            icd10: "D57.1", severity: "severe",   specialties: ["Haematology"] },
  { name: "Sinusitis (Acute)",                     category: "Ear, Nose & Throat",       icd10: "J01.9", severity: "mild",     specialties: ["ENT", "General Medicine"] },
  { name: "Skin Cancer (Basal Cell Carcinoma)",    category: "Cancer",                   icd10: "C44.9", severity: "moderate", specialties: ["Dermatology", "Oncology"], aliases: ["BCC"] },
  { name: "Skin Cancer (Melanoma)",                category: "Cancer",                   icd10: "C43.9", severity: "severe",   specialties: ["Dermatology", "Oncology"] },
  { name: "Skin Cancer (Squamous Cell Carcinoma)", category: "Cancer",                   icd10: "C44.9", severity: "moderate", specialties: ["Dermatology", "Oncology"], aliases: ["SCC"] },
  { name: "Sleep Apnoea (Obstructive)",            category: "Lungs & Airways",          icd10: "G47.3", severity: "moderate", specialties: ["Pulmonology", "ENT", "Sleep Medicine"] },
  { name: "Spinal Cord Injury",                    category: "Injuries & Trauma",        icd10: "S14.1", severity: "severe",   specialties: ["Neurosurgery", "Orthopaedics", "Rehabilitation"] },
  { name: "Spinal Stenosis",                       category: "Musculoskeletal",          icd10: "M48.0", severity: "moderate", specialties: ["Orthopaedics", "Neurosurgery"] },
  { name: "Stevens-Johnson Syndrome",              category: "Skin, Hair & Nails",       icd10: "L51.1", severity: "severe",   specialties: ["Dermatology", "Infectious Disease"] },
  { name: "Stroke (Haemorrhagic)",                 category: "Brain, Nerves & Spinal Cord", icd10: "I61.9", severity: "severe", specialties: ["Neurology", "Neurosurgery", "Stroke Medicine"] },
  { name: "Stroke (Ischaemic)",                    category: "Brain, Nerves & Spinal Cord", icd10: "I63.9", severity: "severe", specialties: ["Neurology", "Stroke Medicine"] },
  { name: "Subarachnoid Haemorrhage",              category: "Brain, Nerves & Spinal Cord", icd10: "I60.9", severity: "severe", specialties: ["Neurosurgery", "Neurology"] },
  { name: "Subdural Haematoma",                    category: "Brain, Nerves & Spinal Cord", icd10: "S06.5", severity: "severe", specialties: ["Neurosurgery"] },
  { name: "Systemic Lupus Erythematosus (SLE)",    category: "Musculoskeletal",          icd10: "M32.9", severity: "severe",   specialties: ["Rheumatology", "Immunology"] },

  // ── T ─────────────────────────────────────────────────────────────────────

  { name: "Testicular Cancer",                     category: "Cancer",                   icd10: "C62.9", severity: "severe",   specialties: ["Urology", "Oncology"] },
  { name: "Thalassaemia",                          category: "Blood & Lymph",            icd10: "D56.9", severity: "severe",   specialties: ["Haematology", "Paediatrics"] },
  { name: "Thyroid Cancer",                        category: "Cancer",                   icd10: "C73",   severity: "variable", specialties: ["Endocrinology", "ENT", "Oncology"] },
  { name: "Tonsilitis (Acute Bacterial)",          category: "Ear, Nose & Throat",       icd10: "J03.9", severity: "mild",     specialties: ["ENT", "General Medicine"] },
  { name: "Transient Ischaemic Attack (TIA)",      category: "Brain, Nerves & Spinal Cord", icd10: "G45.9", severity: "severe", specialties: ["Neurology", "Stroke Medicine"], aliases: ["Mini Stroke"] },
  { name: "Tuberculosis (Pulmonary TB)",           category: "Infections",               icd10: "A15.0", severity: "severe",   specialties: ["Pulmonology", "Infectious Disease"] },
  { name: "Tuberculosis (Extra-Pulmonary)",        category: "Infections",               icd10: "A19.9", severity: "severe",   specialties: ["Infectious Disease"] },
  { name: "Typhoid Fever",                         category: "Infections",               icd10: "A01.0", severity: "moderate", specialties: ["Infectious Disease", "Tropical Medicine"] },

  // ── U ─────────────────────────────────────────────────────────────────────

  { name: "Ulcerative Colitis",                    category: "Gastrointestinal",         icd10: "K51.9", severity: "severe",   specialties: ["Gastroenterology"] },
  { name: "Urinary Incontinence",                  category: "Kidney, Bladder & Urinary", icd10: "R32",   severity: "moderate", specialties: ["Urology", "Gynaecology"] },
  { name: "Urinary Tract Infection (UTI)",         category: "Infections",               icd10: "N39.0", severity: "mild",     specialties: ["Urology", "General Medicine", "Nephrology"] },
  { name: "Uterine Fibroids",                      category: "Obstetric & Gynaecology",  icd10: "D25.9", severity: "moderate", specialties: ["Gynaecology"] },
  { name: "Uterine / Womb Cancer",                 category: "Cancer",                   icd10: "C54.9", severity: "severe",   specialties: ["Gynaecology", "Oncology"] },

  // ── V ─────────────────────────────────────────────────────────────────────

  { name: "Varicose Veins",                        category: "Cardiovascular",           icd10: "I83.9", severity: "mild",     specialties: ["Vascular Surgery"] },
  { name: "Venous Thromboembolism (VTE)",          category: "Cardiovascular",           icd10: "I82.9", severity: "severe",   specialties: ["Vascular Medicine", "Haematology"] },
  { name: "Viral Gastroenteritis",                 category: "Infections",               icd10: "A08.4", severity: "mild",     specialties: ["Infectious Disease", "General Medicine"] },

  // ── W ─────────────────────────────────────────────────────────────────────

  { name: "Whooping Cough (Pertussis)",            category: "Infections",               icd10: "A37.9", severity: "moderate", specialties: ["Infectious Disease", "Paediatrics"] },
  { name: "Wolff-Parkinson-White Syndrome",        category: "Cardiovascular",           icd10: "I45.6", severity: "moderate", specialties: ["Cardiology"] },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** All unique category names */
export const DISEASE_CATEGORIES: DiseaseCategory[] = [
  ...new Set(DISEASES.map(d => d.category)),
].sort() as DiseaseCategory[];

/** Fuzzy search — matches name, aliases, ICD-10 code, or category */
export function searchDiseases(query: string, limit = 20): Disease[] {
  if (!query.trim()) return [];
  const q = query.toLowerCase();
  return DISEASES
    .filter(d =>
      d.name.toLowerCase().includes(q) ||
      d.icd10?.toLowerCase().includes(q) ||
      d.aliases?.some(a => a.toLowerCase().includes(q)) ||
      d.category.toLowerCase().includes(q)
    )
    .slice(0, limit);
}

/** Get all diseases for a given category */
export function getDiseasesByCategory(category: DiseaseCategory): Disease[] {
  return DISEASES.filter(d => d.category === category);
}

/** Get all disease names as flat string array — for simple dropdowns */
export const DISEASE_NAMES: string[] = DISEASES.map(d => d.name);
