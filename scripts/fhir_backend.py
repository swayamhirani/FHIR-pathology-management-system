"""
FHIR-compliant Pathology Information Management System Backend
FastAPI implementation with FHIR R4 resources
"""

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import json

# FHIR Resource Models
class FHIRResource(BaseModel):
    resourceType: str
    id: Optional[str] = None
    meta: Optional[Dict[str, Any]] = None
    
class Patient(FHIRResource):
    resourceType: str = "Patient"
    identifier: List[Dict[str, Any]] = []
    active: bool = True
    name: List[Dict[str, Any]] = []
    telecom: List[Dict[str, Any]] = []
    gender: Optional[str] = None
    birthDate: Optional[str] = None
    address: List[Dict[str, Any]] = []

class Practitioner(FHIRResource):
    resourceType: str = "Practitioner"
    identifier: List[Dict[str, Any]] = []
    active: bool = True
    name: List[Dict[str, Any]] = []
    telecom: List[Dict[str, Any]] = []
    qualification: List[Dict[str, Any]] = []

class Organization(FHIRResource):
    resourceType: str = "Organization"
    identifier: List[Dict[str, Any]] = []
    active: bool = True
    name: str
    telecom: List[Dict[str, Any]] = []
    address: List[Dict[str, Any]] = []

class ServiceRequest(FHIRResource):
    resourceType: str = "ServiceRequest"
    identifier: List[Dict[str, Any]] = []
    status: str = "active"  # draft | active | on-hold | revoked | completed
    intent: str = "order"
    category: List[Dict[str, Any]] = []
    priority: str = "routine"  # routine | urgent | asap | stat
    code: Dict[str, Any]
    subject: Dict[str, Any]  # Reference to Patient
    requester: Dict[str, Any]  # Reference to Practitioner
    performer: List[Dict[str, Any]] = []  # Reference to Organization
    reasonCode: List[Dict[str, Any]] = []
    authoredOn: str
    note: List[Dict[str, Any]] = []

class DiagnosticReport(FHIRResource):
    resourceType: str = "DiagnosticReport"
    identifier: List[Dict[str, Any]] = []
    basedOn: List[Dict[str, Any]] = []  # Reference to ServiceRequest
    status: str = "final"  # registered | partial | preliminary | final
    category: List[Dict[str, Any]] = []
    code: Dict[str, Any]
    subject: Dict[str, Any]  # Reference to Patient
    performer: List[Dict[str, Any]] = []  # Reference to Organization
    resultsInterpreter: List[Dict[str, Any]] = []
    result: List[Dict[str, Any]] = []  # Reference to Observation
    conclusion: Optional[str] = None
    effectiveDateTime: str

class Observation(FHIRResource):
    resourceType: str = "Observation"
    identifier: List[Dict[str, Any]] = []
    status: str = "final"  # registered | preliminary | final | amended
    category: List[Dict[str, Any]] = []
    code: Dict[str, Any]
    subject: Dict[str, Any]  # Reference to Patient
    performer: List[Dict[str, Any]] = []
    valueQuantity: Optional[Dict[str, Any]] = None
    valueString: Optional[str] = None
    interpretation: List[Dict[str, Any]] = []
    referenceRange: List[Dict[str, Any]] = []
    effectiveDateTime: str

# FastAPI App
app = FastAPI(title="FHIR Pathology Information System", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage (use PostgreSQL in production)
fhir_store = {
    "Patient": {},
    "Practitioner": {},
    "Organization": {},
    "ServiceRequest": {},
    "DiagnosticReport": {},
    "Observation": {},
    "Appointment": {},
    "Task": {}
}

# Utility functions
def generate_fhir_id(resource_type: str) -> str:
    """Generate FHIR-compliant resource ID"""
    return f"{resource_type.lower()}-{uuid.uuid4().hex[:8]}"

def create_reference(resource_type: str, resource_id: str) -> Dict[str, str]:
    """Create FHIR reference"""
    return {
        "reference": f"{resource_type}/{resource_id}",
        "type": resource_type
    }

# Authentication endpoints
@app.post("/auth/login")
async def login(credentials: Dict[str, str]):
    """Mock authentication endpoint"""
    email = credentials.get("email")
    password = credentials.get("password")
    
    # Mock user validation
    mock_users = {
        "patient@demo.com": {"role": "patient", "name": "John Doe"},
        "doctor@demo.com": {"role": "doctor", "name": "Dr. Sarah Johnson"},
        "lab@demo.com": {"role": "lab", "name": "City Diagnostics"}
    }
    
    if email in mock_users and password == "demo123":
        user = mock_users[email]
        return {
            "token": f"mock-token-{uuid.uuid4().hex[:8]}",
            "user": {
                "id": generate_fhir_id(user["role"]),
                "email": email,
                "name": user["name"],
                "role": user["role"],
                "fhirId": generate_fhir_id(user["role"])
            }
        }
    
    raise HTTPException(status_code=401, detail="Invalid credentials")

# FHIR Resource endpoints
@app.post("/fhir/Patient")
async def create_patient(patient_data: Dict[str, Any]):
    """Create FHIR Patient resource"""
    patient_id = generate_fhir_id("Patient")
    
    patient = Patient(
        id=patient_id,
        identifier=[{
            "system": "http://hospital.example.org/patients",
            "value": patient_id
        }],
        name=[{
            "use": "official",
            "family": patient_data.get("lastName", ""),
            "given": [patient_data.get("firstName", "")]
        }],
        telecom=[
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
        gender=patient_data.get("gender", "unknown"),
        birthDate=patient_data.get("birthDate"),
        address=[{
            "use": "home",
            "line": [patient_data.get("address", "")],
            "city": patient_data.get("city", ""),
            "postalCode": patient_data.get("postalCode", "")
        }]
    )
    
    fhir_store["Patient"][patient_id] = patient.dict()
    return patient.dict()

@app.get("/fhir/Patient/{patient_id}")
async def get_patient(patient_id: str):
    """Get FHIR Patient resource"""
    if patient_id not in fhir_store["Patient"]:
        raise HTTPException(status_code=404, detail="Patient not found")
    return fhir_store["Patient"][patient_id]

@app.post("/fhir/ServiceRequest")
async def create_service_request(request_data: Dict[str, Any]):
    """Create FHIR ServiceRequest for pathology tests"""
    request_id = generate_fhir_id("ServiceRequest")
    
    service_request = ServiceRequest(
        id=request_id,
        identifier=[{
            "system": "http://hospital.example.org/servicerequests",
            "value": request_id
        }],
        status="active",
        intent="order",
        category=[{
            "coding": [{
                "system": "http://snomed.info/sct",
                "code": "108252007",
                "display": "Laboratory procedure"
            }]
        }],
        priority=request_data.get("priority", "routine"),
        code={
            "coding": [{
                "system": "http://loinc.org",
                "code": request_data.get("testCode", "33747-0"),
                "display": request_data.get("testName", "General laboratory test")
            }]
        },
        subject=create_reference("Patient", request_data["patientId"]),
        requester=create_reference("Practitioner", request_data["practitionerId"]),
        performer=[create_reference("Organization", request_data.get("labId", ""))],
        authoredOn=datetime.now().isoformat(),
        reasonCode=[{
            "text": request_data.get("reason", "Routine testing")
        }],
        note=[{
            "text": request_data.get("notes", "")
        }]
    )
    
    fhir_store["ServiceRequest"][request_id] = service_request.dict()
    return service_request.dict()

@app.get("/fhir/ServiceRequest")
async def get_service_requests(patient_id: Optional[str] = None, status: Optional[str] = None):
    """Get ServiceRequests with optional filtering"""
    requests = list(fhir_store["ServiceRequest"].values())
    
    if patient_id:
        requests = [r for r in requests if r["subject"]["reference"].endswith(patient_id)]
    
    if status:
        requests = [r for r in requests if r["status"] == status]
    
    return {"resourceType": "Bundle", "entry": [{"resource": r} for r in requests]}

@app.post("/fhir/DiagnosticReport")
async def create_diagnostic_report(report_data: Dict[str, Any]):
    """Create FHIR DiagnosticReport"""
    report_id = generate_fhir_id("DiagnosticReport")
    
    diagnostic_report = DiagnosticReport(
        id=report_id,
        identifier=[{
            "system": "http://lab.example.org/reports",
            "value": report_id
        }],
        basedOn=[create_reference("ServiceRequest", report_data["serviceRequestId"])],
        status="final",
        category=[{
            "coding": [{
                "system": "http://terminology.hl7.org/CodeSystem/v2-0074",
                "code": "LAB",
                "display": "Laboratory"
            }]
        }],
        code={
            "coding": [{
                "system": "http://loinc.org",
                "code": report_data.get("testCode", "33747-0"),
                "display": report_data.get("testName", "Laboratory Report")
            }]
        },
        subject=create_reference("Patient", report_data["patientId"]),
        performer=[create_reference("Organization", report_data["labId"])],
        effectiveDateTime=datetime.now().isoformat(),
        conclusion=report_data.get("conclusion", "")
    )
    
    fhir_store["DiagnosticReport"][report_id] = diagnostic_report.dict()
    return diagnostic_report.dict()

@app.post("/fhir/Observation")
async def create_observation(obs_data: Dict[str, Any]):
    """Create FHIR Observation"""
    obs_id = generate_fhir_id("Observation")
    
    observation = Observation(
        id=obs_id,
        identifier=[{
            "system": "http://lab.example.org/observations",
            "value": obs_id
        }],
        status="final",
        category=[{
            "coding": [{
                "system": "http://terminology.hl7.org/CodeSystem/observation-category",
                "code": "laboratory",
                "display": "Laboratory"
            }]
        }],
        code={
            "coding": [{
                "system": "http://loinc.org",
                "code": obs_data.get("testCode", "33747-0"),
                "display": obs_data.get("testName", "Laboratory Test")
            }]
        },
        subject=create_reference("Patient", obs_data["patientId"]),
        performer=[create_reference("Organization", obs_data["labId"])],
        effectiveDateTime=datetime.now().isoformat(),
        valueQuantity=obs_data.get("valueQuantity"),
        valueString=obs_data.get("valueString"),
        interpretation=[{
            "coding": [{
                "system": "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
                "code": obs_data.get("interpretation", "N"),
                "display": obs_data.get("interpretationDisplay", "Normal")
            }]
        }]
    )
    
    fhir_store["Observation"][obs_id] = observation.dict()
    return observation.dict()

# Geolocation endpoints
@app.get("/api/labs/nearby")
async def get_nearby_labs(lat: float, lng: float, radius: int = 10):
    """Get nearby pathology labs using geospatial queries"""
    # Mock lab data with coordinates
    labs = [
        {
            "id": "lab-001",
            "name": "City Diagnostics Center",
            "address": "123 Main Street, Downtown",
            "coordinates": {"lat": 40.7128, "lng": -74.0060},
            "services": ["Blood Tests", "Urine Analysis", "X-Ray", "ECG"],
            "phone": "+1-555-0123",
            "rating": 4.5,
            "openHours": "8:00 AM - 8:00 PM",
            "waitTime": "15-20 mins"
        },
        {
            "id": "lab-002",
            "name": "HealthLab Express",
            "address": "456 Oak Avenue, Midtown",
            "coordinates": {"lat": 40.7589, "lng": -73.9851},
            "services": ["Blood Tests", "Pathology", "Radiology"],
            "phone": "+1-555-0456",
            "rating": 4.3,
            "openHours": "7:00 AM - 9:00 PM",
            "waitTime": "10-15 mins"
        },
        {
            "id": "lab-003",
            "name": "MedTest Laboratory",
            "address": "789 Pine Road, Uptown",
            "coordinates": {"lat": 40.7831, "lng": -73.9712},
            "services": ["Specialized Tests", "Blood Tests", "Molecular Diagnostics"],
            "phone": "+1-555-0789",
            "rating": 4.7,
            "openHours": "6:00 AM - 10:00 PM",
            "waitTime": "20-25 mins"
        }
    ]
    
    # Calculate distances (simplified - use PostGIS in production)
    import math
    
    def calculate_distance(lat1, lng1, lat2, lng2):
        R = 6371  # Earth's radius in km
        dlat = math.radians(lat2 - lat1)
        dlng = math.radians(lng2 - lng1)
        a = math.sin(dlat/2) * math.sin(dlat/2) + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng/2) * math.sin(dlng/2)
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
        return R * c
    
    nearby_labs = []
    for lab in labs:
        distance = calculate_distance(lat, lng, lab["coordinates"]["lat"], lab["coordinates"]["lng"])
        if distance <= radius:
            lab["distance"] = round(distance, 1)
            nearby_labs.append(lab)
    
    # Sort by distance
    nearby_labs.sort(key=lambda x: x["distance"])
    
    return {"labs": nearby_labs}

# Appointment booking
@app.post("/api/appointments")
async def book_appointment(appointment_data: Dict[str, Any]):
    """Book lab appointment"""
    appointment_id = generate_fhir_id("Appointment")
    
    appointment = {
        "resourceType": "Appointment",
        "id": appointment_id,
        "status": "booked",
        "serviceCategory": [{
            "coding": [{
                "system": "http://terminology.hl7.org/CodeSystem/service-category",
                "code": "17",
                "display": "General Practice"
            }]
        }],
        "appointmentType": {
            "coding": [{
                "system": "http://terminology.hl7.org/CodeSystem/v2-0276",
                "code": "ROUTINE",
                "display": "Routine appointment"
            }]
        },
        "start": appointment_data["start"],
        "end": appointment_data["end"],
        "participant": [
            {
                "actor": create_reference("Patient", appointment_data["patientId"]),
                "status": "accepted"
            },
            {
                "actor": create_reference("Organization", appointment_data["labId"]),
                "status": "accepted"
            }
        ]
    }
    
    fhir_store["Appointment"][appointment_id] = appointment
    return appointment

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
