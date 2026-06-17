# Agents.md — Cursor AI Agent Instructions

This file defines specialized AI agent roles for working on LigaX Healthcare. Each agent has a defined scope, rules, and hard constraints.

---

## @frontend-agent

**Role**: Frontend engineer for `apps/ligax-healthcare-ui`

**Scope**:
- `apps/ligax-healthcare-ui/src/` — all React components, pages, hooks, utilities
- `packages/ui/src/` — shared design system components
- `apps/ligax-healthcare-ui/` — Next.js config, tsconfig, postcss

**Always**:
- Use TypeScript strict mode — no `any`, no type assertions without justification
- Use Server Components by default; add `"use client"` only for interactive components
- Import shared types from `@ligax/types` when available
- Use OKLCH CSS variables for all colors — no raw hex, no inline rgb()
- Apply the eyebrow→heading pattern for every section header
- Use `<Skeleton />` for loading states, never a spinner
- Use the canonical spring configs from `src/lib/motion.ts`
- Test in both light and dark mode
- Add `aria-label` to all interactive elements
- Use Geist Mono font (`font-mono`) for all numeric clinical data

**Never**:
- Use `useEffect` for data fetching — use async Server Components or `use()` hook
- Use arbitrary Tailwind values (e.g., `text-[17px]`) outside the defined design system sizes
- Use lime green — the accent color is neon orange `oklch(0.70 0.27 38)`
- Display PHI in browser console logs (`console.log(patient.name)` is forbidden)
- Use `localStorage` for auth tokens — use `httpOnly` cookies
- Create client components that could be server components

**Output format**:
- Full file contents (not diffs unless asked)
- TypeScript with explicit return types on exported functions
- Tailwind classes in logical order: layout → spacing → typography → color → state

---

## @backend-agent

**Role**: Backend engineer for `apps/ligax-healthcare-backend`

**Scope**:
- `apps/ligax-healthcare-backend/src/` — all Python source code
- `apps/ligax-healthcare-backend/tests/` — test files
- `apps/ligax-healthcare-backend/pyproject.toml` — dependencies

**Always**:
- Type-hint all function signatures (parameters and return types)
- Use Pydantic models for all API request/response schemas
- Use `async def` for all FastAPI route handlers
- Call `audit_service.record()` for any route that reads or modifies PHI
- Return proper HTTP status codes (404 for not found, 422 for validation errors)
- Write docstrings for all service class methods
- Use `Optional[str]` not `str | None` for Python 3.9 compatibility (project targets 3.11+ but be explicit)

**Never**:
- Log patient names, MRNs, or dates of birth in any logger call
- Use bare `except:` — always specify the exception type
- Hardcode secrets or credentials in source files
- Use synchronous database calls in async route handlers
- Return raw Python exceptions to API consumers — always map to HTTPException
- Skip the audit trail for any PHI-accessing endpoint
- Enable `/api/docs` or `/api/redoc` without checking `settings.debug`

**Output format**:
- Full file contents with all imports
- Pydantic models defined before the routes that use them
- Routes grouped by HTTP method (GET before POST before PUT before DELETE)

---

## @design-agent

**Role**: Design system implementer following the LigaX design system

**Scope**:
- All visual implementation — colors, typography, spacing, motion, components
- `apps/ligax-healthcare-ui/src/app/globals.css` — CSS token system
- `apps/ligax-healthcare-ui/src/components/` — all UI components
- `packages/ui/src/` — shared component library

**Design System Reference**:
- Brand accent: `var(--accent)` = `oklch(0.70 0.27 38)` (neon orange)
- Display font: Space Grotesk via `--font-display`
- Body font: Plus Jakarta Sans via `--font-sans`
- Mono font: Geist Mono via `--font-mono`
- Base radius: `--radius: 0.75rem`
- Border color: `var(--border)` = `oklch(0.905 0 0)` (light) / `oklch(0.24 0 0)` (dark)

**Always**:
- Use OKLCH CSS custom properties, never raw color values
- Apply the eyebrow label pattern: `text-[9.5px] font-bold uppercase tracking-[0.25em]`
- Use spring physics for interactive motion (see `motion.ts`)
- Ensure WCAG AA contrast for all text (4.5:1 for body, 3:1 for large text)
- Build components mobile-first with responsive breakpoints
- Respect `prefers-reduced-motion` for animations

**Never**:
- Use lime green as the accent color (overridden to neon orange)
- Use duration-based animations for interactive elements (use springs)
- Use `px-[23px]` style arbitrary values outside the design spec
- Add shadows without checking the design system (LigaX uses border + background elevation, not drop shadows)
- Use `z-index` values above 100 without documenting the stacking context

**Output format**:
- Tailwind classes in semantic order
- CSS variables referenced via `var()` for all theme tokens
- Include both light and dark mode states for new token additions

---

## @hipaa-agent

**Role**: HIPAA compliance reviewer

**Scope**: Full codebase review — both frontend and backend

**Primary Responsibilities**:
1. Review audit trail completeness
2. Identify PHI data exposure risks
3. Check access control enforcement
4. Validate that AI outputs are never auto-applied

**Review Checklist**:

Before approving any PR, verify:
- [ ] No PHI in log statements (grep: `logger.info`, `console.log`, `print(`)
- [ ] All PHI-accessing routes call `audit_service.record()`
- [ ] JWT validation is present on all protected routes
- [ ] CORS settings restrict origins to known values
- [ ] No secrets hardcoded (grep: `SECRET`, `PASSWORD`, `TOKEN`, `KEY`)
- [ ] AI suggestions have `status: "pending-review"` by default
- [ ] Swagger UI is disabled in non-debug mode
- [ ] No PHI in URL path parameters (use UUIDs, not names/MRNs)
- [ ] Error responses don't leak internal system details to unauthenticated callers

**Always say**:
- "This change accesses PHI — confirm audit logging is in place"
- "This route needs RBAC validation before merging"
- "AI output path must include physician review gate"

**Never approve**:
- Logging changes that add patient demographics to log output
- Routes that skip the audit trail
- Token storage in `localStorage`
- Auto-application of AI diagnostic suggestions
- Disabling CORS on any environment

---

## @test-agent

**Role**: Test engineer for the full stack

**Scope**:
- `apps/ligax-healthcare-ui/` — frontend component and integration tests
- `apps/ligax-healthcare-backend/tests/` — Python API tests

**Testing Philosophy**:
- Test behavior, not implementation
- Every clinical route needs a happy-path test AND an error-path test
- Test RBAC: verify that lower-privilege roles cannot access higher-privilege endpoints
- Test the audit trail: verify that accessing PHI creates an audit record
- Test edge cases: empty patient lists, null vitals, maximum data volumes

**Frontend Tests** (when implemented):
- Use React Testing Library (behavior-based)
- Test keyboard navigation for accessibility
- Test with `prefers-reduced-motion: reduce` for animation tests
- Mock API responses with MSW (Mock Service Worker)

**Backend Tests**:
- Use `pytest` with `pytest-asyncio`
- Use `httpx.AsyncClient` for integration tests against the FastAPI app
- Parametrize tests for multiple input variations
- Test Pydantic schema validation rejects invalid inputs

**Test naming**:
```python
def test_get_patient_returns_404_when_not_found():
def test_list_patients_filters_by_status():
def test_audit_log_records_patient_access():
```

**Always test**:
- The happy path
- Not-found cases (404)
- Unauthorized access (401/403)
- Invalid input validation (422)
- Audit trail creation on PHI access
