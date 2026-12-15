"""
MedicationRequest Service — Doctor medication prescriptions.
"""

import uuid
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException

from app.models.medication_request import MedicationRequest
from app.models.patient import Patient
from app.models.practitioner import Practitioner
from app.models.diagnostic_report import DiagnosticReport
from app.schemas.medication_and_payment import MedicationRequestCreate
from app.fhir.converter import FHIRConverter
from app.services.utils import resolve_by_id_or_fhir


class MedicationRequestService:

    @staticmethod
    async def create_prescription(
        db: AsyncSession, req: MedicationRequestCreate
    ) -> MedicationRequest:
        patient = await resolve_by_id_or_fhir(db, Patient, req.patientId)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")

        prac = await resolve_by_id_or_fhir(db, Practitioner, req.practitionerId)
        dr = await resolve_by_id_or_fhir(db, DiagnosticReport, req.diagnosticReportId)

        fhir_id = f"medicationrequest-{uuid.uuid4().hex[:8]}"
        meds_dicts = [m.model_dump() for m in req.medicines]
        patient_name = f"{patient.given_name} {patient.family_name}".strip()
        doctor_name = f"Dr. {prac.given_name} {prac.family_name}".strip() if prac else None

        fhir_resource = FHIRConverter.build_medication_request_resource(
            {
                "patientId": patient.fhir_id,
                "practitionerId": prac.fhir_id if prac else None,
                "medicines": meds_dicts,
                "status": "active",
            },
            fhir_id,
        )

        med_req = MedicationRequest(
            fhir_id=fhir_id,
            status="active",
            intent="order",
            patient_id=patient.id,
            practitioner_id=prac.id if prac else None,
            diagnostic_report_id=dr.id if dr else None,
            patient_name=patient_name,
            doctor_name=doctor_name,
            test_name=req.testName or (dr.test_name if dr else None),
            medicines=meds_dicts,
            notes=req.notes,
            fhir_resource=fhir_resource,
        )
        db.add(med_req)
        await db.commit()
        await db.refresh(med_req)
        return med_req

    @staticmethod
    async def list_prescriptions(
        db: AsyncSession,
        patient_id: Optional[str] = None,
        doctor_id: Optional[str] = None,
    ) -> List[MedicationRequest]:
        stmt = select(MedicationRequest).where(MedicationRequest.is_deleted == False)

        if patient_id:
            patient = await resolve_by_id_or_fhir(db, Patient, patient_id)
            if not patient:
                return []
            stmt = stmt.where(MedicationRequest.patient_id == patient.id)

        if doctor_id:
            prac = await resolve_by_id_or_fhir(db, Practitioner, doctor_id)
            if not prac:
                return []
            stmt = stmt.where(MedicationRequest.practitioner_id == prac.id)

        stmt = stmt.order_by(MedicationRequest.created_at.desc())
        res = await db.execute(stmt)
        return list(res.scalars().all())
