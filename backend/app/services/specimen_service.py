"""
Specimen Service — FHIR R4 Specimen management for laboratory workflows.
"""

import uuid
from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException

from app.models.specimen import Specimen
from app.models.patient import Patient
from app.models.service_request import ServiceRequest
from app.models.organization import Organization
from app.schemas.specimen import SpecimenCreate
from app.fhir.converter import FHIRConverter
from app.services.utils import resolve_by_id_or_fhir


class SpecimenService:

    @staticmethod
    async def create_specimen(db: AsyncSession, req: SpecimenCreate) -> Specimen:
        patient = await resolve_by_id_or_fhir(db, Patient, req.patientId)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")

        sr = await resolve_by_id_or_fhir(db, ServiceRequest, req.serviceRequestId)
        org = await resolve_by_id_or_fhir(db, Organization, req.labId)

        fhir_id = f"specimen-{uuid.uuid4().hex[:8]}"
        accession = f"ACC-{fhir_id[-6:].upper()}"
        now = datetime.now(timezone.utc)

        fhir_resource = FHIRConverter.build_specimen_resource(
            {
                "accessionNumber": accession,
                "status": "available",
                "typeCode": req.typeCode or "119297000",
                "typeDisplay": req.typeDisplay,
                "patientId": patient.fhir_id,
                "serviceRequestId": sr.fhir_id if sr else None,
                "collectedDateTime": now.isoformat(),
            },
            fhir_id,
        )

        specimen = Specimen(
            fhir_id=fhir_id,
            accession_number=accession,
            status="available",
            type_code=req.typeCode or "119297000",
            type_display=req.typeDisplay,
            collection_site=req.collectionSite,
            notes=req.notes,
            patient_id=patient.id,
            service_request_id=sr.id if sr else None,
            organization_id=org.id if org else (sr.organization_id if sr else None),
            collected_date_time=now,
            fhir_resource=fhir_resource,
        )
        db.add(specimen)
        await db.commit()
        await db.refresh(specimen)
        return specimen

    @staticmethod
    async def list_specimens(
        db: AsyncSession,
        patient_id: Optional[str] = None,
        lab_id: Optional[str] = None,
        service_request_id: Optional[str] = None,
    ) -> List[Specimen]:
        stmt = select(Specimen).where(Specimen.is_deleted == False)

        if patient_id:
            patient = await resolve_by_id_or_fhir(db, Patient, patient_id)
            if not patient:
                return []
            stmt = stmt.where(Specimen.patient_id == patient.id)

        if lab_id:
            org = await resolve_by_id_or_fhir(db, Organization, lab_id)
            if not org:
                return []
            stmt = stmt.where(Specimen.organization_id == org.id)

        if service_request_id:
            sr = await resolve_by_id_or_fhir(db, ServiceRequest, service_request_id)
            if not sr:
                return []
            stmt = stmt.where(Specimen.service_request_id == sr.id)

        stmt = stmt.order_by(Specimen.created_at.desc())
        res = await db.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def update_status(
        db: AsyncSession, specimen_id: str, status: str, notes: Optional[str] = None
    ) -> Specimen:
        specimen = await resolve_by_id_or_fhir(db, Specimen, specimen_id)
        if not specimen or specimen.is_deleted:
            raise HTTPException(status_code=404, detail="Specimen not found")

        valid_statuses = {"available", "unavailable", "unsatisfactory", "entered-in-error"}
        if status not in valid_statuses:
            raise HTTPException(status_code=400, detail=f"Invalid specimen status '{status}'")

        specimen.status = status
        if notes is not None:
            specimen.notes = notes
        if specimen.fhir_resource:
            updated = dict(specimen.fhir_resource)
            updated["status"] = status
            specimen.fhir_resource = updated

        await db.commit()
        await db.refresh(specimen)
        return specimen
