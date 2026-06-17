"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { PiArrowUp, PiArrowDown } from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

// ─── Mock Data ────────────────────────────────────────────────────────────────

const monthlyTrend = [
  { month: "Jan", admits: 320, discharges: 308 },
  { month: "Feb", admits: 298, discharges: 285 },
  { month: "Mar", admits: 345, discharges: 330 },
  { month: "Apr", admits: 362, discharges: 355 },
  { month: "May", admits: 410, discharges: 398 },
  { month: "Jun", admits: 388, discharges: 375 },
  { month: "Jul", admits: 425, discharges: 415 },
  { month: "Aug", admits: 441, discharges: 430 },
  { month: "Sep", admits: 398, discharges: 388 },
  { month: "Oct", admits: 455, discharges: 442 },
  { month: "Nov", admits: 470, discharges: 460 },
  { month: "Dec", admits: 312, discharges: 305 },
];

const deptRevenue = [
  { dept: "Cardiology",   revenue: 1840000, patients: 410, los: 4.2, satisfaction: 92 },
  { dept: "Orthopaedics", revenue: 1520000, patients: 320, los: 5.8, satisfaction: 88 },
  { dept: "General",      revenue: 980000,  patients: 890, los: 3.1, satisfaction: 85 },
  { dept: "Paediatrics",  revenue: 720000,  patients: 240, los: 2.9, satisfaction: 94 },
  { dept: "Radiology",    revenue: 1100000, patients: 180, los: 1.2, satisfaction: 91 },
];

const maxRev = Math.max(...deptRevenue.map(d => d.revenue));
const fmt = (n: number) => `₹${(n / 100000).toFixed(1)}L`;

const TABS = ["Patient Flow", "Department", "Revenue", "Staff"] as const;
type Tab = typeof TABS[number];

export default function AnalyticsPage() {
  const [tab, setTab] = useState<Tab>("Patient Flow");

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Administration › Analytics</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">Hospital Analytics</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { e: "Avg Daily Admissions", v: "38.4", t: 6.2,  accent: false },
          { e: "Avg Length of Stay",   v: "3.8d", t: -4.1, accent: false },
          { e: "Bed Utilisation",      v: "76%",  t: 3.5,  accent: true  },
          { e: "OPD / IPD Ratio",      v: "4.2×", t: 1.1,  accent: false },
        ].map(k => (
          <div key={k.e} className="rounded-xl border border-border/50 bg-card p-4">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.e}</p>
            <p className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]" style={k.accent ? { color: "var(--accent)" } : undefined}>{k.v}</p>
            <span className={`mt-1.5 flex items-center gap-0.5 font-sans text-[10px] font-bold ${k.t > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
              {k.t > 0 ? <PiArrowUp className="h-2.5 w-2.5" /> : <PiArrowDown className="h-2.5 w-2.5" />}
              {Math.abs(k.t)}% vs last year
            </span>
          </div>
        ))}
      </div>

      {/* Tab switcher */}
      <div className="flex items-center gap-2">
        <div className="rounded-full border border-border/50 bg-card p-0.5 flex items-center gap-0.5">
          {TABS.map(t => (
            <motion.button
              key={t}
              whileHover={SPRING_HOVER}
              onClick={() => setTab(t)}
              className={`rounded-full px-3 py-1 font-sans text-[11px] font-semibold transition-colors ${tab === t ? "bg-foreground text-background" : "text-foreground/55 hover:text-foreground"}`}
            >
              {t}
            </motion.button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left: Top Departments by Revenue */}
        <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Top Departments · Revenue</p>
          <div className="mt-4 space-y-4">
            {deptRevenue.sort((a, b) => b.revenue - a.revenue).map(d => (
              <div key={d.dept}>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-sans text-[12px] font-semibold text-foreground">{d.dept}</span>
                  <span className="font-mono text-[11px] font-bold text-foreground/70">{fmt(d.revenue)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${(d.revenue / maxRev) * 100}%`, background: "var(--accent)" }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Chart + Table */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">12-Month Admissions & Discharges</p>
            <div className="mt-3 h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                  <XAxis dataKey="month" tick={{ fontFamily: "var(--font-mono)", fontSize: 9 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ fontFamily: "var(--font-sans)", fontSize: 11, borderRadius: 8 }} />
                  <Area type="monotone" dataKey="admits" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.12} strokeWidth={2} name="Admissions" />
                  <Area type="monotone" dataKey="discharges" stroke="#22c55e" fill="#22c55e" fillOpacity={0.08} strokeWidth={2} name="Discharges" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/10">
                  {["Department","Patients","Revenue","Avg LOS","Satisfaction"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {deptRevenue.map((d, i) => (
                  <tr key={d.dept} className={`border-b border-border/30 last:border-0 hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                    <td className="px-4 py-2.5 font-sans text-[12px] font-semibold text-foreground">{d.dept}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-foreground/70">{d.patients}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-foreground/70">{fmt(d.revenue)}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-foreground/70">{d.los}d</td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${d.satisfaction >= 90 ? "bg-emerald-600 text-white" : d.satisfaction >= 85 ? "bg-amber-500 text-white" : "bg-destructive/10 text-destructive"}`}>
                        {d.satisfaction}%
                      </span>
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
