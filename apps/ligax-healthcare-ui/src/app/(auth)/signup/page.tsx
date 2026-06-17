"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  PiShieldCheck,
  PiEye,
  PiEyeSlash,
  PiArrowRight,
  PiArrowLeft,
  PiWarningCircle,
  PiCheckCircle,
  PiLockKey,
  PiUser,
  PiBuildings,
  PiEnvelope,
  PiSealCheck,
  PiInfo,
} from "react-icons/pi";
import { SPRING_HOVER, SPRING_ACTIVE, POP_SPRING, EXPO_OUT } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FieldState {
  value: string;
  touched: boolean;
  error: string | null;
  valid: boolean;
}

// ─── Password strength ────────────────────────────────────────────────────────

interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  color: string;
}

function getPasswordStrength(value: string): PasswordStrength {
  if (!value) return { score: 0, label: "", color: "" };
  let score = 0;
  if (value.length >= 8) score++;
  if (value.length >= 12) score++;
  if (/[^a-zA-Z0-9]/.test(value)) score++;
  if (/[A-Z]/.test(value) && /[0-9]/.test(value)) score++;
  const map: PasswordStrength[] = [
    { score: 0, label: "", color: "" },
    { score: 1, label: "Weak", color: "bg-destructive" },
    { score: 2, label: "Fair", color: "bg-yellow-500" },
    { score: 3, label: "Good", color: "bg-emerald-400" },
    { score: 4, label: "Strong", color: "bg-emerald-500" },
  ];
  return map[score as 0 | 1 | 2 | 3 | 4];
}

// ─── Validation ───────────────────────────────────────────────────────────────

function validateFullName(v: string): string | null {
  if (!v.trim()) return "Full name is required";
  if (v.trim().split(" ").length < 2) return "Please enter your first and last name";
  return null;
}

function validateEmail(v: string): string | null {
  if (!v) return "Work email is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a valid email address";
  return null;
}

function validateInstitution(v: string): string | null {
  if (!v.trim()) return "Institution name is required";
  if (v.trim().length < 4) return "Please enter the full institution name";
  return null;
}

function validateUsername(v: string): string | null {
  if (!v) return "Username is required";
  if (v.length < 5) return "Username must be at least 5 characters";
  if (!/^[a-zA-Z0-9._/-]+$/.test(v))
    return "Only letters, numbers, dots, hyphens and slashes allowed";
  return null;
}

function validatePassword(v: string): string | null {
  if (!v) return "Password is required";
  if (v.length < 8) return "Must be at least 8 characters";
  return null;
}

function validateConfirmPassword(v: string, password: string): string | null {
  if (!v) return "Please confirm your password";
  if (v !== password) return "Passwords do not match";
  return null;
}

// ─── Shared input wrapper ─────────────────────────────────────────────────────

function FieldMessage({
  error,
  valid,
  touched,
}: {
  error: string | null;
  valid: boolean;
  touched: boolean;
}) {
  if (!touched) return null;
  return (
    <AnimatePresence mode="wait">
      {error ? (
        <motion.div
          key="error"
          initial={{ opacity: 0, y: -4, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -4, height: 0 }}
          transition={POP_SPRING}
          className="flex items-center gap-1.5 overflow-hidden"
        >
          <PiWarningCircle className="size-3.5 flex-shrink-0 text-destructive" />
          <p className="font-sans text-xs text-destructive">{error}</p>
        </motion.div>
      ) : valid ? (
        <motion.div
          key="valid"
          initial={{ opacity: 0, y: -4, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -4, height: 0 }}
          transition={POP_SPRING}
          className="flex items-center gap-1.5 overflow-hidden"
        >
          <PiCheckCircle className="size-3.5 flex-shrink-0 text-emerald-500" />
          <p className="font-sans text-xs text-emerald-500">Looks good</p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

// ─── Feature list ─────────────────────────────────────────────────────────────

const featureContainerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.07, delayChildren: 0.55 },
  },
} as const;

const featureItemVariants = {
  hidden:   { opacity: 0, y: 10, filter: "blur(6px)" },
  visible:  {
    opacity: 1, y: 0, filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
  },
} as const;

const FEATURES = [
  "Real-time EMR with vitals monitoring",
  "AI-assisted differential diagnosis",
  "HIPAA-compliant audit trail",
  "Clinical order management (lab, imaging, Rx)",
  "Offline-capable for low-connectivity wards",
];

function FeatureList() {
  return (
    <motion.ul
      variants={featureContainerVariants}
      initial="hidden"
      animate="visible"
      className="mt-10 space-y-4"
    >
      {FEATURES.map((text) => (
        <motion.li
          key={text}
          variants={featureItemVariants}
          className="flex items-start gap-3"
        >
          <span className="mt-[5px] block h-[6px] w-[6px] flex-shrink-0 rounded-full bg-accent" />
          <span className="font-sans text-sm font-medium leading-snug text-white/65">
            {text}
          </span>
        </motion.li>
      ))}
    </motion.ul>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function SignupPage() {
  const [fullName, setFullName] = useState<FieldState>({ value: "", touched: false, error: null, valid: false });
  const [email, setEmail]       = useState<FieldState>({ value: "", touched: false, error: null, valid: false });
  const [institution, setInstitution] = useState<FieldState>({ value: "", touched: false, error: null, valid: false });
  const [username, setUsername] = useState<FieldState>({ value: "", touched: false, error: null, valid: false });
  const [password, setPassword] = useState<FieldState>({ value: "", touched: false, error: null, valid: false });
  const [confirmPw, setConfirmPw] = useState<FieldState>({ value: "", touched: false, error: null, valid: false });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm]   = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [agreed, setAgreed]       = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const passwordStrength = getPasswordStrength(password.value);

  function makeHandler(
    validate: (v: string, extra?: string) => string | null,
    setter: React.Dispatch<React.SetStateAction<FieldState>>,
    extra?: string
  ) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = e.target.value;
      const err = validate(v, extra);
      setter({ value: v, touched: true, error: err, valid: !err });
      if (submitError) setSubmitError(null);
    };
  }

  // Update confirm-password validation live when password changes
  function handlePasswordChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    const err = validatePassword(v);
    setPassword({ value: v, touched: true, error: err, valid: !err });
    if (confirmPw.touched) {
      const cErr = validateConfirmPassword(confirmPw.value, v);
      setConfirmPw((s) => ({ ...s, error: cErr, valid: !cErr }));
    }
    if (submitError) setSubmitError(null);
  }

  function handleConfirmChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    const err = validateConfirmPassword(v, password.value);
    setConfirmPw({ value: v, touched: true, error: err, valid: !err });
    if (submitError) setSubmitError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const fErr = validateFullName(fullName.value);
    const eErr = validateEmail(email.value);
    const iErr = validateInstitution(institution.value);
    const uErr = validateUsername(username.value);
    const pErr = validatePassword(password.value);
    const cErr = validateConfirmPassword(confirmPw.value, password.value);

    setFullName((s) => ({ ...s, touched: true, error: fErr, valid: !fErr }));
    setEmail((s) => ({ ...s, touched: true, error: eErr, valid: !eErr }));
    setInstitution((s) => ({ ...s, touched: true, error: iErr, valid: !iErr }));
    setUsername((s) => ({ ...s, touched: true, error: uErr, valid: !uErr }));
    setPassword((s) => ({ ...s, touched: true, error: pErr, valid: !pErr }));
    setConfirmPw((s) => ({ ...s, touched: true, error: cErr, valid: !cErr }));

    if (fErr || eErr || iErr || uErr || pErr || cErr) return;
    if (!agreed) {
      setSubmitError("Please accept the terms to continue.");
      return;
    }

    setIsLoading(true);
    setSubmitError(null);

    // Simulated request
    await new Promise((r) => setTimeout(r, 1800));
    setIsLoading(false);
    setIsSuccess(true);
  }

  if (isSuccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: EXPO_OUT }}
          className="w-full max-w-md text-center"
        >
          <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl bg-accent">
            <PiCheckCircle className="size-8 text-accent-foreground" />
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Request submitted
          </h2>
          <p className="mt-3 font-sans text-sm leading-relaxed text-muted-foreground">
            Your access request for{" "}
            <span className="font-semibold text-foreground">
              {institution.value}
            </span>{" "}
            has been received. Our clinical onboarding team will review and
            respond within 1–2 business days.
          </p>
          <Link
            href="/login"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-display text-sm font-semibold text-accent-foreground"
          >
            <PiArrowLeft className="size-4" />
            Back to Sign In
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-background">
      {/* ── Left panel ──────────────────────────────────────────────────────── */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[oklch(0.08_0_0)] p-12 lg:flex lg:w-[60%]">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -right-20 -top-20 size-80 rounded-full bg-accent opacity-[0.12] blur-3xl" />
          <div className="absolute bottom-10 left-0 size-[26rem] rounded-full bg-accent opacity-[0.07] blur-3xl" />
        </div>
        {/* Dot grid texture — very subtle */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "radial-gradient(oklch(1 0 0 / 0.07) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
          aria-hidden="true"
        />

        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EXPO_OUT }}
          className="relative z-10"
        >
          <a href="#" className="flex items-center gap-0">
            <span className="font-sans text-[26px] font-extrabold tracking-[-0.03em] text-white">LigaX</span>
            <span className="font-sans text-[26px] font-extrabold tracking-[-0.03em] text-accent">Health</span>
          </a>
        </motion.div>

        {/* Copy */}
        <div className="relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: EXPO_OUT }}
          >
            <p className="mb-4 font-sans text-[9.5px] font-bold uppercase tracking-[0.3em] text-accent/80">
              Clinical Intelligence Platform
            </p>
            <h1 className="font-display font-black tracking-[-0.04em] text-white">
              <span className="block text-5xl leading-[1.0] xl:text-6xl">Where AI meets</span>
              <span className="block text-5xl leading-[1.0] xl:text-6xl">clinical precision.</span>
              <span
                className="mt-2 block text-5xl leading-[1.0] xl:text-6xl"
                style={{ color: "var(--accent)" }}
              >
                Built for care.
              </span>
            </h1>
            <p className="mt-6 max-w-sm font-sans text-[13px] font-normal leading-[1.75] text-white/40">
              Request institutional access to LigaX — the AI-native EMR trusted
              by multi-specialty hospitals across South Asia.
            </p>
          </motion.div>

          {/* Feature list */}
          <FeatureList />
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1 }}
          className="relative z-10 flex items-center gap-2"
        >
          <PiSealCheck className="size-4 text-white/25" />
          <p className="font-sans text-[10px] text-white/25">
            HIPAA · HL7 FHIR · SOC 2 Type II · ISO 27001
          </p>
        </motion.div>
      </div>

      {/* ── Right panel — form ─────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-12 lg:px-12 xl:px-20">
        {/* Mobile logo */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-8 flex items-center gap-0 lg:hidden"
        >
          <span className="font-sans text-xl font-extrabold tracking-[-0.03em] text-foreground">LigaX</span>
          <span className="font-sans text-xl font-extrabold tracking-[-0.03em] text-accent">Health</span>
        </motion.div>

        <div className="w-full max-w-lg">
          {/* Back link */}
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, ease: EXPO_OUT }}
            className="mb-6"
          >
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 font-sans text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <PiArrowLeft className="size-3.5" />
              Back to Sign In
            </Link>
          </motion.div>

          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EXPO_OUT }}
            className="mb-8"
          >
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Create your account
            </h2>
            <p className="mt-1.5 font-sans text-sm text-muted-foreground">
              All fields are required. Access is provisioned after manual
              review by our clinical onboarding team.
            </p>
          </motion.div>

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: EXPO_OUT }}
            noValidate
            className="space-y-5"
          >
            {/* Row: Full name + Email */}
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Full name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="fullname"
                  className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/55"
                >
                  Full Name
                </label>
                <div className="relative">
                  <PiUser className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="fullname"
                    type="text"
                    autoComplete="name"
                    value={fullName.value}
                    onChange={makeHandler(validateFullName, setFullName)}
                    aria-label="Full name"
                    placeholder="Dr. Ananya Rao"
                    className={[
                      "w-full rounded-full border bg-card py-3 pl-10 pr-4 font-sans text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-all duration-150 focus:border-accent focus:ring-2 focus:ring-accent/20",
                      fullName.touched && fullName.error ? "border-destructive" : fullName.touched && fullName.valid ? "border-emerald-500" : "border-border",
                    ].join(" ")}
                  />
                </div>
                <FieldMessage {...fullName} />
              </div>

              {/* Work email */}
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/55"
                >
                  Work Email
                </label>
                <div className="relative">
                  <PiEnvelope className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email.value}
                    onChange={makeHandler(validateEmail, setEmail)}
                    aria-label="Work email"
                    placeholder="dr.rao@apollo.com"
                    className={[
                      "w-full rounded-full border bg-card py-3 pl-10 pr-4 font-sans text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-all duration-150 focus:border-accent focus:ring-2 focus:ring-accent/20",
                      email.touched && email.error ? "border-destructive" : email.touched && email.valid ? "border-emerald-500" : "border-border",
                    ].join(" ")}
                  />
                </div>
                <FieldMessage {...email} />
              </div>
            </div>

            {/* Institution */}
            <div className="space-y-1.5">
              <label
                htmlFor="institution"
                className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/55"
              >
                Institution / Hospital
              </label>
              <div className="relative">
                <PiBuildings className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="institution"
                  type="text"
                  value={institution.value}
                  onChange={makeHandler(validateInstitution, setInstitution)}
                  aria-label="Institution name"
                  placeholder="Apollo Hospitals, Chennai"
                  className={[
                    "w-full rounded-full border bg-card py-3 pl-10 pr-4 font-sans text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-all duration-150 focus:border-accent focus:ring-2 focus:ring-accent/20",
                    institution.touched && institution.error ? "border-destructive" : institution.touched && institution.valid ? "border-emerald-500" : "border-border",
                  ].join(" ")}
                />
              </div>
              <FieldMessage {...institution} />
            </div>

            {/* Username */}
            <div className="space-y-1.5">
              <label
                htmlFor="signup-username"
                className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/55"
              >
                Preferred Username
              </label>
              <div className="relative">
                <PiUser className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="signup-username"
                  type="text"
                  autoCapitalize="none"
                  spellCheck={false}
                  autoComplete="username"
                  value={username.value}
                  onChange={makeHandler(validateUsername, setUsername)}
                  aria-label="Username"
                  placeholder="Username"
                  className={[
                    "w-full rounded-full border bg-card py-3 pl-10 pr-4 font-mono text-sm text-foreground placeholder:font-sans placeholder:text-muted-foreground/60 outline-none transition-all duration-150 focus:border-accent focus:ring-2 focus:ring-accent/20",
                    username.touched && username.error ? "border-destructive" : username.touched && username.valid ? "border-emerald-500" : "border-border",
                  ].join(" ")}
                />
              </div>
              <FieldMessage {...username} />
            </div>

            {/* Password row */}
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="signup-password"
                  className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/55"
                >
                  Password
                </label>
                <div className="relative">
                  <PiLockKey className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password.value}
                    onChange={handlePasswordChange}
                    aria-label="Password"
                    placeholder="Min. 8 characters"
                    className={[
                      "w-full rounded-full border bg-card py-3 pl-10 pr-11 font-mono text-sm text-foreground placeholder:font-sans placeholder:text-muted-foreground/60 outline-none transition-all duration-150 focus:border-accent focus:ring-2 focus:ring-accent/20",
                      password.touched && password.error ? "border-destructive" : password.touched && password.valid ? "border-emerald-500" : "border-border",
                    ].join(" ")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? <PiEyeSlash className="size-4" /> : <PiEye className="size-4" />}
                  </button>
                </div>
                {/* Strength bar */}
                {password.value && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-1"
                  >
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className={[
                            "h-1 flex-1 rounded-full transition-all duration-300",
                            i <= passwordStrength.score
                              ? passwordStrength.color
                              : "bg-border",
                          ].join(" ")}
                        />
                      ))}
                    </div>
                    {passwordStrength.label && (
                      <p className="font-sans text-[10px] text-muted-foreground">
                        Strength:{" "}
                        <span
                          className={
                            passwordStrength.score >= 3
                              ? "text-emerald-500"
                              : passwordStrength.score === 2
                                ? "text-yellow-500"
                                : "text-destructive"
                          }
                        >
                          {passwordStrength.label}
                        </span>
                      </p>
                    )}
                  </motion.div>
                )}
                <FieldMessage {...password} />
              </div>

              {/* Confirm password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="confirm-password"
                  className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/55"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <PiLockKey className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPw.value}
                    onChange={handleConfirmChange}
                    aria-label="Confirm password"
                    placeholder="Re-enter password"
                    className={[
                      "w-full rounded-full border bg-card py-3 pl-10 pr-11 font-mono text-sm text-foreground placeholder:font-sans placeholder:text-muted-foreground/60 outline-none transition-all duration-150 focus:border-accent focus:ring-2 focus:ring-accent/20",
                      confirmPw.touched && confirmPw.error ? "border-destructive" : confirmPw.touched && confirmPw.valid ? "border-emerald-500" : "border-border",
                    ].join(" ")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showConfirm ? <PiEyeSlash className="size-4" /> : <PiEye className="size-4" />}
                  </button>
                </div>
                <FieldMessage {...confirmPw} />
              </div>
            </div>

            {/* Terms checkbox */}
            <div className="flex items-start gap-2.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={agreed}
                aria-label="I agree to the terms and conditions"
                onClick={() => { setAgreed((v) => !v); if (submitError) setSubmitError(null); }}
                className={[
                  "mt-0.5 flex size-4.5 flex-shrink-0 items-center justify-center rounded-md border transition-all duration-150",
                  agreed ? "border-accent bg-accent text-accent-foreground" : "border-border bg-card",
                ].join(" ")}
              >
                <AnimatePresence>
                  {agreed && (
                    <motion.svg
                      key="check"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={POP_SPRING}
                      viewBox="0 0 12 12"
                      fill="none"
                      className="size-3"
                    >
                      <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </motion.svg>
                  )}
                </AnimatePresence>
              </button>
              <p className="font-sans text-xs leading-relaxed text-muted-foreground">
                I agree to the{" "}
                <Link href="#" className="text-accent hover:underline">Terms of Service</Link>
                {" "}and{" "}
                <Link href="#" className="text-accent hover:underline">Privacy Policy</Link>
                . I acknowledge this system processes Protected Health
                Information (PHI) under HIPAA.
              </p>
            </div>

            {/* AI disclaimer */}
            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/40 p-3.5">
              <PiInfo className="mt-0.5 size-4 flex-shrink-0 text-muted-foreground" />
              <p className="font-sans text-xs leading-relaxed text-muted-foreground">
                LigaX uses AI to assist clinical decisions.{" "}
                <strong className="text-foreground">All AI suggestions require physician review</strong>{" "}
                and are never auto-applied. You remain responsible for all
                clinical decisions.
              </p>
            </div>

            {/* Submit error */}
            <AnimatePresence>
              {submitError && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={POP_SPRING}
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/8 p-3.5"
                >
                  <PiWarningCircle className="mt-0.5 size-4 flex-shrink-0 text-destructive" />
                  <p className="font-sans text-xs text-destructive">{submitError}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit */}
            <motion.button
              type="submit"
              whileHover={SPRING_HOVER}
              whileTap={SPRING_ACTIVE}
              disabled={isLoading}
              className="w-full rounded-full bg-accent px-6 py-3.5 font-display text-sm font-semibold tracking-tight text-accent-foreground transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <AnimatePresence mode="wait">
                {isLoading ? (
                  <motion.span
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-center gap-2"
                  >
                    <span className="size-4 animate-spin rounded-full border-2 border-accent-foreground/30 border-t-accent-foreground" />
                    Submitting request…
                  </motion.span>
                ) : (
                  <motion.span
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-center gap-2"
                  >
                    Request Access
                    <PiArrowRight className="size-4" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </motion.form>

          {/* HIPAA notice */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-8 flex items-start gap-2.5"
          >
            <PiShieldCheck className="mt-0.5 size-3.5 flex-shrink-0 text-muted-foreground/50" />
            <p className="font-sans text-[10px] leading-relaxed text-muted-foreground/50">
              Access is provisioned only to verified healthcare professionals at
              licensed institutions. All use is subject to a complete HIPAA
              audit trail.
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
