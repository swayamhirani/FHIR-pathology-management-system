"""
ServiceRequest Pydantic Schemas
"""

from pydantic import BaseModel
from typing import Optional, List, Any


class ServiceRequestCreate(BaseModel):
    patientId: str
    practitionerId: Optional[str] = None
    labId: Optional[str] = None
    tests: List[str]
    priority: Optional[str] = "routine"
    clinicalReasoning: Optional[str] = None
    notes: Optional[str] = None
    originalComplaint: Optional[str] = None


class ServiceRequestResponse(BaseModel):
    id: str
    fhirId: str
    status: str
    priority: Optional[str] = "routine"
    patientId: str
    patientFhirId: Optional[str] = None
    patientName: str
    doctorId: Optional[str] = None
    doctorName: Optional[str] = None
    labId: Optional[str] = None
    labName: Optional[str] = None
    tests: List[str]
    clinicalReasoning: Optional[str] = None
    notes: Optional[str] = None
    originalComplaint: Optional[str] = None
    requestDate: str
    fhirResource: Optional[dict[str, Any]] = None

    class Config:
        from_attributes = True
