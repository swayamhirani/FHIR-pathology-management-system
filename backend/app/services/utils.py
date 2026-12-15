"""
Shared database query helpers for safely resolving UUID or FHIR IDs.
"""

import uuid
from typing import Optional, Type, TypeVar
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

ModelT = TypeVar("ModelT")


def parse_uuid(value: Optional[str]) -> Optional[uuid.UUID]:
    """Return a UUID instance if value is a valid UUID string, else None."""
    if not value:
        return None
    try:
        return uuid.UUID(str(value))
    except (ValueError, TypeError):
        return None


async def resolve_by_id_or_fhir(
    db: AsyncSession,
    model: Type[ModelT],
    identifier: Optional[str],
) -> Optional[ModelT]:
    """Find a model row by UUID primary key or fhir_id without SQL cast errors."""
    if not identifier:
        return None

    parsed = parse_uuid(identifier)
    if parsed is not None:
        stmt = select(model).where(model.id == parsed)
    else:
        stmt = select(model).where(model.fhir_id == identifier)

    res = await db.execute(stmt)
    return res.scalars().first()
