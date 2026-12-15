"""
Diagnostic Reports API Endpoints (Lab Results)
"""

from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import UserRole
from app.schemas.diagnostic_report import DiagnosticReportCreate, DiagnosticReportResponse
from app.services.diagnostic_report_service import ReportService
from app.security.rbac import get_current_user_payload, RequireRole

router = APIRouter(prefix="/api/diagnostic-reports", tags=["Diagnostic Reports"])


@router.post("", response_model=DiagnosticReportResponse)
async def upload_results(
    req: DiagnosticReportCreate,
    payload: dict = Depends(RequireRole([UserRole.LAB_TECH, UserRole.ADMIN])),
    db: AsyncSession = Depends(get_db),
):
    """Upload lab results and create FHIR DiagnosticReport."""
    if not req.labId and payload.get("organizationId"):
        req.labId = payload["organizationId"]
    data = await ReportService.create_diagnostic_report(db, req)
    return DiagnosticReportResponse(**data)


@router.get("", response_model=List[DiagnosticReportResponse])
async def get_reports(
    patient_id: Optional[str] = None,
    doctor_id: Optional[str] = None,
    lab_id: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Get diagnostic reports filtered by patient, doctor, or lab."""
    role = payload.get("role")
    if role == UserRole.PATIENT.value:
        patient_id = payload.get("patientId") or patient_id
    elif role == UserRole.LAB_TECH.value and not lab_id and not patient_id:
        lab_id = payload.get("organizationId")

    reports = await ReportService.get_reports(
        db, patient_id=patient_id, doctor_id=doctor_id, lab_id=lab_id
    )
    return [DiagnosticReportResponse(**r) for r in reports]
