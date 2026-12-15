"""
User model with role-based access control.
Supports: admin, doctor, lab_tech, receptionist, patient.
"""

import enum
from sqlalchemy import Column, String, Boolean, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.base import AuditMixin, UUIDType, DB_SCHEMA, table_args, fk_target


class UserRole(str, enum.Enum):
    ADMIN = "admin"
    DOCTOR = "doctor"
    LAB_TECH = "lab_tech"
    RECEPTIONIST = "receptionist"
    PATIENT = "patient"


class User(AuditMixin, Base):
    __tablename__ = "users"
    __table_args__ = table_args("fhir")

    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(Enum(UserRole, name="userrole", schema=DB_SCHEMA), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    full_name = Column(String(200), nullable=False)
    phone = Column(String(50))
    refresh_token = Column(Text)

    # Link to domain-specific profile
    patient_id = Column(UUIDType, ForeignKey(fk_target("patients.id")), nullable=True)
    practitioner_id = Column(UUIDType, ForeignKey(fk_target("practitioners.id")), nullable=True)
    organization_id = Column(UUIDType, ForeignKey(fk_target("organizations.id")), nullable=True)

    # Relationships
    patient = relationship("Patient", back_populates="user", foreign_keys=[patient_id])
    practitioner = relationship("Practitioner", back_populates="user", foreign_keys=[practitioner_id])
    organization = relationship("Organization", back_populates="user", foreign_keys=[organization_id])

    def __repr__(self):
        return f"<User {self.email} ({self.role.value})>"
