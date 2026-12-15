"""
Appointment Service — FHIR R4 Appointment scheduling for patients, doctors, and labs.
"""

import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException

from app.models.appointment import Appointment
from app.models.patient import Patient
from app.models.practitioner import Practitioner
from app.models.organization import Organization
from app.models.service_request import ServiceRequest
from app.schemas.appointment import AppointmentCreate
from app.fhir.converter import FHIRConverter
from app.services.utils import resolve_by_id_or_fhir


class AppointmentService:

    @staticmethod
    async def create_appointment(db: AsyncSession, req: AppointmentCreate) -> Appointment:
        patient = await resolve_by_id_or_fhir(db, Patient, req.patientId)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")

        prac = await resolve_by_id_or_fhir(db, Practitioner, req.practitionerId)
        org = await resolve_by_id_or_fhir(db, Organization, req.labId)
        sr = await resolve_by_id_or_fhir(db, ServiceRequest, req.serviceRequestId)

        try:
            start_dt = datetime.fromisoformat(req.startTime.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid startTime ISO format")

        if req.endTime:
            try:
                end_dt = datetime.fromisoformat(req.endTime.replace("Z", "+00:00"))
            except ValueError:
                raise HTTPException(status_code=400, detail="Invalid endTime ISO format")
        else:
            end_dt = start_dt + timedelta(minutes=30)

        if start_dt.tzinfo is None:
            start_dt = start_dt.replace(tzinfo=timezone.utc)
        if end_dt.tzinfo is None:
            end_dt = end_dt.replace(tzinfo=timezone.utc)

        fhir_id = f"appointment-{uuid.uuid4().hex[:8]}"
        patient_name = f"{patient.given_name} {patient.family_name}".strip()
        doctor_name = f"Dr. {prac.given_name} {prac.family_name}".strip() if prac else None
        lab_name = org.name if org else None

        fhir_resource = FHIRConverter.build_appointment_resource(
            {
                "patientId": patient.fhir_id,
                "practitionerId": prac.fhir_id if prac else None,
                "labId": org.fhir_id if org else None,
                "status": "booked",
                "reason": req.reason,
                "startTime": start_dt.isoformat(),
                "endTime": end_dt.isoformat(),
            },
            fhir_id,
        )

        appt = Appointment(
            fhir_id=fhir_id,
            status="booked",
            patient_id=patient.id,
            practitioner_id=prac.id if prac else None,
            organization_id=org.id if org else None,
            service_request_id=sr.id if sr else None,
            patient_name=patient_name,
            doctor_name=doctor_name,
            lab_name=lab_name,
            start_time=start_dt,
            end_time=end_dt,
            appointment_type=req.appointmentType or "consultation",
            reason=req.reason,
            notes=req.notes,
            fhir_resource=fhir_resource,
        )
        db.add(appt)
        await db.commit()
        await db.refresh(appt)
        return appt

    @staticmethod
    async def list_appointments(
        db: AsyncSession,
        patient_id: Optional[str] = None,
        doctor_id: Optional[str] = None,
        lab_id: Optional[str] = None,
    ) -> List[Appointment]:
        stmt = select(Appointment).where(Appointment.is_deleted == False)

        if patient_id:
            patient = await resolve_by_id_or_fhir(db, Patient, patient_id)
            if not patient:
                return []
            stmt = stmt.where(Appointment.patient_id == patient.id)

        if doctor_id:
            prac = await resolve_by_id_or_fhir(db, Practitioner, doctor_id)
            if not prac:
                return []
            stmt = stmt.where(Appointment.practitioner_id == prac.id)

        if lab_id:
            org = await resolve_by_id_or_fhir(db, Organization, lab_id)
            if not org:
                return []
            stmt = stmt.where(Appointment.organization_id == org.id)

        stmt = stmt.order_by(Appointment.start_time.desc())
        res = await db.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def update_status(
        db: AsyncSession, appointment_id: str, new_status: str, notes: Optional[str] = None
    ) -> Appointment:
        appt = await resolve_by_id_or_fhir(db, Appointment, appointment_id)
        if not appt or appt.is_deleted:
            raise HTTPException(status_code=404, detail="Appointment not found")

        valid = {"requested", "booked", "confirmed", "fulfilled", "cancelled"}
        if new_status not in valid:
            raise HTTPException(status_code=400, detail=f"Invalid appointment status '{new_status}'")

        appt.status = new_status
        if notes is not None:
            appt.notes = notes
        if appt.fhir_resource:
            updated = dict(appt.fhir_resource)
            updated["status"] = "fulfilled" if new_status == "fulfilled" else ("cancelled" if new_status == "cancelled" else "booked")
            appt.fhir_resource = updated

        await db.commit()
        await db.refresh(appt)
        return appt
