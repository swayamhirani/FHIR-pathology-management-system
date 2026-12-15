/**
 * Specimens & Observations API (Laboratory LIMS)
 */

import { apiClient } from "./client";

export interface SpecimenRecord {
  id: string;
  fhirId: string;
  accessionNumber?: string | null;
  status: string;
  typeCode?: string | null;
  typeDisplay?: string | null;
  collectionSite?: string | null;
  notes?: string | null;
  patientId: string;
  patientName?: string | null;
  serviceRequestId?: string | null;
  collectedDateTime?: string | null;
}

export interface ObservationRecord {
  id: string;
  fhirId: string;
  status: string;
  patientId: string;
  serviceRequestId?: string | null;
  diagnosticReportId?: string | null;
  testCode?: string | null;
  testName: string;
  valueQuantity?: { value: number; unit?: string; code?: string } | null;
  valueString?: string | null;
  interpretation?: string | null;
  interpretationDisplay?: string | null;
  referenceRange?: {
    low?: { value?: number; unit?: string };
    high?: { value?: number; unit?: string };
  } | null;
  effectiveDateTime?: string | null;
}

export async function createSpecimen(params: {
  patientId: string;
  serviceRequestId?: string;
  labId?: string;
  typeCode?: string;
  typeDisplay: string;
  collectionSite?: string;
  notes?: string;
}): Promise<SpecimenRecord> {
  return apiClient<SpecimenRecord>("/api/specimens", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function getSpecimens(filters?: {
  patientId?: string;
  labId?: string;
  serviceRequestId?: string;
}): Promise<SpecimenRecord[]> {
  const qs = new URLSearchParams();
  if (filters?.patientId) qs.set("patient_id", filters.patientId);
  if (filters?.labId) qs.set("lab_id", filters.labId);
  if (filters?.serviceRequestId)
    qs.set("service_request_id", filters.serviceRequestId);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  return apiClient<SpecimenRecord[]>(`/api/specimens${query}`);
}

export async function updateSpecimenStatus(
  specimenId: string,
  status: string,
  notes?: string
): Promise<SpecimenRecord> {
  return apiClient<SpecimenRecord>(`/api/specimens/${specimenId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, notes }),
  });
}

export async function createObservation(params: {
  patientId: string;
  labId?: string;
  serviceRequestId?: string;
  diagnosticReportId?: string;
  testCode?: string;
  testName: string;
  valueQuantity?: { value: number; unit: string; code?: string };
  valueString?: string;
  interpretation?: string;
  interpretationDisplay?: string;
  referenceLow?: number;
  referenceHigh?: number;
  unit?: string;
}): Promise<ObservationRecord> {
  return apiClient<ObservationRecord>("/api/observations", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function getObservations(filters?: {
  patientId?: string;
  serviceRequestId?: string;
  diagnosticReportId?: string;
}): Promise<ObservationRecord[]> {
  const qs = new URLSearchParams();
  if (filters?.patientId) qs.set("patient_id", filters.patientId);
  if (filters?.serviceRequestId)
    qs.set("service_request_id", filters.serviceRequestId);
  if (filters?.diagnosticReportId)
    qs.set("diagnostic_report_id", filters.diagnosticReportId);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  return apiClient<ObservationRecord[]>(`/api/observations${query}`);
}
