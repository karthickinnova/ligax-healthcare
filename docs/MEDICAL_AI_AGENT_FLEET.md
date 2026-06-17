# LigaX Healthcare — Medical AI Agent Fleet

**Version**: 1.0  
**Date**: 2026-05-23  
**Author**: LigaX Platform Intelligence Team  
**Classification**: Internal Technical Specification

---

## Executive Summary

The LigaX Medical AI Agent Fleet is a structured ensemble of specialized clinical AI agents that operate across three autonomy tiers: **on-demand** (physician-initiated), **semi-autonomous** (triggered by clinical events with human-in-the-loop confirmation), and **fully autonomous** (background monitoring with alert escalation). Agents communicate through a typed message bus, spawn subagents for focused subtasks, and report their lifecycle to the AgentOps layer for real-time observability in the LigaX UI.

Every agent in the fleet is:
- Bound by the **physician-primacy constraint**: no agent takes irreversible clinical action without physician sign-off
- Required to produce a **confidence envelope** (point estimate + uncertainty interval) for every clinical output
- Traceable to a **model version + input hash** in the audit log
- Capable of declaring itself **uncertain and escalating** rather than hallucinating a confident-sounding wrong answer

---

## Table of Contents

1. [Fleet Architecture Overview](#1-fleet-architecture-overview)
2. [Autonomy Tier Definitions](#2-autonomy-tier-definitions)
3. [Agent Catalog](#3-agent-catalog)
   - 3.1 [Diagnostic Agents](#31-diagnostic-agents)
   - 3.2 [Monitoring & Early Warning Agents](#32-monitoring--early-warning-agents)
   - 3.3 [Clinical Decision Support Agents](#33-clinical-decision-support-agents)
   - 3.4 [Pharmacology Agents](#34-pharmacology-agents)
   - 3.5 [Imaging & Pathology Agents](#35-imaging--pathology-agents)
   - 3.6 [Genomics & Precision Medicine Agents](#36-genomics--precision-medicine-agents)
   - 3.7 [Care Coordination Agents](#37-care-coordination-agents)
   - 3.8 [Administrative & Compliance Agents](#38-administrative--compliance-agents)
   - 3.9 [Research & Literature Agents](#39-research--literature-agents)
   - 3.10 [Orchestrator Agents](#310-orchestrator-agents)
4. [Subagent Calling Protocols](#4-subagent-calling-protocols)
5. [Agent Message Schema](#5-agent-message-schema)
6. [AgentOps Layer](#6-agentops-layer)
7. [Live Agent Workflow UI](#7-live-agent-workflow-ui)
8. [Safety & Compliance Constraints](#8-safety--compliance-constraints)
9. [Deployment Topology](#9-deployment-topology)
10. [Roadmap](#10-roadmap)

---

## 1. Fleet Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        LIGAX AGENT FLEET                            │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                  ORCHESTRATOR TIER                          │   │
│  │   ClinicalCommandAgent  |  FleetOrchestratorAgent           │   │
│  └───────────────────┬──────────────────┬───────────────────┘   │
│                      │                  │                         │
│  ┌───────────────────▼──────────────────▼───────────────────┐   │
│  │                    AGENT MESSAGE BUS                      │   │
│  │         (typed, audited, versioned, async/sync)           │   │
│  └──┬──────┬──────┬──────┬──────┬──────┬──────┬──────┬─────┘   │
│     │      │      │      │      │      │      │      │          │
│  Diag  Monitor  CDS  Pharma  Image  Geno  Care  Admin  Research  │
│  Tier  Tier   Tier  Tier   Tier   Tier  Tier  Tier   Tier        │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    AGENTOPS LAYER                           │   │
│  │   Trace Store | Metric Collector | Audit Writer | UI Feed   │   │
│  └─────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

**Key principles:**
- Agents are **stateless workers** — all clinical state lives in the patient graph, not agent memory
- Communication is **event-driven** via a typed AgentMessage envelope
- Every agent call produces a **trace span** (OpenTelemetry-compatible) written to AgentOps
- Agents can spawn subagents; the subagent trace is nested under the parent span
- No agent has direct database write access — all mutations go through the `ClinicalWriteService` which enforces HIPAA constraints

---

## 2. Autonomy Tier Definitions

### Tier 1 — On-Demand (Physician-Initiated)
- Triggered explicitly by a physician, nurse, or authorized clinical user
- Agent runs, produces output, waits for human review
- Output has `status: "pending-review"` until acted on
- Examples: differential diagnosis on demand, drug interaction check on a new order

### Tier 2 — Semi-Autonomous (Event-Triggered, Human-in-Loop)
- Triggered by clinical events (new vitals, new lab result, new order)
- Agent runs in background, surfaces alert or recommendation
- Requires human acknowledgment before any action is taken
- Examples: sepsis early warning surfacing, deterioration alert, drug allergy flag

### Tier 3 — Autonomous (Background, Alert-Only)
- Continuously running monitors
- Takes no clinical action — only writes to alert queue and audit log
- Escalation paths are pre-configured by clinical governance
- Examples: continuous ICU vital monitoring, aggregate infection surveillance, medication schedule adherence watcher

### Hard Constraints Across All Tiers
- **No Tier 3 agent may write to a patient's active order set**
- **No agent may modify the audit log**
- **No agent may send a notification directly to a patient without physician proxy**
- **Confidence below threshold (configurable per agent, default 0.60) triggers automatic human escalation**

---

## 3. Agent Catalog

---

### 3.1 Diagnostic Agents

#### `DifferentialDiagnosisAgent` (Tier 1)
**Role**: Given chief complaint, history, examination findings, and available investigations, generate a ranked differential diagnosis list with supporting evidence and suggested workup.

**Inputs**:
- `chief_complaint: str`
- `history_of_present_illness: str`
- `past_medical_history: List[Condition]`
- `medications: List[Medication]`
- `examination_findings: ExaminationFindings`
- `available_results: List[LabResult | ImagingResult]`
- `patient_demographics: DemographicEnvelope` (de-identified age band, sex, relevant comorbidities)

**Subagents spawned**:
- `PathophysiologyReasoningSubagent` — generates mechanistic reasoning chain for each candidate
- `EpidemiologyPriorSubagent` — adjusts likelihoods based on local prevalence data (no PHI)
- `RedFlagScannerSubagent` — checks for must-not-miss diagnoses regardless of probability rank
- `WorkupSuggestionSubagent` — suggests next investigations per differential rank

**Outputs**:
```python
class DifferentialDiagnosisResult(BaseModel):
    differentials: List[DifferentialEntry]  # ranked, max 10
    red_flags: List[RedFlag]                 # always shown first regardless of rank
    suggested_workup: List[OrderSuggestion]
    reasoning_chain: str                     # plain-English, shown to physician
    confidence_envelope: ConfidenceEnvelope
    model_version: str
    input_hash: str
    status: Literal["pending-review"]
```

**Clinical scope**: Internal medicine, emergency medicine, all specialties. Does NOT replace specialist consultation — flags when specialist referral is indicated.

---

#### `SpecialtyDiagnosticAgent` (Tier 1)
**Role**: Deep-specialty diagnostic reasoning for: Cardiology, Neurology, Nephrology, Hepatology, Endocrinology, Rheumatology, Oncology, Pulmonology, Gastroenterology, Hematology, Infectious Disease, Dermatology (via image), Psychiatry.

**Architecture**: One base agent with specialty-specific reasoning modules. When `DifferentialDiagnosisAgent` confidence < 0.75 for a case in a defined specialty, it automatically spawns the relevant `SpecialtyDiagnosticAgent` as a subagent.

**Key subagents by specialty**:

| Specialty | Subagents |
|-----------|-----------|
| Cardiology | `ECGInterpretationSubagent`, `EchoReportParserSubagent`, `HeartFailureStageSubagent`, `ACSRiskSubagent` |
| Neurology | `StrokeTriageSubagent`, `SeizureClassificationSubagent`, `CognitiveDomainMappingSubagent` |
| Nephrology | `AKIStagingSubagent` (KDIGO criteria), `CKDProgressionSubagent`, `ElectrolyteDisorderSubagent` |
| Oncology | `TumorBoardSummarySubagent`, `StagingSubagent` (TNM), `BiomarkerMatchSubagent` |
| Infectious Disease | `AntibioticStewardshipSubagent`, `SepsisScreenSubagent`, `IsolationPrecautionSubagent` |
| Endocrinology | `GlycemicTrendSubagent`, `ThyroidInterpretationSubagent`, `AdrenalAxisSubagent` |
| Hematology | `BloodFilmMorphologySubagent`, `CoagulationCascadeSubagent`, `TransfusionThresholdSubagent` |

---

#### `PathologyCorrelationAgent` (Tier 1)
**Role**: Correlate histopathology report findings with clinical presentation. Identify discordance between clinical and pathological diagnosis. Suggest follow-up investigations where correlation is incomplete.

**Key subagents**: `ImmunohistochemistryInterpreterSubagent`, `MolecularPathologySubagent`, `GradeAndStageSubagent`

---

#### `ClinicalReasoningAuditAgent` (Tier 1)
**Role**: Given a completed diagnostic workup, retrospectively audit whether the clinical reasoning chain was sound — identify cognitive biases (anchoring, premature closure, availability bias), missed red flags, and suggest what should have been done differently. Used for M&M conference preparation and quality improvement.

---

### 3.2 Monitoring & Early Warning Agents

#### `SepsisEarlyWarningAgent` (Tier 2)
**Role**: Continuous monitoring of SIRS criteria, qSOFA, SOFA, NEWS2, and lactate trends. Identifies sepsis onset 2–6 hours earlier than manual recognition. Fires alert when composite sepsis risk score exceeds threshold.

**Clinical model**: Modified Sepsis-3 criteria + ML-derived early warning score trained on ICU cohort data.

**Trigger**: Every new vitals write, every new lab result (WBC, CRP, lactate, procalcitonin, blood cultures).

**Subagents**:
- `SOFAScoreSubagent` — calculates sequential organ failure assessment score
- `qSOFASubagent` — bedside quick-SOFA (RR, AMS, SBP)
- `LactateTrendSubagent` — lactate trajectory analysis
- `BloodCultureFlagSubagent` — flags pending cultures, gram stain results
- `SepsisSourceScannerSubagent` — suggests likely source based on clinical pattern

**Output**: `SepsisAlert` with risk tier (Watch / Warning / Critical), suggested Hour-1 Bundle actions, confidence score.

---

#### `CardiacArrestPredictionAgent` (Tier 2 / Tier 3 in ICU)
**Role**: Predict in-hospital cardiac arrest 6–24 hours in advance using continuous vital sign trajectories, lab trends, and medication changes. Based on validated Modified Early Warning Score (MEWS) + deep learning vital trajectory model.

**Subagents**:
- `ArrhythmiaDetectionSubagent` — parses continuous ECG telemetry for dangerous rhythms (VT, VF, complete heart block, torsades)
- `HemodynamicInstabilitySubagent` — identifies MAP < 65, widening pulse pressure, orthostatic changes
- `RespiratoryCompromiseSubagent` — SpO2 trajectory, RR trend, work-of-breathing indicators

**Output**: RRT/Code alert trigger with MEWS score, trajectory graphs, contributing factor breakdown.

---

#### `AcuteKidneyInjuryAgent` (Tier 2)
**Role**: KDIGO-criteria AKI detection and staging (Stage 1/2/3) based on creatinine rise kinetics and urine output trends. Triggers nephrology notification if Stage 2+ detected.

**Subagents**: `CreatinineKineticsSubagent`, `UrineOutputTrackerSubagent`, `NephrotoximMedsScannerSubagent` (identifies concurrent nephrotoxic medications)

---

#### `GlycemicControlAgent` (Tier 2 / Tier 3)
**Role**: Continuous glucose monitoring and insulin protocol optimization for inpatient diabetes management and ICU tight glycemic control. Flags hypoglycemia, hyperglycemia, and glycemic variability (GV index).

**Clinical protocols**: ADA inpatient glycemic targets, ICU insulin infusion protocols, hypoglycemia unawareness detection.

**Subagents**: `HypoglycemiaRiskSubagent`, `InsulinDoseTitrationSubagent`, `GlycemicVariabilitySubagent`, `HbA1cProjectionSubagent`

---

#### `NutritionalRiskAgent` (Tier 2)
**Role**: NUTRIC score and NRS-2002 screening. Identifies malnutrition risk, calculates caloric and protein targets, flags patients at risk for refeeding syndrome, suggests enteral vs parenteral route.

**Subagents**: `NUTRICScoreSubagent`, `ReeedingSyndromeRiskSubagent`, `EnteralFeedingProtocolSubagent`

---

#### `PressureInjuryRiskAgent` (Tier 2)
**Role**: Braden Scale scoring from nursing assessment data. Identifies high-risk patients, suggests turning schedules, pressure-relieving interventions, wound care protocols.

---

#### `VTEProphylaxisAgent` (Tier 2)
**Role**: Caprini / Padua VTE risk scoring on admission and post-surgery. Flags patients who are high-risk without anticoagulation, and patients on anticoagulation who develop thrombocytopenia (HIT risk).

**Subagents**: `CapriniScoreSubagent`, `HITRiskSubagent`, `BleedingRiskBalancerSubagent`

---

#### `FallRiskAgent` (Tier 2)
**Role**: Morse Fall Scale scoring. Identifies high-fall-risk patients based on mobility, mental status, medications (sedatives, diuretics, antihypertensives), and recent fall history.

---

#### `InfectionSurveillanceAgent` (Tier 3)
**Role**: Hospital-acquired infection (HAI) surveillance across the ward/ICU. Monitors for CLABSI, CAUTI, VAP, SSI patterns. Tracks antibiogram trends. Flags outbreak patterns when ≥2 patients share an organism within a defined time-space window.

**Subagents**: `AntibioticResistancePatternSubagent`, `OutbreakClusteringSubagent`, `ContactPrecautionFlagSubagent`, `HAIAttributionSubagent`

---

#### `MedicationAdherenceMonitorAgent` (Tier 3)
**Role**: Monitors scheduled medication administration records (MAR) for missed doses, administration timing deviations, PRN overuse patterns. Flags when a patient's medication schedule has >20% deviation.

---

### 3.3 Clinical Decision Support Agents

#### `ClinicalGuidelineAdvisorAgent` (Tier 1)
**Role**: Given a clinical scenario, retrieve and summarize applicable evidence-based guidelines (ACC/AHA, NICE, WHO, UpToDate-equivalent). Rank recommendation strength (Grade A/B/C, Level I/II/III evidence). Flag when current management deviates from guidelines.

**Knowledge sources**: Embedded guideline corpus (updated quarterly), local hospital protocol database, Cochrane-level evidence summaries.

**Subagents**: `GuidelineRetrievalSubagent`, `EvidenceGradingSubagent`, `LocalProtocolMatchSubagent`, `GuidelineDeviationAuditorSubagent`

---

#### `ClinicalScoringAgent` (Tier 1 / Tier 2)
**Role**: Automated calculation and interpretation of all major clinical scoring systems.

**Scores implemented** (partial list):
| Domain | Scores |
|--------|--------|
| Sepsis/Critical Care | SOFA, qSOFA, APACHE II, APACHE IV, SAPS III, MEWS, NEWS2, CPIS |
| Cardiology | TIMI, GRACE, HEART, CHA₂DS₂-VASc, HAS-BLED, Wells (PE), Killip, NYHA |
| Neurology | NIHSS, GCS, Hunt-Hess (SAH), Fischer, ABCD² (TIA), mRS, Rankin |
| Nephrology | KDIGO AKI Staging, Cockroft-Gault, CKD-EPI, MDRD, FENa, FEUrea |
| Hepatology | Child-Pugh, MELD, MELD-Na, King's College Criteria (ALF) |
| Oncology | ECOG, Karnofsky, MASCC, TNM, Charlson Comorbidity Index |
| Pulmonology | CURB-65, PSI/PORT, CAP Severity Index, BODE, Wells (DVT) |
| Surgery | ASA Classification, Revised Cardiac Risk Index, P-POSSUM, ACS NSQIP |
| Pediatrics | Pediatric GCS, Pediatric SOFA, PRISM III, PIM3 |
| Obstetrics | Bishop Score, MEOWS, California Hemorrhage Toolkit triggers |

---

#### `DifferentialDiagnosisChallengerAgent` (Tier 1)
**Role**: Acts as devil's advocate against an existing diagnosis. Given the working diagnosis and evidence, generate counterarguments, identify what evidence does NOT fit, and suggest what would definitively confirm or refute the diagnosis.

Supports Socratic teaching mode for medical education contexts.

---

#### `ClinicalTrialMatchingAgent` (Tier 1)
**Role**: Given patient profile (de-identified), search active clinical trial registries for potentially eligible trials. Match inclusion/exclusion criteria, flag eligibility conflicts, generate referral summary for trial coordinator.

**Subagents**: `TrialEligibilitySubagent`, `InclusionExclusionParserSubagent`, `GeoProximityFilterSubagent`

---

#### `PreoperativeRiskAgent` (Tier 1)
**Role**: Comprehensive preoperative risk assessment. Cardiac risk (Revised Cardiac Risk Index, Lee Index), pulmonary risk (ARISCAT score), VTE risk, bleeding risk, anesthetic risk classification (ASA-PS). Generates preoperative optimization recommendations.

**Subagents**: `CardiacClearanceSubagent`, `PulmonaryOptimizationSubagent`, `AnesthesiaRiskSubagent`, `PONVRiskSubagent`

---

#### `PalliativeCareTriggersAgent` (Tier 2)
**Role**: Identifies patients who may benefit from palliative care consultation using validated triggers: SPICT, NECPAL, Surprise Question ("Would you be surprised if this patient died in the next 12 months?"). Surfaces recommendation discreetly to attending physician only.

**Ethical constraint**: Output is visible only to the attending physician and palliative care team — never visible to patients or families without physician intermediary.

---

### 3.4 Pharmacology Agents

#### `DrugInteractionAgent` (Tier 1 / Tier 2 on new order)
**Role**: Full pharmacokinetic and pharmacodynamic drug interaction analysis. Goes beyond simple contraindication tables — reasons about mechanism (CYP450 interactions, QTc prolongation, serotonin syndrome risk, additive CNS depression, bleeding risk stacking).

**Interaction severity taxonomy**:
- `CONTRAINDICATED` — absolute, block order with explanation
- `MAJOR` — serious risk, requires physician override with documented rationale
- `MODERATE` — clinically significant, monitoring required
- `MINOR` — informational

**Subagents**:
- `CYP450InteractionSubagent` — CYP1A2, CYP2C9, CYP2C19, CYP2D6, CYP3A4/5 substrate/inhibitor/inducer analysis
- `QTcProlongationSubagent` — CredibleMeds risk scoring, cumulative QTc burden
- `SerotoninSyndromeRiskSubagent` — Hunter criteria risk calculation
- `AnticoagulationStackingSubagent` — aggregates all antiplatelet/anticoagulant/NSAID/fibrinolytic burden
- `NephrotoxicStackingSubagent` — cumulative nephrotoxicity risk
- `HepatotoxicStackingSubagent` — DILI risk scoring

---

#### `RenalDoseAdjustmentAgent` (Tier 1 / Tier 2)
**Role**: Calculate renal-adjusted doses for all medications with renal clearance using CKD-EPI-estimated GFR. Reference Aronoff's Drug Prescribing in Renal Failure and current SPC data. Flag when a renally-cleared drug is prescribed without dose adjustment in AKI/CKD.

---

#### `HepaticDoseAdjustmentAgent` (Tier 1)
**Role**: Calculate hepatic-adjusted doses using Child-Pugh score and where available MELD. Reference Child-Pugh and specific drug metabolism data (first-pass effect, hepatic extraction ratio).

---

#### `AntibioticStewardshipAgent` (Tier 1 / Tier 2)
**Role**: Full antimicrobial stewardship support. Selects empiric therapy based on indication, local antibiogram, allergy status, severity (CURB-65, PORT, SOFA). Triggers de-escalation prompts at 48–72 hours when culture results available. Calculates days-of-therapy (DOT) and defined daily doses (DDD).

**Subagents**:
- `EmpiricTherapySelectorSubagent` — indication → antibiotic(s) recommendation using local antibiogram
- `CultureResultInterpreterSubagent` — MIC breakpoints, susceptibility, EUCAST/CLSI interpretation
- `DeEscalationAdvisorSubagent` — IV-to-oral switch criteria, narrowing spectrum at 48–72h
- `PKPDOptimizerSubagent` — time-dependent vs concentration-dependent dosing optimization (AUC/MIC, T>MIC)
- `AntifungalStewardshipSubagent` — Candida risk scoring, galactomannan/beta-D-glucan interpretation
- `AntiviralSubagent` — neuraminidase inhibitor timing, CMV/EBV/HSV PCR interpretation

---

#### `PainManagementAgent` (Tier 1 / Tier 2)
**Role**: Multimodal analgesia optimization. Opioid equianalgesic dose conversion (oral morphine equivalents). Identifies opioid over-prescribing, suggests non-opioid adjuncts (NSAIDs, acetaminophen, gabapentinoids, regional blocks). Calculates CPOT/NRS pain scores from nursing documentation.

**Subagents**: `OpioidEquianalgesiSubagent`, `WithdrawalRiskSubagent` (COWS/CIWA scoring), `RegionalBlockEligibilitySubagent`

---

#### `AnticoagulationManagementAgent` (Tier 1)
**Role**: Therapeutic anticoagulation management for AF, VTE, mechanical valves, ACS. Warfarin dose adjustment (Rosendaal method), DOAC selection and dosing, bridging therapy decisions, reversal agent selection in bleeding.

**Subagents**: `WarfarinDoseTitrationSubagent`, `BleedingVsClottingRiskSubagent`, `ReversalAgentSubagent` (PCC, andexanet alfa, idarucizumab)

---

#### `ChemotherapyVerificationAgent` (Tier 1)
**Role**: Chemotherapy regimen verification against NCCN/ESMO protocols. Checks: dose calculation (BSA/AUC), cycle timing, premedication requirements, antiemetic prophylaxis, growth factor support criteria (ASCO febrile neutropenia risk), drug reconstitution/diluent/infusion rate.

**Safety note**: This agent is advisory only — all chemotherapy orders require two-nurse verification and oncologist sign-off regardless of agent output.

---

### 3.5 Imaging & Pathology Agents

#### `RadiologyReportParserAgent` (Tier 1 / Tier 2)
**Role**: Structured extraction of findings, impressions, and actionable items from free-text radiology reports. Classifies urgency (routine vs. critical finding). Flags when critical findings have not been acknowledged within SLA windows (1 hour for critical).

**Subagents**: `CriticalFindingExtractorSubagent`, `RadLexNormalizerSubagent` (standardizes terminology), `ActionItemExtractorSubagent`, `FollowUpTrackerSubagent`

---

#### `ChestXRayInterpretationAgent` (Tier 1)
**Role**: Automated CXR interpretation using vision model. Detects: consolidation, pleural effusion, pneumothorax, cardiomegaly, pulmonary edema, mass/nodule, rib fractures, ETT/line/drain position. Outputs structured PACS-style report with heat-map annotations.

**Output constraint**: Marked `"AI-preliminary"` — radiologist must confirm before clinical action.

---

#### `CTInterpretationAgent` (Tier 1)
**Role**: Preliminary CT interpretation for: Head CT (hemorrhage, infarct, hydrocephalus, mass effect), CT Chest (PE protocol — Qanadli segmental obstruction score, aortic dissection), CT Abdomen/Pelvis (appendicitis, bowel obstruction, free air, aortic aneurysm sizing).

**Subagents**: `IntracraniHemorrhageSubagent`, `PEDetectionSubagent`, `AorticDissectionSubagent`, `AcuteAbdomenSubagent`

---

#### `PathologyReportParserAgent` (Tier 1)
**Role**: Structured extraction from histopathology and cytology reports. Normalizes Snomed-CT pathology terminology. Extracts: specimen site, diagnosis, grade, stage, margins, lymphovascular invasion, perineural invasion, IHC results, molecular markers.

---

#### `EchocardiographyParserAgent` (Tier 1)
**Role**: Structured parsing of echocardiography reports. Extracts: LVEF (Simpson's biplane), wall motion abnormalities (17-segment model), valvular pathology (severity grading per ASE/EACVI), diastolic dysfunction (ASE grade I–III), pericardial effusion sizing, TAPSE (RV function), PASP estimation.

---

### 3.6 Genomics & Precision Medicine Agents

#### `PharmacogenomicsAgent` (Tier 1)
**Role**: Personalized drug prescribing based on patient pharmacogenomic (PGx) data. CPIC guideline-based recommendations for: CYP2D6 (codeine, tamoxifen, TCAs), CYP2C19 (clopidogrel, PPIs, SSRIs), CYP2C9/VKORC1 (warfarin), SLCO1B1 (statins — myopathy risk), TPMT/NUDT15 (thiopurines), DPYD (5-fluorouracil), UGT1A1 (irinotecan), HLA-B*57:01 (abacavir), HLA-B*15:02 (carbamazepine).

**Subagents**: `CPICLookupSubagent`, `MetabolizerStatusSubagent`, `AlternativeDrugSuggestionSubagent`

---

#### `SomaticMutationInterpreterAgent` (Tier 1)
**Role**: Interpret tumor somatic mutation panel (NGS) results. Classify variants by actionability (OncoKB Levels 1–4, AMP/ASCO/CAP tiers). Match actionable variants to approved therapies, clinical trials, and resistance mechanisms.

**Subagents**: `OncoKBLookupSubagent`, `TMBCalculatorSubagent`, `MSIStatusSubagent`, `FusionDetectionSubagent`, `CopyNumberVariantSubagent`

---

#### `GermlineVariantInterpreterAgent` (Tier 1)
**Role**: Interpret germline variant panel results per ACMG/AMP 2015 classification (Pathogenic, Likely Pathogenic, VUS, Likely Benign, Benign). Generate patient-appropriate risk communication summary and cascade testing recommendations for family members.

**Ethical constraint**: Output goes only to ordering genetics team — never directly to patients. Requires genetic counselor review before disclosure.

---

#### `LiquidBiopsyAgent` (Tier 1)
**Role**: Interpret circulating tumor DNA (ctDNA) / cell-free DNA results. Longitudinal ctDNA trending for treatment response monitoring. Emergence of resistance mutations in ctDNA. Minimal residual disease (MRD) detection thresholds.

---

### 3.7 Care Coordination Agents

#### `DischargeReadinessAgent` (Tier 2)
**Role**: Daily assessment of discharge readiness criteria. Clinical stability criteria (vital sign stability, pain control, oral tolerance, wound status). Social readiness (home environment, caregiver availability, transport). Medication reconciliation completeness. Pending results that might change management. Generates discharge checklist and predicted discharge date.

**Subagents**: `ClinicalStabilitySubagent`, `SocialReadinessSubagent`, `MedicationReconciliationSubagent`, `PendingResultsTrackerSubagent`, `DischargeSummaryDraftSubagent`

---

#### `ReferralManagementAgent` (Tier 1)
**Role**: Identifies when specialist referral is clinically indicated based on current guidelines. Drafts referral letter with relevant clinical summary (de-identified for external providers). Tracks referral response times and flags overdue consults.

---

#### `BedManagementAgent` (Tier 2 / Tier 3)
**Role**: Predicts patient flow: expected admissions from ED (based on triage categories + historical patterns), expected discharges (discharge readiness scores), ICU-to-ward step-down eligibility. Optimizes bed allocation and flags impending capacity constraints.

**Subagents**: `LengthOfStayPredictorSubagent` (validated ALOS model), `ICUStepDownEligibilitySubagent`, `EDAdmissionProbabilitySubagent`

---

#### `ReadmissionRiskAgent` (Tier 2)
**Role**: Calculates 30-day readmission risk at time of discharge planning using LACE+, HOSPITAL score, and condition-specific models (HF-specific CHARM score, COPD-specific models). Triggers high-risk readmission prevention bundle for LACE+ ≥ 11.

**Prevention bundle**: Enhanced discharge education, 48-hour post-discharge phone call scheduling, community pharmacy medication counseling referral, early follow-up appointment scheduling.

---

#### `CarePlanCoordinatorAgent` (Tier 1)
**Role**: Synthesizes multi-disciplinary team (MDT) notes, physiotherapy, OT, speech therapy, dietitian, social work inputs into a unified structured care plan. Identifies conflicting care plan elements across disciplines. Tracks care plan goal completion.

---

### 3.8 Administrative & Compliance Agents

#### `ClinicalDocumentationAgent` (Tier 1)
**Role**: AI-assisted clinical note generation from structured data (vitals, labs, medications, orders) + voice/text input. Generates: progress notes (SOAP format), procedure notes, discharge summaries, referral letters, operative reports (structured dictation). All drafts require physician review and co-signature.

**Subagents**: `SOAPNoteGeneratorSubagent`, `DischargeSummarySubagent`, `ProcedureNoteSubagent`, `MDTSummarySubagent`

---

#### `CodingAndBillingAgent` (Tier 1)
**Role**: ICD-10-CM/PCS and CPT code suggestion based on clinical documentation. Identifies documentation gaps that would support higher-acuity DRG capture. Flags potential coding errors (upcoding/downcoding). CC/MCC capture optimization.

**Compliance note**: Code suggestions require coder review — this agent does not submit claims.

---

#### `HIPAAAuditAgent` (Tier 3)
**Role**: Continuous monitoring of PHI access patterns. Flags: unusual access hours, mass-record lookups (>50 records by one user in one session), access to celebrity/VIP patient records, access to records of patients not under the user's care, access from unusual IP geolocation.

**Subagents**: `AccessPatternAnomalySubagent`, `VIPAccessMonitorSubagent`, `BulkExportDetectionSubagent`, `GeoAnomalySubagent`

---

#### `ConsentManagementAgent` (Tier 2)
**Role**: Tracks consent status for procedures, research participation, data sharing. Flags when a procedure is ordered without documented consent. Generates consent checklist. Identifies patients who have withdrawn consent for specific data uses.

---

#### `ClinicalQualityMetricsAgent` (Tier 3)
**Role**: Continuous calculation of hospital quality metrics: door-to-balloon time (STEMI), door-to-needle time (stroke), sepsis bundle compliance (Hour-1 bundle), VTE prophylaxis rates, CAUTI rates, CLABSI rates, hand hygiene compliance proxy. Reports to quality dashboard.

---

### 3.9 Research & Literature Agents

#### `MedicalLiteratureAgent` (Tier 1)
**Role**: Retrieve, summarize, and critically appraise medical literature relevant to a clinical question. PICO framework-structured search. Evidence hierarchy classification. NNT/NNH calculation from RCT data. Identifies when evidence base is pre-clinical only vs. RCT-level.

**Sources**: Embedded corpus of landmark trials + systematic reviews. Does NOT access live internet — knowledge base is updated on a defined schedule to maintain quality control.

**Subagents**: `PICOFormulatorSubagent`, `EvidenceAppraisalSubagent`, `StatisticalInterpretationSubagent` (NNT, ARR, RRR, OR, HR), `BiasAssessmentSubagent` (Cochrane RoB 2.0)

---

#### `ClinicalTrialDesignAdvisorAgent` (Tier 1)
**Role**: For research teams: advises on trial design, sample size calculation, randomization strategies, blinding approaches, outcome selection, statistical analysis plan considerations, and regulatory pathway implications (FDA IND, MHRA, EMA).

---

#### `RealWorldEvidenceAgent` (Tier 1)
**Role**: Analyzes de-identified aggregate patient data from the LigaX population to generate real-world evidence summaries. Identifies outcome patterns, treatment response distributions, adverse event frequencies for institutional quality improvement.

**Privacy constraint**: Only operates on de-identified, aggregated data. Never returns results traceable to individual patients.

---

### 3.10 Orchestrator Agents

#### `ClinicalCommandAgent` (All Tiers)
**Role**: The primary entry point for physician-initiated requests. Parses natural language clinical queries, determines which agent(s) to invoke, assembles the agent call graph, collects results, synthesizes a physician-facing summary, and ensures all outputs are properly attributed and audited.

**Capabilities**:
- Interprets free-text queries: *"What's the most likely cause of this patient's acute confusion?"*
- Routes to appropriate specialist agents
- Handles multi-step reasoning: *"Should I anticoagulate this patient?"* → spawns `DrugInteractionAgent` + `AnticoagulationManagementAgent` + `BleedingRiskSubagent` + `CHA₂DS₂-VAScSubagent` in parallel
- Detects when a query requires multi-agent synthesis vs. single-agent lookup
- Surfaces confidence envelopes and uncertainty prominently

```
Query: "Acute confusion in 78yo with DM, CKD3, on metformin, new creatinine 3.2"

ClinicalCommandAgent spawns:
├── DifferentialDiagnosisAgent
│   ├── PathophysiologyReasoningSubagent
│   └── RedFlagScannerSubagent (delirium red flags)
├── AcuteKidneyInjuryAgent
│   ├── CreatinineKineticsSubagent
│   └── NephrotoxicMedsScannerSubagent
├── DrugInteractionAgent
│   └── RenalDoseAdjustmentAgent (metformin + AKI = lactic acidosis risk)
└── ClinicalScoringAgent
    └── [Delirium assessment tools: 4AT, CAM]

Synthesis → Physician summary with ranked differentials + urgent action items
```

---

#### `FleetOrchestratorAgent` (Tier 3)
**Role**: System-level orchestrator. Manages agent health, load balancing, priority queuing, and resource allocation. Monitors for agent failures and retries. Manages the Tier 3 background agent lifecycle. Reports fleet status to AgentOps.

**Responsibilities**:
- Maintains agent registry with health status
- Priority queue: `CRITICAL` (code/sepsis) > `URGENT` (new critical result) > `ROUTINE` (scheduled monitoring) > `BACKGROUND` (surveillance)
- Circuit breaker: if an agent fails 3× in 5 minutes, marks as degraded and routes to fallback
- Token budget management per agent call
- Rate limiting to avoid LLM API cost spikes

---

## 4. Subagent Calling Protocols

### Call Types

```python
class SubagentCallType(str, Enum):
    SEQUENTIAL = "sequential"   # output of A is input to B
    PARALLEL = "parallel"       # A and B run concurrently, results merged
    CONDITIONAL = "conditional" # B only runs if A output meets condition
    FALLBACK = "fallback"       # B runs only if A fails or confidence < threshold
    FAN_OUT = "fan_out"         # one input dispatched to N parallel agents
    FAN_IN = "fan_in"           # N parallel results merged into one synthesis
```

### Subagent Message Contract

```python
class SubagentCall(BaseModel):
    parent_agent_id: str
    parent_trace_id: str          # OpenTelemetry trace ID — propagated
    parent_span_id: str           # OTel span ID for nested tracing
    call_type: SubagentCallType
    target_agent: str
    payload: dict                  # typed per target agent's InputModel
    timeout_ms: int = 30_000
    priority: Literal["CRITICAL", "URGENT", "ROUTINE", "BACKGROUND"]
    patient_context_token: str    # de-identified reference token — no raw PHI
    call_budget_tokens: int       # max LLM tokens this subagent may consume
```

### Depth Limit
- Maximum subagent nesting depth: **4 levels**
- Maximum parallel fan-out: **8 concurrent subagents**
- Any agent at depth 4 may not spawn further subagents

### Circuit Breaker
```
Agent failure rate > 30% in rolling 5min window:
  → Mark agent DEGRADED
  → Route to fallback if defined
  → Surface degradation warning in UI
  → Alert on-call AI ops engineer
```

---

## 5. Agent Message Schema

```python
class AgentMessage(BaseModel):
    # Identity
    message_id: str = Field(default_factory=lambda: str(uuid4()))
    agent_id: str
    agent_version: str
    
    # Tracing
    trace_id: str             # OTel trace — spans entire clinical request
    span_id: str              # OTel span — this agent's contribution
    parent_span_id: str | None
    
    # Clinical context (de-identified references only)
    patient_context_token: str   # maps to patient in secure lookup service
    encounter_id: str
    ward_id: str
    
    # Payload
    input_hash: str           # SHA-256 of input payload — for audit
    output: dict              # typed per agent OutputModel
    
    # Quality signals
    confidence_envelope: ConfidenceEnvelope
    evidence_citations: List[EvidenceCitation]
    reasoning_chain: str      # plain-English for physician
    
    # Lifecycle
    status: AgentMessageStatus
    created_at: datetime
    completed_at: datetime | None
    latency_ms: int | None
    
    # Safety
    requires_physician_review: bool = True
    review_deadline: datetime | None   # for time-sensitive items
    escalation_path: List[str]         # ordered list of roles to escalate to


class ConfidenceEnvelope(BaseModel):
    point_estimate: float        # 0.0–1.0
    lower_bound: float           # 95% CI lower
    upper_bound: float           # 95% CI upper
    calibration_note: str        # "Not a probability — use as relative ranking"


class AgentMessageStatus(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    COMPLETED = "completed"
    PENDING_REVIEW = "pending-review"
    ACKNOWLEDGED = "acknowledged"
    ACCEPTED = "accepted"         # physician acted on recommendation
    REJECTED = "rejected"         # physician explicitly rejected
    SUPERSEDED = "superseded"     # newer agent output replaces this
    FAILED = "failed"
    DEGRADED = "degraded"
```

---

## 6. AgentOps Layer

AgentOps is the observability, governance, and audit backbone for the agent fleet.

### 6.1 Components

#### Trace Store
- OpenTelemetry-compatible trace storage
- Every agent call generates a trace with nested spans for subagents
- Retention: 7 years (HIPAA minimum for clinical decision records)
- Tamper-evident: append-only, cryptographically signed entries

#### Metric Collector
Metrics collected per agent per 1-minute window:
- `agent.invocations.total` — call count
- `agent.latency.p50/p95/p99` — latency percentiles
- `agent.confidence.mean` — mean confidence score
- `agent.escalations.total` — times agent escalated to human
- `agent.accepted_rate` — % physician-accepted recommendations
- `agent.rejected_rate` — % physician-rejected recommendations
- `agent.failures.total` — failed calls
- `agent.tokens.consumed` — LLM token usage

#### Feedback Loop Store
- Every physician accept/reject is stored with free-text rationale
- Weekly batch: rejected recommendations + rationale → fine-tuning dataset candidates
- Requires clinical governance review before any training data use

#### Audit Writer
- Every agent call writes to the HIPAA audit log via `audit_service.record()`
- Audit record includes: agent_id, agent_version, input_hash, output_hash, timestamp, patient_context_token, requesting_user_id, physician_reviewer_id

### 6.2 AgentOps API

```python
# Record an agent invocation
POST /agentops/spans
{
  "trace_id": "...",
  "span_id": "...",
  "agent_id": "DifferentialDiagnosisAgent",
  "status": "completed",
  "latency_ms": 2340,
  "confidence": 0.81,
  "tokens_consumed": 4200
}

# Get fleet health
GET /agentops/fleet/health
→ { agents: [{ id, status, p95_latency, error_rate, last_invoked }] }

# Get agent trace
GET /agentops/traces/{trace_id}
→ Full span tree with nested subagent spans

# Get physician feedback summary
GET /agentops/feedback/summary?agent_id=&days=30
→ { accepted: N, rejected: N, top_rejection_reasons: [...] }
```

---

## 7. Live Agent Workflow UI

### 7.1 Design Philosophy

The Agent Workflow UI has two audiences with conflicting needs:
- **Physicians**: need signal, not noise. Show results, confidence, urgency. Hide the plumbing.
- **Clinical Informaticists / AI Ops**: need the full trace — subagent calls, latency, token usage, failures.

Solution: **two-layer UI** — a physician-facing **Clinical Intelligence Panel** and a collapsible **Agent Trace Drawer** for power users.

---

### 7.2 Clinical Intelligence Panel (Physician View)

**Location**: Right-side panel in the patient EMR view, or bottom drawer. Always accessible from the patient header via `⚡ Intelligence` button.

```
┌─────────────────────────────────────────────────────────┐
│  ⚡ CLINICAL INTELLIGENCE          [Live] ● 3 active    │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  🔴 CRITICAL — Sepsis Early Warning               NOW   │
│  qSOFA: 2/3  •  Lactate: 4.2 mmol/L (↑)               │
│  SOFA: 7  •  Source: likely pulmonary               │
│  [View Hour-1 Bundle]  [Acknowledge]                    │
│                                                         │
│  🟡 ADVISORY — Drug Interaction Detected          2m ago │
│  Ciprofloxacin + Warfarin → INR potentiation risk       │
│  Suggested: Monitor INR at 48h or switch antibiotic     │
│  [Accept]  [Reject]  [Show Evidence]                    │
│                                                         │
│  🔵 READY — Differential Diagnosis               5m ago │
│  Chief complaint: Acute confusion                       │
│  Top: Delirium (0.82) • AKI-metabolic (0.71)           │
│  Urgent workup: Renal function, urinalysis, ECG         │
│  [View Full Differential]  [Accept Workup Suggestions]  │
│                                                         │
│  ──────────────── Running ──────────────────────────    │
│  ⟳ Antibiotic Stewardship Analysis...      [14s / ~30s] │
│                                                         │
│  ──────────────── Completed Today ──────────────────    │
│  ✓ Discharge Readiness Assessment        8:14 AM        │
│  ✓ VTE Risk Scoring (Caprini: 7 — High)  7:55 AM        │
└─────────────────────────────────────────────────────────┘
```

**Interaction model**:
- **Accept**: Records physician acceptance, moves recommendation to active care plan
- **Reject**: Opens a one-tap rejection reason picker (5 options + free text) — feeds the feedback loop
- **Show Evidence**: Expands inline evidence citations with guideline references
- **Acknowledge**: For alerts — confirms physician has seen it (logged to audit)

---

### 7.3 Agent Workflow Trace Drawer (Power User View)

Accessible via `[Agent Trace]` link on any intelligence card. Opens a full-screen drawer showing the live execution DAG.

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Agent Trace: Sepsis Workup                         Trace ID: a3f9...  │
│  Started: 09:42:11.340  •  Duration: 4.2s  •  Status: ✓ Complete       │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ClinicalCommandAgent                          [4.2s] ✓                │
│  ├─ SepsisEarlyWarningAgent                    [3.8s] ✓                │
│  │   ├── SOFAScoreSubagent                     [0.4s] ✓  SOFA: 7      │
│  │   ├── qSOFASubagent                         [0.2s] ✓  qSOFA: 2/3  │
│  │   ├── LactateTrendSubagent                  [0.6s] ✓  4.2↑         │
│  │   ├── BloodCultureFlagSubagent              [0.1s] ✓  Pending ×2   │
│  │   └── SepsisSourceScannerSubagent           [1.1s] ✓  Pulmonary   │
│  ├─ AntibioticStewardshipAgent                 [3.1s] ✓                │
│  │   ├── EmpiricTherapySelectorSubagent        [0.8s] ✓                │
│  │   └── PKPDOptimizerSubagent                 [0.6s] ✓                │
│  └─ ClinicalScoringAgent                       [0.3s] ✓                │
│                                                                         │
├─────────────────────────────────────────────────────────────────────────┤
│  Tokens: 8,420  •  Model: claude-sonnet-4-6  •  Cost: $0.018           │
│  Confidence: 0.87 [0.79–0.93]                                           │
│  Input hash: sha256:7f3a...   Output hash: sha256:2c91...               │
└─────────────────────────────────────────────────────────────────────────┘
```

**Visual encoding**:
- `✓` green — completed successfully
- `⟳` orange — running (with elapsed/estimated duration)
- `⚠` yellow — completed with degraded confidence
- `✗` red — failed (shows error + fallback used)
- Indentation = subagent nesting depth
- Horizontal bars on span lines = relative duration (Gantt-style)

---

### 7.4 Fleet Operations Dashboard (AI Ops View)

A dedicated `/agent-ops` route accessible to clinical informaticists and AI operations staff (role-gated).

```
┌─────────────────────────────────────────────────────────────────────────┐
│  LIGAX AGENT FLEET OPS                     Last updated: live           │
├───────────────┬────────────────────────────────────────────────────────┤
│  FLEET HEALTH │  ACTIVE RIGHT NOW                                      │
│               │                                                        │
│  ● 24 HEALTHY │  47 agent calls in last 5 min                         │
│  ⚠  2 DEGRADED│  12 currently running                                 │
│  ✗  0 DOWN    │  3 critical-priority                                   │
│               │                                                        │
│  Avg latency  │  ┌──────────────────────────────────────────────────┐ │
│  p50:  1.2s   │  │ LIVE CALL STREAM (last 30 calls)                 │ │
│  p95:  4.8s   │  │ 09:43:12 SepsisEarlyWarningAgent    ✓  3.8s      │ │
│  p99: 11.2s   │  │ 09:43:11 DrugInteractionAgent       ✓  1.2s      │ │
│               │  │ 09:43:09 RenalDoseAdjustmentAgent   ✓  0.8s      │ │
│  Accept rate  │  │ 09:43:08 DifferentialDiagnosisAgent ⟳  [12s...]  │ │
│  Last 7d: 73% │  │ 09:43:05 GlycemicControlAgent       ✓  0.4s      │ │
│               │  └──────────────────────────────────────────────────┘ │
├───────────────┴────────────────────────────────────────────────────────┤
│  AGENT PERFORMANCE TABLE                                               │
│                                                                        │
│  Agent                      Calls/hr  p95 Lat  Accept%  Error%  Conf  │
│  ─────────────────────────  ────────  ───────  ───────  ──────  ────  │
│  SepsisEarlyWarningAgent        142    3.2s      81%      0.4%   0.84 │
│  DrugInteractionAgent           287    1.4s      76%      0.1%   0.91 │
│  DifferentialDiagnosisAgent      34    6.8s      68%      1.2%   0.79 │
│  GlycemicControlAgent           198    0.6s      88%      0.0%   0.93 │
│  AntibioticStewardshipAgent      89    4.1s ⚠   72%      3.1% ⚠ 0.77 │
│                                                                        │
│  [Export CSV]  [Set Alert Thresholds]  [View Degraded Agents]         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### 7.5 Agent Invocation UI (Physician-Initiated / On-Demand)

Accessible from any patient context via the `⚡` button or a slash-command style input bar.

```
┌──────────────────────────────────────────────────────────────────┐
│  > Ask Clinical Intelligence...                          [⌘K]   │
│                                                                  │
│  Suggested:                                                      │
│  • "Differential for this patient's new fever"                  │
│  • "Is this antibiotic dose correct for eGFR 28?"               │
│  • "What score should I use for this AF patient?"               │
│  • "Run full sepsis workup"                                      │
│                                                                  │
│  Recent: Drug interaction check for lisinopril + spironolactone │
└──────────────────────────────────────────────────────────────────┘
```

As the query runs, a live progress indicator shows which agents are active with a subtle animated trace:

```
⟳ Analyzing...
  ├ DifferentialDiagnosisAgent  ████████████░░░░  74%
  ├ RedFlagScannerSubagent      ██████████████░░  88%  
  └ WorkupSuggestionSubagent    ██░░░░░░░░░░░░░░  12%
```

---

### 7.6 Notification & Escalation Surface

**Critical alerts** (Tier 2/3 autonomous outputs) surface via:
1. **In-app banner** — fixed top bar, above HIPAA banner, red background, persists until acknowledged
2. **Taskbar badge** — count of unacknowledged critical alerts
3. **Pager integration** — optional, configurable per alert type and role
4. **EHR inbox** — for non-time-critical advisories

**Alert card anatomy**:
```
┌─────────────────────────────────────────────────────┐
│ 🔴 SEPSIS ALERT — Rm 4B, Bed 12                     │
│ SOFA 7 • qSOFA 2/3 • Lactate 4.2                    │
│ Confidence: 87% [79–93%]                             │
│ AI-generated — physician review required             │
│ [View Hour-1 Bundle] [Go to Patient] [Acknowledge]  │
│ ─────────────────────────────────────────────────── │
│ Agent: SepsisEarlyWarningAgent v2.1.3               │
│ Trace: a3f9...  Time: 09:43:12                      │
└─────────────────────────────────────────────────────┘
```

---

## 8. Safety & Compliance Constraints

### Hard Stops (Cannot Be Overridden by Configuration)
1. No agent writes to a medication order without physician co-signature
2. No agent output reaches a patient-facing interface without physician intermediary
3. No PHI leaves the system boundary in any agent input/output payload
4. Audit log is append-only — no agent may call delete on audit records
5. Every agent output that influences a clinical decision must be retrievable for 7 years
6. Agent confidence below 0.50 triggers automatic human escalation; cannot be suppressed

### Configurable Safety Parameters (Per Hospital, Per Specialty)
- Confidence threshold for escalation (default: 0.60)
- Alert fatigue suppression: minimum interval between repeated alerts of the same type (default: 4h)
- Auto-expire pending-review items after N hours (default: 24h; critical: 1h)
- Which agents are enabled per ward/specialty
- Pager escalation rules per alert type

### Physician Override Audit
Every time a physician rejects an agent recommendation or overrides an alert, a structured record is written:
```python
class PhysicianOverride(BaseModel):
    agent_message_id: str
    physician_user_id: str
    override_type: Literal["reject", "dismiss", "override-with-action"]
    rationale_code: OverrideRationaleCode
    free_text_rationale: str | None
    timestamp: datetime
```

---

## 9. Deployment Topology

```
┌─────────────────────────────────────────────────────────────┐
│                    KUBERNETES CLUSTER                        │
│                                                             │
│  ┌──────────────────┐    ┌──────────────────────────────┐  │
│  │  Agent Gateway   │    │     Agent Worker Pool        │  │
│  │  (FastAPI)       │    │  - 3–20 pods (HPA)           │  │
│  │  - Auth          │◄──►│  - GPU-accelerated for       │  │
│  │  - Rate limit    │    │    imaging agents            │  │
│  │  - PHI stripping │    │  - CPU for text agents       │  │
│  └──────────────────┘    └──────────────────────────────┘  │
│                                                             │
│  ┌──────────────────┐    ┌──────────────────────────────┐  │
│  │  Message Bus     │    │     AgentOps Store           │  │
│  │  (Redis Streams) │    │  - PostgreSQL (traces)       │  │
│  │  - Priority Q    │    │  - TimescaleDB (metrics)     │  │
│  │  - Dead letter Q │    │  - Append-only audit log     │  │
│  └──────────────────┘    └──────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │             Model Gateway                            │  │
│  │  Claude Sonnet 4.6 (primary) | Haiku 4.5 (fast/low)  │  │
│  │  Prompt cache enabled | PHI never in prompts         │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

**Model assignment**:
- `Claude Sonnet 4.6` — all Tier 1 diagnostic and pharmacology agents (highest reasoning quality)
- `Claude Haiku 4.5` — Tier 3 monitoring agents, scoring agents, simple data extraction (speed + cost)
- Imaging agents — dedicated vision model endpoint
- Genomics agents — specialized bioinformatics models (not general LLM)

---

## 10. Roadmap

### Phase 1 — Foundation (Months 1–3)
- [ ] Agent infrastructure: message bus, trace store, AgentOps API
- [ ] `ClinicalCommandAgent` + `FleetOrchestratorAgent`
- [ ] `DifferentialDiagnosisAgent` (core diagnostic capability)
- [ ] `SepsisEarlyWarningAgent` (highest clinical impact)
- [ ] `DrugInteractionAgent` + `RenalDoseAdjustmentAgent`
- [ ] Clinical Intelligence Panel UI (physician view)
- [ ] Agent Trace Drawer UI

### Phase 2 — Monitoring Fleet (Months 4–6)
- [ ] `CardiacArrestPredictionAgent`
- [ ] `AcuteKidneyInjuryAgent`
- [ ] `GlycemicControlAgent`
- [ ] `AntibioticStewardshipAgent`
- [ ] `ClinicalScoringAgent` (all major scores)
- [ ] Fleet Operations Dashboard
- [ ] Physician feedback loop (accept/reject → training pipeline)

### Phase 3 — Specialty & Precision (Months 7–12)
- [ ] `SpecialtyDiagnosticAgent` (all 13 specialties)
- [ ] `PharmacogenomicsAgent`
- [ ] `RadiologyReportParserAgent` + `ChestXRayInterpretationAgent`
- [ ] `DischargeReadinessAgent` + `ReadmissionRiskAgent`
- [ ] `ClinicalTrialMatchingAgent`
- [ ] `HIPAAAuditAgent` (continuous monitoring)

### Phase 4 — Research & Learning Fleet (Year 2)
- [ ] `SomaticMutationInterpreterAgent` + `GermlineVariantInterpreterAgent`
- [ ] `RealWorldEvidenceAgent`
- [ ] `ClinicalDocumentationAgent` (AI-assisted notes)
- [ ] Continuous model improvement pipeline from physician feedback
- [ ] Multi-hospital federated learning for outcome models

---

## Appendix A — Agent Registry

| Agent | Tier | Category | Status |
|-------|------|----------|--------|
| ClinicalCommandAgent | 1/2/3 | Orchestrator | Phase 1 |
| FleetOrchestratorAgent | 3 | Orchestrator | Phase 1 |
| DifferentialDiagnosisAgent | 1 | Diagnostic | Phase 1 |
| SpecialtyDiagnosticAgent | 1 | Diagnostic | Phase 3 |
| PathologyCorrelationAgent | 1 | Diagnostic | Phase 3 |
| ClinicalReasoningAuditAgent | 1 | Diagnostic | Phase 3 |
| SepsisEarlyWarningAgent | 2 | Monitoring | Phase 1 |
| CardiacArrestPredictionAgent | 2/3 | Monitoring | Phase 2 |
| AcuteKidneyInjuryAgent | 2 | Monitoring | Phase 2 |
| GlycemicControlAgent | 2/3 | Monitoring | Phase 2 |
| NutritionalRiskAgent | 2 | Monitoring | Phase 2 |
| PressureInjuryRiskAgent | 2 | Monitoring | Phase 2 |
| VTEProphylaxisAgent | 2 | Monitoring | Phase 2 |
| FallRiskAgent | 2 | Monitoring | Phase 2 |
| InfectionSurveillanceAgent | 3 | Monitoring | Phase 2 |
| MedicationAdherenceMonitorAgent | 3 | Monitoring | Phase 2 |
| ClinicalGuidelineAdvisorAgent | 1 | CDS | Phase 2 |
| ClinicalScoringAgent | 1/2 | CDS | Phase 2 |
| DifferentialDiagnosisChallengerAgent | 1 | CDS | Phase 3 |
| ClinicalTrialMatchingAgent | 1 | CDS | Phase 3 |
| PreoperativeRiskAgent | 1 | CDS | Phase 3 |
| PalliativeCareTriggersAgent | 2 | CDS | Phase 3 |
| DrugInteractionAgent | 1/2 | Pharmacology | Phase 1 |
| RenalDoseAdjustmentAgent | 1/2 | Pharmacology | Phase 1 |
| HepaticDoseAdjustmentAgent | 1 | Pharmacology | Phase 2 |
| AntibioticStewardshipAgent | 1/2 | Pharmacology | Phase 2 |
| PainManagementAgent | 1/2 | Pharmacology | Phase 2 |
| AnticoagulationManagementAgent | 1 | Pharmacology | Phase 2 |
| ChemotherapyVerificationAgent | 1 | Pharmacology | Phase 3 |
| RadiologyReportParserAgent | 1/2 | Imaging | Phase 3 |
| ChestXRayInterpretationAgent | 1 | Imaging | Phase 3 |
| CTInterpretationAgent | 1 | Imaging | Phase 3 |
| PathologyReportParserAgent | 1 | Imaging | Phase 3 |
| EchocardiographyParserAgent | 1 | Imaging | Phase 3 |
| PharmacogenomicsAgent | 1 | Genomics | Phase 3 |
| SomaticMutationInterpreterAgent | 1 | Genomics | Phase 4 |
| GermlineVariantInterpreterAgent | 1 | Genomics | Phase 4 |
| LiquidBiopsyAgent | 1 | Genomics | Phase 4 |
| DischargeReadinessAgent | 2 | Care Coordination | Phase 2 |
| ReferralManagementAgent | 1 | Care Coordination | Phase 2 |
| BedManagementAgent | 2/3 | Care Coordination | Phase 2 |
| ReadmissionRiskAgent | 2 | Care Coordination | Phase 2 |
| CarePlanCoordinatorAgent | 1 | Care Coordination | Phase 3 |
| ClinicalDocumentationAgent | 1 | Administrative | Phase 4 |
| CodingAndBillingAgent | 1 | Administrative | Phase 3 |
| HIPAAAuditAgent | 3 | Administrative | Phase 3 |
| ConsentManagementAgent | 2 | Administrative | Phase 3 |
| ClinicalQualityMetricsAgent | 3 | Administrative | Phase 2 |
| MedicalLiteratureAgent | 1 | Research | Phase 3 |
| ClinicalTrialDesignAdvisorAgent | 1 | Research | Phase 4 |
| RealWorldEvidenceAgent | 1 | Research | Phase 4 |

---

*This document is a living specification. All agents described here are advisory systems. No agent in the LigaX fleet takes irreversible clinical action without a licensed physician's explicit authorization. This document must be reviewed by clinical governance before any agent enters production.*
