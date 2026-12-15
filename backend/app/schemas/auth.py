"""
Auth & User Pydantic Schemas
"""

from pydantic import BaseModel, EmailStr
from typing import Optional, Any
from app.models.user import UserRole


class LoginRequest(BaseModel):
    username: str
    password: str
    role: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    refresh_token: Optional[str] = None
    user: dict[str, Any]


class RegisterPatientRequest(BaseModel):
    firstName: str
    lastName: str
    email: EmailStr
    phone: str
    age: Optional[str] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    complaint: Optional[str] = None
    duration: Optional[str] = None
    severity: Optional[str] = None
    additionalSymptoms: list[str] = []
    medicalHistory: Optional[str] = None
    selectedDoctorId: Optional[str] = None
    password: Optional[str] = None


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    email: EmailStr
    token: str
    newPassword: str


class ChangePasswordRequest(BaseModel):
    currentPassword: str
    newPassword: str


class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    name: str
    role: UserRole
    fhirId: str
    patientId: Optional[str] = None
    practitionerId: Optional[str] = None
    organizationId: Optional[str] = None
