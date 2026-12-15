"use client";

import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  User,
  FileText,
  FlaskConical,
  ClipboardCheck,
  Calendar,
  Pill,
  Eye,
  Download,
  Activity,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import type { LongitudinalPatientRecords } from "@/lib/api/patients";
import { PatientAvatar } from "@/components/shared/patient-avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  ReportViewerModal,
  PrintableReportData,
  downloadStructuredReport,
} from "@/components/shared/report-viewer-modal";

interface PatientDetailsViewProps {
  records: LongitudinalPatientRecords;
  onBack?: () => void;
  title?: string;
  hideSensitiveContact?: boolean;
}

export function PatientDetailsView({
  records,
  onBack,
  title = "Patient Clinical Record",
  hideSensitiveContact = false,
}: PatientDetailsViewProps) {
  const {
    patient,
    serviceRequests,
    observations,
    diagnosticReports,
    appointments,
    medicationRequests,
  } = records;

  const [viewingReport, setViewingReport] =
    useState<PrintableReportData | null>(null);

  const fullName = `${patient.firstName} ${patient.lastName}`.trim();

  // Chronological recent activity derived strictly from real records
  const activityItems = [
    ...appointments.map((a) => ({
      id: `appt-${a.id}`,
      date: a.startTime,
      kind: "Appointment",
      title: a.reason || a.appointmentType || "Clinical Appointment",
      meta: `${a.doctorName || a.labName || "Care Team"} • ${a.status}`,
    })),
    ...serviceRequests.map((sr) => ({
      id: `sr-${sr.id}`,
      date: sr.requestDate,
      kind: "ServiceRequest",
      title: `Pathology Order: ${sr.tests.join(", ")}`,
      meta: `${sr.doctorName || "Physician"} • ${sr.status}`,
    })),
    ...diagnosticReports.map((dr) => ({
      id: `dr-${dr.id}`,
      date: dr.date,
      kind: "DiagnosticReport",
      title: `Diagnostic Report: ${dr.testName}`,
      meta: `${dr.interpretation}`,
    })),
    ...medicationRequests.map((mr) => ({
      id: `mr-${mr.id}`,
      date: mr.createdAt,
      kind: "MedicationRequest",
      title: `Prescription: ${mr.medicines.map((m) => m.name).join(", ")}`,
      meta: `${mr.doctorName || "Physician"} • ${mr.status}`,
    })),
  ]
    .filter((item) => item.date)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8);

  const toPrintableReport = (
    dr: LongitudinalPatientRecords["diagnosticReports"][number]
  ): PrintableReportData => ({
    id: dr.id,
    fhirId: dr.fhirId,
    testName: dr.testName,
    patientName: fullName,
    patientFhirId: patient.fhirId,
    labName: "Pathology Laboratory",
    date: dr.date,
    status: dr.status,
    results: dr.results,
    interpretation: dr.interpretation,
    additionalNotes: dr.additionalNotes || undefined,
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button variant="outline" size="sm" onClick={onBack}>
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back
            </Button>
          )}
          <div>
            <h2 className="text-xl font-bold text-[#12345B]">{title}</h2>
            <p className="text-xs text-[#64748B] font-mono">
              HL7 FHIR R4 Resource: Patient/{patient.fhirId}
            </p>
          </div>
        </div>
        <StatusBadge status="active" label="FHIR R4 Verified" />
      </div>

      {/* Patient Profile & Identification + Personal Information */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="border-[#E5EAF1] bg-white shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[#64748B]">
              Patient Identification
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3.5">
              <PatientAvatar name={fullName} size="lg" tone="navy" />
              <div className="min-w-0">
                <p className="text-lg font-bold text-[#172B4D] truncate">
                  {fullName}
                </p>
                <p className="text-xs font-mono text-[#2563EB]">
                  {patient.mrn || `MRN-${patient.fhirId.slice(-6).toUpperCase()}`}
                </p>
              </div>
            </div>
            <div className="rounded-lg border border-[#E5EAF1] bg-[#F5F8FC] p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#64748B]">FHIR ID</span>
                <span className="font-mono font-medium text-[#172B4D]">
                  {patient.fhirId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Gender</span>
                <span className="capitalize font-medium text-[#172B4D]">
                  {patient.gender || "Not specified"}
                </span>
              </div>
              {patient.createdAt && (
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Registered</span>
                  <span className="font-medium text-[#172B4D]">
                    {new Date(patient.createdAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#E5EAF1] bg-white shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[#64748B]">
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {hideSensitiveContact ? (
              <p className="text-xs text-[#64748B]">
                Contact details are masked for privacy under current view scope.
              </p>
            ) : (
              <>
                <div className="flex items-center gap-2.5 text-[#172B4D]">
                  <Mail className="h-4 w-4 text-[#64748B] shrink-0" />
                  <span className="truncate">
                    {patient.email || "Not provided"}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-[#172B4D]">
                  <Phone className="h-4 w-4 text-[#64748B] shrink-0" />
                  <span>{patient.phone || "Not provided"}</span>
                </div>
                <div className="flex items-start gap-2.5 text-[#172B4D]">
                  <MapPin className="h-4 w-4 text-[#64748B] shrink-0 mt-0.5" />
                  <span>
                    {[patient.address, patient.city, patient.postalCode]
                      .filter(Boolean)
                      .join(", ") || "Address not provided"}
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-[#E5EAF1] bg-white shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[#64748B]">
              Medical History &amp; Intake
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                Chief Complaint
              </p>
              <p className="mt-0.5 text-[#172B4D]">
                {patient.complaint || "No presenting complaint recorded."}
              </p>
            </div>
            {(patient.severity || patient.complaintDuration) && (
              <div className="flex flex-wrap gap-2">
                {patient.severity && <StatusBadge status={patient.severity} />}
                {patient.complaintDuration && (
                  <Badge variant="outline" className="text-xs">
                    Duration: {patient.complaintDuration}
                  </Badge>
                )}
              </div>
            )}
            {patient.additionalSymptoms &&
              patient.additionalSymptoms.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {patient.additionalSymptoms.map((sym) => (
                    <Badge key={sym} variant="secondary" className="text-xs">
                      {sym}
                    </Badge>
                  ))}
                </div>
              )}
            <div className="pt-2 border-t border-[#E5EAF1]">
              <p className="text-xs font-medium text-[#64748B]">
                Medical History
              </p>
              <p className="mt-0.5 text-xs text-[#172B4D]">
                {patient.medicalHistory || "None documented"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Service Requests & Observations */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="border-[#E5EAF1] bg-white shadow-xs">
          <CardHeader className="border-b border-[#E5EAF1]">
            <CardTitle className="text-base font-semibold text-[#12345B] flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#2563EB]" />
              Service Requests ({serviceRequests.length})
            </CardTitle>
            <CardDescription className="text-xs text-[#64748B]">
              FHIR ServiceRequest pathology orders
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {serviceRequests.length === 0 ? (
              <p className="text-sm text-[#64748B] py-6 text-center">
                No pathology service requests recorded.
              </p>
            ) : (
              <div className="space-y-3">
                {serviceRequests.map((sr) => (
                  <div
                    key={sr.id}
                    className="rounded-lg border border-[#E5EAF1] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#172B4D]">
                          {sr.tests.join(", ")}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {sr.doctorName || "Attending Physician"} •{" "}
                          {sr.requestDate
                            ? new Date(sr.requestDate).toLocaleDateString()
                            : ""}
                        </p>
                      </div>
                      <StatusBadge status={sr.status} />
                    </div>
                    {sr.clinicalReasoning && (
                      <p className="text-xs text-[#64748B]">
                        {sr.clinicalReasoning}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-[#E5EAF1] bg-white shadow-xs">
          <CardHeader className="border-b border-[#E5EAF1]">
            <CardTitle className="text-base font-semibold text-[#12345B] flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-[#16A36A]" />
              Observations ({observations.length})
            </CardTitle>
            <CardDescription className="text-xs text-[#64748B]">
              FHIR Observation analyte measurements
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {observations.length === 0 ? (
              <p className="text-sm text-[#64748B] py-6 text-center">
                No laboratory observations recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-[#E5EAF1] text-xs uppercase text-[#64748B]">
                      <th className="py-2 pr-3">Analyte</th>
                      <th className="py-2 pr-3">Value</th>
                      <th className="py-2">Flag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF1]">
                    {observations.map((obs) => (
                      <tr key={obs.id}>
                        <td className="py-2.5 pr-3 font-medium text-[#172B4D]">
                          {obs.testName}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-xs text-[#172B4D]">
                          {obs.valueQuantity
                            ? `${obs.valueQuantity.value} ${obs.valueQuantity.unit || ""}`
                            : obs.valueString || "-"}
                        </td>
                        <td className="py-2.5">
                          <StatusBadge status={obs.interpretation || "N"} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Diagnostic Reports & Recent Activity */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="border-[#E5EAF1] bg-white shadow-xs">
          <CardHeader className="border-b border-[#E5EAF1]">
            <CardTitle className="text-base font-semibold text-[#12345B] flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#2563EB]" />
              Diagnostic Reports ({diagnosticReports.length})
            </CardTitle>
            <CardDescription className="text-xs text-[#64748B]">
              Finalized FHIR DiagnosticReport summaries
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {diagnosticReports.length === 0 ? (
              <p className="text-sm text-[#64748B] py-6 text-center">
                No diagnostic reports published yet.
              </p>
            ) : (
              <div className="space-y-3">
                {diagnosticReports.map((dr) => {
                  const printable = toPrintableReport(dr);
                  return (
                    <div
                      key={dr.id}
                      className="rounded-lg border border-[#E5EAF1] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#172B4D]">
                            {dr.testName}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {dr.date
                              ? new Date(dr.date).toLocaleDateString()
                              : ""}
                          </p>
                        </div>
                        <StatusBadge status={dr.status} />
                      </div>
                      <p className="text-xs text-[#172B4D]">
                        {dr.interpretation}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewingReport(printable)}
                          className="h-7 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          View
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => downloadStructuredReport(printable)}
                          className="h-7 text-xs"
                        >
                          <Download className="h-3.5 w-3.5 mr-1" />
                          Download
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-[#E5EAF1] bg-white shadow-xs">
          <CardHeader className="border-b border-[#E5EAF1]">
            <CardTitle className="text-base font-semibold text-[#12345B] flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#2563EB]" />
              Recent Clinical Activity
            </CardTitle>
            <CardDescription className="text-xs text-[#64748B]">
              Appointments, prescriptions, and laboratory events
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {activityItems.length === 0 ? (
              <p className="text-sm text-[#64748B] py-6 text-center">
                No recent clinical events recorded.
              </p>
            ) : (
              <div className="space-y-3">
                {activityItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 rounded-lg border border-[#E5EAF1] p-3"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-[#2563EB]">
                      {item.kind === "Appointment" ? (
                        <Calendar className="h-4 w-4" />
                      ) : item.kind === "MedicationRequest" ? (
                        <Pill className="h-4 w-4" />
                      ) : item.kind === "DiagnosticReport" ? (
                        <ClipboardCheck className="h-4 w-4" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-mono text-[#2563EB]">
                          {item.kind}
                        </p>
                        <span className="text-[11px] text-[#64748B]">
                          {new Date(item.date).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#172B4D] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#64748B] truncate">
                        {item.meta}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ReportViewerModal
        report={viewingReport}
        open={!!viewingReport}
        onClose={() => setViewingReport(null)}
      />
    </div>
  );
}
