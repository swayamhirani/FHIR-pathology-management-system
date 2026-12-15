"""
AuditLog model — maps to HIPAA audit logging requirements.
"""

from sqlalchemy import Column, String, DateTime, Text, func
from app.database import Base
from app.models.base import AuditMixin, JSONType, IPType, table_args


class AuditLog(AuditMixin, Base):
    __tablename__ = "audit_log"
    __table_args__ = table_args("audit")

    resource_type = Column(String(50), nullable=False)
    resource_id = Column(String(100), nullable=False)
    action = Column(String(50), nullable=False)  # CREATE, READ, UPDATE, DELETE
    user_id = Column(String(100))
    user_role = Column(String(50))
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
    ip_address = Column(IPType)
    user_agent = Column(Text)
    changes = Column(JSONType)

    def __repr__(self):
        return f"<AuditLog {self.action} {self.resource_type}/{self.resource_id}>"
