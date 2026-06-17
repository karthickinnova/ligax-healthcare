from fastapi import APIRouter
from pydantic import BaseModel
from datetime import datetime
import uuid

router = APIRouter()


class OrderOut(BaseModel):
    id: str
    patient_id: str
    type: str
    description: str
    status: str
    priority: str
    ordered_at: str


@router.get("/{patient_id}", response_model=list[OrderOut])
async def get_patient_orders(patient_id: str):
    return [
        OrderOut(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            type="lab",
            description="Complete Blood Count (CBC)",
            status="pending",
            priority="routine",
            ordered_at=datetime.utcnow().isoformat(),
        )
    ]
