"""
DiagnosticReport Service — creates, links Observations & ServiceRequests,
and resolves real patient/lab/doctor context.
"""

import uuid
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException

from app.models.diagnostic_report import DiagnosticReport
from app.models.observation import Observation
from app.models.patient import Patient
from app.models.service_request import ServiceRequest
from app.models.organization import Organization
from app.models.practitioner import Practitioner
from app.models.payment import Payment
from app.schemas.diagnostic_report import DiagnosticReportCreate
from app.fhir.converter import FHIRConverter
from app.services.utils import resolve_by_id_or_fhir
from app.services.email_service import EmailService


class ReportService:

    @staticmethod
    async def create_diagnostic_report(
        db: AsyncSession, req: DiagnosticReportCreate
    ) -> Dict[str, Any]:
        """Upload test results, link ServiceRequest & Observations, and generate DiagnosticReport."""
        patient = await resolve_by_id_or_fhir(db, Patient, req.patientId)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")

        sr = await resolve_by_id_or_fhir(db, ServiceRequest, req.requestId)
        org = await resolve_by_id_or_fhir(db, Organization, req.labId)

        test_name = req.testName
        if not test_name and sr and sr.test_names:
            test_name = ", ".join(sr.test_names)
        test_name = test_name or "Pathology Test Report"

        fhir_id = f"diagnosticreport-{uuid.uuid4().hex[:8]}"

        obs_fhir_ids: List[str] = []
        linked_observations: List[Observation] = []
        for oid in req.observationIds:
            obs = await resolve_by_id_or_fhir(db, Observation, oid)
            if obs:
                linked_observations.append(obs)
                obs_fhir_ids.append(obs.fhir_id)

        if not linked_observations and sr:
            sr_obs_res = await db.execute(
                select(Observation).where(
                    Observation.service_request_id == sr.id,
                    Observation.is_deleted == False,
                )
            )
            linked_observations = list(sr_obs_res.scalars().all())
            obs_fhir_ids = [o.fhir_id for o in linked_observations]

        report_dict = {
            "requestId": sr.fhir_id if sr else req.requestId,
            "patientId": patient.fhir_id,
            "labId": org.fhir_id if org else req.labId,
            "testName": test_name,
            "interpretation": req.interpretation,
            "observationIds": obs_fhir_ids,
        }
        fhir_resource = FHIRConverter.build_diagnostic_report_resource(
            report_dict, fhir_id
        )

        now = datetime.now(timezone.utc)
        report = DiagnosticReport(
            fhir_id=fhir_id,
            status="final",
            patient_id=patient.id,
            service_request_id=sr.id if sr else None,
            organization_id=org.id if org else (sr.organization_id if sr else None),
            test_name=test_name,
            conclusion=req.interpretation,
            results_text=req.results,
            interpretation_text=req.interpretation,
            additional_notes=req.additionalNotes,
            effective_date_time=now,
            issued=now,
            fhir_resource=fhir_resource,
        )

        db.add(report)
        await db.flush()

        for obs in linked_observations:
            obs.diagnostic_report_id = report.id

        if sr:
            sr.status = "completed"
            if sr.fhir_resource:
                sr_fhir = dict(sr.fhir_resource)
                sr_fhir["status"] = "completed"
                sr.fhir_resource = sr_fhir

        await db.commit()
        await db.refresh(report)

        lab_name = org.name if org else "Pathology Laboratory"
        email_sent = False
        if patient.email:
            email_res = await EmailService.send_diagnostic_report_email(
                patient_email=patient.email,
                patient_name=f"{patient.given_name} {patient.family_name}".strip(),
                test_name=test_name,
                lab_name=lab_name,
                interpretation=req.interpretation,
                report_fhir_id=report.fhir_id,
            )
            email_sent = bool(email_res.get("sent"))

        serialized = await ReportService.serialize_report(db, report)
        serialized["emailSent"] = email_sent
        return serialized

    @staticmethod
    async def serialize_report(
        db: AsyncSession, rep: DiagnosticReport
    ) -> Dict[str, Any]:
        patient_name = "Patient"
        patient_fhir_id = ""
        if rep.patient_id:
            p_res = await db.execute(select(Patient).where(Patient.id == rep.patient_id))
            p = p_res.scalars().first()
            if p:
                patient_name = f"{p.given_name} {p.family_name}".strip()
                patient_fhir_id = p.fhir_id

        lab_name = "Pathology Laboratory"
        lab_id_str = str(rep.organization_id or "")
        if rep.organization_id:
            o_res = await db.execute(
                select(Organization).where(Organization.id == rep.organization_id)
            )
            o = o_res.scalars().first()
            if o:
                lab_name = o.name
                lab_id_str = o.fhir_id

        request_id_str = str(rep.service_request_id or "")
        doctor_id_str = None
        doctor_name = None
        if rep.service_request_id:
            sr_res = await db.execute(
                select(ServiceRequest).where(ServiceRequest.id == rep.service_request_id)
            )
            sr = sr_res.scalars().first()
            if sr:
                request_id_str = sr.fhir_id
                doctor_name = sr.doctor_name
                if sr.practitioner_id:
                    pr_res = await db.execute(
                        select(Practitioner).where(Practitioner.id == sr.practitioner_id)
                    )
                    pr = pr_res.scalars().first()
                    if pr:
                        doctor_id_str = str(pr.id)
                        if not doctor_name:
                            doctor_name = f"Dr. {pr.given_name} {pr.family_name}".strip()

        obs_res = await db.execute(
            select(Observation).where(
                Observation.diagnostic_report_id == rep.id,
                Observation.is_deleted == False,
            )
        )
        observations = [
            {
                "id": str(o.id),
                "fhirId": o.fhir_id,
                "testCode": o.test_code,
                "testName": o.test_name,
                "value": (
                    str(o.value_quantity.get("value"))
                    if isinstance(o.value_quantity, dict) and "value" in o.value_quantity
                    else (o.value_string or "")
                ),
                "unit": (
                    o.value_quantity.get("unit", "")
                    if isinstance(o.value_quantity, dict)
                    else ""
                ),
                "referenceRange": (
                    f"{o.reference_range.get('low', {}).get('value', '')} - {o.reference_range.get('high', {}).get('value', '')}"
                    if isinstance(o.reference_range, dict)
                    else None
                ),
                "interpretation": o.interpretation or "N",
                "interpretationDisplay": o.interpretation_display or "Normal",
            }
            for o in obs_res.scalars().all()
        ]

        pay_res = await db.execute(
            select(Payment)
            .where(
                Payment.diagnostic_report_id == rep.id,
                Payment.status == "paid",
                Payment.is_deleted == False,
            )
        )
        paid = pay_res.scalars().first() is not None

        return {
            "id": str(rep.id),
            "fhirId": rep.fhir_id,
            "requestId": request_id_str,
            "patientId": str(rep.patient_id or ""),
            "patientFhirId": patient_fhir_id,
            "patientName": patient_name,
            "labId": lab_id_str,
            "labName": lab_name,
            "testName": rep.test_name or "Pathology Report",
            "results": rep.results_text or "",
            "interpretation": rep.interpretation_text or rep.conclusion or "",
            "additionalNotes": rep.additional_notes,
            "date": (rep.issued or rep.created_at).isoformat()
            if (rep.issued or rep.created_at)
            else "",
            "status": rep.status,
            "doctorId": doctor_id_str,
            "doctorName": doctor_name,
            "paymentStatus": "paid" if paid else "unpaid",
            "observations": observations,
            "fhirResource": rep.fhir_resource,
        }

    @staticmethod
    async def get_reports(
        db: AsyncSession,
        patient_id: Optional[str] = None,
        doctor_id: Optional[str] = None,
        lab_id: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Get diagnostic reports filtered by patient, doctor, or lab."""
        stmt = select(DiagnosticReport).where(DiagnosticReport.is_deleted == False)

        if patient_id:
            patient = await resolve_by_id_or_fhir(db, Patient, patient_id)
            if not patient:
                return []
            stmt = stmt.where(DiagnosticReport.patient_id == patient.id)

        if lab_id:
            org = await resolve_by_id_or_fhir(db, Organization, lab_id)
            if not org:
                return []
            stmt = stmt.where(DiagnosticReport.organization_id == org.id)

        if doctor_id:
            prac = await resolve_by_id_or_fhir(db, Practitioner, doctor_id)
            if not prac:
                return []
            sr_res = await db.execute(
                select(ServiceRequest.id).where(ServiceRequest.practitioner_id == prac.id)
            )
            sr_ids = [row[0] for row in sr_res.all()]
            if not sr_ids:
                return []
            stmt = stmt.where(DiagnosticReport.service_request_id.in_(sr_ids))

        stmt = stmt.order_by(DiagnosticReport.created_at.desc())
        res = await db.execute(stmt)
        reports = list(res.scalars().all())
        return [await ReportService.serialize_report(db, rep) for rep in reports]
