# CLAUDE.md — LigaX Healthcare

This file is read by Claude Code at the start of every session. Follow everything here precisely.

---

## Project Overview

**LigaX Healthcare** is a HIPAA-compliant clinical intelligence platform for multi-specialty hospitals. It provides:
- Electronic Medical Records (EMR) with real-time vitals monitoring
- AI-assisted differential diagnosis (physician review required)
- Clinical order management (lab, imaging, medications, procedures)
- Complete HIPAA audit trail for all PHI access
- Offline-capable architecture for clinical environments

**Stack**: Next.js 15 + Turbopack + React 19 + Tailwind CSS v4 + FastAPI + Python 3.11+

**Monorepo**: pnpm workspaces + Turborepo

---

## Karpathy's Laws for Development

These principles from Andrej Karpathy apply to all development on this system. They are especially important because this is a healthcare AI system where mistakes have real patient safety consequences.

### 1. "Don't be a hero"
Make small, verifiable incremental changes. One feature at a time. One commit per logical change. Do not make sweeping refactors across the entire codebase in a single session. In healthcare software, a heroic rewrite that breaks something is far worse than a gradual improvement.

### 2. "Neural networks want to learn" → AI outputs require verification
The clinical AI wants to help — but trust it only after physician review. Never expose AI suggestions directly to patients. Never auto-apply AI differential suggestions. Every AI output in this system has `status: "pending-review"` until a licensed physician explicitly accepts it. The model is a tool, not an authority.

### 3. "Don't touch working code"
If a component renders correctly, a route returns valid data, or a middleware logs accurately — do not touch it without a clear, documented reason. Working HIPAA audit code is especially sacred. Breaking the audit trail could create a compliance violation.

### 4. "Read the error message"
Read the full stack trace before forming a hypothesis. Do not guess at the cause of a build error, TypeScript error, or runtime exception. Copy the exact error text into your analysis. 90% of bugs are explained by reading carefully.

### 5. "The simplest explanation is usually right"
Before assuming a complex bug, check: Is the env var set? Is the import path correct? Did pnpm install run? Is the server running? Is the port free? Occam's razor applies to debugging.

### 6. "Write it twice"
Before abstracting a component into a shared library, implement it in two different places first. You will discover the correct abstraction boundary only after seeing the duplication. Premature abstraction in a clinical system creates hidden coupling.

### 7. "Test the boundaries"
Clinical data has extreme edge cases: patients with no vitals, orders with no results, AI suggestions with 0% confidence, null MRNs, patients spanning multiple wards. Always test:
- Empty states
- Single-item lists
- Maximum data volumes (247 patients in a ward, 1000 vitals rows)
- Invalid/missing data fields

### 8. "Make it work, make it right, make it fast" — in that order
1. First: make the feature work at all (even with hardcoded mock data)
2. Second: make it correct (proper types, validation, error handling, audit logging)
3. Third: make it performant (virtualization, caching, optimistic updates)

Never optimize before it works. Never ship something that works but isn't correct for a HIPAA system.

### 9. "Sleep on it"
Critical clinical logic — audit trail writes, AI suggestion acceptance, patient record mutations — gets a second review before merging. Put a 24-hour cooling period on PRs that touch `audit_service.py`, security middleware, or auth flows. What looks correct at 2am often has a bug by morning.

### 10. "If you can't explain it, you don't understand it"
Before shipping any AI-related feature, be able to explain in plain English:
- What data was sent to the model
- What the model returned
- How the confidence score was calculated
- What the physician sees and what they must do to act on it

If you cannot explain the full chain, the feature is not ready.

### Applied to AI in Healthcare
- AI outputs are advisory — not diagnostic
- Every suggestion carries `model_version` for reproducibility
- Confidence scores are not probabilities — never present them as such to non-technical staff
- De-identify data before sending to external model APIs
- Audit every model call: input hash, output, model version, timestamp
- Never trust a model output that cannot be traced back to clinical evidence

---

## Architecture Decisions

### Why a Monorepo?
Shared types (`@ligax/types`) are the contract between frontend and backend. When a type changes, TypeScript enforces it across the entire system at compile time. This is non-negotiable for a clinical system where type mismatches could display wrong vital signs.

### Why Turbopack?
- Remote caching of build artifacts
- Parallel task execution across packages
- 10–700x faster HMR than Webpack for development velocity
- Built-in awareness of the dependency graph (only rebuild what changed)

### Why Python Backend?
- FastAPI is async-native with excellent OpenAPI generation
- Python has the richest ecosystem for clinical NLP and ML libraries
- Pydantic v2 provides Rust-core validation — fast and safe
- Medical AI research libraries (PyTorch, Hugging Face) are Python-native

### Why OKLCH for Colors?
OKLCH is perceptually uniform — equal numeric distances look equal to humans. This matters for clinical charts and severity indicators. Neon orange `oklch(0.72 0.20 35)` is the brand accent; it is vibrant and passes WCAG AA contrast on dark backgrounds.

---

## Development Workflow

```bash
# Install everything
pnpm install

# Run all apps (Turborepo parallel)
pnpm dev

# Frontend only (port 3000)
pnpm --filter ligax-healthcare-ui dev

# Backend only (port 8000)
pnpm --filter ligax-healthcare-backend dev

# Build all
pnpm build

# Type check all
pnpm type-check

# Lint all
pnpm lint

# Clean all build artifacts
pnpm clean
```

### Environment Setup

```bash
# Frontend
cp apps/ligax-healthcare-ui/.env.example apps/ligax-healthcare-ui/.env.local

# Backend
cp apps/ligax-healthcare-backend/.env.example apps/ligax-healthcare-backend/.env
```

---

## HIPAA Rules — What NEVER to Do

These are non-negotiable. Violating any of these could create a HIPAA breach.

1. **NEVER log patient names, MRNs, or dates of birth** in application logs
2. **NEVER store tokens in `localStorage`** — use `httpOnly` cookies in production
3. **NEVER hardcode `SECRET_KEY`** — always use environment variables
4. **NEVER expose the Swagger UI (`/api/docs`) in production** — `DEBUG=false` disables it
5. **NEVER auto-apply AI suggestions** — always `status: "pending-review"` until physician accepts
6. **NEVER send raw PHI to an external LLM API** — de-identify first
7. **NEVER delete audit log entries** — append-only, immutable
8. **NEVER bypass the `audit_middleware`** — every request must be logged
9. **NEVER use `SELECT *` on patient tables in production** — minimum necessary fields only
10. **NEVER commit `.env` files** — `.gitignore` is configured; verify before every commit

---

## Design System Rules

### Brand
- **Accent color**: Neon Orange `oklch(0.70 0.27 38)` (overrides any green from Design.md)
- **Accent foreground**: `oklch(0.99 0 0)` (white on orange)

### Fonts
- **Display/Headings**: Space Grotesk (`--font-display`) — `letter-spacing: -0.02em`
- **Body**: Plus Jakarta Sans (`--font-sans`)
- **Monospace/Data**: Geist Mono (`--font-mono`) — use for all numeric clinical data

### Eyebrow Pattern
Every page section starts with an eyebrow label:
```tsx
<p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/55">
  Section Label
</p>
```

### No Arbitrary Tailwind Values
Do not use `text-[17px]` or `px-[23px]`. Use the defined scale. Exceptions: the eyebrow text sizes (`text-[9.5px]`, `text-[10px]`) which are defined in the design system spec.

### Spring Motion
Use only the canonical spring configs from `src/lib/motion.ts`:
- `SPRING_HOVER` — hover state transitions
- `SPRING_ACTIVE` — press/click feedback
- `PANEL_SPRING` — panel open/close
- `POP_SPRING` — popovers, tooltips
- `SPRING_ICON` — icon animations
- `EXPO_OUT` — page-level transitions

Do not invent new spring values. If you need a new spring, document the rationale and add it to `motion.ts`.

### Loading States
Use `<Skeleton />` for data loading — never a spinner. Spinners cause layout shift; skeletons preserve layout.

---

## Code Conventions

### TypeScript
- Strict mode always (`"strict": true` in tsconfig)
- No `any` — use `unknown` and narrow
- Prefer `interface` over `type` for object shapes
- Use `const` assertions for motion configs: `as const`
- Import types explicitly: `import type { Patient } from "@/types/clinical"`

### React
- Server Components by default in Next.js App Router
- `"use client"` only when you need interactivity (hooks, event handlers)
- No `useEffect` for data fetching — use `async` Server Components or `use()` hook
- Colocate component-specific types with the component file

### Python
- Type hints everywhere — no untyped functions
- Pydantic models for all API inputs and outputs
- `async def` for all route handlers
- No bare `except:` — always specify the exception type

### File Naming
- React components: `PascalCase.tsx`
- Utilities, hooks, services: `kebab-case.ts`
- Python modules: `snake_case.py`

---

## PR Checklist — 16-Point Screen Polish

Before every PR, verify:

1. **Eyebrow labels** — every section has an uppercase tracking label
2. **Font rendering** — headings use Space Grotesk, body uses Plus Jakarta Sans, numbers use Geist Mono
3. **Color tokens** — no raw hex or rgb values; all colors use OKLCH CSS variables
4. **Accent usage** — neon orange only for: CTAs, live indicators, active nav items, key metrics
5. **Dark mode** — test in both light and dark; all colors defined in both `:root` and `.dark`
6. **Responsive layout** — test at 1280px, 1440px, and 1920px widths
7. **HIPAA banner** — visible on every authenticated page (fixed top bar)
8. **Audit logging** — every PHI access route calls `audit_service.record()`
9. **Loading states** — every data-dependent UI has a `<Skeleton />` state
10. **Empty states** — every list has an empty state (not a blank screen)
11. **Error states** — every async operation has an error boundary or error UI
12. **Accessible** — all interactive elements have `aria-label`; no color-only indicators
13. **No PHI in logs** — grep for `console.log` and `logger.info` calls before merge
14. **TypeScript zero errors** — `pnpm type-check` passes clean
15. **Lint zero errors** — `pnpm lint` passes clean
16. **No hardcoded secrets** — `grep -r "SECRET\|PASSWORD\|TOKEN" --include="*.ts" --include="*.py"` returns nothing unexpected
