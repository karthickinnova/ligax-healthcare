"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiVideoCameraSlash, PiVideoCamera,
  PiMicrophoneSlash, PiMicrophone,
  PiPhoneDisconnect, PiMonitor,
  PiChatText,
  PiX, PiCheck, PiArrowRight,
  PiWifiHigh, PiWifiSlash,
  PiRecordFill, PiPaperclip,
  PiPaperPlaneTilt,
  PiNote, PiPlus, PiCalendarPlus,
  PiCaretDown, PiMagnifyingGlass,
  PiUserCircle, PiClock, PiCalendarBlank,
} from "react-icons/pi";
import { PANEL_SPRING } from "@/lib/motion";

// ─── Health Icon helper (SVG mask from /public) ───────────────────────────────
function HIcon({ src, className = "", style }: { src: string; className?: string; style?: React.CSSProperties }) {
  return (
    <span aria-hidden="true" className={`inline-block ${className}`}
      style={{
        maskImage: `url('${src}')`, WebkitMaskImage: `url('${src}')`,
        maskSize: "contain", WebkitMaskSize: "contain",
        maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat",
        maskPosition: "center", WebkitMaskPosition: "center",
        backgroundColor: "currentColor",
        ...style,
      }} />
  );
}

const HI = {
  telemedicine: "/health-icons/filled/symbols/telemedicine.svg",
  yes:          "/health-icons/filled/symbols/yes.svg",
  discharge:    "/health-icons/filled/symbols/discharge.svg",
  heartbeat:    "/health-icons/filled/symbols/heartbeat.svg",
  referral:     "/health-icons/filled/symbols/referral.svg",
  rx:           "/health-icons/filled/symbols/rx.svg",
  labSearch:    "/health-icons/filled/symbols/lab_search.svg",
  video:        "/health-icons/filled/symbols/telemedicine.svg",
  network:      "/health-icons/filled/symbols/secure_communication.svg",
} as const;

// ─── Schedule drawer ─────────────────────────────────────────────────────────

const DOCTORS_LIST = [
  { id:"D01", name:"Dr. Priya Nair",       specialty:"General Medicine"   },
  { id:"D02", name:"Dr. Arjun Mehta",      specialty:"Cardiology"         },
  { id:"D03", name:"Dr. Sara Al-Hassan",   specialty:"Endocrinology"      },
  { id:"D04", name:"Dr. Kevin O'Brien",    specialty:"Pulmonology"        },
  { id:"D05", name:"Dr. Liu Wei",          specialty:"Neurology"          },
  { id:"D06", name:"Dr. Fatima Diallo",    specialty:"Dermatology"        },
  { id:"D07", name:"Dr. Sven Lindqvist",   specialty:"Orthopedics"        },
  { id:"D08", name:"Dr. Kavya Reddy",      specialty:"Gynecology"         },
];

const TIME_SLOTS = [
  "08:00","08:30","09:00","09:30","10:00","10:30","11:00","11:30",
  "12:00","12:30","14:00","14:30","15:00","15:30","16:00","16:30",
  "17:00","17:30","18:00","18:30",
];

const VISIT_TYPES_LIST = ["New Consultation","Follow-up","Referral","Urgent","Second Opinion"] as const;

interface ScheduleForm {
  patientName: string; patientId: string; mobile: string;
  doctorId: string; date: string; time: string;
  visitType: string; chiefComplaint: string;
  sendLink: boolean; sendReminder: boolean;
}

const EMPTY_SCHEDULE: ScheduleForm = {
  patientName:"", patientId:"", mobile:"",
  doctorId:"", date:"", time:"",
  visitType:"New Consultation", chiefComplaint:"",
  sendLink:true, sendReminder:true,
};

function ScheduleTeleDrawer({ open, onClose, onSave }: {
  open: boolean;
  onClose: () => void;
  onSave: (f: ScheduleForm) => void;
}) {
  const [form, setForm] = useState<ScheduleForm>(EMPTY_SCHEDULE);
  const [step, setStep]   = useState<1 | 2>(1);
  const [saved, setSaved] = useState(false);
  const [doctorOpen, setDoctorOpen] = useState(false);
  const [doctorSearch, setDoctorSearch] = useState("");

  // Reset when closed
  useEffect(() => {
    if (!open) { setForm(EMPTY_SCHEDULE); setStep(1); setSaved(false); setDoctorSearch(""); }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [open, onClose]);

  const set = (k: keyof ScheduleForm, v: string | boolean) =>
    setForm(f => ({ ...f, [k]: v }));

  const filteredDoctors = DOCTORS_LIST.filter(d =>
    d.name.toLowerCase().includes(doctorSearch.toLowerCase()) ||
    d.specialty.toLowerCase().includes(doctorSearch.toLowerCase())
  );
  const selectedDoctor = DOCTORS_LIST.find(d => d.id === form.doctorId);

  const canProceed = step === 1
    ? form.patientName.trim() && form.mobile.trim()
    : form.doctorId && form.date && form.time;

  const handleSave = () => {
    onSave(form);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 1600);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={PANEL_SPRING}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-[440px] flex-col bg-background shadow-2xl"
            style={{ borderLeft: "1px solid var(--border)" }}>

            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-border/40 px-6 py-4">
              <div>
                <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                  Telemedicine · New
                </p>
                <h2 className="mt-0.5 font-display text-[20px] font-black leading-none tracking-[-0.03em] text-foreground">
                  Schedule a Call
                </h2>
              </div>
              <button onClick={onClose} aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border/50 transition-colors hover:bg-muted">
                <PiX className="size-4" />
              </button>
            </div>

            {/* Step indicator */}
            <div className="flex shrink-0 items-center gap-3 border-b border-border/40 px-6 py-3">
              {([1,2] as const).map(s => (
                <button key={s} onClick={() => s < step && setStep(s)}
                  className="flex items-center gap-2 transition-opacity"
                  style={{ opacity: s > step ? 0.35 : 1 }}>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-black"
                    style={step === s
                      ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                      : s < step
                        ? { background: "oklch(0.65 0.22 145)", color: "#fff" }
                        : { background: "var(--muted)", color: "var(--muted-foreground)" }}>
                    {s < step ? <PiCheck className="size-2.5" /> : s}
                  </span>
                  <span className="font-sans text-[10.5px] font-bold text-foreground/70">
                    {s === 1 ? "Patient" : "Schedule"}
                  </span>
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <AnimatePresence mode="wait">

                {/* ── Step 1: Patient ── */}
                {step === 1 && (
                  <motion.div key="s1"
                    initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.15 }}
                    className="space-y-4">

                    <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                      Patient Details
                    </p>

                    {/* Patient Name */}
                    <div className="space-y-1.5">
                      <label className="font-sans text-[10.5px] font-semibold text-foreground/70">
                        Full Name <span style={{ color: "var(--accent)" }}>*</span>
                      </label>
                      <input value={form.patientName}
                        onChange={e => set("patientName", e.target.value)}
                        placeholder="Patient full name"
                        className="w-full rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                    </div>

                    {/* Patient ID */}
                    <div className="space-y-1.5">
                      <label className="font-sans text-[10.5px] font-semibold text-foreground/70">
                        Health ID / MRN
                      </label>
                      <div className="relative">
                        <PiUserCircle className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/50" />
                        <input value={form.patientId}
                          onChange={e => set("patientId", e.target.value)}
                          placeholder="LX-2024-XXXXX or MRN"
                          className="w-full rounded-xl border border-border/50 bg-background pl-9 pr-3 py-2.5 font-mono text-[11.5px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                    </div>

                    {/* Mobile */}
                    <div className="space-y-1.5">
                      <label className="font-sans text-[10.5px] font-semibold text-foreground/70">
                        Mobile Number <span style={{ color: "var(--accent)" }}>*</span>
                      </label>
                      <input value={form.mobile}
                        onChange={e => set("mobile", e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                    </div>

                    {/* Visit Type */}
                    <div className="space-y-1.5">
                      <label className="font-sans text-[10.5px] font-semibold text-foreground/70">
                        Visit Type
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {VISIT_TYPES_LIST.map(vt => (
                          <button key={vt} onClick={() => set("visitType", vt)}
                            className="rounded-xl border px-3 py-2 font-sans text-[10.5px] font-semibold text-left transition-all"
                            style={form.visitType === vt
                              ? { borderColor: "var(--accent)", background: "color-mix(in oklch, var(--accent) 10%, var(--background))", color: "var(--accent)" }
                              : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                            {vt}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Chief Complaint */}
                    <div className="space-y-1.5">
                      <label className="font-sans text-[10.5px] font-semibold text-foreground/70">
                        Chief Complaint / Reason
                      </label>
                      <textarea value={form.chiefComplaint}
                        onChange={e => set("chiefComplaint", e.target.value)}
                        placeholder="Brief reason for the telemedicine consultation…"
                        rows={3}
                        className="w-full resize-none rounded-xl border border-border/50 bg-background px-3 py-2.5 font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:border-foreground/40 focus:outline-none transition-colors" />
                    </div>
                  </motion.div>
                )}

                {/* ── Step 2: Schedule ── */}
                {step === 2 && (
                  <motion.div key="s2"
                    initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.15 }}
                    className="space-y-5">

                    {/* Patient summary */}
                    <div className="flex items-center gap-3 rounded-xl border border-border/40 bg-muted/20 px-4 py-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-[12px] font-black bg-foreground text-background">
                        {form.patientName.split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase() || "?"}
                      </div>
                      <div className="min-w-0">
                        <p className="font-sans text-[12px] font-bold text-foreground truncate">{form.patientName || "—"}</p>
                        <p className="font-sans text-[9.5px] text-muted-foreground">{form.visitType} · {form.mobile || "No mobile"}</p>
                      </div>
                    </div>

                    <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                      Assign Doctor
                    </p>

                    {/* Doctor selector */}
                    <div className="relative">
                      <button onClick={() => setDoctorOpen(o => !o)}
                        className="flex w-full items-center justify-between rounded-xl border border-border/50 bg-background px-3 py-2.5 text-left transition-colors hover:border-foreground/30"
                        style={form.doctorId ? { borderColor: "var(--foreground)", color: "var(--foreground)" } : {}}>
                        <span className="font-sans text-[12px]" style={{ color: selectedDoctor ? "var(--foreground)" : "var(--muted-foreground)" }}>
                          {selectedDoctor ? selectedDoctor.name : "Select doctor…"}
                        </span>
                        <PiCaretDown className="size-3.5 text-muted-foreground" />
                      </button>
                      <AnimatePresence>
                        {doctorOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: -6, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -6, scale: 0.97 }}
                            transition={{ duration: 0.14 }}
                            className="absolute top-full left-0 right-0 z-10 mt-1.5 overflow-hidden rounded-xl border border-border/60 bg-popover shadow-lg">
                            <div className="flex items-center gap-2 border-b border-border/30 px-3 py-2">
                              <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground/50" />
                              <input autoFocus value={doctorSearch}
                                onChange={e => setDoctorSearch(e.target.value)}
                                placeholder="Search doctor or specialty…"
                                className="flex-1 bg-transparent font-sans text-[11.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none" />
                            </div>
                            <div className="max-h-[200px] overflow-y-auto py-1">
                              {filteredDoctors.map(d => (
                                <button key={d.id}
                                  onMouseDown={() => { set("doctorId", d.id); setDoctorOpen(false); setDoctorSearch(""); }}
                                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted"
                                  style={form.doctorId === d.id ? { background: "color-mix(in oklch, var(--accent) 10%, var(--popover))" } : {}}>
                                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-black bg-foreground/10 text-foreground">
                                    {d.name.replace("Dr. ","").split(" ").map(w=>w[0]).join("").slice(0,2)}
                                  </div>
                                  <div>
                                    <p className="font-sans text-[11.5px] font-semibold text-foreground">{d.name}</p>
                                    <p className="font-sans text-[9.5px] text-muted-foreground">{d.specialty}</p>
                                  </div>
                                  {form.doctorId === d.id && <PiCheck className="ml-auto size-3.5" style={{ color: "var(--accent)" }} />}
                                </button>
                              ))}
                              {filteredDoctors.length === 0 && (
                                <p className="px-4 py-3 font-sans text-[11px] text-muted-foreground/50">No doctors found</p>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Date */}
                    <div className="space-y-1.5">
                      <label className="font-sans text-[10.5px] font-semibold text-foreground/70">
                        Date <span style={{ color: "var(--accent)" }}>*</span>
                      </label>
                      <div className="relative">
                        <PiCalendarBlank className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/50" />
                        <input type="date" value={form.date}
                          onChange={e => set("date", e.target.value)}
                          min={new Date().toISOString().split("T")[0]}
                          className="w-full rounded-xl border border-border/50 bg-background pl-9 pr-3 py-2.5 font-sans text-[12px] text-foreground focus:border-foreground/40 focus:outline-none transition-colors" />
                      </div>
                    </div>

                    {/* Time slots */}
                    <div className="space-y-1.5">
                      <label className="font-sans text-[10.5px] font-semibold text-foreground/70">
                        Time Slot <span style={{ color: "var(--accent)" }}>*</span>
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {TIME_SLOTS.map(t => (
                          <button key={t} onClick={() => set("time", t)}
                            className="rounded-xl border py-2 font-mono text-[11px] font-bold transition-all"
                            style={form.time === t
                              ? { borderColor: "var(--accent)", background: "var(--accent)", color: "var(--accent-foreground)" }
                              : { borderColor: "var(--border)", color: "var(--muted-foreground)" }}>
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Notifications */}
                    <div className="space-y-2.5 rounded-xl border border-border/40 bg-muted/20 px-4 py-3">
                      <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40 mb-2">
                        Notifications
                      </p>
                      {([
                        { key: "sendLink"     as const, label: "Send video link to patient",         sub: "Sent via SMS to mobile number" },
                        { key: "sendReminder" as const, label: "Send reminder 30 min before call",   sub: "Automated SMS reminder" },
                      ] as const).map(item => (
                        <label key={item.key} className="flex cursor-pointer items-start gap-3">
                          <button onClick={() => set(item.key, !form[item.key])}
                            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded transition-all"
                            style={form[item.key]
                              ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                              : { border: "1px solid var(--border)" }}>
                            {form[item.key] && <PiCheck className="size-3" />}
                          </button>
                          <div>
                            <p className="font-sans text-[11.5px] font-semibold text-foreground">{item.label}</p>
                            <p className="font-sans text-[9.5px] text-muted-foreground/60">{item.sub}</p>
                          </div>
                        </label>
                      ))}
                    </div>

                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-border/40 px-6 py-4">
              {saved ? (
                <div className="flex items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12px] font-bold"
                  style={{ background: "oklch(0.65 0.22 145 / 0.15)", color: "oklch(0.55 0.22 145)" }}>
                  <PiCheck className="size-4" /> Consultation Scheduled
                </div>
              ) : (
                <div className="flex gap-2">
                  {step === 2 && (
                    <button onClick={() => setStep(1)}
                      className="flex items-center gap-1.5 rounded-full border border-border/60 px-4 py-2.5 font-sans text-[11.5px] font-semibold transition-colors hover:bg-muted">
                      Back
                    </button>
                  )}
                  <button
                    onClick={step === 1 ? () => setStep(2) : handleSave}
                    disabled={!canProceed}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110 disabled:opacity-40"
                    style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                    {step === 1 ? (
                      <><PiArrowRight className="size-4" /> Next — Doctor &amp; Time</>
                    ) : (
                      <><PiCalendarPlus className="size-4" /> Confirm &amp; Schedule</>
                    )}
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

// ─── Types ────────────────────────────────────────────────────────────────────

type CallStatus = "idle" | "connecting" | "connected" | "ended";
type ApptStatus = "scheduled" | "waiting" | "in-call" | "completed" | "missed" | "cancelled";
type VisitType  = "Follow-up" | "New" | "Referral" | "Urgent";

interface TeleAppt {
  id: string; time: string; patientName: string;
  age: number; gender: "M" | "F"; mrn: string; healthId: string;
  visitType: VisitType; status: ApptStatus;
  reason: string; duration: number; // minutes
  waitMins?: number; doctorNote?: string;
  prevDiagnosis?: string;
}

interface ChatMessage {
  id: string; from: "doctor" | "patient"; text: string; time: string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const SCHEDULE: TeleAppt[] = [
  { id:"T01", time:"09:00", patientName:"Kavya Reddy",       age:34, gender:"F", mrn:"MRN-TL001", healthId:"LX-2024-TL001", visitType:"Follow-up", status:"completed", reason:"Diabetes follow-up, HbA1c review",       duration:15, prevDiagnosis:"Type 2 Diabetes" },
  { id:"T02", time:"09:20", patientName:"Anand Krishnan",    age:55, gender:"M", mrn:"MRN-TL002", healthId:"LX-2024-TL002", visitType:"Follow-up", status:"completed", reason:"Post-CABG cardiac review",               duration:20, prevDiagnosis:"Coronary Artery Disease" },
  { id:"T03", time:"09:45", patientName:"Sunita Mehta",      age:42, gender:"F", mrn:"MRN-TL003", healthId:"LX-2024-TL003", visitType:"New",       status:"completed", reason:"Persistent headache, 3 weeks",           duration:15 },
  { id:"T04", time:"10:10", patientName:"Rajiv Sharma",      age:61, gender:"M", mrn:"MRN-TL004", healthId:"LX-2024-TL004", visitType:"Follow-up", status:"in-call",   reason:"Hypertension & medication adjustment",   duration:15, prevDiagnosis:"Hypertension Stage II", waitMins:2 },
  { id:"T05", time:"10:30", patientName:"Priya Nair",        age:28, gender:"F", mrn:"MRN-TL005", healthId:"LX-2024-TL005", visitType:"New",       status:"waiting",   reason:"Anxiety and sleep disturbance",          duration:20, waitMins:6 },
  { id:"T06", time:"10:55", patientName:"Mohamed Al-Farsi",  age:48, gender:"M", mrn:"MRN-TL006", healthId:"LX-2024-TL006", visitType:"Referral",  status:"scheduled", reason:"Gastrology consult — IBS evaluation",    duration:25 },
  { id:"T07", time:"11:25", patientName:"Nadia Petrov",      age:37, gender:"F", mrn:"MRN-TL007", healthId:"LX-2024-TL007", visitType:"Follow-up", status:"scheduled", reason:"Thyroid review, latest labs",            duration:15, prevDiagnosis:"Hypothyroidism" },
  { id:"T08", time:"11:45", patientName:"James O'Brien",     age:67, gender:"M", mrn:"MRN-TL008", healthId:"LX-2024-TL008", visitType:"Urgent",    status:"scheduled", reason:"Chest tightness since yesterday",        duration:20 },
  { id:"T09", time:"12:15", patientName:"Aisha Diallo",      age:31, gender:"F", mrn:"MRN-TL009", healthId:"LX-2024-TL009", visitType:"Follow-up", status:"scheduled", reason:"Postpartum checkup, 6-week review",      duration:20 },
  { id:"T10", time:"14:00", patientName:"Sven Eriksson",     age:52, gender:"M", mrn:"MRN-TL010", healthId:"LX-2024-TL010", visitType:"New",       status:"scheduled", reason:"Lower back pain, 2 months",             duration:15 },
  { id:"T11", time:"14:20", patientName:"Fatima Hassan",     age:44, gender:"F", mrn:"MRN-TL011", healthId:"LX-2024-TL011", visitType:"Follow-up", status:"scheduled", reason:"Asthma management review",               duration:15, prevDiagnosis:"Bronchial Asthma" },
  { id:"T12", time:"15:00", patientName:"Liu Mei",           age:39, gender:"F", mrn:"MRN-TL012", healthId:"LX-2024-TL012", visitType:"Referral",  status:"missed",    reason:"Dermatology consult — skin rash",        duration:20 },
];

const INITIAL_CHAT: ChatMessage[] = [
  { id:"c1", from:"patient", text:"Good morning Doctor. I have been experiencing dizziness along with the usual hypertension symptoms.",                                           time:"10:11" },
  { id:"c2", from:"doctor",  text:"Good morning Rajiv. Can you tell me when the dizziness started? And are you taking your medication regularly?",                               time:"10:12" },
  { id:"c3", from:"patient", text:"Yes, I've been regular with Amlodipine 5mg but skipped Losartan twice last week. The dizziness started 3 days ago.",                          time:"10:12" },
  { id:"c4", from:"doctor",  text:"That could be the cause. Let me check your last BP readings. Are you having any headaches or blurred vision along with the dizziness?",      time:"10:13" },
];

// ─── Status meta ──────────────────────────────────────────────────────────────

const APPT_META: Record<ApptStatus, { label: string; dot: string }> = {
  scheduled:  { label: "Scheduled",  dot: "oklch(0.60 0.00 0)"   },
  waiting:    { label: "Waiting",    dot: "oklch(0.62 0.16 80)"  },
  "in-call":  { label: "In Call",    dot: "var(--accent)"        },
  completed:  { label: "Completed",  dot: "oklch(0.65 0.22 145)" },
  missed:     { label: "Missed",     dot: "oklch(0.55 0.22 27)"  },
  cancelled:  { label: "Cancelled",  dot: "oklch(0.45 0.00 0)"   },
};

const VISIT_LABEL: Record<VisitType, string> = {
  "Follow-up": "F/U",
  "New":       "New",
  "Referral":  "Ref",
  "Urgent":    "Urg",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function liveClock() {
  return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function initials(name: string) {
  return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

function formatCallTime(secs: number) {
  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return `${m}:${s}`;
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TelemedicinePage() {
  const [clock, setClock]             = useState(liveClock());
  const [schedule, setSchedule]       = useState<TeleAppt[]>(SCHEDULE);
  const [activeAppt, setActiveAppt]   = useState<TeleAppt | null>(
    SCHEDULE.find(a => a.status === "in-call") ?? null
  );
  const [callStatus, setCallStatus]   = useState<CallStatus>(
    SCHEDULE.some(a => a.status === "in-call") ? "connected" : "idle"
  );
  const [callTimer, setCallTimer]     = useState(127); // seconds elapsed
  const [micOn, setMicOn]             = useState(true);
  const [camOn, setCamOn]             = useState(true);
  const [sharing, setSharing]         = useState(false);
  const [recording, setRecording]     = useState(false);
  const [sidePanel, setSidePanel]     = useState<"chat" | "info" | null>("chat");
  const [chatInput, setChatInput]     = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT);
  const [networkQuality, setNetworkQuality] = useState<"good" | "poor">("good");
  const [scheduleOpen, setScheduleOpen]   = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Clock
  useEffect(() => {
    const t = setInterval(() => setClock(liveClock()), 1000);
    return () => clearInterval(t);
  }, []);

  // Call timer
  useEffect(() => {
    if (callStatus !== "connected") return;
    const t = setInterval(() => setCallTimer(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [callStatus]);

  // Scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const joinCall = useCallback((appt: TeleAppt) => {
    setCallStatus("connecting");
    setActiveAppt(appt);
    setSchedule(prev => prev.map(a => ({
      ...a,
      status: a.id === appt.id ? "in-call" as ApptStatus
            : a.status === "in-call" ? "completed" as ApptStatus
            : a.status,
    })));
    setTimeout(() => setCallStatus("connected"), 2200);
    setCallTimer(0);
    setSidePanel("chat");
  }, []);

  const endCall = useCallback(() => {
    setCallStatus("ended");
    setSchedule(prev => prev.map(a =>
      a.id === activeAppt?.id ? { ...a, status: "completed" as ApptStatus } : a
    ));
    setTimeout(() => {
      setCallStatus("idle");
      setActiveAppt(null);
    }, 1800);
  }, [activeAppt]);

  const sendMessage = useCallback(() => {
    if (!chatInput.trim()) return;
    const now = new Date().toTimeString().slice(0, 5);
    setChatMessages(prev => [...prev, { id: `c${Date.now()}`, from: "doctor", text: chatInput.trim(), time: now }]);
    setChatInput("");
  }, [chatInput]);

  // Stats
  const stats = {
    total:     schedule.length,
    completed: schedule.filter(a => a.status === "completed").length,
    waiting:   schedule.filter(a => a.status === "waiting").length,
    upcoming:  schedule.filter(a => a.status === "scheduled").length,
    missed:    schedule.filter(a => a.status === "missed").length,
  };

  const nextWaiting = schedule.find(a => a.status === "waiting");

  return (
    <div className="flex flex-col gap-5 px-6 py-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Dashboard › Clinical
          </p>
          <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
            Telemedicine
          </h1>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-sans text-[10.5px]">{stats.total} consultations today</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {[
            { label: `${stats.completed} Done`,    color: "oklch(0.65 0.22 145)" },
            { label: `${stats.waiting} Waiting`,   color: "oklch(0.62 0.16 80)"  },
            { label: `${stats.upcoming} Upcoming`, color: "oklch(0.55 0.00 0)"   },
            ...(stats.missed > 0 ? [{ label: `${stats.missed} Missed`, color: "oklch(0.55 0.22 27)" }] : []),
          ].map(s => (
            <span key={s.label}
              className="flex items-center gap-1.5 rounded-full border border-border/40 px-2.5 py-1 font-sans text-[10px] font-bold"
              style={{ color: s.color }}>
              {s.label}
            </span>
          ))}
          <div className="h-5 w-px bg-border/60" />
          <button
            onClick={() => setScheduleOpen(true)}
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold transition-all hover:brightness-110"
            style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
            <PiPlus className="size-3.5" /> Schedule Call
          </button>
        </div>
      </div>

      {/* ── 3-panel video workspace ── */}
      <div className="flex overflow-hidden rounded-2xl border border-border/40" style={{ height: "calc(100vh - 200px)" }}>

        {/* ══ Left: Schedule ═══════════════════════════════════════════════════ */}
        <div className="flex w-[272px] shrink-0 flex-col border-r border-border/40 overflow-hidden">
          <div className="border-b border-border/40 px-4 py-2.5">
            <p className="font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
              Today · {stats.total} consultations
            </p>
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* Next waiting banner */}
            {nextWaiting && callStatus !== "connected" && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                className="mx-3 mt-2.5 rounded-xl border p-2.5"
                style={{ borderColor: "oklch(0.62 0.16 80)", background: "oklch(0.62 0.16 80 / 0.06)" }}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: "oklch(0.62 0.16 80)" }} />
                    <p className="font-sans text-[8px] font-black uppercase tracking-[0.2em]" style={{ color: "oklch(0.62 0.16 80)" }}>
                      Waiting · {nextWaiting.waitMins}m
                    </p>
                  </div>
                  <button onClick={() => joinCall(nextWaiting)}
                    className="flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[9px] font-bold transition-all hover:brightness-110"
                    style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                    <PiVideoCamera className="size-2.5" /> Join
                  </button>
                </div>
                <p className="font-sans text-[11px] font-bold text-foreground">{nextWaiting.patientName}</p>
                <p className="font-sans text-[9px] text-muted-foreground truncate">{nextWaiting.reason}</p>
              </motion.div>
            )}

            <div className="divide-y divide-border/25 px-2 pt-1.5 pb-4">
              {schedule.map(appt => {
                const m        = APPT_META[appt.status];
                const isActive = activeAppt?.id === appt.id;
                return (
                  <div key={appt.id}
                    className={`group relative flex items-start gap-2 px-2.5 py-2 cursor-pointer rounded-lg transition-colors ${isActive ? "bg-foreground/5" : "hover:bg-muted/40"}`}
                    onClick={() => {
                      if (["scheduled","waiting"].includes(appt.status)) joinCall(appt);
                    }}>
                    {isActive && callStatus === "connected" && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full"
                        style={{ background: "var(--accent)" }} />
                    )}

                    {/* Time */}
                    <p className="shrink-0 font-mono text-[10px] font-black text-foreground/70 w-9 mt-0.5">{appt.time}</p>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="font-sans text-[11px] font-bold text-foreground truncate">{appt.patientName}</p>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="h-1.5 w-1.5 rounded-full flex-shrink-0"
                            style={{ background: m.dot, boxShadow: appt.status === "in-call" ? `0 0 4px ${m.dot}` : "none" }} />
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-sans text-[8.5px] text-muted-foreground">{appt.age}y {appt.gender}</span>
                        <span className="h-1.5 w-px bg-border/60" />
                        <span className="font-sans text-[7.5px] font-black uppercase tracking-wide text-muted-foreground/60">
                          {VISIT_LABEL[appt.visitType]}
                        </span>
                        <span className="h-1.5 w-px bg-border/60" />
                        <span className="font-sans text-[8.5px]" style={{ color: m.dot }}>{m.label}</span>
                      </div>
                      <p className="font-sans text-[8.5px] text-muted-foreground/60 truncate mt-0.5">{appt.reason}</p>
                      {(appt.status === "scheduled" || appt.status === "waiting") && (
                        <button onClick={e => { e.stopPropagation(); joinCall(appt); }}
                          className="mt-1.5 flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold transition-all"
                          style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                          <PiVideoCamera className="size-2.5" /> Start
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ══ Center: Video Call Area ═══════════════════════════════════════════ */}
        <div className="flex flex-1 flex-col overflow-hidden bg-[oklch(0.08_0_0)]">

          {callStatus === "idle" && (
            <div className="flex flex-1 flex-col items-center justify-center gap-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/10 text-white/25"
                style={{ background: "oklch(0.12 0 0)" }}>
                <HIcon src={HI.telemedicine} className="size-10" />
              </div>
              <div className="text-center">
                <p className="font-display text-[20px] font-black text-white/60 tracking-[-0.02em]">No active call</p>
                <p className="mt-1 font-sans text-[11px] text-white/30">
                  Select a patient from the schedule to begin
                </p>
              </div>
              {nextWaiting && (
                <button onClick={() => joinCall(nextWaiting)}
                  className="flex items-center gap-2 rounded-full px-6 py-2.5 font-sans text-[12px] font-bold transition-all hover:brightness-110"
                  style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                  <HIcon src={HI.telemedicine} className="size-4" />
                  Join Waiting Patient
                </button>
              )}
            </div>
          )}

          {callStatus === "connecting" && (
            <div className="flex flex-1 flex-col items-center justify-center gap-5">
              <motion.div
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
                className="flex h-20 w-20 items-center justify-center rounded-full"
                style={{ background: "oklch(0.15 0 0)", border: "2px solid var(--accent)" }}>
                <p className="font-display text-[22px] font-black text-white">
                  {activeAppt ? initials(activeAppt.patientName) : ""}
                </p>
              </motion.div>
              <div className="text-center">
                <p className="font-sans text-[13px] font-bold text-white/80">
                  Connecting to {activeAppt?.patientName}…
                </p>
                <p className="mt-1 font-sans text-[10px] text-white/35">Establishing secure WebRTC connection</p>
              </div>
              <div className="flex gap-1.5">
                {[0, 1, 2].map(i => (
                  <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-white/40"
                    animate={{ opacity: [0.2, 1, 0.2] }}
                    transition={{ delay: i * 0.25, repeat: Infinity, duration: 1 }} />
                ))}
              </div>
            </div>
          )}

          {callStatus === "ended" && (
            <div className="flex flex-1 flex-col items-center justify-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/10 text-white/40"
                style={{ background: "oklch(0.12 0 0)" }}>
                <HIcon src={HI.yes} className="size-8" />
              </div>
              <p className="font-display text-[18px] font-black text-white/60">Consultation ended</p>
              <p className="font-sans text-[10px] text-white/30">
                Duration: {formatCallTime(callTimer)}
              </p>
            </div>
          )}

          {callStatus === "connected" && activeAppt && (
            <div className="relative flex flex-1 flex-col overflow-hidden">

              {/* Patient video (simulated dark bg + avatar) */}
              <div className="relative flex-1 flex items-center justify-center"
                style={{ background: "radial-gradient(ellipse at center, oklch(0.16 0.02 240) 0%, oklch(0.06 0 0) 100%)" }}>

                {/* Patient avatar / simulated video feed */}
                {!camOn ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border border-white/10"
                      style={{ background: "oklch(0.14 0 0)" }}>
                      <p className="font-display text-[28px] font-black text-white/50">
                        {initials(activeAppt.patientName)}
                      </p>
                    </div>
                    <p className="font-sans text-[11px] text-white/40">Camera off</p>
                  </div>
                ) : (
                  /* Simulated video feed */
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="h-full w-full"
                      style={{ background: "radial-gradient(ellipse 80% 70% at 50% 40%, oklch(0.22 0.03 230) 0%, oklch(0.07 0 0) 100%)" }} />
                    <div className="absolute flex h-28 w-28 items-center justify-center rounded-full"
                      style={{ background: "oklch(0.18 0.02 240 / 0.8)", border: "1px solid white/5" }}>
                      <p className="font-display text-[32px] font-black text-white/60">
                        {initials(activeAppt.patientName)}
                      </p>
                    </div>
                  </div>
                )}

                {/* Patient name + connection quality */}
                <div className="absolute bottom-4 left-4 flex items-center gap-2">
                  <div className="flex items-center gap-2 rounded-full px-3 py-1.5"
                    style={{ background: "oklch(0 0 0 / 0.6)", backdropFilter: "blur(8px)" }}>
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full"
                      style={{ background: "var(--accent)" }} />
                    <p className="font-sans text-[11px] font-bold text-white">{activeAppt.patientName}</p>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5"
                    style={{ background: "oklch(0 0 0 / 0.6)", backdropFilter: "blur(8px)" }}>
                    {networkQuality === "good"
                      ? <PiWifiHigh className="size-3 text-green-400" />
                      : <PiWifiSlash className="size-3 text-red-400" />}
                    <span className="font-mono text-[9px] font-bold" style={{ color: networkQuality === "good" ? "oklch(0.70 0.20 145)" : "oklch(0.65 0.22 27)" }}>
                      {networkQuality === "good" ? "HD" : "Poor"}
                    </span>
                  </div>
                </div>

                {/* Call timer */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2">
                  <div className="flex items-center gap-2 rounded-full px-3 py-1.5"
                    style={{ background: "oklch(0 0 0 / 0.5)", backdropFilter: "blur(8px)" }}>
                    {recording && (
                      <span className="flex h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                    )}
                    <p className="font-mono text-[12px] font-black text-white/80">
                      {formatCallTime(callTimer)}
                    </p>
                  </div>
                </div>

                {/* Self-view PiP */}
                <motion.div
                  drag dragConstraints={{ top: -200, left: -400, right: 0, bottom: 0 }}
                  className="absolute bottom-4 right-4 h-[90px] w-[120px] cursor-grab overflow-hidden rounded-xl border border-white/10"
                  style={{ background: "oklch(0.14 0 0)" }}>
                  <div className="flex h-full items-center justify-center">
                    <p className="font-sans text-[10px] font-bold text-white/30">You</p>
                  </div>
                </motion.div>
              </div>

              {/* Controls bar */}
              <div className="flex items-center justify-between border-t border-white/8 px-6 py-3"
                style={{ background: "oklch(0.10 0 0)" }}>

                {/* Left: secondary controls */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setRecording(r => !r)}
                    aria-label="Record"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-colors"
                    style={recording
                      ? { background: "oklch(0.55 0.22 27 / 0.2)", color: "oklch(0.65 0.22 27)" }
                      : { background: "oklch(0.18 0 0)", color: "white/50" }}>
                    <PiRecordFill className="size-4" style={{ color: recording ? "oklch(0.65 0.22 27)" : "oklch(0.50 0 0)" }} />
                  </button>
                  <button
                    onClick={() => setSharing(s => !s)}
                    aria-label="Screen share"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-colors"
                    style={sharing
                      ? { background: "color-mix(in oklch, var(--accent) 20%, oklch(0.18 0 0))", color: "var(--accent)" }
                      : { background: "oklch(0.18 0 0)" }}>
                    <PiMonitor className="size-4" style={{ color: sharing ? "var(--accent)" : "oklch(0.50 0 0)" }} />
                  </button>
                  <button
                    onClick={() => setNetworkQuality(q => q === "good" ? "poor" : "good")}
                    aria-label="Network"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-colors"
                    style={{ background: "oklch(0.18 0 0)" }}>
                    <PiWifiHigh className="size-4" style={{ color: "oklch(0.50 0 0)" }} />
                  </button>
                </div>

                {/* Center: main controls */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setMicOn(m => !m)}
                    aria-label="Toggle microphone"
                    className="flex h-11 w-11 items-center justify-center rounded-full transition-all"
                    style={micOn
                      ? { background: "oklch(0.22 0 0)", color: "white" }
                      : { background: "oklch(0.55 0.22 27 / 0.2)", border: "1px solid oklch(0.55 0.22 27 / 0.4)" }}>
                    {micOn
                      ? <PiMicrophone className="size-5 text-white/80" />
                      : <PiMicrophoneSlash className="size-5" style={{ color: "oklch(0.65 0.22 27)" }} />}
                  </button>

                  {/* End call */}
                  <button onClick={endCall} aria-label="End call"
                    className="flex h-12 w-12 items-center justify-center rounded-full transition-all hover:brightness-110"
                    style={{ background: "oklch(0.55 0.22 27)", color: "white" }}>
                    <PiPhoneDisconnect className="size-5" />
                  </button>

                  <button
                    onClick={() => setCamOn(c => !c)}
                    aria-label="Toggle camera"
                    className="flex h-11 w-11 items-center justify-center rounded-full transition-all"
                    style={camOn
                      ? { background: "oklch(0.22 0 0)", color: "white" }
                      : { background: "oklch(0.55 0.22 27 / 0.2)", border: "1px solid oklch(0.55 0.22 27 / 0.4)" }}>
                    {camOn
                      ? <PiVideoCamera className="size-5 text-white/80" />
                      : <PiVideoCameraSlash className="size-5" style={{ color: "oklch(0.65 0.22 27)" }} />}
                  </button>
                </div>

                {/* Right: panel toggles */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSidePanel(p => p === "chat" ? null : "chat")}
                    aria-label="Chat"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-colors"
                    style={sidePanel === "chat"
                      ? { background: "color-mix(in oklch, var(--accent) 20%, oklch(0.18 0 0))", color: "var(--accent)" }
                      : { background: "oklch(0.18 0 0)" }}>
                    <PiChatText className="size-4" style={{ color: sidePanel === "chat" ? "var(--accent)" : "oklch(0.50 0 0)" }} />
                  </button>
                  <button
                    onClick={() => setSidePanel(p => p === "info" ? null : "info")}
                    aria-label="Patient info"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-colors"
                    style={sidePanel === "info"
                      ? { background: "color-mix(in oklch, var(--accent) 20%, oklch(0.18 0 0))" }
                      : { background: "oklch(0.18 0 0)" }}>
                    <PiNote className="size-4" style={{ color: sidePanel === "info" ? "var(--accent)" : "oklch(0.50 0 0)" }} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ══ Right: Chat / Patient Info ════════════════════════════════════════ */}
        <AnimatePresence>
          {sidePanel && callStatus === "connected" && activeAppt && (
            <motion.div
              key={sidePanel}
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 288, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
              className="flex shrink-0 flex-col overflow-hidden border-l border-border/40">

              {/* Panel Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-border/40 px-3 py-2.5">
                <div className="flex items-center gap-0.5">
                  <button onClick={() => setSidePanel("chat")}
                    className="rounded-full px-2.5 py-1 font-sans text-[10px] font-bold transition-colors"
                    style={sidePanel === "chat"
                      ? { background: "var(--foreground)", color: "var(--background)" }
                      : { color: "var(--muted-foreground)" }}>
                    Chat
                  </button>
                  <button onClick={() => setSidePanel("info")}
                    className="rounded-full px-2.5 py-1 font-sans text-[10px] font-bold transition-colors"
                    style={sidePanel === "info"
                      ? { background: "var(--foreground)", color: "var(--background)" }
                      : { color: "var(--muted-foreground)" }}>
                    Patient
                  </button>
                </div>
                <button onClick={() => setSidePanel(null)} aria-label="Close panel"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted transition-colors">
                  <PiX className="size-3.5" />
                </button>
              </div>

              {/* Chat */}
              {sidePanel === "chat" && (
                <div className="flex flex-1 flex-col overflow-hidden">
                  <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5">
                    {chatMessages.map(msg => (
                      <div key={msg.id} className={`flex gap-2 ${msg.from === "doctor" ? "flex-row-reverse" : ""}`}>
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-sans text-[8px] font-black mt-0.5"
                          style={msg.from === "doctor"
                            ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                            : { background: "var(--muted)", color: "var(--foreground)" }}>
                          {msg.from === "doctor" ? "Dr" : initials(activeAppt.patientName)}
                        </div>
                        <div className={`flex max-w-[220px] flex-col gap-0.5 ${msg.from === "doctor" ? "items-end" : ""}`}>
                          <div className="rounded-2xl px-3 py-2"
                            style={msg.from === "doctor"
                              ? { background: "var(--foreground)", color: "var(--background)" }
                              : { background: "var(--muted)" }}>
                            <p className="font-sans text-[11.5px] leading-relaxed"
                              style={{ color: msg.from === "doctor" ? "var(--background)" : "var(--foreground)" }}>
                              {msg.text}
                            </p>
                          </div>
                          <p className="font-mono text-[8.5px] text-muted-foreground/50 px-1">{msg.time}</p>
                        </div>
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>
                  <div className="border-t border-border/40 p-2.5">
                    <div className="flex items-end gap-2 rounded-xl border border-border/50 bg-background px-2.5 py-2 focus-within:border-foreground/40 transition-colors">
                      <textarea
                        value={chatInput}
                        onChange={e => setChatInput(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                        placeholder="Type a message…"
                        rows={1}
                        className="flex-1 resize-none bg-transparent font-sans text-[11.5px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
                        style={{ maxHeight: "72px" }}
                      />
                      <button onClick={sendMessage} disabled={!chatInput.trim()}
                        aria-label="Send"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all hover:brightness-110 disabled:opacity-30"
                        style={{ background: "var(--foreground)", color: "var(--background)" }}>
                        <PiPaperPlaneTilt className="size-3.5" />
                      </button>
                    </div>
                    <p className="mt-1 text-center font-sans text-[8.5px] text-muted-foreground/40">
                      Enter to send · Shift+Enter for newline
                    </p>
                  </div>
                </div>
              )}

              {/* Patient Info */}
              {sidePanel === "info" && (
                <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3.5">

                  {/* Patient card */}
                  <div className="flex items-center gap-2.5 rounded-xl border border-border/40 bg-muted/20 p-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-[12px] font-black bg-foreground text-background">
                      {initials(activeAppt.patientName)}
                    </div>
                    <div>
                      <p className="font-sans text-[12px] font-bold text-foreground">{activeAppt.patientName}</p>
                      <p className="font-mono text-[9px] text-muted-foreground">
                        {activeAppt.age}y · {activeAppt.gender === "M" ? "M" : "F"} · {activeAppt.mrn}
                      </p>
                    </div>
                  </div>

                  {/* Visit info */}
                  <div>
                    <p className="mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                      This Visit
                    </p>
                    <div className="rounded-xl border border-border/40 divide-y divide-border/25">
                      {[
                        { label: "Health ID",  value: activeAppt.healthId              },
                        { label: "Type",       value: activeAppt.visitType             },
                        { label: "Duration",   value: `${activeAppt.duration} min`     },
                        { label: "Reason",     value: activeAppt.reason                },
                        ...(activeAppt.prevDiagnosis ? [{ label: "Known Dx", value: activeAppt.prevDiagnosis }] : []),
                      ].map(r => (
                        <div key={r.label} className="flex items-baseline justify-between gap-2 px-3 py-2">
                          <p className="font-sans text-[8.5px] text-muted-foreground/55 uppercase tracking-wide shrink-0">{r.label}</p>
                          <p className="font-sans text-[10.5px] font-semibold text-foreground text-right truncate">{r.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick note */}
                  <div>
                    <p className="mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                      Note
                    </p>
                    <textarea
                      placeholder="Consultation notes…"
                      rows={4}
                      className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 font-sans text-[11px] text-foreground placeholder:text-muted-foreground/30 focus:border-foreground/40 focus:outline-none transition-colors resize-none"
                    />
                    <button className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-full border border-border/60 py-1.5 font-sans text-[10.5px] font-semibold transition-colors hover:bg-muted">
                      <PiCheck className="size-3" /> Save Note
                    </button>
                  </div>

                  {/* Quick actions */}
                  <div>
                    <p className="mb-1.5 font-sans text-[9px] font-black uppercase tracking-[0.22em] text-foreground/40">
                      Quick Actions
                    </p>
                    <div className="space-y-1.5">
                      {[
                        { label: "Write Prescription", hi: HI.rx        },
                        { label: "Order Lab Test",     hi: HI.labSearch  },
                        { label: "Refer to Specialist",hi: HI.referral   },
                      ].map(a => (
                        <button key={a.label}
                          className="flex w-full items-center gap-2.5 rounded-xl border border-border/40 px-3 py-2 text-left transition-colors hover:bg-muted">
                          <HIcon src={a.hi} className="size-3.5 text-muted-foreground" />
                          <span className="font-sans text-[10.5px] font-semibold text-foreground">{a.label}</span>
                          <PiArrowRight className="size-3 ml-auto text-muted-foreground/40" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Schedule Drawer ── */}
      <ScheduleTeleDrawer
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        onSave={form => {
          const newAppt: TeleAppt = {
            id: `T${Date.now()}`,
            time: form.time,
            patientName: form.patientName,
            age: 0, gender: "M",
            mrn: form.patientId || "MRN-NEW",
            healthId: form.patientId || "LX-NEW",
            visitType: form.visitType as VisitType,
            status: "scheduled",
            reason: form.chiefComplaint || form.visitType,
            duration: 20,
          };
          setSchedule(prev => [...prev, newAppt].sort((a, b) => a.time.localeCompare(b.time)));
        }}
      />
    </div>
  );
}
