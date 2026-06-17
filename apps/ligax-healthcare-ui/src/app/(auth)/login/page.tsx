"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  PiShieldCheck,
  PiEye,
  PiEyeSlash,
  PiArrowRight,
  PiWarningCircle,
  PiCheckCircle,
  PiLockKey,
  PiUser,
  PiSealCheck,
} from "react-icons/pi";
import { SPRING_HOVER, SPRING_ACTIVE, POP_SPRING, EXPO_OUT } from "@/lib/motion";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FieldState {
  value: string;
  touched: boolean;
  error: string | null;
  valid: boolean;
}

// ─── Validation ───────────────────────────────────────────────────────────────

function validateUsername(value: string): string | null {
  if (!value) return "Username is required";
  if (value.length < 3) return "Username must be at least 3 characters";
  if (!/^[a-zA-Z0-9._@/-]+$/.test(value))
    return "Username contains invalid characters";
  return null;
}

function validatePassword(value: string): string | null {
  if (!value) return "Password is required";
  if (value.length < 8) return "Password must be at least 8 characters";
  return null;
}

// ─── Animated ECG line (decorative) ──────────────────────────────────────────

function EcgLine() {
  return (
    <svg
      viewBox="0 0 300 60"
      fill="none"
      className="w-full opacity-30"
      aria-hidden="true"
    >
      <motion.path
        d="M0,30 L40,30 L55,30 L60,10 L68,50 L74,5 L82,55 L88,30 L100,30 L110,30 L115,22 L120,38 L125,30 L160,30 L165,18 L170,42 L175,30 L300,30"
        stroke="oklch(0.70 0.27 38)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 2.5, ease: EXPO_OUT, delay: 0.4 }}
      />
    </svg>
  );
}

// ─── Metric badge ─────────────────────────────────────────────────────────────


// ─── Validation message ───────────────────────────────────────────────────────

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

// ─── Main page ────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const [username, setUsername] = useState<FieldState>({
    value: "",
    touched: false,
    error: null,
    valid: false,
  });
  const [password, setPassword] = useState<FieldState>({
    value: "",
    touched: false,
    error: null,
    valid: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear global auth error when either field value changes
  useEffect(() => {
    if (authError) setAuthError(null);
    // authError intentionally excluded — we only want to clear when inputs change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username.value, password.value]);

  function handleUsernameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    const err = validateUsername(v);
    setUsername({ value: v, touched: true, error: err, valid: !err });
  }

  function handlePasswordChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    const err = validatePassword(v);
    setPassword({ value: v, touched: true, error: err, valid: !err });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const uErr = validateUsername(username.value);
    const pErr = validatePassword(password.value);

    setUsername((s) => ({ ...s, touched: true, error: uErr, valid: !uErr }));
    setPassword((s) => ({ ...s, touched: true, error: pErr, valid: !pErr }));

    if (uErr || pErr) return;

    setIsLoading(true);
    setAuthError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.value, password: password.value }),
      });

      if (res.ok) {
        setIsSuccess(true);
        await new Promise((r) => setTimeout(r, 800));
        window.location.href = "/dashboard";
      } else {
        const data = await res.json().catch(() => ({}));
        setIsLoading(false);
        setAuthError(
          (data as { error?: string }).error ??
            "Credentials not recognised. Verify your username and password, or contact your system administrator."
        );
      }
    } catch {
      setIsLoading(false);
      setAuthError("Unable to reach the authentication service. Please try again.");
    }
  }

  const canSubmit = username.valid && password.valid && !isLoading;

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-background">

      {/* ── Left panel — branding (70%) ───────────────────────────────────── */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[oklch(0.08_0_0)] p-10 lg:flex lg:flex-1">
        {/* Mesh gradient background */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -left-24 -top-24 size-96 rounded-full bg-accent opacity-[0.15] blur-3xl" />
          <div className="absolute bottom-0 right-0 size-[28rem] rounded-full bg-accent opacity-[0.08] blur-3xl" />
          <div className="absolute left-1/2 top-1/2 size-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-[0.03] blur-3xl" />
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

        {/* Top — logo */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EXPO_OUT }}
          className="relative z-10"
        >
          <a href="#" className="flex items-center gap-0">
            <span className="font-sans text-[26px] font-extrabold tracking-[-0.03em] text-white">
              LigaX
            </span>
            <span className="font-sans text-[26px] font-extrabold tracking-[-0.03em] text-accent">
              Health
            </span>
          </a>
        </motion.div>

        {/* Center — headline */}
        <div className="relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: EXPO_OUT }}
          >
            <p className="mb-3 font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-accent">
              AI-Powered Platform
            </p>
            <h1 className="font-display text-5xl font-bold leading-[1.08] tracking-tight text-white xl:text-6xl">
              Clinical intelligence,
              <br />
              <span className="text-accent">redefined</span> for
              <br />
              modern care.
            </h1>
            <p className="mt-6 max-w-xl font-sans text-base leading-relaxed text-white/50">
              LigaX combines real-time EMR data, AI-assisted differential
              diagnosis, and HIPAA-compliant workflows — purpose-built for
              multi-specialty hospitals.
            </p>
          </motion.div>

          {/* ECG line */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.5 }}
            className="my-10"
          >
            <EcgLine />
          </motion.div>
        </div>

        {/* Bottom — trust line */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 1.0 }}
          className="relative z-10 flex items-center gap-2"
        >
          <PiSealCheck className="size-4 text-white/30" />
          <p className="font-sans text-[10px] text-white/30">
            End-to-end encrypted · Audit-logged · SOC 2 Type II
          </p>
        </motion.div>
      </div>

      {/* ── Right panel — form (30%) ────────────────────────────────────────── */}
      <div className="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-[30%] lg:px-8 xl:px-12">

        {/* Mobile logo */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EXPO_OUT }}
          className="mb-8 flex items-center gap-0 lg:hidden"
        >
          <span className="font-sans text-xl font-extrabold tracking-[-0.03em] text-foreground">LigaX</span>
          <span className="font-sans text-xl font-extrabold tracking-[-0.03em] text-accent">Health</span>
        </motion.div>

        <div className="w-full max-w-sm">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EXPO_OUT }}
            className="mb-8"
          >
            <div className="mb-6 flex items-center gap-0">
              <span className="font-sans text-xl font-extrabold tracking-[-0.03em] text-foreground">LigaX</span>
              <span className="font-sans text-xl font-extrabold tracking-[-0.03em] text-accent">Health</span>
            </div>

            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Welcome back
            </h2>
            <p className="mt-1.5 font-sans text-sm text-muted-foreground">
              Sign in to access patient records, clinical orders, and your AI
              differential workspace.
            </p>
          </motion.div>

          {/* Form */}
          <motion.form
            ref={formRef}
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1, ease: EXPO_OUT }}
            noValidate
            className="space-y-5"
          >
            {/* Username */}
            <div className="space-y-1.5">
              <label
                htmlFor="username"
                className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/55"
              >
                Username
              </label>
              <div className="relative">
                <PiUser className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username.value}
                  onChange={handleUsernameChange}
                  aria-label="Username"
                  aria-describedby="username-msg"
                  aria-invalid={username.touched && !!username.error}
                  placeholder="Username"
                  className={[
                    "w-full rounded-full border bg-card py-3 pl-10 pr-4 font-mono text-sm text-foreground placeholder:font-sans placeholder:text-muted-foreground/60 outline-none transition-all duration-150",
                    "focus:border-accent focus:ring-2 focus:ring-accent/20",
                    username.touched && username.error
                      ? "border-destructive focus:border-destructive focus:ring-destructive/20"
                      : username.touched && username.valid
                        ? "border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20"
                        : "border-border",
                  ].join(" ")}
                />
                <AnimatePresence>
                  {username.touched && username.valid && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.5 }}
                      transition={POP_SPRING}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2"
                    >
                      <PiCheckCircle className="size-4 text-emerald-500" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              <div id="username-msg">
                <FieldMessage
                  error={username.error}
                  valid={username.valid}
                  touched={username.touched}
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/55"
                >
                  Password
                </label>
                <Link
                  href="#"
                  className="font-sans text-xs text-accent transition-opacity hover:opacity-80"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <PiLockKey className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password.value}
                  onChange={handlePasswordChange}
                  aria-label="Password"
                  aria-describedby="password-msg"
                  aria-invalid={password.touched && !!password.error}
                  placeholder="••••••••••••"
                  className={[
                    "w-full rounded-full border bg-card py-3 pl-10 pr-11 font-mono text-sm text-foreground placeholder:font-sans placeholder:text-muted-foreground/60 outline-none transition-all duration-150",
                    "focus:border-accent focus:ring-2 focus:ring-accent/20",
                    password.touched && password.error
                      ? "border-destructive focus:border-destructive focus:ring-destructive/20"
                      : password.touched && password.valid
                        ? "border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20"
                        : "border-border",
                  ].join(" ")}
                />
                <motion.button
                  type="button"
                  whileHover={SPRING_HOVER}
                  whileTap={SPRING_ACTIVE}
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showPassword ? (
                    <PiEyeSlash className="size-4" />
                  ) : (
                    <PiEye className="size-4" />
                  )}
                </motion.button>
              </div>
              <div id="password-msg">
                <FieldMessage
                  error={password.error}
                  valid={password.valid}
                  touched={password.touched}
                />
              </div>
            </div>

            {/* Remember me */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={rememberMe}
                aria-label="Keep me signed in on this device"
                onClick={() => setRememberMe((v) => !v)}
                className={[
                  "flex size-4.5 items-center justify-center rounded-md border transition-all duration-150",
                  rememberMe
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-card",
                ].join(" ")}
              >
                <AnimatePresence>
                  {rememberMe && (
                    <motion.svg
                      key="check"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={POP_SPRING}
                      viewBox="0 0 12 12"
                      fill="none"
                      className="size-3"
                    >
                      <path
                        d="M2 6L5 9L10 3"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </motion.svg>
                  )}
                </AnimatePresence>
              </button>
              <span className="font-sans text-xs text-muted-foreground">
                Keep me signed in on this device
              </span>
            </div>

            {/* Global auth error */}
            <AnimatePresence>
              {authError && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -8 }}
                  transition={POP_SPRING}
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/8 p-3.5"
                >
                  <PiWarningCircle className="mt-0.5 size-4 flex-shrink-0 text-destructive" />
                  <p className="font-sans text-xs leading-relaxed text-destructive">
                    {authError}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit */}
            <motion.button
              type="submit"
              disabled={!canSubmit && (username.touched || password.touched)}
              whileHover={canSubmit ? SPRING_HOVER : undefined}
              whileTap={canSubmit ? SPRING_ACTIVE : undefined}
              className={[
                "relative w-full overflow-hidden rounded-full bg-accent px-6 py-3.5 font-display text-sm font-semibold tracking-tight text-accent-foreground transition-all duration-150",
                "disabled:cursor-not-allowed disabled:opacity-50",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              ].join(" ")}
            >
              <AnimatePresence mode="wait">
                {isSuccess ? (
                  <motion.span
                    key="success"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="flex items-center justify-center gap-2"
                  >
                    <PiCheckCircle className="size-4" />
                    Access Granted
                  </motion.span>
                ) : isLoading ? (
                  <motion.span
                    key="loading"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="flex items-center justify-center gap-2"
                  >
                    <span className="size-4 animate-spin rounded-full border-2 border-accent-foreground/30 border-t-accent-foreground" />
                    Authenticating…
                  </motion.span>
                ) : (
                  <motion.span
                    key="idle"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="flex items-center justify-center gap-2"
                  >
                    Sign In to LigaX
                    <PiArrowRight className="size-4" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </motion.form>

          {/* Divider */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="my-6 flex items-center gap-3"
          >
            <div className="h-px flex-1 bg-border" />
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-muted-foreground">
              New here?
            </p>
            <div className="h-px flex-1 bg-border" />
          </motion.div>

          {/* Sign up link */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.35 }}
          >
            <Link
              href="/signup"
              className="flex w-full items-center justify-center gap-2 rounded-full border border-border bg-card px-6 py-3.5 font-display text-sm font-medium tracking-tight text-foreground transition-all duration-150 hover:border-accent/40 hover:bg-accent/5"
            >
              Request access
              <PiArrowRight className="size-4 text-muted-foreground" />
            </Link>
          </motion.div>

          {/* HIPAA notice */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.5 }}
            className="mt-8 flex items-start gap-2.5"
          >
            <PiShieldCheck className="mt-0.5 size-3.5 flex-shrink-0 text-muted-foreground/60" />
            <p className="font-sans text-[10px] leading-relaxed text-muted-foreground/60">
              This system processes Protected Health Information (PHI) under
              HIPAA. All access is monitored, logged, and subject to audit.
              Unauthorised access is a federal offence.
            </p>
          </motion.div>
        </div>
      </div>

    </div>
  );
}
