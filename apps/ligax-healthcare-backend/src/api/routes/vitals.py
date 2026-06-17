from fastapi import APIRouter
from pydantic import BaseModel
from datetime import datetime
import uuid

router = APIRouter()


class VitalOut(BaseModel):
    id: str
    patient_id: str
    recorded_at: str
    heart_rate: int
    systolic_bp: int
    diastolic_bp: int
    temperature: float
    oxygen_saturation: float
    respiratory_rate: int


@router.get("/{patient_id}", response_model=list[VitalOut])
async def get_patient_vitals(patient_id: str):
    return [
        VitalOut(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            recorded_at=datetime.utcnow().isoformat(),
            heart_rate=72,
            systolic_bp=120,
            diastolic_bp=80,
            temperature=37.0,
            oxygen_saturation=98.5,
            respiratory_rate=16,
        )
    ]
