"""
Authentication, Registration, and Password Management Service
"""

import uuid
from datetime import datetime, timedelta, timezone
from sqlalchemy import or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException, status

from app.models.user import User, UserRole
from app.models.patient import Patient
from app.models.practitioner import Practitioner
from app.models.organization import Organization
from app.models.password_reset import PasswordResetToken
from app.schemas.auth import (
    LoginRequest,
    TokenResponse,
    RegisterPatientRequest,
    PasswordResetRequest,
    PasswordResetConfirm,
    ChangePasswordRequest,
)
from app.security.password import hash_password, verify_password
from app.security.jwt import create_access_token, create_refresh_token
from app.fhir.converter import FHIRConverter
from app.services.email_service import EmailService
from app.config import get_settings


class AuthService:
    """Business logic for auth and user management."""

    @staticmethod
    def _roles_match(requested_role: str | None, actual_role: UserRole) -> bool:
        if not requested_role:
            return True
        norm = requested_role.lower()
        if norm == "lab":
            norm = UserRole.LAB_TECH.value
        return norm == actual_role.value

    @staticmethod
    async def _build_user_info(db: AsyncSession, user: User) -> dict:
        fhir_id = f"{user.role.value}-{str(user.id)[:8]}"
        extra: dict = {}

        if user.role == UserRole.PATIENT and user.patient_id:
            res = await db.execute(select(Patient).where(Patient.id == user.patient_id))
            patient = res.scalars().first()
            if patient:
                fhir_id = patient.fhir_id
                extra = {
                    "phone": patient.phone,
                    "gender": patient.gender,
                    "address": patient.address_line,
                    "complaint": patient.complaint,
                    "medicalHistory": patient.medical_history,
                }
        elif user.role == UserRole.DOCTOR and user.practitioner_id:
            res = await db.execute(select(Practitioner).where(Practitioner.id == user.practitioner_id))
            prac = res.scalars().first()
            if prac:
                fhir_id = prac.fhir_id
                extra = {
                    "specialty": prac.specialty,
                    "location": prac.location,
                }
        elif user.role == UserRole.LAB_TECH and user.organization_id:
            res = await db.execute(select(Organization).where(Organization.id == user.organization_id))
            org = res.scalars().first()
            if org:
                fhir_id = org.fhir_id
                extra = {
                    "address": org.address_line,
                    "phone": org.phone,
                }

        return {
            "id": str(user.id),
            "email": user.email,
            "username": user.username,
            "name": user.full_name,
            "role": "lab" if user.role == UserRole.LAB_TECH else user.role.value,
            "fhirId": fhir_id,
            "patientId": str(user.patient_id) if user.patient_id else None,
            "practitionerId": str(user.practitioner_id) if user.practitioner_id else None,
            "organizationId": str(user.organization_id) if user.organization_id else None,
            **extra,
        }

    @staticmethod
    async def authenticate_user(db: AsyncSession, request: LoginRequest) -> TokenResponse:
        """Authenticate user by username or email and password."""
        stmt = select(User).where(
            or_(User.username == request.username, User.email == request.username)
        )
        result = await db.execute(stmt)
        user = result.scalars().first()

        if not user or not verify_password(request.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid username or password",
            )

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is disabled",
            )

        if not AuthService._roles_match(request.role, user.role):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"This account is registered under role '{user.role.value}', not '{request.role}'.",
            )

        user_info = await AuthService._build_user_info(db, user)

        token_data = {
            "sub": str(user.id),
            "username": user.username,
            "role": user.role.value,
            "email": user.email,
            "patientId": user_info.get("patientId"),
            "practitionerId": user_info.get("practitionerId"),
            "organizationId": user_info.get("organizationId"),
        }

        access_token = create_access_token(token_data)
        refresh_token = create_refresh_token(token_data)

        user.refresh_token = refresh_token
        await db.commit()

        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            user=user_info,
        )

    @staticmethod
    async def register_patient(db: AsyncSession, request: RegisterPatientRequest) -> TokenResponse:
        """Register a new patient, creating User + FHIR Patient records."""
        stmt = select(User).where(User.email == request.email)
        res = await db.execute(stmt)
        if res.scalars().first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email address already registered",
            )

        username = request.email.split("@")[0].lower() + f"_{uuid.uuid4().hex[:4]}"
        plain_password = request.password.strip() if request.password and request.password.strip() else f"Pat@{uuid.uuid4().hex[:6]}"
        fhir_id = f"patient-{uuid.uuid4().hex[:8]}"

        patient_dict = {
            "firstName": request.firstName,
            "lastName": request.lastName,
            "email": request.email,
            "phone": request.phone,
            "address": request.address,
            "gender": request.gender or "unknown",
        }
        fhir_resource = FHIRConverter.build_patient_resource(patient_dict, fhir_id)

        patient = Patient(
            fhir_id=fhir_id,
            identifier=f"MRN-{fhir_id[-8:].upper()}",
            given_name=request.firstName,
            family_name=request.lastName,
            email=request.email,
            phone=request.phone,
            gender=request.gender or "unknown",
            address_line=request.address,
            complaint=request.complaint,
            complaint_duration=request.duration,
            severity=request.severity,
            additional_symptoms=request.additionalSymptoms,
            medical_history=request.medicalHistory,
            fhir_resource=fhir_resource,
        )

        db.add(patient)
        await db.flush()

        user = User(
            email=request.email,
            username=username,
            password_hash=hash_password(plain_password),
            role=UserRole.PATIENT,
            full_name=f"{request.firstName} {request.lastName}",
            phone=request.phone,
            patient_id=patient.id,
        )

        db.add(user)
        await db.commit()
        await db.refresh(user)

        token_response = await AuthService.authenticate_user(
            db, LoginRequest(username=username, password=plain_password)
        )
        if not request.password:
            token_response.user["generatedPassword"] = plain_password
        token_response.user["username"] = username
        return token_response

    @staticmethod
    async def request_password_reset(db: AsyncSession, req: PasswordResetRequest) -> dict:
        stmt = select(User).where(User.email == req.email)
        res = await db.execute(stmt)
        user = res.scalars().first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No account found with that email address.",
            )

        token = uuid.uuid4().hex[:8].upper()
        reset_row = PasswordResetToken(
            user_id=user.id,
            email=user.email,
            token=token,
            expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
            used=False,
        )
        db.add(reset_row)
        await db.commit()

        email_status = await EmailService.send_password_reset_email(
            user.email, user.full_name, token
        )
        settings = get_settings()
        response: dict = {
            "message": (
                "Reset token sent to your email."
                if email_status.get("sent")
                else "Reset token created. SMTP email is not configured on this server."
            ),
            "emailSent": bool(email_status.get("sent")),
        }
        if not email_status.get("sent") and settings.ENVIRONMENT == "development":
            response["devToken"] = token
        return response

    @staticmethod
    async def confirm_password_reset(db: AsyncSession, req: PasswordResetConfirm) -> dict:
        stmt = (
            select(PasswordResetToken)
            .where(
                PasswordResetToken.email == req.email,
                PasswordResetToken.token == req.token.upper(),
                PasswordResetToken.used == False,
            )
            .order_by(PasswordResetToken.created_at.desc())
        )
        res = await db.execute(stmt)
        reset_row = res.scalars().first()
        expires_at = (
            reset_row.expires_at.replace(tzinfo=timezone.utc)
            if reset_row and reset_row.expires_at.tzinfo is None
            else (reset_row.expires_at if reset_row else None)
        )
        if not reset_row or not expires_at or expires_at < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired reset token.",
            )

        user_res = await db.execute(select(User).where(User.id == reset_row.user_id))
        user = user_res.scalars().first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found.")

        user.password_hash = hash_password(req.newPassword)
        reset_row.used = True
        await db.commit()
        return {"message": "Password reset successfully."}

    @staticmethod
    async def change_password(
        db: AsyncSession, user_id: str, req: ChangePasswordRequest
    ) -> dict:
        res = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
        user = res.scalars().first()
        if not user or not verify_password(req.currentPassword, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect.",
            )
        user.password_hash = hash_password(req.newPassword)
        await db.commit()
        return {"message": "Password updated successfully."}
