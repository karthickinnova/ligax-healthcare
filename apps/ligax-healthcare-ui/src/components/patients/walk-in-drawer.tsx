"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiX, PiMagnifyingGlass, PiPlus, PiCheck,
  PiCheckCircle, PiUserPlus,
} from "react-icons/pi";
import { PANEL_SPRING } from "@/lib/motion";
import { searchDiseases, type Disease } from "@/lib/diseases";

// ─── Public types ─────────────────────────────────────────────────────────────

export type WalkInPriority = "routine" | "urgent" | "emergency";
export type WalkInVisitType = "New" | "Follow-up" | "Referral" | "Emergency";

export interface WalkInDoctor {
  name: string;
  room: string;
  specialty: string;
  /** Any status string — e.g. "available" | "consulting" | "break" | "absent" | "off" */
  status: string;
}

export interface WalkInForm {
  patientName: string;
  age: string;
  gender: "M" | "F" | "";
  mrn: string;
  healthId: string;
  mobile: string;
  chiefComplaint: string;
  priority: WalkInPriority;
  doctorName: string;
  visitType: WalkInVisitType;
  isNew: boolean;
}

// ─── Internal constants ───────────────────────────────────────────────────────

interface KnownPatient {
  name: string; age: number; gender: "M" | "F";
  mrn: string; healthId: string; mobile: string;
  lastVisit: string; primaryDr: string;
}

const KNOWN_PATIENTS: KnownPatient[] = [
  { name: "Sunita Varma",      age: 52, gender: "F", mrn: "MRN-11201", healthId: "LX-2024-11201", mobile: "98765 43210", lastVisit: "2026-05-14", primaryDr: "Dr. Kavya Reddy"    },
  { name: "Mohammed Iqbal",    age: 63, gender: "M", mrn: "MRN-11202", healthId: "LX-2024-11202", mobile: "98456 12300", lastVisit: "2026-05-10", primaryDr: "Dr. Aryan Kapoor"   },
  { name: "Kaveri Krishnan",   age: 28, gender: "F", mrn: "MRN-11203", healthId: "LX-2024-11203", mobile: "91234 56789", lastVisit: "2026-04-28", primaryDr: "Dr. Priya Sharma"   },
  { name: "Arun Tiwari",       age: 44, gender: "M", mrn: "MRN-11204", healthId: "LX-2024-11204", mobile: "99887 76655", lastVisit: "2026-05-01", primaryDr: "Dr. Ravi Menon"     },
  { name: "Fathima Begum",     age: 38, gender: "F", mrn: "MRN-11205", healthId: "LX-2024-11205", mobile: "95678 90123", lastVisit: "2026-05-07", primaryDr: "Dr. Suresh Pillai"  },
  { name: "Ananya Sharma",     age: 43, gender: "F", mrn: "MRN-11212", healthId: "LX-2024-11212", mobile: "98001 23456", lastVisit: "2026-05-18", primaryDr: "Dr. Kavya Reddy"    },
  { name: "Liu Wei",           age: 49, gender: "M", mrn: "MRN-11207", healthId: "LX-2024-11207", mobile: "91122 33445", lastVisit: "2026-05-15", primaryDr: "Dr. Ravi Menon"     },
  { name: "Maria Santos",      age: 29, gender: "F", mrn: "MRN-11215", healthId: "LX-2024-11215", mobile: "92345 67890", lastVisit: "2026-05-20", primaryDr: "Dr. Lisa Hernandez" },
  { name: "Carlos Rivera",     age: 58, gender: "M", mrn: "MRN-11214", healthId: "LX-2024-11214", mobile: "93456 78901", lastVisit: "2026-05-12", primaryDr: "Dr. Aryan Kapoor"   },
  { name: "Ramesh Kumar",      age: 68, gender: "M", mrn: "MRN-11209", healthId: "LX-2024-11209", mobile: "94567 89012", lastVisit: "2026-05-19", primaryDr: "Dr. Suresh Pillai"  },
  { name: "Nadia Petrov",      age: 41, gender: "F", mrn: "MRN-11213", healthId: "LX-2024-11213", mobile: "95012 34567", lastVisit: "2026-04-30", primaryDr: "Dr. Deepa Krishnan" },
  { name: "Olusegun Adeyemi",  age: 72, gender: "M", mrn: "MRN-11219", healthId: "LX-2024-11219", mobile: "96789 01234", lastVisit: "2026-05-05", primaryDr: "Dr. Aryan Kapoor"   },
];

const EMPTY_FORM: WalkInForm = {
  patientName: "", age: "", gender: "", mrn: "", healthId: "", mobile: "",
  chiefComplaint: "", priority: "routine",
  doctorName: "", visitType: "Emergency", isNew: true,
};

const PRIORITY_OPTIONS: { value: WalkInPriority; label: string; desc: string; color: string }[] = [
  { value: "routine",   label: "Routine",   desc: "Non-urgent, stable",            color: "oklch(0.50 0.12 170)"  },
  { value: "urgent",    label: "Urgent",    desc: "Needs attention within 1 hour",  color: "oklch(0.62 0.16 38)"   },
  { value: "emergency", label: "Emergency", desc: "Immediate — life threatening",   color: "oklch(0.55 0.22 27)"   },
];

const DR_STATUS_META: Record<string, { label: string; color: string }> = {
  available:  { label: "Available",  color: "oklch(0.50 0.12 170)" },
  consulting: { label: "Consulting", color: "var(--accent)"         },
  break:      { label: "On Break",   color: "oklch(0.62 0.16 80)"  },
  absent:     { label: "Off Duty",   color: "oklch(0.50 0.00 0)"   },
  off:        { label: "Off Duty",   color: "oklch(0.50 0.00 0)"   },
};

function getDrMeta(status: string): { label: string; color: string } {
  return DR_STATUS_META[status] ?? { label: status, color: "oklch(0.50 0.00 0)" };
}

// ─── DiagnosisInput ───────────────────────────────────────────────────────────

function DiagnosisInput({
  value, onChange,
  placeholder = "Search diagnosis or ICD-10…",
  label, required,
}: {
  value: string; onChange: (v: string) => void;
  placeholder?: string; label?: string; required?: boolean;
}) {
  const [query, setQuery]     = useState(value);
  const [results, setResults] = useState<Disease[]>([]);
  const [open, setOpen]       = useState(false);
  const inputRef              = useRef<HTMLInputElement>(null);
  const dropRef               = useRef<HTMLDivElement>(null);
  const posRef                = useRef<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 0 });

  useEffect(() => { setQuery(value); }, [value]);

  const handleInput = (v: string) => {
    setQuery(v);
    onChange(v);
    const hits = searchDiseases(v, 12);
    setResults(hits);
    if (inputRef.current) {
      const r = inputRef.current.getBoundingClientRect();
      posRef.current = { top: r.bottom + 4, left: r.left, width: r.width };
    }
    setOpen(hits.length > 0);
  };

  const pick = (d: Disease) => {
    const lbl = `${d.name}${d.icd10 ? ` (${d.icd10})` : ""}`;
    setQuery(lbl); onChange(lbl); setOpen(false); setResults([]);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!inputRef.current?.contains(t) && !dropRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown, true);
    return () => document.removeEventListener("mousedown", onDown, true);
  }, [open]);

  const { top, left, width } = posRef.current;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="font-sans text-[10.5px] font-bold text-foreground/70">
          {label}{required && <span className="ml-0.5" style={{ color: "var(--accent)" }}>*</span>}
        </label>
      )}
      <div className="relative">
        <PiMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/50" />
        <input ref={inputRef} value={query} onChange={e => handleInput(e.target.value)}
          onFocus={() => { if (results.length > 0) setOpen(true); }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-border/50 bg-background py-2.5 pl-9 pr-4 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
        {query && (
          <button type="button" onClick={() => { setQuery(""); onChange(""); setResults([]); setOpen(false); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground transition-colors">
            <PiX className="size-3.5" />
          </button>
        )}
      </div>
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {open && results.length > 0 && (
            <motion.div ref={dropRef} key="diag-drop"
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.1 }}
              style={{ position: "fixed", top, left, width, zIndex: 9999, maxHeight: "280px", overflowY: "auto" }}
              className="overflow-hidden rounded-2xl border border-border/60 bg-popover shadow-xl">
              {results.map(d => (
                <div key={d.name}
                  onMouseDown={e => { e.preventDefault(); pick(d); }}
                  className="flex cursor-pointer select-none items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-muted">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-sans text-[11.5px] font-semibold truncate text-foreground">{d.name}</span>
                    <span className="font-sans text-[9.5px] text-muted-foreground">{d.category}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {d.icd10 && (
                      <span className="rounded-full px-2 py-0.5 font-mono text-[8.5px] font-bold"
                        style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--card))", color: "var(--accent)" }}>
                        {d.icd10}
                      </span>
                    )}
                    {d.severity && (
                      <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold uppercase"
                        style={{
                          background: d.severity === "severe" ? "oklch(0.55 0.22 27 / 0.12)" : d.severity === "moderate" ? "oklch(0.62 0.16 80 / 0.12)" : "oklch(0.65 0.22 145 / 0.12)",
                          color: d.severity === "severe" ? "oklch(0.55 0.22 27)" : d.severity === "moderate" ? "oklch(0.62 0.16 80)" : "oklch(0.65 0.22 145)",
                        }}>
                        {d.severity}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

// ─── WalkInDrawer ─────────────────────────────────────────────────────────────

export function WalkInDrawer({
  open, onClose, onSubmit, doctors: availDoctors, source = "Walk-in",
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (form: WalkInForm) => void;
  doctors: WalkInDoctor[];
  /** Optional source label shown in the drawer eyebrow (default "Walk-in") */
  source?: string;
}) {
  const [form, setForm]         = useState<WalkInForm>(EMPTY_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [token, setToken]        = useState<number | null>(null);
  const [searchQ, setSearchQ]    = useState("");
  const [searchResults, setSearchResults] = useState<KnownPatient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<KnownPatient | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
      setSubmitted(false);
      setToken(null);
      setSearchQ("");
      setSearchResults([]);
      setSelectedPatient(null);
      setTimeout(() => searchRef.current?.focus(), 120);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) { setSearchResults([]); return; }
    setSearchResults(
      KNOWN_PATIENTS.filter(p =>
        p.healthId.toLowerCase().includes(q) ||
        p.mobile.replace(/\s/g, "").includes(q.replace(/\s/g, "")) ||
        p.mrn.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q)
      ).slice(0, 5)
    );
  }, [searchQ]);

  function selectKnownPatient(p: KnownPatient) {
    setSelectedPatient(p);
    setSearchQ(p.healthId);
    setSearchResults([]);
    setForm(f => ({
      ...f,
      patientName: p.name,
      age: String(p.age),
      gender: p.gender,
      mrn: p.mrn,
      healthId: p.healthId,
      mobile: p.mobile,
      isNew: false,
    }));
  }

  function clearPatient() {
    setSelectedPatient(null);
    setSearchQ("");
    setForm(EMPTY_FORM);
    setTimeout(() => searchRef.current?.focus(), 80);
  }

  const set = (k: keyof WalkInForm, v: WalkInForm[keyof WalkInForm]) =>
    setForm(f => ({ ...f, [k]: v }));

  const valid = form.patientName.trim() && form.age && form.gender &&
    form.chiefComplaint.trim() && form.doctorName;

  function handleSubmit() {
    if (!valid) return;
    const newToken = Math.floor(Math.random() * 40) + 26;
    setToken(newToken);
    onSubmit({ ...form });
    setSubmitted(true);
  }

  const availableDoctors = availDoctors.filter(
    d => d.status !== "absent" && d.status !== "off"
  );

  const content = (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={PANEL_SPRING}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col bg-card shadow-2xl"
            onClick={e => e.stopPropagation()}>

            {/* Accent stripe */}
            <div className="h-[3px]" style={{ background: "var(--accent)" }} />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/40 px-8 py-5">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">
                  {source} · Walk-in Registration
                </p>
                <h2 className="mt-0.5 font-display text-[22px] font-black leading-none tracking-[-0.03em] text-foreground">
                  Register Walk-in Patient
                </h2>
              </div>
              <button onClick={onClose} aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 text-muted-foreground transition-colors hover:bg-muted">
                <PiX className="size-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-8 py-6">
              {!submitted ? (
                <div className="space-y-7">

                  {/* ── Patient Lookup ── */}
                  <div>
                    <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                      Patient Lookup
                    </p>

                    {selectedPatient ? (
                      <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-4 rounded-2xl border px-5 py-4"
                        style={{ borderColor: "oklch(0.50 0.12 170)", background: "oklch(0.50 0.12 170 / 0.06)" }}>
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-black"
                          style={{ background: "oklch(0.50 0.12 170 / 0.15)", color: "oklch(0.50 0.12 170)" }}>
                          {selectedPatient.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-sans text-[14px] font-bold text-foreground">{selectedPatient.name}</p>
                            <span className="rounded-full px-2 py-0.5 font-sans text-[8.5px] font-black uppercase tracking-wide"
                              style={{ background: "oklch(0.50 0.12 170 / 0.15)", color: "oklch(0.50 0.12 170)" }}>
                              Existing Patient
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[10px] text-muted-foreground">
                            <span>{selectedPatient.mrn}</span>
                            <span className="h-3 w-px bg-border" />
                            <span>{selectedPatient.healthId}</span>
                            <span className="h-3 w-px bg-border" />
                            <span>{selectedPatient.age}y {selectedPatient.gender}</span>
                            <span className="h-3 w-px bg-border" />
                            <span>Last: {selectedPatient.lastVisit}</span>
                          </div>
                        </div>
                        <button onClick={clearPatient}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border/60 text-muted-foreground hover:bg-muted transition-colors"
                          aria-label="Clear selection">
                          <PiX className="size-3.5" />
                        </button>
                      </motion.div>
                    ) : (
                      <div className="relative">
                        <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background px-4 py-3 focus-within:border-foreground/40 transition-colors">
                          <PiMagnifyingGlass className="size-4 shrink-0 text-muted-foreground" />
                          <input
                            ref={searchRef}
                            value={searchQ}
                            onChange={e => setSearchQ(e.target.value)}
                            placeholder="Search by Health ID (LX-2024-…), mobile number, or MRN"
                            className="flex-1 bg-transparent font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
                          />
                          {searchQ && (
                            <button onClick={() => { setSearchQ(""); setSearchResults([]); }}>
                              <PiX className="size-3.5 text-muted-foreground" />
                            </button>
                          )}
                        </div>

                        {/* Dropdown results */}
                        <AnimatePresence>
                          {searchResults.length > 0 && (
                            <motion.div
                              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.12 }}
                              className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl">
                              <div className="px-4 py-2 border-b border-border/40">
                                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/40">
                                  {searchResults.length} result{searchResults.length > 1 ? "s" : ""} found
                                </p>
                              </div>
                              {searchResults.map(p => (
                                <button key={p.mrn} onClick={() => selectKnownPatient(p)}
                                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted border-b border-border/25 last:border-0">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-black"
                                    style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--muted))", color: "var(--accent)" }}>
                                    {p.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-sans text-[12.5px] font-semibold text-foreground">{p.name}</p>
                                    <div className="flex items-center gap-2 font-mono text-[9.5px] text-muted-foreground">
                                      <span>{p.healthId}</span>
                                      <span>·</span>
                                      <span>{p.mobile}</span>
                                      <span>·</span>
                                      <span>{p.age}y {p.gender}</span>
                                    </div>
                                  </div>
                                  <p className="shrink-0 font-sans text-[9.5px] text-muted-foreground">
                                    {p.primaryDr}
                                  </p>
                                </button>
                              ))}
                              <div className="px-4 py-2.5 border-t border-border/40">
                                <button
                                  onClick={() => {
                                    setSearchResults([]);
                                    setForm(f => ({ ...f, patientName: searchQ, isNew: true }));
                                    setSearchQ("");
                                  }}
                                  className="flex items-center gap-2 font-sans text-[11px] font-semibold transition-colors hover:text-foreground"
                                  style={{ color: "var(--accent)" }}>
                                  <PiPlus className="size-3.5" /> Register as new patient instead
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {searchQ && searchResults.length === 0 && (
                          <p className="mt-2 font-sans text-[10.5px] text-muted-foreground/60">
                            No match found.{" "}
                            <button className="font-semibold underline-offset-2 hover:underline"
                              style={{ color: "var(--accent)" }}
                              onClick={() => { setForm(f => ({ ...f, isNew: true })); setSearchQ(""); }}>
                              Continue as new patient
                            </button>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ── Patient Details ── */}
                  <div>
                    <p className="mb-4 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                      Patient Details
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">
                          Full Name <span style={{ color: "var(--accent)" }}>*</span>
                        </label>
                        <input
                          value={form.patientName}
                          onChange={e => set("patientName", e.target.value)}
                          placeholder="Patient full name"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">
                          Age <span style={{ color: "var(--accent)" }}>*</span>
                        </label>
                        <input type="number" min={0} max={120}
                          value={form.age}
                          onChange={e => set("age", e.target.value)}
                          placeholder="e.g. 42"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">
                          Gender <span style={{ color: "var(--accent)" }}>*</span>
                        </label>
                        <div className="flex gap-2">
                          {(["M", "F"] as const).map(g => (
                            <button key={g} onClick={() => set("gender", g)}
                              className="flex-1 rounded-xl border py-2.5 font-sans text-[12px] font-bold transition-all"
                              style={form.gender === g
                                ? { background: "var(--accent)", color: "var(--accent-foreground)", borderColor: "var(--accent)" }
                                : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                              {g === "M" ? "Male" : "Female"}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">
                          Health ID
                          <span className="ml-1 font-normal text-muted-foreground/50">(auto from search)</span>
                        </label>
                        <input
                          value={form.healthId}
                          onChange={e => set("healthId", e.target.value)}
                          placeholder="LX-2024-XXXXX"
                          readOnly={!!selectedPatient}
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors read-only:opacity-60"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">
                          Mobile Number
                        </label>
                        <input
                          value={form.mobile}
                          onChange={e => set("mobile", e.target.value)}
                          placeholder="10-digit number"
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors"
                        />
                      </div>

                      <div className="col-span-2">
                        <label className="mb-1.5 block font-sans text-[10.5px] font-bold text-foreground/70">
                          MRN / Patient ID
                          <span className="ml-1 font-normal text-muted-foreground/50">(leave blank to auto-generate)</span>
                        </label>
                        <input
                          value={form.mrn}
                          onChange={e => set("mrn", e.target.value)}
                          placeholder="Existing MRN or blank for new"
                          readOnly={!!selectedPatient}
                          className="w-full rounded-xl border border-border/50 bg-background px-4 py-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors read-only:opacity-60"
                        />
                      </div>
                    </div>
                  </div>

                  {/* ── Chief Complaint / Diagnosis ── */}
                  <div>
                    <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                      Chief Complaint
                    </p>
                    <DiagnosisInput
                      value={form.chiefComplaint}
                      onChange={v => set("chiefComplaint", v)}
                      placeholder="Search condition, symptom, or ICD-10…"
                      label="Presenting Complaint / Diagnosis"
                      required
                    />
                  </div>

                  {/* ── Triage Priority + Doctor ── */}
                  <div className="grid grid-cols-2 gap-6">

                    {/* Priority */}
                    <div>
                      <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                        Triage Priority
                      </p>
                      <div className="space-y-2">
                        {PRIORITY_OPTIONS.map(opt => (
                          <button key={opt.value} onClick={() => set("priority", opt.value)}
                            className="flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all"
                            style={form.priority === opt.value
                              ? { borderColor: opt.color, background: `color-mix(in oklch, ${opt.color} 8%, var(--card))` }
                              : { borderColor: "var(--border)" }}>
                            <span className="h-3 w-3 shrink-0 rounded-full border-2 transition-all"
                              style={form.priority === opt.value
                                ? { borderColor: opt.color, background: opt.color }
                                : { borderColor: "var(--border)" }} />
                            <div className="flex-1">
                              <p className="font-sans text-[11.5px] font-bold"
                                style={{ color: form.priority === opt.value ? opt.color : "var(--foreground)" }}>
                                {opt.label}
                              </p>
                              <p className="font-sans text-[9.5px] text-muted-foreground">{opt.desc}</p>
                            </div>
                            {form.priority === opt.value && (
                              <PiCheck className="size-3.5 shrink-0" style={{ color: opt.color }} />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Assign Doctor */}
                    <div>
                      <p className="mb-3 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                        Assign Doctor <span style={{ color: "var(--accent)" }}>*</span>
                      </p>
                      <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                        {availableDoctors.map(d => {
                          const sm  = getDrMeta(d.status);
                          const sel = form.doctorName === d.name;
                          const inits = d.name.replace("Dr. ", "").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
                          return (
                            <button key={d.name} onClick={() => set("doctorName", d.name)}
                              className="flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all"
                              style={sel
                                ? { borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 8%, var(--card))" }
                                : { borderColor: "var(--border)" }}>
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-black"
                                style={{ background: `color-mix(in oklch, ${sm.color} 18%, var(--muted))`, color: sm.color }}>
                                {inits}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-sans text-[11.5px] font-bold text-foreground truncate">{d.name}</p>
                                <p className="font-sans text-[9.5px] text-muted-foreground">
                                  {d.room} · {d.specialty.split(" ")[0]}
                                </p>
                              </div>
                              <span className="flex h-2 w-2 shrink-0 rounded-full"
                                style={{ background: sm.color, boxShadow: d.status === "consulting" ? `0 0 4px ${sm.color}` : "none" }} />
                            </button>
                          );
                        })}
                        {availableDoctors.length === 0 && (
                          <p className="py-4 text-center font-sans text-[11px] text-muted-foreground/50">
                            No available doctors right now
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              ) : (
                /* ── Success state ── */
                <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center gap-5 py-16 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full"
                    style={{ background: "color-mix(in oklch, var(--accent) 15%, var(--card))", border: "2px solid var(--accent)" }}>
                    <PiCheckCircle className="size-8" style={{ color: "var(--accent)" }} />
                  </div>
                  <div>
                    <p className="font-display text-[22px] font-black tracking-[-0.02em] text-foreground">Walk-in Registered</p>
                    <p className="mt-1 font-sans text-[12px] text-muted-foreground">
                      {form.patientName} has been added to the live queue
                    </p>
                  </div>
                  <div className="w-full max-w-sm rounded-2xl border border-border/40 bg-muted/30 divide-y divide-border/30 text-left">
                    {[
                      { label: "Token",      value: <span className="font-mono text-[15px] font-black" style={{ color: "var(--accent)" }}>T{token}</span> },
                      { label: "Health ID",  value: form.healthId || "Auto-assigned" },
                      { label: "Priority",   value: (
                        <span className="capitalize font-semibold"
                          style={{ color: form.priority === "emergency" ? "oklch(0.55 0.22 27)" : form.priority === "urgent" ? "oklch(0.62 0.16 38)" : "oklch(0.50 0.12 170)" }}>
                          {form.priority}
                        </span>
                      )},
                      { label: "Doctor",     value: form.doctorName },
                      { label: "Room",       value: availDoctors.find(d => d.name === form.doctorName)?.room ?? "—" },
                    ].map(r => (
                      <div key={r.label} className="flex items-center justify-between px-5 py-3">
                        <span className="font-sans text-[10.5px] text-muted-foreground">{r.label}</span>
                        <span className="font-sans text-[11px] font-semibold text-foreground">{r.value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex w-full max-w-sm gap-3 mt-1">
                    <button
                      onClick={() => { setForm(EMPTY_FORM); setSubmitted(false); setSearchQ(""); setSelectedPatient(null); }}
                      className="flex-1 rounded-full border border-border/60 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted">
                      Add Another
                    </button>
                    <button onClick={onClose}
                      className="flex-1 rounded-full py-2.5 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
                      style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                      Done
                    </button>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Footer CTA */}
            {!submitted && (
              <div className="border-t border-border/40 px-8 py-4">
                <button onClick={handleSubmit} disabled={!valid}
                  className="flex w-full items-center justify-center gap-2 rounded-full py-3 font-sans text-[13px] font-bold transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                  <PiUserPlus className="size-4.5" /> Add to Queue
                </button>
                <p className="mt-2 text-center font-sans text-[9.5px] text-muted-foreground/45">
                  Token assigned instantly · patient appears live in the queue
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  if (typeof window === "undefined") return null;
  return createPortal(content, document.body);
}
