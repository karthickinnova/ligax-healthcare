from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import uuid

router = APIRouter()


class PatientOut(BaseModel):
    id: str
    mrn: str
    first_name: str
    last_name: str
    status: str
    ward: str
    bed_number: str


MOCK_PATIENTS = [
    PatientOut(id=str(uuid.uuid4()), mrn="MRN-001", first_name="Jane", last_name="Doe",
               status="stable", ward="Cardiology", bed_number="4A"),
    PatientOut(id=str(uuid.uuid4()), mrn="MRN-002", first_name="John", last_name="Smith",
               status="critical", ward="ICU", bed_number="1B"),
]


@router.get("/", response_model=list[PatientOut])
async def list_patients(status: Optional[str] = None):
    if status:
        return [p for p in MOCK_PATIENTS if p.status == status]
    return MOCK_PATIENTS


@router.get("/{patient_id}", response_model=PatientOut)
async def get_patient(patient_id: str):
    patient = next((p for p in MOCK_PATIENTS if p.id == patient_id), None)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient
