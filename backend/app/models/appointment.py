"""
Appointment model — maps to FHIR R4 Appointment resource.
"""

from sqlalchemy import Column, String, ForeignKey, Text, DateTime
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.base import AuditMixin, UUIDType, JSONType, table_args, fk_target


class Appointment(AuditMixin, Base):
    __tablename__ = "appointments"
    __table_args__ = table_args("fhir")

    fhir_id = Column(String(100), unique=True, nullable=False, index=True)
    status = Column(String(50), default="booked", nullable=False)

    # References
    patient_id = Column(UUIDType, ForeignKey(fk_target("patients.id")), nullable=False)
    practitioner_id = Column(UUIDType, ForeignKey(fk_target("practitioners.id")), nullable=True)
    organization_id = Column(UUIDType, ForeignKey(fk_target("organizations.id")), nullable=True)
    service_request_id = Column(UUIDType, ForeignKey(fk_target("service_requests.id")), nullable=True)

    # Denormalized display context
    patient_name = Column(String(200))
    doctor_name = Column(String(200))
    lab_name = Column(String(255))

    # Appointment details
    start_time = Column(DateTime(timezone=True))
    end_time = Column(DateTime(timezone=True))
    appointment_type = Column(String(100))
    reason = Column(Text)
    notes = Column(Text)

    # Full FHIR resource
    fhir_resource = Column(JSONType)

    # Relationships
    patient = relationship("Patient", back_populates="appointments")
    practitioner = relationship("Practitioner")
    organization = relationship("Organization", back_populates="appointments")
    service_request = relationship("ServiceRequest", back_populates="appointments")

    def __repr__(self):
        return f"<Appointment {self.fhir_id} ({self.status})>"
