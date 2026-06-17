"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { PiArrowUp, PiPlus, PiCalendarCheck } from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

type EventType = "OT" | "Meeting" | "Training" | "Holiday" | "Maintenance";

interface CalEvent {
  id: string; title: string; type: EventType; date: number;
  start: string; end: string; dept: string;
}

const EVENTS: CalEvent[] = [
  { id: "E-001", title: "Cardiac Bypass — OT-1",     type: "OT",          date: 22, start: "08:00", end: "14:00", dept: "Cardiology" },
  { id: "E-002", title: "NABH Review Meeting",        type: "Meeting",     date: 22, start: "10:30", end: "12:00", dept: "Admin" },
  { id: "E-003", title: "HIPAA Compliance Training",  type: "Training",    date: 22, start: "14:00", end: "16:00", dept: "All Depts" },
  { id: "E-004", title: "MRI Preventive Maintenance", type: "Maintenance", date: 24, start: "09:00", end: "13:00", dept: "Radiology" },
  { id: "E-005", title: "Knee Replacement — OT-2",    type: "OT",          date: 25, start: "07:30", end: "11:00", dept: "Orthopaedics" },
  { id: "E-006", title: "Budget Review Q2",           type: "Meeting",     date: 27, start: "11:00", end: "13:00", dept: "Finance" },
  { id: "E-007", title: "Nursing Staff CPR Training", type: "Training",    date: 28, start: "09:00", end: "17:00", dept: "Nursing" },
  { id: "E-008", title: "Hospital Anniversary",       type: "Holiday",     date: 30, start: "00:00", end: "23:59", dept: "All" },
];

const TYPE_CLS: Record<EventType, string> = {
  OT:          "bg-indigo-500/10 text-indigo-600",
  Meeting:     "bg-emerald-500/10 text-emerald-600",
  Training:    "bg-amber-500/10 text-amber-600",
  Holiday:     "bg-accent/10 text-accent",
  Maintenance: "bg-muted text-foreground/55",
};

const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAY_2026_FIRST_DOW = 5; // May 1, 2026 is a Friday (0=Sun)

export default function AdminCalendarPage() {
  const [selectedDate, setSelectedDate] = useState(22);
  const [form, setForm] = useState({ title: "", type: "Meeting" as EventType, date: "", start: "", end: "", dept: "", notes: "" });
  const [submitted, setSubmitted] = useState(false);

  const dayEvents = EVENTS.filter(e => e.date === selectedDate);
  const eventDates = new Set(EVENTS.map(e => e.date));
  const totalDays = 31;
  const cells = Array.from({ length: MAY_2026_FIRST_DOW + totalDays }, (_, i) => {
    const day = i - MAY_2026_FIRST_DOW + 1;
    return day > 0 ? day : null;
  });

  const upcoming = EVENTS.filter(e => e.date >= 22).slice(0, 5);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Administration › Calendar</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">Hospital Calendar</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { e: "Events Today",     v: String(EVENTS.filter(e => e.date === 22).length), t: 0, accent: false },
          { e: "OT Schedules",     v: String(EVENTS.filter(e => e.type === "OT").length), t: 0, accent: false },
          { e: "Appts Today",      v: "84", t: 12.4, accent: true },
          { e: "On-Call Staff",    v: "18", t: 0, accent: false },
        ].map(k => (
          <div key={k.e} className="rounded-xl border border-border/50 bg-card p-4">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.e}</p>
            <p className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]" style={k.accent ? { color: "var(--accent)" } : undefined}>{k.v}</p>
            {k.t !== 0 && <span className="mt-1.5 flex items-center gap-0.5 font-sans text-[10px] font-bold text-emerald-600 dark:text-emerald-400"><PiArrowUp className="h-2.5 w-2.5" />{k.t}%</span>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left: Add Event + Upcoming */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Add Event</p>
            {submitted ? (
              <div className="mt-4 flex flex-col items-center gap-2 py-6 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600"><PiCalendarCheck className="h-5 w-5 text-white" /></div>
                <p className="font-sans text-[13px] font-semibold text-foreground">Event Added</p>
                <button onClick={() => setSubmitted(false)} className="mt-2 rounded-lg border border-border/60 px-4 py-2 font-sans text-[12px] font-semibold hover:bg-muted/40">Add Another</button>
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2.5">
                {[["Event Title","title"],["Department","dept"],["Date","date"],["Start Time","start"],["End Time","end"]].map(([l, k]) => (
                  <div key={k}>
                    <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">{l}</label>
                    <input value={(form as Record<string, string>)[k]} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none focus:border-border" />
                  </div>
                ))}
                <div>
                  <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">Type</label>
                  <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value as EventType }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none">
                    {(["OT","Meeting","Training","Holiday","Maintenance"] as EventType[]).map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <motion.button whileHover={SPRING_HOVER} onClick={() => { if (form.title) setSubmitted(true); }} className="mt-1 flex items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white" style={{ background: "var(--accent)" }}>
                  <PiPlus className="h-4 w-4" /> Add Event
                </motion.button>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Upcoming Events</p>
            <div className="mt-3 space-y-2.5">
              {upcoming.map(e => (
                <div key={e.id} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-lg bg-muted text-center">
                    <span className="font-mono text-[11px] font-black leading-none" style={{ color: "var(--accent)" }}>{e.date}</span>
                    <span className="font-sans text-[7px] font-bold uppercase text-foreground/40">May</span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-sans text-[12px] font-semibold text-foreground">{e.title}</p>
                    <p className="font-mono text-[10px] text-foreground/45">{e.start}–{e.end}</p>
                  </div>
                  <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 font-sans text-[9px] font-bold ${TYPE_CLS[e.type]}`}>{e.type}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Calendar Grid + Day Events */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="font-display text-[15px] font-bold text-foreground">May 2026</p>
              <div className="rounded-full border border-border/50 bg-card p-0.5 flex gap-0.5">
                <button className="rounded-full px-3 py-1 font-sans text-[11px] font-semibold text-foreground/55 hover:text-foreground">Apr</button>
                <button className="rounded-full bg-foreground px-3 py-1 font-sans text-[11px] font-semibold text-background">May</button>
                <button className="rounded-full px-3 py-1 font-sans text-[11px] font-semibold text-foreground/55 hover:text-foreground">Jun</button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {DAYS_OF_WEEK.map(d => (
                <div key={d} className="pb-1 text-center font-sans text-[9px] font-bold uppercase tracking-[0.1em] text-foreground/40">{d}</div>
              ))}
              {cells.map((day, i) => (
                <div key={i} className="aspect-square">
                  {day ? (
                    <button
                      onClick={() => setSelectedDate(day)}
                      className={`relative flex h-full w-full flex-col items-center justify-center rounded-lg text-[12px] font-mono font-bold transition-colors ${
                        day === 22 ? "ring-1 ring-inset ring-accent/40" : ""
                      } ${
                        selectedDate === day ? "bg-foreground text-background" :
                        eventDates.has(day) ? "bg-accent/10 border border-accent/30 text-accent" :
                        "hover:bg-muted/30 text-foreground"
                      }`}
                    >
                      {day}
                      {eventDates.has(day) && selectedDate !== day && (
                        <span className="absolute bottom-1 h-1 w-1 rounded-full" style={{ background: "var(--accent)" }} />
                      )}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              Events — May {selectedDate}, 2026
            </p>
            {dayEvents.length === 0 ? (
              <p className="mt-4 text-center font-sans text-[12px] text-foreground/40">No events scheduled for this date</p>
            ) : (
              <div className="mt-3 space-y-2">
                {dayEvents.map(e => (
                  <div key={e.id} className="flex items-center justify-between rounded-xl border border-border/40 bg-muted/20 px-4 py-3">
                    <div>
                      <p className="font-sans text-[13px] font-semibold text-foreground">{e.title}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-foreground/45">{e.start} – {e.end} · {e.dept}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${TYPE_CLS[e.type]}`}>{e.type}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
