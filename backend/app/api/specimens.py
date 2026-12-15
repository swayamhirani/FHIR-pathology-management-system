"""
Specimens API Endpoints (FHIR R4 Specimen)
"""

from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.database import get_db
from app.models.specimen import Specimen
from app.models.patient import Patient
from app.models.user import UserRole
from app.schemas.specimen import SpecimenCreate, SpecimenStatusUpdate, SpecimenResponse
from app.services.specimen_service import SpecimenService
from app.security.rbac import get_current_user_payload, RequireRole

router = APIRouter(prefix="/api/specimens", tags=["Specimens"])


async def _serialize_specimen(db: AsyncSession, s: Specimen) -> SpecimenResponse:
    p_name = None
    if s.patient_id:
        res = await db.execute(select(Patient).where(Patient.id == s.patient_id))
        p = res.scalars().first()
        if p:
            p_name = f"{p.given_name} {p.family_name}".strip()

    return SpecimenResponse(
        id=str(s.id),
        fhirId=s.fhir_id,
        accessionNumber=s.accession_number,
        status=s.status,
        typeCode=s.type_code,
        typeDisplay=s.type_display,
        collectionSite=s.collection_site,
        notes=s.notes,
        patientId=str(s.patient_id),
        patientName=p_name,
        serviceRequestId=str(s.service_request_id) if s.service_request_id else None,
        collectedDateTime=s.collected_date_time.isoformat() if s.collected_date_time else None,
        fhirResource=s.fhir_resource,
    )


@router.post("", response_model=SpecimenResponse)
async def create_specimen(
    req: SpecimenCreate,
    payload: dict = Depends(RequireRole([UserRole.LAB_TECH, UserRole.DOCTOR, UserRole.ADMIN])),
    db: AsyncSession = Depends(get_db),
):
    if not req.labId and payload.get("organizationId"):
        req.labId = payload["organizationId"]
    spec = await SpecimenService.create_specimen(db, req)
    return await _serialize_specimen(db, spec)


@router.get("", response_model=List[SpecimenResponse])
async def list_specimens(
    patient_id: Optional[str] = None,
    lab_id: Optional[str] = None,
    service_request_id: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    role = payload.get("role")
    if role == UserRole.PATIENT.value:
        patient_id = payload.get("patientId") or patient_id
    elif role == UserRole.LAB_TECH.value and not lab_id:
        lab_id = payload.get("organizationId")

    specs = await SpecimenService.list_specimens(
        db,
        patient_id=patient_id,
        lab_id=lab_id,
        service_request_id=service_request_id,
    )
    return [await _serialize_specimen(db, s) for s in specs]


@router.patch("/{specimen_id}/status", response_model=SpecimenResponse)
async def update_specimen_status(
    specimen_id: str,
    body: SpecimenStatusUpdate,
    _auth: dict = Depends(RequireRole([UserRole.LAB_TECH, UserRole.ADMIN])),
    db: AsyncSession = Depends(get_db),
):
    spec = await SpecimenService.update_status(db, specimen_id, body.status, body.notes)
    return await _serialize_specimen(db, spec)
