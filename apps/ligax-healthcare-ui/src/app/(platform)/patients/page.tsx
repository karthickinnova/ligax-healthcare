"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiMagnifyingGlass, PiX, PiArrowRight, PiWarning,
  PiHeartbeat, PiDropHalf, PiThermometer, PiUserCircle,
  PiFlask, PiStethoscope, PiPulse, PiPlus, PiFunnel,
  PiCaretUpDown, PiCaretUp, PiCaretDown,
} from "react-icons/pi";
import {
  MOCK_PATIENTS, STATUS_LABEL, STATUS_COLOR, type Patient, type PatientStatus,
} from "@/lib/mock-patients";
import { PANEL_SPRING } from "@/lib/motion";
import Link from "next/link";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function age(dob: string) {
  const d = new Date(dob);
  const y = new Date().getFullYear() - d.getFullYear();
  return y;
}

function vitalFlag(v: Patient["currentVitals"]) {
  if (v.spo2 < 90 || v.hr > 130 || v.sbp < 90 || v.temp > 39.0 || v.rr > 25) return "critical";
  if (v.spo2 < 95 || v.hr > 110 || v.sbp < 100 || v.sbp > 160 || v.temp > 38.5) return "warning";
  return "normal";
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  "oklch(0.55 0.15 250)", "oklch(0.55 0.14 170)", "oklch(0.60 0.16 300)",
  "oklch(0.58 0.16 38)",  "oklch(0.52 0.12 220)", "oklch(0.54 0.14 150)",
];

function PatientAvatar({ p }: { p: Patient }) {
  const idx = (p.mrn.charCodeAt(4) || 0) % AVATAR_COLORS.length;
  const initials = `${p.firstName[0]}${p.lastName[0]}`;
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-[12px] font-black text-white select-none"
      style={{ background: AVATAR_COLORS[idx] }}>
      {initials}
    </span>
  );
}

// ─── Vital badge ─────────────────────────────────────────────────────────────

function VitalBadge({ label, value, unit, flag }: { label: string; value: number; unit: string; flag: string }) {
  const color = flag === "critical" ? "oklch(0.55 0.22 27)" : flag === "warning" ? "oklch(0.62 0.16 38)" : "var(--muted-foreground)";
  return (
    <div className="flex flex-col items-center gap-0">
      <span className="font-mono text-[11px] font-bold tabular-nums" style={{ color }}>{value}<span className="font-sans text-[9px] font-normal opacity-70">{unit}</span></span>
      <span className="font-sans text-[8px] uppercase tracking-[0.1em] text-muted-foreground/50">{label}</span>
    </div>
  );
}

// ─── Status pill ─────────────────────────────────────────────────────────────

function StatusPill({ status }: { status: PatientStatus }) {
  const color = STATUS_COLOR[status];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-[9.5px] font-bold uppercase tracking-[0.1em]"
      style={{ background: `color-mix(in oklch, ${color} 15%, var(--card))`, color }}>
      {status === "icu" || status === "emergency" ? <PiWarning className="size-2.5" /> : <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />}
      {STATUS_LABEL[status]}
    </span>
  );
}

// ─── Allergy pill ─────────────────────────────────────────────────────────────

function AllergyFlag({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[9px] font-bold"
      style={{ background: "oklch(0.55 0.22 27 / 0.12)", color: "oklch(0.55 0.22 27)" }}>
      ⚠ {count} Allergy{count > 1 ? "s" : ""}
    </span>
  );
}

// ─── KPI card ────────────────────────────────────────────────────────────────

function KpiCard({ label, value, sub, accent }: { label: string; value: number | string; sub: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl bg-card p-5">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">{label}</p>
      <p className="mt-2 font-display text-[32px] font-black leading-none tracking-[-0.04em]"
        style={{ color: accent ? "var(--accent)" : "var(--foreground)" }}>
        {value}
      </p>
      <p className="mt-1 font-sans text-[11px] text-muted-foreground">{sub}</p>
    </div>
  );
}

// ─── Sort control ────────────────────────────────────────────────────────────

type SortKey = "name" | "age" | "status" | "ward" | "physician";

// ─── Main page ────────────────────────────────────────────────────────────────

const STATUS_TABS: { key: "all" | PatientStatus; label: string }[] = [
  { key: "all",         label: "All"         },
  { key: "icu",         label: "ICU"         },
  { key: "emergency",   label: "Emergency"   },
  { key: "admitted",    label: "Admitted"    },
  { key: "observation", label: "Observation" },
  { key: "opd",         label: "OPD"         },
  { key: "discharged",  label: "Discharged"  },
];

export default function PatientsPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [statusTab, setStatusTab] = useState<"all" | PatientStatus>("all");
  const [sortKey, setSortKey] = useState<SortKey>("status");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [hoverRow, setHoverRow] = useState<string | null>(null);

  const patients = useMemo(() => {
    let list = MOCK_PATIENTS.filter(p => {
      const matchQ = !q || [p.firstName, p.lastName, p.mrn, p.id,
        p.attendingPhysician, p.diagnoses[0]?.description].some(
        f => f?.toLowerCase().includes(q.toLowerCase()));
      const matchStatus = statusTab === "all" || p.status === statusTab;
      return matchQ && matchStatus;
    });

    list = [...list].sort((a, b) => {
      let va: string | number = 0, vb: string | number = 0;
      if (sortKey === "name")      { va = `${a.lastName}${a.firstName}`; vb = `${b.lastName}${b.firstName}`; }
      if (sortKey === "age")       { va = a.age; vb = b.age; }
      if (sortKey === "status")    { va = a.status; vb = b.status; }
      if (sortKey === "ward")      { va = a.ward ?? ""; vb = b.ward ?? ""; }
      if (sortKey === "physician") { va = a.attendingPhysician; vb = b.attendingPhysician; }
      const cmp = va < vb ? -1 : va > vb ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });

    return list;
  }, [q, statusTab, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
  }

  const counts = useMemo(() => ({
    total:   MOCK_PATIENTS.length,
    icu:     MOCK_PATIENTS.filter(p => p.status === "icu").length,
    admitted:MOCK_PATIENTS.filter(p => p.status === "admitted" || p.status === "observation").length,
    opd:     MOCK_PATIENTS.filter(p => p.status === "opd").length,
    critical:MOCK_PATIENTS.filter(p => vitalFlag(p.currentVitals) === "critical").length,
  }), []);

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <PiCaretUpDown className="size-3 opacity-30" />;
    return sortDir === "asc" ? <PiCaretUp className="size-3" style={{ color: "var(--accent)" }} /> : <PiCaretDown className="size-3" style={{ color: "var(--accent)" }} />;
  }

  function ColHead({ label, k }: { label: string; k: SortKey }) {
    return (
      <button onClick={() => toggleSort(k)}
        className="flex items-center gap-1 font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/40 hover:text-foreground/70 transition-colors">
        {label}<SortIcon k={k} />
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Dashboard › Patients</p>
          <h1 className="mt-1 font-display text-[28px] font-black leading-none tracking-[-0.04em] text-foreground">Patient Management</h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">Clinical census — all active patient records</p>
        </div>
        <Link href="/patients/register"
          className="flex items-center gap-2 rounded-full px-5 py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110"
          style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
          <PiPlus className="size-4" /> Register Patient
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <KpiCard label="Total Patients" value={counts.total} sub="All active records" />
        <KpiCard label="ICU / Critical" value={counts.icu} sub="Intensive care units" accent />
        <KpiCard label="Admitted" value={counts.admitted} sub="Inpatient + Observation" />
        <KpiCard label="Abnormal Vitals" value={counts.critical} sub="Require immediate review" />
      </div>

      {/* Status tabs + search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Status tabs */}
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map(t => {
            const active = statusTab === t.key;
            const cnt = t.key === "all" ? MOCK_PATIENTS.length : MOCK_PATIENTS.filter(p => p.status === t.key).length;
            return (
              <button key={t.key} onClick={() => setStatusTab(t.key)}
                className="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-sans text-[11px] font-semibold transition-all"
                style={active
                  ? { background: "var(--foreground)", color: "var(--background)", borderColor: "var(--foreground)" }
                  : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}
              >
                {t.label}
                <span className="font-mono text-[9px] opacity-60">{cnt}</span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 overflow-hidden rounded-xl border border-border/50 bg-background px-3 py-2 focus-within:border-foreground/40 transition-colors min-w-[260px]">
          <PiMagnifyingGlass className="size-4 shrink-0 text-muted-foreground" />
          <input value={q} onChange={e => setQ(e.target.value)}
            placeholder="Search by name, MRN, diagnosis, physician…"
            className="flex-1 bg-transparent font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
          />
          {q && <button onClick={() => setQ("")} className="text-muted-foreground hover:text-foreground"><PiX className="size-4" /></button>}
        </div>
      </div>

      {/* Patient table */}
      <div className="overflow-hidden rounded-2xl border border-border/50 bg-card">
        {/* Table head */}
        <div className="grid items-center gap-3 border-b border-border/40 px-5 py-3"
          style={{ gridTemplateColumns: "2.4fr 1fr 2fr 1.6fr 1.4fr 1.2fr 80px" }}>
          <ColHead label="Patient" k="name" />
          <ColHead label="Status" k="status" />
          <div className="font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/40">Primary Diagnosis</div>
          <div className="font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/40">Current Vitals</div>
          <ColHead label="Ward / Bed" k="ward" />
          <ColHead label="Physician" k="physician" />
          <div />
        </div>

        {/* Rows */}
        <AnimatePresence initial={false}>
          {patients.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <PiUserCircle className="size-10 text-muted-foreground/30" />
              <p className="font-sans text-[13px] font-semibold text-muted-foreground">No patients match current filters</p>
            </div>
          ) : patients.map((p, idx) => {
            const vf = vitalFlag(p.currentVitals);
            const isHovered = hoverRow === p.id;
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                onClick={() => router.push(`/patients/${p.id}`)}
                onMouseEnter={() => setHoverRow(p.id)}
                onMouseLeave={() => setHoverRow(null)}
                className="grid cursor-pointer items-center gap-3 border-b border-border/30 px-5 py-3.5 last:border-0 transition-colors"
                style={{
                  gridTemplateColumns: "2.4fr 1fr 2fr 1.6fr 1.4fr 1.2fr 80px",
                  background: isHovered ? "var(--muted)" : "transparent",
                }}
              >
                {/* Patient info */}
                <div className="flex items-center gap-3 min-w-0">
                  <PatientAvatar p={p} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-sans text-[13px] font-semibold text-foreground truncate">
                        {p.firstName} {p.lastName}
                      </p>
                      <AllergyFlag count={p.allergies.length} />
                    </div>
                    <p className="font-mono text-[10px] text-muted-foreground truncate">
                      {p.mrn} · {p.age}y {p.gender} · {p.bloodGroup}
                    </p>
                  </div>
                </div>

                {/* Status */}
                <StatusPill status={p.status} />

                {/* Primary diagnosis */}
                <div className="min-w-0">
                  <p className="font-sans text-[11.5px] font-semibold text-foreground truncate leading-tight">
                    {p.diagnoses[0]?.description ?? "—"}
                  </p>
                  <p className="font-mono text-[9.5px] text-muted-foreground">{p.diagnoses[0]?.icd10}</p>
                </div>

                {/* Vitals */}
                <div className="flex items-center gap-3">
                  <VitalBadge label="HR" value={p.currentVitals.hr} unit="bpm" flag={p.currentVitals.hr > 110 || p.currentVitals.hr < 50 ? "warning" : "normal"} />
                  <VitalBadge label="SpO₂" value={p.currentVitals.spo2} unit="%" flag={p.currentVitals.spo2 < 90 ? "critical" : p.currentVitals.spo2 < 95 ? "warning" : "normal"} />
                  <VitalBadge label="BP" value={p.currentVitals.sbp} unit={`/${p.currentVitals.dbp}`} flag={p.currentVitals.sbp > 160 || p.currentVitals.sbp < 90 ? "warning" : "normal"} />
                  {vf !== "normal" && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full"
                      style={{ background: vf === "critical" ? "oklch(0.55 0.22 27)" : "oklch(0.62 0.16 38)" }}>
                      <PiWarning className="size-2.5 text-white" />
                    </span>
                  )}
                </div>

                {/* Ward / Bed */}
                <div>
                  {p.ward ? (
                    <>
                      <p className="font-sans text-[11.5px] font-semibold text-foreground">{p.ward}</p>
                      <p className="font-mono text-[9.5px] text-muted-foreground">{p.bed}</p>
                    </>
                  ) : <span className="font-sans text-[11px] text-muted-foreground/50">OPD / Outpatient</span>}
                </div>

                {/* Physician */}
                <div className="min-w-0">
                  <p className="font-sans text-[11px] text-foreground truncate">{p.attendingPhysician}</p>
                  <p className="font-sans text-[9.5px] text-muted-foreground truncate">{p.attendingSpecialty}</p>
                </div>

                {/* Action */}
                <div className="flex justify-end">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full transition-all"
                    style={isHovered
                      ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                      : { color: "var(--muted-foreground)" }}>
                    <PiArrowRight className="size-3.5" />
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Footer count */}
      <p className="font-sans text-[10.5px] text-muted-foreground/50 text-right">
        Showing {patients.length} of {MOCK_PATIENTS.length} patients
      </p>
    </div>
  );
}
