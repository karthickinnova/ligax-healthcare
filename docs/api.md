# LigaX Healthcare API Reference

Base URL: `http://localhost:8000` (development)

All endpoints that access PHI require a valid `Authorization: Bearer <token>` header.
Every response includes an `X-Request-ID` header for tracing.

---

## Health

### GET /api/health

Returns service health status.

**Response 200**
```json
{
  "status": "healthy",
  "service": "ligax-healthcare-api"
}
```

---

## Patients

### GET /api/v1/patients/

List all patients. Optionally filter by status.

**Query Parameters**
| Parameter | Type | Description |
|---|---|---|
| `status` | string | Filter by patient status: `stable`, `critical`, `observation`, `discharged` |

**Response 200**
```json
[
  {
    "id": "uuid",
    "mrn": "MRN-001",
    "first_name": "Jane",
    "last_name": "Doe",
    "status": "stable",
    "ward": "Cardiology",
    "bed_number": "4A"
  }
]
```

### GET /api/v1/patients/{patient_id}

Get a single patient by ID.

**Path Parameters**
| Parameter | Type | Description |
|---|---|---|
| `patient_id` | string (UUID) | Patient unique identifier |

**Response 200** — PatientOut object

**Response 404**
```json
{ "detail": "Patient not found" }
```

---

## Vitals

### GET /api/v1/vitals/{patient_id}

Get vital signs history for a patient.

**Path Parameters**
| Parameter | Type | Description |
|---|---|---|
| `patient_id` | string (UUID) | Patient unique identifier |

**Response 200**
```json
[
  {
    "id": "uuid",
    "patient_id": "uuid",
    "recorded_at": "2024-01-01T12:00:00",
    "heart_rate": 72,
    "systolic_bp": 120,
    "diastolic_bp": 80,
    "temperature": 37.0,
    "oxygen_saturation": 98.5,
    "respiratory_rate": 16
  }
]
```

---

## Orders

### GET /api/v1/orders/{patient_id}

Get clinical orders for a patient.

**Response 200**
```json
[
  {
    "id": "uuid",
    "patient_id": "uuid",
    "type": "lab",
    "description": "Complete Blood Count (CBC)",
    "status": "pending",
    "priority": "routine",
    "ordered_at": "2024-01-01T10:00:00"
  }
]
```

**Order types**: `lab`, `imaging`, `medication`, `procedure`, `consult`

**Order statuses**: `pending`, `in-progress`, `completed`, `cancelled`

**Order priorities**: `routine`, `urgent`, `stat`

---

## AI Diagnostics

### GET /api/v1/diagnostics/{patient_id}

Get AI-generated differential diagnosis suggestions for a patient.

**IMPORTANT**: All suggestions are `pending-review` and require attending physician sign-off before any clinical action.

**Response 200**
```json
[
  {
    "id": "uuid",
    "patient_id": "uuid",
    "condition": "Atrial Fibrillation",
    "confidence": 0.87,
    "supporting_evidence": [
      "HR irregularity",
      "ECG changes",
      "Patient history"
    ],
    "status": "pending-review",
    "generated_at": "2024-01-01T12:00:00"
  }
]
```

**Confidence**: Float between 0.0 and 1.0 — never interpret as a probability without clinical context.

**Suggestion statuses**: `pending-review`, `accepted`, `rejected`

---

## Audit

### GET /api/v1/audit/

List audit log entries. Returns most recent entries.

**Query Parameters**
| Parameter | Type | Default | Description |
|---|---|---|---|
| `limit` | integer | 50 | Maximum entries to return |

**Response 200**
```json
[
  {
    "id": "uuid",
    "timestamp": "2024-01-01T12:00:00Z",
    "user_id": "uuid",
    "action": "READ_PATIENT",
    "resource_type": "patient",
    "resource_id": "uuid",
    "ip_address": "10.0.0.1"
  }
]
```

**Access**: Restricted to `admin` role in production.

---

## Error Responses

All error responses follow this shape:

```json
{
  "detail": "Human-readable error message"
}
```

| Status | Meaning |
|---|---|
| 400 | Bad request — invalid parameters |
| 401 | Unauthorized — missing or invalid token |
| 403 | Forbidden — insufficient role permissions |
| 404 | Resource not found |
| 422 | Validation error — request body schema mismatch |
| 500 | Internal server error |

---

## Interactive Docs

When `DEBUG=true`, interactive API docs are available at:
- Swagger UI: `http://localhost:8000/api/docs`
- ReDoc: `http://localhost:8000/api/redoc`

**These endpoints are disabled in production.**
