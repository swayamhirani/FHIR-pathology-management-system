"""
Standard HL7 FHIR R4 REST API Endpoints (/fhir/*)
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import UserRole
from app.services.patient_service import PatientService
from app.services.service_request_service import ServiceRequestService
from app.services.observation_service import ObservationService
from app.services.diagnostic_report_service import ReportService
from app.services.specimen_service import SpecimenService
from app.services.appointment_service import AppointmentService
from app.security.rbac import get_current_user_payload

router = APIRouter(prefix="/fhir", tags=["FHIR Standard API"])


def _bundle(entries: list) -> dict:
    return {
        "resourceType": "Bundle",
        "type": "searchset",
        "total": len(entries),
        "entry": entries,
    }


@router.get("/Patient/{patient_id}")
async def get_fhir_patient(
    patient_id: str,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """FHIR Patient read endpoint."""
    p = await PatientService.get_patient_by_id(db, patient_id)
    if payload.get("role") == UserRole.PATIENT.value and payload.get("patientId") != str(p.id):
        raise HTTPException(status_code=403, detail="Forbidden")
    if p.fhir_resource:
        return p.fhir_resource
    raise HTTPException(status_code=404, detail="FHIR Patient resource not found")


@router.get("/ServiceRequest")
async def get_fhir_service_requests(
    patient_id: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    if payload.get("role") == UserRole.PATIENT.value:
        patient_id = payload.get("patientId")
    requests = await ServiceRequestService.get_all_service_requests(db, patient_id=patient_id)
    return _bundle([{"resource": r.fhir_resource} for r in requests if r.fhir_resource])


@router.get("/Observation")
async def get_fhir_observations(
    patient_id: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    if payload.get("role") == UserRole.PATIENT.value:
        patient_id = payload.get("patientId")
    items = await ObservationService.list_observations(db, patient_id=patient_id)
    return _bundle([{"resource": o.fhir_resource} for o in items if o.fhir_resource])


@router.get("/DiagnosticReport")
async def get_fhir_diagnostic_reports(
    patient_id: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    if payload.get("role") == UserRole.PATIENT.value:
        patient_id = payload.get("patientId")
    items = await ReportService.get_reports(db, patient_id=patient_id)
    return _bundle([{"resource": r["fhirResource"]} for r in items if r.get("fhirResource")])


@router.get("/Specimen")
async def get_fhir_specimens(
    patient_id: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    if payload.get("role") == UserRole.PATIENT.value:
        patient_id = payload.get("patientId")
    items = await SpecimenService.list_specimens(db, patient_id=patient_id)
    return _bundle([{"resource": s.fhir_resource} for s in items if s.fhir_resource])


@router.get("/Appointment")
async def get_fhir_appointments(
    patient_id: Optional[str] = None,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    if payload.get("role") == UserRole.PATIENT.value:
        patient_id = payload.get("patientId")
    items = await AppointmentService.list_appointments(db, patient_id=patient_id)
    return _bundle([{"resource": a.fhir_resource} for a in items if a.fhir_resource])
