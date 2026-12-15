"""
FHIR R4 converter and validation module using fhir.resources.R4B.
Constructs, validates, and serializes HL7 FHIR R4 resources.
"""

from datetime import datetime, timezone
from typing import Dict, Any

from fhir.resources.R4B.patient import Patient as FHIRPatient
from fhir.resources.R4B.servicerequest import ServiceRequest as FHIRServiceRequest
from fhir.resources.R4B.diagnosticreport import DiagnosticReport as FHIRDiagnosticReport
from fhir.resources.R4B.observation import Observation as FHIRObservation
from fhir.resources.R4B.specimen import Specimen as FHIRSpecimen
from fhir.resources.R4B.appointment import Appointment as FHIRAppointment, AppointmentParticipant
from fhir.resources.R4B.medicationrequest import MedicationRequest as FHIRMedicationRequest
from fhir.resources.R4B.identifier import Identifier
from fhir.resources.R4B.humanname import HumanName
from fhir.resources.R4B.contactpoint import ContactPoint
from fhir.resources.R4B.address import Address
from fhir.resources.R4B.codeableconcept import CodeableConcept
from fhir.resources.R4B.coding import Coding
from fhir.resources.R4B.reference import Reference
from fhir.resources.R4B.quantity import Quantity


def _iso_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class FHIRConverter:
    """Utility class for converting data to validated FHIR R4 resources."""

    @staticmethod
    def build_patient_resource(patient_data: dict, fhir_id: str) -> Dict[str, Any]:
        """Build and validate FHIR R4 Patient resource."""
        identifiers = [
            Identifier(
                system="http://hospital.example.org/patients",
                value=patient_data.get("mrn", f"MRN-{fhir_id[-8:].upper()}"),
            )
        ]

        names = []
        if patient_data.get("lastName") or patient_data.get("firstName"):
            names.append(
                HumanName(
                    use="official",
                    family=patient_data.get("lastName") or None,
                    given=[patient_data["firstName"]] if patient_data.get("firstName") else None,
                )
            )

        telecoms = []
        if patient_data.get("phone"):
            telecoms.append(ContactPoint(system="phone", value=patient_data["phone"], use="mobile"))
        if patient_data.get("email"):
            telecoms.append(ContactPoint(system="email", value=patient_data["email"], use="home"))

        addresses = []
        if patient_data.get("address"):
            addresses.append(
                Address(
                    use="home",
                    line=[patient_data["address"]],
                    city=patient_data.get("city") or None,
                    postalCode=patient_data.get("postalCode") or None,
                )
            )

        patient = FHIRPatient(
            id=fhir_id,
            identifier=identifiers,
            active=True,
            name=names,
            telecom=telecoms,
            gender=patient_data.get("gender", "unknown"),
            birthDate=patient_data.get("birthDate"),
            address=addresses,
        )

        return patient.model_dump(mode="json", exclude_none=True)

    @staticmethod
    def build_service_request_resource(request_data: dict, fhir_id: str) -> Dict[str, Any]:
        """Build and validate FHIR R4 ServiceRequest resource."""
        identifiers = [
            Identifier(
                system="http://hospital.example.org/servicerequests",
                value=f"SR-{fhir_id[-8:].upper()}",
            )
        ]

        category = [
            CodeableConcept(
                coding=[
                    Coding(
                        system="http://snomed.info/sct",
                        code="108252007",
                        display="Laboratory procedure",
                    )
                ]
            )
        ]

        tests = request_data.get("tests", ["General laboratory test"])
        test_display = ", ".join(tests) if isinstance(tests, list) else str(tests)

        code = CodeableConcept(
            coding=[
                Coding(
                    system="http://loinc.org",
                    code="33747-0",
                    display=test_display,
                )
            ],
            text=test_display,
        )

        subject = Reference(
            reference=f"Patient/{request_data['patientId']}",
            type="Patient",
        )

        requester = None
        if request_data.get("practitionerId"):
            requester = Reference(
                reference=f"Practitioner/{request_data['practitionerId']}",
                type="Practitioner",
            )

        performer = []
        if request_data.get("labId"):
            performer.append(
                Reference(
                    reference=f"Organization/{request_data['labId']}",
                    type="Organization",
                )
            )

        status_map = {
            "pending": "active",
            "accepted": "active",
            "in-progress": "active",
            "completed": "completed",
            "rejected": "revoked",
        }
        fhir_status = status_map.get(request_data.get("status", "active"), "active")

        service_request = FHIRServiceRequest(
            id=fhir_id,
            identifier=identifiers,
            status=fhir_status,
            intent="order",
            category=category,
            priority=request_data.get("priority", "routine"),
            code=code,
            subject=subject,
            requester=requester,
            performer=performer,
            authoredOn=_iso_now(),
            reasonCode=[
                CodeableConcept(text=request_data.get("reason", "Routine testing"))
            ],
        )

        return service_request.model_dump(mode="json", exclude_none=True)

    @staticmethod
    def build_specimen_resource(specimen_data: dict, fhir_id: str) -> Dict[str, Any]:
        """Build and validate FHIR R4 Specimen resource."""
        specimen = FHIRSpecimen(
            id=fhir_id,
            accessionIdentifier=Identifier(
                system="http://lab.example.org/specimens",
                value=specimen_data.get("accessionNumber", f"ACC-{fhir_id[-8:].upper()}"),
            ),
            status=specimen_data.get("status", "available"),
            type=CodeableConcept(
                coding=[
                    Coding(
                        system="http://snomed.info/sct",
                        code=specimen_data.get("typeCode", "119297000"),
                        display=specimen_data.get("typeDisplay", "Blood specimen"),
                    )
                ],
                text=specimen_data.get("typeDisplay", "Blood specimen"),
            ),
            subject=Reference(
                reference=f"Patient/{specimen_data['patientId']}",
                type="Patient",
            ),
            request=[
                Reference(
                    reference=f"ServiceRequest/{specimen_data['serviceRequestId']}",
                    type="ServiceRequest",
                )
            ]
            if specimen_data.get("serviceRequestId")
            else None,
            receivedTime=specimen_data.get("collectedDateTime") or _iso_now(),
        )
        return specimen.model_dump(mode="json", exclude_none=True)

    @staticmethod
    def build_observation_resource(obs_data: dict, fhir_id: str) -> Dict[str, Any]:
        """Build and validate FHIR R4 Observation resource."""
        identifiers = [
            Identifier(
                system="http://lab.example.org/observations",
                value=f"OBS-{fhir_id[-8:].upper()}",
            )
        ]

        category = [
            CodeableConcept(
                coding=[
                    Coding(
                        system="http://terminology.hl7.org/CodeSystem/observation-category",
                        code="laboratory",
                        display="Laboratory",
                    )
                ]
            )
        ]

        code = CodeableConcept(
            coding=[
                Coding(
                    system="http://loinc.org",
                    code=obs_data.get("testCode", "33747-0"),
                    display=obs_data.get("testName", "Laboratory Test"),
                )
            ],
            text=obs_data.get("testName", "Laboratory Test"),
        )

        subject = Reference(
            reference=f"Patient/{obs_data['patientId']}",
            type="Patient",
        )

        performer = []
        if obs_data.get("labId"):
            performer.append(
                Reference(
                    reference=f"Organization/{obs_data['labId']}",
                    type="Organization",
                )
            )

        interpretation = []
        if obs_data.get("interpretation"):
            interpretation.append(
                CodeableConcept(
                    coding=[
                        Coding(
                            system="http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
                            code=obs_data.get("interpretation", "N"),
                            display=obs_data.get("interpretationDisplay", "Normal"),
                        )
                    ]
                )
            )

        obs_kwargs: Dict[str, Any] = {
            "id": fhir_id,
            "identifier": identifiers,
            "status": obs_data.get("status", "final"),
            "category": category,
            "code": code,
            "subject": subject,
            "performer": performer,
            "effectiveDateTime": _iso_now(),
            "interpretation": interpretation,
        }

        if obs_data.get("valueQuantity"):
            unit_val = obs_data["valueQuantity"].get("unit") or None
            code_val = obs_data["valueQuantity"].get("code") or unit_val
            obs_kwargs["valueQuantity"] = Quantity(
                value=obs_data["valueQuantity"]["value"],
                unit=unit_val,
                system="http://unitsofmeasure.org" if code_val else None,
                code=code_val,
            )
        elif obs_data.get("valueString"):
            obs_kwargs["valueString"] = obs_data["valueString"]

        observation = FHIRObservation(**obs_kwargs)
        return observation.model_dump(mode="json", exclude_none=True)

    @staticmethod
    def build_diagnostic_report_resource(report_data: dict, fhir_id: str) -> Dict[str, Any]:
        """Build and validate FHIR R4 DiagnosticReport resource."""
        identifiers = [
            Identifier(
                system="http://lab.example.org/reports",
                value=f"DR-{fhir_id[-8:].upper()}",
            )
        ]

        based_on = []
        if report_data.get("requestId"):
            based_on.append(
                Reference(
                    reference=f"ServiceRequest/{report_data['requestId']}",
                    type="ServiceRequest",
                )
            )

        category = [
            CodeableConcept(
                coding=[
                    Coding(
                        system="http://terminology.hl7.org/CodeSystem/v2-0074",
                        code="LAB",
                        display="Laboratory",
                    )
                ]
            )
        ]

        code = CodeableConcept(
            coding=[
                Coding(
                    system="http://loinc.org",
                    code="57698-3",
                    display=report_data.get("testName", "Pathology Report"),
                )
            ],
            text=report_data.get("testName", "Pathology Report"),
        )

        subject = Reference(
            reference=f"Patient/{report_data['patientId']}",
            type="Patient",
        )

        performer = []
        if report_data.get("labId"):
            performer.append(
                Reference(
                    reference=f"Organization/{report_data['labId']}",
                    type="Organization",
                )
            )

        result_refs = []
        for obs_id in report_data.get("observationIds", []):
            result_refs.append(
                Reference(
                    reference=f"Observation/{obs_id}",
                    type="Observation",
                )
            )

        report = FHIRDiagnosticReport(
            id=fhir_id,
            identifier=identifiers,
            basedOn=based_on,
            status="final",
            category=category,
            code=code,
            subject=subject,
            performer=performer,
            result=result_refs or None,
            effectiveDateTime=_iso_now(),
            issued=_iso_now(),
            conclusion=report_data.get("interpretation") or None,
        )

        return report.model_dump(mode="json", exclude_none=True)

    @staticmethod
    def build_appointment_resource(appt_data: dict, fhir_id: str) -> Dict[str, Any]:
        """Build and validate FHIR R4 Appointment resource."""
        participants = [
            AppointmentParticipant(
                actor=Reference(
                    reference=f"Patient/{appt_data['patientId']}",
                    type="Patient",
                ),
                status="accepted",
            )
        ]
        if appt_data.get("practitionerId"):
            participants.append(
                AppointmentParticipant(
                    actor=Reference(
                        reference=f"Practitioner/{appt_data['practitionerId']}",
                        type="Practitioner",
                    ),
                    status="accepted",
                )
            )
        if appt_data.get("labId"):
            participants.append(
                AppointmentParticipant(
                    actor=Reference(
                        reference=f"Organization/{appt_data['labId']}",
                        type="Organization",
                    ),
                    status="accepted",
                )
            )

        status_map = {
            "requested": "proposed",
            "booked": "booked",
            "confirmed": "booked",
            "fulfilled": "fulfilled",
            "cancelled": "cancelled",
        }

        appt = FHIRAppointment(
            id=fhir_id,
            status=status_map.get(appt_data.get("status", "booked"), "booked"),
            description=appt_data.get("reason") or "Clinical consultation / pathology visit",
            start=appt_data.get("startTime"),
            end=appt_data.get("endTime"),
            participant=participants,
        )
        return appt.model_dump(mode="json", exclude_none=True)

    @staticmethod
    def build_medication_request_resource(med_data: dict, fhir_id: str) -> Dict[str, Any]:
        """Build and validate FHIR R4 MedicationRequest resource."""
        med_names = ", ".join(m.get("name", "") for m in med_data.get("medicines", [])) or "Medication"
        med_req = FHIRMedicationRequest(
            id=fhir_id,
            status=med_data.get("status", "active"),
            intent="order",
            medicationCodeableConcept=CodeableConcept(text=med_names),
            subject=Reference(
                reference=f"Patient/{med_data['patientId']}",
                type="Patient",
            ),
            requester=Reference(
                reference=f"Practitioner/{med_data['practitionerId']}",
                type="Practitioner",
            )
            if med_data.get("practitionerId")
            else None,
            authoredOn=_iso_now(),
        )
        return med_req.model_dump(mode="json", exclude_none=True)
