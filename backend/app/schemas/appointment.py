"""
Appointment Pydantic Schemas
"""

from pydantic import BaseModel
from typing import Optional, Any


class AppointmentCreate(BaseModel):
    patientId: str
    practitionerId: Optional[str] = None
    labId: Optional[str] = None
    serviceRequestId: Optional[str] = None
    startTime: str
    endTime: Optional[str] = None
    appointmentType: Optional[str] = "consultation"
    reason: Optional[str] = None
    notes: Optional[str] = None


class AppointmentStatusUpdate(BaseModel):
    status: str
    notes: Optional[str] = None


class AppointmentResponse(BaseModel):
    id: str
    fhirId: str
    status: str
    patientId: str
    patientName: str
    practitionerId: Optional[str] = None
    doctorName: Optional[str] = None
    labId: Optional[str] = None
    labName: Optional[str] = None
    serviceRequestId: Optional[str] = None
    startTime: str
    endTime: Optional[str] = None
    appointmentType: Optional[str] = None
    reason: Optional[str] = None
    notes: Optional[str] = None
    fhirResource: Optional[dict[str, Any]] = None

    class Config:
        from_attributes = True
