"""
Patient Service — queries, profile updates, and longitudinal records.
"""

from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException, status

from app.models.patient import Patient
from app.models.service_request import ServiceRequest
from app.models.observation import Observation
from app.models.diagnostic_report import DiagnosticReport
from app.models.appointment import Appointment
from app.models.medication_request import MedicationRequest
from app.schemas.patient import PatientUpdate
from app.fhir.converter import FHIRConverter
from app.services.utils import resolve_by_id_or_fhir


class PatientService:

    @staticmethod
    async def get_patient_by_id(db: AsyncSession, patient_id: str) -> Patient:
        """Get patient by UUID or fhir_id."""
        patient = await resolve_by_id_or_fhir(db, Patient, patient_id)
        if not patient or patient.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient not found",
            )
        return patient

    @staticmethod
    async def get_all_patients(db: AsyncSession, limit: int = 100) -> List[Patient]:
        """Get all active patients."""
        stmt = (
            select(Patient)
            .where(Patient.is_deleted == False)
            .order_by(Patient.created_at.desc())
            .limit(limit)
        )
        res = await db.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def update_patient(
        db: AsyncSession, patient_id: str, payload: PatientUpdate
    ) -> Patient:
        """Update patient profile fields and sync FHIR Patient JSONB."""
        patient = await PatientService.get_patient_by_id(db, patient_id)

        if payload.firstName is not None:
            patient.given_name = payload.firstName
        if payload.lastName is not None:
            patient.family_name = payload.lastName
        if payload.phone is not None:
            patient.phone = payload.phone
        if payload.gender is not None:
            patient.gender = payload.gender
        if payload.address is not None:
            patient.address_line = payload.address
        if payload.city is not None:
            patient.city = payload.city
        if payload.postalCode is not None:
            patient.postal_code = payload.postalCode
        if payload.complaint is not None:
            patient.complaint = payload.complaint
        if payload.medicalHistory is not None:
            patient.medical_history = payload.medicalHistory

        patient.fhir_resource = FHIRConverter.build_patient_resource(
            {
                "firstName": patient.given_name,
                "lastName": patient.family_name,
                "email": patient.email,
                "phone": patient.phone,
                "gender": patient.gender or "unknown",
                "address": patient.address_line,
                "city": patient.city or "",
                "postalCode": patient.postal_code or "",
                "mrn": patient.identifier,
            },
            patient.fhir_id,
        )

        await db.commit()
        await db.refresh(patient)
        return patient

    @staticmethod
    async def get_patient_records(db: AsyncSession, patient_id: str) -> Dict[str, Any]:
        """Fetch comprehensive clinical records for a patient."""
        patient = await PatientService.get_patient_by_id(db, patient_id)

        sr_res = await db.execute(
            select(ServiceRequest)
            .where(ServiceRequest.patient_id == patient.id, ServiceRequest.is_deleted == False)
            .order_by(ServiceRequest.created_at.desc())
        )
        obs_res = await db.execute(
            select(Observation)
            .where(Observation.patient_id == patient.id, Observation.is_deleted == False)
            .order_by(Observation.created_at.desc())
        )
        dr_res = await db.execute(
            select(DiagnosticReport)
            .where(DiagnosticReport.patient_id == patient.id, DiagnosticReport.is_deleted == False)
            .order_by(DiagnosticReport.created_at.desc())
        )
        appt_res = await db.execute(
            select(Appointment)
            .where(Appointment.patient_id == patient.id, Appointment.is_deleted == False)
            .order_by(Appointment.start_time.desc())
        )
        med_res = await db.execute(
            select(MedicationRequest)
            .where(MedicationRequest.patient_id == patient.id, MedicationRequest.is_deleted == False)
            .order_by(MedicationRequest.created_at.desc())
        )

        return {
            "patient": patient,
            "service_requests": list(sr_res.scalars().all()),
            "observations": list(obs_res.scalars().all()),
            "diagnostic_reports": list(dr_res.scalars().all()),
            "appointments": list(appt_res.scalars().all()),
            "medication_requests": list(med_res.scalars().all()),
        }
