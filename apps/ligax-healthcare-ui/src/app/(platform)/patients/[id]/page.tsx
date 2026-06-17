"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, ReferenceLine,
} from "recharts";
import {
  PiArrowLeft, PiWarning, PiHeartbeat, PiThermometer,
  PiDropHalf, PiPulse, PiFlask, PiPill, PiStethoscope,
  PiCalendar, PiRadioactive, PiClipboardText, PiNoteBlank,
  PiCheckCircle, PiXCircle, PiClock, PiArrowUp, PiArrowDown,
  PiMinus, PiUserCircle, PiPrinter, PiBed, PiPhone,
} from "react-icons/pi";
import { getPatientById, STATUS_LABEL, STATUS_COLOR, FLAG_COLOR, type Patient } from "@/lib/mock-patients";
import { PANEL_SPRING, POP_SPRING } from "@/lib/motion";

// ─── Tab definition ───────────────────────────────────────────────────────────

type Tab = "overview" | "vitals" | "encounters" | "medications" | "labs" | "imaging" | "notes";

const TABS: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "overview",    label: "Overview",     icon: PiUserCircle   },
  { key: "vitals",      label: "Vitals",       icon: PiHeartbeat    },
  { key: "encounters",  label: "Encounters",   icon: PiCalendar     },
  { key: "medications", label: "Medications",  icon: PiPill         },
  { key: "labs",        label: "Labs",         icon: PiFlask        },
  { key: "imaging",     label: "Imaging",      icon: PiRadioactive  },
  { key: "notes",       label: "Notes",        icon: PiNoteBlank    },
];

// ─── Atoms ────────────────────────────────────────────────────────────────────

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">{children}</p>;
}

function SectionCard({ title, children, action }: { title?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-card p-6">
      {title && (
        <div className="mb-4 flex items-center justify-between">
          <Eyebrow>{title}</Eyebrow>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const color = STATUS_COLOR[status as keyof typeof STATUS_COLOR] ?? "var(--muted-foreground)";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-[9.5px] font-bold uppercase tracking-[0.1em]"
      style={{ background: `color-mix(in oklch, ${color} 15%, var(--card))`, color }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {STATUS_LABEL[status as keyof typeof STATUS_LABEL] ?? status}
    </span>
  );
}

function LabFlagBadge({ flag }: { flag?: string }) {
  if (!flag || flag === "N") return null;
  const color = FLAG_COLOR[flag as keyof typeof FLAG_COLOR] ?? "var(--muted-foreground)";
  return (
    <span className="ml-2 inline-flex h-4 w-6 items-center justify-center rounded font-mono text-[8.5px] font-bold"
      style={{ background: `color-mix(in oklch, ${color} 18%, var(--card))`, color }}>
      {flag}
    </span>
  );
}

function TrendIcon({ trend }: { trend?: string }) {
  if (trend === "up")   return <PiArrowUp className="size-3 text-red-400" />;
  if (trend === "down") return <PiArrowDown className="size-3 text-green-400" />;
  return <PiMinus className="size-3 text-muted-foreground/40" />;
}

function AllergyBadge({ allergen, severity }: { allergen: string; severity: string }) {
  const color = severity === "anaphylaxis" ? "oklch(0.50 0.22 27)" : severity === "severe" ? "oklch(0.58 0.18 35)" : "oklch(0.62 0.14 50)";
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[10px] font-bold"
      style={{ background: `color-mix(in oklch, ${color} 14%, var(--card))`, color }}>
      ⚠ {allergen}
    </span>
  );
}

// ─── Vital tile ───────────────────────────────────────────────────────────────

function VitalTile({ icon: Icon, label, value, unit, sub, alert }: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  label: string; value: number | string; unit: string; sub?: string; alert?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-card p-5" style={alert ? { borderLeft: "3px solid oklch(0.55 0.22 27)" } : {}}>
      <div className="flex items-center justify-between">
        <Eyebrow>{label}</Eyebrow>
        <Icon className="size-4 text-muted-foreground/40" style={alert ? { color: "oklch(0.55 0.22 27)" } : {}} />
      </div>
      <p className="mt-3 font-mono text-[28px] font-black leading-none tabular-nums" style={{ color: alert ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>
        {value}<span className="ml-1 font-sans text-[13px] font-normal text-muted-foreground">{unit}</span>
      </p>
      {sub && <p className="mt-1 font-sans text-[10px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

// ─── Vitals chart ────────────────────────────────────────────────────────────

function VitalsChart({ data, dataKey, label, color, refLines }: {
  data: { ts: string; [k: string]: number | string | undefined }[];
  dataKey: string; label: string; color: string;
  refLines?: { value: number; label: string; color: string }[];
}) {
  const formatted = data.map(d => ({
    ...d,
    time: new Date(d.ts).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false }),
  }));
  return (
    <div className="rounded-2xl bg-card p-5">
      <Eyebrow>{label} — 24h Trend</Eyebrow>
      <div className="mt-4 h-36">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={formatted} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.25} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="time" tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={5} />
            <YAxis tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 11, fontFamily: "var(--font-mono)" }}
              labelStyle={{ color: "var(--muted-foreground)", fontSize: 9 }}
            />
            {refLines?.map(rl => <ReferenceLine key={rl.value} y={rl.value} stroke={rl.color} strokeDasharray="4 2" label={{ value: rl.label, fill: rl.color, fontSize: 8 }} />)}
            <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} fill={`url(#grad-${dataKey})`} dot={false} activeDot={{ r: 4, fill: color }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ─── Overview tab ─────────────────────────────────────────────────────────────

function OverviewTab({ p }: { p: Patient }) {
  return (
    <div className="grid grid-cols-3 gap-5">
      {/* Diagnoses */}
      <SectionCard title="Active Diagnoses">
        <div className="space-y-3">
          {p.diagnoses.map((d, i) => (
            <div key={i} className="flex items-start gap-3 rounded-xl border border-border/40 p-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[8px] font-bold"
                style={{ background: d.type === "primary" ? "var(--accent)" : "var(--muted)", color: d.type === "primary" ? "var(--accent-foreground)" : "var(--muted-foreground)" }}>
                {d.type === "primary" ? "1°" : d.type === "secondary" ? "2°" : "Cx"}
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-sans text-[12px] font-semibold text-foreground leading-snug">{d.description}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="font-mono text-[9.5px] text-muted-foreground">{d.icd10}</span>
                  <span className="h-1 w-1 rounded-full bg-border" />
                  <span className="font-sans text-[9px] text-muted-foreground capitalize">{d.status}</span>
                  <span className="h-1 w-1 rounded-full bg-border" />
                  <span className="font-sans text-[9px] text-muted-foreground">since {d.onsetDate}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Allergies + Social */}
      <div className="space-y-5">
        <SectionCard title="Allergies & Alerts">
          {p.allergies.length === 0 ? (
            <p className="flex items-center gap-2 font-sans text-[12px] text-muted-foreground">
              <PiCheckCircle className="size-4 text-green-400" /> NKDA – No known drug allergies
            </p>
          ) : (
            <div className="space-y-2">
              {p.allergies.map((a, i) => (
                <div key={i} className="rounded-xl border border-border/40 p-3">
                  <div className="flex items-center justify-between">
                    <p className="font-sans text-[12px] font-bold text-foreground">{a.allergen}</p>
                    <AllergyBadge allergen={a.severity} severity={a.severity} />
                  </div>
                  <p className="mt-0.5 font-sans text-[10.5px] text-muted-foreground">{a.type} · {a.reaction}</p>
                  {a.verified && <p className="mt-1 font-sans text-[9px] text-green-400">✓ Verified</p>}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Social History">
          <div className="space-y-2">
            {[
              { k: "Smoking",   v: p.socialHistory.smoking  },
              { k: "Alcohol",   v: p.socialHistory.alcohol  },
              { k: "Exercise",  v: p.socialHistory.exercise },
              { k: "Diet",      v: p.socialHistory.diet     },
            ].map(({ k, v }) => (
              <div key={k} className="flex items-start justify-between gap-2 border-b border-border/30 py-1.5 last:border-0">
                <span className="font-sans text-[9px] font-bold uppercase tracking-[0.1em] text-foreground/40 shrink-0">{k}</span>
                <span className="font-sans text-[11px] text-right text-foreground">{v}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* History */}
      <div className="space-y-5">
        <SectionCard title="Medical History">
          <ul className="space-y-1.5">
            {p.medicalHistory.map((h, i) => <li key={i} className="flex items-start gap-2 font-sans text-[11.5px] text-foreground"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/40" />{h}</li>)}
          </ul>
        </SectionCard>
        <SectionCard title="Surgical History">
          {p.surgicalHistory.length === 0
            ? <p className="font-sans text-[12px] text-muted-foreground">No prior surgeries</p>
            : <ul className="space-y-1.5">{p.surgicalHistory.map((h, i) => <li key={i} className="flex items-start gap-2 font-sans text-[11.5px] text-foreground"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/40" />{h}</li>)}</ul>
          }
        </SectionCard>
        <SectionCard title="Family History">
          {p.familyHistory.length === 0
            ? <p className="font-sans text-[12px] text-muted-foreground">Not documented</p>
            : <ul className="space-y-1.5">{p.familyHistory.map((h, i) => <li key={i} className="flex items-start gap-2 font-sans text-[11.5px] text-foreground"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/40" />{h}</li>)}</ul>
          }
        </SectionCard>
      </div>
    </div>
  );
}

// ─── Vitals tab ───────────────────────────────────────────────────────────────

function VitalsTab({ p }: { p: Patient }) {
  const v = p.currentVitals;
  return (
    <div className="space-y-5">
      {/* Current vitals grid */}
      <div className="grid grid-cols-4 gap-4 sm:grid-cols-8">
        <div className="col-span-2">
          <VitalTile icon={PiHeartbeat} label="Heart Rate" value={v.hr} unit="bpm" sub={v.hr > 100 ? "Tachycardia" : v.hr < 60 ? "Bradycardia" : "Normal sinus"} alert={v.hr > 120 || v.hr < 50} />
        </div>
        <div className="col-span-2">
          <VitalTile icon={PiPulse} label="Blood Pressure" value={`${v.sbp}/${v.dbp}`} unit="mmHg" sub={v.sbp > 140 ? "Stage 2 HTN" : v.sbp > 130 ? "Stage 1 HTN" : v.sbp < 90 ? "Hypotension" : "Normal"} alert={v.sbp > 180 || v.sbp < 90} />
        </div>
        <div className="col-span-2">
          <VitalTile icon={PiDropHalf} label="SpO₂" value={v.spo2} unit="%" sub={v.spo2 < 90 ? "Critical hypoxia" : v.spo2 < 95 ? "Hypoxemia" : "Normal"} alert={v.spo2 < 90} />
        </div>
        <div className="col-span-2">
          <VitalTile icon={PiThermometer} label="Temperature" value={v.temp} unit="°C" sub={v.temp > 38.5 ? "Fever" : v.temp > 37.5 ? "Low-grade fever" : v.temp < 36.0 ? "Hypothermia" : "Afebrile"} alert={v.temp > 39.0 || v.temp < 35.0} />
        </div>
        <div className="col-span-2">
          <VitalTile icon={PiStethoscope} label="Resp Rate" value={v.rr} unit="/min" sub={v.rr > 20 ? "Tachypnea" : v.rr < 12 ? "Bradypnea" : "Normal"} alert={v.rr > 25 || v.rr < 10} />
        </div>
        <div className="col-span-2">
          <VitalTile icon={PiNoteBlank} label="GCS" value={`${v.gcs}/15`} unit="" sub={v.gcs < 9 ? "Severe coma" : v.gcs < 13 ? "Moderate" : v.gcs < 15 ? "Mild" : "Alert"} alert={v.gcs < 13} />
        </div>
        <div className="col-span-2">
          <VitalTile icon={PiWarning} label="Pain Score" value={`${v.pain}/10`} unit="" sub={v.pain > 7 ? "Severe" : v.pain > 4 ? "Moderate" : v.pain > 0 ? "Mild" : "None"} alert={v.pain > 7} />
        </div>
        {v.weight && (
          <div className="col-span-2">
            <VitalTile icon={PiUserCircle} label="Weight / BMI" value={v.weight} unit={`kg  (${v.bmi})`} sub={v.bmi! > 30 ? "Obese" : v.bmi! > 25 ? "Overweight" : "Normal"} />
          </div>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-5">
        <VitalsChart data={p.vitalsHistory} dataKey="hr" label="Heart Rate" color="oklch(0.70 0.20 35)"
          refLines={[{ value: 100, label: "100", color: "oklch(0.62 0.16 38)" }, { value: 60, label: "60", color: "oklch(0.55 0.15 250)" }]}
        />
        <VitalsChart data={p.vitalsHistory} dataKey="sbp" label="Systolic BP" color="oklch(0.55 0.15 250)"
          refLines={[{ value: 140, label: "140", color: "oklch(0.62 0.16 38)" }, { value: 90, label: "90", color: "oklch(0.55 0.22 27)" }]}
        />
        <VitalsChart data={p.vitalsHistory} dataKey="spo2" label="SpO₂" color="oklch(0.50 0.12 170)"
          refLines={[{ value: 95, label: "95%", color: "oklch(0.62 0.16 38)" }]}
        />
        <VitalsChart data={p.vitalsHistory} dataKey="temp" label="Temperature (°C)" color="oklch(0.60 0.13 60)"
          refLines={[{ value: 38.5, label: "38.5°", color: "oklch(0.62 0.16 38)" }]}
        />
      </div>
    </div>
  );
}

// ─── Encounters tab ───────────────────────────────────────────────────────────

function EncountersTab({ p }: { p: Patient }) {
  const [openId, setOpenId] = useState<string | null>(p.encounters[0]?.id ?? null);
  return (
    <div className="space-y-4">
      {p.encounters.map(enc => {
        const isOpen = openId === enc.id;
        return (
          <div key={enc.id} className="overflow-hidden rounded-2xl border border-border/50 bg-card">
            <button onClick={() => setOpenId(isOpen ? null : enc.id)}
              className="flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-muted">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-sans text-[10px] font-bold"
                style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--card))", color: "var(--accent)" }}>
                {enc.type.split(" ")[0].slice(0, 3).toUpperCase()}
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-sans text-[13px] font-bold text-foreground">{enc.date} — {enc.type}</p>
                <p className="font-sans text-[11px] text-muted-foreground truncate">{enc.chiefComplaint}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-sans text-[11px] text-foreground">{enc.physician}</p>
                <p className="font-sans text-[9.5px] text-muted-foreground">{enc.specialty}</p>
              </div>
              <PiArrowLeft className={`size-4 shrink-0 text-muted-foreground transition-transform ${isOpen ? "-rotate-90" : "rotate-180"}`} />
            </button>
            <AnimatePresence>
              {isOpen && (
                <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
                  transition={{ duration: 0.2 }} className="overflow-hidden">
                  <div className="grid grid-cols-2 gap-x-8 gap-y-5 border-t border-border/40 px-6 pb-6 pt-5">
                    {[
                      { k: "S — Subjective (Chief Complaint & History)", v: enc.subjective },
                      { k: "O — Objective (Examination Findings)",      v: enc.objective  },
                      { k: "A — Assessment (Diagnosis)",                v: enc.assessment },
                      { k: "P — Plan",                                  v: enc.plan       },
                    ].map(({ k, v }) => (
                      <div key={k}>
                        <p className="mb-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k}</p>
                        <p className="font-sans text-[12px] leading-relaxed text-foreground">{v}</p>
                      </div>
                    ))}
                    {enc.duration && (
                      <div className="col-span-2 flex items-center gap-2 border-t border-border/30 pt-3">
                        <PiClock className="size-3.5 text-muted-foreground/50" />
                        <span className="font-sans text-[10.5px] text-muted-foreground">Consultation duration: {enc.duration}</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

// ─── Medications tab ──────────────────────────────────────────────────────────

function MedicationsTab({ p }: { p: Patient }) {
  const active = p.medications.filter(m => m.status === "active");
  const other  = p.medications.filter(m => m.status !== "active");

  function MedRow({ m }: { m: typeof p.medications[0] }) {
    const statusColor = m.status === "active" ? "oklch(0.50 0.12 170)" : m.status === "held" ? "oklch(0.62 0.16 38)" : "var(--muted-foreground)";
    return (
      <div className="grid items-center gap-4 rounded-xl border border-border/40 px-4 py-3"
        style={{ gridTemplateColumns: "2.5fr 1fr 1fr 1fr 1.5fr 100px" }}>
        <div>
          <p className="font-sans text-[13px] font-bold text-foreground">{m.name}</p>
          <p className="font-sans text-[10px] text-muted-foreground">{m.genericName}</p>
        </div>
        <div>
          <p className="font-mono text-[12px] font-semibold text-foreground">{m.dose}</p>
          <p className="font-sans text-[9.5px] text-muted-foreground">{m.route}</p>
        </div>
        <p className="font-sans text-[11.5px] text-foreground">{m.frequency}</p>
        <div>
          <p className="font-sans text-[11px] text-foreground truncate">{m.prescriber.replace("Dr. ", "")}</p>
          <p className="font-sans text-[9.5px] text-muted-foreground">{m.startDate}</p>
        </div>
        <p className="font-sans text-[10.5px] text-muted-foreground leading-snug">{m.indication}</p>
        <span className="flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[9px] font-bold uppercase tracking-[0.1em]"
          style={{ background: `color-mix(in oklch, ${statusColor} 14%, var(--card))`, color: statusColor }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: statusColor }} />
          {m.status}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Eyebrow>Active Medications ({active.length})</Eyebrow>
        <div className="mt-3 space-y-2">
          {/* Column headers */}
          <div className="grid gap-4 px-4 py-1.5" style={{ gridTemplateColumns: "2.5fr 1fr 1fr 1fr 1.5fr 100px" }}>
            {["Drug / Generic", "Dose / Route", "Frequency", "Prescriber", "Indication", "Status"].map(h => (
              <span key={h} className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</span>
            ))}
          </div>
          {active.map((m, i) => <MedRow key={i} m={m} />)}
        </div>
      </div>
      {other.length > 0 && (
        <div>
          <Eyebrow>Held / Discontinued ({other.length})</Eyebrow>
          <div className="mt-3 space-y-2">
            {other.map((m, i) => <MedRow key={i} m={m} />)}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Labs tab ─────────────────────────────────────────────────────────────────

function LabsTab({ p }: { p: Patient }) {
  return (
    <div className="space-y-5">
      {p.labPanels.map((panel, pi) => (
        <SectionCard key={pi} title={`${panel.category} — ${panel.collectedAt}`}>
          <div className="space-y-1">
            {/* Header */}
            <div className="grid gap-4 px-2 py-1.5" style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr 60px" }}>
              {["Test", "Result", "Reference", "Unit", "Trend"].map(h => (
                <span key={h} className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</span>
              ))}
            </div>
            {panel.results.map((r, ri) => {
              const isNum = typeof r.value === "number";
              const flagColor = r.flag && r.flag !== "N" ? FLAG_COLOR[r.flag as keyof typeof FLAG_COLOR] : undefined;
              const low  = isNum && r.refLow  !== undefined && (r.value as number) < r.refLow;
              const high = isNum && r.refHigh !== undefined && (r.value as number) > r.refHigh;
              return (
                <div key={ri}
                  className="grid items-center gap-4 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/40"
                  style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr 60px", background: ri % 2 === 0 ? "transparent" : "var(--muted)/20" }}>
                  <p className="font-sans text-[12.5px] font-semibold text-foreground">{r.test}</p>
                  <div className="flex items-center">
                    <p className="font-mono text-[13px] font-bold tabular-nums"
                      style={{ color: flagColor ?? "var(--foreground)" }}>
                      {r.value}
                    </p>
                    <LabFlagBadge flag={r.flag} />
                  </div>
                  <p className="font-mono text-[10.5px] text-muted-foreground">
                    {r.refLow !== undefined && r.refHigh !== undefined ? `${r.refLow}–${r.refHigh}` : r.refLow !== undefined ? `≥${r.refLow}` : r.refHigh !== undefined ? `≤${r.refHigh}` : "—"}
                  </p>
                  <p className="font-mono text-[10.5px] text-muted-foreground">{r.unit}</p>
                  <TrendIcon trend={r.trend} />
                </div>
              );
            })}
          </div>
        </SectionCard>
      ))}
    </div>
  );
}

// ─── Imaging tab ──────────────────────────────────────────────────────────────

function ImagingTab({ p }: { p: Patient }) {
  return (
    <div className="space-y-4">
      {p.imaging.map(img => (
        <div key={img.id} className="rounded-2xl border border-border/50 bg-card p-6">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div className="flex items-center gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-sans text-[10px] font-bold"
                style={{ background: "color-mix(in oklch, var(--accent) 10%, var(--card))", color: "var(--accent)" }}>
                {img.modality.split("-")[0].slice(0, 3)}
              </span>
              <div>
                <p className="font-display text-[15px] font-black tracking-[-0.02em] text-foreground">{img.modality} — {img.region}</p>
                <p className="font-sans text-[10.5px] text-muted-foreground">{img.date} · {img.radiologist}</p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-[9.5px] font-bold"
              style={img.status === "final"
                ? { background: "color-mix(in oklch, oklch(0.50 0.12 170) 14%, var(--card))", color: "oklch(0.50 0.12 170)" }
                : { background: "var(--muted)", color: "var(--muted-foreground)" }}>
              {img.status === "final" ? <PiCheckCircle className="size-3" /> : <PiClock className="size-3" />}
              {img.status.charAt(0).toUpperCase() + img.status.slice(1)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-x-8 gap-y-4">
            <div>
              <Eyebrow>Indication</Eyebrow>
              <p className="mt-2 font-sans text-[12px] text-foreground">{img.indication}</p>
            </div>
            <div>
              <Eyebrow>Findings</Eyebrow>
              <p className="mt-2 font-sans text-[12px] text-foreground leading-relaxed">{img.findings}</p>
            </div>
            <div>
              <Eyebrow>Impression</Eyebrow>
              <p className="mt-2 font-sans text-[12.5px] font-semibold text-foreground leading-relaxed"
                style={{ borderLeft: "3px solid var(--accent)", paddingLeft: "12px" }}>
                {img.impression}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Notes placeholder ────────────────────────────────────────────────────────

function NotesTab({ p }: { p: Patient }) {
  return (
    <SectionCard title="Clinical Notes">
      <div className="space-y-4">
        <div className="rounded-2xl border border-border/50 bg-muted/20 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="font-sans text-[12px] font-bold text-foreground">Progress Note — {new Date().toLocaleDateString()}</p>
              <p className="font-sans text-[10px] text-muted-foreground">{p.attendingPhysician} · {p.attendingSpecialty}</p>
            </div>
            <span className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-muted-foreground/50 rounded-full border border-border/50 px-2.5 py-1">Draft</span>
          </div>
          <textarea
            defaultValue={`Patient ${p.firstName} ${p.lastName} (${p.mrn}) — ${p.age}Y ${p.gender === "M" ? "Male" : "Female"}\n\nAttending: ${p.attendingPhysician}\nDiagnosis: ${p.diagnoses[0]?.description}\n\nProgress:\n`}
            rows={8}
            className="w-full resize-none rounded-xl border border-border/50 bg-background px-4 py-3 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-foreground/40 transition-colors"
          />
          <div className="mt-3 flex justify-end gap-2">
            <button className="rounded-full border border-border/60 px-4 py-1.5 font-sans text-[11px] font-semibold hover:bg-muted transition-colors">Discard</button>
            <button className="rounded-full px-4 py-1.5 font-sans text-[11px] font-bold"
              style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>Save Note</button>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");

  const patient = useMemo(() => getPatientById(decodeURIComponent(id)), [id]);

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
        <PiXCircle className="size-12 text-muted-foreground/30" />
        <p className="font-display text-[20px] font-black text-foreground">Patient Not Found</p>
        <p className="font-sans text-[13px] text-muted-foreground">No record found for ID: {id}</p>
        <button onClick={() => router.back()} className="mt-2 flex items-center gap-2 rounded-full border border-border/60 px-5 py-2.5 font-sans text-[12px] font-semibold hover:bg-muted">
          <PiArrowLeft className="size-4" /> Back to Patients
        </button>
      </div>
    );
  }

  const p = patient;
  const alertAllergies = p.allergies.filter(a => a.severity === "anaphylaxis" || a.severity === "severe");

  return (
    <div className="flex flex-col">

      {/* ── Clinical Header ── */}
      <div className="sticky top-0 z-30 border-b border-border/50 bg-background/95 backdrop-blur-sm">
        <div className="px-8 py-4">
          {/* Breadcrumb */}
          <div className="mb-3 flex items-center gap-2">
            <button onClick={() => router.back()} className="flex items-center gap-1.5 font-sans text-[10px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
              <PiArrowLeft className="size-3.5" /> Patients
            </button>
            <span className="text-border">/</span>
            <span className="font-sans text-[10px] text-foreground">{p.firstName} {p.lastName}</span>
          </div>

          <div className="flex items-start gap-5">
            {/* Avatar */}
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-muted font-display text-[20px] font-black text-foreground">
              {p.firstName[0]}{p.lastName[0]}
            </div>

            {/* Name + IDs */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="font-display text-[22px] font-black leading-none tracking-[-0.03em] text-foreground">
                  {p.firstName} {p.lastName}
                </h1>
                <StatusPill status={p.status} />
                {alertAllergies.map(a => <AllergyBadge key={a.allergen} allergen={a.allergen} severity={a.severity} />)}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-mono text-[11px] text-muted-foreground">{p.mrn}</span>
                <span className="h-3 w-px bg-border/60" />
                <span className="font-sans text-[11px] text-muted-foreground">{p.age}y {p.gender === "M" ? "Male" : p.gender === "F" ? "Female" : "Other"}</span>
                <span className="h-3 w-px bg-border/60" />
                <span className="font-sans text-[11px] text-muted-foreground">DOB: {p.dob}</span>
                <span className="h-3 w-px bg-border/60" />
                <span className="font-sans text-[11px] font-bold text-foreground">{p.bloodGroup}</span>
                {p.ward && <>
                  <span className="h-3 w-px bg-border/60" />
                  <span className="flex items-center gap-1 font-sans text-[11px] text-foreground"><PiBed className="size-3" />{p.ward} — {p.bed}</span>
                </>}
                <span className="h-3 w-px bg-border/60" />
                <span className="flex items-center gap-1 font-sans text-[11px] text-muted-foreground"><PiStethoscope className="size-3" />{p.attendingPhysician}</span>
              </div>
            </div>

            {/* Quick vitals */}
            <div className="hidden sm:flex items-center gap-5 rounded-2xl border border-border/50 bg-card px-5 py-3">
              {[
                { label: "HR", value: `${p.currentVitals.hr}`, unit: "bpm", alert: p.currentVitals.hr > 110 || p.currentVitals.hr < 50 },
                { label: "BP", value: `${p.currentVitals.sbp}/${p.currentVitals.dbp}`, unit: "mmHg", alert: p.currentVitals.sbp > 160 || p.currentVitals.sbp < 90 },
                { label: "SpO₂", value: `${p.currentVitals.spo2}`, unit: "%", alert: p.currentVitals.spo2 < 95 },
                { label: "Temp", value: `${p.currentVitals.temp}`, unit: "°C", alert: p.currentVitals.temp > 38.5 },
              ].map(v => (
                <div key={v.label} className="text-center">
                  <p className="font-mono text-[14px] font-black tabular-nums" style={{ color: v.alert ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>{v.value}<span className="font-sans text-[9px] font-normal text-muted-foreground ml-0.5">{v.unit}</span></p>
                  <p className="font-sans text-[8px] uppercase tracking-[0.15em] text-muted-foreground/50">{v.label}</p>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <button className="flex items-center gap-1.5 rounded-full border border-border/60 px-3.5 py-2 font-sans text-[11px] font-semibold hover:bg-muted transition-colors">
                <PiPrinter className="size-3.5" /> Print
              </button>
              <button className="flex items-center gap-1.5 rounded-full border border-border/60 px-3.5 py-2 font-sans text-[11px] font-semibold hover:bg-muted transition-colors">
                <PiPhone className="size-3.5" /> Contact
              </button>
            </div>
          </div>

          {/* Tab bar */}
          <div className="mt-4 flex items-center gap-1">
            {TABS.map(t => {
              const active = tab === t.key;
              return (
                <button key={t.key} onClick={() => setTab(t.key)}
                  className="flex items-center gap-1.5 rounded-full px-4 py-1.5 font-sans text-[11px] font-semibold transition-all"
                  style={active
                    ? { background: "var(--foreground)", color: "var(--background)" }
                    : { color: "var(--muted-foreground)" }}
                >
                  <t.icon className="size-3.5" />{t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Tab content ── */}
      <div className="px-8 py-6">
        <AnimatePresence mode="wait">
          <motion.div key={tab}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}>
            {tab === "overview"    && <OverviewTab    p={p} />}
            {tab === "vitals"      && <VitalsTab      p={p} />}
            {tab === "encounters"  && <EncountersTab  p={p} />}
            {tab === "medications" && <MedicationsTab p={p} />}
            {tab === "labs"        && <LabsTab        p={p} />}
            {tab === "imaging"     && <ImagingTab     p={p} />}
            {tab === "notes"       && <NotesTab       p={p} />}
          </motion.div>
        </AnimatePresence>
      </div>

    </div>
  );
}
