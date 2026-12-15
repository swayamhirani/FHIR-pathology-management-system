"""
Medication Prescriptions API Endpoints (FHIR R4 MedicationRequest)
"""

from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.medication_request import MedicationRequest
from app.models.user import UserRole
from app.schemas.medication_and_payment import (
    MedicationRequestCreate,
    MedicationRequestResponse,
    MedicationItem,
)
from app.services.medication_request_service import MedicationRequestService
from app.security.rbac import get_current_user_payload, RequireRole

router = APIRouter(prefix="/api/prescriptions", tags=["Medication Prescriptions"])


def _serialize_med(m: MedicationRequest) -> MedicationRequestResponse:
    return MedicationRequestResponse(
        id=str(m.id),
        fhirId=m.fhir_id,
        status=m.status,
        patientId=str(m.patient_id),
        patientName=m.patient_name or "Patient",
        practitionerId=str(m.practitioner_id) if m.practitioner_id else None,
        doctorName=m.doctor_name,
        diagnosticReportId=str(m.diagnostic_report_id) if m.diagnostic_report_id else None,
        testName=m.test_name,
        medicines=[MedicationItem(**item) for item in (m.medicines or [])],
        notes=m.notes,
        createdAt=m.created_at.isoformat() if m.created_at else "",
        fhirResource=m.fhir_resource,
    )


@router.post("", response_model=MedicationRequestResponse)
async def create_prescription(
    req: MedicationRequestCreate,
    payload: dict = Depends(RequireRole([UserRole.DOCTOR, UserRole.ADMIN])),
    db: AsyncSession = Depends(get_db),
):
    if not req.practitionerId and payload.get("practitionerId"):
        req.practitionerId = payload["practitionerId"]
    med = await MedicationRequestService.create_prescription(db, req)
    return _serialize_med(med)


@router.get("", response_model=List[MedicationRequestResponse])
async def list_prescriptions(
    patient_id: Optional[str] = None,
    doctor_id: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    role = payload.get("role")
    if role == UserRole.PATIENT.value:
        patient_id = payload.get("patientId") or patient_id
    elif role == UserRole.DOCTOR.value and not doctor_id and not patient_id:
        doctor_id = payload.get("practitionerId")

    items = await MedicationRequestService.list_prescriptions(
        db, patient_id=patient_id, doctor_id=doctor_id
    )
    return [_serialize_med(m) for m in items]
