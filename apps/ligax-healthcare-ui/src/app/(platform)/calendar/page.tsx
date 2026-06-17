"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  format, addDays, subDays, addWeeks, subWeeks, addMonths, subMonths,
  startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval,
  isSameDay, isSameMonth, isToday,
} from "date-fns";
import {
  DndContext, DragEndEvent, DragStartEvent, DragOverlay,
  useDraggable, useDroppable, PointerSensor, useSensor, useSensors,
} from "@dnd-kit/core";
import {
  PiCaretLeft, PiCaretRight, PiCaretDown, PiPlus, PiX,
  PiStethoscope, PiScissors, PiUsers, PiMoon,
  PiCalendarBlank, PiMagnifyingGlass, PiUserCircle, PiCheck,
} from "react-icons/pi";
import { POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type EventType = "opd" | "surgery" | "meeting" | "oncall";
type ViewMode  = "month" | "week" | "day";

interface CalEvent {
  id:        string;
  title:     string;
  type:      EventType;
  date:      string;   // YYYY-MM-DD
  startHour: number;
  startMin:  number;
  endHour:   number;
  endMin:    number;
  doctorId?: string;
}

// ─── Doctor data ──────────────────────────────────────────────────────────────

interface Doctor { id: string; name: string; specialty: string }

// Specialty → theme-aligned avatar color
// Orange = urgent/procedural · Dark slate = critical/diagnostic · Gray tiers = general/supportive
const SPEC_COLOR: Record<string, string> = {
  "Emergency Medicine":        "oklch(0.68 0.27 38)",   // brand orange
  "Anesthesiology":            "oklch(0.68 0.27 38)",   // brand orange
  "Cardiology":                "oklch(0.30 0.04 240)",  // near-black slate
  "Neurology":                 "oklch(0.30 0.04 240)",
  "Oncology":                  "oklch(0.30 0.04 240)",
  "Orthopedics":               "oklch(0.42 0.04 240)",  // dark slate
  "Radiology":                 "oklch(0.42 0.04 240)",
  "Nephrology":                "oklch(0.42 0.04 240)",
  "Pulmonology":               "oklch(0.42 0.04 240)",
  "General Medicine":          "oklch(0.52 0.03 240)",  // mid gray
  "Pediatrics":                "oklch(0.52 0.03 240)",
  "Gastroenterology":          "oklch(0.52 0.03 240)",
  "Endocrinology":             "oklch(0.52 0.03 240)",
  "Psychiatry":                "oklch(0.58 0.02 240)",  // soft gray
  "Dermatology":               "oklch(0.58 0.02 240)",
  "Ophthalmology":             "oklch(0.58 0.02 240)",
  "ENT":                       "oklch(0.58 0.02 240)",
  "Urology":                   "oklch(0.58 0.02 240)",
  "Rheumatology":              "oklch(0.58 0.02 240)",
  "Obstetrics & Gynecology":   "oklch(0.58 0.02 240)",
};

const DOCTORS: Doctor[] = [
  // ── US-based ─────────────────────────────────────────────────────────────────
  { id: "dr01", name: "Dr. James Mitchell",      specialty: "Cardiology" },
  { id: "dr02", name: "Dr. Sarah Thompson",      specialty: "Neurology" },
  { id: "dr03", name: "Dr. Michael Davis",       specialty: "General Medicine" },
  { id: "dr04", name: "Dr. Jennifer Adams",      specialty: "Orthopedics" },
  { id: "dr05", name: "Dr. Robert Wilson",       specialty: "Emergency Medicine" },
  { id: "dr06", name: "Dr. Ashley Carter",       specialty: "Neurology" },
  { id: "dr07", name: "Dr. William Harris",      specialty: "Oncology" },
  { id: "dr08", name: "Dr. Angela Washington",   specialty: "General Medicine" },
  { id: "dr09", name: "Dr. Marcus Johnson",      specialty: "General Medicine" },
  { id: "dr10", name: "Dr. Elena Rodriguez",     specialty: "General Medicine" },
  { id: "dr11", name: "Dr. Tyler Brooks",        specialty: "General Medicine" },
  { id: "dr12", name: "Dr. Destiny Freeman",     specialty: "General Medicine" },
  { id: "dr13", name: "Dr. Nathan Cooper",       specialty: "Orthopedics" },
  { id: "dr14", name: "Dr. Brittany Moore",      specialty: "Orthopedics" },
  { id: "dr15", name: "Dr. Derek Patterson",     specialty: "Gastroenterology" },
  { id: "dr16", name: "Dr. Kevin O'Brien",       specialty: "Urology" },
  { id: "dr17", name: "Dr. Simone Hayes",        specialty: "Pediatrics" },
  // ── Asia-based ───────────────────────────────────────────────────────────────
  { id: "dr18", name: "Dr. Arjun Sharma",        specialty: "Cardiology" },
  { id: "dr19", name: "Dr. Priya Nair",          specialty: "Cardiology" },
  { id: "dr20", name: "Dr. Vikram Patel",        specialty: "Neurology" },
  { id: "dr21", name: "Dr. Wei Zhang",           specialty: "Cardiology" },
  { id: "dr22", name: "Dr. Mei-Lin Chen",        specialty: "Oncology" },
  { id: "dr23", name: "Dr. Takeshi Nakamura",    specialty: "Radiology" },
  { id: "dr24", name: "Dr. Yuki Sato",           specialty: "Anesthesiology" },
  { id: "dr25", name: "Dr. Ji-Young Park",       specialty: "Dermatology" },
  { id: "dr26", name: "Dr. Hyun-Ji Kim",         specialty: "Psychiatry" },
  { id: "dr27", name: "Dr. Aditya Joshi",        specialty: "Orthopedics" },
  { id: "dr28", name: "Dr. Kavitha Reddy",       specialty: "Endocrinology" },
  { id: "dr29", name: "Dr. Karthik Rajan",       specialty: "Gastroenterology" },
  { id: "dr30", name: "Dr. Ryu Tanaka",          specialty: "Pulmonology" },
  { id: "dr31", name: "Dr. Xiao Ming Liu",       specialty: "Nephrology" },
  { id: "dr32", name: "Dr. Shreya Malhotra",     specialty: "Oncology" },
  { id: "dr33", name: "Dr. Nikhil Tiwari",       specialty: "Pediatrics" },
  { id: "dr34", name: "Dr. Fatimah Abdullah",    specialty: "Obstetrics & Gynecology" },
  // ── Europe-based ─────────────────────────────────────────────────────────────
  { id: "dr35", name: "Dr. Emma Schmidt",        specialty: "Cardiology" },
  { id: "dr36", name: "Dr. Marco Bianchi",       specialty: "Emergency Medicine" },
  { id: "dr37", name: "Dr. Lars Andersen",       specialty: "Emergency Medicine" },
  { id: "dr38", name: "Dr. Pierre Dubois",       specialty: "Neurology" },
  { id: "dr39", name: "Dr. Isabelle Laurent",    specialty: "Obstetrics & Gynecology" },
  { id: "dr40", name: "Dr. Sofia Rossi",         specialty: "Dermatology" },
  { id: "dr41", name: "Dr. Ivan Volkov",         specialty: "Radiology" },
  { id: "dr42", name: "Dr. Nadia Kowalski",      specialty: "Psychiatry" },
  { id: "dr43", name: "Dr. Ingrid Johansson",    specialty: "Pulmonology" },
  { id: "dr44", name: "Dr. Carlos Fernández",    specialty: "Gastroenterology" },
  { id: "dr45", name: "Dr. Ana Martínez",        specialty: "Endocrinology" },
  { id: "dr46", name: "Dr. Liam O'Sullivan",     specialty: "Nephrology" },
  { id: "dr47", name: "Dr. Charlotte Williams",  specialty: "General Medicine" },
  { id: "dr48", name: "Dr. Dimitri Papadopoulos",specialty: "Cardiology" },
  { id: "dr49", name: "Dr. Hans Müller",         specialty: "Orthopedics" },
  { id: "dr50", name: "Dr. Elena Petrova",       specialty: "Oncology" },
];

// ─── Config ───────────────────────────────────────────────────────────────────

const ROW_H = 64; // px per hour
const HOURS = Array.from({ length: 24 }, (_, i) => i);

// Black / gray / brand-orange — Outlook-style card palette
const EC = {
  // OPD: near-black, highest visual weight
  opd: {
    label:  "OPD Consult",
    Icon:   PiStethoscope,
    accent: "var(--foreground)",
    bg:     "color-mix(in oklch, var(--foreground) 20%, transparent)",
    border: "color-mix(in oklch, var(--foreground) 30%, transparent)",
  },
  surgery: {
    label:  "OT / Surgery",
    Icon:   PiScissors,
    accent: "oklch(0.68 0.27 38)",
    bg:     "oklch(0.68 0.27 38 / 0.22)",
    border: "oklch(0.68 0.27 38 / 0.45)",
  },
  meeting: {
    label:  "Staff Meeting",
    Icon:   PiUsers,
    accent: "var(--muted-foreground)",
    bg:     "color-mix(in oklch, var(--muted-foreground) 22%, transparent)",
    border: "color-mix(in oklch, var(--muted-foreground) 35%, transparent)",
  },
  oncall: {
    label:  "On-Call Duty",
    Icon:   PiMoon,
    accent: "color-mix(in oklch, var(--muted-foreground) 75%, transparent)",
    bg:     "color-mix(in oklch, var(--muted-foreground) 18%, transparent)",
    border: "color-mix(in oklch, var(--muted-foreground) 28%, transparent)",
  },
} as const;

// ─── Overlap-aware column layout ──────────────────────────────────────────────

function computeLayout(events: CalEvent[]): Map<string, { col: number; total: number }> {
  const result = new Map<string, { col: number; total: number }>();
  const sorted = [...events].sort(
    (a, b) => (a.startHour * 60 + a.startMin) - (b.startHour * 60 + b.startMin),
  );

  // Group events into overlap clusters
  const clusters: CalEvent[][] = [];
  for (const ev of sorted) {
    const evStart = ev.startHour * 60 + ev.startMin;
    const evEnd   = ev.endHour   * 60 + ev.endMin;
    let placed = false;
    for (const cluster of clusters) {
      const overlaps = cluster.some(c => {
        const cStart = c.startHour * 60 + c.startMin;
        const cEnd   = c.endHour   * 60 + c.endMin;
        return evStart < cEnd && evEnd > cStart;
      });
      if (overlaps) { cluster.push(ev); placed = true; break; }
    }
    if (!placed) clusters.push([ev]);
  }

  // Greedy column assignment within each cluster
  for (const cluster of clusters) {
    const colEnds: number[] = [];
    for (const ev of cluster) {
      const evStart = ev.startHour * 60 + ev.startMin;
      const evEnd   = ev.endHour   * 60 + ev.endMin;
      let col = colEnds.findIndex(end => evStart >= end);
      if (col === -1) { col = colEnds.length; colEnds.push(evEnd); }
      else colEnds[col] = evEnd;
      result.set(ev.id, { col, total: 0 });
    }
    const total = colEnds.length;
    for (const ev of cluster) result.set(ev.id, { col: result.get(ev.id)!.col, total });
  }

  return result;
}

const MOCK: CalEvent[] = [
  { id: "e1",  title: "Morning OPD — General Medicine", type: "opd",     date: "2026-05-21", startHour: 9,  startMin: 0,  endHour: 12, endMin: 0,  doctorId: "dr08" },
  { id: "e2",  title: "Paediatrics OPD",               type: "opd",     date: "2026-05-21", startHour: 9,  startMin: 0,  endHour: 11, endMin: 0,  doctorId: "dr17" },
  { id: "e3",  title: "On-Call Duty (Night)",           type: "oncall",  date: "2026-05-21", startHour: 21, startMin: 30, endHour: 23, endMin: 59, doctorId: "dr36" },
  { id: "e4",  title: "Department Meeting",             type: "meeting", date: "2026-05-21", startHour: 14, startMin: 0,  endHour: 15, endMin: 0  },
  { id: "e5",  title: "OPD Consult",                   type: "opd",     date: "2026-05-19", startHour: 8,  startMin: 0,  endHour: 11, endMin: 0,  doctorId: "dr09" },
  { id: "e6",  title: "Appendectomy — OR 2",            type: "surgery", date: "2026-05-19", startHour: 13, startMin: 0,  endHour: 16, endMin: 0,  doctorId: "dr13" },
  { id: "e7",  title: "Morning OPD",                   type: "opd",     date: "2026-05-20", startHour: 9,  startMin: 0,  endHour: 12, endMin: 0,  doctorId: "dr10" },
  { id: "e8",  title: "Staff Meeting",                 type: "meeting", date: "2026-05-20", startHour: 15, startMin: 0,  endHour: 16, endMin: 0  },
  { id: "e9",  title: "Cholecystectomy — OR 1",         type: "surgery", date: "2026-05-22", startHour: 8,  startMin: 0,  endHour: 11, endMin: 0,  doctorId: "dr15" },
  { id: "e10", title: "Afternoon OPD",                 type: "opd",     date: "2026-05-22", startHour: 14, startMin: 0,  endHour: 17, endMin: 0,  doctorId: "dr11" },
  { id: "e11", title: "Morning OPD",                   type: "opd",     date: "2026-05-23", startHour: 9,  startMin: 0,  endHour: 12, endMin: 0,  doctorId: "dr12" },
  { id: "e12", title: "On-Call Duty",                  type: "oncall",  date: "2026-05-23", startHour: 20, startMin: 0,  endHour: 23, endMin: 59, doctorId: "dr37" },
  { id: "e13", title: "Grand Rounds",                  type: "meeting", date: "2026-05-23", startHour: 7,  startMin: 0,  endHour: 8,  endMin: 0  },
  { id: "e14", title: "OPD — Neurology",               type: "opd",     date: "2026-05-26", startHour: 10, startMin: 0,  endHour: 13, endMin: 0,  doctorId: "dr06" },
  { id: "e15", title: "Knee Replacement — OR 3",       type: "surgery", date: "2026-05-27", startHour: 9,  startMin: 0,  endHour: 13, endMin: 0,  doctorId: "dr14" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtT(h: number, m: number) {
  const hh = h % 12 || 12;
  return `${hh}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
function dur(e: CalEvent)    { return (e.endHour * 60 + e.endMin) - (e.startHour * 60 + e.startMin); }
function eTop(e: CalEvent)   { return (e.startHour + e.startMin / 60) * ROW_H; }
function eHeight(e: CalEvent){ return Math.max(dur(e) / 60 * ROW_H, 30); }

// ─── Doctor avatar (initials + specialty color) ───────────────────────────────

function DoctorAvatar({ doctor, size = 28 }: { doctor: Doctor; size?: number }) {
  const color  = SPEC_COLOR[doctor.specialty] ?? "oklch(0.50 0.06 240)";
  const initials = doctor.name.replace("Dr. ", "").split(" ").map(w => w[0]).join("").slice(0, 2);
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full font-sans font-bold uppercase"
      style={{ width: size, height: size, background: `${color.replace(")", " / 0.18)")}`, color, fontSize: size * 0.36 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}

// ─── Doctor autocomplete picker ───────────────────────────────────────────────

function DoctorPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [query,  setQuery]  = useState("");
  const [open,   setOpen]   = useState(false);
  const wrapRef  = useRef<HTMLDivElement>(null);

  const selected = DOCTORS.find(d => d.id === value) ?? null;

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (q.length === 0) return DOCTORS;
    return DOCTORS.filter(d =>
      d.name.toLowerCase().includes(q) ||
      d.specialty.toLowerCase().includes(q),
    );
  }, [query]);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  function select(doc: Doctor) {
    onChange(doc.id);
    setOpen(false);
    setQuery("");
  }

  function clear(e: React.MouseEvent) {
    e.stopPropagation();
    onChange("");
    setQuery("");
  }

  return (
    <div ref={wrapRef} className="relative">
      {/* Trigger / search input */}
      <div
        className="flex cursor-text items-center gap-2 rounded-xl border border-border/60 bg-background px-3 py-2 focus-within:ring-2 focus-within:ring-accent/40"
        onClick={() => { setOpen(true); }}
      >
        {selected && !open ? (
          <>
            <DoctorAvatar doctor={selected} size={22} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-[12px] font-semibold text-foreground">{selected.name}</p>
              <p className="truncate font-sans text-[10px] text-muted-foreground">{selected.specialty}</p>
            </div>
            <button onClick={clear} aria-label="Clear doctor" className="shrink-0 rounded-full p-0.5 text-muted-foreground transition-colors hover:text-foreground">
              <PiX className="size-3.5" />
            </button>
          </>
        ) : (
          <>
            <PiMagnifyingGlass className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <input
              autoFocus={open}
              value={query}
              onChange={e => { setQuery(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              placeholder={selected ? selected.name : "Search by name or specialty…"}
              className="flex-1 bg-transparent font-sans text-[13px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
            />
          </>
        )}
      </div>

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 right-0 top-full z-[300] mt-1.5 overflow-hidden rounded-xl border border-border/60 bg-card shadow-xl"
          >
            {results.length === 0 ? (
              <p className="px-4 py-3 font-sans text-[12px] text-muted-foreground">No doctors found</p>
            ) : (
              <div className="max-h-[320px] overflow-y-auto">
                {/* Group by specialty */}
                {Array.from(new Set(results.map(d => d.specialty))).map(spec => (
                  <div key={spec}>
                    <p className="sticky top-0 bg-card px-3 py-1.5 font-sans text-[8.5px] font-bold uppercase tracking-[0.18em] text-foreground/35">
                      {spec}
                    </p>
                    {results.filter(d => d.specialty === spec).map(doc => (
                      <button
                        key={doc.id}
                        onMouseDown={e => { e.preventDefault(); select(doc); }}
                        className="flex w-full items-center gap-2.5 px-3 py-2 transition-colors hover:bg-muted"
                        style={{ borderRadius: 0 }}
                      >
                        <DoctorAvatar doctor={doc} size={30} />
                        <div className="min-w-0 text-left">
                          <p className="font-sans text-[12px] font-semibold text-foreground">{doc.name}</p>
                          <p className="font-sans text-[10px] text-muted-foreground">{doc.specialty}</p>
                        </div>
                        {doc.id === value && (
                          <PiCheck className="ml-auto size-3.5 shrink-0 text-accent" aria-hidden />
                        )}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Doctor filter dropdown (multi-select) ────────────────────────────────────

function DoctorFilterDropdown({
  selected,
  onChange,
}: {
  selected: Set<string>;
  onChange: (ids: Set<string>) => void;
}) {
  const [open,   setOpen]   = useState(false);
  const [query,  setQuery]  = useState("");
  const [coords, setCoords] = useState<{ top: number; right: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef    = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  // Track trigger position for portal placement
  useEffect(() => {
    if (!open) return;
    function place() {
      const r = triggerRef.current?.getBoundingClientRect();
      if (!r) return;
      setCoords({ top: r.bottom + 6, right: window.innerWidth - r.right });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  // Close on outside click (checks trigger AND menu since menu is portalled)
  useEffect(() => {
    if (!open) return;
    function onOut(e: MouseEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) return;
      setOpen(false);
      setQuery("");
    }
    document.addEventListener("mousedown", onOut);
    return () => document.removeEventListener("mousedown", onOut);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setOpen(false); setQuery(""); }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    return q ? DOCTORS.filter(d =>
      d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q)
    ) : DOCTORS;
  }, [query]);

  function toggle(id: string) {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    onChange(next);
  }

  const selList = DOCTORS.filter(d => selected.has(d.id));

  return (
    <>
      {/* Trigger */}
      <button
        ref={triggerRef}
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex h-[30px] items-center gap-2 rounded-full border border-border/50 bg-card px-3 font-sans text-[11px] font-semibold transition-colors hover:bg-muted"
        style={selected.size > 0 ? { borderColor: "var(--foreground)", color: "var(--foreground)" } : { color: "var(--muted-foreground)" }}
      >
        <PiUserCircle className="size-3.5 shrink-0" aria-hidden />
        {selected.size === 0 ? (
          "All Doctors"
        ) : (
          <span className="flex items-center gap-1">
            {selList.slice(0, 2).map(d => (
              <DoctorAvatar key={d.id} doctor={d} size={16} />
            ))}
            <span>{selected.size === 1 ? selList[0].name.replace("Dr. ", "") : `${selected.size} doctors`}</span>
          </span>
        )}
        <PiCaretDown className={`size-3 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {/* Dropdown (portalled so it escapes the filter bar's overflow-hidden) */}
      {mounted && createPortal(
        <AnimatePresence>
          {open && coords && (
            <motion.div
              ref={menuRef}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
              className="fixed z-[300] w-[280px] overflow-hidden rounded-xl border border-border/60 bg-card shadow-xl"
              style={{ top: coords.top, right: coords.right }}
            >
              {/* Search */}
              <div className="flex items-center gap-2 border-b border-border/40 px-3 py-2">
                <PiMagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search doctors…"
                  autoFocus
                  className="flex-1 bg-transparent font-sans text-[12px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
                />
              </div>

              {/* List */}
              <div className="max-h-[320px] overflow-y-auto">
                {results.length === 0 ? (
                  <p className="px-4 py-3 font-sans text-[11px] text-muted-foreground">No results</p>
                ) : (
                  Array.from(new Set(results.map(d => d.specialty))).map(spec => (
                    <div key={spec}>
                      <p className="sticky top-0 bg-card px-3 py-1.5 font-sans text-[8.5px] font-bold uppercase tracking-[0.18em] text-foreground/30">
                        {spec}
                      </p>
                      {results.filter(d => d.specialty === spec).map(doc => {
                        const checked = selected.has(doc.id);
                        return (
                          <button
                            key={doc.id}
                            onMouseDown={e => { e.preventDefault(); toggle(doc.id); }}
                            className="flex w-full items-center gap-2.5 px-3 py-2 transition-colors hover:bg-muted"
                            style={{ borderRadius: 0 }}
                          >
                            <DoctorAvatar doctor={doc} size={26} />
                            <div className="min-w-0 flex-1 text-left">
                              <p className="truncate font-sans text-[11.5px] font-semibold text-foreground">{doc.name}</p>
                            </div>
                            {/* Checkbox */}
                            <span
                              className="flex h-4 w-4 shrink-0 items-center justify-center"
                              style={{
                                background: checked ? "var(--foreground)" : "transparent",
                                border: checked ? "none" : "1.5px solid var(--border)",
                                borderRadius: "4px",
                              }}
                            >
                              {checked && <PiCheck className="size-2.5 text-background" aria-hidden />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              {selected.size > 0 && (
                <div className="border-t border-border/40 px-3 py-2">
                  <button
                    onMouseDown={e => { e.preventDefault(); onChange(new Set()); }}
                    className="font-sans text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Clear {selected.size} selection{selected.size > 1 ? "s" : ""}
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

// ─── Event chip (month view — Outlook pill style) ────────────────────────────

function EventChip({ event, onEdit }: { event: CalEvent; onEdit: (e: CalEvent) => void }) {
  const c = EC[event.type];
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Edit ${event.title}`}
      onClick={ev => { ev.stopPropagation(); onEdit(event); }}
      onKeyDown={ev => ev.key === "Enter" && onEdit(event)}
      className="flex h-[18px] cursor-pointer items-center overflow-hidden transition-opacity hover:opacity-75"
      style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: "4px" }}
    >
      {/* Stripe */}
      <span className="h-full w-1.5 shrink-0" style={{ background: c.accent }} />
      {/* Title */}
      <span className="truncate px-1.5 font-sans text-[10px] font-semibold leading-none" style={{ color: c.accent }}>
        {event.title}
      </span>
    </div>
  );
}

// ─── Event block (day / week view — Outlook card style) ──────────────────────

function EventBlock({ event, overlay = false, onEdit }: { event: CalEvent; overlay?: boolean; onEdit?: (e: CalEvent) => void }) {
  const c      = EC[event.type];
  const d      = dur(event);
  const xs     = d < 40;
  const doctor = event.doctorId ? DOCTORS.find(dr => dr.id === event.doctorId) : null;

  return (
    <div
      role={onEdit ? "button" : undefined}
      tabIndex={onEdit ? 0 : undefined}
      aria-label={onEdit ? `Edit ${event.title}` : undefined}
      onClick={onEdit ? ev => { ev.stopPropagation(); onEdit(event); } : undefined}
      onKeyDown={onEdit ? ev => ev.key === "Enter" && onEdit(event) : undefined}
      className={`flex h-full overflow-hidden ${onEdit ? "cursor-pointer" : ""}`}
      style={{
        background: c.bg,
        border: `1px solid ${c.border}`,
        borderRadius: "6px",
        ...(overlay ? { transform: "rotate(1.5deg) scale(1.03)", boxShadow: `0 20px 60px oklch(0 0 0 / 0.25)` } : {}),
        transition: onEdit ? "opacity 0.15s" : undefined,
      }}
      onMouseEnter={onEdit ? ev => { (ev.currentTarget as HTMLDivElement).style.opacity = "0.78"; } : undefined}
      onMouseLeave={onEdit ? ev => { (ev.currentTarget as HTMLDivElement).style.opacity = "1"; } : undefined}
    >
      {/* Thick left stripe */}
      <div className="w-[5px] shrink-0" style={{ background: c.accent }} />

      {/* Content */}
      <div className={`flex min-w-0 flex-col justify-center px-2 ${xs ? "py-0.5" : "py-1.5"}`}>
        <p
          className="truncate font-sans font-bold leading-snug"
          style={{ color: c.accent, fontSize: xs ? "10px" : "11.5px" }}
        >
          {event.title}
        </p>
        {!xs && (
          <p className="mt-[3px] font-mono text-[9px] font-medium" style={{ color: c.accent, opacity: 0.55 }}>
            {fmtT(event.startHour, event.startMin)} – {fmtT(event.endHour, event.endMin)}
          </p>
        )}
        {!xs && doctor && (
          <div className="mt-1.5 flex items-center gap-1.5">
            <DoctorAvatar doctor={doctor} size={14} />
            <span className="truncate font-sans text-[9px] font-medium" style={{ color: c.accent, opacity: 0.60 }}>
              {doctor.name}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Draggable event ─────────────────────────────────────────────────────────

function DraggableEvent({ event, col, total, onEdit }: { event: CalEvent; col: number; total: number; onEdit: (e: CalEvent) => void }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: event.id });
  const GAP = 3;
  const widthPct = 100 / total;
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={isDragging ? "opacity-20" : ""}
      style={{
        position: "absolute",
        top: eTop(event),
        height: eHeight(event),
        left:  `calc(${col * widthPct}% + ${GAP}px)`,
        width: `calc(${widthPct}% - ${GAP * 2}px)`,
        zIndex: isDragging ? 50 : 1,
        cursor: "grab",
      }}
    >
      <EventBlock event={event} onEdit={onEdit} />
    </div>
  );
}

// ─── Droppable time slot ──────────────────────────────────────────────────────

function DropSlot({ id, top }: { id: string; top: number }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`absolute left-0 right-0 rounded transition-colors ${isOver ? "bg-accent/15" : ""}`}
      style={{ top, height: ROW_H / 2 }}
    />
  );
}

// ─── Droppable day cell (month view) ─────────────────────────────────────────

function DropDayCell({
  dateStr, day, events, inMonth, onDayClick, onEdit,
}: {
  dateStr: string; day: Date; events: CalEvent[];
  inMonth: boolean; onDayClick: (d: Date) => void;
  onEdit: (e: CalEvent) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `day_${dateStr}` });
  const today = isToday(day);
  const visible = events.slice(0, 3);
  const more = events.length - visible.length;

  return (
    <div
      ref={setNodeRef}
      onClick={() => onDayClick(day)}
      className={`min-h-[90px] cursor-pointer border-b border-r border-border/30 p-1.5 transition-colors
        ${isOver ? "bg-accent/10" : inMonth ? "hover:bg-muted/30" : "bg-muted/10"}`}
    >
      <div
        className={`mb-1 flex h-6 w-6 items-center justify-center rounded-full font-mono text-[12px] font-bold leading-none
          ${today ? "text-accent-foreground" : inMonth ? "text-foreground" : "text-muted-foreground/30"}`}
        style={today ? { background: "var(--accent)" } : {}}
      >
        {format(day, "d")}
      </div>
      <div className="space-y-0.5">
        {visible.map(e => <EventChip key={e.id} event={e} onEdit={onEdit} />)}
        {more > 0 && <p className="px-1 font-sans text-[10px] text-muted-foreground">+{more} more</p>}
      </div>
    </div>
  );
}

// ─── Time labels column ───────────────────────────────────────────────────────

function TimeLabels() {
  return (
    <div className="relative w-14 shrink-0 select-none" style={{ height: 24 * ROW_H }}>
      {HOURS.map(h => (
        <div
          key={h}
          className="absolute right-2 font-mono text-[9px] leading-none text-muted-foreground"
          style={{ top: h * ROW_H - 5 }}
        >
          {h === 0 ? "" : h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`}
        </div>
      ))}
    </div>
  );
}

// ─── Current time indicator ───────────────────────────────────────────────────

function NowLine({ dateStr }: { dateStr: string }) {
  const todayStr = "2026-05-21"; // mock "now"
  if (dateStr !== todayStr) return null;
  const mockHour = 10, mockMin = 30;
  const top = (mockHour + mockMin / 60) * ROW_H;
  return (
    <div className="pointer-events-none absolute left-0 right-0 z-20 flex items-center" style={{ top }}>
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: "var(--accent)" }} />
      <div className="flex-1 border-t-2" style={{ borderColor: "var(--accent)" }} />
    </div>
  );
}

// ─── Day column ───────────────────────────────────────────────────────────────

function DayColumn({ dateStr, events, onEdit }: { dateStr: string; events: CalEvent[]; onEdit: (e: CalEvent) => void }) {
  const dayEvents = useMemo(() => events.filter(e => e.date === dateStr), [events, dateStr]);
  const layout    = useMemo(() => computeLayout(dayEvents), [dayEvents]);

  return (
    <div className="relative min-w-0 flex-1 border-l border-border/30" style={{ height: 24 * ROW_H }}>
      {HOURS.map(h => (
        <div key={h} className="absolute left-0 right-0 border-t border-border/40" style={{ top: h * ROW_H }} />
      ))}
      {HOURS.map(h => (
        <div key={`hl${h}`} className="absolute left-0 right-0 border-t border-dashed border-border/20" style={{ top: h * ROW_H + ROW_H / 2 }} />
      ))}
      {Array.from({ length: 48 }, (_, i) => (
        <DropSlot
          key={i}
          id={`slot_${dateStr}_${Math.floor(i / 2)}_${(i % 2) * 30}`}
          top={i * (ROW_H / 2)}
        />
      ))}
      <NowLine dateStr={dateStr} />
      {dayEvents.map(e => {
        const { col, total } = layout.get(e.id) ?? { col: 0, total: 1 };
        return <DraggableEvent key={e.id} event={e} col={col} total={total} onEdit={onEdit} />;
      })}
    </div>
  );
}

// ─── Scroll wrapper (shared) ──────────────────────────────────────────────────

function ScrollGrid({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = 8 * ROW_H - 20; }, []);
  return (
    <div ref={ref} className="flex flex-1 overflow-y-auto">
      {children}
    </div>
  );
}

// ─── Day view ─────────────────────────────────────────────────────────────────

function DayView({ date, events, onEdit }: { date: Date; events: CalEvent[]; onEdit: (e: CalEvent) => void }) {
  const dateStr = format(date, "yyyy-MM-dd");
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center border-b border-border/30 py-2.5 pl-14">
        <div className="flex-1 text-center">
          <p className="font-sans text-[9px] uppercase tracking-[0.15em] text-muted-foreground">{format(date, "EEEE")}</p>
          <div
            className={`mx-auto mt-0.5 flex h-8 w-8 items-center justify-center rounded-full font-mono text-[18px] font-black leading-none ${isToday(date) ? "text-accent-foreground" : "text-foreground"}`}
            style={isToday(date) ? { background: "var(--accent)" } : {}}
          >
            {format(date, "d")}
          </div>
        </div>
      </div>
      <ScrollGrid>
        <TimeLabels />
        <DayColumn dateStr={dateStr} events={events} onEdit={onEdit} />
      </ScrollGrid>
    </div>
  );
}

// ─── Week view ────────────────────────────────────────────────────────────────

function WeekView({ date, events, onEdit }: { date: Date; events: CalEvent[]; onEdit: (e: CalEvent) => void }) {
  const ws = startOfWeek(date, { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 border-b border-border/30">
        <div className="w-14 shrink-0" />
        {days.map(day => (
          <div key={day.toISOString()} className="flex-1 border-l border-border/30 py-2 text-center">
            <p className="font-sans text-[9px] uppercase tracking-[0.15em] text-muted-foreground">{format(day, "EEE")}</p>
            <div
              className={`mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full font-mono text-[14px] font-bold leading-none ${isToday(day) ? "text-accent-foreground" : "text-foreground"}`}
              style={isToday(day) ? { background: "var(--accent)" } : {}}
            >
              {format(day, "d")}
            </div>
          </div>
        ))}
      </div>
      <ScrollGrid>
        <TimeLabels />
        {days.map(day => (
          <DayColumn key={format(day, "yyyy-MM-dd")} dateStr={format(day, "yyyy-MM-dd")} events={events} onEdit={onEdit} />
        ))}
      </ScrollGrid>
    </div>
  );
}

// ─── Month view ───────────────────────────────────────────────────────────────

function MonthView({ date, events, onDayClick, onEdit }: { date: Date; events: CalEvent[]; onDayClick: (d: Date) => void; onEdit: (e: CalEvent) => void }) {
  const monthStart = startOfMonth(date);
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 1 }),
    end:   endOfWeek(endOfMonth(date), { weekStartsOn: 1 }),
  });

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="grid shrink-0 grid-cols-7 border-b border-border/30">
        {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d => (
          <div key={d} className="py-2 text-center font-sans text-[9px] uppercase tracking-[0.15em] text-muted-foreground">{d}</div>
        ))}
      </div>
      <div className="grid flex-1 grid-cols-7 overflow-y-auto">
        {days.map(day => {
          const ds = format(day, "yyyy-MM-dd");
          const dayEvts = events.filter(e => e.date === ds).sort((a, b) => a.startHour - b.startHour);
          return (
            <DropDayCell
              key={ds}
              dateStr={ds}
              day={day}
              events={dayEvts}
              inMonth={isSameMonth(day, date)}
              onDayClick={onDayClick}
              onEdit={onEdit}
            />
          );
        })}
      </div>
    </div>
  );
}

// ─── Event Modal (add + edit + delete) ───────────────────────────────────────

function EventModal({ seed, onClose, onSave, onDelete }: {
  seed?: CalEvent | null;
  onClose:  () => void;
  onSave:   (e: CalEvent) => void;
  onDelete: (id: string) => void;
}) {
  const isEdit = !!seed;

  const [title,     setTitle]     = useState(seed?.title      ?? "");
  const [type,      setType]      = useState<EventType>(seed?.type ?? "opd");
  const [date,      setDate]      = useState(seed?.date        ?? "2026-05-21");
  const [startHour, setStartHour] = useState(seed?.startHour  ?? 9);
  const [startMin,  setStartMin]  = useState(seed?.startMin   ?? 0);
  const [endHour,   setEndHour]   = useState(seed?.endHour    ?? 10);
  const [endMin,    setEndMin]    = useState(seed?.endMin      ?? 0);
  const [doctorId,  setDoctorId]  = useState(seed?.doctorId   ?? "");
  const [confirm,   setConfirm]   = useState(false);

  const inputCls = "w-full rounded-xl border border-border/60 bg-background px-3 py-2 font-mono text-[13px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-accent/40";
  const labelCls = "mb-1.5 block font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45";

  function handleSave() {
    if (!title.trim()) return;
    onSave({ id: seed?.id ?? `e${Date.now()}`, title, type, date, startHour, startMin, endHour, endMin, doctorId: doctorId || undefined });
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-background/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 8, opacity: 0 }}
        animate={{ scale: 1,    y: 0, opacity: 1 }}
        exit={{ scale: 0.95,    y: 8, opacity: 0 }}
        transition={POP_SPRING}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-border/60 bg-card p-6 shadow-xl"
      >
        {/* Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
              {isEdit ? "Edit" : "New"} Event
            </p>
            <h2 className="mt-0.5 font-display text-[20px] font-black leading-none tracking-[-0.03em] text-foreground">
              {isEdit ? title || "Untitled" : "Schedule"}
            </h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
            <PiX className="size-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className={labelCls}>Title</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Morning OPD — General Medicine"
              autoFocus
              className={inputCls}
            />
          </div>

          {/* Type pills */}
          <div>
            <label className={labelCls}>Event Type</label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(EC) as [EventType, (typeof EC)[EventType]][]).map(([t, c]) => {
                const sel = type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-sans text-[11px] font-semibold transition-all"
                    style={sel
                      ? { background: c.bg, borderColor: c.border, color: c.accent }
                      : { borderColor: "var(--border)", color: "var(--muted-foreground)" }
                    }
                  >
                    <c.Icon className="size-3" style={{ color: sel ? c.accent : undefined }} aria-hidden />
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Doctor */}
          <div>
            <label className={labelCls}>Assigned Doctor</label>
            <DoctorPicker value={doctorId} onChange={setDoctorId} />
          </div>

          {/* Date — styled wrapper with icon */}
          <div>
            <label className={labelCls}>Date</label>
            <div className="relative flex items-center">
              <PiCalendarBlank className="pointer-events-none absolute left-3 size-4 text-muted-foreground" aria-hidden />
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full rounded-xl border border-border/60 bg-background py-2 pl-9 pr-3 font-mono text-[13px] text-foreground focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>
          </div>

          {/* Time — segmented HH / MM inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Start time</label>
              <div className="flex items-center gap-0.5 rounded-xl border border-border/60 bg-background px-3 py-2 focus-within:ring-2 focus-within:ring-accent/40">
                <input
                  type="number" min={0} max={23} value={startHour}
                  onChange={e => setStartHour(+e.target.value)}
                  className="w-8 bg-transparent text-center font-mono text-[13px] text-foreground focus:outline-none"
                  aria-label="Start hour"
                />
                <span className="font-mono text-[13px] text-muted-foreground">:</span>
                <input
                  type="number" min={0} max={59} value={String(startMin).padStart(2,"0")}
                  onChange={e => setStartMin(+e.target.value)}
                  className="w-8 bg-transparent text-center font-mono text-[13px] text-foreground focus:outline-none"
                  aria-label="Start minute"
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>End time</label>
              <div className="flex items-center gap-0.5 rounded-xl border border-border/60 bg-background px-3 py-2 focus-within:ring-2 focus-within:ring-accent/40">
                <input
                  type="number" min={0} max={23} value={endHour}
                  onChange={e => setEndHour(+e.target.value)}
                  className="w-8 bg-transparent text-center font-mono text-[13px] text-foreground focus:outline-none"
                  aria-label="End hour"
                />
                <span className="font-mono text-[13px] text-muted-foreground">:</span>
                <input
                  type="number" min={0} max={59} value={String(endMin).padStart(2,"0")}
                  onChange={e => setEndMin(+e.target.value)}
                  className="w-8 bg-transparent text-center font-mono text-[13px] text-foreground focus:outline-none"
                  aria-label="End minute"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center gap-2">
          {/* Delete — only in edit mode */}
          {isEdit && (
            confirm ? (
              <>
                <span className="mr-auto font-sans text-[11px] text-muted-foreground">Delete this event?</span>
                <button
                  onClick={() => { onDelete(seed!.id); }}
                  className="rounded-full bg-destructive px-4 py-2 font-sans text-[12px] font-semibold text-destructive-foreground transition-opacity hover:opacity-80"
                >Confirm</button>
                <button
                  onClick={() => setConfirm(false)}
                  className="rounded-full border border-border/50 px-4 py-2 font-sans text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-muted"
                >Cancel</button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setConfirm(true)}
                  className="mr-auto rounded-full border border-border/40 px-3.5 py-2 font-sans text-[12px] font-semibold text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive"
                >Delete</button>
                <button onClick={onClose} className="rounded-full border border-border/50 px-4 py-2 font-sans text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-muted">Cancel</button>
                <button
                  onClick={handleSave}
                  disabled={!title.trim()}
                  className="rounded-full px-4 py-2 font-sans text-[12px] font-semibold text-accent-foreground transition-opacity hover:opacity-80 disabled:opacity-40"
                  style={{ background: "var(--accent)" }}
                >Save Changes</button>
              </>
            )
          )}

          {/* Add mode footer */}
          {!isEdit && (
            <>
              <div className="flex-1" />
              <button onClick={onClose} className="rounded-full border border-border/50 px-4 py-2 font-sans text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-muted">Cancel</button>
              <button
                onClick={handleSave}
                disabled={!title.trim()}
                className="rounded-full px-4 py-2 font-sans text-[12px] font-semibold text-accent-foreground transition-opacity hover:opacity-80 disabled:opacity-40"
                style={{ background: "var(--accent)" }}
              >Add Event</button>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const VIEWS: ViewMode[] = ["month", "week", "day"];

export default function CalendarPage() {
  const [view,          setView]          = useState<ViewMode>("week");
  const [date,          setDate]          = useState(new Date("2026-05-21"));
  const [events,        setEvents]        = useState<CalEvent[]>(MOCK);
  const [activeId,      setActiveId]      = useState<string | null>(null);
  const [filterTypes,   setFilterTypes]   = useState<Set<EventType>>(new Set());
  const [filterDoctors, setFilterDoctors] = useState<Set<string>>(new Set());
  const [direction,     setDirection]     = useState(1);
  const [showModal,     setShowModal]     = useState(false);
  const [editingEvent,  setEditingEvent]  = useState<CalEvent | null>(null);

  const anyFilter = filterTypes.size > 0 || filterDoctors.size > 0;

  function clearAllFilters() { setFilterTypes(new Set()); setFilterDoctors(new Set()); }
  function toggleType(t: EventType) {
    setFilterTypes(prev => {
      const next = new Set(prev);
      next.has(t) ? next.delete(t) : next.add(t);
      return next;
    });
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  function navigate(dir: 1 | -1) {
    setDirection(dir);
    setDate(prev =>
      view === "day"   ? (dir === 1 ? addDays(prev, 1)   : subDays(prev, 1))   :
      view === "week"  ? (dir === 1 ? addWeeks(prev, 1)  : subWeeks(prev, 1))  :
                          (dir === 1 ? addMonths(prev, 1) : subMonths(prev, 1))
    );
  }

  const dateLabel = useMemo(() => {
    if (view === "day")   return format(date, "EEEE, MMMM d yyyy");
    if (view === "week") {
      const ws = startOfWeek(date, { weekStartsOn: 1 });
      const we = endOfWeek(date, { weekStartsOn: 1 });
      return `${format(ws, "MMM d")} – ${format(we, "MMM d, yyyy")}`;
    }
    return format(date, "MMMM yyyy");
  }, [view, date]);

  const filtered = useMemo(() => {
    let evs = events;
    if (filterTypes.size > 0)   evs = evs.filter(e => filterTypes.has(e.type));
    if (filterDoctors.size > 0) evs = evs.filter(e => !!e.doctorId && filterDoctors.has(e.doctorId));
    return evs;
  }, [events, filterTypes, filterDoctors]);

  const counts = useMemo(() => {
    const c = { opd: 0, surgery: 0, meeting: 0, oncall: 0 };
    events.forEach(e => { c[e.type]++; });
    return c;
  }, [events]);

  const todayStr    = "2026-05-21";
  const todayEvents = events.filter(e => e.date === todayStr).sort((a, b) => a.startHour * 60 + a.startMin - (b.startHour * 60 + b.startMin));
  const activeEvent = activeId ? events.find(e => e.id === activeId) : null;
  const viewKey     = `${view}-${format(date, "yyyy-MM-dd")}`;

  function handleEdit(event: CalEvent) { setEditingEvent(event); }

  function handleSave(updated: CalEvent) {
    setEvents(prev =>
      prev.some(e => e.id === updated.id)
        ? prev.map(e => e.id === updated.id ? updated : e)
        : [...prev, updated],
    );
    setEditingEvent(null);
    setShowModal(false);
  }

  function handleDelete(id: string) {
    setEvents(prev => prev.filter(e => e.id !== id));
    setEditingEvent(null);
  }

  function handleDragStart(ev: DragStartEvent) { setActiveId(ev.active.id as string); }

  function handleDragEnd(ev: DragEndEvent) {
    setActiveId(null);
    const { active, over } = ev;
    if (!over) return;
    const eid = active.id as string;
    const oid = over.id as string;
    const src = events.find(e => e.id === eid);
    if (!src) return;
    const d = dur(src);

    if (oid.startsWith("slot_")) {
      const [, ds, hStr, mStr] = oid.split("_");
      const sh = parseInt(hStr), sm = parseInt(mStr);
      const totalEnd = sh * 60 + sm + d;
      setEvents(prev => prev.map(e => e.id === eid
        ? { ...e, date: ds, startHour: sh, startMin: sm, endHour: Math.min(Math.floor(totalEnd / 60), 23), endMin: totalEnd % 60 }
        : e));
    } else if (oid.startsWith("day_")) {
      setEvents(prev => prev.map(e => e.id === eid ? { ...e, date: oid.slice(4) } : e));
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-hidden px-6 py-5">

      {/* ── Header ── */}
      <div className="flex shrink-0 items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Home › Calendar
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            My Calendar
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            Your personal schedule — appointments, surgeries, meetings and on-call duties.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          aria-label="Add event"
          className="mt-1 flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[12px] font-semibold text-accent-foreground transition-opacity hover:opacity-80"
          style={{ background: "var(--accent)" }}
        >
          <PiPlus className="size-3.5" aria-hidden />
          Add Event
        </button>
      </div>

      {/* ── Controls row ── */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          onClick={() => setDate(new Date("2026-05-21"))}
          className="rounded-full border border-border/50 bg-card px-3.5 py-1.5 font-sans text-[12px] font-semibold text-foreground transition-colors hover:bg-muted"
        >Today</button>

        <div className="flex">
          <button onClick={() => navigate(-1)} aria-label="Previous" className="flex h-7 w-7 items-center justify-center rounded-l-full border border-border/50 bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
            <PiCaretLeft className="size-3.5" />
          </button>
          <button onClick={() => navigate(1)}  aria-label="Next"     className="flex h-7 w-7 items-center justify-center rounded-r-full border-t border-b border-r border-border/50 bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
            <PiCaretRight className="size-3.5" />
          </button>
        </div>

        <span className="font-sans text-[13px] font-semibold text-foreground">{dateLabel}</span>

        <div className="flex-1" />

        {/* View toggle */}
        <div className="flex items-center gap-0.5 rounded-full border border-border/50 bg-card p-0.5">
          {VIEWS.map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={`rounded-full px-3 py-1 font-sans text-[11px] font-semibold capitalize transition-colors
                ${view === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
            >{v}</button>
          ))}
        </div>
      </div>

      {/* ── Filter bar ── */}
      <div className="flex shrink-0 items-stretch gap-0 overflow-hidden rounded-xl border border-border/50 bg-card">

        {/* Section: Appointment type */}
        <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/35 shrink-0">
            Type
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(Object.entries(EC) as [EventType, (typeof EC)[EventType]][]).map(([t, c]) => {
              const on = filterTypes.has(t);
              return (
                <button
                  key={t}
                  onClick={() => toggleType(t)}
                  aria-pressed={on}
                  className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-sans text-[11px] font-semibold transition-all"
                  style={on
                    ? { background: c.bg, borderColor: c.border, color: c.accent }
                    : { borderColor: "var(--border)", color: "var(--muted-foreground)" }
                  }
                >
                  <c.Icon className="size-3" style={{ color: on ? c.accent : undefined }} aria-hidden />
                  {c.label}
                  <span
                    className="ml-0.5 flex h-[14px] min-w-[14px] items-center justify-center rounded-full px-0.5 font-mono text-[8.5px] font-bold"
                    style={on
                      ? { background: c.accent, color: "var(--background)" }
                      : { background: "var(--muted)", color: "var(--muted-foreground)" }
                    }
                  >{counts[t]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Divider */}
        <div className="w-px shrink-0 bg-border/50" />

        {/* Section: Doctor */}
        <div className="flex items-center gap-3 px-4 py-2.5">
          <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/35 shrink-0">
            Doctor
          </p>
          <DoctorFilterDropdown selected={filterDoctors} onChange={setFilterDoctors} />
        </div>

        {/* Clear all — only when filters active */}
        {anyFilter && (
          <>
            <div className="w-px shrink-0 bg-border/50" />
            <div className="flex items-center px-3">
              <button
                onClick={clearAllFilters}
                className="flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <PiX className="size-3" aria-hidden />
                Clear
              </button>
            </div>
          </>
        )}
      </div>

      {/* ── Today strip (day / week view only) ── */}
      {view !== "month" && todayEvents.length > 0 && (
        <div className="shrink-0 rounded-xl border border-border/50 bg-card p-3">
          <p className="mb-2 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/40">
            Today — {format(new Date("2026-05-21"), "EEEE, d MMMM")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {todayEvents.map(e => {
              const c = EC[e.type];
              return (
                <div
                  key={e.id}
                  className="flex items-center gap-2 rounded-lg px-3 py-1.5"
                  style={{ background: c.bg, border: `1px solid ${c.border}`, borderLeft: `3px solid ${c.accent}` }}
                >
                  <c.Icon className="size-3 shrink-0" style={{ color: c.accent, opacity: 0.8 }} aria-hidden />
                  <span className="font-mono text-[9px] font-semibold" style={{ color: c.accent, opacity: 0.6 }}>
                    {fmtT(e.startHour, e.startMin)}
                  </span>
                  <span className="font-sans text-[11px] font-semibold" style={{ color: c.accent }}>
                    {e.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Calendar grid ── */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex min-h-0 flex-1 overflow-hidden rounded-xl border border-border/50 bg-card">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={viewKey}
              custom={direction}
              variants={{
                enter:  (d: number) => ({ x: d * 32, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit:   (d: number) => ({ x: d * -32, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.16, ease: "easeInOut" }}
              className="flex flex-1 flex-col overflow-hidden"
            >
              {view === "month" && <MonthView date={date} events={filtered} onDayClick={d => { setDate(d); setView("day"); }} onEdit={handleEdit} />}
              {view === "week"  && <WeekView  date={date} events={filtered} onEdit={handleEdit} />}
              {view === "day"   && <DayView   date={date} events={filtered} onEdit={handleEdit} />}
            </motion.div>
          </AnimatePresence>
        </div>

        <DragOverlay dropAnimation={null}>
          {activeEvent && (
            <div style={{ width: 200, height: eHeight(activeEvent), position: "relative" }}>
              <EventBlock event={activeEvent} overlay />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* ── Event Modal (add + edit) ── */}
      <AnimatePresence>
        {(showModal || editingEvent) && (
          <EventModal
            seed={editingEvent}
            onClose={() => { setShowModal(false); setEditingEvent(null); }}
            onSave={handleSave}
            onDelete={handleDelete}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
