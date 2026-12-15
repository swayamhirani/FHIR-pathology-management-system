"""
FHIR R4 Resource Validation & End-to-End 12-Step Clinical Workflow Tests.
"""

import os
import uuid
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy import text

from app.fhir.converter import FHIRConverter
from app.main import app
from app.database import engine, init_db, async_session_factory
from app.seed import seed_initial_directory


def test_fhir_r4_resource_builders():
    """Verify every FHIR R4 resource builder constructs compliant JSON payloads."""
    p_id = "patient-test01"
    sr_id = "servicerequest-test01"
    spec_id = "specimen-test01"
    obs_id = "observation-test01"
    dr_id = "diagnosticreport-test01"
    appt_id = "appointment-test01"
    med_id = "medicationrequest-test01"

    p = FHIRConverter.build_patient_resource(
        {
            "firstName": "Jane",
            "lastName": "Doe",
            "email": "jane@example.com",
            "phone": "+1-555-0101",
            "gender": "female",
        },
        p_id,
    )
    assert p["resourceType"] == "Patient"
    assert p["id"] == p_id

    sr = FHIRConverter.build_service_request_resource(
        {
            "patientId": p_id,
            "practitionerId": "doc-001",
            "labId": "lab-001",
            "tests": ["Complete Blood Count (CBC)", "HbA1c"],
            "priority": "routine",
            "reason": "Persistent fatigue",
        },
        sr_id,
    )
    assert sr["resourceType"] == "ServiceRequest"
    assert sr["subject"]["reference"] == f"Patient/{p_id}"

    spec = FHIRConverter.build_specimen_resource(
        {
            "accessionNumber": "ACC-1001",
            "typeDisplay": "Venous Blood (EDTA)",
            "patientId": p_id,
            "serviceRequestId": sr_id,
        },
        spec_id,
    )
    assert spec["resourceType"] == "Specimen"
    assert spec["subject"]["reference"] == f"Patient/{p_id}"

    obs = FHIRConverter.build_observation_resource(
        {
            "patientId": p_id,
            "labId": "lab-001",
            "testCode": "718-7",
            "testName": "Hemoglobin",
            "valueQuantity": {"value": 13.8, "unit": "g/dL", "code": "g/dL"},
            "interpretation": "N",
            "interpretationDisplay": "Normal",
        },
        obs_id,
    )
    assert obs["resourceType"] == "Observation"
    assert obs["valueQuantity"]["value"] == 13.8

    dr = FHIRConverter.build_diagnostic_report_resource(
        {
            "requestId": sr_id,
            "patientId": p_id,
            "labId": "lab-001",
            "testName": "Complete Blood Count (CBC)",
            "interpretation": "Normal - Within reference range",
            "observationIds": [obs_id],
        },
        dr_id,
    )
    assert dr["resourceType"] == "DiagnosticReport"
    assert dr["result"][0]["reference"] == f"Observation/{obs_id}"

    appt = FHIRConverter.build_appointment_resource(
        {
            "patientId": p_id,
            "practitionerId": "doc-001",
            "status": "booked",
            "reason": "Initial consultation",
            "startTime": "2026-12-20T10:00:00+00:00",
            "endTime": "2026-12-20T10:30:00+00:00",
        },
        appt_id,
    )
    assert appt["resourceType"] == "Appointment"

    med = FHIRConverter.build_medication_request_resource(
        {
            "patientId": p_id,
            "practitionerId": "doc-001",
            "medicines": [{"name": "Vitamin D3", "dosage": "1000 IU"}],
        },
        med_id,
    )
    assert med["resourceType"] == "MedicationRequest"


@pytest_asyncio.fixture
async def db_available():
    try:
        async with engine.begin() as conn:
            await conn.execute(text("CREATE SCHEMA IF NOT EXISTS fhir;"))
            await conn.execute(text("CREATE SCHEMA IF NOT EXISTS audit;"))
        await init_db()
        async with async_session_factory() as session:
            await seed_initial_directory(session)
        return True
    except Exception as exc:
        pytest.skip(f"PostgreSQL unavailable for live E2E test: {exc}")


@pytest.mark.asyncio
async def test_12_step_clinical_workflow(db_available):
    """
    Executes the complete 12-step Patient -> Doctor -> Laboratory -> Patient workflow
    against FastAPI + PostgreSQL.
    """
    unique_suffix = uuid.uuid4().hex[:6]
    patient_email = f"e2e.patient.{unique_suffix}@example.com"
    patient_pwd = "Patient@123"

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Patient registers
        reg_resp = await client.post(
            "/auth/register",
            json={
                "firstName": "Aarav",
                "lastName": "Mehta",
                "email": patient_email,
                "phone": "+1-555-0192",
                "gender": "male",
                "complaint": "Persistent fatigue and mild dizziness",
                "severity": "moderate",
                "password": patient_pwd,
            },
        )
        assert reg_resp.status_code == 200, reg_resp.text
        reg_data = reg_resp.json()
        patient_username = reg_data["user"]["username"]
        patient_id = reg_data["user"]["patientId"]

        # 2. Patient logs in
        pat_login = await client.post(
            "/auth/login",
            json={"username": patient_username, "password": patient_pwd, "role": "patient"},
        )
        assert pat_login.status_code == 200, pat_login.text
        pat_token = pat_login.json()["access_token"]
        pat_headers = {"Authorization": f"Bearer {pat_token}"}

        # 3. Patient requests an appointment
        pracs = (await client.get("/api/practitioners")).json()
        assert len(pracs) > 0
        doctor_id = pracs[0]["id"]

        appt_resp = await client.post(
            "/api/appointments",
            headers=pat_headers,
            json={
                "patientId": patient_id,
                "practitionerId": doctor_id,
                "startTime": "2026-12-22T10:00:00Z",
                "appointmentType": "consultation",
                "reason": "Fatigue evaluation",
            },
        )
        assert appt_resp.status_code == 200, appt_resp.text

        # 4. Doctor logs in and sees appointment & patient info
        doc_login = await client.post(
            "/auth/login",
            json={"username": "dr.johnson", "password": "doc123", "role": "doctor"},
        )
        assert doc_login.status_code == 200, doc_login.text
        doc_token = doc_login.json()["access_token"]
        doc_headers = {"Authorization": f"Bearer {doc_token}"}

        doc_appts = (await client.get("/api/appointments", headers=doc_headers)).json()
        assert any(a["patientId"] == patient_id for a in doc_appts)
        doc_pat_records = (
            await client.get(f"/api/patients/{patient_id}/records", headers=doc_headers)
        ).json()
        assert doc_pat_records["patient"]["email"] == patient_email

        # 5. Doctor creates a pathology test request
        labs = (await client.get("/api/labs/nearby")).json()["labs"]
        assert len(labs) > 0
        lab_id = labs[0]["id"]

        sr_resp = await client.post(
            "/api/service-requests",
            headers=doc_headers,
            json={
                "patientId": patient_id,
                "practitionerId": doctor_id,
                "labId": lab_id,
                "tests": ["Complete Blood Count (CBC)", "HbA1c"],
                "priority": "routine",
                "clinicalReasoning": "Rule out anemia and glycemic abnormalities",
            },
        )
        assert sr_resp.status_code == 200, sr_resp.text
        sr_id = sr_resp.json()["id"]

        # 6. Laboratory logs in and receives the request
        lab_login = await client.post(
            "/auth/login",
            json={"username": "citylab", "password": "lab123", "role": "lab_tech"},
        )
        assert lab_login.status_code == 200, lab_login.text
        lab_token = lab_login.json()["access_token"]
        lab_headers = {"Authorization": f"Bearer {lab_token}"}

        lab_srs = (await client.get("/api/service-requests", headers=lab_headers)).json()
        assert any(r["id"] == sr_id and r["status"] == "pending" for r in lab_srs)

        # 7. Laboratory accepts and starts processing
        acc = await client.patch(
            f"/api/service-requests/{sr_id}/status",
            headers=lab_headers,
            json={"status": "accepted"},
        )
        assert acc.status_code == 200
        proc = await client.patch(
            f"/api/service-requests/{sr_id}/status",
            headers=lab_headers,
            json={"status": "in-progress"},
        )
        assert proc.status_code == 200

        # 8. Laboratory logs specimen and records observation
        spec_resp = await client.post(
            "/api/specimens",
            headers=lab_headers,
            json={
                "patientId": patient_id,
                "serviceRequestId": sr_id,
                "labId": lab_id,
                "typeDisplay": "Venous Blood (EDTA)",
            },
        )
        assert spec_resp.status_code == 200, spec_resp.text

        obs_resp = await client.post(
            "/api/observations",
            headers=lab_headers,
            json={
                "patientId": patient_id,
                "serviceRequestId": sr_id,
                "labId": lab_id,
                "testCode": "718-7",
                "testName": "Hemoglobin",
                "valueQuantity": {"value": 14.1, "unit": "g/dL"},
                "interpretation": "N",
                "interpretationDisplay": "Normal",
            },
        )
        assert obs_resp.status_code == 200, obs_resp.text
        obs_id = obs_resp.json()["id"]

        # 9. Laboratory generates DiagnosticReport
        dr_resp = await client.post(
            "/api/diagnostic-reports",
            headers=lab_headers,
            json={
                "requestId": sr_id,
                "patientId": patient_id,
                "labId": lab_id,
                "testName": "Complete Blood Count (CBC), HbA1c",
                "results": "Hemoglobin: 14.1 g/dL (Normal)\nHbA1c: 5.4%",
                "interpretation": "Normal - Within reference range",
                "observationIds": [obs_id],
            },
        )
        assert dr_resp.status_code == 200, dr_resp.text
        dr_id = dr_resp.json()["id"]

        # 10. Doctor reviews DiagnosticReport
        doc_reports = (
            await client.get(
                f"/api/diagnostic-reports?patient_id={patient_id}",
                headers=doc_headers,
            )
        ).json()
        assert any(r["id"] == dr_id for r in doc_reports)

        # 11 & 12. Patient views completed test status and accesses DiagnosticReport
        pat_srs = (
            await client.get("/api/service-requests", headers=pat_headers)
        ).json()
        assert any(r["id"] == sr_id and r["status"] == "completed" for r in pat_srs)

        pat_reports = (
            await client.get("/api/diagnostic-reports", headers=pat_headers)
        ).json()
        assert any(
            r["id"] == dr_id and len(r["observations"]) == 1 for r in pat_reports
        )
