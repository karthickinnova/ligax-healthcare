# HIPAA Compliance — LigaX Healthcare

This document outlines the HIPAA Technical Safeguard controls implemented in LigaX Healthcare and the checklist for ongoing compliance validation.

---

## HIPAA Technical Safeguard Requirements

### Access Controls (§164.312(a)(1))

- [x] Unique user identification — every user has a UUID-based `user_id`
- [x] Role-based access control (RBAC) — roles: `physician`, `nurse`, `radiologist`, `pharmacist`, `admin`
- [x] Automatic logoff — JWT tokens expire after 30 minutes (configurable)
- [x] Encryption and decryption — TLS required in transit (enforced in production)
- [ ] Emergency access procedure — TODO: break-glass access for critical situations

### Audit Controls (§164.312(b))

- [x] Every HTTP request logged by `audit_middleware` with request ID, method, path, status, IP
- [x] PHI access logged at service layer via `AuditService`
- [x] `X-Request-ID` header on all responses for distributed tracing
- [x] Audit log is append-only (no update/delete routes on `/api/v1/audit`)
- [ ] Long-term audit log retention — TODO: configure log archival (minimum 6 years per HIPAA)
- [ ] Tamper-evident log storage — TODO: WORM storage or cryptographic chaining

### Integrity Controls (§164.312(c)(1))

- [x] Pydantic schema validation on all API inputs
- [x] TypeScript strict mode + Zod validation on frontend inputs
- [x] AI diagnostic suggestions are never auto-applied (always `pending-review`)
- [ ] Data checksums for stored records — TODO: implement for production database

### Transmission Security (§164.312(e)(1))

- [x] CORS restricted to known origins (`ALLOWED_ORIGINS` env var)
- [x] JWT authentication for all PHI endpoints
- [ ] TLS enforcement — TODO: configure in production reverse proxy (nginx/ALB)
- [ ] HSTS headers — TODO: `Strict-Transport-Security: max-age=31536000; includeSubDomains`

---

## Data Handling Rules

### What Is PHI in This System

Protected Health Information (PHI) includes any data that can identify a patient AND relates to health:
- Patient name, MRN, date of birth, gender
- Admission dates, ward/bed assignments
- Diagnosis, vital signs, lab results
- Clinical orders and their results
- AI diagnostic suggestions tied to a patient

### Logging Rules

**NEVER log:**
- Patient names or MRNs
- Dates of birth
- Free-text clinical notes
- Passwords, tokens, or secret keys
- Raw request/response bodies containing PHI

**ALWAYS log:**
- `user_id` (UUID — not name)
- `resource_type` and `resource_id` (opaque identifiers)
- Action performed (e.g., `READ_PATIENT`, `CREATE_ORDER`)
- Timestamp (UTC)
- Client IP address
- Session ID

### AI and PHI

- AI model inputs must be de-identified before leaving the hospital network
- LLM provider must have a signed HIPAA Business Associate Agreement (BAA)
- All AI outputs are watermarked with `model_version` for reproducibility
- AI suggestions require physician review — never auto-applied
- AI inference logs are part of the audit trail

---

## Business Associate Agreements (BAAs)

Before deploying to production, obtain BAAs from:
- [ ] Cloud provider (AWS, Azure, or GCP)
- [ ] LLM provider (Azure OpenAI or AWS Bedrock — both have BAA programs)
- [ ] Any third-party analytics or monitoring tools that receive PHI
- [ ] Email/notification providers if sending PHI

---

## Incident Response

If a PHI breach is suspected:
1. Immediately notify the Security Officer
2. Isolate affected systems — do not delete logs
3. Preserve all audit logs with timestamps
4. Assess scope: which patient records, how many, what data elements
5. Notify HHS within 60 days of discovery (if >500 individuals affected, notify media too)
6. Document the breach in the incident register

---

## Workforce Training Checklist

All staff accessing LigaX Healthcare must complete:
- [ ] HIPAA Privacy Rule training (annual)
- [ ] HIPAA Security Rule training (annual)
- [ ] LigaX Healthcare data handling policy acknowledgment
- [ ] Incident reporting procedure training
- [ ] Phishing/social engineering awareness (annual)

---

## Minimum Necessary Standard

The system implements "minimum necessary" access by role:

| Role | PHI Access |
|---|---|
| `physician` | Full patient records in assigned department |
| `nurse` | Patient demographics + vitals + orders in assigned ward |
| `radiologist` | Imaging orders and results only |
| `pharmacist` | Medication orders only |
| `admin` | No PHI — audit logs and user management only |

---

## Compliance Review Schedule

| Review | Frequency |
|---|---|
| Access control audit | Quarterly |
| Audit log review | Monthly |
| Risk assessment | Annual |
| BAA review | Annual |
| Penetration test | Annual |
| Staff training | Annual |
