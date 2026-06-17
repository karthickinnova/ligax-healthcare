"""HIPAA Audit Service — records all PHI access and mutations."""

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional, Dict, Any
import uuid
import logging

logger = logging.getLogger(__name__)


@dataclass
class AuditRecord:
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    user_id: str = ""
    user_role: str = ""
    action: str = ""
    resource_type: str = ""
    resource_id: str = ""
    ip_address: str = ""
    session_id: str = ""
    patient_id: Optional[str] = None
    change_details: Optional[Dict[str, Any]] = None


class AuditService:
    """
    In-memory audit service for development.
    Production: replace with durable write-ahead log (PostgreSQL, CloudWatch, SIEM).
    """

    def __init__(self) -> None:
        self._log: list[AuditRecord] = []

    def record(
        self,
        user_id: str,
        user_role: str,
        action: str,
        resource_type: str,
        resource_id: str,
        ip_address: str,
        session_id: str,
        patient_id: Optional[str] = None,
        change_details: Optional[Dict[str, Any]] = None,
    ) -> AuditRecord:
        entry = AuditRecord(
            user_id=user_id,
            user_role=user_role,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            ip_address=ip_address,
            session_id=session_id,
            patient_id=patient_id,
            change_details=change_details,
        )
        self._log.append(entry)
        logger.info(
            "audit",
            extra={
                "audit_id": entry.id,
                "user_id": entry.user_id,
                "action": entry.action,
                "resource": f"{entry.resource_type}/{entry.resource_id}",
            },
        )
        return entry

    def get_all(self, limit: int = 100) -> list[AuditRecord]:
        return self._log[-limit:]

    def get_by_patient(self, patient_id: str) -> list[AuditRecord]:
        return [r for r in self._log if r.patient_id == patient_id]


audit_service = AuditService()
