"""
Payment model — tracks diagnostic report payment intents and confirmations.
"""

from sqlalchemy import Column, String, ForeignKey, Numeric
from app.database import Base
from app.models.base import AuditMixin, UUIDType, JSONType, table_args, fk_target


class Payment(AuditMixin, Base):
    __tablename__ = "payments"
    __table_args__ = table_args("fhir")

    payment_id = Column(String(100), unique=True, nullable=False, index=True)
    patient_id = Column(UUIDType, ForeignKey(fk_target("patients.id")), nullable=False)
    diagnostic_report_id = Column(UUIDType, ForeignKey(fk_target("diagnostic_reports.id")), nullable=False)

    amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(10), default="INR", nullable=False)
    provider = Column(String(50), nullable=False)  # stripe | razorpay
    status = Column(String(50), default="pending", nullable=False)  # pending | requires_action | paid | failed
    external_reference = Column(String(255))
    metadata_json = Column(JSONType)
