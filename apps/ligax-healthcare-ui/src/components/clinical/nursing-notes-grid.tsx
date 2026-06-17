"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiPlus, PiX, PiCheck, PiMagnifyingGlass,
  PiCaretDown, PiNote, PiWarningCircle,
  PiHeartbeat, PiUser, PiClock,
} from "react-icons/pi";
import { PANEL_SPRING } from "@/lib/motion";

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

// ─── Types ────────────────────────────────────────────────────────────────────

export type NoteContext = "OPD" | "IPD";
export type NoteType =
  | "routine-check" | "vitals" | "medication-given"
  | "observation" | "incident" | "handover"
  | "pre-procedure" | "post-procedure";
export type Shift = "day" | "evening" | "night";
export type NotePriority = "routine" | "urgent" | "critical";

export interface VitalsSnapshot {
  bp?: string; hr?: number; spo2?: number; temp?: number;
}

export interface NursingNote {
  id: string;
  patientName: string;
  patientId: string;
  location: string;       // Room number (OPD) or Bed/Ward (IPD)
  nurse: string;
  shift: Shift;
  time: string;           // HH:MM
  date: string;           // YYYY-MM-DD
  type: NoteType;
  priority: NotePriority;
  content: string;
  vitals?: VitalsSnapshot;
  tags: string[];
  flagged: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const NOTE_TYPE_META: Record<NoteType, { label: string; color: string; icon: string }> = {
  "routine-check":   { label: "Routine Check",     color: "oklch(0.65 0.22 145)", icon: "/health-icons/filled/symbols/heartbeat.svg" },
  "vitals":          { label: "Vitals",             color: "oklch(0.55 0.22 27)",  icon: "/health-icons/filled/symbols/heartbeat.svg" },
  "medication-given":{ label: "Medication Given",   color: "oklch(0.55 0.15 250)", icon: "/health-icons/filled/medications/pill_1.svg" },
  "observation":     { label: "Observation",        color: "oklch(0.60 0.18 200)", icon: "/health-icons/filled/symbols/clinical_f.svg" },
  "incident":        { label: "Incident",           color: "oklch(0.45 0.22 15)",  icon: "/health-icons/filled/symbols/risk_analysis.svg" },
  "handover":        { label: "Handover",           color: "oklch(0.60 0.16 290)", icon: "/health-icons/filled/symbols/discharge.svg" },
  "pre-procedure":   { label: "Pre-Procedure",      color: "oklch(0.62 0.16 80)",  icon: "/health-icons/filled/symbols/clinical_f.svg" },
  "post-procedure":  { label: "Post-Procedure",     color: "oklch(0.55 0.18 160)", icon: "/health-icons/filled/symbols/discharge.svg" },
};

const SHIFT_META: Record<Shift, { label: string; color: string; hours: string }> = {
  day:     { label: "Day Shift",     color: "oklch(0.62 0.16 80)",  hours: "07:00–15:00" },
  evening: { label: "Evening Shift", color: "oklch(0.55 0.22 27)",  hours: "15:00–23:00" },
  night:   { label: "Night Shift",   color: "oklch(0.55 0.15 250)", hours: "23:00–07:00" },
};

const PRIORITY_META: Record<NotePriority, { color: string }> = {
  routine:  { color: "oklch(0.65 0.22 145)" },
  urgent:   { color: "oklch(0.62 0.16 80)"  },
  critical: { color: "oklch(0.45 0.22 15)"  },
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const OPD_NOTES: NursingNote[] = [
  {
    id:"NN-O01", patientName:"Rajiv Sharma",    patientId:"MRN-EMR001", location:"Room 3",
    nurse:"Nurse Priya S.", shift:"day", time:"10:14", date:"2024-05-21",
    type:"vitals", priority:"urgent",
    content:"BP 148/94 mmHg — elevated. Reported dizziness. Notified Dr. Arjun Mehta. Patient advised to sit and rest. Repeat BP in 15 min.",
    vitals:{ bp:"148/94", hr:82, spo2:97, temp:37.1 },
    tags:["Hypertension","BP Alert"], flagged:true,
  },
  {
    id:"NN-O02", patientName:"Kavya Reddy",     patientId:"MRN-EMR002", location:"Room 5",
    nurse:"Nurse Fatima H.", shift:"day", time:"09:00", date:"2024-05-21",
    type:"routine-check", priority:"routine",
    content:"Pre-consultation check completed. Weight 62 kg, BMI 23.4. Patient calm, vitals stable. Directed to Dr. Priya Nair's consultation bay.",
    vitals:{ bp:"118/76", hr:72, spo2:99, temp:36.6 },
    tags:["Pre-consult","Endocrinology"], flagged:false,
  },
  {
    id:"NN-O03", patientName:"Ananya Krishnan", patientId:"MRN-OPD012", location:"Room 1",
    nurse:"Nurse Arun K.", shift:"day", time:"11:05", date:"2024-05-21",
    type:"medication-given", priority:"routine",
    content:"Administered Paracetamol 500mg PO as per Dr. Riya Patel's verbal order for fever. Patient temperature 38.4°C pre-dose. Patient tolerated well. Monitoring in progress.",
    vitals:{ temp:38.4, hr:92, spo2:98 },
    tags:["Medication","Fever"], flagged:false,
  },
  {
    id:"NN-O04", patientName:"Samuel Nwosu",    patientId:"MRN-OPD045", location:"Room 4",
    nurse:"Nurse Priya S.", shift:"day", time:"10:58", date:"2024-05-21",
    type:"observation", priority:"routine",
    content:"Patient arrived for telehealth follow-up but came in person. Joints visibly swollen — bilateral wrist and MCP joints. Functional limitation noted. Reported morning stiffness >1 hour. Documentation sent to Dr. Arjun Mehta.",
    tags:["Rheumatology","Joint Swelling"], flagged:false,
  },
  {
    id:"NN-O05", patientName:"Lena Hoffmann",   patientId:"MRN-OPD089", location:"Room 2",
    nurse:"Nurse Fatima H.", shift:"day", time:"09:52", date:"2024-05-21",
    type:"routine-check", priority:"routine",
    content:"Thyroid review visit. Patient relaxed. No palpitations, no tremor noted. Weight stable at 65 kg. TSH results discussed with patient by Dr. Priya Nair.",
    vitals:{ bp:"122/78", hr:70, spo2:99, temp:36.8 },
    tags:["Thyroid","Review"], flagged:false,
  },
  {
    id:"NN-O06", patientName:"Rajiv Sharma",    patientId:"MRN-EMR001", location:"Room 3",
    nurse:"Nurse Priya S.", shift:"day", time:"10:30", date:"2024-05-21",
    type:"handover", priority:"routine",
    content:"Handover to afternoon shift: Rajiv Sharma — BP still elevated at 142/88 after repeat check. Dr. Mehta has adjusted Losartan. Patient education given re: medication compliance. Follow-up BP check scheduled 14:00.",
    tags:["Handover","BP Follow-up"], flagged:false,
  },
];

const IPD_NOTES: NursingNote[] = [
  {
    id:"NN-I01", patientName:"James O'Brien",   patientId:"MRN-EMR003", location:"Cardio Ward · Bed 4A",
    nurse:"ICU Nurse Lead", shift:"day", time:"08:30", date:"2024-05-21",
    type:"vitals", priority:"critical",
    content:"Morning round vitals: BP 132/82, HR 74 irregularly irregular, SpO₂ 96% on 2L O₂. Weight 85 kg — 2 kg gain since yesterday. Bilateral ankle oedema 1+. JVP elevated. Notified Dr. Arjun Mehta. IV Furosemide 80mg administered as per order.",
    vitals:{ bp:"132/82", hr:74, spo2:96, temp:36.9 },
    tags:["HFpEF","Fluid Balance","Critical"], flagged:true,
  },
  {
    id:"NN-I02", patientName:"Meera Pillai",    patientId:"MRN-IPD002", location:"Gen Med · Bed 2B",
    nurse:"Nurse Arun K.", shift:"day", time:"09:15", date:"2024-05-21",
    type:"medication-given", priority:"routine",
    content:"Administered as per medication chart: Metformin 500mg BD (morning dose), Losartan 50mg OD, Atorvastatin 20mg (held — patient fasting for morning investigations). IV line patent, no signs of phlebitis.",
    tags:["Medication Round","Diabetes"], flagged:false,
  },
  {
    id:"NN-I03", patientName:"James O'Brien",   patientId:"MRN-EMR003", location:"Cardio Ward · Bed 4A",
    nurse:"ICU Nurse Lead", shift:"day", time:"10:00", date:"2024-05-21",
    type:"observation", priority:"urgent",
    content:"Post-diuresis observation: urine output 420 mL/hr × 1 hour after IV Furosemide. Fluid balance chart updated. Patient reports reduced breathlessness. Repeat SpO₂ 97%. Still in AF rhythm on cardiac monitor.",
    vitals:{ hr:76, spo2:97 },
    tags:["Fluid Output","Post-Diuresis"], flagged:false,
  },
  {
    id:"NN-I04", patientName:"Arjun Das",       patientId:"MRN-IPD007", location:"Surgery Ward · Bed 7C",
    nurse:"Nurse Sunita V.", shift:"day", time:"07:45", date:"2024-05-21",
    type:"pre-procedure", priority:"routine",
    content:"Pre-op checklist completed. Consent form verified and signed. NBM since 22:00 yesterday. IV access 18G right forearm. Marking confirmed by surgical team. Pre-med Midazolam 2mg IV administered at 07:30 as per anaesthesia order. Patient transferred to OT at 08:15.",
    tags:["Pre-op","OT Prep"], flagged:false,
  },
  {
    id:"NN-I05", patientName:"Arjun Das",       patientId:"MRN-IPD007", location:"Surgery Ward · Bed 7C",
    nurse:"Nurse Sunita V.", shift:"day", time:"12:30", date:"2024-05-21",
    type:"post-procedure", priority:"routine",
    content:"Post-op recovery. Returned from OT at 12:00. Vitals stable. Wound dressing intact — no ooze. IV Morphine PCA in use — patient reports pain 3/10. Encouraged deep breathing exercises. Fluid chart maintained.",
    vitals:{ bp:"118/72", hr:78, spo2:98, temp:36.7 },
    tags:["Post-op","Pain Management"], flagged:false,
  },
  {
    id:"NN-I06", patientName:"Meera Pillai",    patientId:"MRN-IPD002", location:"Gen Med · Bed 2B",
    nurse:"Nurse Priya S.", shift:"evening", time:"15:30", date:"2024-05-21",
    type:"handover", priority:"routine",
    content:"Evening shift handover received. Meera Pillai — Day 3 admission for uncontrolled T2DM. Glucose 11.2 mmol/L this afternoon, sliding scale insulin given. Diet counselling completed. Plan: repeat BMS at 20:00. No overnight concerns.",
    tags:["Handover","Diabetes Management"], flagged:false,
  },
  {
    id:"NN-I07", patientName:"Hassan Al-Rashid",patientId:"MRN-IPD011", location:"ICU · Bed ICU-2",
    nurse:"ICU Nurse Lead", shift:"night", time:"02:15", date:"2024-05-21",
    type:"incident", priority:"critical",
    content:"INCIDENT: Patient pulled out NG tube at 02:10. Remained calm on reassurance. NG tube re-inserted by on-call registrar. Position confirmed on X-ray. Restraint mittens applied with consent per protocol. Incident form completed. Family notified at 02:30.",
    tags:["Incident","ICU","NG Tube"], flagged:true,
  },
  {
    id:"NN-I08", patientName:"James O'Brien",   patientId:"MRN-EMR003", location:"Cardio Ward · Bed 4A",
    nurse:"Nurse Arun K.", shift:"night", time:"00:00", date:"2024-05-21",
    type:"vitals", priority:"urgent",
    content:"Midnight vitals: BP 138/86, HR 80 irregularly irregular, SpO₂ 96% RA. Patient resting. Slight increase in oedema bilaterally. Fluid balance: +320 mL at midnight. Dr. on call updated via phone — continue current plan.",
    vitals:{ bp:"138/86", hr:80, spo2:96, temp:36.8 },
    tags:["Night Round","Cardiology"], flagged:false,
  },
];

// ─── Add Note Drawer ──────────────────────────────────────────────────────────

const NOTE_TYPE_OPTIONS: NoteType[] = [
  "routine-check","vitals","medication-given","observation",
  "incident","handover","pre-procedure","post-procedure",
];

interface AddNoteForm {
  patientName: string; patientId: string; location: string;
  nurse: string; shift: Shift; type: NoteType;
  priority: NotePriority; content: string;
  bp: string; hr: string; spo2: string; temp: string;
  tags: string;
}

function AddNoteDrawer({ open, context, onClose, onSave }: {
  open: boolean; context: NoteContext;
  onClose: () => void; onSave: (note: NursingNote) => void;
}) {
  const blank: AddNoteForm = {
    patientName:"", patientId:"", location:"", nurse:"",
    shift:"day", type:"routine-check", priority:"routine",
    content:"", bp:"", hr:"", spo2:"", temp:"", tags:"",
  };
  const [form, setForm] = useState<AddNoteForm>(blank);
  const [saved, setSaved] = useState(false);
  const set = (k: keyof AddNoteForm, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!open) { setForm(blank); setSaved(false); }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [open, onClose]);

  const canSave = form.patientName.trim() && form.content.trim() && form.nurse.trim() && form.location.trim();

  const handleSave = () => {
    if (!canSave) return;
    const vitals: VitalsSnapshot = {};
    if (form.bp)   vitals.bp   = form.bp;
    if (form.hr)   vitals.hr   = Number(form.hr);
    if (form.spo2) vitals.spo2 = Number(form.spo2);
    if (form.temp) vitals.temp = Number(form.temp);
    const note: NursingNote = {
      id: `NN-${Date.now()}`,
      patientName: form.patientName,
      patientId:   form.patientId || "MRN-NEW",
      location:    form.location,
      nurse:       form.nurse,
      shift:       form.shift,
      time:        new Date().toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit", hour12:false }),
      date:        new Date().toISOString().split("T")[0],
      type:        form.type,
      priority:    form.priority,
      content:     form.content,
      vitals:      Object.keys(vitals).length ? vitals : undefined,
      tags:        form.tags.split(",").map(t => t.trim()).filter(Boolean),
      flagged:     form.priority === "critical",
    };
    onSave(note);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 1400);
  };

  const inp = "h-9 w-full rounded-xl border border-border/50 bg-background px-3 font-sans text-[11.5px] placeholder:text-muted-foreground/35 focus:border-foreground/40 focus:outline-none transition-colors";
  const sel = "h-9 w-full rounded-xl border border-border/50 bg-background px-3 font-sans text-[11.5px] focus:outline-none transition-colors appearance-none cursor-pointer";

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} transition={{ duration:0.18 }}
            className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
          <motion.div initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }} transition={PANEL_SPRING}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-[520px] flex-col bg-background shadow-2xl"
            style={{ borderLeft:"1px solid var(--border)" }}>

            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-border/40 px-6 py-4">
              <div>
                <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                  {context} · New Nursing Note
                </p>
                <h2 className="mt-0.5 font-display text-[20px] font-black leading-none tracking-[-0.03em]">
                  Add Nursing Note
                </h2>
              </div>
              <button onClick={onClose} aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
                <PiX className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {/* Patient + Location */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">Patient Name</label>
                  <input value={form.patientName} onChange={e => set("patientName", e.target.value)}
                    placeholder="Full name" className={inp} />
                </div>
                <div>
                  <label className="block mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">
                    {context === "OPD" ? "Room / Bay" : "Ward · Bed"}
                  </label>
                  <input value={form.location} onChange={e => set("location", e.target.value)}
                    placeholder={context === "OPD" ? "e.g. Room 3" : "e.g. Cardio · Bed 4A"} className={inp} />
                </div>
              </div>

              {/* Nurse + Shift */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">Nurse Name</label>
                  <input value={form.nurse} onChange={e => set("nurse", e.target.value)}
                    placeholder="Your name" className={inp} />
                </div>
                <div>
                  <label className="block mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">Shift</label>
                  <div className="relative">
                    <select value={form.shift} onChange={e => set("shift", e.target.value)} className={sel}>
                      <option value="day">Day (07:00–15:00)</option>
                      <option value="evening">Evening (15:00–23:00)</option>
                      <option value="night">Night (23:00–07:00)</option>
                    </select>
                    <PiCaretDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 size-3 text-muted-foreground/50" />
                  </div>
                </div>
              </div>

              {/* Note Type + Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">Note Type</label>
                  <div className="relative">
                    <select value={form.type} onChange={e => set("type", e.target.value)} className={sel}>
                      {NOTE_TYPE_OPTIONS.map(t => (
                        <option key={t} value={t}>{NOTE_TYPE_META[t].label}</option>
                      ))}
                    </select>
                    <PiCaretDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 size-3 text-muted-foreground/50" />
                  </div>
                </div>
                <div>
                  <label className="block mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">Priority</label>
                  <div className="flex gap-1.5">
                    {(["routine","urgent","critical"] as NotePriority[]).map(p => (
                      <button key={p} type="button" onClick={() => set("priority", p)}
                        className="flex-1 rounded-xl border py-1.5 font-sans text-[10px] font-bold capitalize transition-colors"
                        style={form.priority === p
                          ? { borderColor: PRIORITY_META[p].color, background:`${PRIORITY_META[p].color}15`, color: PRIORITY_META[p].color }
                          : { borderColor:"var(--border)", color:"var(--muted-foreground)" }}>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Vitals */}
              <div>
                <label className="flex items-center gap-1.5 mb-2 font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">
                  <PiHeartbeat className="size-3.5" /> Vitals (optional)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { key:"bp",   placeholder:"BP",   unit:"mmHg" },
                    { key:"hr",   placeholder:"HR",   unit:"bpm"  },
                    { key:"spo2", placeholder:"SpO₂", unit:"%"    },
                    { key:"temp", placeholder:"Temp", unit:"°C"   },
                  ].map(v => (
                    <div key={v.key}>
                      <div className="relative">
                        <input value={form[v.key as keyof AddNoteForm]} onChange={e => set(v.key as keyof AddNoteForm, e.target.value)}
                          placeholder={v.placeholder}
                          className="h-9 w-full rounded-xl border border-border/50 bg-background px-2.5 font-mono text-[11px] placeholder:text-muted-foreground/35 focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                      <p className="mt-0.5 text-center font-sans text-[8.5px] text-muted-foreground/50">{v.unit}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Note content */}
              <div>
                <label className="flex items-center gap-1.5 mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">
                  <PiNote className="size-3.5" /> Note
                  <span style={{ color:"oklch(0.55 0.22 27)" }}>*</span>
                </label>
                <textarea value={form.content} onChange={e => set("content", e.target.value)}
                  placeholder="Detailed nursing observation, action taken, patient response…"
                  rows={5}
                  className="w-full resize-none rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12px] placeholder:text-muted-foreground/35 focus:border-foreground/40 focus:outline-none transition-colors" />
              </div>

              {/* Tags */}
              <div>
                <label className="block mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.20em] text-foreground/40">Tags (comma separated)</label>
                <input value={form.tags} onChange={e => set("tags", e.target.value)}
                  placeholder="e.g. Hypertension, BP Alert, Cardiology"
                  className={inp} />
              </div>
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-border/40 px-6 py-4">
              {saved ? (
                <div className="flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12px] font-bold"
                  style={{ background:"oklch(0.65 0.22 145 / 0.15)", color:"oklch(0.50 0.22 145)" }}>
                  <PiCheck className="size-4" /> Note Saved
                </div>
              ) : (
                <div className="flex gap-2">
                  <button onClick={onClose}
                    className="rounded-full border border-border/60 px-5 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted">
                    Cancel
                  </button>
                  <button onClick={handleSave} disabled={!canSave}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110 disabled:opacity-40"
                    style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
                    <PiCheck className="size-4" /> Save Note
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

// ─── Note Card ────────────────────────────────────────────────────────────────

function NoteCard({ note }: { note: NursingNote }) {
  const [expanded, setExpanded] = useState(false);
  const tm = NOTE_TYPE_META[note.type];
  const sm = SHIFT_META[note.shift];
  const pm = PRIORITY_META[note.priority];

  return (
    <motion.div layout
      className="rounded-2xl bg-card overflow-hidden"
      style={{ border: note.flagged ? `1px solid ${pm.color}50` : "1px solid var(--border)" }}>
      {/* Flag stripe */}
      {note.flagged && (
        <div className="h-1 w-full" style={{ background: pm.color }} />
      )}

      <div className="p-4">
        {/* Top row */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Note type badge */}
            <span className="flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[8px] font-black uppercase"
              style={{ background:`${tm.color}15`, color:tm.color }}>
              <HIcon src={tm.icon} className="size-2.5" />
              {tm.label}
            </span>
            {/* Shift badge */}
            <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-semibold"
              style={{ background:`${sm.color}12`, color:sm.color }}>
              {sm.label}
            </span>
            {/* Priority (only if non-routine) */}
            {note.priority !== "routine" && (
              <span className="flex items-center gap-0.5 rounded-full px-2 py-0.5 font-sans text-[8px] font-black uppercase"
                style={{ background:`${pm.color}15`, color:pm.color }}>
                {note.priority === "critical" && <PiWarningCircle className="size-2.5 animate-pulse" />}
                {note.priority}
              </span>
            )}
          </div>
          <span className="shrink-0 font-mono text-[9.5px] text-muted-foreground/50">{note.time}</span>
        </div>

        {/* Patient + location */}
        <div className="flex items-start gap-2 mb-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted font-display text-[9px] font-black">
            {note.patientName.split(" ").map(w => w[0]).join("").slice(0,2)}
          </div>
          <div>
            <p className="font-sans text-[12px] font-bold text-foreground leading-tight">{note.patientName}</p>
            <p className="font-sans text-[9.5px] text-muted-foreground/60">{note.location}</p>
          </div>
        </div>

        {/* Vitals row */}
        {note.vitals && (
          <div className="mb-2.5 flex items-center gap-3 rounded-xl bg-muted/30 px-3 py-2">
            <PiHeartbeat className="size-3.5 shrink-0 text-muted-foreground/60" />
            {note.vitals.bp   && <span className="font-mono text-[10px] font-bold text-foreground">{note.vitals.bp} <span className="font-sans font-normal text-muted-foreground text-[8.5px]">mmHg</span></span>}
            {note.vitals.hr   && <span className="font-mono text-[10px] font-bold text-foreground">{note.vitals.hr} <span className="font-sans font-normal text-muted-foreground text-[8.5px]">bpm</span></span>}
            {note.vitals.spo2 && <span className="font-mono text-[10px] font-bold" style={{ color: note.vitals.spo2 < 95 ? "oklch(0.55 0.22 27)" : "oklch(0.65 0.22 145)" }}>{note.vitals.spo2}% <span className="font-sans font-normal text-muted-foreground text-[8.5px]">SpO₂</span></span>}
            {note.vitals.temp && <span className="font-mono text-[10px] font-bold" style={{ color: note.vitals.temp > 37.5 ? "oklch(0.55 0.22 27)" : "var(--foreground)" }}>{note.vitals.temp}°C</span>}
          </div>
        )}

        {/* Note text */}
        <p className={`font-sans text-[11.5px] leading-relaxed text-foreground/75 ${expanded ? "" : "line-clamp-2"}`}>
          {note.content}
        </p>
        {note.content.length > 100 && (
          <button onClick={() => setExpanded(e => !e)}
            className="mt-1 font-sans text-[10px] font-bold transition-colors"
            style={{ color:"var(--accent)" }}>
            {expanded ? "Show less" : "Read more"}
          </button>
        )}

        {/* Tags */}
        {note.tags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1">
            {note.tags.map(tag => (
              <span key={tag} className="rounded-full border border-border/40 px-2 py-0.5 font-sans text-[8.5px] text-muted-foreground/70">
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-3 flex items-center justify-between border-t border-border/30 pt-2.5">
          <div className="flex items-center gap-1.5">
            <PiUser className="size-3 text-muted-foreground/40" />
            <p className="font-sans text-[9.5px] text-muted-foreground/60">{note.nurse}</p>
          </div>
          <p className="font-mono text-[9px] text-muted-foreground/40">{note.date}</p>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Grid Component ──────────────────────────────────────────────────────

const ALL_TYPES: Array<{ value: NoteType | "all"; label: string }> = [
  { value:"all",            label:"All Types"     },
  { value:"routine-check",  label:"Routine Check" },
  { value:"vitals",         label:"Vitals"        },
  { value:"medication-given",label:"Medication"   },
  { value:"observation",    label:"Observation"   },
  { value:"incident",       label:"Incident"      },
  { value:"handover",       label:"Handover"      },
  { value:"pre-procedure",  label:"Pre-Procedure" },
  { value:"post-procedure", label:"Post-Procedure"},
];

const ALL_SHIFTS: Array<{ value: Shift | "all"; label: string }> = [
  { value:"all",     label:"All Shifts" },
  { value:"day",     label:"Day"        },
  { value:"evening", label:"Evening"    },
  { value:"night",   label:"Night"      },
];

export function NursingNotesGrid({ context }: { context: NoteContext }) {
  const seedNotes = context === "OPD" ? OPD_NOTES : IPD_NOTES;
  const [notes, setNotes]         = useState<NursingNote[]>(seedNotes);
  const [search, setSearch]       = useState("");
  const [typeFilter, setType]     = useState<NoteType | "all">("all");
  const [shiftFilter, setShift]   = useState<Shift | "all">("all");
  const [addOpen, setAddOpen]     = useState(false);

  const filtered = useMemo(() =>
    notes.filter(n =>
      (typeFilter  === "all" || n.type  === typeFilter)  &&
      (shiftFilter === "all" || n.shift === shiftFilter) &&
      (!search ||
        n.patientName.toLowerCase().includes(search.toLowerCase()) ||
        n.nurse.toLowerCase().includes(search.toLowerCase()) ||
        n.location.toLowerCase().includes(search.toLowerCase()) ||
        n.content.toLowerCase().includes(search.toLowerCase()) ||
        n.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))
      )
    ), [notes, typeFilter, shiftFilter, search]);

  const flagged = filtered.filter(n => n.flagged);

  return (
    <section>
      {/* Section header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            {context} · Clinical Documentation
          </p>
          <h2 className="mt-0.5 font-display text-[20px] font-black leading-none tracking-[-0.03em] text-foreground flex items-center gap-2">
            <HIcon src="/health-icons/filled/symbols/clinical_f.svg" className="size-5 text-foreground/60" />
            Nursing Notes
            <span className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-black"
              style={{ background:"var(--muted)", color:"var(--muted-foreground)" }}>
              {notes.length}
            </span>
            {flagged.length > 0 && (
              <span className="flex items-center gap-1 rounded-full px-2.5 py-0.5 font-sans text-[9px] font-black animate-pulse"
                style={{ background:"oklch(0.45 0.22 15 / 0.12)", color:"oklch(0.45 0.22 15)" }}>
                <PiWarningCircle className="size-3" /> {flagged.length} flagged
              </span>
            )}
          </h2>
        </div>
        <button onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiPlus className="size-3.5" /> Add Note
        </button>
      </div>

      {/* Filters row */}
      <div className="mb-4 flex items-center gap-2 flex-wrap">
        {/* Search */}
        <div className="flex h-8 items-center gap-2 rounded-xl border border-border/50 bg-card px-3 w-56 focus-within:border-foreground/40 transition-colors">
          <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground/50" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Patient, nurse, content…"
            className="flex-1 bg-transparent font-sans text-[11px] placeholder:text-muted-foreground/40 focus:outline-none" />
          {search && <button onClick={() => setSearch("")}><PiX className="size-3 text-muted-foreground/40" /></button>}
        </div>
        {/* Shift filter */}
        <div className="flex items-center gap-1">
          {ALL_SHIFTS.map(s => (
            <button key={s.value} onClick={() => setShift(s.value)}
              className="rounded-full px-3 py-1.5 font-sans text-[9.5px] font-bold transition-colors"
              style={shiftFilter === s.value
                ? { background:"var(--foreground)", color:"var(--background)" }
                : { color:"var(--muted-foreground)" }}>
              {s.label}
            </button>
          ))}
        </div>
        {/* Type filter */}
        <div className="flex items-center gap-1 flex-wrap">
          {ALL_TYPES.map(t => (
            <button key={t.value} onClick={() => setType(t.value)}
              className="rounded-full px-2.5 py-1 font-sans text-[9px] font-bold transition-colors"
              style={typeFilter === t.value
                ? { background: t.value === "all" ? "var(--foreground)" : (NOTE_TYPE_META[t.value as NoteType]?.color ?? "var(--foreground)"), color: t.value === "all" ? "var(--background)" : "oklch(0.99 0 0)" }
                : { color:"var(--muted-foreground)" }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/50 py-12">
          <PiNote className="size-10 text-muted-foreground/20" />
          <p className="font-sans text-[12px] text-muted-foreground/50">No nursing notes match the current filter</p>
        </div>
      ) : (
        <motion.div layout className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {filtered.map(note => (
              <NoteCard key={note.id} note={note} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Add Note Drawer */}
      <AddNoteDrawer
        open={addOpen}
        context={context}
        onClose={() => setAddOpen(false)}
        onSave={note => setNotes(prev => [note, ...prev])}
      />
    </section>
  );
}
