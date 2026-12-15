"""
Organization & Practitioner Service (Lab Finder & Clinician Directory)
"""

import math
from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.organization import Organization
from app.models.practitioner import Practitioner


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlng / 2) ** 2
    )
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


class OrganizationService:

    @staticmethod
    async def get_all_labs(
        db: AsyncSession, lat: float = 40.7128, lng: float = -74.006
    ) -> List[dict]:
        """Get active pathology laboratories sorted by distance from (lat, lng)."""
        stmt = select(Organization).where(
            Organization.is_deleted == False, Organization.active == True
        )
        res = await db.execute(stmt)
        labs = list(res.scalars().all())

        results = []
        for lab in labs:
            lab_lat = float(lab.latitude) if lab.latitude is not None else 40.7128
            lab_lng = float(lab.longitude) if lab.longitude is not None else -74.006
            dist = round(_haversine_km(lat, lng, lab_lat, lab_lng), 2)
            hours = lab.operating_hours
            open_hours_str = (
                hours.get("display", "8:00 AM - 8:00 PM")
                if isinstance(hours, dict)
                else (str(hours) if hours else "8:00 AM - 8:00 PM")
            )
            results.append(
                {
                    "id": str(lab.id),
                    "fhirId": lab.fhir_id,
                    "name": lab.name,
                    "address": ", ".join(filter(None, [lab.address_line, lab.city])),
                    "coordinates": {"lat": lab_lat, "lng": lab_lng},
                    "services": lab.services or ["Pathology", "Blood Tests"],
                    "phone": lab.phone or "",
                    "email": lab.email or "",
                    "rating": float(lab.rating or 4.5),
                    "openHours": open_hours_str,
                    "waitTime": lab.wait_time or "15-20 mins",
                    "distanceKm": dist,
                }
            )

        results.sort(key=lambda item: item["distanceKm"])
        return results

    @staticmethod
    async def get_all_practitioners(db: AsyncSession) -> List[dict]:
        """Get all active physicians."""
        stmt = select(Practitioner).where(
            Practitioner.is_deleted == False, Practitioner.active == True
        )
        res = await db.execute(stmt)
        pracs = list(res.scalars().all())
        return [
            {
                "id": str(p.id),
                "fhirId": p.fhir_id,
                "name": f"Dr. {p.given_name} {p.family_name}".strip(),
                "email": p.email,
                "phone": p.phone,
                "specialty": p.specialty or "Internal Medicine",
                "experience": p.experience or "10+ years",
                "location": p.location or "Main Medical Center",
                "availability": p.availability or "Mon-Fri 9AM-5PM",
                "rating": p.rating or "4.8",
            }
            for p in pracs
        ]
