"use client";

import { useState, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { PiArrowUp, PiArrowDown } from "react-icons/pi";

// ─── Mock Data ────────────────────────────────────────────────────────────────

const loginData = [
  { day: "Mon", logins: 142 }, { day: "Tue", logins: 188 },
  { day: "Wed", logins: 165 }, { day: "Thu", logins: 201 },
  { day: "Fri", logins: 225 }, { day: "Sat", logins: 98  },
  { day: "Sun", logins: 74  },
];

const sessions = [
  { pid: "P-8821", name: "Raj**",   lastLogin: "2026-05-22 09:12", activity: "View Records",     ip: "192.168.*.***", status: "Active"   },
  { pid: "P-4432", name: "Priy**",  lastLogin: "2026-05-22 08:45", activity: "Book Appointment", ip: "10.0.*.***",    status: "Active"   },
  { pid: "P-7710", name: "Asha**",  lastLogin: "2026-05-22 07:30", activity: "Pay Bill",         ip: "172.16.*.***",  status: "Expired"  },
  { pid: "P-3301", name: "Kave**",  lastLogin: "2026-05-21 22:18", activity: "View Records",     ip: "192.168.*.***", status: "Expired"  },
  { pid: "P-6612", name: "Arjun**", lastLogin: "2026-05-22 10:05", activity: "Book Appointment", ip: "10.0.*.***",    status: "Active"   },
];

// ─── Toggle Component ─────────────────────────────────────────────────────────

function Toggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className="relative h-5 w-10 rounded-full transition-colors duration-200"
      style={{ background: enabled ? "var(--accent)" : "var(--muted)" }}
    >
      <span
        className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200"
        style={{ left: enabled ? "calc(100% - 18px)" : "2px" }}
      />
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PatientPortalPage() {
  const [settings, setSettings] = useState({
    onlineAppointments: true,
    smsReminders:       true,
    billPayment:        true,
    labResults:         true,
    otpSensitive:       true,
    maintenanceMode:    false,
  });

  const toggle = (key: keyof typeof settings) =>
    setSettings(p => ({ ...p, [key]: !p[key] }));

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Administration › Patient Portal</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">Patient Portal</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { e: "Enrolled Patients",  v: "3,842",  t: 12.4, accent: false },
          { e: "Active Sessions",    v: "47",     t: 8.1,  accent: false },
          { e: "Appointments Booked",v: "284",    t: 22.3, accent: true  },
          { e: "Portal Uptime",      v: "99.8%",  t: 0.2,  accent: false },
        ].map(k => (
          <div key={k.e} className="rounded-xl border border-border/50 bg-card p-4">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.e}</p>
            <p className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]" style={k.accent ? { color: "var(--accent)" } : undefined}>{k.v}</p>
            <span className={`mt-1.5 flex items-center gap-0.5 font-sans text-[10px] font-bold ${k.t > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
              {k.t > 0 ? <PiArrowUp className="h-2.5 w-2.5" /> : <PiArrowDown className="h-2.5 w-2.5" />}
              {Math.abs(k.t)}% MTD
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left: Portal Settings */}
        <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Portal Settings</p>
          <div className="mt-3 divide-y divide-border/30">
            {[
              { label: "Allow Online Appointments", key: "onlineAppointments" },
              { label: "Send SMS Reminders",         key: "smsReminders" },
              { label: "Allow Bill Payment",         key: "billPayment" },
              { label: "Show Lab Results",           key: "labResults" },
              { label: "Require OTP for PHI",        key: "otpSensitive" },
              { label: "Maintenance Mode",           key: "maintenanceMode" },
            ].map(s => (
              <div key={s.key} className="flex items-center justify-between py-3">
                <span className={`font-sans text-[12px] ${s.key === "maintenanceMode" && settings.maintenanceMode ? "text-rose-500 font-semibold" : "text-foreground"}`}>{s.label}</span>
                <Toggle enabled={settings[s.key as keyof typeof settings]} onToggle={() => toggle(s.key as keyof typeof settings)} />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Chart + Sessions */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Portal Logins — Last 7 Days</p>
            <div className="mt-3 h-[150px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={loginData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                  <XAxis dataKey="day" tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ fontFamily: "var(--font-sans)", fontSize: 11, borderRadius: 8 }} />
                  <Bar dataKey="logins" fill="var(--accent)" fillOpacity={0.85} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="border-b border-border/40 px-4 py-2.5">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Active Patient Sessions</p>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/10">
                  {["Patient ID","Name","Last Login","Activity","Status"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sessions.map((s, i) => (
                  <tr key={s.pid} className={`border-b border-border/30 last:border-0 hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/50">{s.pid}</td>
                    <td className="px-4 py-2.5 font-sans text-[12px] font-semibold text-foreground">{s.name}</td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/55">{s.lastLogin}</td>
                    <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/60">{s.activity}</td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${s.status === "Active" ? "bg-emerald-600 text-white" : "bg-muted text-foreground/55"}`}>{s.status}</span>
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
