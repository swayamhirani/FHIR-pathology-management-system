"""
Payments API Endpoints (Stripe / Razorpay integration)
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.medication_and_payment import PaymentIntentCreate, PaymentConfirmRequest
from app.services.payment_service import PaymentService
from app.security.rbac import get_current_user_payload

router = APIRouter(prefix="/api/payments", tags=["Payments"])


@router.get("/status")
async def gateway_status():
    """Report whether live/test payment gateway credentials are configured."""
    return PaymentService.get_gateway_status()


@router.post("/intent")
async def create_payment_intent(
    req: PaymentIntentCreate,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Create a real payment intent/order with the configured provider."""
    return await PaymentService.create_payment_intent(
        db, req, payload.get("patientId")
    )


@router.post("/confirm")
async def confirm_payment(
    req: PaymentConfirmRequest,
    _payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Verify payment settlement with the gateway and unlock the report."""
    return await PaymentService.confirm_payment(db, req)
