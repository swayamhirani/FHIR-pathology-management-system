"""
Observation Service — FHIR R4 Observation recording and queries.
"""

import uuid
from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException

from app.models.observation import Observation
from app.models.patient import Patient
from app.models.service_request import ServiceRequest
from app.models.diagnostic_report import DiagnosticReport
from app.models.organization import Organization
from app.schemas.observation import ObservationCreate
from app.fhir.converter import FHIRConverter
from app.services.utils import resolve_by_id_or_fhir


class ObservationService:

    @staticmethod
    async def create_observation(db: AsyncSession, req: ObservationCreate) -> Observation:
        patient = await resolve_by_id_or_fhir(db, Patient, req.patientId)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")

        sr = await resolve_by_id_or_fhir(db, ServiceRequest, req.serviceRequestId)
        dr = await resolve_by_id_or_fhir(db, DiagnosticReport, req.diagnosticReportId)
        org = await resolve_by_id_or_fhir(db, Organization, req.labId)

        fhir_id = f"observation-{uuid.uuid4().hex[:8]}"
        obs_dict = {
            "patientId": patient.fhir_id,
            "labId": org.fhir_id if org else req.labId,
            "testCode": req.testCode or "33747-0",
            "testName": req.testName,
            "valueQuantity": req.valueQuantity,
            "valueString": req.valueString,
            "interpretation": req.interpretation or "N",
            "interpretationDisplay": req.interpretationDisplay or "Normal",
            "status": "final",
        }
        fhir_resource = FHIRConverter.build_observation_resource(obs_dict, fhir_id)

        ref_range = None
        if req.referenceLow is not None or req.referenceHigh is not None:
            ref_range = {
                "low": {"value": req.referenceLow, "unit": req.unit or ""},
                "high": {"value": req.referenceHigh, "unit": req.unit or ""},
            }

        obs = Observation(
            fhir_id=fhir_id,
            status="final",
            patient_id=patient.id,
            service_request_id=sr.id if sr else None,
            diagnostic_report_id=dr.id if dr else None,
            test_code=req.testCode or "33747-0",
            test_name=req.testName,
            value_quantity=req.valueQuantity,
            value_string=req.valueString,
            interpretation=req.interpretation or "N",
            interpretation_display=req.interpretationDisplay or "Normal",
            reference_range=ref_range,
            effective_date_time=datetime.now(timezone.utc),
            fhir_resource=fhir_resource,
        )
        db.add(obs)
        await db.commit()
        await db.refresh(obs)
        return obs

    @staticmethod
    async def list_observations(
        db: AsyncSession,
        patient_id: Optional[str] = None,
        service_request_id: Optional[str] = None,
        diagnostic_report_id: Optional[str] = None,
    ) -> List[Observation]:
        stmt = select(Observation).where(Observation.is_deleted == False)

        if patient_id:
            patient = await resolve_by_id_or_fhir(db, Patient, patient_id)
            if not patient:
                return []
            stmt = stmt.where(Observation.patient_id == patient.id)

        if service_request_id:
            sr = await resolve_by_id_or_fhir(db, ServiceRequest, service_request_id)
            if not sr:
                return []
            stmt = stmt.where(Observation.service_request_id == sr.id)

        if diagnostic_report_id:
            dr = await resolve_by_id_or_fhir(db, DiagnosticReport, diagnostic_report_id)
            if not dr:
                return []
            stmt = stmt.where(Observation.diagnostic_report_id == dr.id)

        stmt = stmt.order_by(Observation.created_at.desc())
        res = await db.execute(stmt)
        return list(res.scalars().all())
