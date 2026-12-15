"""
MedicationRequest model — maps to FHIR R4 MedicationRequest resource.
Represents medication prescriptions issued by doctors after review.
"""

from sqlalchemy import Column, String, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.base import AuditMixin, UUIDType, JSONType, table_args, fk_target


class MedicationRequest(AuditMixin, Base):
    __tablename__ = "medication_requests"
    __table_args__ = table_args("fhir")

    fhir_id = Column(String(100), unique=True, nullable=False, index=True)
    status = Column(String(50), default="active", nullable=False)
    intent = Column(String(50), default="order", nullable=False)

    patient_id = Column(UUIDType, ForeignKey(fk_target("patients.id")), nullable=False)
    practitioner_id = Column(UUIDType, ForeignKey(fk_target("practitioners.id")), nullable=True)
    diagnostic_report_id = Column(UUIDType, ForeignKey(fk_target("diagnostic_reports.id")), nullable=True)

    patient_name = Column(String(200))
    doctor_name = Column(String(200))
    test_name = Column(String(255))
    medicines = Column(JSONType, nullable=False)  # List of {name, dosage, frequency, duration, instructions}
    notes = Column(Text)
    fhir_resource = Column(JSONType)

    patient = relationship("Patient")
    practitioner = relationship("Practitioner")
    diagnostic_report = relationship("DiagnosticReport")
