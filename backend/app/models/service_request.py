"""
ServiceRequest model — maps to FHIR R4 ServiceRequest resource.
Represents test orders from doctors to labs.
"""

from sqlalchemy import Column, String, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.base import AuditMixin, UUIDType, JSONType, table_args, fk_target


class ServiceRequest(AuditMixin, Base):
    __tablename__ = "service_requests"
    __table_args__ = table_args("fhir")

    fhir_id = Column(String(100), unique=True, nullable=False, index=True)
    status = Column(String(50), default="active", nullable=False, index=True)
    intent = Column(String(50), default="order")
    priority = Column(String(50), default="routine")

    # References
    patient_id = Column(UUIDType, ForeignKey(fk_target("patients.id")), nullable=False)
    practitioner_id = Column(UUIDType, ForeignKey(fk_target("practitioners.id")), nullable=True)
    organization_id = Column(UUIDType, ForeignKey(fk_target("organizations.id")), nullable=True)

    # Test information
    test_codes = Column(JSONType)  # Array of {code, display, system}
    test_names = Column(JSONType)  # Array of test name strings (from frontend)
    reason_code = Column(String(500))
    clinical_reasoning = Column(Text)
    notes = Column(Text)

    # Patient context (from registration)
    original_complaint = Column(Text)
    patient_name = Column(String(200))
    doctor_name = Column(String(200))

    # Full FHIR resource
    fhir_resource = Column(JSONType)

    # Relationships
    patient = relationship("Patient", back_populates="service_requests")
    practitioner = relationship("Practitioner", back_populates="service_requests")
    organization = relationship("Organization", back_populates="service_requests")
    diagnostic_reports = relationship("DiagnosticReport", back_populates="service_request")
    observations = relationship("Observation", back_populates="service_request")
    appointments = relationship("Appointment", back_populates="service_request")
    specimens = relationship("Specimen", back_populates="service_request")

    def __repr__(self):
        return f"<ServiceRequest {self.fhir_id} ({self.status})>"
