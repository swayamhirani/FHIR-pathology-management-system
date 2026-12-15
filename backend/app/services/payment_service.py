"""
Payment Gateway Service (Stripe / Razorpay via env configuration).
Never fabricates payment success when gateway keys are absent.
"""

import uuid
from typing import Dict, Any
import httpx
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException, status

from app.config import get_settings
from app.models.payment import Payment
from app.models.diagnostic_report import DiagnosticReport
from app.schemas.medication_and_payment import PaymentIntentCreate, PaymentConfirmRequest
from app.services.utils import resolve_by_id_or_fhir


class PaymentService:

    @staticmethod
    def get_gateway_status() -> Dict[str, Any]:
        settings = get_settings()
        return {
            "stripeConfigured": bool(settings.STRIPE_SECRET_KEY),
            "razorpayConfigured": bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET),
        }

    @staticmethod
    async def create_payment_intent(
        db: AsyncSession, req: PaymentIntentCreate, user_patient_id: str | None
    ) -> Dict[str, Any]:
        settings = get_settings()
        report = await resolve_by_id_or_fhir(db, DiagnosticReport, req.reportId)
        if not report or report.is_deleted:
            raise HTTPException(status_code=404, detail="DiagnosticReport not found")

        provider = req.provider.lower()
        if provider == "stripe":
            if not settings.STRIPE_SECRET_KEY:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Stripe gateway is not configured. Set STRIPE_SECRET_KEY in backend/.env to process payments.",
                )
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.post(
                    "https://api.stripe.com/v1/payment_intents",
                    auth=(settings.STRIPE_SECRET_KEY, ""),
                    data={
                        "amount": int(round(req.amount * 100)),
                        "currency": req.currency.lower(),
                        "metadata[report_id]": report.fhir_id,
                    },
                )
                if resp.status_code >= 400:
                    raise HTTPException(
                        status_code=502,
                        detail=f"Stripe API error: {resp.text}",
                    )
                intent = resp.json()
                ext_ref = intent["id"]
                client_secret = intent.get("client_secret")

        elif provider == "razorpay":
            if not (settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET):
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Razorpay gateway is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.",
                )
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.post(
                    "https://api.razorpay.com/v1/orders",
                    auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
                    json={
                        "amount": int(round(req.amount * 100)),
                        "currency": req.currency.upper(),
                        "receipt": report.fhir_id,
                    },
                )
                if resp.status_code >= 400:
                    raise HTTPException(
                        status_code=502,
                        detail=f"Razorpay API error: {resp.text}",
                    )
                order = resp.json()
                ext_ref = order["id"]
                client_secret = None
        else:
            raise HTTPException(status_code=400, detail="Unsupported payment provider. Use 'stripe' or 'razorpay'.")

        payment_id = f"pay-{uuid.uuid4().hex[:10]}"
        row = Payment(
            payment_id=payment_id,
            patient_id=report.patient_id,
            diagnostic_report_id=report.id,
            amount=req.amount,
            currency=req.currency.upper(),
            provider=provider,
            status="requires_action",
            external_reference=ext_ref,
        )
        db.add(row)
        await db.commit()
        await db.refresh(row)

        return {
            "paymentId": row.payment_id,
            "provider": provider,
            "status": row.status,
            "externalReference": ext_ref,
            "clientSecret": client_secret,
            "amount": float(row.amount),
            "currency": row.currency,
        }

    @staticmethod
    async def confirm_payment(db: AsyncSession, req: PaymentConfirmRequest) -> Dict[str, Any]:
        settings = get_settings()
        res = await db.execute(select(Payment).where(Payment.payment_id == req.paymentId))
        row = res.scalars().first()
        if not row:
            raise HTTPException(status_code=404, detail="Payment record not found")

        if row.provider == "stripe":
            if not settings.STRIPE_SECRET_KEY:
                raise HTTPException(status_code=503, detail="Stripe gateway not configured.")
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.get(
                    f"https://api.stripe.com/v1/payment_intents/{row.external_reference}",
                    auth=(settings.STRIPE_SECRET_KEY, ""),
                )
                if resp.status_code >= 400:
                    raise HTTPException(status_code=502, detail="Unable to verify Stripe PaymentIntent.")
                data = resp.json()
                if data.get("status") != "succeeded":
                    raise HTTPException(
                        status_code=400,
                        detail=f"Payment has not succeeded yet (status: {data.get('status')}).",
                    )
        elif row.provider == "razorpay":
            if not (settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET):
                raise HTTPException(status_code=503, detail="Razorpay gateway not configured.")
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.get(
                    f"https://api.razorpay.com/v1/orders/{row.external_reference}",
                    auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
                )
                if resp.status_code >= 400:
                    raise HTTPException(status_code=502, detail="Unable to verify Razorpay order.")
                data = resp.json()
                if data.get("status") != "paid":
                    raise HTTPException(
                        status_code=400,
                        detail=f"Razorpay order is not paid yet (status: {data.get('status')}).",
                    )

        row.status = "paid"
        await db.commit()
        return {"paymentId": row.payment_id, "status": row.status}
