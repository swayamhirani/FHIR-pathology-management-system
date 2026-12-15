/**
 * Auth API service
 */

import { apiClient } from "./client";
import type { AuthUser } from "@/lib/contexts/auth-context";

export interface LoginParams {
  username: string;
  password: string;
  role?: string;
}

export interface RegisterPatientParams {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  age?: string;
  gender?: string;
  address?: string;
  complaint?: string;
  duration?: string;
  severity?: string;
  additionalSymptoms?: string[];
  medicalHistory?: string;
  selectedDoctorId?: string;
  password?: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token?: string;
  user: AuthUser & {
    role: string;
    generatedPassword?: string;
  };
}

export interface PasswordResetRequestResponse {
  message: string;
  emailSent: boolean;
  devToken?: string;
}

export async function loginUser(params: LoginParams): Promise<AuthResponse> {
  return apiClient<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function registerPatient(
  params: RegisterPatientParams
): Promise<AuthResponse> {
  return apiClient<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function requestPasswordReset(
  email: string
): Promise<PasswordResetRequestResponse> {
  return apiClient<PasswordResetRequestResponse>("/auth/password-reset/request", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function confirmPasswordReset(params: {
  email: string;
  token: string;
  newPassword: string;
}): Promise<{ message: string }> {
  return apiClient<{ message: string }>("/auth/password-reset/confirm", {
    method: "POST",
    body: JSON.stringify(params),
  });
}
