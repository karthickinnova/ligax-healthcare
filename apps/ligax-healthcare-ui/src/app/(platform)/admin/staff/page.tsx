"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiPlus, PiUserCircle,
} from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = "Doctor" | "Nurse" | "Technician" | "Admin" | "Support";
type Shift = "Morning" | "Afternoon" | "Night";
type StaffStatus = "On Duty" | "Off" | "Leave";

interface Staff {
  id: string; name: string; role: Role; dept: string; shift: Shift;
  phone: string; status: StaffStatus; joined: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const STAFF: Staff[] = [
  { id: "EMP-001", name: "Dr. Arun Mehta",     role: "Doctor",     dept: "Cardiology",  shift: "Morning",   phone: "98765 43210", status: "On Duty", joined: "2019-03-12" },
  { id: "EMP-002", name: "Sr. Priya Nair",     role: "Nurse",      dept: "ICU",         shift: "Afternoon", phone: "91234 56789", status: "On Duty", joined: "2020-07-01" },
  { id: "EMP-003", name: "Dr. Sonal Gupta",    role: "Doctor",     dept: "Paediatrics", shift: "Morning",   phone: "99001 12233", status: "On Duty", joined: "2021-01-15" },
  { id: "EMP-004", name: "Rahul Desai",        role: "Technician", dept: "Radiology",   shift: "Night",     phone: "77889 90011", status: "Off",     joined: "2018-09-20" },
  { id: "EMP-005", name: "Anjali Sharma",      role: "Admin",      dept: "Front Desk",  shift: "Morning",   phone: "88776 55443", status: "On Duty", joined: "2022-04-10" },
  { id: "EMP-006", name: "Dr. Vikas Patel",    role: "Doctor",     dept: "Orthopaedics",shift: "Afternoon", phone: "99887 76655", status: "Leave",   joined: "2017-11-08" },
  { id: "EMP-007", name: "Meena Krishnan",     role: "Nurse",      dept: "General",     shift: "Night",     phone: "77665 54433", status: "On Duty", joined: "2023-02-28" },
  { id: "EMP-008", name: "Suresh Kumar",       role: "Support",    dept: "Housekeeping",shift: "Morning",   phone: "88990 01122", status: "On Duty", joined: "2016-06-17" },
  { id: "EMP-009", name: "Dr. Fatima Khan",    role: "Doctor",     dept: "General",     shift: "Morning",   phone: "99112 23344", status: "On Duty", joined: "2020-12-05" },
  { id: "EMP-010", name: "Kavitha Raju",       role: "Nurse",      dept: "Paediatrics", shift: "Morning",   phone: "77554 43322", status: "Off",     joined: "2021-08-19" },
];

const deptData = [
  { dept: "Cardiology",   doctors: 6,  nurses: 8  },
  { dept: "General",      doctors: 12, nurses: 20 },
  { dept: "Paediatrics",  doctors: 5,  nurses: 9  },
  { dept: "Orthopaedics", doctors: 4,  nurses: 6  },
  { dept: "Radiology",    doctors: 3,  nurses: 2  },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function TrendBadge({ value }: { value: number }) {
  const up = value >= 0;
  return (
    <span className={`flex items-center gap-0.5 font-sans text-[10px] font-bold ${up ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
      {up ? <PiArrowUp className="h-2.5 w-2.5" /> : <PiArrowDown className="h-2.5 w-2.5" />}
      {Math.abs(value)}%
    </span>
  );
}

function RolePill({ role }: { role: Role }) {
  const cls: Record<Role, string> = {
    Doctor:     "bg-indigo-500/10 text-indigo-600",
    Nurse:      "bg-emerald-500/10 text-emerald-600",
    Technician: "bg-amber-500/10 text-amber-600",
    Admin:      "bg-muted text-foreground/55",
    Support:    "bg-muted text-foreground/55",
  };
  return <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${cls[role]}`}>{role}</span>;
}

function StatusPill({ status }: { status: StaffStatus }) {
  const cls: Record<StaffStatus, string> = {
    "On Duty": "bg-emerald-600 text-white",
    "Off":     "bg-muted text-foreground/55",
    "Leave":   "bg-amber-500 text-white",
  };
  return <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${cls[status]}`}>{status}</span>;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function StaffPage() {
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ name: "", empId: "", role: "Doctor" as Role, dept: "", phone: "", shift: "Morning" as Shift });
  const [submitted, setSubmitted] = useState(false);

  const filtered = useMemo(() =>
    STAFF.filter(s => s.name.toLowerCase().includes(query.toLowerCase()) || s.dept.toLowerCase().includes(query.toLowerCase())),
    [query]
  );

  const onDuty = STAFF.filter(s => s.status === "On Duty").length;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Administration › Staff (HRM)</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">Staff Registry</h1>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { e: "Total Staff",   v: "184",        t: 2.1,  accent: false },
          { e: "Doctors",       v: "62",         t: 0,    accent: false },
          { e: "Nurses",        v: "89",         t: 3.5,  accent: false },
          { e: "On Duty Now",   v: String(onDuty), t: 5.2, accent: true  },
        ].map(k => (
          <div key={k.e} className="rounded-xl border border-border/50 bg-card p-4">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.e}</p>
            <p className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]" style={k.accent ? { color: "var(--accent)" } : undefined}>{k.v}</p>
            <div className="mt-1.5"><TrendBadge value={k.t} /></div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left: Add Staff Form */}
        <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Add Staff Member</p>
          {submitted ? (
            <div className="mt-6 flex flex-col items-center gap-2 py-8 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600">
                <PiUserCircle className="h-5 w-5 text-white" />
              </div>
              <p className="font-sans text-[13px] font-semibold text-foreground">Staff Added</p>
              <p className="font-sans text-[11px] text-foreground/50">{form.name} has been registered</p>
              <button onClick={() => setSubmitted(false)} className="mt-3 rounded-lg border border-border/60 px-4 py-2 font-sans text-[12px] font-semibold hover:bg-muted/40">Add Another</button>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-3">
              {[
                { label: "Full Name", key: "name", type: "text" },
                { label: "Employee ID", key: "empId", type: "text" },
                { label: "Department", key: "dept", type: "text" },
                { label: "Phone", key: "phone", type: "text" },
              ].map(f => (
                <div key={f.key}>
                  <label className="font-sans text-[10px] font-bold uppercase tracking-[0.15em] text-foreground/45">{f.label}</label>
                  <input
                    type={f.type}
                    value={(form as Record<string, string>)[f.key]}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none focus:border-border"
                  />
                </div>
              ))}
              <div>
                <label className="font-sans text-[10px] font-bold uppercase tracking-[0.15em] text-foreground/45">Role</label>
                <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value as Role }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none">
                  {(["Doctor","Nurse","Technician","Admin","Support"] as Role[]).map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="font-sans text-[10px] font-bold uppercase tracking-[0.15em] text-foreground/45">Shift</label>
                <select value={form.shift} onChange={e => setForm(p => ({ ...p, shift: e.target.value as Shift }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none">
                  {(["Morning","Afternoon","Night"] as Shift[]).map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <motion.button
                whileHover={SPRING_HOVER}
                onClick={() => { if (form.name) setSubmitted(true); }}
                className="mt-1 flex items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white"
                style={{ background: "var(--accent)" }}
              >
                <PiPlus className="h-4 w-4" /> Register Staff
              </motion.button>
            </div>
          )}
        </div>

        {/* Right: Chart + Table */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Staff by Department</p>
            <div className="mt-3 h-[150px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                  <XAxis dataKey="dept" tick={{ fontFamily: "var(--font-mono)", fontSize: 9 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ fontFamily: "var(--font-sans)", fontSize: 11, borderRadius: 8 }} />
                  <Bar dataKey="doctors" name="Doctors" fill="var(--accent)" fillOpacity={0.9} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="nurses" name="Nurses" fill="#22c55e" fillOpacity={0.7} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="flex items-center gap-3 border-b border-border/40 px-4 py-3">
              <PiMagnifyingGlass className="h-4 w-4 text-foreground/40" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search staff…" className="flex-1 bg-transparent font-sans text-[12px] outline-none placeholder:text-foreground/35" />
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/10">
                  {["EMP ID","Name","Role","Dept","Shift","Status"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, i) => (
                  <tr key={s.id} className={`border-b border-border/30 last:border-0 hover:bg-muted/20 transition-colors ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/50">{s.id}</td>
                    <td className="px-4 py-2.5 font-sans text-[12px] font-semibold text-foreground">{s.name}</td>
                    <td className="px-4 py-2.5"><RolePill role={s.role} /></td>
                    <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/60">{s.dept}</td>
                    <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/60">{s.shift}</td>
                    <td className="px-4 py-2.5"><StatusPill status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between bg-muted/10 px-5 py-2.5 border-t border-border/40">
              <span className="font-sans text-[10px] text-foreground/40">{filtered.length} records</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
