"""
Base model mixin and cross-dialect SQLAlchemy types (PostgreSQL & MySQL 8.0+).
All domain models inherit from AuditMixin for UUID primary keys, soft delete,
optimistic locking, and timestamp tracking.
"""

import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Boolean, Integer, String, Uuid, JSON
from sqlalchemy.dialects.postgresql import JSONB, INET
from app.config import get_settings

_settings = get_settings()
IS_MYSQL = _settings.DATABASE_URL.lower().startswith("mysql")

DB_SCHEMA = None if IS_MYSQL else "fhir"
AUDIT_SCHEMA = None if IS_MYSQL else "audit"


def table_args(schema_name: str = "fhir") -> dict:
    """Return __table_args__ with PostgreSQL schema or empty dict for MySQL."""
    if IS_MYSQL:
        return {}
    return {"schema": schema_name}


def fk_target(table_column: str) -> str:
    """Return 'fhir.table.col' on PostgreSQL or 'table.col' on MySQL."""
    return table_column if IS_MYSQL else f"fhir.{table_column}"


UUIDType = Uuid(as_uuid=True)
JSONType = JSON().with_variant(JSONB(), "postgresql")
IPType = String(45).with_variant(INET(), "postgresql")


class AuditMixin:
    """Mixin that adds audit fields to any model."""

    id = Column(
        UUIDType,
        primary_key=True,
        default=uuid.uuid4,
    )
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    is_deleted = Column(Boolean, default=False, nullable=False, index=True)
    version = Column(Integer, default=1, nullable=False)
