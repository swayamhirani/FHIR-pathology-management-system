"""
Password reset token persistence model.
"""

from sqlalchemy import Column, String, ForeignKey, DateTime, Boolean
from app.database import Base
from app.models.base import AuditMixin, UUIDType, table_args, fk_target


class PasswordResetToken(AuditMixin, Base):
    __tablename__ = "password_reset_tokens"
    __table_args__ = table_args("fhir")

    user_id = Column(UUIDType, ForeignKey(fk_target("users.id")), nullable=False, index=True)
    email = Column(String(255), nullable=False, index=True)
    token = Column(String(64), nullable=False, unique=True, index=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used = Column(Boolean, default=False, nullable=False)
