"""
DiagnosticReport Pydantic Schemas
"""

from pydantic import BaseModel
from typing import Optional, List, Any


class DiagnosticReportCreate(BaseModel):
    requestId: str
    patientId: str
    labId: str
    testName: Optional[str] = None
    results: str
    interpretation: str
    additionalNotes: Optional[str] = None
    observationIds: List[str] = []


class DiagnosticReportResponse(BaseModel):
    id: str
    fhirId: str
    requestId: str
    patientId: str
    patientFhirId: Optional[str] = None
    patientName: str
    labId: str
    labName: str
    testName: str
    results: str
    interpretation: str
    additionalNotes: Optional[str] = None
    date: str
    status: str
    doctorId: Optional[str] = None
    doctorName: Optional[str] = None
    paymentStatus: Optional[str] = "unpaid"
    emailSent: Optional[bool] = None
    observations: List[dict[str, Any]] = []
    fhirResource: Optional[dict[str, Any]] = None

    class Config:
        from_attributes = True
