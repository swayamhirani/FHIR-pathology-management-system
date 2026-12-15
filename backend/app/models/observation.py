"""
Observation model — maps to FHIR R4 Observation resource.
Represents individual lab test results (e.g., cholesterol = 195 mg/dL).
"""

from sqlalchemy import Column, String, ForeignKey, Text, DateTime
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.base import AuditMixin, UUIDType, JSONType, table_args, fk_target


class Observation(AuditMixin, Base):
    __tablename__ = "observations"
    __table_args__ = table_args("fhir")

    fhir_id = Column(String(100), unique=True, nullable=False, index=True)
    status = Column(String(50), default="final", nullable=False)

    # References
    patient_id = Column(UUIDType, ForeignKey(fk_target("patients.id")), nullable=False)
    service_request_id = Column(UUIDType, ForeignKey(fk_target("service_requests.id")), nullable=True)
    diagnostic_report_id = Column(UUIDType, ForeignKey(fk_target("diagnostic_reports.id")), nullable=True)

    # Test data
    test_code = Column(String(100))
    test_name = Column(String(255))
    value_quantity = Column(JSONType)  # {value, unit, system, code}
    value_string = Column(Text)
    interpretation = Column(String(50))
    interpretation_display = Column(String(100))
    reference_range = Column(JSONType)  # {low: {value, unit}, high: {value, unit}}
    effective_date_time = Column(DateTime(timezone=True))

    # Full FHIR resource
    fhir_resource = Column(JSONType)

    # Relationships
    patient = relationship("Patient", back_populates="observations")
    service_request = relationship("ServiceRequest", back_populates="observations")
    diagnostic_report = relationship("DiagnosticReport", back_populates="observations")

    def __repr__(self):
        return f"<Observation {self.test_name} ({self.fhir_id})>"
