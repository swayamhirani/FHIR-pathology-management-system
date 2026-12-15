"""
Organization model — maps to FHIR R4 Organization resource.
Represents pathology labs with geospatial support via PostGIS.
"""

from sqlalchemy import Column, String, Boolean, Numeric
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.base import AuditMixin, JSONType, table_args


class Organization(AuditMixin, Base):
    __tablename__ = "organizations"
    __table_args__ = table_args("fhir")

    fhir_id = Column(String(100), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    type = Column(String(50), default="laboratory")
    email = Column(String(255))
    phone = Column(String(50))
    address_line = Column(String(255))
    city = Column(String(100))
    postal_code = Column(String(20))
    latitude = Column(Numeric(10, 7))
    longitude = Column(Numeric(10, 7))
    services = Column(JSONType)
    operating_hours = Column(JSONType)
    wait_time = Column(String(50))
    rating = Column(Numeric(2, 1))
    active = Column(Boolean, default=True, nullable=False)
    fhir_resource = Column(JSONType)

    # Relationships
    user = relationship("User", back_populates="organization", uselist=False)
    service_requests = relationship("ServiceRequest", back_populates="organization")
    diagnostic_reports = relationship("DiagnosticReport", back_populates="organization")
    appointments = relationship("Appointment", back_populates="organization")

    def __repr__(self):
        return f"<Organization {self.name} ({self.fhir_id})>"
