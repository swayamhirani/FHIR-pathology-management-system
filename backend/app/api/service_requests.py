"""
Service Requests API Endpoints (Pathology Test Orders)
"""

from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.database import get_db
from app.models.service_request import ServiceRequest
from app.models.organization import Organization
from app.models.patient import Patient
from app.models.user import UserRole
from app.schemas.service_request import ServiceRequestCreate, ServiceRequestResponse
from app.services.service_request_service import ServiceRequestService
from app.security.rbac import get_current_user_payload, RequireRole

router = APIRouter(prefix="/api/service-requests", tags=["Service Requests"])


async def _serialize_sr(db: AsyncSession, sr: ServiceRequest) -> ServiceRequestResponse:
    patient_fhir_id = None
    if sr.patient_id:
        p_res = await db.execute(select(Patient).where(Patient.id == sr.patient_id))
        p = p_res.scalars().first()
        if p:
            patient_fhir_id = p.fhir_id

    lab_name = None
    lab_fhir_id = None
    if sr.organization_id:
        o_res = await db.execute(
            select(Organization).where(Organization.id == sr.organization_id)
        )
        org = o_res.scalars().first()
        if org:
            lab_name = org.name
            lab_fhir_id = org.fhir_id

    return ServiceRequestResponse(
        id=str(sr.id),
        fhirId=sr.fhir_id,
        status=sr.status,
        priority=sr.priority,
        patientId=str(sr.patient_id or ""),
        patientFhirId=patient_fhir_id,
        patientName=sr.patient_name or "Unknown",
        doctorId=str(sr.practitioner_id) if sr.practitioner_id else None,
        doctorName=sr.doctor_name,
        labId=lab_fhir_id or (str(sr.organization_id) if sr.organization_id else None),
        labName=lab_name,
        tests=sr.test_names or [],
        clinicalReasoning=sr.clinical_reasoning,
        notes=sr.notes,
        originalComplaint=sr.original_complaint,
        requestDate=sr.created_at.isoformat() if sr.created_at else "",
        fhirResource=sr.fhir_resource,
    )


@router.post("", response_model=ServiceRequestResponse)
async def create_service_request(
    req: ServiceRequestCreate,
    payload: dict = Depends(RequireRole([UserRole.DOCTOR, UserRole.ADMIN])),
    db: AsyncSession = Depends(get_db),
):
    """Create pathology test order request (doctor only)."""
    if not req.practitionerId and payload.get("practitionerId"):
        req.practitionerId = payload["practitionerId"]
    sr = await ServiceRequestService.create_service_request(db, req)
    return await _serialize_sr(db, sr)


@router.get("", response_model=List[ServiceRequestResponse])
async def get_service_requests(
    patient_id: Optional[str] = None,
    doctor_id: Optional[str] = None,
    lab_id: Optional[str] = None,
    status: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Get list of service requests scoped by role and optional filters."""
    role = payload.get("role")
    if role == UserRole.PATIENT.value:
        patient_id = payload.get("patientId") or patient_id
    elif role == UserRole.LAB_TECH.value and not lab_id:
        lab_id = payload.get("organizationId")

    requests = await ServiceRequestService.get_all_service_requests(
        db,
        patient_id=patient_id,
        doctor_id=doctor_id,
        lab_id=lab_id,
        status_filter=status,
    )
    return [await _serialize_sr(db, sr) for sr in requests]


@router.patch("/{request_id}/status")
async def update_status(
    request_id: str,
    payload_body: dict,
    _auth: dict = Depends(RequireRole([UserRole.LAB_TECH, UserRole.DOCTOR, UserRole.ADMIN])),
    db: AsyncSession = Depends(get_db),
):
    """Update service request status."""
    new_status = payload_body.get("status", "accepted")
    sr = await ServiceRequestService.update_status(db, request_id, new_status)
    return {"id": str(sr.id), "status": sr.status, "fhirId": sr.fhir_id}
