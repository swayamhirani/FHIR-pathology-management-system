"""
Specimen Pydantic Schemas
"""

from pydantic import BaseModel
from typing import Optional, Any


class SpecimenCreate(BaseModel):
    patientId: str
    serviceRequestId: Optional[str] = None
    labId: Optional[str] = None
    typeCode: Optional[str] = "119297000"
    typeDisplay: str = "Blood specimen"
    collectionSite: Optional[str] = None
    notes: Optional[str] = None


class SpecimenStatusUpdate(BaseModel):
    status: str
    notes: Optional[str] = None


class SpecimenResponse(BaseModel):
    id: str
    fhirId: str
    accessionNumber: Optional[str] = None
    status: str
    typeCode: Optional[str] = None
    typeDisplay: Optional[str] = None
    collectionSite: Optional[str] = None
    notes: Optional[str] = None
    patientId: str
    patientName: Optional[str] = None
    serviceRequestId: Optional[str] = None
    collectedDateTime: Optional[str] = None
    fhirResource: Optional[dict[str, Any]] = None

    class Config:
        from_attributes = True
