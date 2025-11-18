"""
FHIR Resources API using fhir.resources library
Enhanced FHIR R4 compliance with proper resource validation
"""

from fhir.resources.patient import Patient
from fhir.resources.practitioner import Practitioner
from fhir.resources.organization import Organization
from fhir.resources.servicerequest import ServiceRequest
from fhir.resources.diagnosticreport import DiagnosticReport
from fhir.resources.observation import Observation
from fhir.resources.appointment import Appointment
from fhir.resources.task import Task
from fhir.resources.identifier import Identifier
from fhir.resources.humanname import HumanName
from fhir.resources.contactpoint import ContactPoint
from fhir.resources.address import Address
from fhir.resources.codeableconcept import CodeableConcept
from fhir.resources.coding import Coding
from fhir.resources.reference import Reference
from fhir.resources.quantity import Quantity

from datetime import datetime
import uuid
import json

class FHIRResourceManager:
    """Enhanced FHIR Resource Manager using fhir.resources library"""
    
    def __init__(self):
        self.base_url = "http://localhost:8000/fhir"
    
    def create_patient_resource(self, patient_data):
        """Create FHIR Patient resource with proper validation"""
        try:
            # Create identifiers
            identifiers = [
                Identifier(
                    system="http://hospital.example.org/patients",
                    value=patient_data.get("mrn", f"MRN-{uuid.uuid4().hex[:8]}")
                )
            ]
            
            # Create human name
            names = [
                HumanName(
                    use="official",
                    family=patient_data.get("lastName", ""),
                    given=[patient_data.get("firstName", "")]
                )
            ]
            
            # Create contact points
            telecoms = []
            if patient_data.get("phone"):
                telecoms.append(
                    ContactPoint(
                        system="phone",
                        value=patient_data["phone"],
                        use="mobile"
                    )
                )
            if patient_data.get("email"):
                telecoms.append(
                    ContactPoint(
                        system="email",
                        value=patient_data["email"],
                        use="home"
                    )
                )
            
            # Create address
            addresses = []
            if patient_data.get("address"):
                addresses.append(
                    Address(
                        use="home",
                        line=[patient_data["address"]],
                        city=patient_data.get("city", ""),
                        postalCode=patient_data.get("postalCode", "")
                    )
                )
            
            # Create Patient resource
            patient = Patient(
                id=f"patient-{uuid.uuid4().hex[:8]}",
                identifier=identifiers,
                active=True,
                name=names,
                telecom=telecoms,
                gender=patient_data.get("gender", "unknown"),
                birthDate=patient_data.get("birthDate"),
                address=addresses
            )
            
            return patient.dict()
            
        except Exception as e:
            print(f"Error creating Patient resource: {e}")
            return None
    
    def create_service_request_resource(self, request_data):
        """Create FHIR ServiceRequest resource"""
        try:
            # Create identifiers
            identifiers = [
                Identifier(
                    system="http://hospital.example.org/servicerequests",
                    value=request_data.get("identifier", f"SR-{uuid.uuid4().hex[:8]}")
                )
            ]
            
            # Create category
            category = [
                CodeableConcept(
                    coding=[
                        Coding(
                            system="http://snomed.info/sct",
                            code="108252007",
                            display="Laboratory procedure"
                        )
                    ]
                )
            ]
            
            # Create code for the test
            code = CodeableConcept(
                coding=[
                    Coding(
                        system="http://loinc.org",
                        code=request_data.get("testCode", "33747-0"),
                        display=request_data.get("testName", "General laboratory test")
                    )
                ]
            )
            
            # Create references
            subject = Reference(
                reference=f"Patient/{request_data['patientId']}",
                type="Patient"
            )
            
            requester = Reference(
                reference=f"Practitioner/{request_data['practitionerId']}",
                type="Practitioner"
            )
            
            performer = []
            if request_data.get("labId"):
                performer.append(
                    Reference(
                        reference=f"Organization/{request_data['labId']}",
                        type="Organization"
                    )
                )
            
            # Create ServiceRequest
            service_request = ServiceRequest(
                id=f"servicerequest-{uuid.uuid4().hex[:8]}",
                identifier=identifiers,
                status="active",
                intent="order",
                category=category,
                priority=request_data.get("priority", "routine"),
                code=code,
                subject=subject,
                requester=requester,
                performer=performer,
                authoredOn=datetime.now().isoformat(),
                reasonCode=[
                    CodeableConcept(
                        text=request_data.get("reason", "Routine testing")
                    )
                ]
            )
            
            return service_request.dict()
            
        except Exception as e:
            print(f"Error creating ServiceRequest resource: {e}")
            return None
    
    def create_diagnostic_report_resource(self, report_data):
        """Create FHIR DiagnosticReport resource"""
        try:
            # Create identifiers
            identifiers = [
                Identifier(
                    system="http://lab.example.org/reports",
                    value=report_data.get("identifier", f"DR-{uuid.uuid4().hex[:8]}")
                )
            ]
            
            # Create based on reference
            based_on = []
            if report_data.get("serviceRequestId"):
                based_on.append(
                    Reference(
                        reference=f"ServiceRequest/{report_data['serviceRequestId']}",
                        type="ServiceRequest"
                    )
                )
            
            # Create category
            category = [
                CodeableConcept(
                    coding=[
                        Coding(
                            system="http://terminology.hl7.org/CodeSystem/v2-0074",
                            code="LAB",
                            display="Laboratory"
                        )
                    ]
                )
            ]
            
            # Create code
            code = CodeableConcept(
                coding=[
                    Coding(
                        system="http://loinc.org",
                        code=report_data.get("testCode", "33747-0"),
                        display=report_data.get("testName", "Laboratory Report")
                    )
                ]
            )
            
            # Create references
            subject = Reference(
                reference=f"Patient/{report_data['patientId']}",
                type="Patient"
            )
            
            performer = []
            if report_data.get("labId"):
                performer.append(
                    Reference(
                        reference=f"Organization/{report_data['labId']}",
                        type="Organization"
                    )
                )
            
            # Create result references
            result = []
            for obs_id in report_data.get("observationIds", []):
                result.append(
                    Reference(
                        reference=f"Observation/{obs_id}",
                        type="Observation"
                    )
                )
            
            # Create DiagnosticReport
            diagnostic_report = DiagnosticReport(
                id=f"diagnosticreport-{uuid.uuid4().hex[:8]}",
                identifier=identifiers,
                basedOn=based_on,
                status="final",
                category=category,
                code=code,
                subject=subject,
                performer=performer,
                effectiveDateTime=datetime.now().isoformat(),
                issued=datetime.now().isoformat(),
                result=result,
                conclusion=report_data.get("conclusion", "")
            )
            
            return diagnostic_report.dict()
            
        except Exception as e:
            print(f"Error creating DiagnosticReport resource: {e}")
            return None
    
    def create_observation_resource(self, obs_data):
        """Create FHIR Observation resource"""
        try:
            # Create identifiers
            identifiers = [
                Identifier(
                    system="http://lab.example.org/observations",
                    value=obs_data.get("identifier", f"OBS-{uuid.uuid4().hex[:8]}")
                )
            ]
            
            # Create category
            category = [
                CodeableConcept(
                    coding=[
                        Coding(
                            system="http://terminology.hl7.org/CodeSystem/observation-category",
                            code="laboratory",
                            display="Laboratory"
                        )
                    ]
                )
            ]
            
            # Create code
            code = CodeableConcept(
                coding=[
                    Coding(
                        system="http://loinc.org",
                        code=obs_data.get("testCode", "33747-0"),
                        display=obs_data.get("testName", "Laboratory Test")
                    )
                ]
            )
            
            # Create references
            subject = Reference(
                reference=f"Patient/{obs_data['patientId']}",
                type="Patient"
            )
            
            performer = []
            if obs_data.get("labId"):
                performer.append(
                    Reference(
                        reference=f"Organization/{obs_data['labId']}",
                        type="Organization"
                    )
                )
            
            # Create interpretation
            interpretation = []
            if obs_data.get("interpretation"):
                interpretation.append(
                    CodeableConcept(
                        coding=[
                            Coding(
                                system="http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
                                code=obs_data.get("interpretation", "N"),
                                display=obs_data.get("interpretationDisplay", "Normal")
                            )
                        ]
                    )
                )
            
            # Create Observation
            observation_kwargs = {
                "id": f"observation-{uuid.uuid4().hex[:8]}",
                "identifier": identifiers,
                "status": "final",
                "category": category,
                "code": code,
                "subject": subject,
                "performer": performer,
                "effectiveDateTime": datetime.now().isoformat(),
                "interpretation": interpretation
            }
            
            # Add value based on type
            if obs_data.get("valueQuantity"):
                observation_kwargs["valueQuantity"] = Quantity(
                    value=obs_data["valueQuantity"]["value"],
                    unit=obs_data["valueQuantity"]["unit"],
                    system="http://unitsofmeasure.org",
                    code=obs_data["valueQuantity"].get("code", "")
                )
            elif obs_data.get("valueString"):
                observation_kwargs["valueString"] = obs_data["valueString"]
            
            observation = Observation(**observation_kwargs)
            
            return observation.dict()
            
        except Exception as e:
            print(f"Error creating Observation resource: {e}")
            return None
    
    def validate_resource(self, resource_dict, resource_type):
        """Validate FHIR resource"""
        try:
            if resource_type == "Patient":
                Patient(**resource_dict)
            elif resource_type == "ServiceRequest":
                ServiceRequest(**resource_dict)
            elif resource_type == "DiagnosticReport":
                DiagnosticReport(**resource_dict)
            elif resource_type == "Observation":
                Observation(**resource_dict)
            else:
                return False
            
            return True
            
        except Exception as e:
            print(f"Validation error for {resource_type}: {e}")
            return False

# Example usage
if __name__ == "__main__":
    fhir_manager = FHIRResourceManager()
    
    # Test creating a patient resource
    patient_data = {
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@email.com",
        "phone": "+1-555-1234",
        "gender": "male",
        "birthDate": "1990-05-15",
        "address": "123 Main St",
        "city": "New York",
        "postalCode": "10001",
        "mrn": "MRN-001"
    }
    
patient_resource = fhir_manager.create_patient_resource(patient_data)
if patient_resource:
    print("Patient resource created successfully!")
    print(Patient(**patient_resource).json(indent=2))
    
    # Validate the resource
    is_valid = fhir_manager.validate_resource(patient_resource, "Patient")
    print(f"Resource validation: {'Valid' if is_valid else 'Invalid'}")
else:
    print("Failed to create patient resource")
