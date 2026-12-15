/**
 * Medication Prescriptions & Payments API
 */

import { apiClient } from "./client";

export interface MedicineItem {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface MedicationPrescription {
  id: string;
  fhirId: string;
  status: string;
  patientId: string;
  patientName: string;
  practitionerId?: string | null;
  doctorName?: string | null;
  diagnosticReportId?: string | null;
  testName?: string | null;
  medicines: MedicineItem[];
  notes?: string | null;
  createdAt: string;
}

export async function createMedicationPrescription(params: {
  patientId: string;
  practitionerId?: string;
  diagnosticReportId?: string;
  testName?: string;
  medicines: MedicineItem[];
  notes?: string;
}): Promise<MedicationPrescription> {
  return apiClient<MedicationPrescription>("/api/prescriptions", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function getMedicationPrescriptions(filters?: {
  patientId?: string;
  doctorId?: string;
}): Promise<MedicationPrescription[]> {
  const qs = new URLSearchParams();
  if (filters?.patientId) qs.set("patient_id", filters.patientId);
  if (filters?.doctorId) qs.set("doctor_id", filters.doctorId);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  return apiClient<MedicationPrescription[]>(`/api/prescriptions${query}`);
}

export async function getPaymentGatewayStatus(): Promise<{
  stripeConfigured: boolean;
  razorpayConfigured: boolean;
}> {
  return apiClient("/api/payments/status");
}

export async function createPaymentIntent(params: {
  reportId: string;
  provider: "stripe" | "razorpay";
  amount: number;
  currency?: string;
}): Promise<{
  paymentId: string;
  provider: string;
  status: string;
  externalReference: string;
  clientSecret?: string | null;
  amount: number;
  currency: string;
}> {
  return apiClient("/api/payments/intent", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function confirmPayment(params: {
  paymentId: string;
  externalReference?: string;
}): Promise<{ paymentId: string; status: string }> {
  return apiClient("/api/payments/confirm", {
    method: "POST",
    body: JSON.stringify(params),
  });
}
