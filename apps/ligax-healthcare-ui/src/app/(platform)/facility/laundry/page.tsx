"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { PiArrowUp, PiArrowDown, PiPlus, PiDrop } from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

type LaundryStatus = "Collected" | "Washing" | "Drying" | "Ready" | "Delivered";
type MachineStatus = "Active" | "Idle" | "Maintenance";

interface Machine { id: string; name: string; status: MachineStatus; load: number; remaining: string; }
interface Batch { id: string; dept: string; items: number; weight: number; status: LaundryStatus; requested: string; estReady: string; }

const MACHINES: Machine[] = [
  { id: "WM-1", name: "Washer 1",  status: "Active",      load: 12, remaining: "18 min" },
  { id: "WM-2", name: "Washer 2",  status: "Active",      load: 9,  remaining: "32 min" },
  { id: "WM-3", name: "Washer 3",  status: "Idle",        load: 0,  remaining: "—" },
  { id: "DR-1", name: "Dryer 1",   status: "Active",      load: 10, remaining: "25 min" },
  { id: "DR-2", name: "Dryer 2",   status: "Idle",        load: 0,  remaining: "—" },
  { id: "DR-3", name: "Dryer 3",   status: "Maintenance", load: 0,  remaining: "Repair" },
];

const BATCHES: Batch[] = [
  { id: "LB-001", dept: "ICU",          items: 42,  weight: 18.5, status: "Washing",   requested: "07:30", estReady: "11:00" },
  { id: "LB-002", dept: "General (M)",  items: 88,  weight: 32.0, status: "Ready",     requested: "06:00", estReady: "09:30" },
  { id: "LB-003", dept: "General (F)",  items: 75,  weight: 28.2, status: "Delivered", requested: "05:30", estReady: "09:00" },
  { id: "LB-004", dept: "Paediatrics",  items: 35,  weight: 11.8, status: "Drying",    requested: "08:00", estReady: "12:00" },
  { id: "LB-005", dept: "OT",           items: 60,  weight: 24.5, status: "Collected", requested: "09:15", estReady: "14:00" },
  { id: "LB-006", dept: "Cardiology",   items: 28,  weight: 9.4,  status: "Washing",   requested: "08:45", estReady: "13:00" },
  { id: "LB-007", dept: "Emergency",    items: 20,  weight: 7.2,  status: "Ready",     requested: "07:00", estReady: "10:30" },
  { id: "LB-008", dept: "Orthopaedics", items: 45,  weight: 16.8, status: "Collected", requested: "09:30", estReady: "15:00" },
];

const weeklyData = [
  { day: "Mon", items: 380 }, { day: "Tue", items: 420 },
  { day: "Wed", items: 395 }, { day: "Thu", items: 445 },
  { day: "Fri", items: 410 }, { day: "Sat", items: 280 },
  { day: "Sun", items: 180 },
];

const STATUS_CLS: Record<LaundryStatus, string> = {
  Collected: "bg-muted text-foreground/55",
  Washing:   "bg-indigo-500/10 text-indigo-600",
  Drying:    "bg-amber-500 text-white",
  Ready:     "bg-emerald-600 text-white",
  Delivered: "bg-emerald-600/30 text-emerald-700 dark:text-emerald-400",
};

const MACHINE_STATUS_CLS: Record<MachineStatus, string> = {
  Active:      "bg-emerald-600 text-white",
  Idle:        "bg-muted text-foreground/55",
  Maintenance: "bg-destructive/10 text-destructive",
};

const DEPTS = ["ICU","General (M)","General (F)","Paediatrics","OT","Cardiology","Emergency","Orthopaedics"];
const LINEN_TYPES = ["Bedsheet","Pillow Cover","Patient Gown","Towel","Surgical Drape","Blanket"];

export default function LaundryPage() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ dept: "ICU", type: "Bedsheet", qty: "", urgency: "Normal", notes: "" });

  const totalToday = BATCHES.reduce((s, b) => s + b.items, 0);
  const washed = BATCHES.filter(b => b.status === "Ready" || b.status === "Delivered").reduce((s, b) => s + b.items, 0);
  const pending = BATCHES.filter(b => b.status === "Collected" || b.status === "Washing" || b.status === "Drying").reduce((s, b) => s + b.items, 0);
  const active = MACHINES.filter(m => m.status === "Active").length;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Facility › Laundry</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">Laundry Management</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { e: "Items Today",    v: String(totalToday), t: 5.2,  accent: false },
          { e: "Washed",         v: String(washed),     t: 8.1,  accent: true  },
          { e: "Pending",        v: String(pending),    t: -3.4, accent: false },
          { e: "Machines Active",v: `${active}/${MACHINES.length}`, t: 0, accent: false },
        ].map(k => (
          <div key={k.e} className="rounded-xl border border-border/50 bg-card p-4">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.e}</p>
            <p className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]" style={k.accent ? { color: "var(--accent)" } : undefined}>{k.v}</p>
            {k.t !== 0 && <span className={`mt-1.5 flex items-center gap-0.5 font-sans text-[10px] font-bold ${k.t > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>{k.t > 0 ? <PiArrowUp className="h-2.5 w-2.5" /> : <PiArrowDown className="h-2.5 w-2.5" />}{Math.abs(k.t)}%</span>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">New Linen Request</p>
            {submitted ? (
              <div className="mt-4 flex flex-col items-center gap-2 py-6 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600"><PiDrop className="h-5 w-5 text-white" /></div>
                <p className="font-sans text-[13px] font-semibold text-foreground">Request Submitted</p>
                <button onClick={() => setSubmitted(false)} className="mt-2 rounded-lg border border-border/60 px-4 py-2 font-sans text-[12px] font-semibold hover:bg-muted/40">New Request</button>
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2.5">
                {[["Department","dept",DEPTS],["Linen Type","type",LINEN_TYPES],["Urgency","urgency",["Normal","Urgent"]]].map(([l, k, opts]) => (
                  <div key={k as string}>
                    <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">{l}</label>
                    <select value={(form as Record<string, string>)[k as string]} onChange={e => setForm(p => ({ ...p, [k as string]: e.target.value }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none">
                      {(opts as string[]).map(o => <option key={o}>{o}</option>)}
                    </select>
                  </div>
                ))}
                <div>
                  <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">Quantity</label>
                  <input value={form.qty} onChange={e => setForm(p => ({ ...p, qty: e.target.value }))} type="number" min="1" className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none" />
                </div>
                <motion.button whileHover={SPRING_HOVER} onClick={() => { if (form.qty) setSubmitted(true); }} className="mt-1 flex items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white" style={{ background: "var(--accent)" }}>
                  <PiPlus className="h-4 w-4" /> Submit Request
                </motion.button>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Machine Status</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {MACHINES.map(m => (
                <div key={m.id} className="rounded-lg border border-border/50 bg-muted/10 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-sans text-[11px] font-semibold text-foreground">{m.name}</span>
                    <span className={`rounded-full px-1.5 py-0.5 font-sans text-[8px] font-bold ${MACHINE_STATUS_CLS[m.status]}`}>{m.status}</span>
                  </div>
                  {m.status === "Active" && (
                    <p className="mt-1 font-mono text-[10px] text-foreground/50">{m.load} kg · {m.remaining}</p>
                  )}
                  {m.status === "Maintenance" && (
                    <p className="mt-1 font-mono text-[10px] text-rose-500">Under repair</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Daily Linen Processed — Last 7 Days</p>
            <div className="mt-3 h-[150px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                  <XAxis dataKey="day" tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ fontFamily: "var(--font-sans)", fontSize: 11, borderRadius: 8 }} />
                  <Bar dataKey="items" fill="var(--accent)" fillOpacity={0.85} radius={[3, 3, 0, 0]} name="Items" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="border-b border-border/40 px-4 py-2.5">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Laundry Dispatch Register</p>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/10">
                  {["Batch","Dept","Items","Weight","Status","Requested","Est. Ready"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {BATCHES.map((b, i) => (
                  <tr key={b.id} className={`border-b border-border/30 last:border-0 hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/50">{b.id}</td>
                    <td className="px-4 py-2.5 font-sans text-[12px] font-semibold text-foreground">{b.dept}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-foreground/70">{b.items}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-foreground/70">{b.weight} kg</td>
                    <td className="px-4 py-2.5"><span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${STATUS_CLS[b.status]}`}>{b.status}</span></td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/50">{b.requested}</td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/50">{b.estReady}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="bg-muted/10 px-5 py-2.5 border-t border-border/40 text-[10px] font-sans text-foreground/40">{BATCHES.length} batches today</div>
          </div>
        </div>
      </div>
    </div>
  );
}
