"""
FHIR Client for interacting with FHIR resources
Demonstrates FHIR R4 resource creation and management
"""

import requests
import json
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any

class FHIRClient:
    """Client for FHIR server interactions"""
    
    def __init__(self, base_url: str = "http://localhost:8000"):
        self.base_url = base_url
        self.session = requests.Session()
    
    def create_patient(self, patient_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a FHIR Patient resource"""
        patient_resource = {
            "resourceType": "Patient",
            "identifier": [{
                "system": "http://hospital.example.org/patients",
                "value": patient_data.get("mrn", "")
            }],
            "active": True,
            "name": [{
                "use": "official",
                "family": patient_data.get("lastName", ""),
                "given": [patient_data.get("firstName", "")]
            }],
            "telecom": [
                {
                    "system": "phone",
                    "value": patient_data.get("phone", ""),
                    "use": "mobile"
                },
                {
                    "system": "email",
                    "value": patient_data.get("email", ""),
                    "use": "home"
                }
            ],
            "gender": patient_data.get("gender", "unknown"),
            "birthDate": patient_data.get("birthDate"),
            "address": [{
                "use": "home",
                "line": [patient_data.get("address", "")],
                "city": patient_data.get("city", ""),
                "postalCode": patient_data.get("postalCode", "")
            }]
        }
        
        response = self.session.post(
            f"{self.base_url}/fhir/Patient",
            json=patient_resource
        )
        response.raise_for_status()
        return response.json()
    
    def create_service_request(self, request_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a FHIR ServiceRequest for pathology tests"""
        service_request = {
            "resourceType": "ServiceRequest",
            "identifier": [{
                "system": "http://hospital.example.org/servicerequests",
                "value": request_data.get("identifier", "")
            }],
            "status": "active",
            "intent": "order",
            "category": [{
                "coding": [{
                    "system": "http://snomed.info/sct",
                    "code": "108252007",
                    "display": "Laboratory procedure"
                }]
            }],
            "priority": request_data.get("priority", "routine"),
            "code": {
                "coding": [{
                    "system": "http://loinc.org",
                    "code": request_data.get("testCode", "33747-0"),
                    "display": request_data.get("testName", "General laboratory test")
                }]
            },
            "subject": {
                "reference": f"Patient/{request_data['patientId']}",
                "type": "Patient"
            },
            "requester": {
                "reference": f"Practitioner/{request_data['practitionerId']}",
                "type": "Practitioner"
            },
            "performer": [{
                "reference": f"Organization/{request_data.get('labId', '')}",
                "type": "Organization"
            }],
            "authoredOn": datetime.now().isoformat(),
            "reasonCode": [{
                "text": request_data.get("reason", "Routine testing")
            }],
            "note": [{
                "text": request_data.get("notes", "")
            }]
        }
        
        response = self.session.post(
            f"{self.base_url}/fhir/ServiceRequest",
            json=service_request
        )
        response.raise_for_status()
        return response.json()
    
    def create_diagnostic_report(self, report_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a FHIR DiagnosticReport"""
        diagnostic_report = {
            "resourceType": "DiagnosticReport",
            "identifier": [{
                "system": "http://lab.example.org/reports",
                "value": report_data.get("identifier", "")
            }],
            "basedOn": [{
                "reference": f"ServiceRequest/{report_data['serviceRequestId']}",
                "type": "ServiceRequest"
            }],
            "status": "final",
            "category": [{
                "coding": [{
                    "system": "http://terminology.hl7.org/CodeSystem/v2-0074",
                    "code": "LAB",
                    "display": "Laboratory"
                }]
            }],
            "code": {
                "coding": [{
                    "system": "http://loinc.org",
                    "code": report_data.get("testCode", "33747-0"),
                    "display": report_data.get("testName", "Laboratory Report")
                }]
            },
            "subject": {
                "reference": f"Patient/{report_data['patientId']}",
                "type": "Patient"
            },
            "performer": [{
                "reference": f"Organization/{report_data['labId']}",
                "type": "Organization"
            }],
            "effectiveDateTime": datetime.now().isoformat(),
            "issued": datetime.now().isoformat(),
            "result": [
                {
                    "reference": f"Observation/{obs_id}",
                    "type": "Observation"
                } for obs_id in report_data.get("observationIds", [])
            ],
            "conclusion": report_data.get("conclusion", "")
        }
        
        response = self.session.post(
            f"{self.base_url}/fhir/DiagnosticReport",
            json=diagnostic_report
        )
        response.raise_for_status()
        return response.json()
    
    def create_observation(self, obs_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a FHIR Observation"""
        observation = {
            "resourceType": "Observation",
            "identifier": [{
                "system": "http://lab.example.org/observations",
                "value": obs_data.get("identifier", "")
            }],
            "status": "final",
            "category": [{
                "coding": [{
                    "system": "http://terminology.hl7.org/CodeSystem/observation-category",
                    "code": "laboratory",
                    "display": "Laboratory"
                }]
            }],
            "code": {
                "coding": [{
                    "system": "http://loinc.org",
                    "code": obs_data.get("testCode", "33747-0"),
                    "display": obs_data.get("testName", "Laboratory Test")
                }]
            },
            "subject": {
                "reference": f"Patient/{obs_data['patientId']}",
                "type": "Patient"
            },
            "performer": [{
                "reference": f"Organization/{obs_data['labId']}",
                "type": "Organization"
            }],
            "effectiveDateTime": datetime.now().isoformat(),
            "interpretation": [{
                "coding": [{
                    "system": "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
                    "code": obs_data.get("interpretation", "N"),
                    "display": obs_data.get("interpretationDisplay", "Normal")
                }]
            }],
            "referenceRange": [{
                "low": {
                    "value": obs_data.get("referenceLow"),
                    "unit": obs_data.get("unit", "")
                },
                "high": {
                    "value": obs_data.get("referenceHigh"),
                    "unit": obs_data.get("unit", "")
                }
            }]
        }
        
        # Add value based on type
        if obs_data.get("valueQuantity"):
            observation["valueQuantity"] = {
                "value": obs_data["valueQuantity"]["value"],
                "unit": obs_data["valueQuantity"]["unit"],
                "system": "http://unitsofmeasure.org",
                "code": obs_data["valueQuantity"].get("code", "")
            }
        elif obs_data.get("valueString"):
            observation["valueString"] = obs_data["valueString"]
        
        response = self.session.post(
            f"{self.base_url}/fhir/Observation",
            json=observation
        )
        response.raise_for_status()
        return response.json()
    
    def get_patient_service_requests(self, patient_id: str) -> List[Dict[str, Any]]:
        """Get all ServiceRequests for a patient"""
        response = self.session.get(
            f"{self.base_url}/fhir/ServiceRequest",
            params={"patient_id": patient_id}
        )
        response.raise_for_status()
        bundle = response.json()
        return [entry["resource"] for entry in bundle.get("entry", [])]
    
    def update_service_request_status(self, request_id: str, status: str) -> Dict[str, Any]:
        """Update ServiceRequest status"""
        # In a real implementation, this would use FHIR PATCH or PUT
        update_data = {"status": status}
        response = self.session.patch(
            f"{self.base_url}/fhir/ServiceRequest/{request_id}",
            json=update_data
        )
        response.raise_for_status()
        return response.json()

# Example usage and test scenarios
def demo_pathology_workflow():
    """Demonstrate complete pathology workflow using FHIR resources"""
    client = FHIRClient()
    
    print("=== FHIR Pathology Workflow Demo ===\n")
    
    # Step 1: Create Patient
    print("1. Creating Patient...")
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
    
    try:
        patient = client.create_patient(patient_data)
        patient_id = patient["id"]
        print(f"✓ Patient created: {patient_id}")
        print(f"  Name: {patient['name'][0]['given'][0]} {patient['name'][0]['family']}")
        print(f"  FHIR ID: {patient_id}\n")
    except Exception as e:
        print(f"✗ Error creating patient: {e}\n")
        return
    
    # Step 2: Create ServiceRequest (Doctor prescribes tests)
    print("2. Doctor prescribing tests...")
    service_request_data = {
        "patientId": patient_id,
        "practitionerId": "prac-001",
        "testCode": "57698-3",
        "testName": "Lipid panel with direct LDL",
        "priority": "routine",
        "reason": "Annual health checkup",
        "notes": "Patient reports fatigue, check lipid levels",
        "identifier": "SR-001"
    }
    
    try:
        service_request = client.create_service_request(service_request_data)
        service_request_id = service_request["id"]
        print(f"✓ ServiceRequest created: {service_request_id}")
        print(f"  Test: {service_request['code']['coding'][0]['display']}")
        print(f"  Priority: {service_request['priority']}")
        print(f"  Status: {service_request['status']}\n")
    except Exception as e:
        print(f"✗ Error creating service request: {e}\n")
        return
    
    # Step 3: Create Observations (Lab results)
    print("3. Lab processing and creating observations...")
    observations = []
    
    # Total Cholesterol
    obs_data_1 = {
        "patientId": patient_id,
        "labId": "lab-001",
        "testCode": "2093-3",
        "testName": "Cholesterol, Total",
        "valueQuantity": {"value": 195, "unit": "mg/dL", "code": "mg/dL"},
        "interpretation": "N",
        "interpretationDisplay": "Normal",
        "referenceLow": 100,
        "referenceHigh": 200,
        "unit": "mg/dL",
        "identifier": "OBS-001"
    }
    
    # HDL Cholesterol
    obs_data_2 = {
        "patientId": patient_id,
        "labId": "lab-001",
        "testCode": "2085-9",
        "testName": "HDL Cholesterol",
        "valueQuantity": {"value": 45, "unit": "mg/dL", "code": "mg/dL"},
        "interpretation": "L",
        "interpretationDisplay": "Low",
        "referenceLow": 50,
        "referenceHigh": 100,
        "unit": "mg/dL",
        "identifier": "OBS-002"
    }
    
    # LDL Cholesterol
    obs_data_3 = {
        "patientId": patient_id,
        "labId": "lab-001",
        "testCode": "18262-6",
        "testName": "LDL Cholesterol",
        "valueQuantity": {"value": 125, "unit": "mg/dL", "code": "mg/dL"},
        "interpretation": "N",
        "interpretationDisplay": "Normal",
        "referenceLow": 0,
        "referenceHigh": 130,
        "unit": "mg/dL",
        "identifier": "OBS-003"
    }
    
    for obs_data in [obs_data_1, obs_data_2, obs_data_3]:
        try:
            observation = client.create_observation(obs_data)
            observations.append(observation["id"])
            print(f"✓ Observation created: {observation['code']['coding'][0]['display']}")
            print(f"  Value: {observation.get('valueQuantity', {}).get('value', 'N/A')} {observation.get('valueQuantity', {}).get('unit', '')}")
            print(f"  Interpretation: {observation['interpretation'][0]['coding'][0]['display']}")
        except Exception as e:
            print(f"✗ Error creating observation: {e}")
    
    print()
    
    # Step 4: Create DiagnosticReport
    print("4. Creating diagnostic report...")
    report_data = {
        "patientId": patient_id,
        "serviceRequestId": service_request_id,
        "labId": "lab-001",
        "testCode": "57698-3",
        "testName": "Lipid Panel Report",
        "observationIds": observations,
        "conclusion": "Lipid panel shows slightly low HDL cholesterol. Recommend lifestyle modifications and follow-up in 3 months.",
        "identifier": "DR-001"
    }
    
    try:
        diagnostic_report = client.create_diagnostic_report(report_data)
        report_id = diagnostic_report["id"]
        print(f"✓ DiagnosticReport created: {report_id}")
        print(f"  Test: {diagnostic_report['code']['coding'][0]['display']}")
        print(f"  Status: {diagnostic_report['status']}")
        print(f"  Conclusion: {diagnostic_report['conclusion']}\n")
    except Exception as e:
        print(f"✗ Error creating diagnostic report: {e}\n")
    
    # Step 5: Query patient's service requests
    print("5. Querying patient's service requests...")
    try:
        service_requests = client.get_patient_service_requests(patient_id)
        print(f"✓ Found {len(service_requests)} service request(s) for patient")
        for sr in service_requests:
            print(f"  - {sr['code']['coding'][0]['display']} (Status: {sr['status']})")
    except Exception as e:
        print(f"✗ Error querying service requests: {e}")
    
    print("\n=== Workflow Complete ===")
    print("FHIR resources created successfully!")
    print("- Patient resource with demographics")
    print("- ServiceRequest for lab tests")
    print("- Multiple Observation resources with results")
    print("- DiagnosticReport with clinical interpretation")

if __name__ == "__main__":
    demo_pathology_workflow()
