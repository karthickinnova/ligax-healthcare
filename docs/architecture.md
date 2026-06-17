# LigaX Healthcare — Architecture

## Overview

LigaX Healthcare is a clinical intelligence platform built as a pnpm + Turbopack monorepo. It is designed for multi-specialty hospitals requiring HIPAA-compliant EMR, real-time vitals monitoring, AI-assisted diagnostics, and complete audit trails.

---

## Monorepo Structure

```
diagnotica-ai/
├── apps/
│   ├── ligax-healthcare-ui/        # Next.js 15 frontend
│   └── ligax-healthcare-backend/   # Python FastAPI backend
├── packages/
│   ├── ui/                         # Shared React components
│   ├── types/                      # Shared TypeScript types
│   └── config/                     # Shared tsconfig, eslint
├── docs/                           # Architecture, API, HIPAA docs
├── turbo.json                      # Turborepo task graph
└── pnpm-workspace.yaml             # pnpm workspace config
```

**Why a monorepo?**
- Shared types (`@ligax/types`) ensure the frontend and backend speak the same data contracts
- Atomic commits across frontend + backend for feature work
- Turbopack caches build outputs intelligently — only rebuild changed packages
- Single `pnpm install` for all dependencies

---

## Frontend — Next.js 15

| Concern | Choice | Rationale |
|---|---|---|
| Framework | Next.js 15 App Router | RSC, streaming, built-in image optimization |
| Bundler | Turbopack | 10–700x faster than Webpack for HMR |
| React | React 19 | Concurrent features, Actions, use() hook |
| Styling | Tailwind CSS v4 | CSS-first config, OKLCH support, zero-runtime |
| Animation | Framer Motion v12 | Spring physics, layout animations |
| Forms | React Hook Form + Zod | Type-safe validation, no re-renders on keystroke |
| State | Zustand | Minimal, non-opinionated global state |
| Tables | TanStack Table v8 | Headless, virtualized for large patient lists |
| Charts | Recharts | Composable, responsive vitals charts |

### App Router Structure

```
src/app/
├── layout.tsx              # Root layout: fonts, ThemeProvider, HIPAA banner
├── page.tsx                # Landing/login page
└── (platform)/             # Authenticated shell
    ├── layout.tsx          # Sidebar + TopBar shell
    └── dashboard/page.tsx  # Clinical overview
```

### Design System

The LigaX design system uses:
- **Brand color**: Neon Orange `oklch(0.72 0.20 35)` — used for accents, CTAs, live indicators
- **Font trio**: Space Grotesk (display/headings) + Plus Jakarta Sans (body) + Geist Mono (data/code)
- **OKLCH color tokens**: perceptually uniform, supports P3 gamut
- **Spring motion**: calibrated spring configs (no duration-based tweens for interactive elements)
- **Radius scale**: 0.75rem base, scaled via CSS calc()

---

## Backend — FastAPI

| Concern | Choice | Rationale |
|---|---|---|
| Framework | FastAPI | Async-native, auto OpenAPI docs, Pydantic integration |
| Runtime | Python 3.11+ | Pattern matching, exception groups, performance |
| Validation | Pydantic v2 | Rust-core validation, 5–50x faster than v1 |
| Settings | pydantic-settings | Type-safe env var loading |
| Auth | python-jose + passlib | JWT (HS256) + bcrypt hashing |
| HTTP client | httpx | Async-capable for external AI API calls |

### API Routes

```
/api/health              — Health check
/api/v1/patients/        — Patient CRUD
/api/v1/vitals/{id}     — Vital signs by patient
/api/v1/orders/{id}     — Clinical orders by patient
/api/v1/diagnostics/{id}— AI differential suggestions
/api/v1/audit/          — Audit log (read-only via API)
```

---

## HIPAA Compliance Approach

### Audit Trail
Every HTTP request is logged by `audit_middleware` in `main.py`:
- Request ID (UUID)
- Method + path
- Status code
- Response duration
- Client IP

PHI access at the service level is additionally logged by `AuditService`.

### What Is Never Logged
- Patient names, DOBs, or MRNs in log messages
- Passwords or tokens
- Free-text clinical notes that may contain PII
- Raw request/response bodies

### Session Security
- Short-lived JWT access tokens (30 min default)
- Tokens never stored in `localStorage` — use `httpOnly` cookies in production
- Every session is associated with a unique `session_id` for audit correlation

### Data in Transit
- HTTPS enforced in production (TLS 1.2+)
- CORS restricted to known origins
- HSTS headers required in production

---

## CRDT Offline-First Strategy (Outline)

For clinical environments with intermittent connectivity (ward rounds, ED):

1. **Local-first storage**: IndexedDB via Dexie.js for patient data cache
2. **CRDT conflict resolution**: Yjs or Automerge for concurrent edits (e.g., two nurses updating vitals simultaneously)
3. **Sync protocol**: Delta-state CRDT sync over WebSocket when online; queue writes offline
4. **Conflict policy**: Last-write-wins for vitals (timestamp authoritative); manual merge for orders
5. **Audit**: Offline writes carry a `pending_sync` flag; committed to server audit log on sync

---

## AI Diagnostics Pipeline (Outline)

```
Clinical Data → De-identification → Prompt Construction → LLM API Call
     ↓                                                         ↓
Audit Log ←──────────── AI Response ──────────→ Physician Review Queue
                                                       ↓
                                              Accept / Reject / Modify
                                                       ↓
                                              Finalized Clinical Record
```

**Key principles:**
- AI suggestions are never auto-applied — always pending physician review
- Model version is pinned and logged with every suggestion
- De-identification happens before any data leaves the hospital network
- HIPAA BAA required with LLM provider (Azure OpenAI, AWS Bedrock, etc.)

---

## Security Model

### RBAC Roles

| Role | Access |
|---|---|
| `physician` | Full patient read/write, order create, AI review |
| `nurse` | Patient read, vitals write, orders read |
| `radiologist` | Imaging orders, imaging results |
| `pharmacist` | Medication orders |
| `admin` | User management, audit log read |

### JWT Claims
```json
{
  "sub": "user-uuid",
  "role": "physician",
  "department": "cardiology",
  "exp": 1700000000
}
```

---

## Performance Budgets

| Metric | Target |
|---|---|
| LCP (Largest Contentful Paint) | < 1.8s on 4G |
| FID / INP | < 100ms |
| CLS | < 0.05 |
| JS bundle (initial) | < 200KB gzipped |
| API p95 response | < 200ms |
| Vitals list (1000 rows) | < 16ms render via virtualization |

---

## Development Workflow

```bash
# Install all dependencies
pnpm install

# Start all apps in parallel (Turbopack)
pnpm dev

# Frontend only
pnpm --filter ligax-healthcare-ui dev

# Backend only
pnpm --filter ligax-healthcare-backend dev

# Build everything
pnpm build

# Type check
pnpm type-check

# Lint
pnpm lint
```
