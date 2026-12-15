"""
Organizations (Labs) & Practitioners API Endpoints
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.services.organization_service import OrganizationService

router = APIRouter(tags=["Organizations & Practitioners"])


@router.get("/api/labs/nearby")
async def get_nearby_labs(
    lat: float = 40.7128,
    lng: float = -74.006,
    db: AsyncSession = Depends(get_db),
):
    """Get active pathology labs sorted by distance."""
    labs = await OrganizationService.get_all_labs(db, lat=lat, lng=lng)
    return {"labs": labs}


@router.get("/api/practitioners")
async def get_practitioners(db: AsyncSession = Depends(get_db)):
    """Get active physicians from database."""
    return await OrganizationService.get_all_practitioners(db)
