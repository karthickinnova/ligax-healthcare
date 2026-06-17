"use client";
import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  PiArrowUp,
  PiArrowDown,
  PiSquaresFour,
  PiUsers,
  PiClipboardText,
  PiFlask,
  PiCurrencyDollar,
} from "react-icons/pi";
import { AIButton } from "@/components/ui/ai-button";
import { SPRING_HOVER } from "@/lib/motion";

// ─── Static data ─────────────────────────────────────────────────────────────

const ADMISSION_DATA = [
  { month: "May '25", admissions: 218, revenue: 3.2 },
  { month: "Jun '25", admissions: 231, revenue: 3.5 },
  { month: "Jul '25", admissions: 244, revenue: 3.6 },
  { month: "Aug '25", admissions: 238, revenue: 3.4 },
  { month: "Sep '25", admissions: 252, revenue: 3.7 },
  { month: "Oct '25", admissions: 261, revenue: 3.9 },
  { month: "Nov '25", admissions: 233, revenue: 3.3 },
  { month: "Dec '25", admissions: 219, revenue: 3.1 },
  { month: "Jan '26", admissions: 247, revenue: 3.8 },
  { month: "Feb '26", admissions: 255, revenue: 4.0 },
  { month: "Mar '26", admissions: 263, revenue: 4.1 },
  { month: "Apr '26", admissions: 247, revenue: 4.2 },
];

const DEPARTMENT_DATA = [
  { name: "General Medicine", value: 428 },
  { name: "Cardiology",       value: 312 },
  { name: "Orthopedics",      value: 183 },
  { name: "Pediatrics",       value: 142 },
  { name: "Gynecology",       value: 88  },
  { name: "Others",           value: 113 },
];

// Sparkline series per metric card (last 7 data points)
const SPARK = {
  patients:  [230, 238, 241, 235, 244, 243, 247],
  opd:       [91,  88,  85,  89,  82,  86,  84],
  orders:    [110, 118, 122, 115, 128, 131, 134],
  emr:       [1190,1210,1230,1244,1258,1272,1284],
  los:       [4.6, 4.5, 4.4, 4.5, 4.3, 4.2, 4.2],
  revenue:   [3.5, 3.6, 3.8, 3.7, 3.9, 4.1, 4.2],
};

// ─── Compact KPI card ────────────────────────────────────────────────────────

interface KpiCardProps {
  eyebrow:  string;
  value:    string;
  unit?:    string;
  delta:    string;
  positive: boolean;
  href:     string;
  viewLabel: string;
  accent?:  boolean; // highlight the number in accent (e.g. critical alerts)
}

function KpiCard({ eyebrow, value, unit, delta, positive, href, viewLabel, accent }: KpiCardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/50 bg-card p-4">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
        {eyebrow}
      </p>

      <div className="flex items-baseline gap-1.5">
        <span
          className="font-mono text-[30px] font-black leading-none tracking-[-0.03em]"
          style={{ color: accent ? "var(--accent)" : "var(--foreground)" }}
        >
          {value}
        </span>
        {unit && (
          <span className="font-sans text-[11px] font-semibold text-muted-foreground">{unit}</span>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <TrendBadge delta={delta} positive={positive} />
          <span className="font-sans text-[10px] text-muted-foreground">vs yesterday</span>
        </div>
      </div>

      <a
        href={href}
        className="mt-auto font-sans text-[10px] font-semibold transition-opacity hover:opacity-70"
        style={{ color: "var(--accent)" }}
      >
        {viewLabel} →
      </a>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function TrendBadge({ delta, positive }: { delta: string; positive: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-bold ${
        positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
      }`}
    >
      {positive ? <PiArrowUp className="size-2.5" /> : <PiArrowDown className="size-2.5" />}
      {delta}
    </span>
  );
}

function MiniSparkline({ data, accent = false }: { data: number[]; accent?: boolean }) {
  const series = data.map((v, i) => ({ i, v }));
  return (
    <ResponsiveContainer width="100%" height={36}>
      <AreaChart data={series} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={accent ? "sparkAccent" : "sparkDefault"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor={accent ? "var(--accent)" : "var(--foreground)"} stopOpacity={0.15} />
            <stop offset="95%" stopColor={accent ? "var(--accent)" : "var(--foreground)"} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area
          type="monotone"
          dataKey="v"
          stroke={accent ? "var(--accent)" : "var(--foreground)"}
          strokeWidth={1.5}
          strokeOpacity={accent ? 0.9 : 0.25}
          fill={`url(#${accent ? "sparkAccent" : "sparkDefault"})`}
          dot={false}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function ProgressBar({ value, max = 100 }: { value: number; max?: number }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className="h-[3px] w-full rounded-full bg-border/60">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${pct}%`, background: "var(--accent)" }}
      />
    </div>
  );
}

interface MetricRow { label: string; value: string }

interface MetricCardProps {
  eyebrow:   string;
  value:     string;
  delta:     string;
  positive:  boolean;
  subtitle:  string;
  progress?: number;
  rows:      MetricRow[];
  spark:     number[];
  accentSpark?: boolean;
}

function MetricCard({
  eyebrow, value, delta, positive, subtitle,
  progress, rows, spark, accentSpark = false,
}: MetricCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-border/50 bg-card p-4">
      {/* Top */}
      <div>
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/45">
          {eyebrow}
        </p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-mono text-[28px] font-black leading-none tracking-[-0.03em] text-foreground">
            {value}
          </span>
          <TrendBadge delta={delta} positive={positive} />
        </div>
        <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">{subtitle}</p>
      </div>

      {/* Sparkline */}
      <div className="my-2 -mx-1">
        <MiniSparkline data={spark} accent={accentSpark} />
      </div>

      {/* Progress bar (optional) */}
      {progress !== undefined && (
        <div className="mb-3 space-y-1">
          <div className="flex justify-between">
            <span className="font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/40">
              Progress
            </span>
            <span className="font-mono text-[10px] font-bold text-foreground/60">{progress}%</span>
          </div>
          <ProgressBar value={progress} />
        </div>
      )}

      {/* Breakdown rows */}
      <div className="space-y-1 border-t border-border/40 pt-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between">
            <span className="font-sans text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              {r.label}
            </span>
            <span className="font-mono text-[11px] font-bold text-foreground">{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Custom chart tooltip ─────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: {
  active?: boolean; payload?: Array<{ value: number }>; label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border/60 bg-card px-3 py-2 text-[11px]">
      <p className="font-sans font-semibold text-foreground">{label}</p>
      <p className="font-mono font-bold" style={{ color: "var(--accent)" }}>
        {payload[0].value}
      </p>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const TABS = [
  { label: "Overview",    Icon: PiSquaresFour    },
  { label: "Patients",    Icon: PiUsers          },
  { label: "Orders",      Icon: PiClipboardText  },
  { label: "Diagnostics", Icon: PiFlask          },
  { label: "Finance",     Icon: PiCurrencyDollar },
] as const;

const PERIODS = ["Today", "MTD", "YTD", "90 Days"] as const;
const CHART_TOGGLES = ["Admissions", "Revenue"] as const;

export default function DashboardPage() {
  const [tab,         setTab]         = useState("Overview");
  const [period,      setPeriod]      = useState<typeof PERIODS[number]>("MTD");
  const [chartToggle, setChartToggle] = useState<typeof CHART_TOGGLES[number]>("Admissions");

  // Hover pill state for the tab bar
  const tabBarRef = useRef<HTMLDivElement>(null);
  const [hoverPill, setHoverPill] = useState({ x: 0, width: 0, visible: false });

  const handleTabHover = (el: HTMLElement) => {
    const bar = tabBarRef.current;
    if (!bar) return;
    const barRect = el.getBoundingClientRect();
    const parentRect = bar.getBoundingClientRect();
    setHoverPill({ x: barRect.left - parentRect.left, width: barRect.width, visible: true });
  };

  const chartDataKey = chartToggle === "Admissions" ? "admissions" : "revenue";

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Home › Dashboard
          </p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">
            Overview
          </h1>
          <p className="mt-1 font-sans text-[12px] text-muted-foreground">
            Clinical operations summary for LigaX Healthcare
          </p>
        </div>

        <AIButton className="mt-1" />
      </div>

      {/* ── Tabs + Period toggle ── */}
      <div className="flex items-center justify-between gap-4">
        {/* Tabs — reference style: muted pill container, dark active pill, icon+label */}
        <div
          ref={tabBarRef}
          className="relative flex items-center gap-0.5 rounded-full bg-muted p-1"
          onMouseLeave={() => setHoverPill((p) => ({ ...p, visible: false }))}
        >
          {/* Hover pill — follows cursor */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute top-1 h-[calc(100%-8px)] rounded-full bg-background/70"
            animate={{ x: hoverPill.x, width: hoverPill.width, opacity: hoverPill.visible ? 1 : 0 }}
            transition={SPRING_HOVER}
          />

          {TABS.map(({ label, Icon }) => {
            const active = tab === label;
            return (
              <button
                key={label}
                onClick={() => setTab(label)}
                aria-pressed={active}
                onMouseEnter={(e) => handleTabHover(e.currentTarget)}
                className="relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-sans text-[12px] font-semibold transition-colors"
              >
                {/* Active filled pill — slides between tabs via layoutId */}
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.div
                      key="active-tab"
                      layoutId="active-tab-pill"
                      className="absolute inset-0 rounded-full"
                      style={{ background: "var(--accent)" }}
                      transition={SPRING_HOVER}
                    />
                  )}
                </AnimatePresence>

                <Icon
                  className="relative z-10 size-3.5 shrink-0"
                  style={{ color: active ? "var(--accent-foreground)" : "var(--muted-foreground)" }}
                  aria-hidden="true"
                />
                <span
                  className="relative z-10 whitespace-nowrap"
                  style={{ color: active ? "var(--accent-foreground)" : "var(--muted-foreground)" }}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Period */}
        <div className="flex items-center gap-0.5 rounded-full border border-border/50 bg-card p-0.5">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              aria-pressed={period === p}
              className={`rounded-full px-3 py-1 font-sans text-[11px] font-semibold transition-colors ${
                period === p
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* ── Clinical KPI strip ── */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 xl:grid-cols-9">
        <KpiCard
          eyebrow="Doctor Queue"
          value="4"
          delta="+0.0%"
          positive
          href="/opd"
          viewLabel="View doctor queue"
        />
        <KpiCard
          eyebrow="Total Patients"
          value="247"
          delta="+4.2%"
          positive
          href="/patients"
          viewLabel="View all patients"
        />
        <KpiCard
          eyebrow="In-Patients"
          value="63"
          delta="+2.1%"
          positive
          href="/ipd"
          viewLabel="View inpatient ward"
        />
        <KpiCard
          eyebrow="Beds Available"
          value="18"
          unit="/ 265"
          delta="-8.3%"
          positive={false}
          href="/admin/wards"
          viewLabel="View bed management"
        />
        <KpiCard
          eyebrow="Critical Alerts"
          value="3"
          delta="+0.0%"
          positive
          href="/vitals"
          viewLabel="View critical alerts"
          accent
        />
        <KpiCard
          eyebrow="Surgeries Today"
          value="7"
          delta="+9.1%"
          positive
          href="/clinical/operation-theatre"
          viewLabel="View OT schedule"
        />
        <KpiCard
          eyebrow="Avg. Wait (OPD)"
          value="18"
          unit="min"
          delta="-12.5%"
          positive
          href="/opd"
          viewLabel="View OPD queue"
        />
        <KpiCard
          eyebrow="Lab Pending"
          value="31"
          delta="+15.2%"
          positive={false}
          href="/diagnostics/lab"
          viewLabel="View lab orders"
        />
        <KpiCard
          eyebrow="AI DX Accuracy"
          value="71.4"
          unit="%"
          delta="+1.1%"
          positive
          href="/ai/hub"
          viewLabel="View AI diagnostics"
        />
      </div>

      {/* ── 6 Metric Cards ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard
          eyebrow="Active Patients"
          value="247"
          delta="+12"
          positive
          subtitle="All wards"
          progress={93}
          rows={[
            { label: "Critical",   value: "12"  },
            { label: "Stable",     value: "198" },
            { label: "Discharge",  value: "37"  },
          ]}
          spark={SPARK.patients}
          accentSpark
        />
        <MetricCard
          eyebrow="OPD Today"
          value="84"
          delta="-6%"
          positive={false}
          subtitle="Walk-in + booked"
          progress={55}
          rows={[
            { label: "Waiting",    value: "23"  },
            { label: "In Consult", value: "31"  },
            { label: "Done",       value: "30"  },
          ]}
          spark={SPARK.opd}
        />
        <MetricCard
          eyebrow="Pending Orders"
          value="134"
          delta="+18"
          positive
          subtitle="Lab · Imaging · Meds"
          progress={38}
          rows={[
            { label: "Lab",        value: "67"  },
            { label: "Imaging",    value: "42"  },
            { label: "Medication", value: "25"  },
          ]}
          spark={SPARK.orders}
        />
        <MetricCard
          eyebrow="Total EMR Files"
          value="1,284"
          delta="+7.5%"
          positive
          subtitle="Active patient records"
          rows={[
            { label: "Active",     value: "892" },
            { label: "New Today",  value: "48"  },
            { label: "Archived",   value: "344" },
          ]}
          spark={SPARK.emr}
        />
        <MetricCard
          eyebrow="Avg. LOS"
          value="4.2d"
          delta="-0.3d"
          positive
          subtitle="Days to discharge"
          rows={[
            { label: "ICU",        value: "7.1d" },
            { label: "General",    value: "3.8d" },
            { label: "Pediatric",  value: "2.9d" },
          ]}
          spark={SPARK.los}
        />
        <MetricCard
          eyebrow="Revenue MTD"
          value="$4.2M"
          delta="+8.3%"
          positive
          subtitle="All departments"
          progress={84}
          rows={[
            { label: "OPD",        value: "$1.8M" },
            { label: "IPD",        value: "$2.1M" },
            { label: "Pending",    value: "$0.3M" },
          ]}
          spark={SPARK.revenue}
        />
      </div>

      {/* ── Charts row ── */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">

        {/* Left — Patient Volume line chart (3/5 width) */}
        <div className="flex flex-col rounded-xl border border-border/50 bg-card p-5 lg:col-span-3">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
                Patient Volume
              </p>
              <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">
                Monthly Admissions
              </p>
              <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">
                Active admissions per month · May 2025 – Apr 2026
              </p>
            </div>
            {/* Toggle */}
            <div className="flex items-center gap-0.5 rounded-full border border-border/50 bg-muted p-0.5">
              {CHART_TOGGLES.map((c) => (
                <button
                  key={c}
                  onClick={() => setChartToggle(c)}
                  aria-pressed={chartToggle === c}
                  className={`rounded-full px-3 py-1 font-sans text-[10px] font-semibold transition-colors ${
                    chartToggle === c
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={ADMISSION_DATA} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.5} vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border)", strokeWidth: 1 }} />
              <ReferenceLine
                x="Nov '25"
                stroke="var(--destructive)"
                strokeDasharray="4 3"
                strokeOpacity={0.5}
                label={{
                  value: "Q4 Dip",
                  position: "top",
                  fontSize: 9,
                  fontFamily: "var(--font-sans)",
                  fill: "var(--destructive)",
                  opacity: 0.7,
                }}
              />
              <Line
                type="monotone"
                dataKey={chartDataKey}
                stroke="var(--accent)"
                strokeWidth={2}
                dot={{ r: 3, fill: "var(--accent)", strokeWidth: 0 }}
                activeDot={{ r: 4, fill: "var(--accent)", strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Right — Cases by Department horizontal bar chart (2/5 width) */}
        <div className="flex flex-col rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
          <div className="mb-4">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">
              Cases by Department
            </p>
            <p className="mt-0.5 font-display text-[15px] font-bold text-foreground">
              Distribution of Admissions
            </p>
          </div>

          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={DEPARTMENT_DATA}
              layout="vertical"
              margin={{ top: 0, right: 36, left: 0, bottom: 0 }}
              barSize={10}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={80}
                tick={{ fontFamily: "var(--font-sans)", fontSize: 9, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {DEPARTMENT_DATA.map((_, i) => (
                  <Cell
                    key={i}
                    fill={i === 0 ? "var(--accent)" : "var(--foreground)"}
                    fillOpacity={i === 0 ? 1 : 0.12 + i * 0.04}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>
    </div>
  );
}
