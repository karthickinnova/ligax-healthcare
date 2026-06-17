"use client";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/components/theme-provider";
import {
  PiMagnifyingGlass,
  PiBell,
  PiCaretDown,
  PiSun,
  PiMoon,
  PiDesktop,
  PiUser,
  PiSlidersHorizontal,
  PiClipboardText,
  PiSignOut,
} from "react-icons/pi";
import { POP_SPRING, SPRING_PILL } from "@/lib/motion";

const THEME_OPTIONS = [
  { value: "light",  label: "Light",  Icon: PiSun },
  { value: "dark",   label: "Dark",   Icon: PiMoon },
  { value: "system", label: "System", Icon: PiDesktop },
] as const;

const MENU_ITEMS = [
  { label: "Profile",     href: "/settings/profile",     Icon: PiUser },
  { label: "Preferences", href: "/settings/preferences", Icon: PiSlidersHorizontal },
  { label: "Audit Log",   href: "/compliance/audit",     Icon: PiClipboardText },
] as const;

const USER = {
  name:    "Dr. Sarah Chen",
  email:   "s.chen@ligax.health",
  role:    "Attending Physician",
  initials:"SC",
};

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = useState({ x: 4, w: 80 });

  useEffect(() => {
    const idx = THEME_OPTIONS.findIndex((o) => o.value === theme);
    const safeIdx = idx === -1 ? 0 : idx;
    const btn = btnRefs.current[safeIdx];
    const container = containerRef.current;
    if (!btn || !container) return;
    const cRect = container.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    setPill({ x: bRect.left - cRect.left, w: bRect.width });
  }, [theme]);

  return (
    <div
      ref={containerRef}
      className="relative flex items-center rounded-full p-1 bg-muted"
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute top-1 bottom-1 z-0 rounded-full bg-card"
        style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.18)" }}
        animate={{ x: pill.x, width: pill.w }}
        transition={SPRING_PILL}
      />
      {THEME_OPTIONS.map((opt, i) => (
        <button
          key={opt.value}
          ref={(el) => { btnRefs.current[i] = el; }}
          onClick={() => setTheme(opt.value)}
          aria-label={`Switch to ${opt.label} theme`}
          className={`relative z-10 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
            theme === opt.value
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <opt.Icon className="size-3.5" aria-hidden="true" />
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function TopBar() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open]);

  async function handleSignOut() {
    setOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <header className="flex h-[60px] shrink-0 items-center justify-between px-6">
      <a href="/dashboard" className="flex items-center gap-0">
        <span className="font-sans text-[22px] font-extrabold tracking-[-0.03em] text-foreground">
          LigaX
        </span>
        <span
          className="font-sans text-[22px] font-extrabold tracking-[-0.03em]"
          style={{ color: "var(--accent)" }}
        >
          Health
        </span>
      </a>

      <div className="flex items-center gap-1">
        <button
          aria-label="Search (⌘K)"
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <PiMagnifyingGlass className="size-5" aria-hidden="true" />
        </button>

        <button
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <PiBell className="size-5" aria-hidden="true" />
          <span
            className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-[3px] font-mono text-[9px] font-bold text-white ring-2 ring-background"
            style={{ background: "var(--accent)" }}
          >
            3
          </span>
        </button>

        {/* User menu trigger + dropdown */}
        <div ref={menuRef} className="relative ml-1">
          <button
            aria-label="User menu"
            aria-expanded={open}
            aria-haspopup="true"
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 items-center gap-2.5 rounded-full pl-1 pr-2.5 transition-colors hover:bg-muted"
          >
            {/* Avatar */}
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground font-sans text-[11px] font-bold text-background">
              {USER.initials}
            </span>
            {/* Name + role */}
            <span className="hidden flex-col items-start sm:flex">
              <span className="font-sans text-[13px] font-semibold leading-none text-foreground">
                {USER.name}
              </span>
              <span className="mt-0.5 font-sans text-[10px] leading-none text-muted-foreground">
                {USER.role}
              </span>
            </span>
            <motion.span
              animate={{ rotate: open ? 180 : 0 }}
              transition={SPRING_PILL}
              className="text-muted-foreground"
            >
              <PiCaretDown className="size-3.5" aria-hidden="true" />
            </motion.span>
          </button>

          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -6 }}
                transition={POP_SPRING}
                style={{ transformOrigin: "top right" }}
                className="absolute right-0 top-full z-[80] mt-2 w-[300px] overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_16px_48px_rgba(0,0,0,0.14),0_0_0_1px_rgba(0,0,0,0.06)]"
              >
                {/* User identity */}
                <div className="flex items-center gap-3 px-4 py-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground font-sans text-[13px] font-bold text-background">
                    {USER.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-sans text-[14px] font-semibold text-foreground">
                      {USER.name}
                    </p>
                    <p className="font-sans text-[12px] text-muted-foreground truncate">
                      {USER.email}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 font-sans text-[10px] font-bold text-accent-foreground"
                    style={{ background: "var(--accent)" }}
                  >
                    {USER.role.split(" ")[0]}
                  </span>
                </div>

                <div className="h-px bg-border/50" />

                {/* Appearance */}
                <div className="px-4 py-3">
                  <p className="mb-2.5 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/40">
                    Appearance
                  </p>
                  <ThemeToggle />
                </div>

                <div className="h-px bg-border/50" />

                {/* Menu items */}
                <div className="py-1.5">
                  {MENU_ITEMS.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 font-sans text-[13px] font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <item.Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                      {item.label}
                    </a>
                  ))}
                </div>

                <div className="h-px bg-border/50" />

                {/* Sign out */}
                <div className="py-1.5">
                  <button
                    aria-label="Sign out"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-3 px-4 py-2.5 font-sans text-[13px] font-medium text-destructive transition-colors hover:bg-destructive/8"
                  >
                    <PiSignOut className="size-4" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
