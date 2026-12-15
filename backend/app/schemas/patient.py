"""
Patient Pydantic Schemas
"""

from pydantic import BaseModel, EmailStr
from typing import Optional, List, Any


class PatientCreate(BaseModel):
    firstName: str
    lastName: str
    email: EmailStr
    phone: Optional[str] = None
    gender: Optional[str] = "unknown"
    birthDate: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    postalCode: Optional[str] = None
    mrn: Optional[str] = None


class PatientUpdate(BaseModel):
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    birthDate: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    postalCode: Optional[str] = None
    complaint: Optional[str] = None
    medicalHistory: Optional[str] = None


class PatientResponse(BaseModel):
    id: str
    fhirId: str
    mrn: Optional[str] = None
    firstName: str
    lastName: str
    email: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    birthDate: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    postalCode: Optional[str] = None
    complaint: Optional[str] = None
    complaintDuration: Optional[str] = None
    severity: Optional[str] = None
    additionalSymptoms: Optional[List[str]] = []
    medicalHistory: Optional[str] = None
    createdAt: Optional[str] = None
    fhirResource: Optional[dict[str, Any]] = None

    class Config:
        from_attributes = True
