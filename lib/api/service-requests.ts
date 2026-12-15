/**
 * Service Requests API (Pathology Test Orders)
 */

import { apiClient } from "./client";

export interface CreateServiceRequestParams {
  patientId: string;
  practitionerId?: string;
  labId?: string;
  tests: string[];
  priority?: string;
  clinicalReasoning?: string;
  notes?: string;
  originalComplaint?: string;
}

export interface ServiceRequest {
  id: string;
  fhirId: string;
  status: string;
  priority?: string;
  patientId: string;
  patientFhirId?: string;
  patientName: string;
  doctorId?: string;
  doctorName?: string;
  labId?: string;
  labName?: string;
  tests: string[];
  clinicalReasoning?: string;
  notes?: string;
  originalComplaint?: string;
  requestDate: string;
  fhirResource?: Record<string, unknown>;
}

export async function createServiceRequest(
  params: CreateServiceRequestParams
): Promise<ServiceRequest> {
  return apiClient<ServiceRequest>("/api/service-requests", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function getServiceRequests(filters?: {
  patientId?: string;
  doctorId?: string;
  labId?: string;
  status?: string;
}): Promise<ServiceRequest[]> {
  const qs = new URLSearchParams();
  if (filters?.patientId) qs.set("patient_id", filters.patientId);
  if (filters?.doctorId) qs.set("doctor_id", filters.doctorId);
  if (filters?.labId) qs.set("lab_id", filters.labId);
  if (filters?.status) qs.set("status", filters.status);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  return apiClient<ServiceRequest[]>(`/api/service-requests${query}`);
}

export async function updateServiceRequestStatus(
  requestId: string,
  status: string
): Promise<{ id: string; status: string; fhirId: string }> {
  return apiClient<{ id: string; status: string; fhirId: string }>(
    `/api/service-requests/${requestId}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}
