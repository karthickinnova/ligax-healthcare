"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiMagnifyingGlass, PiCheckCircle, PiArrowRight, PiArrowLeft,
  PiUserCircle, PiPhone, PiMapPin,
  PiFirstAid, PiPill, PiWarning, PiPlus, PiX,
  PiShieldCheck, PiCreditCard, PiBuildings, PiIdentificationCard,
  PiUsers, PiClipboardText, PiStethoscope, PiCopy, PiCheck,
  PiGlobe, PiFloppyDisk, PiCaretDown, PiCalendar,
  PiCaretLeft, PiCaretRight,
} from "react-icons/pi";
import { PANEL_SPRING, POP_SPRING } from "@/lib/motion";

// ─── Health icon helper ───────────────────────────────────────────────────────

function HIcon({ src, className = "", style = {} }: { src: string; className?: string; style?: React.CSSProperties }) {
  return (
    <span aria-hidden className={`inline-block ${className}`}
      style={{
        maskImage: `url('${src}')`, WebkitMaskImage: `url('${src}')`,
        maskSize: "contain", WebkitMaskSize: "contain",
        maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat",
        maskPosition: "center", WebkitMaskPosition: "center",
        backgroundColor: "currentColor", ...style,
      }} />
  );
}
const hi = (folder: string, name: string) => `/health-icons/filled-24px/${folder}/${name}.svg`;

// ─── HealthID generator ───────────────────────────────────────────────────────

export function generateHealthId(): string {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).toUpperCase().slice(2, 8);
  return `LHX-${year}-${rand}`;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type Region  = "IN" | "US";
type Step    = 1 | 2 | 3 | 4 | 5;
type Gender  = "M" | "F" | "O" | "N";
type AgeMode = "dob" | "age";

interface PatientForm {
  firstName: string; lastName: string; patientType: string;
  region: Region; ageMode: AgeMode; dob: string; age: string;
  gender: Gender | ""; bloodGroup: string; maritalStatus: string;
  fatherSpouseName: string; occupation: string; nationality: string;
  phone: string; countryCode: string; email: string;
  conditions: string[]; allergies: string[]; allergyInput: string;
  medications: string[]; medicationInput: string; surgeries: string; familyHistory: string[];
  ecName: string; ecRelation: string; ecPhone: string;
  ec2Name: string; ec2Relation: string; ec2Phone: string;
  address: string; city: string; state: string; pincode: string;
  abhaNumber: string; aadhaarLast4: string; panLast4: string;
  ssnLast4: string; medicareId: string;
  govtIdType: string; govtIdNumber: string;
  referredBy: string; referralHospital: string; referralNotes: string;
  paymentMode: string; insurerIN: string; policyNumber: string; tpaName: string;
  insurerUS: string; memberId: string; groupNumber: string; medicaidId: string;
  copayAmount: string; notes: string;
}

const EMPTY = (patientType = "OPD"): PatientForm => ({
  firstName: "", lastName: "", patientType, region: "IN",
  ageMode: "dob", dob: "", age: "", gender: "", bloodGroup: "",
  maritalStatus: "", fatherSpouseName: "", occupation: "", nationality: "Indian",
  phone: "", countryCode: "+91", email: "",
  conditions: [], allergies: [], allergyInput: "", medications: [], medicationInput: "",
  surgeries: "", familyHistory: [],
  ecName: "", ecRelation: "", ecPhone: "", ec2Name: "", ec2Relation: "", ec2Phone: "",
  address: "", city: "", state: "", pincode: "",
  abhaNumber: "", aadhaarLast4: "", panLast4: "",
  ssnLast4: "", medicareId: "",
  govtIdType: "", govtIdNumber: "", referredBy: "", referralHospital: "", referralNotes: "",
  paymentMode: "cash",
  insurerIN: "", policyNumber: "", tpaName: "",
  insurerUS: "", memberId: "", groupNumber: "", medicaidId: "",
  copayAmount: "", notes: "",
});

const STEPS: { label: string; short: string }[] = [
  { label: "Basic Info",          short: "Basic"     },
  { label: "Medical History",     short: "Medical"   },
  { label: "Family & Contacts",   short: "Contacts"  },
  { label: "Identity & Referral", short: "Identity"  },
  { label: "Insurance & Payment", short: "Insurance" },
];

const CONDITIONS = [
  "Diabetes","Hypertension","Heart Disease","Respiratory",
  "Kidney Disease","Liver Disease","Cancer","Thyroid",
  "Arthritis","Neurological","HIV/AIDS","Allergy",
  "Asthma","Epilepsy","Mental Health","Other",
];
const FAMILY_HISTORY = ["Diabetes","Hypertension","Heart Disease","Cancer","Stroke","Mental Health"];
const BLOOD_GROUPS   = ["A+","A−","B+","B−","AB+","AB−","O+","O−","Unknown"];
const PATIENT_TYPES  = [
  { value: "OPD",        label: "OPD — Outpatient"      },
  { value: "IPD",        label: "IPD — Inpatient"        },
  { value: "Emergency",  label: "Emergency / Casualty"   },
  { value: "Walkin",     label: "Walk-in"                },
  { value: "Referral",   label: "Referred Patient"       },
  { value: "Teleconsult",label: "Teleconsult"            },
];
const COUNTRIES_IN = ["Indian","NRI","PIO","OCI","Other"];
const COUNTRIES_US = ["US Citizen","Green Card","Visa Holder","Other"];

// ─── UI atoms ─────────────────────────────────────────────────────────────────

function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/45">
      {children}{required && <span className="ml-0.5 text-destructive">*</span>}
    </label>
  );
}

function Input({ value, onChange, placeholder, type = "text", className = "", disabled, prefix }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
  type?: string; className?: string; disabled?: boolean; prefix?: React.ReactNode;
}) {
  return (
    <div className={`flex items-center overflow-hidden rounded-xl border border-border/50 bg-background transition-colors focus-within:border-foreground/40 ${className}`}>
      {prefix && <span className="border-r border-border/50 px-3 py-2.5 font-sans text-[12px] text-muted-foreground">{prefix}</span>}
      <input type={type} value={value} disabled={disabled}
        onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full bg-transparent px-3 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none disabled:opacity-50"
      />
    </div>
  );
}

// ─── Custom Select ────────────────────────────────────────────────────────────
// Fully branded dropdown — replaces native <select> everywhere in the form.

interface SelectOption { value: string; label: string }

function Select({ value, onChange, options, placeholder = "— Select —", className = "" }: {
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });

  const selected = options.find(o => o.value === value);

  const openDropdown = () => {
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect();
      setPos({ top: r.bottom + window.scrollY + 4, left: r.left + window.scrollX, width: r.width });
    }
    setOpen(true);
  };

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openDropdown}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12.5px] transition-colors focus:outline-none ${open ? "border-foreground/40" : "hover:border-border"} ${className}`}
      >
        <span className={selected ? "text-foreground" : "text-muted-foreground/50"}>
          {selected ? selected.label : placeholder}
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.15 }}>
          <PiCaretDown className="size-4 shrink-0 text-muted-foreground" />
        </motion.span>
      </button>

      {typeof window !== "undefined" && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              style={{ position: "absolute", top: pos.top, left: pos.left, width: pos.width, zIndex: 9999 }}
              className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl"
            >
              {/* Accent top stripe */}
              <div className="h-[3px] w-full" style={{ background: "var(--accent)" }} />
              <div className="max-h-64 overflow-y-auto py-1.5">
                {!value && (
                  <div className="px-3 py-2 font-sans text-[11px] text-muted-foreground/50 italic select-none">
                    {placeholder}
                  </div>
                )}
                {options.map(o => {
                  const active = o.value === value;
                  return (
                    <button key={o.value} type="button"
                      onClick={() => { onChange(o.value); setOpen(false); }}
                      className="flex w-full items-center gap-3 px-3 py-2.5 font-sans text-[12px] transition-colors text-left"
                      style={active
                        ? { background: "color-mix(in oklch, var(--accent) 12%, var(--card))", color: "var(--foreground)" }
                        : { color: "var(--muted-foreground)" }}
                      onMouseEnter={e => { if (!active) (e.currentTarget as HTMLButtonElement).style.background = "var(--muted)"; }}
                      onMouseLeave={e => { if (!active) (e.currentTarget as HTMLButtonElement).style.background = ""; }}
                    >
                      <span
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                        style={active
                          ? { borderColor: "var(--accent)", background: "var(--accent)" }
                          : { borderColor: "var(--border)" }}
                      >
                        {active && <PiCheck className="size-2.5 text-white" />}
                      </span>
                      <span className={active ? "font-semibold text-foreground" : ""}>{o.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}

// ─── Branded DatePicker ───────────────────────────────────────────────────────

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const WEEKDAYS = ["Su","Mo","Tu","We","Th","Fr","Sa"];

function DatePicker({ value, onChange, placeholder = "dd / mm / yyyy" }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
  const [view, setView] = useState<{ year: number; month: number }>(() => {
    const d = value ? new Date(value + "T00:00:00") : new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const openPicker = () => {
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect();
      setPos({ top: r.bottom + window.scrollY + 6, left: r.left + window.scrollX, width: Math.max(r.width, 300) });
    }
    if (value) {
      const d = new Date(value + "T00:00:00");
      setView({ year: d.getFullYear(), month: d.getMonth() });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const prevMonth = () => setView(v => v.month === 0 ? { year: v.year - 1, month: 11 } : { ...v, month: v.month - 1 });
  const nextMonth = () => setView(v => v.month === 11 ? { year: v.year + 1, month: 0 } : { ...v, month: v.month + 1 });

  const firstDow = new Date(view.year, view.month, 1).getDay();
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();

  const selectDay = (d: number) => {
    const ds = `${view.year}-${String(view.month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    onChange(ds);
    setOpen(false);
  };

  const displayValue = value
    ? (() => {
        const d = new Date(value + "T00:00:00");
        return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
      })()
    : "";

  const cells: (number | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <>
      <button ref={triggerRef} type="button" onClick={openPicker}
        className={`flex w-full items-center gap-3 rounded-xl border border-border/50 bg-background px-3 py-2.5 transition-colors focus:outline-none ${open ? "border-foreground/40" : "hover:border-border"}`}
      >
        <PiCalendar className="size-4 shrink-0text-muted-foreground" style={{ color: open ? "var(--accent)" : undefined }} />
        <span className={`flex-1 text-left font-sans text-[12.5px] ${displayValue ? "text-foreground" : "text-muted-foreground/45"}`}>
          {displayValue || placeholder}
        </span>
        {value && (
          <button type="button" onClick={e => { e.stopPropagation(); onChange(""); }}
            className="text-muted-foreground/50 hover:text-muted-foreground">
            <PiX className="size-3.5" />
          </button>
        )}
      </button>

      {typeof window !== "undefined" && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              style={{ position: "absolute", top: pos.top, left: pos.left, width: pos.width, zIndex: 9999 }}
              className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl"
              onMouseDown={e => e.stopPropagation()}
            >
              {/* Accent stripe */}
              <div className="h-[3px]" style={{ background: "var(--accent)" }} />

              {/* Month/Year header */}
              <div className="flex items-center justify-between px-4 py-3">
                <button type="button" onClick={prevMonth}
                  className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-muted transition-colors">
                  <PiCaretLeft className="size-4 text-muted-foreground" />
                </button>
                <span className="font-display text-[13px] font-black tracking-[-0.02em] text-foreground">
                  {MONTHS[view.month]} {view.year}
                </span>
                <button type="button" onClick={nextMonth}
                  className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-muted transition-colors">
                  <PiCaretRight className="size-4 text-muted-foreground" />
                </button>
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 border-t border-border/40 px-3 pb-1 pt-2">
                {WEEKDAYS.map(w => (
                  <span key={w} className="text-center font-sans text-[9.5px] font-bold uppercase tracking-[0.12em] text-muted-foreground/50">{w}</span>
                ))}
              </div>

              {/* Date grid */}
              <div className="grid grid-cols-7 gap-px px-3 pb-4 pt-1">
                {cells.map((day, i) => {
                  if (!day) return <span key={i} />;
                  const ds = `${view.year}-${String(view.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                  const isSelected = ds === value;
                  const isToday    = ds === todayStr;
                  return (
                    <button key={i} type="button" onClick={() => selectDay(day)}
                      className="flex h-8 w-full items-center justify-center rounded-full font-sans text-[12px] font-semibold transition-all"
                      style={isSelected
                        ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                        : isToday
                          ? { background: "color-mix(in oklch, var(--accent) 12%, transparent)", color: "var(--accent)", fontWeight: 800 }
                          : { color: "var(--muted-foreground)" }}
                      onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLButtonElement).style.background = "var(--muted)"; }}
                      onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLButtonElement).style.background = isToday ? "color-mix(in oklch, var(--accent) 12%, transparent)" : ""; }}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              {/* Today shortcut */}
              <div className="flex justify-center border-t border-border/40 py-2">
                <button type="button" onClick={() => { onChange(todayStr); setOpen(false); }}
                  className="font-sans text-[10.5px] font-bold transition-colors hover:opacity-70"
                  style={{ color: "var(--accent)" }}>
                  Today
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}

function RadioGroup({ options, value, onChange }: {
  options: { value: string; label: string }[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className="flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-[11.5px] font-semibold transition-all"
          style={value === o.value
            ? { background: "var(--foreground)", color: "var(--background)", borderColor: "var(--foreground)" }
            : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}
        >
          {value === o.value && <PiCheck className="size-3" />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function TagInput({ tags, onAdd, onRemove, input, onInput, placeholder }: {
  tags: string[]; onAdd: () => void; onRemove: (t: string) => void;
  input: string; onInput: (v: string) => void; placeholder?: string;
}) {
  const canAdd = input.trim().length > 0;
  return (
    <div className="rounded-xl border border-border/50 bg-background transition-colors focus-within:border-foreground/40">
      {/* Tag chips row */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-b border-border/40 px-3 pt-2.5 pb-2">
          {tags.map(t => (
            <span key={t} className="flex items-center gap-1 rounded-full px-2.5 py-0.5 font-sans text-[11px] font-semibold"
              style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--card))", color: "var(--foreground)" }}>
              {t}
              <button type="button" onClick={() => onRemove(t)}
                className="ml-0.5 rounded-full transition-colors hover:text-destructive"
                aria-label={`Remove ${t}`}>
                <PiX className="size-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      {/* Input + Add button row */}
      <div className="flex items-center gap-2 px-3 py-2">
        <input value={input} onChange={e => onInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); onAdd(); } }}
          placeholder={tags.length === 0 ? placeholder : "Add another…"}
          className="flex-1 min-w-[100px] bg-transparent font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none py-0.5"
        />
        <motion.button
          type="button"
          onClick={onAdd}
          disabled={!canAdd}
          whileHover={canAdd ? { scale: 1.05 } : {}}
          whileTap={canAdd ? { scale: 0.95 } : {}}
          aria-label="Add item"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-25"
          style={canAdd
            ? { background: "var(--accent)", color: "var(--accent-foreground)" }
            : { background: "var(--muted)", color: "var(--muted-foreground)" }}
        >
          <PiPlus className="size-3.5" />
        </motion.button>
      </div>
    </div>
  );
}

function SectionHead({ icon: Icon, title, sub }: { icon?: React.ComponentType<{className?:string}>; title: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3 pb-4 border-b border-border/40">
      {Icon && (
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-muted">
          <Icon className="size-4 text-foreground/60" />
        </span>
      )}
      <div>
        <h3 className="font-display text-[14px] font-black tracking-[-0.02em] text-foreground">{title}</h3>
        {sub && <p className="font-sans text-[10.5px] text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

function CheckGrid({ options, selected, onChange }: {
  options: string[]; selected: string[]; onChange: (s: string[]) => void;
}) {
  const toggle = (v: string) =>
    onChange(selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v]);
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {options.map(o => {
        const on = selected.includes(o);
        return (
          <button key={o} type="button" onClick={() => toggle(o)}
            className="flex items-center gap-2 rounded-xl border px-3 py-2.5 font-sans text-[11.5px] font-semibold transition-all text-left"
            style={on
              ? { background: "var(--foreground)", color: "var(--background)", borderColor: "var(--foreground)" }
              : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}
          >
            {on && <PiCheck className="size-3 shrink-0" />}
            {o}
          </button>
        );
      })}
    </div>
  );
}

// ─── Existing patient search ──────────────────────────────────────────────────

const MOCK_EXISTING = [
  { id: "LHX-2026-K7M3P1", name: "Ananya Sharma", dob: "1985-04-12", phone: "+91 98765 43210" },
  { id: "LHX-2026-R9X2T4", name: "John Matthews",  dob: "1972-11-30", phone: "+1 555-292-1847"  },
  { id: "LHX-2025-BQ4NW8", name: "Priya Nair",     dob: "1993-07-22", phone: "+91 90123 45678" },
];

function ExistingPatientSearch({ onSelect }: { onSelect: (p: typeof MOCK_EXISTING[0]) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const results = q.length > 1
    ? MOCK_EXISTING.filter(p =>
        p.name.toLowerCase().includes(q.toLowerCase()) ||
        p.id.toLowerCase().includes(q.toLowerCase()) ||
        p.phone.includes(q)
      )
    : [];
  return (
    <div className="relative">
      <div className="flex items-center gap-3 overflow-hidden rounded-2xl border border-border/50 bg-card px-4 py-3 focus-within:border-foreground/40 transition-colors">
        <PiMagnifyingGlass className="size-4 shrink-0 text-muted-foreground" />
        <input value={q}
          onChange={e => { setQ(e.target.value); setOpen(true); }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Search existing patient by name, ID, or phone…"
          className="flex-1 bg-transparent font-sans text-[13px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
        />
        {q && <button onClick={() => { setQ(""); setOpen(false); }} className="text-muted-foreground hover:text-foreground"><PiX className="size-4" /></button>}
      </div>
      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-2xl border border-border/60 bg-card shadow-xl"
          >
            {results.map(p => (
              <button key={p.id} onClick={() => { onSelect(p); setQ(""); setOpen(false); }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted font-sans text-[11px] font-bold text-foreground">
                  {p.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-sans text-[12px] font-semibold text-foreground">{p.name}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">{p.id} · {p.phone}</p>
                </div>
                <PiArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── HealthID badge ───────────────────────────────────────────────────────────

export function HealthIdBadge({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(id).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex items-center gap-2 rounded-full border border-border/50 bg-card px-4 py-2">
      <span className="font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/40">Health ID</span>
      <span className="font-mono text-[13px] font-bold tracking-[0.04em]" style={{ color: "var(--accent)" }}>{id}</span>
      <button onClick={copy} aria-label="Copy Health ID"
        className="ml-1 flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground">
        {copied ? <PiCheck className="size-3.5" style={{ color: "var(--accent)" }} /> : <PiCopy className="size-3.5" />}
      </button>
    </div>
  );
}

// ─── Step bar ─────────────────────────────────────────────────────────────────

function StepBar({ current, onGoTo }: { current: Step; onGoTo: (s: Step) => void }) {
  return (
    <div className="flex items-stretch gap-0 overflow-hidden rounded-2xl border border-border/50 bg-card">
      {STEPS.map((s, i) => {
        const n = (i + 1) as Step;
        const done = n < current; const active = n === current;
        return (
          <button key={n} onClick={() => done && onGoTo(n)} disabled={!done && !active}
            className="relative flex flex-1 items-center gap-2 px-4 py-3 transition-colors disabled:cursor-default"
            style={active
              ? { background: "var(--foreground)", color: "var(--background)" }
              : done ? { color: "var(--muted-foreground)" }
              : { color: "var(--muted-foreground)", opacity: 0.45 }}
          >
            {i > 0 && <span className="absolute left-0 top-2 h-[calc(100%-16px)] w-px bg-border/40" />}
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-bold"
              style={active
                ? { background: "var(--background)", color: "var(--foreground)" }
                : done ? { background: "var(--accent)", color: "#fff" }
                : { background: "var(--muted)", color: "var(--muted-foreground)" }}
            >
              {done ? <PiCheck className="size-2.5" /> : n}
            </span>
            <span className="hidden font-sans text-[11px] font-semibold sm:block whitespace-nowrap">{s.short}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface RegisterPatientFormProps {
  /** Pre-set patient type (e.g. "Emergency" when opened from ER page) */
  initialPatientType?: string;
  /** Called after successful registration with the generated health ID */
  onSuccess?: (healthId: string, name: string) => void;
  /** Show the full page header (breadcrumb + title) — false in drawer mode */
  showHeader?: boolean;
}

// ─── Main form ────────────────────────────────────────────────────────────────

export function RegisterPatientForm({
  initialPatientType = "OPD",
  onSuccess,
  showHeader = true,
}: RegisterPatientFormProps) {
  const [form, setForm]   = useState<PatientForm>(() => EMPTY(initialPatientType));
  const [step, setStep]   = useState<Step>(1);
  const [healthId]        = useState(generateHealthId);
  const [submitted, setSubmitted] = useState(false);
  const [selectedExisting, setSelectedExisting] = useState<typeof MOCK_EXISTING[0] | null>(null);

  const set = useCallback(<K extends keyof PatientForm>(key: K, value: PatientForm[K]) => {
    setForm(f => ({ ...f, [key]: value }));
  }, []);

  const isIN = form.region === "IN";

  const handleSubmit = () => {
    setSubmitted(true);
    onSuccess?.(healthId, `${form.firstName} ${form.lastName}`.trim());
  };

  const handleReset = () => {
    setForm(EMPTY(initialPatientType));
    setStep(1);
    setSubmitted(false);
  };

  // ── Step panels ─────────────────────────────────────────────────────────────

  // Relations options — reused across contacts
  const RELATION_OPTS_PRIMARY = [
    { value: "Spouse", label: "Spouse" }, { value: "Parent", label: "Parent" },
    { value: "Sibling", label: "Sibling" }, { value: "Child", label: "Child" },
    { value: "Friend", label: "Friend" }, { value: "Caregiver", label: "Caregiver" },
    { value: "Legal Guardian", label: "Legal Guardian" }, { value: "Other", label: "Other" },
  ];
  const RELATION_OPTS_SEC = RELATION_OPTS_PRIMARY.filter(o => o.value !== "Legal Guardian");

  const GOVT_ID_OPTS = isIN
    ? [{ value: "Aadhaar Card", label: "Aadhaar Card" }, { value: "PAN Card", label: "PAN Card" }, { value: "Passport", label: "Passport" }, { value: "Voter ID", label: "Voter ID" }, { value: "Driving License", label: "Driving License" }]
    : [{ value: "Driver's License", label: "Driver's License" }, { value: "Passport", label: "Passport" }, { value: "State ID", label: "State ID" }, { value: "Military ID", label: "Military ID" }];

  const NATIONALITY_OPTS = (isIN ? COUNTRIES_IN : COUNTRIES_US).map(n => ({ value: n, label: n }));

  const Step1 = (
    <div className="space-y-7">
      {/* Region banner */}
      <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-muted/30 p-4">
        <PiGlobe className="size-4 shrink-0 text-muted-foreground" />
        <p className="font-sans text-[11px] font-semibold text-muted-foreground flex-1">
          Select region to show relevant ID &amp; insurance fields
        </p>
        <RadioGroup
          value={form.region}
          onChange={v => {
            set("region", v as Region);
            set("countryCode", v === "IN" ? "+91" : "+1");
            set("nationality", v === "IN" ? "Indian" : "US Citizen");
          }}
          options={[{ value: "IN", label: "🇮🇳 India" }, { value: "US", label: "🇺🇸 USA" }]}
        />
      </div>

      {/* Demographics */}
      <div>
        <SectionHead icon={PiUserCircle} title="Patient Demographics" sub="Core registration information" />
        <div className="mt-5 grid grid-cols-3 gap-5">
          <div className="col-span-3">
            <Label>Patient Type</Label>
            <Select value={form.patientType} onChange={v => set("patientType", v)} options={PATIENT_TYPES} />
          </div>
          <div>
            <Label required>First Name</Label>
            <Input value={form.firstName} onChange={v => set("firstName", v)} placeholder="e.g. Ravi" />
          </div>
          <div>
            <Label required>Last Name</Label>
            <Input value={form.lastName} onChange={v => set("lastName", v)} placeholder="e.g. Sharma" />
          </div>
          <div>
            <Label>Blood Group</Label>
            <Select value={form.bloodGroup} onChange={v => set("bloodGroup", v)}
              options={BLOOD_GROUPS.map(g => ({ value: g, label: g }))} />
          </div>

          {/* DOB / Age toggle — full row */}
          <div className="col-span-3 grid grid-cols-3 gap-5">
            <div className="col-span-2">
              <div className="mb-1.5 flex items-center justify-between">
                <Label required>Date of Birth</Label>
                <button type="button" onClick={() => set("ageMode", form.ageMode === "dob" ? "age" : "dob")}
                  className="font-sans text-[10px] font-semibold transition-colors hover:opacity-70"
                  style={{ color: "var(--accent)" }}>
                  {form.ageMode === "dob" ? "Enter Age instead" : "Enter DOB instead"}
                </button>
              </div>
              {form.ageMode === "dob"
                ? <DatePicker value={form.dob} onChange={v => set("dob", v)} />
                : <Input type="number" value={form.age} onChange={v => set("age", v)} placeholder="Age in years" />}
            </div>
            <div>
              <Label>Nationality</Label>
              <Select value={form.nationality} onChange={v => set("nationality", v)} options={NATIONALITY_OPTS} />
            </div>
          </div>

          {/* Gender — full row */}
          <div className="col-span-3">
            <Label required>Gender</Label>
            <RadioGroup value={form.gender} onChange={v => set("gender", v as Gender)}
              options={[{ value: "M", label: "Male" }, { value: "F", label: "Female" }, { value: "O", label: "Other" }, { value: "N", label: "Prefer not to say" }]}
            />
          </div>

          {/* Marital status — full row */}
          <div className="col-span-3">
            <Label>Marital Status</Label>
            <RadioGroup value={form.maritalStatus} onChange={v => set("maritalStatus", v)}
              options={[{ value: "Single", label: "Single" }, { value: "Married", label: "Married" }, { value: "Widowed", label: "Widowed" }, { value: "Divorced", label: "Divorced" }]}
            />
          </div>

          <div>
            <Label>Father's / Spouse's Name</Label>
            <Input value={form.fatherSpouseName} onChange={v => set("fatherSpouseName", v)} placeholder="e.g. Rajesh Sharma" />
          </div>
          <div className="col-span-2">
            <Label>Occupation</Label>
            <Input value={form.occupation} onChange={v => set("occupation", v)} placeholder="e.g. Engineer, Teacher, Retired" />
          </div>
        </div>
      </div>

      {/* Contact */}
      <div>
        <SectionHead icon={PiPhone} title="Contact Details" />
        <div className="mt-5 grid grid-cols-3 gap-5">
          <div>
            <Label required>Mobile Phone</Label>
            <Input value={form.phone} onChange={v => set("phone", v)}
              placeholder={isIN ? "98765 43210" : "555-292-1847"} prefix={form.countryCode} />
          </div>
          <div className="col-span-2">
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={v => set("email", v)} placeholder="patient@example.com" />
          </div>
        </div>
      </div>
    </div>
  );

  const Step2 = (
    <div className="space-y-7">
      {/* Pre-existing conditions */}
      <div>
        <SectionHead icon={PiFirstAid} title="Pre-existing Conditions" sub="Select all that apply" />
        <div className="mt-5">
          <CheckGrid options={CONDITIONS} selected={form.conditions} onChange={v => set("conditions", v)} />
        </div>
      </div>

      {/* Allergies */}
      <div>
        <SectionHead icon={PiWarning} title="Known Allergies" sub="Type and press Enter or click + to add" />
        <div className="mt-4">
          <TagInput tags={form.allergies}
            onAdd={() => { if (form.allergyInput.trim()) { set("allergies", [...form.allergies, form.allergyInput.trim()]); set("allergyInput", ""); } }}
            onRemove={t => set("allergies", form.allergies.filter(a => a !== t))}
            input={form.allergyInput} onInput={v => set("allergyInput", v)} placeholder="e.g. Penicillin, Peanuts, Sulfa…" />
        </div>
      </div>

      {/* Medications */}
      <div>
        <SectionHead icon={PiPill} title="Current Medications" sub="Type and press Enter or click + to add" />
        <div className="mt-4">
          <TagInput tags={form.medications}
            onAdd={() => { if (form.medicationInput.trim()) { set("medications", [...form.medications, form.medicationInput.trim()]); set("medicationInput", ""); } }}
            onRemove={t => set("medications", form.medications.filter(m => m !== t))}
            input={form.medicationInput} onInput={v => set("medicationInput", v)} placeholder="e.g. Metformin 500mg, Atorvastatin…" />
        </div>
      </div>

      {/* Surgeries — full width */}
      <div>
        <Label>Previous Surgeries / Hospitalizations</Label>
        <textarea value={form.surgeries} onChange={e => set("surgeries", e.target.value)}
          rows={3} placeholder="Briefly describe any past surgeries or major hospitalizations…"
          className="mt-1 w-full resize-none rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-foreground/40 transition-colors"
        />
      </div>

      {/* Family Medical History — own section with full breathing room */}
      <div>
        <SectionHead title="Family Medical History" sub="Select any conditions that run in the family" />
        <div className="mt-5">
          <CheckGrid options={FAMILY_HISTORY} selected={form.familyHistory} onChange={v => set("familyHistory", v)} />
        </div>
      </div>
    </div>
  );

  const Step3 = (
    <div className="space-y-7">
      <div>
        <SectionHead icon={PiUsers} title="Emergency Contact" sub="Primary contact to reach in case of emergency" />
        <div className="mt-5 grid grid-cols-3 gap-5">
          <div className="col-span-2">
            <Label required>Full Name</Label>
            <Input value={form.ecName} onChange={v => set("ecName", v)} placeholder="e.g. Suresh Sharma" />
          </div>
          <div>
            <Label required>Relation</Label>
            <Select value={form.ecRelation} onChange={v => set("ecRelation", v)} options={RELATION_OPTS_PRIMARY} />
          </div>
          <div className="col-span-3">
            <Label required>Phone</Label>
            <Input value={form.ecPhone} onChange={v => set("ecPhone", v)} placeholder="Mobile number" prefix={form.countryCode} />
          </div>
        </div>
      </div>
      <div>
        <SectionHead icon={PiUsers} title="Secondary Contact" sub="Optional backup contact" />
        <div className="mt-5 grid grid-cols-3 gap-5">
          <div className="col-span-2">
            <Label>Full Name</Label>
            <Input value={form.ec2Name} onChange={v => set("ec2Name", v)} placeholder="e.g. Meena Sharma" />
          </div>
          <div>
            <Label>Relation</Label>
            <Select value={form.ec2Relation} onChange={v => set("ec2Relation", v)} options={RELATION_OPTS_SEC} />
          </div>
          <div className="col-span-3">
            <Label>Phone</Label>
            <Input value={form.ec2Phone} onChange={v => set("ec2Phone", v)} placeholder="Mobile number" prefix={form.countryCode} />
          </div>
        </div>
      </div>
      <div>
        <SectionHead icon={PiMapPin} title="Residential Address" />
        <div className="mt-5 grid grid-cols-3 gap-5">
          <div className="col-span-3">
            <Label>Street Address</Label>
            <Input value={form.address} onChange={v => set("address", v)} placeholder="House No., Street, Area" />
          </div>
          <div><Label>City</Label><Input value={form.city} onChange={v => set("city", v)} placeholder={isIN ? "e.g. Chennai" : "e.g. Dallas"} /></div>
          <div><Label>State</Label><Input value={form.state} onChange={v => set("state", v)} placeholder={isIN ? "e.g. Tamil Nadu" : "e.g. Texas"} /></div>
          <div><Label>{isIN ? "PIN Code" : "ZIP Code"}</Label><Input value={form.pincode} onChange={v => set("pincode", v)} placeholder={isIN ? "600001" : "75201"} /></div>
        </div>
      </div>
    </div>
  );

  const Step4 = (
    <div className="space-y-7">
      {isIN ? (
        <div>
          <SectionHead icon={PiIdentificationCard} title="Indian Identity Details" sub="ABHA and Aadhaar — stored encrypted, never logged" />
          <div className="mt-5 grid grid-cols-3 gap-5">
            <div className="col-span-2">
              <Label>ABHA Number</Label>
              <Input value={form.abhaNumber} onChange={v => set("abhaNumber", v)}
                placeholder="14-digit Ayushman Bharat Health Account"
                prefix={<HIcon src={hi("symbols", "health")} className="h-3.5 w-3.5" />} />
              <p className="mt-1 font-sans text-[9.5px] text-muted-foreground/60">Optional — links to national health records</p>
            </div>
            <div>
              <Label>Aadhaar (last 4 digits only)</Label>
              <Input value={form.aadhaarLast4} onChange={v => set("aadhaarLast4", v.slice(0, 4))} placeholder="XXXX" type="password" />
              <p className="mt-1 font-sans text-[9.5px] text-muted-foreground/60">For identity verification only</p>
            </div>
          </div>
        </div>
      ) : (
        <div>
          <SectionHead icon={PiIdentificationCard} title="US Identity Details" sub="SSN stored encrypted — last 4 digits only" />
          <div className="mt-5 grid grid-cols-3 gap-5">
            <div>
              <Label>SSN (last 4 digits)</Label>
              <Input value={form.ssnLast4} onChange={v => set("ssnLast4", v.slice(0, 4))} placeholder="XXXX" type="password" />
              <p className="mt-1 font-sans text-[9.5px] text-muted-foreground/60">Never stored in full — HIPAA compliant</p>
            </div>
            <div className="col-span-2">
              <Label>Medicare ID</Label>
              <Input value={form.medicareId} onChange={v => set("medicareId", v)} placeholder="e.g. 1EG4-TE5-MK72" />
            </div>
          </div>
        </div>
      )}
      <div>
        <SectionHead icon={PiIdentificationCard} title="Government Photo ID" sub="For in-person identity verification" />
        <div className="mt-5 grid grid-cols-3 gap-5">
          <div>
            <Label>ID Type</Label>
            <Select value={form.govtIdType} onChange={v => set("govtIdType", v)} options={GOVT_ID_OPTS} />
          </div>
          <div className="col-span-2"><Label>ID Number</Label><Input value={form.govtIdNumber} onChange={v => set("govtIdNumber", v)} placeholder="ID number" /></div>
        </div>
      </div>
      <div>
        <SectionHead icon={PiStethoscope} title="Referral Details" sub="Leave blank for walk-in patients" />
        <div className="mt-5 grid grid-cols-3 gap-5">
          <div><Label>Referred By (Doctor)</Label><Input value={form.referredBy} onChange={v => set("referredBy", v)} placeholder="e.g. Dr. Anand Kumar" /></div>
          <div className="col-span-2"><Label>Referring Hospital / Clinic</Label><Input value={form.referralHospital} onChange={v => set("referralHospital", v)} placeholder={isIN ? "e.g. Apollo Hospitals" : "e.g. Baylor Scott & White"} /></div>
          <div className="col-span-3">
            <Label>Referral Notes</Label>
            <textarea value={form.referralNotes} onChange={e => set("referralNotes", e.target.value)}
              rows={2} placeholder="Brief clinical reason for referral…"
              className="w-full resize-none rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-foreground/40 transition-colors"
            />
          </div>
        </div>
      </div>
    </div>
  );

  const Step5 = (
    <div className="space-y-7">
      <div>
        <SectionHead icon={PiCreditCard} title="Payment Mode" />
        <div className="mt-4">
          <RadioGroup value={form.paymentMode} onChange={v => set("paymentMode", v)}
            options={isIN
              ? [{ value: "cash", label: "Cash" }, { value: "card", label: "Card / UPI" }, { value: "insurance", label: "Insurance" }, { value: "govt", label: "Govt Scheme" }]
              : [{ value: "cash", label: "Self Pay" }, { value: "card", label: "Card" }, { value: "insurance", label: "Insurance" }, { value: "medicare", label: "Medicare" }, { value: "medicaid", label: "Medicaid" }]}
          />
        </div>
      </div>
      {isIN && (form.paymentMode === "insurance" || form.paymentMode === "govt") && (
        <div>
          <SectionHead icon={PiShieldCheck} title="Insurance / TPA Details" />
          <div className="mt-5 grid grid-cols-3 gap-5">
            <div className="col-span-2"><Label>Insurance Provider</Label><Input value={form.insurerIN} onChange={v => set("insurerIN", v)} placeholder="e.g. Star Health, HDFC Ergo, PMJAY" /></div>
            <div><Label>Policy Number</Label><Input value={form.policyNumber} onChange={v => set("policyNumber", v)} placeholder="Policy / Card number" /></div>
            <div className="col-span-2"><Label>TPA Name</Label><Input value={form.tpaName} onChange={v => set("tpaName", v)} placeholder="e.g. Medi Assist, Health India TPA" /></div>
            <div><Label>Co-pay Amount (₹)</Label><Input value={form.copayAmount} onChange={v => set("copayAmount", v)} placeholder="0" prefix="₹" /></div>
          </div>
        </div>
      )}
      {!isIN && form.paymentMode === "insurance" && (
        <div>
          <SectionHead icon={PiShieldCheck} title="Insurance Details" />
          <div className="mt-5 grid grid-cols-3 gap-5">
            <div className="col-span-2"><Label>Insurance Carrier</Label><Input value={form.insurerUS} onChange={v => set("insurerUS", v)} placeholder="e.g. Blue Cross, Aetna, UnitedHealth" /></div>
            <div><Label>Member ID</Label><Input value={form.memberId} onChange={v => set("memberId", v)} placeholder="Member / Subscriber ID" /></div>
            <div><Label>Group Number</Label><Input value={form.groupNumber} onChange={v => set("groupNumber", v)} placeholder="Group / Plan number" /></div>
            <div><Label>Co-pay Amount ($)</Label><Input value={form.copayAmount} onChange={v => set("copayAmount", v)} placeholder="0.00" prefix="$" /></div>
          </div>
        </div>
      )}
      {!isIN && form.paymentMode === "medicaid" && (
        <div>
          <SectionHead icon={PiBuildings} title="Medicaid Details" />
          <div className="mt-5"><Label>Medicaid ID</Label><Input value={form.medicaidId} onChange={v => set("medicaidId", v)} placeholder="Medicaid beneficiary ID" /></div>
        </div>
      )}
      <div>
        <SectionHead icon={PiClipboardText} title="Clinical Notes" sub="Optional — visible to attending staff only" />
        <div className="mt-4">
          <textarea value={form.notes} onChange={e => set("notes", e.target.value)}
            rows={3} placeholder="Chief complaint, reason for visit, or any additional notes…"
            className="w-full resize-none rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-foreground/40 transition-colors"
          />
        </div>
      </div>
      <div className="rounded-2xl bg-muted/40 p-5 space-y-3">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">Registration Summary</p>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2">
          {[
            ["Name",        `${form.firstName} ${form.lastName}`.trim() || "—"],
            ["Type",        form.patientType || "—"],
            ["Region",      form.region === "IN" ? "India" : "USA"],
            ["Gender",      form.gender === "M" ? "Male" : form.gender === "F" ? "Female" : form.gender === "O" ? "Other" : "—"],
            ["DOB / Age",   form.ageMode === "dob" ? form.dob || "—" : `${form.age} yrs`],
            ["Blood Group", form.bloodGroup || "—"],
            ["Phone",       form.phone ? `${form.countryCode} ${form.phone}` : "—"],
            ["Payment",     form.paymentMode || "—"],
          ].map(([l, v]) => (
            <div key={l} className="flex items-center justify-between border-b border-border/30 py-1.5 last:border-0">
              <span className="font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{l}</span>
              <span className="font-sans text-[11px] font-semibold text-foreground">{v}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <span className="font-sans text-[9px] font-bold uppercase tracking-[0.18em] text-foreground/40">Generated Health ID</span>
          <span className="font-mono text-[12px] font-black" style={{ color: "var(--accent)" }}>{healthId}</span>
        </div>
      </div>
    </div>
  );

  const PANELS: Record<Step, React.ReactNode> = { 1: Step1, 2: Step2, 3: Step3, 4: Step4, 5: Step5 };

  // ── Success screen ───────────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center gap-6 py-12 text-center">
        <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={POP_SPRING}
          className="flex h-20 w-20 items-center justify-center rounded-full"
          style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--card))" }}>
          <PiCheckCircle className="size-10" style={{ color: "var(--accent)" }} />
        </motion.div>
        <div>
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">Registration Complete</p>
          <h2 className="mt-1 font-display text-[26px] font-black leading-tight tracking-[-0.03em] text-foreground">Patient Registered</h2>
          <p className="mt-2 font-sans text-[13px] text-muted-foreground">
            {form.firstName} {form.lastName} has been successfully registered.
          </p>
        </div>
        <HealthIdBadge id={healthId} />
        <div className="flex items-center gap-3">
          <button onClick={handleReset}
            className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-5 py-2.5 font-sans text-[12px] font-semibold transition-colors hover:bg-muted">
            <PiPlus className="size-4" /> Register Another
          </button>
          <button className="flex items-center gap-2 rounded-full px-5 py-2.5 font-sans text-[12px] font-bold"
            style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
            View Patient Chart →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header — only shown on full page */}
      {showHeader && (
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
              Dashboard › Patients › Register
            </p>
            <h1 className="mt-1 font-display text-[28px] font-black leading-none tracking-[-0.04em] text-foreground">
              Register Patient
            </h1>
            <p className="mt-1 font-sans text-[12px] text-muted-foreground">
              New registration — a Health ID will be auto-generated on completion
            </p>
          </div>
          <HealthIdBadge id={healthId} />
        </div>
      )}

      {/* Existing patient search */}
      <div>
        <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Already Registered?</p>
        <ExistingPatientSearch onSelect={p => setSelectedExisting(p)} />
        <AnimatePresence>
          {selectedExisting && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              transition={PANEL_SPRING}
              className="mt-3 flex items-center gap-4 rounded-2xl border border-border/50 bg-card p-4"
              style={{ borderLeft: "3px solid var(--accent)" }}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted font-sans text-[13px] font-bold text-foreground">
                {selectedExisting.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-sans text-[13px] font-bold text-foreground">{selectedExisting.name}</p>
                <p className="font-mono text-[10.5px] text-muted-foreground">{selectedExisting.id} · DOB {selectedExisting.dob} · {selectedExisting.phone}</p>
              </div>
              <button className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11px] font-bold"
                style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                Open Chart →
              </button>
              <button onClick={() => setSelectedExisting(null)}
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-muted text-muted-foreground">
                <PiX className="size-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Step bar */}
      <StepBar current={step} onGoTo={s => setStep(s)} />

      {/* Form card */}
      <div className="rounded-2xl bg-card p-8">
        <AnimatePresence mode="wait">
          <motion.div key={step}
            initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}>
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full font-mono text-[11px] font-bold"
                style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                {step}
              </span>
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">Step {step} of {STEPS.length}</p>
                <h2 className="font-display text-[17px] font-black tracking-[-0.02em] text-foreground">{STEPS[step - 1].label}</h2>
              </div>
            </div>
            {PANELS[step]}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button onClick={() => setStep(s => Math.max(1, s - 1) as Step)} disabled={step === 1}
          className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-5 py-2.5 font-sans text-[12px] font-semibold transition-colors hover:bg-muted disabled:opacity-30 disabled:pointer-events-none">
          <PiArrowLeft className="size-4" /> Back
        </button>
        <div className="flex items-center gap-1.5">
          {STEPS.map((_, i) => (
            <span key={i} className="rounded-full transition-all"
              style={{ width: step === i + 1 ? 20 : 6, height: 6, background: i + 1 <= step ? "var(--accent)" : "var(--muted)" }} />
          ))}
        </div>
        {step < 5 ? (
          <button onClick={() => setStep(s => Math.min(5, s + 1) as Step)}
            className="flex items-center gap-2 rounded-full px-5 py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110"
            style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
            Continue <PiArrowRight className="size-4" />
          </button>
        ) : (
          <button onClick={handleSubmit}
            className="flex items-center gap-2 rounded-full px-6 py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110"
            style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
            <PiFloppyDisk className="size-4" /> Register Patient
          </button>
        )}
      </div>
    </div>
  );
}
