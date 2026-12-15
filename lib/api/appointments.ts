/**
 * Appointments API
 */

import { apiClient } from "./client";

export interface Appointment {
  id: string;
  fhirId: string;
  status: string;
  patientId: string;
  patientName: string;
  practitionerId?: string | null;
  doctorName?: string | null;
  labId?: string | null;
  labName?: string | null;
  serviceRequestId?: string | null;
  startTime: string;
  endTime?: string | null;
  appointmentType?: string | null;
  reason?: string | null;
  notes?: string | null;
}

export interface CreateAppointmentParams {
  patientId: string;
  practitionerId?: string;
  labId?: string;
  serviceRequestId?: string;
  startTime: string;
  endTime?: string;
  appointmentType?: string;
  reason?: string;
  notes?: string;
}

export async function createAppointment(
  params: CreateAppointmentParams
): Promise<Appointment> {
  return apiClient<Appointment>("/api/appointments", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function getAppointments(filters?: {
  patientId?: string;
  doctorId?: string;
  labId?: string;
}): Promise<Appointment[]> {
  const qs = new URLSearchParams();
  if (filters?.patientId) qs.set("patient_id", filters.patientId);
  if (filters?.doctorId) qs.set("doctor_id", filters.doctorId);
  if (filters?.labId) qs.set("lab_id", filters.labId);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  return apiClient<Appointment[]>(`/api/appointments${query}`);
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: string,
  notes?: string
): Promise<Appointment> {
  return apiClient<Appointment>(`/api/appointments/${appointmentId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, notes }),
  });
}
