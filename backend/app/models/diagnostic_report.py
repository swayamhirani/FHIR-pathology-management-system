"""
DiagnosticReport model — maps to FHIR R4 DiagnosticReport resource.
Bundles multiple Observations into a single report with a conclusion.
"""

from sqlalchemy import Column, String, ForeignKey, Text, DateTime
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.base import AuditMixin, UUIDType, JSONType, table_args, fk_target


class DiagnosticReport(AuditMixin, Base):
    __tablename__ = "diagnostic_reports"
    __table_args__ = table_args("fhir")

    fhir_id = Column(String(100), unique=True, nullable=False, index=True)
    status = Column(String(50), default="final", nullable=False)

    # References
    patient_id = Column(UUIDType, ForeignKey(fk_target("patients.id")), nullable=False)
    service_request_id = Column(UUIDType, ForeignKey(fk_target("service_requests.id")), nullable=True)
    organization_id = Column(UUIDType, ForeignKey(fk_target("organizations.id")), nullable=True)

    # Report data
    test_code = Column(String(100))
    test_name = Column(String(255))
    conclusion = Column(Text)
    additional_notes = Column(Text)
    effective_date_time = Column(DateTime(timezone=True))
    issued = Column(DateTime(timezone=True))

    # Results text (from lab upload form — maps to existing lab-dashboard.tsx)
    results_text = Column(Text)
    interpretation_text = Column(String(255))

    # Full FHIR resource
    fhir_resource = Column(JSONType)

    # Relationships
    patient = relationship("Patient", back_populates="diagnostic_reports")
    service_request = relationship("ServiceRequest", back_populates="diagnostic_reports")
    organization = relationship("Organization", back_populates="diagnostic_reports")
    observations = relationship("Observation", back_populates="diagnostic_report")

    def __repr__(self):
        return f"<DiagnosticReport {self.test_name} ({self.status})>"
