"""
Idempotent database seeding for initial clinical practitioners and accredited labs.
Clearly separated from real patient records.
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.practitioner import Practitioner
from app.models.organization import Organization
from app.models.user import User, UserRole
from app.security.password import hash_password


SEED_DOCTORS = [
    {
        "fhir_id": "doc-001",
        "username": "dr.johnson",
        "email": "dr.johnson@hospital.com",
        "given_name": "Sarah",
        "family_name": "Johnson",
        "specialty": "Internal Medicine",
        "experience": "15 years",
        "location": "Downtown Medical Center",
        "availability": "Mon-Fri 9AM-5PM",
        "rating": "4.8",
    },
    {
        "fhir_id": "doc-002",
        "username": "dr.chen",
        "email": "dr.chen@hospital.com",
        "given_name": "Michael",
        "family_name": "Chen",
        "specialty": "Family Medicine",
        "experience": "12 years",
        "location": "City Health Clinic",
        "availability": "Mon-Sat 8AM-6PM",
        "rating": "4.7",
    },
    {
        "fhir_id": "doc-003",
        "username": "dr.davis",
        "email": "dr.davis@hospital.com",
        "given_name": "Emily",
        "family_name": "Davis",
        "specialty": "Clinical Pathology",
        "experience": "10 years",
        "location": "Community Health Center",
        "availability": "Tue-Sat 10AM-7PM",
        "rating": "4.9",
    },
]

SEED_LABS = [
    {
        "fhir_id": "lab-001",
        "username": "citylab",
        "email": "admin@citydiagnostics.com",
        "name": "City Diagnostics Center",
        "address_line": "123 Main Street",
        "city": "Downtown",
        "phone": "+1-555-0123",
        "latitude": 40.7128,
        "longitude": -74.0060,
        "services": ["Complete Blood Count", "Lipid Profile", "HbA1c", "Urine Analysis"],
        "wait_time": "15-20 mins",
        "rating": 4.6,
    },
    {
        "fhir_id": "lab-002",
        "username": "healthlab",
        "email": "admin@healthlab.com",
        "name": "HealthLab Express",
        "address_line": "456 Oak Avenue",
        "city": "Midtown",
        "phone": "+1-555-0456",
        "latitude": 40.7589,
        "longitude": -73.9851,
        "services": ["Pathology", "Thyroid Function Test", "Liver Function Test", "CBC"],
        "wait_time": "10-15 mins",
        "rating": 4.4,
    },
    {
        "fhir_id": "lab-003",
        "username": "medtest",
        "email": "admin@medtest.com",
        "name": "MedTest Laboratory",
        "address_line": "789 Pine Road",
        "city": "Uptown",
        "phone": "+1-555-0789",
        "latitude": 40.7831,
        "longitude": -73.9712,
        "services": ["Molecular Diagnostics", "Iron Studies", "Vitamin D", "Metabolic Panel"],
        "wait_time": "20-25 mins",
        "rating": 4.8,
    },
]


async def seed_initial_directory(db: AsyncSession) -> None:
    """Ensure baseline doctors, labs, and staff login accounts exist."""
    for doc in SEED_DOCTORS:
        res = await db.execute(select(Practitioner).where(Practitioner.fhir_id == doc["fhir_id"]))
        prac = res.scalars().first()
        if not prac:
            prac = Practitioner(
                fhir_id=doc["fhir_id"],
                given_name=doc["given_name"],
                family_name=doc["family_name"],
                email=doc["email"],
                specialty=doc["specialty"],
                experience=doc["experience"],
                location=doc["location"],
                availability=doc["availability"],
                rating=doc["rating"],
                active=True,
            )
            db.add(prac)
            await db.flush()

        u_res = await db.execute(select(User).where(User.username == doc["username"]))
        if not u_res.scalars().first():
            db.add(
                User(
                    email=doc["email"],
                    username=doc["username"],
                    password_hash=hash_password("doc123"),
                    role=UserRole.DOCTOR,
                    full_name=f"Dr. {doc['given_name']} {doc['family_name']}",
                    practitioner_id=prac.id,
                    is_active=True,
                )
            )

    for lab in SEED_LABS:
        res = await db.execute(select(Organization).where(Organization.fhir_id == lab["fhir_id"]))
        org = res.scalars().first()
        if not org:
            org = Organization(
                fhir_id=lab["fhir_id"],
                name=lab["name"],
                type="laboratory",
                email=lab["email"],
                phone=lab["phone"],
                address_line=lab["address_line"],
                city=lab["city"],
                latitude=lab["latitude"],
                longitude=lab["longitude"],
                services=lab["services"],
                wait_time=lab["wait_time"],
                rating=lab["rating"],
                active=True,
            )
            db.add(org)
            await db.flush()

        u_res = await db.execute(select(User).where(User.username == lab["username"]))
        if not u_res.scalars().first():
            db.add(
                User(
                    email=lab["email"],
                    username=lab["username"],
                    password_hash=hash_password("lab123"),
                    role=UserRole.LAB_TECH,
                    full_name=lab["name"],
                    organization_id=org.id,
                    is_active=True,
                )
            )

    await db.commit()
