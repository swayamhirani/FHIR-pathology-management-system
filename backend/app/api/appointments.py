"""
Appointments API Endpoints (FHIR R4 Appointment)
"""

from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.appointment import Appointment
from app.models.user import UserRole
from app.schemas.appointment import (
    AppointmentCreate,
    AppointmentStatusUpdate,
    AppointmentResponse,
)
from app.services.appointment_service import AppointmentService
from app.security.rbac import get_current_user_payload

router = APIRouter(prefix="/api/appointments", tags=["Appointments"])


def _serialize_appointment(a: Appointment) -> AppointmentResponse:
    return AppointmentResponse(
        id=str(a.id),
        fhirId=a.fhir_id,
        status=a.status,
        patientId=str(a.patient_id),
        patientName=a.patient_name or "Patient",
        practitionerId=str(a.practitioner_id) if a.practitioner_id else None,
        doctorName=a.doctor_name,
        labId=str(a.organization_id) if a.organization_id else None,
        labName=a.lab_name,
        serviceRequestId=str(a.service_request_id) if a.service_request_id else None,
        startTime=a.start_time.isoformat() if a.start_time else "",
        endTime=a.end_time.isoformat() if a.end_time else None,
        appointmentType=a.appointment_type,
        reason=a.reason,
        notes=a.notes,
        fhirResource=a.fhir_resource,
    )


@router.post("", response_model=AppointmentResponse)
async def create_appointment(
    req: AppointmentCreate,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Book or request an appointment."""
    if payload.get("role") == UserRole.PATIENT.value and payload.get("patientId"):
        req.patientId = payload["patientId"]
    appt = await AppointmentService.create_appointment(db, req)
    return _serialize_appointment(appt)


@router.get("", response_model=List[AppointmentResponse])
async def list_appointments(
    patient_id: Optional[str] = None,
    doctor_id: Optional[str] = None,
    lab_id: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """List appointments scoped by role."""
    role = payload.get("role")
    if role == UserRole.PATIENT.value:
        patient_id = payload.get("patientId") or patient_id
    elif role == UserRole.DOCTOR.value and not doctor_id:
        doctor_id = payload.get("practitionerId")
    elif role == UserRole.LAB_TECH.value and not lab_id:
        lab_id = payload.get("organizationId")

    appts = await AppointmentService.list_appointments(
        db, patient_id=patient_id, doctor_id=doctor_id, lab_id=lab_id
    )
    return [_serialize_appointment(a) for a in appts]


@router.patch("/{appointment_id}/status", response_model=AppointmentResponse)
async def update_appointment_status(
    appointment_id: str,
    body: AppointmentStatusUpdate,
    _payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Update appointment status (confirmed, fulfilled, cancelled)."""
    appt = await AppointmentService.update_status(
        db, appointment_id, body.status, body.notes
    )
    return _serialize_appointment(appt)
