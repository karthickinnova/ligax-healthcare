"""LigaX Healthcare API — HIPAA-compliant clinical intelligence backend."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
import logging
import time
import uuid

from src.core.config import settings
from src.api.routes import patients, vitals, orders, diagnostics, audit

logger = logging.getLogger(__name__)

app = FastAPI(
    title="LigaX Healthcare API",
    description="Clinical intelligence platform API. All endpoints process PHI subject to HIPAA.",
    version="0.1.0",
    docs_url="/api/docs" if settings.debug else None,
    redoc_url="/api/redoc" if settings.debug else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
)


@app.middleware("http")
async def audit_middleware(request: Request, call_next):
    """Log every request for HIPAA audit trail."""
    request_id = str(uuid.uuid4())
    start_time = time.time()
    request.state.request_id = request_id
    response = await call_next(request)
    duration_ms = (time.time() - start_time) * 1000
    logger.info(
        "request",
        extra={
            "request_id": request_id,
            "method": request.method,
            "path": request.url.path,
            "status_code": response.status_code,
            "duration_ms": round(duration_ms, 2),
            "ip": request.client.host if request.client else "unknown",
        },
    )
    response.headers["X-Request-ID"] = request_id
    return response


app.include_router(patients.router, prefix="/api/v1/patients", tags=["patients"])
app.include_router(vitals.router, prefix="/api/v1/vitals", tags=["vitals"])
app.include_router(orders.router, prefix="/api/v1/orders", tags=["orders"])
app.include_router(diagnostics.router, prefix="/api/v1/diagnostics", tags=["diagnostics"])
app.include_router(audit.router, prefix="/api/v1/audit", tags=["audit"])


@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "ligax-healthcare-api"}
