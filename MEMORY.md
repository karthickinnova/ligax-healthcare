# MEMORY.md — Project Decision Log

This file records architectural decisions and their rationale. Update this whenever a significant decision is made.

---

## 2024-01 — Initial Architecture

### Decision: pnpm + Turborepo Monorepo
**Why**: A monorepo ensures that `@ligax/types` — the shared TypeScript contract between frontend and backend-adjacent code — is enforced at compile time. TypeScript strict mode across all packages means a schema change in `Patient` propagates as a type error everywhere that touches patients. For a clinical system, silent type mismatches (e.g., displaying the wrong blood pressure unit) are unacceptable.

**Alternatives considered**:
- Separate repos: rejected because keeping types in sync manually is error-prone
- Nx: feature-rich but heavier; Turborepo is simpler for this team size
- Lerna: legacy; Turborepo has better caching and simpler config

### Decision: Next.js 15 App Router + Turbopack
**Why**: App Router enables React Server Components, which means patient lists and vitals can be fetched server-side without client-side waterfalls. Turbopack provides sub-100ms HMR in development. The combination is the current best practice for production Next.js apps.

**Alternatives considered**:
- Vite + React: no SSR; worse for SEO and initial load (matters for login page)
- Remix: good but smaller ecosystem; Next.js has better Vercel/AWS integration
- Pages Router: legacy; no RSC support

### Decision: Python FastAPI for Backend
**Why**: FastAPI is the fastest Python web framework (comparable to Node.js), is async-native, and auto-generates OpenAPI documentation. Python is required because the clinical AI pipeline will use PyTorch/Hugging Face models that are Python-native. Keeping the backend Python avoids a language bridge.

**Alternatives considered**:
- Node.js/Express: rejected because clinical ML libraries are Python-native
- Django: synchronous by default; FastAPI's async is better for concurrent vitals streaming
- Flask: no async, no built-in data validation

### Decision: Tailwind CSS v4 (CSS-first)
**Why**: Tailwind v4 uses `@theme inline` for CSS-custom-property-based configuration, which means design tokens live in CSS and are accessible to both Tailwind classes and inline styles. OKLCH support is native. No JavaScript config file to maintain.

**Alternatives considered**:
- Tailwind v3: no CSS-first config, no native OKLCH
- CSS Modules: good but verbose; no utility class ecosystem
- Styled Components: runtime overhead, no static extraction

### Decision: Neon Orange Accent (`oklch(0.72 0.20 35)`)
**Why**: The brand override from product design. Neon orange is more distinctive than the lime green in Design.md, and better differentiates LigaX Healthcare from other clinical SaaS products. OKLCH ensures the orange is vibrant and perceptually consistent across display types (sRGB and P3).

**Note**: Design.md uses lime green. All implementations use neon orange. If Design.md is ever updated, the CSS token `--accent` is the single source of truth.

### Decision: JWT Access Tokens (30-minute expiry)
**Why**: Short-lived tokens limit the blast radius of a stolen token. In a clinical environment, clinicians log in, do their work, and log out. 30 minutes covers a typical patient interaction without leaving sessions open indefinitely.

**Trade-off**: Requires refresh token implementation for long shift coverage. TODO: implement refresh tokens with `httpOnly` cookie storage.

### Decision: Pydantic v2 for Backend Validation
**Why**: Pydantic v2 has a Rust core validator — 5–50x faster than v1. For an API that may process hundreds of vitals updates per minute during a busy ICU shift, validation performance matters. pydantic-settings provides type-safe env var loading.

---

## Design System Decisions

### OKLCH Color System
All colors are defined in OKLCH for perceptual uniformity. OKLCH `L` (lightness), `C` (chroma), and `H` (hue) are independent — changing one doesn't affect the others. This makes it easy to create consistent dark mode variants.

### Font Trio
- **Space Grotesk**: strong, geometric — good for dashboard headers and KPI numbers at large sizes
- **Plus Jakarta Sans**: humanist, readable at small sizes — good for body text, labels
- **Geist Mono**: tabular figures, clear zero/O distinction — essential for clinical numeric data (vitals, dosages)

### Spring Motion (not duration-based)
Clinical dashboards have rapid state transitions (vitals updating, alerts firing). Spring physics feel natural because they respond to interruption — if a value changes while animating, the spring adjusts momentum correctly. Duration-based tweens "snap" when interrupted.

---

## HIPAA Compliance Decisions

### Audit Middleware at HTTP Layer
Every HTTP request is logged by middleware, not by individual route handlers. This ensures the audit trail cannot be bypassed by a developer forgetting to add logging to a new route. The middleware is the default; opting out requires explicit exemption.

### No PHI in Request Logs
HTTP middleware logs method, path, status, and duration — not request bodies. PHI-level audit records (which patient was accessed) are written by `AuditService` at the service layer, where the data is structured and controlled.

### AI Suggestions Always Pending-Review
AI diagnostic suggestions are created with `status: "pending-review"` and cannot be directly applied to a patient record without an explicit physician action. This is a hard architectural constraint, not a UI convention. The data model enforces it.

---

## Monorepo Structure Rationale

```
packages/types/    — TypeScript interfaces only, no runtime code
packages/ui/       — React components with zero business logic
packages/config/   — Shared tsconfig, no runtime code
```

Packages contain no business logic. Business logic lives in apps. This prevents the packages from becoming a "utils dumping ground" that creates hidden coupling between apps.
