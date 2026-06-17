"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { PiArrowUp, PiArrowDown, PiPlus, PiBroom } from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

type RoomStatus = "Clean" | "Pending" | "In-Progress" | "Deep-Clean";
type Priority = "Normal" | "Urgent";
type TaskStatus = "Pending" | "In-Progress" | "Done";

interface Room { id: string; ward: string; status: RoomStatus; }
interface StaffMember { id: string; name: string; roomsDone: number; status: "Active" | "Break"; }
interface Task { id: string; room: string; ward: string; type: string; assigned: string; priority: Priority; started: string; status: TaskStatus; }

const WARDS = ["ICU","General (M)","General (F)","Paediatrics","Ortho","Cardiology"];

const ROOMS: Room[] = [
  ...Array.from({ length: 8 }, (_, i) => ({ id: `ICU-0${i+1}`, ward: "ICU", status: (["Clean","Occupied","Pending","In-Progress","Clean","Clean","Deep-Clean","Pending"][i] as RoomStatus) })),
  ...Array.from({ length: 16 }, (_, i) => ({ id: `GM-${String(i+1).padStart(2,"0")}`, ward: "General (M)", status: (i < 8 ? "Clean" : i < 12 ? "Pending" : i < 14 ? "In-Progress" : "Clean") as RoomStatus })),
  ...Array.from({ length: 16 }, (_, i) => ({ id: `GF-${String(i+1).padStart(2,"0")}`, ward: "General (F)", status: (i < 10 ? "Clean" : i < 14 ? "Pending" : "In-Progress") as RoomStatus })),
];

const STAFF: StaffMember[] = [
  { id: "HK-001", name: "Ramesh Kumar",  roomsDone: 8,  status: "Active" },
  { id: "HK-002", name: "Sunita Devi",   roomsDone: 6,  status: "Active" },
  { id: "HK-003", name: "Bharat Lal",    roomsDone: 5,  status: "Break"  },
  { id: "HK-004", name: "Kamala Bai",    roomsDone: 9,  status: "Active" },
  { id: "HK-005", name: "Prakash Rao",   roomsDone: 7,  status: "Active" },
  { id: "HK-006", name: "Meenakshi S.",  roomsDone: 4,  status: "Break"  },
];

const TASKS: Task[] = [
  { id: "TK-001", room: "ICU-03",  ward: "ICU",         type: "Disinfect", assigned: "Ramesh Kumar", priority: "Urgent",  started: "09:15", status: "In-Progress" },
  { id: "TK-002", room: "GM-07",   ward: "General (M)", type: "Clean",     assigned: "Sunita Devi",  priority: "Normal",  started: "09:30", status: "In-Progress" },
  { id: "TK-003", room: "GF-11",   ward: "General (F)", type: "Deep Clean",assigned: "Kamala Bai",   priority: "Normal",  started: "—",     status: "Pending"    },
  { id: "TK-004", room: "ICU-07",  ward: "ICU",         type: "Deep Clean",assigned: "Bharat Lal",   priority: "Urgent",  started: "—",     status: "Pending"    },
  { id: "TK-005", room: "GM-13",   ward: "General (M)", type: "Clean",     assigned: "Meenakshi S.", priority: "Normal",  started: "08:45", status: "Done"       },
];

const ROOM_STATUS_CLS: Record<RoomStatus, string> = {
  "Clean":      "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200/50 text-emerald-700 dark:text-emerald-400",
  "Pending":    "bg-amber-50 dark:bg-amber-950/20 border-amber-300/50 text-amber-700 dark:text-amber-400",
  "In-Progress":"bg-accent/5 border-accent/20 text-accent",
  "Deep-Clean": "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-200/50 text-indigo-600",
};

const TASK_STATUS_CLS: Record<TaskStatus, string> = {
  "Pending":    "bg-muted text-foreground/55",
  "In-Progress":"bg-amber-500 text-white",
  "Done":       "bg-emerald-600 text-white",
};

export default function HousekeepingPage() {
  const [form, setForm] = useState({ room: "", ward: "ICU", type: "Clean", assigned: "Ramesh Kumar", priority: "Normal" as Priority, notes: "" });
  const [submitted, setSubmitted] = useState(false);

  const cleanCount = ROOMS.filter(r => r.status === "Clean").length;
  const pendingCount = ROOMS.filter(r => r.status === "Pending").length;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Facility › Housekeeping</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">Housekeeping</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { e: "Total Rooms",   v: String(ROOMS.length), t: 0,    accent: false },
          { e: "Cleaned Today", v: String(cleanCount),   t: 8.4,  accent: true  },
          { e: "Pending",       v: String(pendingCount), t: -5.2, accent: false },
          { e: "Avg Clean Time",v: "22 min",             t: -8.1, accent: false },
        ].map(k => (
          <div key={k.e} className="rounded-xl border border-border/50 bg-card p-4">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.e}</p>
            <p className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]" style={k.accent ? { color: "var(--accent)" } : undefined}>{k.v}</p>
            {k.t !== 0 && <span className={`mt-1.5 flex items-center gap-0.5 font-sans text-[10px] font-bold ${k.t > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>{k.t > 0 ? <PiArrowUp className="h-2.5 w-2.5" /> : <PiArrowDown className="h-2.5 w-2.5" />}{Math.abs(k.t)}%</span>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left: Assign Task + Staff */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Assign Task</p>
            {submitted ? (
              <div className="mt-4 flex flex-col items-center gap-2 py-6 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600"><PiBroom className="h-5 w-5 text-white" /></div>
                <p className="font-sans text-[13px] font-semibold text-foreground">Task Assigned</p>
                <button onClick={() => setSubmitted(false)} className="mt-2 rounded-lg border border-border/60 px-4 py-2 font-sans text-[12px] font-semibold hover:bg-muted/40">Assign Another</button>
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2.5">
                <div>
                  <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">Room Number</label>
                  <input value={form.room} onChange={e => setForm(p => ({ ...p, room: e.target.value }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none" placeholder="e.g. ICU-04" />
                </div>
                {[["Ward","ward",WARDS],["Task Type","type",["Clean","Disinfect","Deep Clean"]],["Assigned To","assigned",STAFF.map(s=>s.name)],["Priority","priority",["Normal","Urgent"]]].map(([l, k, opts]) => (
                  <div key={k as string}>
                    <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">{l}</label>
                    <select value={(form as Record<string, string>)[k as string]} onChange={e => setForm(p => ({ ...p, [k as string]: e.target.value }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none">
                      {(opts as string[]).map(o => <option key={o}>{o}</option>)}
                    </select>
                  </div>
                ))}
                <div>
                  <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">Notes</label>
                  <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none" rows={2} />
                </div>
                <motion.button whileHover={SPRING_HOVER} onClick={() => { if (form.room) setSubmitted(true); }} className="mt-1 flex items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white" style={{ background: "var(--accent)" }}>
                  <PiPlus className="h-4 w-4" /> Assign Task
                </motion.button>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Staff On Shift</p>
            <div className="mt-3 space-y-2">
              {STAFF.map(s => (
                <div key={s.id} className="flex items-center justify-between rounded-lg border border-border/30 bg-muted/10 px-3 py-2">
                  <div>
                    <p className="font-sans text-[12px] font-semibold text-foreground">{s.name}</p>
                    <p className="font-mono text-[10px] text-foreground/45">{s.roomsDone} rooms done</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${s.status === "Active" ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"}`}>{s.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Room Grid + Task Queue */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Room Status Overview</p>
              <div className="flex items-center gap-2">
                {(["Clean","Pending","In-Progress","Deep-Clean"] as RoomStatus[]).map(s => (
                  <span key={s} className={`rounded-md border px-2 py-0.5 font-sans text-[9px] font-bold ${ROOM_STATUS_CLS[s]}`}>{s}</span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
              {ROOMS.map(r => (
                <div key={r.id} className={`rounded-lg border p-1.5 text-center font-mono text-[9px] font-bold ${ROOM_STATUS_CLS[r.status]}`}>
                  {r.id.split("-")[1]}
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="border-b border-border/40 px-4 py-2.5">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Task Queue</p>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/10">
                  {["Room","Ward","Type","Assigned","Priority","Status"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TASKS.map((t, i) => (
                  <tr key={t.id} className={`border-b border-border/30 last:border-0 hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                    <td className="px-4 py-2.5 font-mono text-[11px] font-bold text-foreground">{t.room}</td>
                    <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/60">{t.ward}</td>
                    <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/70">{t.type}</td>
                    <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/70">{t.assigned}</td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${t.priority === "Urgent" ? "bg-destructive/10 text-destructive" : "bg-muted text-foreground/55"}`}>{t.priority}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${TASK_STATUS_CLS[t.status]}`}>{t.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
