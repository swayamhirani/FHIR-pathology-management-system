"""
MedicationRequest & Payment Pydantic Schemas
"""

from pydantic import BaseModel
from typing import Optional, List, Any


class MedicationItem(BaseModel):
    name: str
    dosage: str
    frequency: str
    duration: str
    instructions: Optional[str] = None


class MedicationRequestCreate(BaseModel):
    patientId: str
    practitionerId: Optional[str] = None
    diagnosticReportId: Optional[str] = None
    testName: Optional[str] = None
    medicines: List[MedicationItem]
    notes: Optional[str] = None


class MedicationRequestResponse(BaseModel):
    id: str
    fhirId: str
    status: str
    patientId: str
    patientName: str
    practitionerId: Optional[str] = None
    doctorName: Optional[str] = None
    diagnosticReportId: Optional[str] = None
    testName: Optional[str] = None
    medicines: List[MedicationItem]
    notes: Optional[str] = None
    createdAt: str
    fhirResource: Optional[dict[str, Any]] = None

    class Config:
        from_attributes = True


class PaymentIntentCreate(BaseModel):
    reportId: str
    provider: str = "stripe"  # stripe | razorpay
    amount: float = 299.0
    currency: str = "INR"


class PaymentConfirmRequest(BaseModel):
    paymentId: str
    externalReference: Optional[str] = None
