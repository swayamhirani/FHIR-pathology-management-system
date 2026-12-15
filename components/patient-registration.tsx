"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowLeft,
  User,
  Stethoscope,
  CheckCircle2,
  Copy,
  Loader2,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { registerPatient, AuthResponse } from "@/lib/api/auth";
import { apiClient } from "@/lib/api/client";
import type { AuthUser } from "@/lib/contexts/auth-context";
import { BrandLogo } from "@/components/shared/brand-logo";
import { PatientAvatar } from "@/components/shared/patient-avatar";

interface DoctorOption {
  id: string;
  fhirId: string;
  name: string;
  specialty: string;
  experience: string;
  location: string;
  availability: string;
}

interface PatientRegistrationProps {
  onSuccess: (userData: AuthUser & { role: string }, token: string) => void;
  onBack: () => void;
}

const COMMON_SYMPTOMS = [
  "Fever",
  "Headache",
  "Nausea",
  "Fatigue",
  "Dizziness",
  "Chest Pain",
  "Shortness of Breath",
  "Abdominal Pain",
  "Joint Pain",
  "Sleep Issues",
  "Weight Loss",
  "Cough",
  "Sore Throat",
  "Back Pain",
];

export function PatientRegistration({
  onSuccess,
  onBack,
}: PatientRegistrationProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [registeredResult, setRegisteredResult] = useState<AuthResponse | null>(
    null
  );

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    age: "",
    gender: "unknown",
    phone: "",
    email: "",
    address: "",
    password: "",
    confirmPassword: "",
    complaint: "",
    duration: "",
    severity: "moderate",
    additionalSymptoms: [] as string[],
    medicalHistory: "",
    selectedDoctor: null as DoctorOption | null,
  });

  useEffect(() => {
    let active = true;
    async function loadDoctors() {
      setLoadingDoctors(true);
      setDoctorsError(null);
      try {
        const list = await apiClient<DoctorOption[]>("/api/practitioners");
        if (active) {
          setDoctors(list);
        }
      } catch (err: unknown) {
        if (active) {
          setDoctorsError(
            err instanceof Error
              ? err.message
              : "Could not load available physicians."
          );
        }
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }
    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  const handleNext = () => {
    setSubmitError(null);
    if (currentStep === 1) {
      if (
        !formData.firstName.trim() ||
        !formData.lastName.trim() ||
        !formData.email.trim() ||
        !formData.phone.trim() ||
        !formData.complaint.trim()
      ) {
        toast.error("Please fill in all required fields.");
        return;
      }
      if (formData.password && formData.password.length < 6) {
        toast.error("Password must be at least 6 characters.");
        return;
      }
      if (formData.password && formData.password !== formData.confirmPassword) {
        toast.error("Passwords do not match.");
        return;
      }
    }
    if (currentStep === 2 && !formData.selectedDoctor) {
      toast.error("Please select an attending physician.");
      return;
    }
    setCurrentStep((prev) => prev + 1);
  };

  const handleRegisterSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const authRes = await registerPatient({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        age: formData.age || undefined,
        gender: formData.gender,
        address: formData.address || undefined,
        complaint: formData.complaint.trim(),
        duration: formData.duration || undefined,
        severity: formData.severity || undefined,
        additionalSymptoms: formData.additionalSymptoms,
        medicalHistory: formData.medicalHistory || undefined,
        selectedDoctorId: formData.selectedDoctor?.id,
        password: formData.password || undefined,
      });
      setRegisteredResult(authRes);
      toast.success("Patient account created and FHIR Patient record registered.");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Registration failed. Please verify the backend connection.";
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const copyCredentials = () => {
    if (!registeredResult) return;
    const pwd =
      registeredResult.user.generatedPassword || formData.password || "";
    navigator.clipboard.writeText(
      `Username: ${registeredResult.user.username}\nPassword: ${pwd}`
    );
    toast.success("Credentials copied to clipboard.");
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] flex flex-col">
      <header className="bg-white border-b border-[#E5EAF1]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back
            </Button>
            <div className="h-5 w-px bg-[#E5EAF1]" />
            <BrandLogo variant="light" size="sm" showSubtitle={false} />
          </div>
          <span className="text-xs font-medium text-[#64748B]">
            Step {currentStep} of 3
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* Stepper */}
        <div className="mb-8">
          <div className="flex items-center justify-between max-w-md mx-auto">
            {[
              { num: 1, label: "Profile & Intake" },
              { num: 2, label: "Select Physician" },
              { num: 3, label: "Confirm & Portal" },
            ].map((step, idx) => (
              <React.Fragment key={step.num}>
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                      currentStep >= step.num
                        ? "bg-[#12345B] text-white"
                        : "bg-white border border-[#E5EAF1] text-[#64748B]"
                    }`}
                  >
                    {registeredResult && step.num === 3 ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      step.num
                    )}
                  </div>
                  <span className="text-xs font-medium text-[#64748B]">
                    {step.label}
                  </span>
                </div>
                {idx < 2 && (
                  <div
                    className={`h-0.5 flex-1 mx-2 mb-5 ${
                      currentStep > step.num ? "bg-[#2563EB]" : "bg-[#E5EAF1]"
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Step 1: Patient Info & Complaint */}
        {currentStep === 1 && (
          <Card className="border-[#E5EAF1] bg-white shadow-xs">
            <CardHeader className="border-b border-[#E5EAF1]">
              <CardTitle className="flex items-center gap-2 text-lg text-[#12345B]">
                <User className="h-5 w-5 text-[#2563EB]" />
                Patient Registration &amp; Clinical Intake
              </CardTitle>
              <CardDescription className="text-[#64748B]">
                Creates an HL7 FHIR R4 Patient resource and portal account.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) =>
                      setFormData({ ...formData, firstName: e.target.value })
                    }
                    placeholder="Jane"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) =>
                      setFormData({ ...formData, lastName: e.target.value })
                    }
                    placeholder="Doe"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="jane.doe@example.com"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    placeholder="+1-555-0199"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    min="0"
                    max="120"
                    value={formData.age}
                    onChange={(e) =>
                      setFormData({ ...formData, age: e.target.value })
                    }
                    placeholder="32"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gender">Administrative Gender (FHIR)</Label>
                  <Select
                    value={formData.gender}
                    onValueChange={(value) =>
                      setFormData({ ...formData, gender: value })
                    }
                  >
                    <SelectTrigger id="gender">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                      <SelectItem value="unknown">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="address">Residential Address</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) =>
                      setFormData({ ...formData, address: e.target.value })
                    }
                    placeholder="Street address, City"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">
                    Portal Password (optional — auto-generated if blank)
                  </Label>
                  <Input
                    id="reg-password"
                    type="password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    placeholder="Minimum 6 characters"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-confirm">Confirm Password</Label>
                  <Input
                    id="reg-confirm"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        confirmPassword: e.target.value,
                      })
                    }
                    placeholder="Re-enter password"
                  />
                </div>
              </div>

              <div className="border-t border-[#E5EAF1] pt-5 space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#12345B]">
                  Clinical Intake &amp; Symptoms
                </h3>

                <div className="space-y-1.5">
                  <Label htmlFor="complaint">Chief Complaint *</Label>
                  <Textarea
                    id="complaint"
                    value={formData.complaint}
                    onChange={(e) =>
                      setFormData({ ...formData, complaint: e.target.value })
                    }
                    placeholder="Describe your primary symptoms or reason for consultation..."
                    rows={3}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="duration">Symptom Duration</Label>
                    <Select
                      value={formData.duration}
                      onValueChange={(value) =>
                        setFormData({ ...formData, duration: value })
                      }
                    >
                      <SelectTrigger id="duration">
                        <SelectValue placeholder="Select duration" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1-day">1 day</SelectItem>
                        <SelectItem value="2-3-days">2–3 days</SelectItem>
                        <SelectItem value="1-week">1 week</SelectItem>
                        <SelectItem value="2-weeks">2 weeks</SelectItem>
                        <SelectItem value="1-month">1 month</SelectItem>
                        <SelectItem value="3-months">3+ months</SelectItem>
                        <SelectItem value="routine">Routine checkup</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="severity">Severity</Label>
                    <Select
                      value={formData.severity}
                      onValueChange={(value) =>
                        setFormData({ ...formData, severity: value })
                      }
                    >
                      <SelectTrigger id="severity">
                        <SelectValue placeholder="Select severity" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mild">Mild (1–3)</SelectItem>
                        <SelectItem value="moderate">Moderate (4–6)</SelectItem>
                        <SelectItem value="severe">Severe (7–10)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Associated Symptoms</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {COMMON_SYMPTOMS.map((symptom) => (
                      <div key={symptom} className="flex items-center space-x-2">
                        <Checkbox
                          id={`sym-${symptom}`}
                          checked={formData.additionalSymptoms.includes(
                            symptom
                          )}
                          onCheckedChange={(checked) => {
                            setFormData((prev) => ({
                              ...prev,
                              additionalSymptoms: checked
                                ? [...prev.additionalSymptoms, symptom]
                                : prev.additionalSymptoms.filter(
                                    (s) => s !== symptom
                                  ),
                            }));
                          }}
                        />
                        <Label
                          htmlFor={`sym-${symptom}`}
                          className="text-sm font-normal text-[#172B4D] cursor-pointer"
                        >
                          {symptom}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="medicalHistory">
                    Relevant Medical History
                  </Label>
                  <Textarea
                    id="medicalHistory"
                    value={formData.medicalHistory}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        medicalHistory: e.target.value,
                      })
                    }
                    placeholder="Existing conditions, current medications, or allergies..."
                    rows={2}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Select Physician */}
        {currentStep === 2 && (
          <Card className="border-[#E5EAF1] bg-white shadow-xs">
            <CardHeader className="border-b border-[#E5EAF1]">
              <CardTitle className="flex items-center gap-2 text-lg text-[#12345B]">
                <Stethoscope className="h-5 w-5 text-[#16A36A]" />
                Select Attending Physician
              </CardTitle>
              <CardDescription className="text-[#64748B]">
                Choose a registered clinician from our FHIR Practitioner
                directory.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              {loadingDoctors ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-20 rounded-lg bg-slate-100 animate-pulse"
                    />
                  ))}
                </div>
              ) : doctorsError ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-[#DC4C4C] flex items-center gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{doctorsError}</span>
                </div>
              ) : doctors.length === 0 ? (
                <div className="text-center py-8 text-sm text-[#64748B]">
                  No practitioners found in database.
                </div>
              ) : (
                <div className="grid gap-3">
                  {doctors.map((doctor) => {
                    const isSelected =
                      formData.selectedDoctor?.id === doctor.id;
                    return (
                      <button
                        key={doctor.id}
                        type="button"
                        onClick={() =>
                          setFormData({ ...formData, selectedDoctor: doctor })
                        }
                        className={`w-full text-left rounded-xl border p-4 transition-all ${
                          isSelected
                            ? "border-[#2563EB] bg-blue-50/50 ring-1 ring-[#2563EB]"
                            : "border-[#E5EAF1] bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <PatientAvatar name={doctor.name} tone="teal" />
                            <div>
                              <p className="font-semibold text-[#172B4D]">
                                {doctor.name}
                              </p>
                              <p className="text-xs font-medium text-[#2563EB]">
                                {doctor.specialty}
                              </p>
                              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B]">
                                <span>{doctor.location}</span>
                                <span>{doctor.experience}</span>
                                <span>{doctor.availability}</span>
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="h-5 w-5 text-[#2563EB] shrink-0" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 3: Confirmation & Real Server Credentials */}
        {currentStep === 3 && (
          <Card className="border-[#E5EAF1] bg-white shadow-xs">
            <CardHeader className="border-b border-[#E5EAF1]">
              <CardTitle className="flex items-center gap-2 text-lg text-[#12345B]">
                <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                {registeredResult
                  ? "Registration Confirmed"
                  : "Review & Create Patient Account"}
              </CardTitle>
              <CardDescription className="text-[#64748B]">
                {registeredResult
                  ? "Save your server-issued login credentials before entering the Patient Portal."
                  : "Verify your clinical intake details before creating your HL7 FHIR R4 patient profile."}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-5">
              {submitError && (
                <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-[#DC4C4C]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="rounded-xl border border-[#E5EAF1] bg-[#F5F8FC] p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Patient Name</span>
                  <span className="font-medium text-[#172B4D]">
                    {formData.firstName} {formData.lastName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Email</span>
                  <span className="font-medium text-[#172B4D]">
                    {formData.email}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Assigned Physician</span>
                  <span className="font-medium text-[#172B4D]">
                    {formData.selectedDoctor?.name}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#E5EAF1]">
                  <span className="text-xs uppercase tracking-wider text-[#64748B]">
                    Chief Complaint
                  </span>
                  <p className="mt-1 text-[#172B4D]">{formData.complaint}</p>
                </div>
              </div>

              {registeredResult && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-emerald-900">
                      Portal Login Credentials
                    </h4>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={copyCredentials}
                      className="h-8 bg-white"
                    >
                      <Copy className="h-3.5 w-3.5 mr-1.5" />
                      Copy
                    </Button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3 text-sm">
                    <div className="rounded-lg bg-white border border-emerald-200 px-3 py-2">
                      <span className="text-xs text-[#64748B]">Username</span>
                      <p className="font-mono font-semibold text-[#172B4D]">
                        {registeredResult.user.username}
                      </p>
                    </div>
                    <div className="rounded-lg bg-white border border-emerald-200 px-3 py-2">
                      <span className="text-xs text-[#64748B]">Password</span>
                      <p className="font-mono font-semibold text-[#172B4D]">
                        {registeredResult.user.generatedPassword ||
                          "(As entered)"}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-emerald-800">
                    FHIR Patient Resource ID:{" "}
                    <span className="font-mono">
                      {registeredResult.user.fhirId}
                    </span>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Navigation Actions */}
        <div className="mt-6 flex items-center justify-between">
          {!registeredResult && currentStep > 1 ? (
            <Button
              variant="outline"
              onClick={() => setCurrentStep((s) => s - 1)}
              disabled={submitting}
            >
              Previous
            </Button>
          ) : (
            <div />
          )}

          {currentStep < 3 ? (
            <Button
              onClick={handleNext}
              className="bg-[#12345B] hover:bg-[#0E2947] text-white px-6"
            >
              Continue
            </Button>
          ) : !registeredResult ? (
            <Button
              onClick={handleRegisterSubmit}
              disabled={submitting}
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-6"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating Account...
                </>
              ) : (
                "Complete Registration"
              )}
            </Button>
          ) : (
            <Button
              onClick={() =>
                onSuccess(
                  registeredResult.user,
                  registeredResult.access_token
                )
              }
              className="bg-[#16A36A] hover:bg-[#15803D] text-white px-6"
            >
              Enter Patient Portal
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
