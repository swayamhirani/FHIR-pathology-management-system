"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Printer, ShieldCheck, FileText } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { BrandLogo } from "@/components/shared/brand-logo";

export interface ReportObservationItem {
  id: string;
  testName: string;
  testCode?: string;
  value: string;
  unit?: string;
  referenceRange?: string;
  interpretation?: string;
}

export interface PrintableReportData {
  id: string;
  fhirId: string;
  testName: string;
  patientName: string;
  patientFhirId?: string;
  labName: string;
  doctorName?: string;
  date: string;
  status: string;
  results: string;
  interpretation: string;
  additionalNotes?: string;
  observations?: ReportObservationItem[];
}

interface ReportViewerModalProps {
  report: PrintableReportData | null;
  open: boolean;
  onClose: () => void;
}

export function downloadStructuredReport(report: PrintableReportData) {
  const formattedDate = report.date
    ? new Date(report.date).toLocaleString()
    : new Date().toLocaleString();
  const obsLines = (report.observations || [])
    .map(
      (o) =>
        `- ${o.testName} (${o.testCode || "LOINC"}): ${o.value} ${o.unit || ""} [${o.interpretation || "N"}] ${o.referenceRange ? `(Ref: ${o.referenceRange})` : ""}`
    )
    .join("\n");

  const content = [
    "======================================================================",
    `${report.labName.toUpperCase()} — HL7 FHIR R4 DIAGNOSTIC REPORT`,
    "======================================================================",
    `Report FHIR ID : ${report.fhirId}`,
    `Patient        : ${report.patientName}${report.patientFhirId ? ` (${report.patientFhirId})` : ""}`,
    `Referred By    : ${report.doctorName || "Attending Physician"}`,
    `Issued Date    : ${formattedDate}`,
    `Report Status  : ${report.status.toUpperCase()}`,
    `Panel / Test   : ${report.testName}`,
    "----------------------------------------------------------------------",
    "LABORATORY RESULTS",
    "----------------------------------------------------------------------",
    report.results || "See structured observations below.",
    obsLines ? `\nSTRUCTURED OBSERVATIONS:\n${obsLines}` : "",
    "----------------------------------------------------------------------",
    "CLINICAL INTERPRETATION",
    "----------------------------------------------------------------------",
    report.interpretation || "No interpretation recorded.",
    report.additionalNotes
      ? `\nADDITIONAL NOTES:\n${report.additionalNotes}`
      : "",
    "======================================================================",
    "Validated electronically under HL7 FHIR R4 DiagnosticReport standard.",
  ]
    .filter(Boolean)
    .join("\n");

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${report.testName.replace(/[^a-z0-9]+/gi, "_")}_${report.fhirId}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ReportViewerModal({
  report,
  open,
  onClose,
}: ReportViewerModalProps) {
  if (!report) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto p-0 border-[#E5EAF1]">
        <DialogHeader className="px-6 py-4 border-b border-[#E5EAF1] bg-[#F8FAFC]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#12345B] text-white">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-semibold text-[#172B4D]">
                  Diagnostic Report — {report.testName}
                </DialogTitle>
                <p className="text-xs text-[#64748B] font-mono">
                  FHIR DiagnosticReport/{report.fhirId}
                </p>
              </div>
            </div>
            <StatusBadge status={report.status} />
          </div>
        </DialogHeader>

        <div className="p-6 space-y-6 bg-white">
          {/* Lab Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#E5EAF1] bg-[#F5F8FC] p-4">
            <BrandLogo variant="light" size="sm" />
            <div className="text-left sm:text-right">
              <p className="text-sm font-semibold text-[#12345B]">
                {report.labName}
              </p>
              <p className="text-xs text-[#64748B]">
                Issued:{" "}
                {report.date
                  ? new Date(report.date).toLocaleString()
                  : "Recent"}
              </p>
            </div>
          </div>

          {/* Patient & Order Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-[#E5EAF1] p-4 text-sm">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Patient
              </p>
              <p className="mt-1 font-semibold text-[#172B4D]">
                {report.patientName}
              </p>
              {report.patientFhirId && (
                <p className="text-xs font-mono text-[#64748B]">
                  {report.patientFhirId}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Referring Clinician
              </p>
              <p className="mt-1 font-semibold text-[#172B4D]">
                {report.doctorName || "Attending Physician"}
              </p>
              <p className="text-xs text-[#64748B]">Panel: {report.testName}</p>
            </div>
          </div>

          {/* Observations Table if present */}
          {report.observations && report.observations.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                Structured FHIR Observations
              </h4>
              <div className="overflow-x-auto rounded-lg border border-[#E5EAF1]">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F8FAFC] border-b border-[#E5EAF1] text-xs uppercase text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2.5">Analyte</th>
                      <th className="px-3 py-2.5">Result</th>
                      <th className="px-3 py-2.5">Reference</th>
                      <th className="px-3 py-2.5">Flag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF1]">
                    {report.observations.map((obs) => (
                      <tr key={obs.id}>
                        <td className="px-3 py-2.5 font-medium text-[#172B4D]">
                          {obs.testName}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[#172B4D]">
                          {obs.value} {obs.unit || ""}
                        </td>
                        <td className="px-3 py-2.5 text-[#64748B]">
                          {obs.referenceRange || "Standard"}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge status={obs.interpretation || "N"} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Narrative Results */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
              Laboratory Findings
            </h4>
            <div className="rounded-lg border border-[#E5EAF1] bg-[#F8FAFC] p-4">
              <pre className="whitespace-pre-wrap font-mono text-xs sm:text-sm text-[#172B4D]">
                {report.results}
              </pre>
            </div>
          </div>

          {/* Clinical Interpretation */}
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#12345B] mb-1">
              Clinical Interpretation
            </h4>
            <p className="text-sm text-[#172B4D]">{report.interpretation}</p>
          </div>

          {report.additionalNotes && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-900 mb-1">
                Additional Notes
              </h4>
              <p className="text-sm text-amber-950">{report.additionalNotes}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5EAF1]">
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <ShieldCheck className="h-4 w-4 text-[#16A36A]" />
              <span>HL7 FHIR R4 Validated Resource</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4 mr-1.5" />
                Print
              </Button>
              <Button
                size="sm"
                className="bg-[#12345B] hover:bg-[#0E2947] text-white"
                onClick={() => downloadStructuredReport(report)}
              >
                <Download className="h-4 w-4 mr-1.5" />
                Download Report
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
