"""
Task model — maps to FHIR R4 Task resource.
Used for workflow and lab process tracking.
"""

from sqlalchemy import Column, String, ForeignKey, Text
from app.database import Base
from app.models.base import AuditMixin, UUIDType, JSONType, table_args, fk_target


class Task(AuditMixin, Base):
    __tablename__ = "tasks"
    __table_args__ = table_args("fhir")

    fhir_id = Column(String(100), unique=True, nullable=False, index=True)
    status = Column(String(50), default="requested", nullable=False, index=True)
    intent = Column(String(50), default="order")
    priority = Column(String(50), default="routine")

    # References
    patient_id = Column(UUIDType, ForeignKey(fk_target("patients.id")), nullable=True)
    organization_id = Column(UUIDType, ForeignKey(fk_target("organizations.id")), nullable=True)
    service_request_id = Column(UUIDType, ForeignKey(fk_target("service_requests.id")), nullable=True)

    task_type = Column(String(100))
    description = Column(Text)
    assigned_to = Column(String(100))
    fhir_resource = Column(JSONType)

    def __repr__(self):
        return f"<Task {self.fhir_id} ({self.status})>"
