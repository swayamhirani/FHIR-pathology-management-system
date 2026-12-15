"""
Patient model — maps to FHIR R4 Patient resource.
Denormalized columns for fast queries + JSONB for full FHIR document.
Schema mirrors existing database_setup.sql fhir.patients table.
"""

from sqlalchemy import Column, String, Date, Boolean
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.base import AuditMixin, JSONType, table_args


class Patient(AuditMixin, Base):
    __tablename__ = "patients"
    __table_args__ = table_args("fhir")

    # FHIR identifier
    fhir_id = Column(String(100), unique=True, nullable=False, index=True)

    # Denormalized fields for fast queries
    identifier = Column(String(100))  # MRN or other identifier
    family_name = Column(String(100), nullable=False)
    given_name = Column(String(100), nullable=False)
    email = Column(String(255), index=True)
    phone = Column(String(50))
    gender = Column(String(20))
    birth_date = Column(Date)
    address_line = Column(String(255))
    city = Column(String(100))
    postal_code = Column(String(20))
    active = Column(Boolean, default=True, nullable=False)

    # Full FHIR resource as JSON/JSONB
    fhir_resource = Column(JSONType)

    # Medical context (carried over from existing patient-registration.tsx)
    complaint = Column(String(500))
    complaint_duration = Column(String(100))
    severity = Column(String(50))
    additional_symptoms = Column(JSONType)  # List of symptom strings
    medical_history = Column(String(1000))

    # Relationships
    user = relationship("User", back_populates="patient", uselist=False)
    service_requests = relationship("ServiceRequest", back_populates="patient")
    observations = relationship("Observation", back_populates="patient")
    diagnostic_reports = relationship("DiagnosticReport", back_populates="patient")
    appointments = relationship("Appointment", back_populates="patient")
    specimens = relationship("Specimen", back_populates="patient")

    def __repr__(self):
        return f"<Patient {self.given_name} {self.family_name} ({self.fhir_id})>"
