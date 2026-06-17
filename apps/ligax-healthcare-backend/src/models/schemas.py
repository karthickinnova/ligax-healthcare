"""Shared Pydantic schemas for LigaX Healthcare API."""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class PatientBase(BaseModel):
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: str
    gender: str
    status: str
    ward: str
    bed_number: str


class PatientOut(PatientBase):
    id: str
    admitted_at: str
    attending_physician_id: str
    primary_diagnosis: Optional[str] = None


class VitalSignsOut(BaseModel):
    id: str
    patient_id: str
    recorded_at: str
    recorded_by_id: str
    heart_rate: int
    systolic_bp: int
    diastolic_bp: int
    temperature: float
    oxygen_saturation: float
    respiratory_rate: int
    pain_score: Optional[int] = None


class ClinicalOrderOut(BaseModel):
    id: str
    patient_id: str
    type: str
    description: str
    status: str
    priority: str
    ordered_by_id: str
    ordered_at: str
    completed_at: Optional[str] = None
    result: Optional[str] = None


class DiagnosticSuggestionOut(BaseModel):
    id: str
    patient_id: str
    generated_at: str
    model_version: str
    condition: str
    confidence: float = Field(ge=0.0, le=1.0)
    supporting_evidence: List[str]
    status: str
    reviewed_by_id: Optional[str] = None
    reviewed_at: Optional[str] = None


class AuditEntryOut(BaseModel):
    id: str
    timestamp: str
    user_id: str
    user_role: str
    action: str
    resource_type: str
    resource_id: str
    ip_address: str
    session_id: str
    patient_id: Optional[str] = None


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
