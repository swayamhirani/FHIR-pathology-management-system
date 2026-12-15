/**
 * Diagnostic Reports API (Lab Results)
 */

import { apiClient } from "./client";

export interface CreateDiagnosticReportParams {
  requestId: string;
  patientId: string;
  labId: string;
  testName?: string;
  results: string;
  interpretation: string;
  additionalNotes?: string;
  observationIds?: string[];
}

export interface DiagnosticReportObservation {
  id: string;
  fhirId: string;
  testCode?: string;
  testName: string;
  value: string;
  unit?: string;
  referenceRange?: string | null;
  interpretation?: string;
  interpretationDisplay?: string;
}

export interface DiagnosticReport {
  id: string;
  fhirId: string;
  requestId: string;
  patientId: string;
  patientFhirId?: string;
  patientName: string;
  labId: string;
  labName: string;
  testName: string;
  results: string;
  interpretation: string;
  additionalNotes?: string;
  date: string;
  status: string;
  doctorId?: string;
  doctorName?: string;
  paymentStatus?: "paid" | "unpaid";
  emailSent?: boolean;
  observations?: DiagnosticReportObservation[];
  fhirResource?: Record<string, unknown>;
}

export async function uploadTestResults(
  params: CreateDiagnosticReportParams
): Promise<DiagnosticReport> {
  return apiClient<DiagnosticReport>("/api/diagnostic-reports", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function getDiagnosticReports(filters?: {
  patientId?: string;
  doctorId?: string;
  labId?: string;
}): Promise<DiagnosticReport[]> {
  const qs = new URLSearchParams();
  if (filters?.patientId) qs.set("patient_id", filters.patientId);
  if (filters?.doctorId) qs.set("doctor_id", filters.doctorId);
  if (filters?.labId) qs.set("lab_id", filters.labId);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  return apiClient<DiagnosticReport[]>(`/api/diagnostic-reports${query}`);
}
