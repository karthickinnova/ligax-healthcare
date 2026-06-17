from fastapi import APIRouter
from pydantic import BaseModel
from datetime import datetime
import uuid

router = APIRouter()


class AuditEntryOut(BaseModel):
    id: str
    timestamp: str
    user_id: str
    action: str
    resource_type: str
    resource_id: str
    ip_address: str


AUDIT_LOG: list[AuditEntryOut] = []


@router.get("/", response_model=list[AuditEntryOut])
async def list_audit_entries(limit: int = 50):
    return AUDIT_LOG[:limit]
