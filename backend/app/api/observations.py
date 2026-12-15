"""
Observations API Endpoints (FHIR R4 Observation)
"""

from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.observation import Observation
from app.models.user import UserRole
from app.schemas.observation import ObservationCreate, ObservationResponse
from app.services.observation_service import ObservationService
from app.security.rbac import get_current_user_payload, RequireRole

router = APIRouter(prefix="/api/observations", tags=["Observations"])


def _serialize_obs(o: Observation) -> ObservationResponse:
    return ObservationResponse(
        id=str(o.id),
        fhirId=o.fhir_id,
        status=o.status,
        patientId=str(o.patient_id),
        serviceRequestId=str(o.service_request_id) if o.service_request_id else None,
        diagnosticReportId=str(o.diagnostic_report_id) if o.diagnostic_report_id else None,
        testCode=o.test_code,
        testName=o.test_name or "",
        valueQuantity=o.value_quantity,
        valueString=o.value_string,
        interpretation=o.interpretation,
        interpretationDisplay=o.interpretation_display,
        referenceRange=o.reference_range,
        effectiveDateTime=o.effective_date_time.isoformat() if o.effective_date_time else None,
        fhirResource=o.fhir_resource,
    )


@router.post("", response_model=ObservationResponse)
async def create_observation(
    req: ObservationCreate,
    payload: dict = Depends(RequireRole([UserRole.LAB_TECH, UserRole.DOCTOR, UserRole.ADMIN])),
    db: AsyncSession = Depends(get_db),
):
    if not req.labId and payload.get("organizationId"):
        req.labId = payload["organizationId"]
    obs = await ObservationService.create_observation(db, req)
    return _serialize_obs(obs)


@router.get("", response_model=List[ObservationResponse])
async def list_observations(
    patient_id: Optional[str] = None,
    service_request_id: Optional[str] = None,
    diagnostic_report_id: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    if payload.get("role") == UserRole.PATIENT.value:
        patient_id = payload.get("patientId") or patient_id
    items = await ObservationService.list_observations(
        db,
        patient_id=patient_id,
        service_request_id=service_request_id,
        diagnostic_report_id=diagnostic_report_id,
    )
    return [_serialize_obs(o) for o in items]
