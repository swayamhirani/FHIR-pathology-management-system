"""
Patients API Endpoints
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.patient import Patient
from app.models.user import UserRole
from app.schemas.patient import PatientResponse, PatientUpdate
from app.services.patient_service import PatientService
from app.security.rbac import get_current_user_payload, RequireRole

router = APIRouter(prefix="/api/patients", tags=["Patients"])


def _serialize_patient(p: Patient) -> PatientResponse:
    return PatientResponse(
        id=str(p.id),
        fhirId=p.fhir_id,
        mrn=p.identifier,
        firstName=p.given_name,
        lastName=p.family_name,
        email=p.email,
        phone=p.phone,
        gender=p.gender,
        birthDate=p.birth_date.isoformat() if p.birth_date else None,
        address=p.address_line,
        city=p.city,
        postalCode=p.postal_code,
        complaint=p.complaint,
        complaintDuration=p.complaint_duration,
        severity=p.severity,
        additionalSymptoms=p.additional_symptoms or [],
        medicalHistory=p.medical_history,
        createdAt=p.created_at.isoformat() if p.created_at else None,
        fhirResource=p.fhir_resource,
    )


def _assert_patient_access(payload: dict, patient: Patient) -> None:
    if payload.get("role") == UserRole.PATIENT.value:
        if payload.get("patientId") != str(patient.id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients may only access their own records.",
            )


@router.get("", response_model=List[PatientResponse])
async def get_patients(
    _payload: dict = Depends(
        RequireRole([UserRole.DOCTOR, UserRole.LAB_TECH, UserRole.ADMIN, UserRole.RECEPTIONIST])
    ),
    db: AsyncSession = Depends(get_db),
):
    """Get all patients (clinical staff only)."""
    patients = await PatientService.get_all_patients(db)
    return [_serialize_patient(p) for p in patients]


@router.get("/{patient_id}", response_model=PatientResponse)
async def get_patient(
    patient_id: str,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Get patient by UUID or FHIR ID."""
    p = await PatientService.get_patient_by_id(db, patient_id)
    _assert_patient_access(payload, p)
    return _serialize_patient(p)


@router.patch("/{patient_id}", response_model=PatientResponse)
async def update_patient(
    patient_id: str,
    body: PatientUpdate,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Update patient profile & medical history."""
    existing = await PatientService.get_patient_by_id(db, patient_id)
    _assert_patient_access(payload, existing)
    updated = await PatientService.update_patient(db, patient_id, body)
    return _serialize_patient(updated)


@router.get("/{patient_id}/records")
async def get_patient_records(
    patient_id: str,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Get comprehensive longitudinal clinical records for a patient."""
    existing = await PatientService.get_patient_by_id(db, patient_id)
    _assert_patient_access(payload, existing)

    data = await PatientService.get_patient_records(db, patient_id)
    return {
        "patient": _serialize_patient(data["patient"]),
        "serviceRequests": [
            {
                "id": str(sr.id),
                "fhirId": sr.fhir_id,
                "status": sr.status,
                "priority": sr.priority,
                "tests": sr.test_names or [],
                "clinicalReasoning": sr.clinical_reasoning,
                "doctorName": sr.doctor_name,
                "requestDate": sr.created_at.isoformat() if sr.created_at else "",
            }
            for sr in data["service_requests"]
        ],
        "observations": [
            {
                "id": str(o.id),
                "fhirId": o.fhir_id,
                "testCode": o.test_code,
                "testName": o.test_name,
                "valueQuantity": o.value_quantity,
                "valueString": o.value_string,
                "interpretation": o.interpretation,
                "interpretationDisplay": o.interpretation_display,
                "referenceRange": o.reference_range,
                "effectiveDateTime": o.effective_date_time.isoformat()
                if o.effective_date_time
                else None,
            }
            for o in data["observations"]
        ],
        "diagnosticReports": [
            {
                "id": str(r.id),
                "fhirId": r.fhir_id,
                "testName": r.test_name,
                "status": r.status,
                "results": r.results_text or "",
                "interpretation": r.interpretation_text or r.conclusion or "",
                "additionalNotes": r.additional_notes,
                "date": (r.issued or r.created_at).isoformat()
                if (r.issued or r.created_at)
                else "",
            }
            for r in data["diagnostic_reports"]
        ],
        "appointments": [
            {
                "id": str(a.id),
                "fhirId": a.fhir_id,
                "status": a.status,
                "doctorName": a.doctor_name,
                "labName": a.lab_name,
                "appointmentType": a.appointment_type,
                "reason": a.reason,
                "startTime": a.start_time.isoformat() if a.start_time else "",
            }
            for a in data["appointments"]
        ],
        "medicationRequests": [
            {
                "id": str(m.id),
                "fhirId": m.fhir_id,
                "status": m.status,
                "doctorName": m.doctor_name,
                "testName": m.test_name,
                "medicines": m.medicines,
                "createdAt": m.created_at.isoformat() if m.created_at else "",
            }
            for m in data["medication_requests"]
        ],
    }
