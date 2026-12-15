"""
Observation Pydantic Schemas
"""

from pydantic import BaseModel
from typing import Optional, Any, Dict


class ObservationCreate(BaseModel):
    patientId: str
    labId: Optional[str] = None
    serviceRequestId: Optional[str] = None
    diagnosticReportId: Optional[str] = None
    testCode: Optional[str] = "33747-0"
    testName: str
    valueQuantity: Optional[Dict[str, Any]] = None
    valueString: Optional[str] = None
    interpretation: Optional[str] = "N"
    interpretationDisplay: Optional[str] = "Normal"
    referenceLow: Optional[float] = None
    referenceHigh: Optional[float] = None
    unit: Optional[str] = None


class ObservationResponse(BaseModel):
    id: str
    fhirId: str
    status: str
    patientId: str
    serviceRequestId: Optional[str] = None
    diagnosticReportId: Optional[str] = None
    testCode: Optional[str] = None
    testName: str
    valueQuantity: Optional[Dict[str, Any]] = None
    valueString: Optional[str] = None
    interpretation: Optional[str] = None
    interpretationDisplay: Optional[str] = None
    referenceRange: Optional[Dict[str, Any]] = None
    effectiveDateTime: Optional[str] = None
    fhirResource: Optional[dict[str, Any]] = None

    class Config:
        from_attributes = True
