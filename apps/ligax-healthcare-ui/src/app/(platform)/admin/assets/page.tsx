"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  PiArrowUp, PiArrowDown, PiMagnifyingGlass, PiPlus, PiPackage,
} from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

type Category = "Equipment" | "Furniture" | "Vehicle" | "IT";
type AssetStatus = "Operational" | "Maintenance" | "Retired";

interface Asset {
  tag: string; name: string; category: Category; dept: string;
  purchased: string; cost: number; warranty: string; status: AssetStatus;
}

const ASSETS: Asset[] = [
  { tag: "AST-001", name: "MRI Scanner 3T",       category: "Equipment",  dept: "Radiology",   purchased: "2022-01-15", cost: 5200000, warranty: "2027-01-15", status: "Operational" },
  { tag: "AST-002", name: "Portable Ventilator",  category: "Equipment",  dept: "ICU",         purchased: "2021-06-10", cost: 180000,  warranty: "2026-06-10", status: "Operational" },
  { tag: "AST-003", name: "Hospital Bed Set (20)",category: "Furniture",  dept: "General",     purchased: "2020-03-20", cost: 320000,  warranty: "2025-03-20", status: "Operational" },
  { tag: "AST-004", name: "Ambulance Van",         category: "Vehicle",    dept: "Emergency",   purchased: "2023-07-01", cost: 1800000, warranty: "2026-07-01", status: "Operational" },
  { tag: "AST-005", name: "Workstation Setup (10)",category: "IT",        dept: "Admin",       purchased: "2022-11-05", cost: 450000,  warranty: "2025-11-05", status: "Operational" },
  { tag: "AST-006", name: "ECG Machine",           category: "Equipment",  dept: "Cardiology",  purchased: "2019-04-12", cost: 85000,   warranty: "2022-04-12", status: "Maintenance" },
  { tag: "AST-007", name: "Patient Wheelchair (5)",category: "Furniture", dept: "General",     purchased: "2021-09-01", cost: 25000,   warranty: "2024-09-01", status: "Operational" },
  { tag: "AST-008", name: "Server Rack",           category: "IT",        dept: "IT",          purchased: "2020-12-15", cost: 280000,  warranty: "2025-12-15", status: "Operational" },
  { tag: "AST-009", name: "Autoclave Sterilizer",  category: "Equipment",  dept: "OT",          purchased: "2018-08-22", cost: 120000,  warranty: "2021-08-22", status: "Retired" },
  { tag: "AST-010", name: "X-Ray Machine",         category: "Equipment",  dept: "Radiology",   purchased: "2023-02-14", cost: 750000,  warranty: "2028-02-14", status: "Operational" },
];

const categoryData = [
  { cat: "Equipment", count: 6 }, { cat: "Furniture", count: 2 },
  { cat: "Vehicle", count: 1 }, { cat: "IT", count: 2 },
];

function CatPill({ c }: { c: Category }) {
  const cls: Record<Category, string> = {
    Equipment: "bg-indigo-500/10 text-indigo-600",
    Furniture: "bg-amber-500/10 text-amber-600",
    Vehicle:   "bg-emerald-500/10 text-emerald-600",
    IT:        "bg-muted text-foreground/55",
  };
  return <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${cls[c]}`}>{c}</span>;
}

function StatusPill({ s }: { s: AssetStatus }) {
  const cls: Record<AssetStatus, string> = {
    Operational: "bg-emerald-600 text-white",
    Maintenance: "bg-amber-500 text-white",
    Retired:     "bg-muted text-foreground/55",
  };
  return <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${cls[s]}`}>{s}</span>;
}

const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function AssetsPage() {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: "", tag: "", category: "Equipment" as Category, dept: "", purchased: "", cost: "", warranty: "" });

  const filtered = useMemo(() => ASSETS.filter(a => a.name.toLowerCase().includes(query.toLowerCase()) || a.dept.toLowerCase().includes(query.toLowerCase())), [query]);
  const totalValue = ASSETS.reduce((s, a) => s + a.cost, 0);
  const operational = ASSETS.filter(a => a.status === "Operational").length;
  const maintenance = ASSETS.filter(a => a.status === "Maintenance").length;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Administration › Asset Register</p>
        <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">Asset Register</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { e: "Total Assets",      v: String(ASSETS.length),  t: 2.5,  accent: false },
          { e: "Operational",       v: String(operational),    t: 0,    accent: false },
          { e: "Under Maintenance", v: String(maintenance),    t: 0,    accent: false },
          { e: "Total Value",       v: "₹9.2Cr",               t: 18.3, accent: true  },
        ].map(k => (
          <div key={k.e} className="rounded-xl border border-border/50 bg-card p-4">
            <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">{k.e}</p>
            <p className="mt-1.5 font-mono text-[24px] font-black leading-none tracking-[-0.03em]" style={k.accent ? { color: "var(--accent)" } : undefined}>{k.v}</p>
            {k.t !== 0 && <span className={`mt-1.5 flex items-center gap-0.5 font-sans text-[10px] font-bold ${k.t > 0 ? "text-emerald-600" : "text-rose-500"}`}><PiArrowUp className="h-2.5 w-2.5" />{k.t}%</span>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Add Asset</p>
          {submitted ? (
            <div className="mt-6 flex flex-col items-center gap-2 py-8 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600"><PiPackage className="h-5 w-5 text-white" /></div>
              <p className="font-sans text-[13px] font-semibold text-foreground">Asset Registered</p>
              <p className="font-sans text-[11px] text-foreground/50">{form.name}</p>
              <button onClick={() => setSubmitted(false)} className="mt-3 rounded-lg border border-border/60 px-4 py-2 font-sans text-[12px] font-semibold hover:bg-muted/40">Add Another</button>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-3">
              {[["Asset Name","name"],["Asset Tag","tag"],["Department","dept"],["Purchase Date","purchased"],["Purchase Cost","cost"],["Warranty Until","warranty"]].map(([l, k]) => (
                <div key={k}>
                  <label className="font-sans text-[10px] font-bold uppercase tracking-[0.15em] text-foreground/45">{l}</label>
                  <input value={(form as Record<string, string>)[k]} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none focus:border-border" />
                </div>
              ))}
              <div>
                <label className="font-sans text-[10px] font-bold uppercase tracking-[0.15em] text-foreground/45">Category</label>
                <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value as Category }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none">
                  {(["Equipment","Furniture","Vehicle","IT"] as Category[]).map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <motion.button whileHover={SPRING_HOVER} onClick={() => { if (form.name) setSubmitted(true); }} className="mt-1 flex items-center justify-center gap-2 rounded-xl py-3 font-sans text-[13px] font-bold text-white" style={{ background: "var(--accent)" }}>
                <PiPlus className="h-4 w-4" /> Register Asset
              </motion.button>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="rounded-xl border border-border/50 bg-card p-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Assets by Category</p>
            <div className="mt-3 h-[130px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                  <XAxis dataKey="cat" tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontFamily: "var(--font-mono)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ fontFamily: "var(--font-sans)", fontSize: 11, borderRadius: 8 }} />
                  <Bar dataKey="count" fill="var(--accent)" fillOpacity={0.85} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="flex items-center gap-3 border-b border-border/40 px-4 py-3">
              <PiMagnifyingGlass className="h-4 w-4 text-foreground/40" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search assets…" className="flex-1 bg-transparent font-sans text-[12px] outline-none placeholder:text-foreground/35" />
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/10">
                  {["Tag","Asset","Category","Dept","Cost","Status"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-foreground/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((a, i) => (
                  <tr key={a.tag} className={`border-b border-border/30 last:border-0 hover:bg-muted/20 transition-colors ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-foreground/50">{a.tag}</td>
                    <td className="px-4 py-2.5 font-sans text-[12px] font-semibold text-foreground">{a.name}</td>
                    <td className="px-4 py-2.5"><CatPill c={a.category} /></td>
                    <td className="px-4 py-2.5 font-sans text-[11px] text-foreground/60">{a.dept}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-foreground/70">{fmt(a.cost)}</td>
                    <td className="px-4 py-2.5"><StatusPill s={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="bg-muted/10 px-5 py-2.5 border-t border-border/40 text-[10px] font-sans text-foreground/40">{filtered.length} assets · Total: {fmt(totalValue)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
