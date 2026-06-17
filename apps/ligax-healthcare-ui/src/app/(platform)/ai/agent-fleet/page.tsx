"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiMagnifyingGlass,
  PiStethoscope,
  PiHeartbeat,
  PiClipboardText,
  PiPill,
  PiScan,
  PiDna,
  PiUsers,
  PiShieldCheck,
  PiBookOpen,
  PiCpuBold,
  PiSlidersHorizontal,
  PiArrowSquareOut,
  PiArrowUpRight,
  PiX,
  PiToggleLeft,
  PiToggleRight,
  PiThermometer,
} from "react-icons/pi";
import Anthropic from "@lobehub/icons/es/Anthropic";
import OpenAI from "@lobehub/icons/es/OpenAI";
import Google from "@lobehub/icons/es/Google";
import Mistral from "@lobehub/icons/es/Mistral";
import Azure from "@lobehub/icons/es/Azure";
import Ollama from "@lobehub/icons/es/Ollama";
import { SPRING_HOVER, POP_SPRING, EXPO_OUT, PANEL_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type Tier = 1 | 2 | 3 | "1/2" | "2/3" | "1/2/3";

interface Agent {
  id: string;
  name: string;
  tier: Tier;
  description: string;
  model: string;
  trigger: string;
  enabled: boolean;
}

interface AgentSection {
  id: string;
  label: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
  agents: Agent[];
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const SECTIONS: AgentSection[] = [
  {
    id: "diagnostic",
    label: "Diagnostic",
    description: "AI-powered differential diagnosis and clinical reasoning",
    Icon: PiStethoscope,
    agents: [
      {
        id: "D1",
        name: "Differential Diagnosis",
        tier: 1,
        description:
          "Generates ranked differential diagnoses with supporting evidence and suggested workup from chief complaint, history, and available results.",
        model: "ligax-clinical-v3",
        trigger: "Physician-initiated",
        enabled: true,
      },
      {
        id: "D2",
        name: "Specialty Diagnostic",
        tier: 1,
        description:
          "Deep-specialty reasoning for Cardiology, Neurology, Nephrology, Oncology, Infectious Disease, and 8 additional specialties.",
        model: "ligax-clinical-v3",
        trigger: "Auto-spawned at confidence < 0.75",
        enabled: true,
      },
      {
        id: "D3",
        name: "Pathology Correlation",
        tier: 1,
        description:
          "Correlates histopathology findings with clinical presentation. Identifies discordance and suggests follow-up investigations.",
        model: "ligax-path-v2",
        trigger: "Physician-initiated",
        enabled: false,
      },
      {
        id: "D4",
        name: "Clinical Reasoning Audit",
        tier: 1,
        description:
          "Retrospectively audits clinical reasoning for cognitive biases, missed red flags, and M&M conference preparation.",
        model: "ligax-clinical-v3",
        trigger: "Physician-initiated",
        enabled: false,
      },
    ],
  },
  {
    id: "monitoring",
    label: "Monitoring & Early Warning",
    description: "Continuous patient surveillance and deterioration detection",
    Icon: PiHeartbeat,
    agents: [
      {
        id: "M1",
        name: "Sepsis Early Warning",
        tier: 2,
        description:
          "Monitors SIRS, qSOFA, SOFA, NEWS2, and lactate trends. Detects sepsis onset 2–6 hours earlier than manual recognition.",
        model: "ligax-ews-v2",
        trigger: "Every vitals write or new lab result",
        enabled: true,
      },
      {
        id: "M2",
        name: "Cardiac Arrest Prediction",
        tier: "2/3",
        description:
          "Predicts in-hospital cardiac arrest 6–24 hours in advance using MEWS + deep learning vital trajectory model.",
        model: "ligax-ews-v2",
        trigger: "Continuous + ICU background",
        enabled: true,
      },
      {
        id: "M3",
        name: "Acute Kidney Injury",
        tier: 2,
        description:
          "KDIGO-criteria AKI detection and staging (Stage 1/2/3). Triggers nephrology notification if Stage 2+ detected.",
        model: "ligax-lab-v2",
        trigger: "Every creatinine or urine output entry",
        enabled: true,
      },
      {
        id: "M4",
        name: "Glycemic Control",
        tier: "2/3",
        description:
          "Continuous glucose monitoring and insulin protocol optimization. Flags hypoglycemia, hyperglycemia, and glycemic variability.",
        model: "ligax-ews-v2",
        trigger: "Every glucose reading",
        enabled: true,
      },
      {
        id: "M5",
        name: "Nutritional Risk",
        tier: 2,
        description:
          "NUTRIC score and NRS-2002 screening. Identifies malnutrition risk, calculates caloric targets, flags refeeding syndrome.",
        model: "ligax-clinical-v3",
        trigger: "Admission + daily review",
        enabled: false,
      },
      {
        id: "M6",
        name: "Pressure Injury Risk",
        tier: 2,
        description:
          "Braden Scale scoring from nursing assessments. Identifies high-risk patients and suggests turning schedules and wound care.",
        model: "ligax-nursing-v1",
        trigger: "Every nursing assessment",
        enabled: true,
      },
      {
        id: "M7",
        name: "VTE Prophylaxis",
        tier: 2,
        description:
          "Caprini / Padua VTE risk scoring on admission and post-surgery. Flags high-risk patients without anticoagulation.",
        model: "ligax-clinical-v3",
        trigger: "Admission + post-surgery",
        enabled: true,
      },
      {
        id: "M8",
        name: "Fall Risk",
        tier: 2,
        description:
          "Morse Fall Scale scoring based on mobility, mental status, medications, and recent fall history.",
        model: "ligax-nursing-v1",
        trigger: "Admission + every shift",
        enabled: true,
      },
      {
        id: "M9",
        name: "Infection Surveillance",
        tier: 3,
        description:
          "HAI surveillance (CLABSI, CAUTI, VAP, SSI). Tracks antibiogram trends and flags outbreak patterns across the ward.",
        model: "ligax-surveillance-v2",
        trigger: "Continuous background",
        enabled: true,
      },
      {
        id: "M10",
        name: "Medication Adherence Monitor",
        tier: 3,
        description:
          "Monitors MAR for missed doses, administration timing deviations, and PRN overuse patterns across all inpatients.",
        model: "ligax-nursing-v1",
        trigger: "Continuous background",
        enabled: false,
      },
    ],
  },
  {
    id: "clinical",
    label: "Clinical Decision Support",
    description: "Evidence-based recommendations and automated scoring",
    Icon: PiClipboardText,
    agents: [
      {
        id: "C1",
        name: "Guideline Advisor",
        tier: 1,
        description:
          "Retrieves and summarizes ACC/AHA, NICE, and WHO guidelines. Ranks recommendation strength and flags management deviations.",
        model: "ligax-clinical-v3",
        trigger: "Physician-initiated",
        enabled: true,
      },
      {
        id: "C2",
        name: "Clinical Scoring",
        tier: "1/2",
        description:
          "Automated calculation of 40+ clinical scoring systems: SOFA, TIMI, NIHSS, MELD, CURB-65, Caprini, GRACE, and more.",
        model: "ligax-scoring-v3",
        trigger: "On-demand + new lab results",
        enabled: true,
      },
      {
        id: "C3",
        name: "Diagnosis Challenger",
        tier: 1,
        description:
          "Devil's advocate against an existing diagnosis. Generates counterarguments and identifies evidence that does not fit.",
        model: "ligax-clinical-v3",
        trigger: "Physician-initiated",
        enabled: false,
      },
      {
        id: "C4",
        name: "Clinical Trial Matching",
        tier: 1,
        description:
          "Matches de-identified patient profiles against active trial registries. Checks inclusion/exclusion criteria and flags eligibility conflicts.",
        model: "ligax-research-v1",
        trigger: "Physician-initiated",
        enabled: false,
      },
      {
        id: "C5",
        name: "Preoperative Risk",
        tier: 1,
        description:
          "Comprehensive preop risk: RCRI, ARISCAT, VTE risk, bleeding risk, and ASA-PS classification with optimization recommendations.",
        model: "ligax-clinical-v3",
        trigger: "New surgical booking",
        enabled: true,
      },
      {
        id: "C6",
        name: "Palliative Care Triggers",
        tier: 2,
        description:
          "Identifies palliative care eligibility using SPICT, NECPAL, and Surprise Question. Visible to attending physician only.",
        model: "ligax-clinical-v3",
        trigger: "Daily review — attending only",
        enabled: false,
      },
    ],
  },
  {
    id: "pharma",
    label: "Pharmacology",
    description: "Drug safety, dosing, and antimicrobial stewardship",
    Icon: PiPill,
    agents: [
      {
        id: "P1",
        name: "Drug Interaction",
        tier: "1/2",
        description:
          "Full PK/PD interaction analysis: CYP450 pathways, QTc prolongation, serotonin syndrome risk, and anticoagulation stacking.",
        model: "ligax-pharma-v3",
        trigger: "New order + physician query",
        enabled: true,
      },
      {
        id: "P2",
        name: "Renal Dose Adjustment",
        tier: "1/2",
        description:
          "Calculates renal-adjusted doses using CKD-EPI eGFR per Aronoff's Drug Prescribing in Renal Failure reference.",
        model: "ligax-pharma-v3",
        trigger: "New order + creatinine change",
        enabled: true,
      },
      {
        id: "P3",
        name: "Hepatic Dose Adjustment",
        tier: 1,
        description:
          "Calculates hepatic-adjusted doses using Child-Pugh and MELD score, accounting for first-pass effect and hepatic extraction ratio.",
        model: "ligax-pharma-v3",
        trigger: "Physician-initiated",
        enabled: false,
      },
      {
        id: "P4",
        name: "Antibiotic Stewardship",
        tier: "1/2",
        description:
          "Empiric selection, de-escalation at 48–72h, PK/PD optimization, antifungal Candida risk scoring, antiviral guidance.",
        model: "ligax-pharma-v3",
        trigger: "New antibiotic order + culture results",
        enabled: true,
      },
      {
        id: "P5",
        name: "Pain Management",
        tier: "1/2",
        description:
          "Multimodal analgesia optimization, opioid equianalgesic conversion, non-opioid adjuncts, and CPOT/NRS pain scoring.",
        model: "ligax-pharma-v3",
        trigger: "New pain order + nursing assessment",
        enabled: true,
      },
      {
        id: "P6",
        name: "Anticoagulation Management",
        tier: 1,
        description:
          "Therapeutic anticoagulation for AF, VTE, and mechanical valves. Warfarin titration, DOAC dosing, reversal agent selection.",
        model: "ligax-pharma-v3",
        trigger: "Physician-initiated",
        enabled: true,
      },
      {
        id: "P7",
        name: "Chemotherapy Verification",
        tier: 1,
        description:
          "Regimen verification against NCCN/ESMO protocols: BSA/AUC dosing, cycle timing, premedication, antiemetic prophylaxis.",
        model: "ligax-onco-v2",
        trigger: "Chemotherapy order entry",
        enabled: false,
      },
    ],
  },
  {
    id: "imaging",
    label: "Imaging & Pathology",
    description: "Automated image interpretation and report parsing",
    Icon: PiScan,
    agents: [
      {
        id: "I1",
        name: "Radiology Report Parser",
        tier: "1/2",
        description:
          "Structured extraction from free-text radiology reports. Classifies urgency and flags unacknowledged critical findings within SLA.",
        model: "ligax-nlp-v3",
        trigger: "New radiology report",
        enabled: true,
      },
      {
        id: "I2",
        name: "Chest X-Ray Interpretation",
        tier: 1,
        description:
          "Vision model CXR reads: consolidation, effusion, pneumothorax, cardiomegaly, ETT/line position with heat-map annotations.",
        model: "ligax-vision-v2",
        trigger: "New CXR uploaded",
        enabled: true,
      },
      {
        id: "I3",
        name: "CT Interpretation",
        tier: 1,
        description:
          "Preliminary CT reads: head (hemorrhage/infarct), chest PE protocol, abdomen (appendicitis, free air, aortic sizing).",
        model: "ligax-vision-v2",
        trigger: "New CT uploaded",
        enabled: true,
      },
      {
        id: "I4",
        name: "Pathology Report Parser",
        tier: 1,
        description:
          "Structured extraction from histopathology and cytology reports. Normalizes SNOMED-CT terminology and extracts molecular markers.",
        model: "ligax-nlp-v3",
        trigger: "New pathology report",
        enabled: false,
      },
      {
        id: "I5",
        name: "Echocardiography Parser",
        tier: 1,
        description:
          "Structured parsing of echo reports: LVEF, wall motion abnormalities, valvular severity grading, diastolic dysfunction.",
        model: "ligax-nlp-v3",
        trigger: "New echo report",
        enabled: false,
      },
    ],
  },
  {
    id: "genomics",
    label: "Genomics & Precision Medicine",
    description: "Personalized medicine through genomic and molecular analysis",
    Icon: PiDna,
    agents: [
      {
        id: "G1",
        name: "Pharmacogenomics",
        tier: 1,
        description:
          "CPIC-guided prescribing from PGx data: CYP2D6, CYP2C19, CYP2C9/VKORC1, DPYD, UGT1A1, HLA-B*57:01, and more.",
        model: "ligax-genomics-v1",
        trigger: "Physician-initiated + new Rx order",
        enabled: false,
      },
      {
        id: "G2",
        name: "Somatic Mutation Interpreter",
        tier: 1,
        description:
          "Interprets tumor NGS panels. Classifies variants by OncoKB levels and matches actionable mutations to approved therapies.",
        model: "ligax-genomics-v1",
        trigger: "Physician-initiated",
        enabled: false,
      },
      {
        id: "G3",
        name: "Germline Variant Interpreter",
        tier: 1,
        description:
          "ACMG/AMP 2015 germline classification. Risk communication summaries and cascade testing recommendations for families.",
        model: "ligax-genomics-v1",
        trigger: "Genetics team only",
        enabled: false,
      },
      {
        id: "G4",
        name: "Liquid Biopsy",
        tier: 1,
        description:
          "Interprets ctDNA/cfDNA results. Longitudinal trending for treatment response, resistance mutations, and MRD detection.",
        model: "ligax-genomics-v1",
        trigger: "New ctDNA result",
        enabled: false,
      },
    ],
  },
  {
    id: "care",
    label: "Care Coordination",
    description: "Patient flow, discharge planning, and continuity of care",
    Icon: PiUsers,
    agents: [
      {
        id: "CC1",
        name: "Discharge Readiness",
        tier: 2,
        description:
          "Daily assessment of clinical and social discharge readiness. Generates discharge checklist and predicted discharge date.",
        model: "ligax-clinical-v3",
        trigger: "Daily + on clinical event",
        enabled: true,
      },
      {
        id: "CC2",
        name: "Referral Management",
        tier: 1,
        description:
          "Identifies when specialist referral is indicated. Drafts referral letters and flags overdue consult responses.",
        model: "ligax-clinical-v3",
        trigger: "Physician-initiated",
        enabled: true,
      },
      {
        id: "CC3",
        name: "Bed Management",
        tier: "2/3",
        description:
          "Predicts patient flow: ED admissions, expected discharges, ICU step-down eligibility. Flags impending capacity constraints.",
        model: "ligax-ops-v2",
        trigger: "Continuous + hourly batch",
        enabled: true,
      },
      {
        id: "CC4",
        name: "Readmission Risk",
        tier: 2,
        description:
          "LACE+, HOSPITAL score, and condition-specific 30-day readmission risk. Triggers prevention bundle for LACE+ ≥ 11.",
        model: "ligax-clinical-v3",
        trigger: "Discharge planning trigger",
        enabled: true,
      },
      {
        id: "CC5",
        name: "Care Plan Coordinator",
        tier: 1,
        description:
          "Synthesizes MDT notes across all disciplines into a unified care plan. Identifies conflicting elements across teams.",
        model: "ligax-clinical-v3",
        trigger: "Physician-initiated + MDT note",
        enabled: false,
      },
    ],
  },
  {
    id: "admin",
    label: "Administrative & Compliance",
    description: "Documentation, coding, audit, and HIPAA compliance",
    Icon: PiShieldCheck,
    agents: [
      {
        id: "A1",
        name: "Clinical Documentation",
        tier: 1,
        description:
          "AI-assisted SOAP notes, procedure notes, discharge summaries, and operative reports. All require physician co-sign.",
        model: "ligax-nlp-v3",
        trigger: "Physician-initiated",
        enabled: true,
      },
      {
        id: "A2",
        name: "Coding & Billing",
        tier: 1,
        description:
          "ICD-10-CM/PCS and CPT code suggestions from clinical documentation. Identifies documentation gaps for DRG capture.",
        model: "ligax-nlp-v3",
        trigger: "Discharge coding workflow",
        enabled: true,
      },
      {
        id: "A3",
        name: "HIPAA Audit",
        tier: 3,
        description:
          "Continuous PHI access anomaly detection: unusual access hours, mass-record lookups, VIP access, geolocation anomalies.",
        model: "ligax-security-v2",
        trigger: "Continuous background",
        enabled: true,
      },
      {
        id: "A4",
        name: "Consent Management",
        tier: 2,
        description:
          "Tracks consent status for procedures and research. Flags procedures ordered without documented consent.",
        model: "ligax-ops-v2",
        trigger: "New procedure order",
        enabled: true,
      },
      {
        id: "A5",
        name: "Quality Metrics",
        tier: 3,
        description:
          "Continuous calculation of door-to-balloon, door-to-needle, sepsis bundle compliance, CAUTI/CLABSI, and VTE prophylaxis rates.",
        model: "ligax-ops-v2",
        trigger: "Continuous background",
        enabled: true,
      },
    ],
  },
  {
    id: "research",
    label: "Research & Literature",
    description: "Evidence-based medicine and real-world population insights",
    Icon: PiBookOpen,
    agents: [
      {
        id: "R1",
        name: "Medical Literature",
        tier: 1,
        description:
          "PICO-framework literature search and critical appraisal. Evidence hierarchy classification, NNT/NNH calculation, bias assessment.",
        model: "ligax-research-v1",
        trigger: "Physician-initiated",
        enabled: false,
      },
      {
        id: "R2",
        name: "Trial Design Advisor",
        tier: 1,
        description:
          "Advises on trial design, sample size, randomization, outcome selection, SAP considerations, and regulatory pathways.",
        model: "ligax-research-v1",
        trigger: "Research team only",
        enabled: false,
      },
      {
        id: "R3",
        name: "Real-World Evidence",
        tier: 1,
        description:
          "Analyzes de-identified aggregate population data for outcome patterns, treatment responses, and adverse event frequencies.",
        model: "ligax-research-v1",
        trigger: "De-identified only — physician-initiated",
        enabled: false,
      },
    ],
  },
  {
    id: "orchestrator",
    label: "Orchestrators",
    description: "Fleet coordination and system-level intelligence routing",
    Icon: PiCpuBold,
    agents: [
      {
        id: "O1",
        name: "Clinical Command",
        tier: "1/2/3",
        description:
          "Primary physician entry point. Parses natural language queries, routes to appropriate agents, synthesizes physician-facing summaries.",
        model: "ligax-clinical-v3",
        trigger: "Every physician query",
        enabled: true,
      },
      {
        id: "O2",
        name: "Fleet Orchestrator",
        tier: 3,
        description:
          "System-level orchestrator: agent health monitoring, load balancing, priority queuing, circuit breakers, and token budget management.",
        model: "ligax-ops-v2",
        trigger: "Continuous background",
        enabled: true,
      },
    ],
  },
];

const CATEGORY_TABS = [
  { id: "all",          label: "All Agents",       Icon: PiCpuBold       },
  { id: "diagnostic",   label: "Diagnostic",        Icon: PiStethoscope   },
  { id: "monitoring",   label: "Monitoring",         Icon: PiHeartbeat     },
  { id: "clinical",     label: "Clinical Support",  Icon: PiClipboardText },
  { id: "pharma",       label: "Pharmacology",       Icon: PiPill          },
  { id: "imaging",      label: "Imaging",            Icon: PiScan          },
  { id: "genomics",     label: "Genomics",           Icon: PiDna           },
  { id: "care",         label: "Care Coordination",  Icon: PiUsers         },
  { id: "admin",        label: "Admin & Compliance", Icon: PiShieldCheck   },
  { id: "research",     label: "Research",           Icon: PiBookOpen      },
  { id: "orchestrator", label: "Orchestrators",      Icon: PiCpuBold       },
] as const;

const TOTAL_AGENTS = SECTIONS.reduce((n, s) => n + s.agents.length, 0);

// ─── Tier badge ───────────────────────────────────────────────────────────────

function TierBadge({ tier }: { tier: Tier }) {
  const labels: Record<string, string> = {
    "1":     "On-Demand",
    "2":     "Semi-Auto",
    "3":     "Autonomous",
    "1/2":   "Tier 1/2",
    "2/3":   "Tier 2/3",
    "1/2/3": "All Tiers",
  };

  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide"
      style={{
        background: "var(--muted)",
        color: "var(--foreground)",
      }}
    >
      {labels[String(tier)] ?? "On-Demand"}
    </span>
  );
}

// ─── Toggle ───────────────────────────────────────────────────────────────────

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={enabled}
      onClick={() => onChange(!enabled)}
      className={[
        "relative h-[22px] w-[40px] flex-shrink-0 rounded-full transition-colors duration-200",
        enabled ? "bg-foreground" : "bg-border",
      ].join(" ")}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 35 }}
        className="absolute top-[3px] size-4 rounded-full bg-white shadow-sm"
        style={{ left: enabled ? "calc(100% - 19px)" : "3px" }}
      />
    </button>
  );
}

// ─── Agent config data ────────────────────────────────────────────────────────

const AGENT_PROVIDERS = [
  { id: "anthropic",  name: "Anthropic",    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Icon: Anthropic as any },
  { id: "openai",     name: "OpenAI",       // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Icon: OpenAI as any },
  { id: "google",     name: "Google",       // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Icon: Google as any },
  { id: "mistral",    name: "Mistral",      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Icon: Mistral as any },
  { id: "azure",      name: "Azure OpenAI", // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Icon: Azure as any },
  { id: "ollama",     name: "Ollama (Local)", // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Icon: Ollama as any },
];

const AGENT_MODELS: Record<string, { id: string; name: string; context: string }[]> = {
  anthropic: [
    { id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5", context: "200K" },
    { id: "claude-opus-4",     name: "Claude Opus 4",      context: "200K" },
    { id: "claude-haiku-4-5",  name: "Claude Haiku 4.5",  context: "200K" },
  ],
  openai: [
    { id: "gpt-4o",      name: "GPT-4o",      context: "128K" },
    { id: "gpt-4o-mini", name: "GPT-4o mini", context: "128K" },
    { id: "o3",          name: "o3",           context: "200K" },
  ],
  google: [
    { id: "gemini-2-pro",   name: "Gemini 2.0 Pro",   context: "2M"  },
    { id: "gemini-2-flash", name: "Gemini 2.0 Flash",  context: "1M"  },
  ],
  mistral: [
    { id: "mistral-large-3", name: "Mistral Large 3", context: "128K" },
    { id: "mistral-small-3", name: "Mistral Small 3", context: "128K" },
  ],
  azure: [
    { id: "azure-gpt-4o",      name: "GPT-4o (Azure)",      context: "128K" },
    { id: "azure-gpt-4o-mini", name: "GPT-4o mini (Azure)", context: "128K" },
  ],
  ollama: [
    { id: "ollama-llama3",   name: "Llama 3.3 70B", context: "128K" },
    { id: "ollama-medllama", name: "MedLLaMA 3",    context: "8K"   },
  ],
};

type RunMode = "on-demand" | "semi-auto" | "autonomous";

interface AgentConfig {
  provider: string;
  model: string;
  temperature: number;
  maxTokens: number;
  runMode: RunMode;
  deidentify: boolean;
}

function getDefaultConfig(agent: Agent): AgentConfig {
  const providerFromModel = agent.model.startsWith("ligax")
    ? "anthropic"
    : agent.model.startsWith("gpt") ? "openai"
    : "anthropic";
  return {
    provider:    providerFromModel,
    model:       "claude-sonnet-4-5",
    temperature: 0.3,
    maxTokens:   4096,
    runMode:     "on-demand",
    deidentify:  true,
  };
}

// ─── Agent config modal ───────────────────────────────────────────────────────

function AgentConfigModal({
  agent,
  onClose,
}: {
  agent: Agent;
  onClose: () => void;
}) {
  const [cfg, setCfg] = useState<AgentConfig>(() => getDefaultConfig(agent));

  const models = AGENT_MODELS[cfg.provider] ?? [];

  function patch(partial: Partial<AgentConfig>) {
    setCfg((prev) => ({ ...prev, ...partial }));
  }

  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        onClick={onClose}
        className="fixed inset-0 z-40 bg-background/50 backdrop-blur-[2px]"
      />
      <motion.div
        key="modal"
        initial={{ scale: 0.95, opacity: 0, y: 8 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 8 }}
        transition={PANEL_SPRING}
        className="fixed left-1/2 top-1/2 z-50 w-[520px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl border border-border/60 bg-card shadow-2xl"
      >
        {/* Modal header */}
        <div className="flex items-center justify-between border-b border-border/50 px-6 py-4">
          <div>
            <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
              {agent.id}
            </p>
            <h2 className="font-display text-[16px] font-semibold tracking-tight text-foreground">
              {agent.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex size-7 items-center justify-center rounded-full text-muted-foreground/50 transition-colors hover:bg-muted hover:text-foreground"
          >
            <PiX className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6">

          {/* Provider */}
          <div>
            <p className="mb-2.5 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
              Provider
            </p>
            <div className="grid grid-cols-6 gap-1.5">
              {AGENT_PROVIDERS.map(({ id, name, Icon }) => {
                const active = cfg.provider === id;
                return (
                  <motion.button
                    key={id}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    transition={POP_SPRING}
                    onClick={() => patch({ provider: id, model: AGENT_MODELS[id]?.[0]?.id ?? "" })}
                    className={[
                      "flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition-colors",
                      active
                        ? "border-foreground/25 bg-foreground/6"
                        : "border-border/40 bg-muted/20 hover:bg-muted/50",
                    ].join(" ")}
                  >
                    <Icon size={20} />
                    <p className={[
                      "font-sans text-[9px] font-medium leading-tight text-center",
                      active ? "text-foreground" : "text-muted-foreground/60",
                    ].join(" ")}>
                      {name.split(" ")[0]}
                    </p>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Model */}
          <div>
            <p className="mb-2.5 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
              Model
            </p>
            <select
              value={cfg.model}
              onChange={(e) => patch({ model: e.target.value })}
              className="w-full rounded-xl border border-border/60 bg-muted/30 px-3.5 py-2.5 font-sans text-[13px] text-foreground outline-none focus:border-foreground/30"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.context} context
                </option>
              ))}
            </select>
          </div>

          {/* Run mode + temperature row */}
          <div className="grid grid-cols-2 gap-3">
            {/* Run mode */}
            <div>
              <p className="mb-2.5 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                Run Mode
              </p>
              <div className="flex flex-col gap-1.5">
                {(["on-demand", "semi-auto", "autonomous"] as RunMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => patch({ runMode: mode })}
                    className={[
                      "flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors",
                      cfg.runMode === mode
                        ? "border-foreground/25 bg-foreground/5"
                        : "border-border/40 hover:bg-muted/40",
                    ].join(" ")}
                  >
                    <span className={[
                      "size-1.5 rounded-full",
                      mode === "on-demand" ? "bg-[oklch(0.65_0.18_55)]"  : "",
                      mode === "semi-auto" ? "bg-[oklch(0.65_0.18_250)]" : "",
                      mode === "autonomous" ? "bg-[oklch(0.70_0.27_38)]" : "",
                    ].join(" ")} />
                    <span className="font-sans text-[12px] capitalize text-foreground/80">
                      {mode.replace("-", " ")}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Temperature + tokens */}
            <div className="space-y-3">
              <div>
                <p className="mb-2.5 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                  Temperature
                </p>
                <div className="flex items-center gap-2 rounded-xl border border-border/50 px-3 py-2.5">
                  <PiThermometer className="size-4 text-muted-foreground/50" />
                  <input
                    type="range"
                    min={0} max={1} step={0.05}
                    value={cfg.temperature}
                    onChange={(e) => patch({ temperature: parseFloat(e.target.value) })}
                    className="flex-1 accent-foreground"
                  />
                  <span className="w-8 text-right font-mono text-[12px] text-foreground">
                    {cfg.temperature.toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-2.5 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
                  Max Tokens
                </p>
                <input
                  type="number"
                  value={cfg.maxTokens}
                  min={512} max={32768} step={512}
                  onChange={(e) => patch({ maxTokens: parseInt(e.target.value) })}
                  className="w-full rounded-xl border border-border/60 bg-muted/30 px-3.5 py-2.5 font-mono text-[13px] text-foreground outline-none focus:border-foreground/30"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/50 px-3 py-2.5">
                <p className="font-sans text-[12px] font-medium text-foreground">De-identify PHI</p>
                <button
                  onClick={() => patch({ deidentify: !cfg.deidentify })}
                  aria-label="Toggle PHI de-identification"
                  className="flex-shrink-0"
                >
                  {cfg.deidentify
                    ? <PiToggleRight className="size-7 text-foreground" />
                    : <PiToggleLeft  className="size-7 text-muted-foreground/40" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-border/40 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-full border border-border/60 px-4 py-2 font-sans text-[13px] text-muted-foreground transition-colors hover:bg-muted"
          >
            Cancel
          </button>
          <button
            onClick={onClose}
            className="rounded-full bg-foreground px-5 py-2 font-sans text-[13px] font-semibold text-background transition-opacity hover:opacity-80"
          >
            Save Config
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Agent card ───────────────────────────────────────────────────────────────

function AgentCard({ agent, onChange }: { agent: Agent; onChange: (id: string, v: boolean) => void }) {
  const [configOpen, setConfigOpen] = useState(false);
  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 4 }}
        transition={{ duration: 0.3, ease: EXPO_OUT }}
        className="group flex flex-col rounded-2xl border border-border/60 bg-card p-5 transition-shadow hover:shadow-[0_2px_16px_rgba(0,0,0,0.07)]"
      >
        {/* Top row */}
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="mb-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-muted-foreground/50">
              {agent.id}
            </p>
            <h3 className="font-display text-[14px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
              {agent.name}
            </h3>
          </div>
          <Toggle enabled={agent.enabled} onChange={(v) => onChange(agent.id, v)} />
        </div>

        {/* Description */}
        <p className="mb-4 flex-1 font-sans text-[12.5px] leading-relaxed text-muted-foreground line-clamp-2">
          {agent.description}
        </p>

        {/* Bottom row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <TierBadge tier={agent.tier} />
            <span className="rounded-full border border-border/70 bg-muted/50 px-2 py-0.5 font-mono text-[9.5px] text-muted-foreground">
              {agent.model}
            </span>
          </div>

          <div className="flex flex-shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              onClick={() => setConfigOpen(true)}
              aria-label="Configure agent"
              className="flex size-7 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
            >
              <PiSlidersHorizontal className="size-3.5" />
            </button>
            <button
              aria-label="Open agent details"
              className="flex size-7 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
            >
              <PiArrowSquareOut className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Trigger line */}
        <p className="mt-2.5 truncate border-t border-border/40 pt-2.5 font-sans text-[10.5px] text-muted-foreground/50">
          {agent.trigger}
        </p>
      </motion.div>

      {/* Per-agent config modal */}
      {configOpen && (
        <AgentConfigModal agent={agent} onClose={() => setConfigOpen(false)} />
      )}
    </>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ section, total }: { section: AgentSection; total: number }) {
  const active = section.agents.filter((a) => a.enabled).length;
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="flex size-7 items-center justify-center rounded-lg bg-foreground/8">
          <section.Icon className="size-4 text-foreground/60" />
        </div>
        <div>
          <p className="font-display text-[13.5px] font-semibold tracking-[-0.01em] text-foreground">
            {section.label}
          </p>
          <p className="font-sans text-[11px] text-muted-foreground/60">{section.description}</p>
        </div>
      </div>
      <span className="font-mono text-[11px] text-muted-foreground/50">
        {active} / {total} active
      </span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AgentFleetPage() {
  const [activeTab, setActiveTab] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [agentStates, setAgentStates] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SECTIONS.flatMap((s) => s.agents.map((a) => [a.id, a.enabled])))
  );

  const tabBarRef = useRef<HTMLDivElement>(null);
  const [hoverPill, setHoverPill] = useState({ x: 0, width: 0, visible: false });

  function handleTabHover(el: HTMLElement) {
    const bar = tabBarRef.current;
    if (!bar) return;
    const barRect = el.getBoundingClientRect();
    const parentRect = bar.getBoundingClientRect();
    setHoverPill({ x: barRect.left - parentRect.left, width: barRect.width, visible: true });
  }

  function handleToggle(id: string, value: boolean) {
    setAgentStates((prev) => ({ ...prev, [id]: value }));
  }

  const enabledCount = Object.values(agentStates).filter(Boolean).length;

  const filteredSections = SECTIONS.map((section) => ({
    ...section,
    agents: section.agents
      .filter((a) => activeTab === "all" || section.id === activeTab)
      .filter((a) =>
        search
          ? a.name.toLowerCase().includes(search.toLowerCase()) ||
            a.description.toLowerCase().includes(search.toLowerCase())
          : true
      )
      .map((a) => ({ ...a, enabled: agentStates[a.id] ?? a.enabled })),
  })).filter((s) => s.agents.length > 0);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-8 py-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
              Intelligence & AI
            </p>
            <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
              Medical Agent Fleet
            </h1>
            <p className="mt-1 font-sans text-[12px] text-muted-foreground">
              {TOTAL_AGENTS} specialized clinical agents · {enabledCount} active
            </p>
          </div>

          <div className="mt-1 flex items-center gap-2.5">
            {/* Search */}
            <div className="relative">
              <PiMagnifyingGlass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/50" />
              <input
                type="text"
                placeholder="Search agents…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 w-[200px] rounded-full border border-border/70 bg-muted/40 pl-9 pr-4 font-sans text-[13px] text-foreground placeholder:text-muted-foreground/50 outline-none transition-colors focus:border-foreground/30 focus:bg-background"
              />
            </div>

            {/* Agent Ops */}
            <motion.a
              href="/ai/agent-ops"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={POP_SPRING}
              className="flex h-9 items-center gap-2 rounded-full bg-foreground px-4 font-sans text-[13px] font-semibold text-background"
            >
              Agent Ops
              <PiArrowUpRight className="size-3.5" />
            </motion.a>
          </div>
        </div>

        {/* ── Category tabs — dashboard style ─────────────────────────────── */}
        <div className="mt-5">
          <div
            ref={tabBarRef}
            className="relative inline-flex items-center gap-0.5 overflow-x-auto rounded-full bg-muted p-1 scrollbar-none"
            onMouseLeave={() => setHoverPill((p) => ({ ...p, visible: false }))}
          >
            {/* Ghost hover pill */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute top-1 h-[calc(100%-8px)] rounded-full bg-background/70"
              animate={{ x: hoverPill.x, width: hoverPill.width, opacity: hoverPill.visible ? 1 : 0 }}
              transition={SPRING_HOVER}
            />

            {CATEGORY_TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  aria-pressed={active}
                  onMouseEnter={(e) => handleTabHover(e.currentTarget)}
                  className="relative flex flex-shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 font-sans text-[12px] font-semibold transition-colors"
                >
                  <AnimatePresence initial={false}>
                    {active && (
                      <motion.div
                        key="active-tab"
                        layoutId="fleet-active-tab"
                        className="absolute inset-0 rounded-full"
                        style={{ background: "var(--accent)" }}
                        transition={SPRING_HOVER}
                      />
                    )}
                  </AnimatePresence>
                  <Icon
                    className="relative z-10 size-3.5 shrink-0"
                    style={{ color: active ? "var(--accent-foreground)" : "var(--muted-foreground)" }}
                    aria-hidden="true"
                  />
                  <span
                    className="relative z-10 whitespace-nowrap"
                    style={{ color: active ? "var(--accent-foreground)" : "var(--muted-foreground)" }}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Agent grid ──────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto border-t border-border/40 px-8 py-6">
        {filteredSections.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <PiMagnifyingGlass className="mb-3 size-10 text-muted-foreground/30" />
            <p className="font-display text-[16px] font-semibold text-foreground">No agents found</p>
            <p className="mt-1 font-sans text-[13px] text-muted-foreground">
              Try adjusting your search or filter
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {filteredSections.map((section) => (
              <div key={section.id}>
                <SectionHeader section={section} total={section.agents.length} />
                <div className="grid grid-cols-3 gap-3 2xl:grid-cols-4">
                  <AnimatePresence mode="popLayout">
                    {section.agents.map((agent) => (
                      <AgentCard key={agent.id} agent={agent} onChange={handleToggle} />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
