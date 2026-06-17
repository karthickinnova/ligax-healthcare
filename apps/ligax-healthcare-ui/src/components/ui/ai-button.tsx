"use client";
import Image from "next/image";
import { useCopilot } from "@/components/shell/copilot-context";

/**
 * AIButton
 *
 * Default state  — static rainbow conic-gradient border
 * Hover state    — spinning glowing conic gradient that rotates 360° over 3s,
 *                  plus a soft radial glow bloom behind the button
 *
 * When no `onClick` is provided the button opens the LigaX Copilot panel.
 */

interface AIButtonProps {
  label?:     string;
  onClick?:   () => void;
  className?: string;
}

export function AIButton({ label = "AI", onClick, className = "" }: AIButtonProps) {
  const { toggle } = useCopilot();
  const handleClick = onClick ?? toggle;

  return (
    <div className={`group relative inline-flex ${className}`}>

      {/* ── Soft glow bloom — expands on hover ───────────────────────── */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-6px] rounded-full opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-60"
        style={{
          background:
            "conic-gradient(from 0deg, #f97316, #eab308, #22c55e, #3b82f6, #8b5cf6, #ec4899, #f97316)",
        }}
      />

      {/* ── Border wrapper (overflow clips the spinning bg) ──────────── */}
      <div className="relative overflow-hidden rounded-full p-[2px]">

        {/* Static rainbow border — visible at rest, fades out on hover */}
        <div
          aria-hidden="true"
          className="absolute inset-0 transition-opacity duration-300 group-hover:opacity-0"
          style={{
            background:
              "conic-gradient(from 0deg, #f97316, #eab308, #22c55e, #3b82f6, #8b5cf6, #ec4899, #f97316)",
          }}
        />

        {/* Spinning glow border — hidden at rest, spins in on hover */}
        <div
          aria-hidden="true"
          className="absolute inset-[-100%] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, #8b5cf6 60deg, #3b82f6 120deg, #22c55e 180deg, #f97316 240deg, #ec4899 300deg, transparent 360deg)",
            animation: "border-spin 2.4s linear infinite",
          }}
        />

        {/* Inner button surface */}
        <button
          onClick={handleClick}
          aria-label="Open LigaX Copilot"
          className="relative flex items-center gap-2 rounded-full bg-card px-4 py-2 font-sans text-[13px] font-semibold text-foreground"
        >
          <Image
            src="/stars.svg"
            width={18}
            height={18}
            alt=""
            aria-hidden
            className="shrink-0"
          />
          {label}
        </button>

      </div>
    </div>
  );
}
