"""
ServiceRequest Service (Doctor Test Orders)
"""

import uuid
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException

from app.models.service_request import ServiceRequest
from app.models.patient import Patient
from app.models.practitioner import Practitioner
from app.models.organization import Organization
from app.schemas.service_request import ServiceRequestCreate
from app.fhir.converter import FHIRConverter
from app.services.utils import resolve_by_id_or_fhir


class ServiceRequestService:

    @staticmethod
    async def create_service_request(db: AsyncSession, req: ServiceRequestCreate) -> ServiceRequest:
        """Create a ServiceRequest order linked to Patient, Practitioner, and Organization."""
        patient = await resolve_by_id_or_fhir(db, Patient, req.patientId)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")

        practitioner = await resolve_by_id_or_fhir(db, Practitioner, req.practitionerId)
        organization = await resolve_by_id_or_fhir(db, Organization, req.labId)

        patient_name = f"{patient.given_name} {patient.family_name}".strip()
        doctor_name = (
            f"Dr. {practitioner.given_name} {practitioner.family_name}".strip()
            if practitioner
            else None
        )
        fhir_id = f"servicerequest-{uuid.uuid4().hex[:8]}"

        request_dict = {
            "patientId": patient.fhir_id,
            "practitionerId": practitioner.fhir_id if practitioner else req.practitionerId,
            "labId": organization.fhir_id if organization else req.labId,
            "tests": req.tests,
            "priority": req.priority or "routine",
            "reason": req.clinicalReasoning or "Routine pathology panel",
            "status": "pending",
        }
        fhir_resource = FHIRConverter.build_service_request_resource(request_dict, fhir_id)

        service_req = ServiceRequest(
            fhir_id=fhir_id,
            status="pending",
            priority=req.priority or "routine",
            patient_id=patient.id,
            practitioner_id=practitioner.id if practitioner else None,
            organization_id=organization.id if organization else None,
            test_names=req.tests,
            clinical_reasoning=req.clinicalReasoning,
            notes=req.notes,
            original_complaint=req.originalComplaint or patient.complaint,
            patient_name=patient_name,
            doctor_name=doctor_name,
            fhir_resource=fhir_resource,
        )

        db.add(service_req)
        await db.commit()
        await db.refresh(service_req)
        return service_req

    @staticmethod
    async def get_all_service_requests(
        db: AsyncSession,
        patient_id: Optional[str] = None,
        doctor_id: Optional[str] = None,
        lab_id: Optional[str] = None,
        status_filter: Optional[str] = None,
    ) -> List[ServiceRequest]:
        """Fetch service requests filtered safely by patient, doctor, lab, or status."""
        stmt = select(ServiceRequest).where(ServiceRequest.is_deleted == False)

        if patient_id:
            patient = await resolve_by_id_or_fhir(db, Patient, patient_id)
            if not patient:
                return []
            stmt = stmt.where(ServiceRequest.patient_id == patient.id)

        if doctor_id:
            prac = await resolve_by_id_or_fhir(db, Practitioner, doctor_id)
            if not prac:
                return []
            stmt = stmt.where(ServiceRequest.practitioner_id == prac.id)

        if lab_id:
            org = await resolve_by_id_or_fhir(db, Organization, lab_id)
            if not org:
                return []
            stmt = stmt.where(ServiceRequest.organization_id == org.id)

        if status_filter:
            stmt = stmt.where(ServiceRequest.status == status_filter)

        stmt = stmt.order_by(ServiceRequest.created_at.desc())
        res = await db.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def update_status(db: AsyncSession, request_id: str, new_status: str) -> ServiceRequest:
        """Update request status (pending, accepted, in-progress, completed, rejected)."""
        sr = await resolve_by_id_or_fhir(db, ServiceRequest, request_id)
        if not sr or sr.is_deleted:
            raise HTTPException(status_code=404, detail="ServiceRequest not found")

        valid_statuses = {"pending", "accepted", "in-progress", "completed", "rejected"}
        if new_status not in valid_statuses:
            raise HTTPException(status_code=400, detail=f"Invalid status '{new_status}'")

        sr.status = new_status
        if sr.fhir_resource:
            fhir_status_map = {
                "pending": "active",
                "accepted": "active",
                "in-progress": "active",
                "completed": "completed",
                "rejected": "revoked",
            }
            updated_fhir = dict(sr.fhir_resource)
            updated_fhir["status"] = fhir_status_map.get(new_status, "active")
            sr.fhir_resource = updated_fhir

        await db.commit()
        await db.refresh(sr)
        return sr
