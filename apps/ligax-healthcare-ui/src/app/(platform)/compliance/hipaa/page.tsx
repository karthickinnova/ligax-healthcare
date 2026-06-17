"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { PiArrowUp, PiCheckCircle, PiWarning, PiShieldCheck } from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

const TABS = ["Overview", "Violations", "Training", "Breach Log"] as const;
type Tab = typeof TABS[number];

const complianceScore = [
  { month: "Jun", score: 81 }, { month: "Jul", score: 84 }, { month: "Aug", score: 83 },
  { month: "Sep", score: 87 }, { month: "Oct", score: 85 }, { month: "Nov", score: 89 },
  { month: "Dec", score: 90 }, { month: "Jan", score: 88 }, { month: "Feb", score: 92 },
  { month: "Mar", score: 91 }, { month: "Apr", score: 94 }, { month: "May", score: 96 },
];

const checklist = {
  "Administrative Safeguards": [
    { label: "Risk Analysis & Management",   done: true },
    { label: "Workforce Training Program",   done: true },
    { label: "Access Management Policies",   done: true },
    { label: "Contingency Plan",             done: true },
    { label: "Audit Controls",              done: false },
  ],
  "Physical Safeguards": [
    { label: "Facility Access Controls",    done: true },
    { label: "Workstation Use Policies",    done: true },
    { label: "Device & Media Controls",     done: false },
  ],
  "Technical Safeguards": [
    { label: "Access Control (RBAC)",       done: true },
    { label: "Audit Log Integrity",         done: true },
    { label: "Data Integrity Controls",     done: true },
    { label: "Transmission Security (TLS)", done: true },
  ],
};

const violations = [
  { id: "V-001", date: "2026-04-12", type: "Technical",      severity: "Medium", description: "Unencrypted backup drive found",           status: "Resolved",     assigned: "IT Admin" },
  { id: "V-002", date: "2026-03-28", type: "Administrative", severity: "Low",    description: "New hire not trained within 30 days",      status: "Resolved",     assigned: "HR Mgr" },
  { id: "V-003", date: "2026-02-14", type: "Physical",       severity: "High",   description: "Server room door left unlocked overnight",  status: "Resolved",     assigned: "Facilities" },
  { id: "V-004", date: "2026-01-20", type: "Technical",      severity: "Medium", description: "Shared login credentials detected",         status: "Investigating",assigned: "IT Admin" },
  { id: "V-005", date: "2025-12-08", type: "Administrative", severity: "Low",    description: "Missing BAA with new lab vendor",           status: "Resolved",     assigned: "Legal" },
];

const training = [
  { name: "Dr. Arun Mehta",  role: "Doctor",  course: "HIPAA Privacy Rule",       progress: 100, due: "2026-06-01", status: "Completed"   },
  { name: "Sr. Priya Nair",  role: "Nurse",   course: "PHI Handling Essentials",  progress: 100, due: "2026-06-01", status: "Completed"   },
  { name: "Rahul Desai",     role: "Tech",    course: "Security Awareness",       progress: 65,  due: "2026-05-31", status: "In Progress" },
  { name: "Anjali Sharma",   role: "Admin",   course: "HIPAA Privacy Rule",       progress: 100, due: "2026-04-30", status: "Completed"   },
  { name: "Suresh Kumar",    role: "Support", course: "Workforce Security",       progress: 20,  due: "2026-05-25", status: "Overdue"     },
  { name: "Dr. Sonal Gupta", role: "Doctor",  course: "Security Awareness",       progress: 85,  due: "2026-06-15", status: "In Progress" },
  { name: "Meena Krishnan",  role: "Nurse",   course: "PHI Handling Essentials",  progress: 100, due: "2026-06-01", status: "Completed"   },
  { name: "Kavitha Raju",    role: "Nurse",   course: "HIPAA Privacy Rule",       progress: 40,  due: "2026-05-28", status: "Overdue"     },
];

const breachLog = [
  { date: "2026-02-14", incident: "Server room physical access breach", affected: 0, reportedHHS: "N/A", status: "Closed",      notes: "No PHI exposed. Physical only." },
  { date: "2025-10-08", incident: "Unauthorized access to patient portal via stolen creds", affected: 3, reportedHHS: "Yes", status: "Closed", notes: "Notified 3 affected patients per Breach Rule." },
  { date: "2025-06-22", incident: "Laptop with unencrypted EMR data reported lost", affected: 12, reportedHHS: "Yes", status: "Closed", notes: "Device found and wiped. All 12 patients notified." },
];

const SEVER_CLS: Record<string, string> = {
  Low: "bg-emerald-600 text-white", Medium: "bg-amber-500 text-white", High: "bg-destructive/10 text-destructive",
};
const VSTATUS_CLS: Record<string, string> = {
  Resolved: "bg-emerald-600 text-white", Open: "bg-destructive/10 text-destructive", Investigating: "bg-amber-500 text-white",
};
const TSTATUS_CLS: Record<string, string> = {
  Completed: "bg-emerald-600 text-white", "In Progress": "bg-amber-500 text-white", Overdue: "bg-destructive/10 text-destructive",
};

export default function HIPAAPage() {
  const [tab, setTab] = useState<Tab>("Overview");

  const totalItems = Object.values(checklist).flat().length;
  const doneItems = Object.values(checklist).flat().filter(i => i.done).length;
  const score = Math.round((doneItems / totalItems) * 100);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Compliance › HIPAA Reports</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">HIPAA Compliance</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { e: "Compliance Score",   v: `${score}%`,  t: 2.1, accent: true  },
          { e: "Training Completion",v: "78%",         t: 5.4, accent: false },
          { e: "Open Violations",    v: "1",           t: 0,   risk: true    },
          { e: "Last Audit",         v: "Apr 2026",    t: 0,   accent: false },
        ].map(k => (
          <div key={k.e} className="rounded-xl border border-border/50 bg-card p-4">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.e}</p>
            <p className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]" style={k.accent ? { color: "var(--accent)" } : k.risk ? { color: "var(--destructive, #e11d48)" } : undefined}>{k.v}</p>
            {k.t !== 0 && <span className="mt-1.5 flex items-center gap-0.5 font-sans text-[10px] font-bold text-emerald-600 dark:text-emerald-400"><PiArrowUp className="h-2.5 w-2.5" />{k.t}%</span>}
          </div>
        ))}
      </div>

      <div className="rounded-full border border-border/50 bg-card p-0.5 flex items-center gap-0.5 w-fit">
        {TABS.map(t => (
          <motion.button key={t} whileHover={SPRING_HOVER} onClick={() => setTab(t)} className={`rounded-full px-3 py-1 font-sans text-[11px] font-semibold transition-colors ${tab === t ? "bg-foreground text-background" : "text-foreground/55 hover:text-foreground"}`}>{t}</motion.button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left: Checklist */}
        <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">HIPAA Safeguards Checklist</p>
            <div className="flex items-center gap-1">
              <PiShieldCheck className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
              <span className="font-mono text-[12px] font-black" style={{ color: "var(--accent)" }}>{doneItems}/{totalItems}</span>
            </div>
          </div>
          <div className="mt-3 space-y-4">
            {Object.entries(checklist).map(([section, items]) => (
              <div key={section}>
                <p className="mb-1.5 font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/35">{section}</p>
                <div className="space-y-1">
                  {items.map(item => (
                    <div key={item.label} className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-muted/20">
                      {item.done
                        ? <PiCheckCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                        : <PiWarning className="h-4 w-4 shrink-0 text-amber-500" />
                      }
                      <span className="font-sans text-[12px] text-foreground/80">{item.label}</span>
                      <span className={`ml-auto rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold ${item.done ? "bg-emerald-600/10 text-emerald-700 dark:text-emerald-400" : "bg-amber-500/10 text-amber-600"}`}>
                        {item.done ? "Complete" : "Action Needed"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Content by Tab */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          {(tab === "Overview" || tab === "Violations" || tab === "Training" || tab === "Breach Log") && (
            <div className="rounded-xl border border-border/50 bg-card p-5">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Monthly Compliance Score — 12 Months</p>
              <div className="mt-3 h-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={complianceScore} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                    <XAxis dataKey="month" tick={{ fontFamily: "var(--font-mono)", fontSize: 9 }} tickLine={false} axisLine={false} />
                    <YAxis domain={[70, 100]} tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ fontFamily: "var(--font-sans)", fontSize: 11, borderRadius: 8 }} formatter={v => [`${v}%`, "Score"]} />
                    <Bar dataKey="score" fill="var(--accent)" fillOpacity={0.85} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {tab === "Overview" && (
            <div className="rounded-xl border border-border/50 bg-card p-5">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Compliance Summary</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {[["Policies Reviewed","Apr 2026"],["Next Audit","Oct 2026"],["BAAs Active","14"],["Staff Trained","78%"],["Vulnerabilities","0 Open"],["Encryption","AES-256"]].map(([k,v]) => (
                  <div key={k} className="rounded-xl border border-border/40 bg-muted/10 p-3">
                    <p className="font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{k}</p>
                    <p className="mt-1 font-mono text-[15px] font-black text-foreground">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "Violations" && (
            <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/40 bg-muted/10">
                    {["Date","Type","Severity","Description","Status","Assigned"].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {violations.map((v, i) => (
                    <tr key={v.id} className={`border-b border-border/30 last:border-0 hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                      <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/50 whitespace-nowrap">{v.date}</td>
                      <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/60">{v.type}</td>
                      <td className="px-4 py-2.5"><span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${SEVER_CLS[v.severity]}`}>{v.severity}</span></td>
                      <td className="max-w-[180px] px-4 py-2.5 font-sans text-[11px] text-foreground/70">{v.description}</td>
                      <td className="px-4 py-2.5"><span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${VSTATUS_CLS[v.status]}`}>{v.status}</span></td>
                      <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/60">{v.assigned}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "Training" && (
            <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/40 bg-muted/10">
                    {["Staff","Role","Course","Progress","Due Date","Status"].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {training.map((t, i) => (
                    <tr key={t.name} className={`border-b border-border/30 last:border-0 hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                      <td className="px-4 py-2.5 font-sans text-[12px] font-semibold text-foreground">{t.name}</td>
                      <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/55">{t.role}</td>
                      <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/60">{t.course}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-accent" style={{ width: `${t.progress}%` }} />
                          </div>
                          <span className="font-mono text-[10px] text-foreground/50">{t.progress}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/50">{t.due}</td>
                      <td className="px-4 py-2.5"><span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${TSTATUS_CLS[t.status]}`}>{t.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "Breach Log" && (
            <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
              <div className="border-b border-border/40 bg-amber-50 dark:bg-amber-950/20 px-4 py-2.5">
                <p className="font-sans text-[10px] text-amber-700 dark:text-amber-300">Breaches affecting 500+ individuals must be reported to HHS within 60 days (45 CFR § 164.408).</p>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/40 bg-muted/10">
                    {["Date","Incident","Affected","Reported HHS","Status","Notes"].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {breachLog.map((b, i) => (
                    <tr key={b.date} className={`border-b border-border/30 last:border-0 hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                      <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/50 whitespace-nowrap">{b.date}</td>
                      <td className="max-w-[180px] px-4 py-2.5 font-sans text-[11px] text-foreground/70">{b.incident}</td>
                      <td className="px-4 py-2.5 font-mono text-[12px] font-bold text-foreground">{b.affected}</td>
                      <td className="px-4 py-2.5">
                        <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${b.reportedHHS === "Yes" ? "bg-emerald-600 text-white" : b.reportedHHS === "N/A" ? "bg-muted text-foreground/55" : "bg-destructive/10 text-destructive"}`}>{b.reportedHHS}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 font-sans text-[9.5px] font-bold text-white">{b.status}</span>
                      </td>
                      <td className="px-4 py-2.5 font-sans text-[10px] text-foreground/50">{b.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
