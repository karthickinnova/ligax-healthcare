"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";

import {
  PiHouseSimple,
  PiCalendar,
  PiCalendarCheck,

  PiMonitorPlay,
  PiScissors,
  PiWarning,
  PiTruck,
  PiReceipt,
  PiCreditCard,
  PiQrCode,
  PiShield,
  PiChartBar,
  PiPercent,
  PiChartLine,
  PiKanban,
  PiMagnifyingGlass,
  PiBuildings,
  PiShareNetwork,
  PiPackage,
  PiGear,
  PiBroom,
  PiDrop,
  PiCaretLeft,
  PiShieldStar,
  PiRobot,
  PiGraph,
  PiTreeStructure,
  PiChatTeardropDots,
} from "react-icons/pi";

import { SPRING_HOVER, SPRING_ICON, PANEL_SPRING, SPRING_PILL, POP_SPRING } from "@/lib/motion";
import { useCopilot } from "./copilot-context";

// ─── Health Icon (SVG from /public) ─────────────────────────────────────────
// Uses CSS mask-image so the SVG inherits currentColor for active / muted tints
interface HIconProps { src: string; className?: string }
function HIcon({ src, className = "" }: HIconProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block ${className}`}
      style={{
        maskImage: `url('${src}')`,
        WebkitMaskImage: `url('${src}')`,
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
        backgroundColor: "currentColor",
      }}
    />
  );
}

// Convenience shorthand for /health-icons/filled-24px/<folder>/<name>.svg
const hi = (folder: string, name: string) =>
  `/health-icons/filled-24px/${folder}/${name}.svg`;

// ─── Icon type ───────────────────────────────────────────────────────────────
// string  = path to a public SVG  (rendered via HIcon + mask-image)
// Component = any React icon component
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyIcon = React.ComponentType<any> | string;

// ─── Navigation ─────────────────────────────────────────────────────────────
const NAV: Array<{
  section: string;
  items: Array<{ label: string; href: string; icon: AnyIcon; opensCopilot?: boolean }>;
}> = [
  {
    section: "My Work Day",
    items: [
      { label: "Dashboard",   href: "/dashboard", icon: PiHouseSimple },
      { label: "My Calendar", href: "/calendar",  icon: PiCalendar },
    ],
  },
  {
    section: "Patient & ER",
    items: [
      { label: "Emergency (ER)",    href: "/patients/emergency",           icon: hi("vehicles", "ambulance") },
      { label: "Patients",          href: "/patients",                     icon: hi("people", "community_healthworker") },
      { label: "Register Patient",  href: "/patients/register",            icon: hi("people", "health_worker") },
      { label: "ABHA Verification", href: "/patients/abha-verification",   icon: PiShield },
      { label: "OPD",               href: "/opd",                          icon: hi("places", "ambulatory_clinic") },
      { label: "IPD",               href: "/ipd",                          icon: hi("devices", "hospitalized") },
      { label: "Front Desk",        href: "/front-desk",                   icon: PiMonitorPlay },
      { label: "Appointments",      href: "/appointments",                 icon: PiCalendarCheck },
    ],
  },
  {
    section: "Clinical",
    items: [
      { label: "Vital Monitor",     href: "/clinical/vitals-monitor",     icon: hi("symbols", "heart_cardiogram") },
      { label: "Operation Theatre",href: "/clinical/operation-theatre",  icon: PiScissors },
      { label: "Telemedicine",     href: "/clinical/telemedicine",       icon: hi("devices", "mobile") },
      { label: "Incident Mgmt",    href: "/clinical/incident-management",icon: hi("symbols", "risk_analysis") },
      { label: "EMR / EHR",        href: "/clinical/emr",                icon: hi("symbols", "clinical_f") },
      { label: "Prescriptions",    href: "/clinical/prescriptions",      icon: hi("medications", "pill_1") },
    ],
  },
  {
    section: "Diagnostics & Logistics",
    items: [
      { label: "Laboratory (LIS)", href: "/diagnostics/lab",          icon: hi("devices", "test_tubes") },
      { label: "Radiology (RIS)",  href: "/diagnostics/radiology",    icon: hi("devices", "xray") },
      { label: "Pharmacy",         href: "/diagnostics/pharmacy",     icon: hi("symbols", "pharmacy") },
      { label: "Blood Bank",       href: "/diagnostics/blood-bank",   icon: hi("blood", "blood_bag") },
      { label: "Supply Chain",     href: "/diagnostics/supply-chain", icon: PiTruck },
    ],
  },
  {
    section: "Finance",
    items: [
      { label: "Finance Overview",  href: "/finance",                   icon: hi("graphs", "chart_bar") },
      { label: "OPD Billing",       href: "/finance/opd-billing",       icon: PiReceipt },
      { label: "IPD Billing",       href: "/finance/ipd-billing",       icon: PiReceipt },
      { label: "Payments",          href: "/finance/payments",          icon: PiCreditCard },
      { label: "QR / UPI Payments", href: "/finance/qr-payments",      icon: PiQrCode },
      { label: "Insurance / TPA",   href: "/finance/insurance",         icon: PiShield },
      { label: "Chart of Accounts", href: "/finance/chart-of-accounts", icon: hi("graphs", "chart_bar_stacked") },
      { label: "GST / VAT",         href: "/finance/gst",               icon: PiPercent },
      { label: "Financial Reports", href: "/finance/reports",           icon: hi("graphs", "chart_line") },
    ],
  },
  {
    section: "CRM",
    items: [
      { label: "CRM Pipeline",       href: "/crm",          icon: PiKanban },
      { label: "Leads",              href: "/crm/leads",     icon: PiMagnifyingGlass },
      { label: "Corporate Accounts", href: "/crm/corporate", icon: PiBuildings },
      { label: "Referral Network",   href: "/crm/referral",  icon: PiShareNetwork },
    ],
  },
  {
    section: "Administration",
    items: [
      { label: "Admin Overview",    href: "/admin",                icon: hi("places", "hospital") },
      { label: "Staff (HRM)",       href: "/admin/staff",          icon: hi("people", "doctor") },
      { label: "Wards & Beds",      href: "/admin/wards",          icon: hi("devices", "inpatient") },
      { label: "Asset Register",    href: "/admin/assets",         icon: PiPackage },
      { label: "Analytics",         href: "/admin/analytics",      icon: hi("symbols", "integrated_data_and_research") },
      { label: "Patient Portal",    href: "/admin/patient-portal", icon: hi("devices", "mobile") },
      { label: "Hospital Calendar", href: "/admin/calendar",       icon: PiCalendar },
      { label: "Settings",          href: "/settings",             icon: PiGear },
    ],
  },
  {
    section: "Facility Management",
    items: [
      { label: "Housekeeping", href: "/facility/housekeeping", icon: PiBroom },
      { label: "Laundry",      href: "/facility/laundry",      icon: PiDrop },
    ],
  },
  {
    section: "Intelligence & AI",
    items: [
      { label: "AI Governance",      href: "/ai/governance",       icon: PiShieldStar                    },
      { label: "AI Patient Insights",href: "/ai/patient-insights", icon: hi("symbols", "clinical_f")     },
      { label: "Medical Agent Fleet",href: "/ai/agent-fleet",      icon: PiRobot                         },
      { label: "Agent Ops",          href: "/ai/agent-ops",        icon: PiGraph                         },
      { label: "Agent Workflows",    href: "/ai/agent-workflows",  icon: PiTreeStructure                 },
      { label: "Copilot",            href: "/ai/copilot",          icon: PiChatTeardropDots              },
    ],
  },
  {
    section: "Compliance",
    items: [
      { label: "Audit Trail",   href: "/compliance/audit", icon: hi("symbols", "i_documents_accepted") },
      { label: "HIPAA Reports", href: "/compliance/hipaa", icon: hi("symbols", "health") },
    ],
  },
];

// ─── Types ───────────────────────────────────────────────────────────────────
interface HoverPill { y: number; height: number; visible: boolean }
interface Tooltip { label: string; y: number }

type NavItem = {
  label: string;
  href: string;
  icon: AnyIcon;
  opensCopilot?: boolean;
};

interface NavSectionProps {
  section: string;
  items: NavItem[];
  pathname: string;
  collapsed: boolean;
}

// ─── NavSection ──────────────────────────────────────────────────────────────
function NavSection({ section, items, pathname, collapsed }: NavSectionProps) {
  const groupRef = useRef<HTMLUListElement>(null);
  const [pill, setPill] = useState<HoverPill>({ y: 0, height: 0, visible: false });
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const [mounted, setMounted] = useState(false);
  const { toggle: toggleCopilot, open: copilotOpen } = useCopilot();

  useEffect(() => { setMounted(true); }, []);

  const handleEnter = (el: HTMLElement, label: string) => {
    const container = groupRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const bRect = el.getBoundingClientRect();
    setPill({ y: bRect.top - cRect.top, height: bRect.height, visible: true });
    if (collapsed) {
      setTooltip({ label, y: bRect.top + bRect.height / 2 });
    }
  };

  const handleLeaveGroup = () => {
    setPill((p) => ({ ...p, visible: false }));
    setTooltip(null);
  };

  // Shared inner content for both Link and button items
  const ItemInner = ({ item, active }: { item: NavItem; active: boolean }) => (
    <>
      {active && (
        <motion.div
          layoutId="nav-active-pill"
          className="absolute inset-0 rounded-lg"
          style={{ background: "var(--sidebar-active)" }}
          transition={SPRING_HOVER}
        />
      )}
      <motion.span
        className="relative z-10 shrink-0"
        whileHover={{ scale: 1.1 }}
        transition={SPRING_ICON}
        style={{ color: active ? "var(--accent)" : "var(--sidebar-muted)" }}
      >
        {typeof item.icon === "string" ? (
          <HIcon src={item.icon} className="size-4" />
        ) : (
          <item.icon className="size-4" width={16} height={16} aria-hidden="true" />
        )}
      </motion.span>
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: "auto" }}
            exit={{ opacity: 0, width: 0 }}
            transition={PANEL_SPRING}
            className="relative z-10 overflow-hidden whitespace-nowrap font-sans"
            style={{ color: active ? "var(--sidebar-foreground)" : "var(--sidebar-foreground)", opacity: active ? 1 : 0.72 }}
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>
    </>
  );

  return (
    <div>
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={PANEL_SPRING}
            className="overflow-hidden px-2 pb-1 font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-sidebar-muted"
          >
            {section}
          </motion.p>
        )}
      </AnimatePresence>

      <ul
        ref={groupRef}
        className="relative space-y-0.5"
        onMouseLeave={handleLeaveGroup}
      >
        {/* Persistent hover pill */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 z-0 rounded-lg"
          style={{ background: "var(--sidebar-hover)" }}
          animate={{ y: pill.y, height: pill.height, opacity: pill.visible ? 1 : 0 }}
          transition={SPRING_HOVER}
        />

        {items.map((item) => {
          const active = item.opensCopilot
            ? copilotOpen
            : pathname === item.href || pathname.startsWith(item.href + "/");

          const sharedClass = `relative flex w-full items-center rounded-lg py-[6px] text-[11.5px] ${
            collapsed ? "justify-center px-0" : "gap-2.5 px-2"
          }`;

          return (
            <li key={item.href}>
              {item.opensCopilot ? (
                <button
                  aria-label={collapsed ? item.label : undefined}
                  onClick={() => { toggleCopilot(); setTooltip(null); }}
                  className={sharedClass}
                  onMouseEnter={(e) => handleEnter(e.currentTarget, item.label)}
                >
                  <ItemInner item={item} active={active} />
                </button>
              ) : (
                <Link
                  href={item.href}
                  aria-label={collapsed ? item.label : undefined}
                  className={sharedClass}
                  onMouseEnter={(e) => handleEnter(e.currentTarget, item.label)}
                >
                  <ItemInner item={item} active={active} />
                </Link>
              )}
            </li>
          );
        })}
      </ul>

      {/* Collapsed-mode popover — rendered in document.body to escape overflow:hidden */}
      {mounted && createPortal(
        <AnimatePresence>
          {collapsed && tooltip && (
            <motion.div
              key={tooltip.label}
              role="tooltip"
              initial={{ opacity: 0, x: -6, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -6, scale: 0.94 }}
              transition={POP_SPRING}
              style={{
                position: "fixed",
                left: 68,
                top: tooltip.y,
                transform: "translateY(-50%)",
                zIndex: 9999,
                pointerEvents: "none",
                background: "var(--accent)",
                boxShadow: "0 4px 16px color-mix(in oklch, var(--accent) 40%, transparent)",
              }}
              className="rounded-full px-3 py-1 text-[11px] font-semibold text-accent-foreground whitespace-nowrap"
            >
              {tooltip.label}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────
interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  return (
    <motion.aside
      animate={{ width: collapsed ? 60 : 232 }}
      transition={PANEL_SPRING}
      className="relative flex shrink-0 flex-col overflow-hidden overflow-y-auto"
      style={{ background: "var(--sidebar)" }}
    >
      {/* Collapse toggle */}
      <div className={`flex shrink-0 py-3 ${collapsed ? "justify-center" : "justify-end px-2"}`}>
        <button
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-6 w-6 items-center justify-center rounded-full border border-border/60 bg-muted text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <motion.span animate={{ rotate: collapsed ? 180 : 0 }} transition={SPRING_PILL}>
            <PiCaretLeft className="size-3" aria-hidden="true" />
          </motion.span>
        </button>
      </div>

      <nav className={`flex-1 space-y-5 pb-6 ${collapsed ? "px-1.5" : "px-3"}`}>
        {NAV.map((group) => (
          <NavSection
            key={group.section}
            section={group.section}
            items={group.items}
            pathname={pathname}
            collapsed={collapsed}
          />
        ))}
      </nav>
    </motion.aside>
  );
}
