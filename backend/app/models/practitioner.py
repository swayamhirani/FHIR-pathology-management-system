"""
Practitioner model — maps to FHIR R4 Practitioner resource.
Represents doctors in the system.
"""

from sqlalchemy import Column, String, Boolean
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.base import AuditMixin, JSONType, table_args


class Practitioner(AuditMixin, Base):
    __tablename__ = "practitioners"
    __table_args__ = table_args("fhir")

    fhir_id = Column(String(100), unique=True, nullable=False, index=True)
    identifier = Column(String(100))
    family_name = Column(String(100), nullable=False)
    given_name = Column(String(100), nullable=False)
    email = Column(String(255), index=True)
    phone = Column(String(50))
    specialty = Column(String(100))
    qualification = Column(JSONType)
    experience = Column(String(50))
    location = Column(String(255))
    availability = Column(String(255))
    rating = Column(String(10))
    active = Column(Boolean, default=True, nullable=False)
    fhir_resource = Column(JSONType)

    # Relationships
    user = relationship("User", back_populates="practitioner", uselist=False)
    service_requests = relationship("ServiceRequest", back_populates="practitioner")

    def __repr__(self):
        return f"<Practitioner Dr. {self.given_name} {self.family_name} ({self.specialty})>"
