from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


MEDICAL_DISCLAIMER = (
    "This tool provides educational screening based on visual facial indicators. "
    "It is not a medical device and does not diagnose vitamin deficiencies. "
    "Consult a healthcare professional for clinical testing and diagnosis."
)


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str | None = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: UUID
    email: EmailStr
    full_name: str | None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class PatientCreate(BaseModel):
    name: str
    age: int | None = None
    notes: str | None = None


class PatientOut(BaseModel):
    id: UUID
    name: str
    age: int | None
    notes: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class SessionCreate(BaseModel):
    mode: str = "photo"
    patient_id: UUID | None = None


class SessionOut(BaseModel):
    id: UUID
    status: str
    mode: str
    expires_at: datetime
    created_at: datetime
    qr_url: str | None = None
    join_token: str | None = None

    model_config = {"from_attributes": True}


class SessionJoin(BaseModel):
    join_token: str
    device_id: str


class SessionJoinOut(BaseModel):
    session_id: UUID
    ws_url: str
    status: str


class DeficiencyResult(BaseModel):
    vitamin: str
    risk_level: str
    score: int
    confidence: float
    indicators: list[str]


class FaceQuality(BaseModel):
    lighting: str
    blur: str
    face_detected: bool
    angle: str | None = None


class AnalysisResult(BaseModel):
    overall_score: int
    deficiencies: list[DeficiencyResult]
    face_quality: FaceQuality
    recommendations: list[str]
    disclaimer: str = MEDICAL_DISCLAIMER
    landmarks: list[dict[str, Any]] | None = None
    regions: dict[str, Any] | None = None


class ReportOut(BaseModel):
    id: UUID
    input_type: str
    overall_score: int
    results: dict[str, Any]
    face_quality: dict[str, Any] | None
    created_at: datetime
    patient_id: UUID | None = None

    model_config = {"from_attributes": True}


class WSMessage(BaseModel):
    type: str
    data: dict[str, Any] = {}
