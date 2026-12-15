"""
Document model — maps to FHIR R4 DocumentReference / Binary resources.
Handles file uploads and lab attachments.
"""

from sqlalchemy import Column, String, Integer, ForeignKey
from app.database import Base
from app.models.base import AuditMixin, UUIDType, JSONType, table_args, fk_target


class Document(AuditMixin, Base):
    __tablename__ = "documents"
    __table_args__ = table_args("fhir")

    fhir_id = Column(String(100), unique=True, nullable=False, index=True)
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    mime_type = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=False)

    # References
    patient_id = Column(UUIDType, ForeignKey(fk_target("patients.id")), nullable=True)
    diagnostic_report_id = Column(UUIDType, ForeignKey(fk_target("diagnostic_reports.id")), nullable=True)

    fhir_resource = Column(JSONType)

    def __repr__(self):
        return f"<Document {self.file_name} ({self.mime_type})>"
