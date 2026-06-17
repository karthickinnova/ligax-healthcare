"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { PiX, PiUserPlus } from "react-icons/pi";
import { RegisterPatientForm, HealthIdBadge, generateHealthId } from "./register-patient-form";
import { useState } from "react";
import { PANEL_SPRING } from "@/lib/motion";

interface RegisterPatientDrawerProps {
  open: boolean;
  onClose: () => void;
  /** Pre-fill patient type — e.g. "Emergency" when opened from ER page */
  initialPatientType?: string;
}

export function RegisterPatientDrawer({
  open,
  onClose,
  initialPatientType = "OPD",
}: RegisterPatientDrawerProps) {
  const [successId, setSuccessId]     = useState<string | null>(null);
  const [successName, setSuccessName] = useState("");

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      // Reset success state when drawer closes
      setSuccessId(null);
      setSuccessName("");
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const content = (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[90] bg-black/40 backdrop-blur-[2px]"
            aria-hidden
          />

          {/* Drawer panel */}
          <motion.div
            key="drawer"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ ...PANEL_SPRING, duration: undefined }}
            className="fixed right-0 top-0 z-[91] flex h-full w-full max-w-3xl flex-col bg-background shadow-2xl"
            role="dialog"
            aria-modal
            aria-label="Register Patient"
          >
            {/* Drawer header */}
            <div className="flex shrink-0 items-center gap-3 border-b border-border/50 px-6 py-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl"
                style={{ background: "color-mix(in oklch, var(--accent) 15%, var(--card))" }}>
                <PiUserPlus className="size-4" style={{ color: "var(--accent)" }} />
              </span>
              <div className="flex-1">
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">
                  {initialPatientType === "Emergency" ? "Emergency Registration" : "Patient Registration"}
                </p>
                <h2 className="font-display text-[15px] font-black tracking-[-0.02em] text-foreground">
                  Register New Patient
                </h2>
              </div>
              {successId && <HealthIdBadge id={successId} />}
              <button
                onClick={onClose}
                aria-label="Close registration drawer"
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-muted text-muted-foreground hover:text-foreground"
              >
                <PiX className="size-4" />
              </button>
            </div>

            {/* Drawer body — scrollable */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {successId ? (
                // Inline success state — drawer stays open showing the result
                <div className="flex flex-col items-center gap-5 py-12 text-center">
                  <motion.div
                    initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 40, mass: 0.8 }}
                    className="flex h-16 w-16 items-center justify-center rounded-full"
                    style={{ background: "color-mix(in oklch, var(--accent) 12%, var(--card))" }}
                  >
                    <span className="font-display text-[28px]">✓</span>
                  </motion.div>
                  <div>
                    <p className="font-sans text-[9px] font-bold uppercase tracking-[0.25em] text-foreground/40">Registration Complete</p>
                    <h3 className="mt-1 font-display text-[22px] font-black tracking-[-0.03em] text-foreground">
                      Patient Registered
                    </h3>
                    <p className="mt-1.5 font-sans text-[12.5px] text-muted-foreground">
                      {successName} has been successfully registered.
                    </p>
                  </div>
                  <HealthIdBadge id={successId} />
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={() => { setSuccessId(null); setSuccessName(""); }}
                      className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-5 py-2.5 font-sans text-[12px] font-semibold transition-colors hover:bg-muted"
                    >
                      Register Another
                    </button>
                    <button
                      onClick={onClose}
                      className="flex items-center gap-2 rounded-full px-5 py-2.5 font-sans text-[12px] font-bold"
                      style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <RegisterPatientForm
                  showHeader={false}
                  initialPatientType={initialPatientType}
                  onSuccess={(id, name) => { setSuccessId(id); setSuccessName(name); }}
                />
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  if (typeof window === "undefined") return null;
  return createPortal(content, document.body);
}
