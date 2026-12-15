/**
 * Patients & Medical Records API
 */

import { apiClient } from "./client";

export interface PatientRecord {
  id: string;
  fhirId: string;
  mrn?: string | null;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  gender?: string | null;
  birthDate?: string | null;
  address?: string | null;
  city?: string | null;
  postalCode?: string | null;
  complaint?: string | null;
  complaintDuration?: string | null;
  severity?: string | null;
  additionalSymptoms?: string[];
  medicalHistory?: string | null;
  createdAt?: string | null;
  fhirResource?: Record<string, unknown>;
}

export interface PatientUpdateParams {
  firstName?: string;
  lastName?: string;
  phone?: string;
  gender?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  complaint?: string;
  medicalHistory?: string;
}

export interface LongitudinalPatientRecords {
  patient: PatientRecord;
  serviceRequests: Array<{
    id: string;
    fhirId: string;
    status: string;
    priority?: string;
    tests: string[];
    clinicalReasoning?: string;
    doctorName?: string;
    requestDate: string;
  }>;
  observations: Array<{
    id: string;
    fhirId: string;
    testCode?: string;
    testName: string;
    valueQuantity?: { value: number; unit?: string };
    valueString?: string;
    interpretation?: string;
    interpretationDisplay?: string;
    referenceRange?: {
      low?: { value?: number; unit?: string };
      high?: { value?: number; unit?: string };
    };
    effectiveDateTime?: string | null;
  }>;
  diagnosticReports: Array<{
    id: string;
    fhirId: string;
    testName: string;
    status: string;
    results: string;
    interpretation: string;
    additionalNotes?: string | null;
    date: string;
  }>;
  appointments: Array<{
    id: string;
    fhirId: string;
    status: string;
    doctorName?: string | null;
    labName?: string | null;
    appointmentType?: string | null;
    reason?: string | null;
    startTime: string;
  }>;
  medicationRequests: Array<{
    id: string;
    fhirId: string;
    status: string;
    doctorName?: string | null;
    testName?: string | null;
    medicines: Array<{
      name: string;
      dosage: string;
      frequency: string;
      duration: string;
      instructions?: string;
    }>;
    createdAt: string;
  }>;
}

export async function getPatients(): Promise<PatientRecord[]> {
  return apiClient<PatientRecord[]>("/api/patients");
}

export async function getPatientById(patientId: string): Promise<PatientRecord> {
  return apiClient<PatientRecord>(`/api/patients/${patientId}`);
}

export async function updatePatientProfile(
  patientId: string,
  params: PatientUpdateParams
): Promise<PatientRecord> {
  return apiClient<PatientRecord>(`/api/patients/${patientId}`, {
    method: "PATCH",
    body: JSON.stringify(params),
  });
}

export async function getPatientRecords(
  patientId: string
): Promise<LongitudinalPatientRecords> {
  return apiClient<LongitudinalPatientRecords>(
    `/api/patients/${patientId}/records`
  );
}
