"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  PiArrowUp, PiArrowDown, PiUsers, PiBuildings, PiHospital,
  PiCalendar, PiPackage, PiChartLine, PiMonitorPlay, PiGear,
  PiBed, PiStethoscope,
} from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

// ─── Mock Data ────────────────────────────────────────────────────────────────

const admissionsTrend = [
  { day: "Mon", admits: 42, discharges: 38 },
  { day: "Tue", admits: 55, discharges: 51 },
  { day: "Wed", admits: 48, discharges: 43 },
  { day: "Thu", admits: 63, discharges: 58 },
  { day: "Fri", admits: 71, discharges: 65 },
  { day: "Sat", admits: 36, discharges: 40 },
  { day: "Sun", admits: 29, discharges: 35 },
];

const deptOccupancy = [
  { name: "ICU",           pct: 95, color: "bg-destructive/70" },
  { name: "Cardiology",    pct: 88, color: "bg-amber-500" },
  { name: "General (M)",   pct: 78, color: "bg-accent" },
  { name: "General (F)",   pct: 74, color: "bg-accent" },
  { name: "Paediatrics",   pct: 65, color: "bg-emerald-500" },
  { name: "Orthopaedics",  pct: 52, color: "bg-emerald-500" },
];

const quickLinks = [
  { label: "Staff (HRM)",      href: "/admin/staff",          icon: PiUsers },
  { label: "Wards & Beds",     href: "/admin/wards",          icon: PiBed },
  { label: "Asset Register",   href: "/admin/assets",         icon: PiPackage },
  { label: "Analytics",        href: "/admin/analytics",      icon: PiChartLine },
  { label: "Patient Portal",   href: "/admin/patient-portal", icon: PiMonitorPlay },
  { label: "Settings",         href: "/settings",             icon: PiGear },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function TrendBadge({ value, suffix = "% vs last week" }: { value: number; suffix?: string }) {
  const up = value >= 0;
  return (
    <span className={`flex items-center gap-0.5 font-sans text-[10px] font-bold ${up ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
      {up ? <PiArrowUp className="h-2.5 w-2.5" /> : <PiArrowDown className="h-2.5 w-2.5" />}
      {Math.abs(value)}{suffix}
    </span>
  );
}

interface KpiCardProps {
  eyebrow: string; value: string; trend?: number; accent?: boolean; suffix?: string;
}
function KpiCard({ eyebrow, value, trend, accent, suffix }: KpiCardProps) {
  return (
    <div className="rounded-xl border border-border/50 bg-card p-4">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{eyebrow}</p>
      <p
        className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]"
        style={accent ? { color: "var(--accent)" } : undefined}
      >
        {value}
      </p>
      {trend !== undefined && <div className="mt-1.5"><TrendBadge value={trend} suffix={suffix ?? "% vs last week"} /></div>}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminPage() {
  const [activeLink, setActiveLink] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Administration › Overview
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            Admin Overview
          </h1>
          <p className="mt-1 font-sans text-[13px] text-foreground/55">
            City General Hospital · Multi-Specialty · NABH Accredited
          </p>
        </div>
        <div className="rounded-full border border-border/50 bg-card p-0.5 flex items-center gap-0.5">
          {["Today", "MTD", "YTD"].map((p) => (
            <button
              key={p}
              onClick={() => setActiveLink(p)}
              className={`rounded-full px-3 py-1 font-sans text-[11px] font-semibold transition-colors ${activeLink === p ? "bg-foreground text-background" : "text-foreground/55 hover:text-foreground"}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard eyebrow="Total Beds" value="247" trend={0} />
        <KpiCard eyebrow="Total Staff" value="184" trend={2.1} />
        <KpiCard eyebrow="Patients Today" value="312" trend={8.4} accent />
        <KpiCard eyebrow="Revenue Today" value="₹4.2L" trend={12.7} />
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left: Hospital Info + Occupancy */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Hospital Profile</p>
            <p className="mt-2 font-display text-[15px] font-bold text-foreground">City General Hospital</p>
            <div className="mt-3 space-y-2">
              {[
                ["Type", "Multi-Specialty"],
                ["Total Beds", "247"],
                ["Accreditation", "NABH (Valid)"],
                ["License", "Valid until Dec 2028"],
                ["Established", "1998"],
                ["Location", "Mumbai, MH 400001"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between text-[12px]">
                  <span className="font-sans text-foreground/50">{k}</span>
                  <span className="font-sans font-semibold text-foreground">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Ward Occupancy</p>
            <div className="mt-3 space-y-2.5">
              {deptOccupancy.map((d) => (
                <div key={d.name}>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-sans text-foreground/70">{d.name}</span>
                    <span className="font-mono font-bold text-foreground">{d.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${d.color}`} style={{ width: `${d.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Chart + Quick Links */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">7-Day Admission Trend</p>
            <div className="mt-4 h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={admissionsTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                  <XAxis dataKey="day" tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ fontFamily: "var(--font-sans)", fontSize: 11, borderRadius: 8 }} />
                  <Area type="monotone" dataKey="admits" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.12} strokeWidth={2} name="Admissions" />
                  <Area type="monotone" dataKey="discharges" stroke="#22c55e" fill="#22c55e" fillOpacity={0.08} strokeWidth={2} name="Discharges" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Quick Navigation</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {quickLinks.map((lnk) => (
                <motion.a
                  key={lnk.href}
                  href={lnk.href}
                  whileHover={SPRING_HOVER}
                  className="flex flex-col items-center gap-2 rounded-xl border border-border/50 bg-card p-4 text-center transition-colors hover:border-border cursor-pointer"
                >
                  <lnk.icon className="h-6 w-6 text-foreground/60" />
                  <span className="font-sans text-[11px] font-semibold text-foreground/70">{lnk.label}</span>
                </motion.a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
