/**
 * Organizations / Labs & Practitioners API
 */

import { apiClient } from "./client";

export interface Lab {
  id: string;
  fhirId?: string;
  name: string;
  address: string;
  coordinates: { lat: number; lng: number };
  services: string[];
  phone: string;
  email?: string;
  rating: number;
  openHours: string;
  waitTime: string;
  distanceKm?: number;
}

export interface Practitioner {
  id: string;
  fhirId: string;
  name: string;
  email?: string;
  phone?: string;
  specialty: string;
  experience: string;
  location: string;
  availability: string;
  rating: string;
}

export async function getNearbyLabs(
  lat: number = 40.7128,
  lng: number = -74.006
): Promise<Lab[]> {
  const res = await apiClient<{ labs: Lab[] }>(
    `/api/labs/nearby?lat=${lat}&lng=${lng}`
  );
  return res.labs;
}

export async function getPractitioners(): Promise<Practitioner[]> {
  return apiClient<Practitioner[]>("/api/practitioners");
}
