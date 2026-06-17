"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { PiArrowUp, PiArrowDown, PiBed } from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type BedStatus = "Occupied" | "Available" | "Maintenance";

interface Ward {
  id: string; name: string; total: number; occupied: number; maintenance: number;
}

interface Bed { id: string; status: BedStatus; patient?: string; }

// ─── Mock Data ────────────────────────────────────────────────────────────────

const WARDS: Ward[] = [
  { id: "icu",   name: "ICU",           total: 12, occupied: 11, maintenance: 1 },
  { id: "gen-m", name: "General (M)",   total: 40, occupied: 31, maintenance: 2 },
  { id: "gen-f", name: "General (F)",   total: 40, occupied: 29, maintenance: 1 },
  { id: "peds",  name: "Paediatrics",   total: 20, occupied: 13, maintenance: 0 },
  { id: "ortho", name: "Orthopaedics",  total: 25, occupied: 13, maintenance: 3 },
  { id: "card",  name: "Cardiology",    total: 20, occupied: 18, maintenance: 0 },
];

function makeBeds(ward: Ward): Bed[] {
  return Array.from({ length: ward.total }, (_, i) => {
    const n = i + 1;
    let status: BedStatus =
      n <= ward.maintenance ? "Maintenance" :
      n <= ward.maintenance + ward.occupied ? "Occupied" : "Available";
    return { id: `${ward.id.toUpperCase()}-${String(n).padStart(2, "0")}`, status };
  });
}

const occupancyChart = WARDS.map(w => ({
  name: w.name,
  pct: Math.round((w.occupied / w.total) * 100),
}));

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function WardsPage() {
  const [selectedWard, setSelectedWard] = useState<Ward>(WARDS[0]);
  const beds = makeBeds(selectedWard);

  const totalBeds = WARDS.reduce((a, w) => a + w.total, 0);
  const totalOccupied = WARDS.reduce((a, w) => a + w.occupied, 0);
  const totalAvail = totalBeds - totalOccupied - WARDS.reduce((a, w) => a + w.maintenance, 0);
  const totalMaint = WARDS.reduce((a, w) => a + w.maintenance, 0);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Administration › Wards & Beds</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">Wards & Beds</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { e: "Total Beds",   v: String(totalBeds),    t: 0,    accent: false },
          { e: "Occupied",     v: String(totalOccupied),t: 4.2,  accent: true  },
          { e: "Available",    v: String(totalAvail),   t: -2.1, accent: false },
          { e: "Maintenance",  v: String(totalMaint),   t: 0,    accent: false },
        ].map(k => (
          <div key={k.e} className="rounded-xl border border-border/50 bg-card p-4">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.e}</p>
            <p className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]" style={k.accent ? { color: "var(--accent)" } : undefined}>{k.v}</p>
            {k.t !== 0 && (
              <span className={`mt-1.5 flex items-center gap-0.5 font-sans text-[10px] font-bold ${k.t > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                {k.t > 0 ? <PiArrowUp className="h-2.5 w-2.5" /> : <PiArrowDown className="h-2.5 w-2.5" />}
                {Math.abs(k.t)}%
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Left: Ward Selector */}
        <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Select Ward</p>
          <div className="mt-3 flex flex-col gap-2">
            {WARDS.map(w => (
              <motion.button
                key={w.id}
                whileHover={SPRING_HOVER}
                onClick={() => setSelectedWard(w)}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${selectedWard.id === w.id ? "border-foreground/20 bg-foreground/5" : "border-border/40 hover:bg-muted/20"}`}
              >
                <div className="flex items-center gap-2.5">
                  <PiBed className="h-4 w-4 text-foreground/50" />
                  <span className="font-sans text-[12px] font-semibold text-foreground">{w.name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-accent/10 px-2 py-0.5 font-mono text-[9px] font-bold text-amber-600">{w.occupied}/{w.total}</span>
                  {w.maintenance > 0 && (
                    <span className="rounded-full bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-600">{w.maintenance}M</span>
                  )}
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Right: Chart + Bed Grid */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Occupancy Rate by Ward</p>
            <div className="mt-3 h-[150px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={occupancyChart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontFamily: "var(--font-mono)", fontSize: 9 }} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ fontFamily: "var(--font-sans)", fontSize: 11, borderRadius: 8 }} formatter={(v) => [`${v}%`, "Occupancy"]} />
                  <Bar dataKey="pct" fill="var(--accent)" fillOpacity={0.85} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-border/50 bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">{selectedWard.name} — Bed Status</p>
              <div className="flex items-center gap-3 text-[10px]">
                {[["Occupied","bg-accent/20 border-accent/30","text-accent"],["Available","bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200/50","text-emerald-600"],["Maintenance","bg-amber-50 dark:bg-amber-950/20 border-amber-300/50","text-amber-600"]].map(([l, bg]) => (
                  <span key={l} className={`rounded-md border px-2 py-0.5 font-sans text-[9px] font-bold ${bg}`}>{l}</span>
                ))}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
              {beds.map(b => (
                <div
                  key={b.id}
                  className={`rounded-lg border p-2 text-center text-[10px] font-mono font-bold transition-colors ${
                    b.status === "Occupied"    ? "bg-accent/10 border-accent/30 text-accent" :
                    b.status === "Available"   ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200/50 text-emerald-600" :
                                                 "bg-amber-50 dark:bg-amber-950/20 border-amber-300/50 text-amber-600"
                  }`}
                >
                  {b.id.split("-")[1]}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-4 border-t border-border/40 pt-3">
              {[["Occupied",selectedWard.occupied,"text-accent"],["Available",selectedWard.total-selectedWard.occupied-selectedWard.maintenance,"text-emerald-600"],["Maintenance",selectedWard.maintenance,"text-amber-600"]].map(([l, v, c]) => (
                <div key={l as string} className="flex items-center gap-1.5">
                  <span className={`font-mono text-[14px] font-black ${c}`}>{v}</span>
                  <span className="font-sans text-[10px] text-foreground/45">{l}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
