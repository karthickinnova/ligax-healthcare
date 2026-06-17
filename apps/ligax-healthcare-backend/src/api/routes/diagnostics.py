from fastapi import APIRouter
from pydantic import BaseModel
import uuid
from datetime import datetime

router = APIRouter()


class DiagnosticSuggestionOut(BaseModel):
    id: str
    patient_id: str
    condition: str
    confidence: float
    supporting_evidence: list[str]
    status: str
    generated_at: str


@router.get("/{patient_id}", response_model=list[DiagnosticSuggestionOut])
async def get_differential_suggestions(patient_id: str):
    return [
        DiagnosticSuggestionOut(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            condition="Atrial Fibrillation",
            confidence=0.87,
            supporting_evidence=["HR irregularity", "ECG changes", "Patient history"],
            status="pending-review",
            generated_at=datetime.utcnow().isoformat(),
        )
    ]
