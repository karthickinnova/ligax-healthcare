"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiShield, PiCheckCircle, PiX, PiArrowLeft, PiArrowRight,
  PiDeviceMobile, PiIdentificationCard, PiFingerprint,
  PiMagnifyingGlass, PiArrowsClockwise, PiDownloadSimple,
  PiLinkSimple, PiWarning, PiInfo, PiUserCircle,
  PiCalendar, PiMapPin, PiEnvelope, PiPrinter, PiPlus,
  PiSealCheck, PiEye, PiShieldCheck,
} from "react-icons/pi";
import { SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

type VerifyMethod = "abha-id" | "mobile" | "aadhaar";
type VerifyStep   = "input" | "otp" | "profile" | "linked";

interface ABHAProfile {
  abhaNumber:    string;
  abhaAddress:   string;
  name:          string;
  dob:           string;
  gender:        "M" | "F" | "O";
  mobile:        string;
  email?:        string;
  address:       string;
  district:      string;
  state:         string;
  kycVerified:   boolean;
  linkedRecords: number;
  createdOn:     string;
}

interface VerificationRecord {
  id:          string;
  abhaNumber:  string;
  patientName: string;
  mrn?:        string;
  method:      VerifyMethod;
  verifiedAt:  string;
  linkedToHIS: boolean;
  operator:    string;
  status:      "verified" | "linked" | "failed";
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_ABHA_DB: Record<string, ABHAProfile> = {
  "91-0000-1234-5678": {
    abhaNumber: "91-0000-1234-5678", abhaAddress: "krishnakumar.iyer@abdm",
    name: "Krishnakumar Iyer",    dob: "14 Mar 1964", gender: "M",
    mobile: "98XXXXX901",          email: "krishna@example.com",
    address: "42, Poes Garden, Chennai", district: "Chennai", state: "Tamil Nadu",
    kycVerified: true,  linkedRecords: 4, createdOn: "12 Aug 2022",
  },
  "91-0000-8765-4321": {
    abhaNumber: "91-0000-8765-4321", abhaAddress: "archana.bala@abdm",
    name: "Archana Balakrishnan", dob: "22 Sep 1985", gender: "F",
    mobile: "97XXXXX210",          email: "archana@example.com",
    address: "18B, Boat Club Road, Coimbatore", district: "Coimbatore", state: "Tamil Nadu",
    kycVerified: true,  linkedRecords: 2, createdOn: "03 Jan 2023",
  },
  "91-0000-2222-3333": {
    abhaNumber: "91-0000-2222-3333", abhaAddress: "deepa.suresh@abdm",
    name: "Deepa Suresh",          dob: "05 Jun 1997", gender: "F",
    mobile: "99XXXXX440",
    address: "7, Anna Nagar, Chennai", district: "Chennai", state: "Tamil Nadu",
    kycVerified: false, linkedRecords: 1, createdOn: "20 May 2026",
  },
  "91-0000-5555-7777": {
    abhaNumber: "91-0000-5555-7777", abhaAddress: "arun.sharma@abdm",
    name: "Arun Sharma",           dob: "30 Nov 1990", gender: "M",
    mobile: "96XXXXX552",
    address: "31, Saket Nagar, New Delhi", district: "New Delhi", state: "Delhi",
    kycVerified: true,  linkedRecords: 3, createdOn: "15 Feb 2023",
  },
};

const MOBILE_TO_ABHA: Record<string, string> = {
  "9876543210": "91-0000-1234-5678",
  "9876543211": "91-0000-8765-4321",
  "9876543212": "91-0000-2222-3333",
};

const RECENT_VERIFICATIONS: VerificationRecord[] = [
  { id: "ABHA-VRF-0441", abhaNumber: "91-0000-1234-5678", patientName: "Krishnakumar Iyer",    mrn: "MRN-104190", method: "abha-id", verifiedAt: "22 May · 09:12", linkedToHIS: true,  operator: "Preethi K",  status: "linked"   },
  { id: "ABHA-VRF-0440", abhaNumber: "91-0000-8765-4321", patientName: "Archana Balakrishnan", mrn: "MRN-104195", method: "mobile",  verifiedAt: "22 May · 08:55", linkedToHIS: true,  operator: "Rajan M",   status: "linked"   },
  { id: "ABHA-VRF-0439", abhaNumber: "91-0000-2222-3333", patientName: "Deepa Suresh",         mrn: "MRN-104218", method: "abha-id", verifiedAt: "21 May · 15:30", linkedToHIS: false, operator: "Preethi K", status: "verified" },
  { id: "ABHA-VRF-0438", abhaNumber: "—",                 patientName: "Unknown Patient",      mrn: undefined,    method: "aadhaar", verifiedAt: "21 May · 14:10", linkedToHIS: false, operator: "Rajan M",   status: "failed"   },
  { id: "ABHA-VRF-0437", abhaNumber: "91-0000-5555-7777", patientName: "Arun Sharma",          mrn: "MRN-204301", method: "mobile",  verifiedAt: "21 May · 11:22", linkedToHIS: true,  operator: "System",    status: "linked"   },
  { id: "ABHA-VRF-0436", abhaNumber: "91-0000-8765-4321", patientName: "Murugesan Pillai",     mrn: "MRN-104198", method: "abha-id", verifiedAt: "20 May · 16:48", linkedToHIS: true,  operator: "Preethi K", status: "linked"   },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function maskMobile(m: string) { return m.slice(0, 2) + "×".repeat(6) + m.slice(-2); }

function formatABHANumber(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return [digits.slice(0, 2), digits.slice(2, 6), digits.slice(6, 10), digits.slice(10, 14)]
    .filter(Boolean).join("-");
}

// ─── KPI Card (matches Finance page exactly) ──────────────────────────────────

function KpiCard({ eyebrow, value, unit, delta, positive, accent }: {
  eyebrow: string; value: string | number; unit?: string;
  delta?: string; positive?: boolean; accent?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border/50 bg-card p-4">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
        {eyebrow}
      </p>
      <div className="flex items-baseline gap-1">
        <span className="font-mono text-[24px] font-black leading-none tracking-[-0.03em]"
          style={{ color: accent ? "var(--accent)" : "var(--foreground)" }}>
          {value}
        </span>
        {unit && <span className="font-sans text-[10px] text-muted-foreground">{unit}</span>}
      </div>
      {delta && (
        <span className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-bold ${
          positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
        }`}>
          {positive ? "↑" : "↓"} {delta}
        </span>
      )}
    </div>
  );
}

// ─── Status pill ──────────────────────────────────────────────────────────────

function StatusPill({ status }: { status: VerificationRecord["status"] }) {
  const CONFIG = {
    linked:   { label: "Linked",   cls: "bg-emerald-600 text-white"          },
    verified: { label: "Verified", cls: "bg-muted text-foreground/60"        },
    failed:   { label: "Failed",   cls: "bg-destructive/10 text-destructive" },
  };
  const { label, cls } = CONFIG[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${cls}`}>
      {label}
    </span>
  );
}

// ─── Method pill selector ─────────────────────────────────────────────────────

const METHOD_META: Record<VerifyMethod, {
  label: string; hint: string;
  icon: React.ComponentType<{ className?: string }>;
}> = {
  "abha-id": { label: "ABHA Number",  hint: "14-digit Health ID",     icon: PiIdentificationCard },
  "mobile":  { label: "Mobile OTP",   hint: "Linked mobile number",   icon: PiDeviceMobile       },
  "aadhaar": { label: "Aadhaar OTP",  hint: "Govt. eKYC via UIDAI",   icon: PiFingerprint        },
};

// ─── OTP input ────────────────────────────────────────────────────────────────

function OTPInput({ onComplete }: { onComplete: (otp: string) => void }) {
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  function handleChange(i: number, val: string) {
    if (!/^\d?$/.test(val)) return;
    const next = [...digits]; next[i] = val; setDigits(next);
    if (val && i < 5) refs.current[i + 1]?.focus();
    if (next.every((d) => d !== "")) onComplete(next.join(""));
  }
  function handleKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  }
  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const next = pasted.split("").concat(Array(6).fill("")).slice(0, 6);
    setDigits(next);
    if (pasted.length === 6) onComplete(pasted);
    else refs.current[pasted.length]?.focus();
  }

  return (
    <div className="flex items-center gap-2" onPaste={handlePaste}>
      {digits.map((d, i) => (
        <input key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text" inputMode="numeric" maxLength={1}
          value={d}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
          onBlur={(e) =>  { e.currentTarget.style.borderColor = ""; }}
          aria-label={`OTP digit ${i + 1}`}
          className="h-11 w-11 rounded-xl border-2 border-border/60 bg-card text-center font-mono text-[18px] font-black text-foreground transition-colors focus:outline-none"
        />
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ABHAVerificationPage() {
  const [method,    setMethod]    = useState<VerifyMethod>("abha-id");
  const [inputVal,  setInputVal]  = useState("");
  const [step,      setStep]      = useState<VerifyStep>("input");
  const [otpError,  setOtpError]  = useState(false);
  const [searching, setSearching] = useState(false);
  const [profile,   setProfile]   = useState<ABHAProfile | null>(null);
  const [notFound,  setNotFound]  = useState(false);
  const [otpTimer,  setOtpTimer]  = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [search,    setSearch]    = useState("");
  const [history,   setHistory]   = useState<VerificationRecord[]>(RECENT_VERIFICATIONS);

  const m = METHOD_META[method];

  useEffect(() => {
    if (step !== "otp") return;
    if (otpTimer <= 0) { setCanResend(true); return; }
    const t = setTimeout(() => setOtpTimer((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [step, otpTimer]);

  function startVerification() {
    if (!inputVal.trim()) return;
    setSearching(true); setNotFound(false);
    setTimeout(() => {
      setSearching(false);
      const found = method === "abha-id"
        ? formatABHANumber(inputVal) in MOCK_ABHA_DB
        : method === "mobile"
        ? inputVal.replace(/\D/g, "") in MOBILE_TO_ABHA
        : true;
      if (!found) { setNotFound(true); return; }
      setStep("otp"); setOtpTimer(30); setCanResend(false);
    }, 900);
  }

  function verifyOTP(otp: string) {
    if (otp === "000000") { setOtpError(true); return; }
    setOtpError(false);
    setTimeout(() => {
      let prof: ABHAProfile | undefined;
      if (method === "abha-id")
        prof = MOCK_ABHA_DB[formatABHANumber(inputVal)];
      else if (method === "mobile") {
        const key = MOBILE_TO_ABHA[inputVal.replace(/\D/g, "")];
        prof = key ? MOCK_ABHA_DB[key] : undefined;
      } else prof = MOCK_ABHA_DB["91-0000-1234-5678"];
      if (prof) { setProfile(prof); setStep("profile"); }
      else { setNotFound(true); setStep("input"); }
    }, 400);
  }

  function linkToHIS() {
    if (!profile) return;
    const rec: VerificationRecord = {
      id:          `ABHA-VRF-04${42 + history.length}`,
      abhaNumber:  profile.abhaNumber,
      patientName: profile.name,
      mrn:         `MRN-NEW-${Math.floor(Math.random() * 9000 + 1000)}`,
      method,
      verifiedAt:  `22 May · ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`,
      linkedToHIS: true,
      operator:    "Current User",
      status:      "linked",
    };
    setHistory((prev) => [rec, ...prev]);
    setStep("linked");
  }

  function reset() {
    setStep("input"); setInputVal(""); setProfile(null);
    setNotFound(false); setOtpError(false);
  }

  const filtered = history.filter((r) => {
    const q = search.toLowerCase();
    return q === "" ||
      r.patientName.toLowerCase().includes(q) ||
      r.abhaNumber.includes(q) ||
      (r.mrn ?? "").toLowerCase().includes(q);
  });

  const linkedCount   = history.filter((r) => r.status === "linked").length;
  const todayCount    = history.filter((r) => r.verifiedAt.startsWith("22 May")).length;
  const pendingCount  = history.filter((r) => r.status === "verified").length;
  const failedCount   = history.filter((r) => r.status === "failed").length;

  const stepIdx = step === "input" ? 0 : step === "otp" ? 1 : 2;

  return (
    <div className="flex flex-col gap-6 px-8 py-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Patients › ABHA Verification
          </p>
          <h1 className="mt-1 font-display text-[28px] font-black leading-none tracking-[-0.04em] text-foreground">
            ABHA Verification
          </h1>
          <p className="mt-1.5 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>Ayushman Bharat Health Account</span>
            <span className="h-3 w-px bg-border/50" />
            <span>ABDM eKYC Gateway</span>
            <span className="h-3 w-px bg-border/50" />
            <span style={{ color: "var(--accent)" }}>Sandbox Active</span>
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full border border-border/50 bg-card px-3 py-1.5 font-sans text-[10px] font-semibold text-foreground/60">
            <PiShieldCheck className="size-3.5" aria-hidden="true" />
            ABDM Gateway
          </div>
          <button aria-label="Export verification log"
            className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold transition-colors hover:bg-muted">
            <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard eyebrow="Verified Today"  value={todayCount}   delta="+3 today"    positive accent />
        <KpiCard eyebrow="Linked to HIS"   value={linkedCount}  delta="+5 this week" positive />
        <KpiCard eyebrow="Pending Link"    value={pendingCount} unit="patients" />
        <KpiCard eyebrow="Failed"          value={failedCount}  delta="-2 vs yesterday" positive />
      </div>

      {/* ── Main 2-col grid ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">

        {/* ── LEFT: verification flow — 2/5 ── */}
        <div className="flex flex-col gap-4 lg:col-span-2">

          {/* Step tracker */}
          <div className="flex items-center gap-0 self-start rounded-full border border-border/50 bg-card px-1 py-1">
            {(["Identify", "Verify OTP", "Link"] as const).map((label, i) => {
              const done   = (i < stepIdx) || step === "linked";
              const active = i === stepIdx && step !== "linked";
              return (
                <span key={label} className="flex items-center gap-1 px-1">
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[8px] font-bold transition-all"
                    style={active
                      ? { background: "var(--accent)", color: "var(--accent-foreground)" }
                      : done
                      ? { background: "var(--foreground)", color: "var(--background)" }
                      : { background: "var(--muted)", color: "var(--muted-foreground)" }
                    }>
                    {done && !active ? <PiCheckCircle className="size-3" aria-hidden="true" /> : i + 1}
                  </span>
                  <span className={`font-sans text-[10px] font-semibold ${active ? "text-foreground" : "text-muted-foreground"}`}>
                    {label}
                  </span>
                  {i < 2 && <span className="mx-1.5 h-px w-4 bg-border/60" />}
                </span>
              );
            })}
          </div>

          {/* Panel card */}
          <div className="flex-1 rounded-xl border border-border/50 bg-card">
            {/* Card header */}
            <div className="border-b border-border/40 px-5 py-4">
              <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
                {step === "input"    ? "Step 1 — Identify Patient"    :
                 step === "otp"     ? "Step 2 — One-Time Verification" :
                 step === "profile" ? "Step 3 — Review & Link"        : "Complete"}
              </p>
              <p className="mt-0.5 font-display text-[16px] font-black leading-tight tracking-[-0.03em] text-foreground">
                {step === "input"    ? "Find ABHA Record"    :
                 step === "otp"     ? "Enter OTP"            :
                 step === "profile" ? "ABHA Profile"         : "Linked Successfully"}
              </p>
            </div>

            <div className="p-5">
              <AnimatePresence mode="wait">

                {/* ── INPUT step ── */}
                {step === "input" && (
                  <motion.div key="input"
                    initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }}
                    className="flex flex-col gap-5">

                    {/* Method selector */}
                    <div>
                      <p className="mb-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
                        Method
                      </p>
                      <div className="flex gap-1.5 rounded-full border border-border/50 bg-muted p-1">
                        {(["abha-id", "mobile", "aadhaar"] as VerifyMethod[]).map((key) => {
                          const meta    = METHOD_META[key];
                          const isActive = method === key;
                          return (
                            <button key={key} onClick={() => { setMethod(key); setInputVal(""); setNotFound(false); }}
                              aria-pressed={isActive}
                              className="relative flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 font-sans text-[10.5px] font-semibold transition-colors">
                              <AnimatePresence initial={false}>
                                {isActive && (
                                  <motion.div key="pill" layoutId="method-pill"
                                    className="absolute inset-0 rounded-full bg-card shadow-sm"
                                    transition={SPRING_HOVER} />
                                )}
                              </AnimatePresence>
                              <meta.icon
                                className={`relative z-10 size-3.5 shrink-0 ${isActive ? "text-accent" : "text-muted-foreground"}`}
                                aria-hidden="true" />
                              <span className={`relative z-10 whitespace-nowrap ${isActive ? "text-foreground" : "text-muted-foreground"}`}>
                                {meta.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Input field */}
                    <div>
                      <label htmlFor="abha-input"
                        className="mb-1.5 block font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
                        {method === "abha-id" ? "ABHA Number" : method === "mobile" ? "Mobile Number" : "Aadhaar Number"}
                      </label>
                      <input id="abha-input"
                        type={method === "aadhaar" ? "password" : "text"}
                        placeholder={
                          method === "abha-id"  ? "91-XXXX-XXXX-XXXX"  :
                          method === "mobile"   ? "10-digit mobile"     : "12-digit Aadhaar"
                        }
                        value={inputVal}
                        onChange={(e) => {
                          setNotFound(false);
                          let v = e.target.value;
                          if (method === "abha-id") v = v.replace(/[^0-9-]/g, "").slice(0, 19);
                          if (method === "mobile")  v = v.replace(/\D/g, "").slice(0, 10);
                          if (method === "aadhaar") v = v.replace(/\D/g, "").slice(0, 12);
                          setInputVal(v);
                        }}
                        onKeyDown={(e) => e.key === "Enter" && startVerification()}
                        onFocus={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                        onBlur={(e)  => { e.currentTarget.style.borderColor = ""; }}
                        aria-label="Enter patient identifier"
                        className="h-11 w-full rounded-xl border-2 border-border/60 bg-background px-4 font-mono text-[14px] font-semibold tracking-widest text-foreground placeholder:font-sans placeholder:text-[12px] placeholder:tracking-normal placeholder:text-muted-foreground/40 focus:outline-none transition-colors"
                        style={notFound ? { borderColor: "var(--destructive)" } : {}}
                      />
                      <AnimatePresence>
                        {notFound && (
                          <motion.p initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                            className="mt-1.5 flex items-center gap-1 font-sans text-[10px] text-destructive">
                            <PiWarning className="size-3.5" aria-hidden="true" />
                            No ABHA record found for this {m.hint.toLowerCase()}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Hint */}
                    <div className="flex items-start gap-2 rounded-xl border border-border/40 bg-muted/40 px-3 py-2.5">
                      <PiInfo className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <p className="font-sans text-[10px] leading-relaxed text-muted-foreground">
                        {method === "abha-id"
                          ? "Enter the 14-digit ABHA number issued by NHA under the Ayushman Bharat Digital Mission."
                          : method === "mobile"
                          ? "Enter the mobile number linked to the patient's ABHA account. An OTP will be dispatched."
                          : "Aadhaar eKYC via UIDAI. OTP will be sent to the Aadhaar-linked mobile number."}
                      </p>
                    </div>

                    <motion.button onClick={startVerification}
                      disabled={searching || !inputVal.trim()}
                      whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} transition={SPRING_HOVER}
                      aria-label="Send OTP to verify"
                      className="flex w-full items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12.5px] font-bold text-white transition-opacity disabled:opacity-30"
                      style={{ background: "var(--accent)" }}>
                      {searching ? (
                        <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}>
                          <PiArrowsClockwise className="size-4" aria-hidden="true" />
                        </motion.span>
                      ) : <PiArrowRight className="size-4" aria-hidden="true" />}
                      {searching ? "Looking up…" : "Send OTP"}
                    </motion.button>
                  </motion.div>
                )}

                {/* ── OTP step ── */}
                {step === "otp" && (
                  <motion.div key="otp"
                    initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }}
                    className="flex flex-col gap-5">

                    <button onClick={() => { setStep("input"); setOtpError(false); }}
                      aria-label="Back to input"
                      className="flex items-center gap-1 self-start font-sans text-[10.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
                      <PiArrowLeft className="size-3.5" aria-hidden="true" /> Back
                    </button>

                    {/* OTP sent notice */}
                    <div className="rounded-xl border border-border/40 bg-muted/40 px-4 py-3 text-center">
                      <p className="font-sans text-[11px] text-foreground">
                        OTP sent to{" "}
                        <span className="font-bold">
                          {method === "abha-id"  ? "ABHA-linked mobile"
                           : method === "mobile" ? maskMobile(inputVal)
                           : "Aadhaar-linked mobile"}
                        </span>
                      </p>
                      <p className="mt-0.5 font-sans text-[9.5px] text-muted-foreground">
                        Valid for 10 minutes · 6 digits
                      </p>
                    </div>

                    {/* OTP boxes */}
                    <div className="flex flex-col items-center gap-3">
                      <OTPInput onComplete={verifyOTP} />
                      <AnimatePresence>
                        {otpError && (
                          <motion.p initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                            className="flex items-center gap-1 font-sans text-[10.5px] text-destructive">
                            <PiWarning className="size-3.5" aria-hidden="true" /> Invalid OTP — try again
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Resend */}
                    <p className="text-center font-sans text-[10.5px] text-muted-foreground">
                      {canResend ? (
                        <button onClick={() => { setOtpTimer(30); setCanResend(false); }}
                          aria-label="Resend OTP"
                          className="font-semibold"
                          style={{ color: "var(--accent)" }}>
                          Resend OTP
                        </button>
                      ) : (
                        <>Resend in <span className="font-mono font-bold text-foreground">{otpTimer}s</span></>
                      )}
                    </p>

                    {/* Demo hint */}
                    <div className="flex items-start gap-2 rounded-xl border border-border/40 bg-muted/40 px-3 py-2.5">
                      <PiInfo className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <p className="font-sans text-[9.5px] text-muted-foreground">
                        <span className="font-semibold text-foreground">Demo:</span>{" "}
                        Any 6-digit code works except 000000 (simulates failure).
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* ── Profile step ── */}
                {step === "profile" && profile && (
                  <motion.div key="profile"
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    transition={POP_SPRING}
                    className="flex flex-col gap-4">

                    {/* ABHA ID strip — accent branded */}
                    <div className="rounded-xl px-4 py-3.5"
                      style={{ background: "var(--foreground)" }}>
                      <p className="font-sans text-[8.5px] font-bold uppercase tracking-[0.2em]"
                        style={{ color: "oklch(1 0 0 / 0.4)" }}>
                        ABHA Number
                      </p>
                      <p className="mt-1 font-mono text-[18px] font-black tracking-[0.06em]"
                        style={{ color: "var(--accent)" }}>
                        {profile.abhaNumber}
                      </p>
                      <p className="mt-0.5 font-sans text-[10px]"
                        style={{ color: "oklch(1 0 0 / 0.5)" }}>
                        {profile.abhaAddress}
                      </p>
                    </div>

                    {/* Name + gender + dob */}
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
                        <PiUserCircle className="size-5 text-muted-foreground" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-display text-[15px] font-black leading-tight tracking-[-0.02em] text-foreground">
                          {profile.name}
                        </p>
                        <p className="font-sans text-[10px] text-muted-foreground">
                          {profile.dob} · {profile.gender === "M" ? "Male" : profile.gender === "F" ? "Female" : "Other"}
                        </p>
                      </div>
                      {profile.kycVerified && (
                        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 font-sans text-[9px] font-bold text-white">
                          <PiSealCheck className="size-2.5" aria-hidden="true" /> KYC
                        </span>
                      )}
                    </div>

                    {/* Detail rows */}
                    <div className="divide-y divide-border/40 rounded-xl border border-border/50 bg-card">
                      {[
                        { icon: PiDeviceMobile, label: "Mobile",   val: maskMobile(profile.mobile)                },
                        { icon: PiEnvelope,     label: "Email",    val: profile.email ?? "—"                      },
                        { icon: PiMapPin,       label: "Location", val: `${profile.district}, ${profile.state}`   },
                        { icon: PiCalendar,     label: "Created",  val: profile.createdOn                         },
                        { icon: PiLinkSimple,   label: "Records",  val: `${profile.linkedRecords} health records` },
                      ].map(({ icon: Icon, label, val }) => (
                        <div key={label} className="flex items-center gap-3 px-4 py-2.5">
                          <Icon className="size-3.5 shrink-0 text-muted-foreground/50" aria-hidden="true" />
                          <span className="w-16 font-sans text-[9.5px] font-bold uppercase tracking-[0.12em] text-foreground/35">
                            {label}
                          </span>
                          <span className="font-sans text-[11px] text-foreground">{val}</span>
                        </div>
                      ))}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button onClick={reset} aria-label="Verify a different patient"
                        className="flex items-center justify-center gap-1.5 rounded-full border border-border/60 px-4 py-2.5 font-sans text-[11.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
                        <PiArrowLeft className="size-3.5" aria-hidden="true" /> New
                      </button>
                      <motion.button onClick={linkToHIS}
                        whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} transition={SPRING_HOVER}
                        aria-label="Link ABHA to HIS record"
                        className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 font-sans text-[12.5px] font-bold text-white"
                        style={{ background: "var(--accent)" }}>
                        <PiLinkSimple className="size-4" aria-hidden="true" />
                        Link to HIS Record
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* ── Linked success ── */}
                {step === "linked" && profile && (
                  <motion.div key="linked"
                    initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
                    transition={POP_SPRING}
                    className="flex flex-col items-center gap-4 py-2 text-center">

                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 380, damping: 22 }}
                      className="flex h-14 w-14 items-center justify-center rounded-2xl"
                      style={{ background: "var(--accent)" }}>
                      <PiSealCheck className="size-7 text-white" aria-hidden="true" />
                    </motion.div>

                    <div>
                      <p className="font-display text-[16px] font-black tracking-[-0.02em] text-foreground">
                        ABHA Linked
                      </p>
                      <p className="font-mono text-[10px] text-muted-foreground">{profile.abhaNumber}</p>
                    </div>

                    <p className="font-sans text-[13px] font-semibold text-foreground">{profile.name}</p>

                    {/* Checklist */}
                    <div className="w-full rounded-xl border border-border/50 bg-card p-4 text-left">
                      {[
                        "ABHA linked to HIS patient record",
                        "eKYC status updated in patient profile",
                        "PHR address registered for record sharing",
                      ].map((item) => (
                        <div key={item} className="flex items-center gap-2 py-1.5 first:pt-0 last:pb-0">
                          <PiCheckCircle className="size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                          <span className="font-sans text-[10.5px] text-foreground">{item}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex w-full gap-2">
                      <motion.button onClick={reset}
                        whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} transition={SPRING_HOVER}
                        aria-label="Verify another patient"
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 font-sans text-[12px] font-bold text-white"
                        style={{ background: "var(--foreground)" }}>
                        <PiPlus className="size-3.5" aria-hidden="true" /> Verify Another
                      </motion.button>
                      <button aria-label="Print confirmation"
                        className="flex items-center justify-center gap-1.5 rounded-full border border-border/60 px-4 py-2.5 font-sans text-[12px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
                        <PiPrinter className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* ── RIGHT: info + history — 3/5 ── */}
        <div className="flex flex-col gap-4 lg:col-span-3">

          {/* ABHA explainer cards */}
          <div className="grid grid-cols-3 gap-3">
            {([
              { icon: PiShield,      title: "Unique Health ID",  body: "Every Indian citizen receives a 14-digit ABHA under the Ayushman Bharat Digital Mission for seamless cross-facility access." },
              { icon: PiLinkSimple,  title: "Record Linking",    body: "Patients grant consent for hospitals to push and pull records via ABDM — enabling longitudinal care and interoperability." },
              { icon: PiFingerprint, title: "eKYC Assurance",   body: "Aadhaar eKYC provides the highest identity assurance level, required for insurance and government scheme eligibility." },
            ] as const).map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex flex-col gap-3 rounded-xl border border-border/50 bg-card p-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                  <Icon className="size-4 text-foreground/60" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-[12.5px] font-black leading-tight tracking-[-0.02em] text-foreground">
                    {title}
                  </p>
                  <p className="mt-1 font-sans text-[9.5px] leading-relaxed text-muted-foreground">{body}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Verification history */}
          <div className="overflow-hidden rounded-xl border border-border/50 bg-card">
            <div className="flex items-center justify-between border-b border-border/40 px-5 py-4">
              <div>
                <p className="font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-foreground/40">
                  Activity Log
                </p>
                <p className="mt-0.5 font-display text-[15px] font-black leading-tight tracking-[-0.02em] text-foreground">
                  Verification History
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <PiMagnifyingGlass className="absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input type="search" placeholder="Search…" value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search history"
                    className="h-7 w-36 rounded-full border border-border/60 bg-muted pl-7 pr-3 font-sans text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none" />
                </div>
                <button aria-label="Refresh"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  <PiArrowsClockwise className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Table header */}
            <div className="grid grid-cols-[130px_1fr_140px_80px_90px] gap-3 border-b border-border/30 px-5 py-2">
              {["Ref ID", "Patient", "ABHA Number", "Method", "Status"].map((h) => (
                <p key={h} className="font-sans text-[8.5px] font-bold uppercase tracking-[0.12em] text-foreground/30">{h}</p>
              ))}
            </div>

            {filtered.map((r, i) => {
              const MethodIcon = METHOD_META[r.method].icon;
              return (
                <motion.div key={r.id}
                  initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.025 }}
                  className="grid grid-cols-[130px_1fr_140px_80px_90px] items-center gap-3 border-b border-border/25 last:border-0 px-5 py-3 transition-colors hover:bg-muted/40">
                  <div className="min-w-0">
                    <p className="font-mono text-[9.5px] font-bold text-foreground/45">{r.id}</p>
                    <p className="font-mono text-[9px] text-muted-foreground/50">{r.verifiedAt}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-sans text-[11px] font-semibold text-foreground">{r.patientName}</p>
                    {r.mrn && <p className="font-mono text-[9px] text-muted-foreground">{r.mrn}</p>}
                  </div>
                  <span className="font-mono text-[9.5px] tabular-nums text-foreground/50">{r.abhaNumber}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-sans text-[9px] font-semibold text-foreground/60">
                    <MethodIcon className="size-2.5" aria-hidden="true" />
                    {r.method === "abha-id" ? "ID" : r.method === "mobile" ? "OTP" : "KYC"}
                  </span>
                  <StatusPill status={r.status} />
                </motion.div>
              );
            })}

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-border/30 px-5 py-3">
              <p className="font-sans text-[9px] text-muted-foreground/50">
                <PiShield className="mr-1 inline size-3" aria-hidden="true" />
                Append-only HIPAA audit log · read-only
              </p>
              <button aria-label="Export log as CSV"
                className="flex items-center gap-1 font-sans text-[10px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
                <PiDownloadSimple className="size-3.5" aria-hidden="true" /> Export Log
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
