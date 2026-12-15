"""
Authentication & Account Management API Endpoints
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import uuid

from app.database import get_db
from app.models.user import User
from app.schemas.auth import (
    LoginRequest,
    TokenResponse,
    RegisterPatientRequest,
    PasswordResetRequest,
    PasswordResetConfirm,
    ChangePasswordRequest,
)
from app.services.auth_service import AuthService
from app.security.rbac import get_current_user_payload

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
async def login(request: LoginRequest, db: AsyncSession = Depends(get_db)):
    """User login endpoint."""
    return await AuthService.authenticate_user(db, request)


@router.post("/register", response_model=TokenResponse)
async def register_patient(request: RegisterPatientRequest, db: AsyncSession = Depends(get_db)):
    """Patient self-registration endpoint."""
    return await AuthService.register_patient(db, request)


@router.get("/me")
async def get_me(
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Return current authenticated user profile."""
    res = await db.execute(select(User).where(User.id == uuid.UUID(payload["sub"])))
    user = res.scalars().first()
    if not user:
        return payload
    return await AuthService._build_user_info(db, user)


@router.post("/password-reset/request")
async def request_password_reset(
    request: PasswordResetRequest, db: AsyncSession = Depends(get_db)
):
    """Request a password reset token."""
    return await AuthService.request_password_reset(db, request)


@router.post("/password-reset/confirm")
async def confirm_password_reset(
    request: PasswordResetConfirm, db: AsyncSession = Depends(get_db)
):
    """Confirm password reset with token."""
    return await AuthService.confirm_password_reset(db, request)


@router.post("/change-password")
async def change_password(
    request: ChangePasswordRequest,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Change password for authenticated user."""
    return await AuthService.change_password(db, payload["sub"], request)
