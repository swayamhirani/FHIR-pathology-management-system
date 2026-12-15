"""
Async SMTP Email Service driven by environment configuration.
Never simulates delivery when SMTP credentials are absent.
"""

from email.message import EmailMessage
from typing import Dict, Any
import aiosmtplib

from app.config import get_settings


class EmailService:
    @staticmethod
    def is_configured() -> bool:
        settings = get_settings()
        return bool(settings.SMTP_USERNAME and settings.SMTP_PASSWORD)

    @staticmethod
    async def send_email(to_email: str, subject: str, body_text: str) -> Dict[str, Any]:
        settings = get_settings()
        if not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
            return {
                "sent": False,
                "configured": False,
                "reason": "SMTP credentials (SMTP_USERNAME / SMTP_PASSWORD) are not configured.",
            }

        msg = EmailMessage()
        msg["From"] = settings.EMAIL_FROM or settings.SMTP_USERNAME
        msg["To"] = to_email
        msg["Subject"] = subject
        msg.set_content(body_text)

        try:
            await aiosmtplib.send(
                msg,
                hostname=settings.SMTP_SERVER,
                port=settings.SMTP_PORT,
                username=settings.SMTP_USERNAME,
                password=settings.SMTP_PASSWORD,
                start_tls=True,
                timeout=10,
            )
            return {"sent": True, "configured": True}
        except Exception as exc:
            return {"sent": False, "configured": True, "reason": str(exc)}

    @staticmethod
    async def send_diagnostic_report_email(
        patient_email: str,
        patient_name: str,
        test_name: str,
        lab_name: str,
        interpretation: str,
        report_fhir_id: str,
    ) -> Dict[str, Any]:
        subject = f"Diagnostic Report Available: {test_name}"
        body = (
            f"Dear {patient_name},\n\n"
            f"Your pathology diagnostic report ({report_fhir_id}) from {lab_name} is now available.\n\n"
            f"Test Panel: {test_name}\n"
            f"Clinical Interpretation: {interpretation}\n\n"
            f"Please sign in to your Patient Portal to review the complete findings and download your report.\n\n"
            f"Regards,\n{lab_name}\nFHIR Pathology Information System"
        )
        return await EmailService.send_email(patient_email, subject, body)

    @staticmethod
    async def send_password_reset_email(
        to_email: str, user_name: str, reset_token: str
    ) -> Dict[str, Any]:
        subject = "Password Reset Request — FHIR Pathology Information System"
        body = (
            f"Dear {user_name},\n\n"
            f"A password reset was requested for your account.\n"
            f"Reset Token: {reset_token}\n"
            f"This token expires in 1 hour.\n\n"
            f"If you did not request this, you can safely ignore this message.\n"
        )
        return await EmailService.send_email(to_email, subject, body)
