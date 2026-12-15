"""
Specimen model — maps to FHIR R4 Specimen resource.
"""

from sqlalchemy import Column, String, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.base import AuditMixin, UUIDType, JSONType, table_args, fk_target


class Specimen(AuditMixin, Base):
    __tablename__ = "specimens"
    __table_args__ = table_args("fhir")

    fhir_id = Column(String(100), unique=True, nullable=False, index=True)
    accession_number = Column(String(100), index=True)
    status = Column(String(50), default="available", nullable=False)
    type_code = Column(String(100))
    type_display = Column(String(255))
    collection_site = Column(String(255))
    notes = Column(Text)

    # References
    patient_id = Column(UUIDType, ForeignKey(fk_target("patients.id")), nullable=False)
    service_request_id = Column(UUIDType, ForeignKey(fk_target("service_requests.id")), nullable=True)
    organization_id = Column(UUIDType, ForeignKey(fk_target("organizations.id")), nullable=True)

    collected_date_time = Column(DateTime(timezone=True))
    fhir_resource = Column(JSONType)

    # Relationships
    patient = relationship("Patient", back_populates="specimens")
    service_request = relationship("ServiceRequest", back_populates="specimens")
    organization = relationship("Organization")

    def __repr__(self):
        return f"<Specimen {self.type_display} ({self.fhir_id})>"
