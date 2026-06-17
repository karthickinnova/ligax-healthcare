"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { PiArrowUp, PiMagnifyingGlass, PiWarning, PiDownloadSimple, PiShieldCheck } from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

type EventType = "PHI_ACCESS" | "AUTH" | "ORDER" | "DISCHARGE" | "ADMIN";
type RiskLevel = "Low" | "Medium" | "High";

interface AuditEvent {
  id: string; ts: string; type: EventType; user: string; role: string;
  patientId: string; action: string; ip: string; risk: RiskLevel;
}

const EVENTS: AuditEvent[] = [
  { id: "AE-001", ts: "2026-05-22 09:42:18", type: "PHI_ACCESS", user: "dr.mehta",   role: "Doctor",       patientId: "P-8821**", action: "Viewed EMR",                ip: "192.168.1.**", risk: "Low"    },
  { id: "AE-002", ts: "2026-05-22 09:41:05", type: "AUTH",       user: "admin01",    role: "Admin",        patientId: "—",        action: "Login success",             ip: "10.0.0.**",    risk: "Low"    },
  { id: "AE-003", ts: "2026-05-22 09:39:55", type: "ORDER",      user: "dr.patel",   role: "Doctor",       patientId: "P-4432**", action: "Created Lab Order",         ip: "192.168.1.**", risk: "Low"    },
  { id: "AE-004", ts: "2026-05-22 09:38:11", type: "PHI_ACCESS", user: "nurse.nair", role: "Nurse",        patientId: "P-7710**", action: "Updated Vitals",            ip: "192.168.2.**", risk: "Low"    },
  { id: "AE-005", ts: "2026-05-22 09:35:44", type: "AUTH",       user: "unknown",    role: "—",            patientId: "—",        action: "Failed login (3 attempts)", ip: "45.33.**.***", risk: "High"   },
  { id: "AE-006", ts: "2026-05-22 09:32:01", type: "DISCHARGE",  user: "dr.gupta",   role: "Doctor",       patientId: "P-3301**", action: "Patient Discharged",        ip: "192.168.1.**", risk: "Low"    },
  { id: "AE-007", ts: "2026-05-22 09:28:33", type: "PHI_ACCESS", user: "billing01",  role: "Finance",      patientId: "P-6612**", action: "Viewed Bill — Insurance",   ip: "192.168.3.**", risk: "Medium" },
  { id: "AE-008", ts: "2026-05-22 09:25:10", type: "ADMIN",      user: "admin01",    role: "Admin",        patientId: "—",        action: "Modified CORS Settings",    ip: "10.0.0.**",    risk: "Medium" },
  { id: "AE-009", ts: "2026-05-22 09:20:45", type: "PHI_ACCESS", user: "dr.khan",    role: "Doctor",       patientId: "P-1128**", action: "Printed Discharge Summary", ip: "192.168.1.**", risk: "Low"    },
  { id: "AE-010", ts: "2026-05-22 09:18:00", type: "AUTH",       user: "lab.tech",   role: "Technician",   patientId: "—",        action: "Login success",             ip: "192.168.4.**", risk: "Low"    },
  { id: "AE-011", ts: "2026-05-22 09:15:22", type: "ORDER",      user: "dr.sharma",  role: "Doctor",       patientId: "P-9921**", action: "Created Prescription",      ip: "192.168.1.**", risk: "Low"    },
  { id: "AE-012", ts: "2026-05-22 09:10:08", type: "PHI_ACCESS", user: "radiology",  role: "Technician",   patientId: "P-5544**", action: "Downloaded DICOM Images",   ip: "192.168.5.**", risk: "Medium" },
  { id: "AE-013", ts: "2026-05-22 09:05:55", type: "ADMIN",      user: "admin01",    role: "Admin",        patientId: "—",        action: "Added Staff Account",       ip: "10.0.0.**",    risk: "Low"    },
  { id: "AE-014", ts: "2026-05-22 08:58:32", type: "AUTH",       user: "tpa.user",   role: "External TPA", patientId: "—",        action: "API Key auth — TPA portal", ip: "103.**.**.***",risk: "Medium" },
  { id: "AE-015", ts: "2026-05-22 08:50:14", type: "DISCHARGE",  user: "dr.mehta",   role: "Doctor",       patientId: "P-2244**", action: "Patient Discharged",        ip: "192.168.1.**", risk: "Low"    },
];

const TYPE_CLS: Record<EventType, string> = {
  PHI_ACCESS: "bg-amber-500/10 text-amber-600",
  AUTH:       "bg-indigo-500/10 text-indigo-600",
  ORDER:      "bg-emerald-500/10 text-emerald-600",
  DISCHARGE:  "bg-muted text-foreground/55",
  ADMIN:      "bg-rose-500/10 text-rose-600",
};

const RISK_CLS: Record<RiskLevel, string> = {
  Low:    "bg-emerald-600 text-white",
  Medium: "bg-amber-500 text-white",
  High:   "bg-destructive/10 text-destructive",
};

export default function AuditPage() {
  const [typeFilter, setTypeFilter] = useState<EventType | "All">("All");
  const [riskFilter, setRiskFilter] = useState<RiskLevel | "All">("All");

  const filtered = useMemo(() => EVENTS.filter(e =>
    (typeFilter === "All" || e.type === typeFilter) &&
    (riskFilter === "All" || e.risk === riskFilter)
  ), [typeFilter, riskFilter]);

  const phiCount = EVENTS.filter(e => e.type === "PHI_ACCESS").length;
  const authCount = EVENTS.filter(e => e.type === "AUTH").length;
  const anomalies = EVENTS.filter(e => e.risk === "High").length;

  const exportCSV = () => {
    const rows = [["ID","Timestamp","Type","User","Role","PatientID","Action","IP","Risk"],...EVENTS.map(e=>[e.id,e.ts,e.type,e.user,e.role,e.patientId,e.action,e.ip,e.risk])];
    const csv = rows.map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: "audit_log.csv" }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Compliance › Audit Trail</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">Audit Trail</h1>
      </div>

      {/* HIPAA Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-300/50 bg-amber-50 dark:bg-amber-950/20 p-3">
        <PiWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <p className="font-sans text-[11px] text-amber-700 dark:text-amber-300">
          Audit logs are <strong>append-only and immutable</strong>. Any attempt to modify or delete records constitutes a HIPAA violation subject to civil and criminal penalties under 45 CFR § 164.312(b).
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { e: "Total Events Today", v: String(EVENTS.length), t: 8.2,  accent: false },
          { e: "PHI Access Events",  v: String(phiCount),      t: 0,    accent: true  },
          { e: "Auth Events",        v: String(authCount),     t: 0,    accent: false },
          { e: "Anomalies",          v: String(anomalies),     t: 0,    risk: true    },
        ].map(k => (
          <div key={k.e} className="rounded-xl border border-border/50 bg-card p-4">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.e}</p>
            <p className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]" style={k.accent ? { color: "var(--accent)" } : k.risk ? { color: "var(--destructive)" } : undefined}>{k.v}</p>
            {k.t !== 0 && <span className="mt-1.5 flex items-center gap-0.5 font-sans text-[10px] font-bold text-emerald-600"><PiArrowUp className="h-2.5 w-2.5" />{k.t}%</span>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left: Filters */}
        <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Filters</p>
          <div className="mt-4 flex flex-col gap-4">
            <div>
              <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">Event Type</label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(["All","PHI_ACCESS","AUTH","ORDER","DISCHARGE","ADMIN"] as const).map(t => (
                  <button key={t} onClick={() => setTypeFilter(t)} className={`rounded-full px-2.5 py-1 font-sans text-[10px] font-bold transition-colors ${typeFilter === t ? "bg-foreground text-background" : "border border-border/60 text-foreground/55 hover:text-foreground"}`}>{t}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">Risk Level</label>
              <div className="mt-2 flex gap-1.5">
                {(["All","Low","Medium","High"] as const).map(r => (
                  <button key={r} onClick={() => setRiskFilter(r)} className={`rounded-full px-2.5 py-1 font-sans text-[10px] font-bold transition-colors ${riskFilter === r ? "bg-foreground text-background" : "border border-border/60 text-foreground/55 hover:text-foreground"}`}>{r}</button>
                ))}
              </div>
            </div>
            <div className="mt-2 space-y-2 rounded-xl border border-border/40 bg-muted/20 p-3">
              <p className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">Risk Summary</p>
              {(["Low","Medium","High"] as RiskLevel[]).map(r => {
                const count = EVENTS.filter(e => e.risk === r).length;
                const color = r === "Low" ? "bg-emerald-500" : r === "Medium" ? "bg-amber-500" : "bg-destructive";
                return (
                  <div key={r} className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${color}`} />
                    <span className="font-sans text-[12px] text-foreground/70">{r} Risk</span>
                    <span className="ml-auto font-mono text-[12px] font-bold text-foreground">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Audit Log Table */}
        <div className="flex flex-col gap-0 lg:col-span-3">
          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/10">
                  {["Timestamp","Type","User","Patient ID","Action","Risk"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((e, i) => (
                  <tr key={e.id} className={`border-b border-border/30 last:border-0 hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                    <td className="px-4 py-2.5 font-mono text-[9.5px] text-foreground/50 whitespace-nowrap">{e.ts}</td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 font-sans text-[8.5px] font-bold ${TYPE_CLS[e.type]}`}>{e.type}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-sans text-[11px] font-semibold text-foreground">{e.user}</p>
                      <p className="font-sans text-[9.5px] text-foreground/45">{e.role}</p>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/55">{e.patientId}</td>
                    <td className="max-w-[160px] px-4 py-2.5 font-sans text-[11px] text-foreground/70">{e.action}</td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${RISK_CLS[e.risk]}`}>{e.risk}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between border-t border-border/40 bg-muted/10 px-5 py-2.5">
              <div className="flex items-center gap-1.5">
                <PiShieldCheck className="h-3.5 w-3.5 text-foreground/30" />
                <span className="font-sans text-[10px] text-foreground/40">Append-only · {filtered.length} of {EVENTS.length} events</span>
              </div>
              <motion.button whileHover={SPRING_HOVER} onClick={exportCSV} className="flex items-center gap-1.5 rounded-lg border border-border/60 px-3 py-1.5 font-sans text-[11px] font-semibold hover:bg-muted/30">
                <PiDownloadSimple className="h-3.5 w-3.5" /> Export CSV
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
