"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  User,
  Calendar,
  FileText,
  FolderHeart,
  ClipboardCheck,
  Settings,
  LogOut,
  Clock,
  CheckCircle2,
  Download,
  Eye,
  Plus,
  Pill,
  Loader2,
  MapPin,
  RefreshCw,
  CreditCard,
} from "lucide-react";
import { toast } from "sonner";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppShell, NavItem } from "@/components/shared/app-shell";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, ColumnDef } from "@/components/shared/data-table";
import {
  ReportViewerModal,
  PrintableReportData,
  downloadStructuredReport,
} from "@/components/shared/report-viewer-modal";
import { PatientDetailsView } from "@/components/shared/patient-details-view";
import { MapIntegration } from "@/components/map-integration";
import { PaymentModal } from "@/components/payment-modal";
import { useAuth, AuthUser } from "@/lib/contexts/auth-context";
import {
  getPatientRecords,
  updatePatientProfile,
  LongitudinalPatientRecords,
} from "@/lib/api/patients";
import { getServiceRequests, ServiceRequest } from "@/lib/api/service-requests";
import {
  getDiagnosticReports,
  DiagnosticReport,
} from "@/lib/api/diagnostic-reports";
import {
  getAppointments,
  createAppointment,
  updateAppointmentStatus,
  Appointment,
} from "@/lib/api/appointments";
import { getPractitioners, Practitioner } from "@/lib/api/organizations";
import {
  getMedicationPrescriptions,
  MedicationPrescription,
} from "@/lib/api/prescriptions-and-payments";
import { apiClient } from "@/lib/api/client";

interface PatientDashboardProps {
  user: AuthUser;
  onLogout: () => void;
}

export function PatientDashboard({ user, onLogout }: PatientDashboardProps) {
  const { updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [records, setRecords] = useState<LongitudinalPatientRecords | null>(
    null
  );
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [reports, setReports] = useState<DiagnosticReport[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<MedicationPrescription[]>(
    []
  );
  const [practitioners, setPractitioners] = useState<Practitioner[]>([]);

  // Appointment request modal
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [apptForm, setApptForm] = useState({
    practitionerId: "",
    date: "",
    time: "10:00",
    appointmentType: "consultation",
    reason: "",
    notes: "",
  });

  // Report viewer & optional gateway payment modal
  const [viewingReport, setViewingReport] =
    useState<PrintableReportData | null>(null);
  const [paymentReport, setPaymentReport] = useState<DiagnosticReport | null>(
    null
  );

  // Profile edit state
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    gender: "unknown",
    address: "",
    city: "",
    postalCode: "",
    complaint: "",
    medicalHistory: "",
  });

  // Password change state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [changingPassword, setChangingPassword] = useState(false);

  const patientLookupId = user.patientId || user.fhirId;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [recData, srData, drData, apptData, medData, pracData] =
        await Promise.all([
          getPatientRecords(patientLookupId),
          getServiceRequests({ patientId: patientLookupId }),
          getDiagnosticReports({ patientId: patientLookupId }),
          getAppointments({ patientId: patientLookupId }),
          getMedicationPrescriptions({ patientId: patientLookupId }),
          getPractitioners(),
        ]);

      setRecords(recData);
      setServiceRequests(srData);
      setReports(drData);
      setAppointments(apptData);
      setPrescriptions(medData);
      setPractitioners(pracData);

      setProfileForm({
        firstName: recData.patient.firstName || "",
        lastName: recData.patient.lastName || "",
        phone: recData.patient.phone || "",
        gender: recData.patient.gender || "unknown",
        address: recData.patient.address || "",
        city: recData.patient.city || "",
        postalCode: recData.patient.postalCode || "",
        complaint: recData.patient.complaint || "",
        medicalHistory: recData.patient.medicalHistory || "",
      });

      if (pracData.length > 0 && !apptForm.practitionerId) {
        setApptForm((prev) => ({ ...prev, practitionerId: pracData[0].id }));
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to load your clinical records.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [patientLookupId, apptForm.practitionerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalRequests = serviceRequests.length;
  const completedTests = serviceRequests.filter(
    (r) => r.status === "completed"
  ).length;
  const pendingReports = serviceRequests.filter(
    (r) => r.status !== "completed" && r.status !== "rejected"
  ).length;
  const upcomingAppointments = appointments.filter(
    (a) => a.status !== "cancelled" && a.status !== "fulfilled"
  );

  const navItems: NavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "profile", label: "My Profile", icon: User },
    {
      id: "appointments",
      label: "Appointments",
      icon: Calendar,
      badge: upcomingAppointments.length,
    },
    {
      id: "service-requests",
      label: "Service Requests",
      icon: FileText,
      badge: pendingReports,
    },
    { id: "medical-records", label: "Medical Records", icon: FolderHeart },
    {
      id: "diagnostic-reports",
      label: "Diagnostic Reports",
      icon: ClipboardCheck,
      badge: reports.length,
    },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "logout", label: "Logout", icon: LogOut },
  ];

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptForm.date || !apptForm.time || !apptForm.reason.trim()) {
      toast.error("Please select a date, time, and reason for the appointment.");
      return;
    }

    setBookingLoading(true);
    try {
      const isoStart = new Date(`${apptForm.date}T${apptForm.time}:00`).toISOString();
      await createAppointment({
        patientId: patientLookupId,
        practitionerId: apptForm.practitionerId || undefined,
        startTime: isoStart,
        appointmentType: apptForm.appointmentType,
        reason: apptForm.reason.trim(),
        notes: apptForm.notes.trim() || undefined,
      });
      toast.success("Appointment requested and added to your schedule.");
      setShowBookModal(false);
      setApptForm((prev) => ({ ...prev, reason: "", notes: "" }));
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to request appointment."
      );
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelAppointment = async (id: string) => {
    try {
      await updateAppointmentStatus(id, "cancelled");
      toast.success("Appointment cancelled.");
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update appointment."
      );
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await updatePatientProfile(patientLookupId, profileForm);
      updateUser({
        name: `${updated.firstName} ${updated.lastName}`.trim(),
        phone: updated.phone || undefined,
        address: updated.address || undefined,
        complaint: updated.complaint || undefined,
        medicalHistory: updated.medicalHistory || undefined,
      });
      toast.success("Patient profile updated and synced to FHIR Patient resource.");
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !passwordForm.currentPassword ||
      !passwordForm.newPassword ||
      passwordForm.newPassword !== passwordForm.confirmPassword
    ) {
      toast.error("Please verify your current and matching new password.");
      return;
    }
    setChangingPassword(true);
    try {
      await apiClient("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      toast.success("Password updated successfully.");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to change password."
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const toPrintable = (r: DiagnosticReport): PrintableReportData => ({
    id: r.id,
    fhirId: r.fhirId,
    testName: r.testName,
    patientName: r.patientName || user.name,
    patientFhirId: r.patientFhirId || user.fhirId,
    labName: r.labName,
    doctorName: r.doctorName || undefined,
    date: r.date,
    status: r.status,
    results: r.results,
    interpretation: r.interpretation,
    additionalNotes: r.additionalNotes,
    observations: r.observations?.map((o) => ({
      id: o.id,
      testName: o.testName,
      testCode: o.testCode,
      value: o.value,
      unit: o.unit,
      referenceRange: o.referenceRange || undefined,
      interpretation: o.interpretation,
    })),
  });

  const srColumns: ColumnDef<ServiceRequest>[] = [
    {
      key: "fhirId",
      header: "Order ID",
      sortable: true,
      sortValue: (r) => r.fhirId,
      render: (r) => (
        <span className="font-mono text-xs text-[#12345B] font-medium">
          {r.fhirId}
        </span>
      ),
    },
    {
      key: "tests",
      header: "Requested Panels",
      render: (r) => (
        <div>
          <p className="font-medium text-[#172B4D]">{r.tests.join(", ")}</p>
          {r.clinicalReasoning && (
            <p className="text-xs text-[#64748B] line-clamp-1">
              {r.clinicalReasoning}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "doctorName",
      header: "Ordering Physician",
      sortable: true,
      sortValue: (r) => r.doctorName || "",
      render: (r) => (
        <span className="text-sm text-[#172B4D]">
          {r.doctorName || "Attending Physician"}
        </span>
      ),
    },
    {
      key: "labName",
      header: "Laboratory",
      render: (r) => (
        <span className="text-sm text-[#64748B]">
          {r.labName || "Assigned Lab"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "requestDate",
      header: "Requested",
      sortable: true,
      sortValue: (r) => r.requestDate,
      render: (r) => (
        <span className="text-xs text-[#64748B]">
          {r.requestDate ? new Date(r.requestDate).toLocaleDateString() : "-"}
        </span>
      ),
    },
  ];

  const reportColumns: ColumnDef<DiagnosticReport>[] = [
    {
      key: "testName",
      header: "Test / Panel",
      sortable: true,
      sortValue: (r) => r.testName,
      render: (r) => (
        <div>
          <p className="font-medium text-[#172B4D]">{r.testName}</p>
          <p className="text-xs font-mono text-[#64748B]">{r.fhirId}</p>
        </div>
      ),
    },
    {
      key: "labName",
      header: "Laboratory",
      render: (r) => <span className="text-sm text-[#172B4D]">{r.labName}</span>,
    },
    {
      key: "interpretation",
      header: "Interpretation",
      render: (r) => (
        <span className="text-xs text-[#172B4D] line-clamp-2">
          {r.interpretation}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "date",
      header: "Issued",
      sortable: true,
      sortValue: (r) => r.date,
      render: (r) => (
        <span className="text-xs text-[#64748B]">
          {r.date ? new Date(r.date).toLocaleDateString() : "-"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Report Access",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            onClick={() => setViewingReport(toPrintable(r))}
          >
            <Eye className="h-3.5 w-3.5 mr-1" />
            View
          </Button>
          <Button
            size="sm"
            className="h-8 text-xs bg-[#12345B] hover:bg-[#0E2947] text-white"
            onClick={() => downloadStructuredReport(toPrintable(r))}
          >
            <Download className="h-3.5 w-3.5 mr-1" />
            Download
          </Button>
          {r.paymentStatus !== "paid" && (
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-xs text-[#2563EB]"
              onClick={() => setPaymentReport(r)}
              title="Pay Diagnostic Invoice"
            >
              <CreditCard className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AppShell
      roleLabel="Patient Portal"
      roleAccent="patient"
      userName={records?.patient ? `${records.patient.firstName} ${records.patient.lastName}` : user.name}
      userEmail={user.email}
      fhirId={user.fhirId}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={onLogout}
      headerActions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="border-[#E5EAF1]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => setShowBookModal(true)}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Request Appointment
          </Button>
        </div>
      }
    >
      {/* DASHBOARD OVERVIEW */}
      {activeTab === "dashboard" && (
        <div className="space-y-6">
          {/* Welcome Banner + Profile Summary */}
          <Card className="border-[#E5EAF1] bg-white shadow-xs">
            <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                  Personal Health Workspace
                </p>
                <h2 className="text-2xl font-bold text-[#12345B]">
                  Welcome back, {records?.patient.firstName || user.name}
                </h2>
                <p className="text-sm text-[#64748B]">
                  Track your laboratory service requests, appointments, and
                  verified HL7 FHIR R4 diagnostic reports.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab("diagnostic-reports")}
                >
                  <ClipboardCheck className="h-4 w-4 mr-1.5 text-[#16A36A]" />
                  View Reports
                </Button>
                <Button
                  size="sm"
                  onClick={() => setShowBookModal(true)}
                  className="bg-[#12345B] hover:bg-[#0E2947] text-white"
                >
                  <Calendar className="h-4 w-4 mr-1.5" />
                  Book Appointment
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Total Test Requests"
              value={totalRequests}
              subtitle="FHIR ServiceRequests"
              icon={FileText}
              tone="navy"
            />
            <StatCard
              title="Completed Tests"
              value={completedTests}
              subtitle="Processed by laboratory"
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              title="Pending Reports"
              value={pendingReports}
              subtitle="Awaiting completion"
              icon={Clock}
              tone="warning"
            />
            <StatCard
              title="Upcoming Appointments"
              value={upcomingAppointments.length}
              subtitle="Scheduled visits"
              icon={Calendar}
              tone="blue"
            />
          </div>

          {/* Recent Test Requests & Recent Diagnostic Reports */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="border-[#E5EAF1] bg-white shadow-xs">
              <CardHeader className="border-b border-[#E5EAF1] flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base text-[#12345B]">
                    Recent Test Requests
                  </CardTitle>
                  <CardDescription className="text-xs text-[#64748B]">
                    Latest physician-ordered pathology panels
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab("service-requests")}
                  className="text-xs text-[#2563EB]"
                >
                  View all
                </Button>
              </CardHeader>
              <CardContent className="pt-4">
                {serviceRequests.length === 0 ? (
                  <p className="text-sm text-[#64748B] py-8 text-center">
                    No test requests yet. Request an appointment with your
                    physician to begin evaluation.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {serviceRequests.slice(0, 4).map((sr) => (
                      <div
                        key={sr.id}
                        className="flex items-start justify-between gap-3 rounded-lg border border-[#E5EAF1] p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#172B4D] truncate">
                            {sr.tests.join(", ")}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {sr.doctorName || "Physician"} •{" "}
                            {sr.labName || "Laboratory"}
                          </p>
                        </div>
                        <StatusBadge status={sr.status} />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-[#E5EAF1] bg-white shadow-xs">
              <CardHeader className="border-b border-[#E5EAF1] flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base text-[#12345B]">
                    Recent Diagnostic Reports
                  </CardTitle>
                  <CardDescription className="text-xs text-[#64748B]">
                    Completed laboratory results ready for review
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab("diagnostic-reports")}
                  className="text-xs text-[#2563EB]"
                >
                  View all
                </Button>
              </CardHeader>
              <CardContent className="pt-4">
                {reports.length === 0 ? (
                  <p className="text-sm text-[#64748B] py-8 text-center">
                    No diagnostic reports published yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {reports.slice(0, 4).map((rep) => (
                      <div
                        key={rep.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[#E5EAF1] p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#172B4D] truncate">
                            {rep.testName}
                          </p>
                          <p className="text-xs text-[#64748B] truncate">
                            {rep.labName} • {rep.interpretation}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewingReport(toPrintable(rep))}
                          className="h-8 text-xs shrink-0"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Open
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Profile Summary & Medical History + Quick Actions */}
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 border-[#E5EAF1] bg-white shadow-xs">
              <CardHeader className="border-b border-[#E5EAF1]">
                <CardTitle className="text-base text-[#12345B]">
                  Medical History &amp; Active Prescriptions
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4 text-sm">
                <div className="rounded-lg border border-[#E5EAF1] bg-[#F5F8FC] p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Presenting Complaint
                  </p>
                  <p className="mt-1 text-[#172B4D]">
                    {records?.patient.complaint || "None recorded"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Documented Medical History
                  </p>
                  <p className="mt-1 text-[#172B4D]">
                    {records?.patient.medicalHistory || "No prior conditions documented."}
                  </p>
                </div>
                {prescriptions.length > 0 && (
                  <div className="pt-2 border-t border-[#E5EAF1]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2 flex items-center gap-1.5">
                      <Pill className="h-3.5 w-3.5 text-[#2563EB]" />
                      Recent Medication Prescriptions
                    </p>
                    <div className="space-y-2">
                      {prescriptions.slice(0, 2).map((rx) => (
                        <div
                          key={rx.id}
                          className="rounded-lg border border-[#E5EAF1] p-3 text-xs"
                        >
                          <p className="font-semibold text-[#172B4D]">
                            {rx.medicines.map((m) => `${m.name} (${m.dosage})`).join(", ")}
                          </p>
                          <p className="text-[#64748B] mt-0.5">
                            Prescribed by {rx.doctorName || "Physician"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-[#E5EAF1] bg-white shadow-xs">
              <CardHeader className="border-b border-[#E5EAF1]">
                <CardTitle className="text-base text-[#12345B]">
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-2.5">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setShowBookModal(true)}
                >
                  <Calendar className="h-4 w-4 mr-2 text-[#2563EB]" />
                  Request Doctor Appointment
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("service-requests")}
                >
                  <FileText className="h-4 w-4 mr-2 text-[#12345B]" />
                  Track Service Requests
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("medical-records")}
                >
                  <FolderHeart className="h-4 w-4 mr-2 text-[#16A36A]" />
                  Open Full Medical Record
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("appointments")}
                >
                  <MapPin className="h-4 w-4 mr-2 text-[#E9A23B]" />
                  Find Nearby Pathology Labs
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* MY PROFILE */}
      {activeTab === "profile" && (
        <Card className="border-[#E5EAF1] bg-white shadow-xs max-w-3xl">
          <CardHeader className="border-b border-[#E5EAF1]">
            <CardTitle className="text-lg text-[#12345B]">
              Patient Profile &amp; Demographics
            </CardTitle>
            <CardDescription className="text-xs text-[#64748B]">
              Updates persist to PostgreSQL and regenerate your HL7 FHIR R4
              Patient resource ({user.fhirId}).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-first">First Name</Label>
                  <Input
                    id="prof-first"
                    value={profileForm.firstName}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        firstName: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-last">Last Name</Label>
                  <Input
                    id="prof-last"
                    value={profileForm.lastName}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        lastName: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-phone">Phone Number</Label>
                  <Input
                    id="prof-phone"
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, phone: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-gender">Gender</Label>
                  <Select
                    value={profileForm.gender}
                    onValueChange={(value) =>
                      setProfileForm({ ...profileForm, gender: value })
                    }
                  >
                    <SelectTrigger id="prof-gender">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                      <SelectItem value="unknown">Unknown</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="prof-addr">Street Address</Label>
                  <Input
                    id="prof-addr"
                    value={profileForm.address}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        address: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-city">City</Label>
                  <Input
                    id="prof-city"
                    value={profileForm.city}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, city: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-zip">Postal Code</Label>
                  <Input
                    id="prof-zip"
                    value={profileForm.postalCode}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        postalCode: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-complaint">Primary Health Complaint</Label>
                <Textarea
                  id="prof-complaint"
                  rows={2}
                  value={profileForm.complaint}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      complaint: e.target.value,
                    })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-history">Medical History</Label>
                <Textarea
                  id="prof-history"
                  rows={3}
                  value={profileForm.medicalHistory}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      medicalHistory: e.target.value,
                    })
                  }
                />
              </div>

              <Button
                type="submit"
                disabled={savingProfile}
                className="bg-[#12345B] hover:bg-[#0E2947] text-white"
              >
                {savingProfile && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Save Profile Changes
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* APPOINTMENTS & LAB LOCATOR */}
      {activeTab === "appointments" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#12345B]">
                Appointments &amp; Pathology Lab Finder
              </h2>
              <p className="text-xs text-[#64748B]">
                Request physician consultations or explore nearby pathology
                collection centers.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setShowBookModal(true)}
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Request Appointment
            </Button>
          </div>

          <DataTable
            data={appointments}
            keyExtractor={(a) => a.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            emptyIcon={Calendar}
            emptyTitle="No appointments scheduled"
            emptyDescription="Click Request Appointment to schedule a consultation with your physician."
            searchPlaceholder="Search appointments..."
            searchFilter={(a, q) =>
              (a.doctorName || "").toLowerCase().includes(q) ||
              (a.reason || "").toLowerCase().includes(q) ||
              a.status.toLowerCase().includes(q)
            }
            columns={[
              {
                key: "startTime",
                header: "Date & Time",
                sortable: true,
                sortValue: (a) => a.startTime,
                render: (a) => (
                  <div>
                    <p className="font-medium text-[#172B4D]">
                      {a.startTime
                        ? new Date(a.startTime).toLocaleDateString()
                        : "-"}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {a.startTime
                        ? new Date(a.startTime).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </p>
                  </div>
                ),
              },
              {
                key: "doctorName",
                header: "Clinician / Lab",
                render: (a) => (
                  <span className="text-sm text-[#172B4D]">
                    {a.doctorName || a.labName || "Care Team"}
                  </span>
                ),
              },
              {
                key: "reason",
                header: "Reason",
                render: (a) => (
                  <span className="text-sm text-[#64748B]">
                    {a.reason || a.appointmentType || "Consultation"}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (a) => <StatusBadge status={a.status} />,
              },
              {
                key: "actions",
                header: "Action",
                render: (a) =>
                  a.status !== "cancelled" && a.status !== "fulfilled" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCancelAppointment(a.id)}
                      className="h-7 text-xs text-[#DC4C4C] hover:bg-red-50"
                    >
                      Cancel
                    </Button>
                  ) : (
                    <span className="text-xs text-[#64748B]">—</span>
                  ),
              },
            ]}
          />

          <div className="pt-2">
            <MapIntegration showLabSelection={false} />
          </div>
        </div>
      )}

      {/* SERVICE REQUESTS */}
      {activeTab === "service-requests" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#12345B]">
              Pathology Service Requests
            </h2>
            <p className="text-xs text-[#64748B]">
              Real-time order statuses synchronized with your physician and
              assigned laboratory.
            </p>
          </div>
          <DataTable
            data={serviceRequests}
            columns={srColumns}
            keyExtractor={(r) => r.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            searchPlaceholder="Search by test, order ID, or status..."
            searchFilter={(r, q) =>
              r.fhirId.toLowerCase().includes(q) ||
              r.tests.join(" ").toLowerCase().includes(q) ||
              (r.doctorName || "").toLowerCase().includes(q) ||
              r.status.toLowerCase().includes(q)
            }
            emptyIcon={FileText}
            emptyTitle="No service requests found"
            emptyDescription="When your physician orders pathology panels, they will appear here."
          />
        </div>
      )}

      {/* MEDICAL RECORDS */}
      {activeTab === "medical-records" && records && (
        <div className="space-y-6">
          <PatientDetailsView
            records={records}
            title="My Longitudinal Medical Record"
          />

          {prescriptions.length > 0 && (
            <Card className="border-[#E5EAF1] bg-white shadow-xs">
              <CardHeader className="border-b border-[#E5EAF1]">
                <CardTitle className="text-base text-[#12345B] flex items-center gap-2">
                  <Pill className="h-4 w-4 text-[#2563EB]" />
                  Medication Prescriptions (FHIR MedicationRequest)
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {prescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    className="rounded-lg border border-[#E5EAF1] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#172B4D]">
                        {rx.doctorName || "Physician"} •{" "}
                        {rx.testName || "Clinical Follow-up"}
                      </p>
                      <StatusBadge status={rx.status} />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {rx.medicines.map((med, idx) => (
                        <div
                          key={idx}
                          className="rounded-md bg-[#F5F8FC] border border-[#E5EAF1] p-2.5 text-xs"
                        >
                          <p className="font-semibold text-[#12345B]">
                            {med.name} — {med.dosage}
                          </p>
                          <p className="text-[#64748B]">
                            {med.frequency} · {med.duration}
                          </p>
                          {med.instructions && (
                            <p className="text-[#172B4D] mt-1">
                              {med.instructions}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* DIAGNOSTIC REPORTS */}
      {activeTab === "diagnostic-reports" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#12345B]">
              Diagnostic Reports
            </h2>
            <p className="text-xs text-[#64748B]">
              Review completed laboratory results, clinical interpretations, and
              download structured HL7 FHIR reports.
            </p>
          </div>
          <DataTable
            data={reports}
            columns={reportColumns}
            keyExtractor={(r) => r.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            searchPlaceholder="Search reports by test name or lab..."
            searchFilter={(r, q) =>
              r.testName.toLowerCase().includes(q) ||
              r.labName.toLowerCase().includes(q) ||
              r.interpretation.toLowerCase().includes(q)
            }
            emptyIcon={ClipboardCheck}
            emptyTitle="No diagnostic reports available"
            emptyDescription="Completed reports will appear here as soon as the laboratory publishes them."
          />
        </div>
      )}

      {/* SETTINGS */}
      {activeTab === "settings" && (
        <Card className="border-[#E5EAF1] bg-white shadow-xs max-w-xl">
          <CardHeader className="border-b border-[#E5EAF1]">
            <CardTitle className="text-lg text-[#12345B]">
              Account &amp; Security Settings
            </CardTitle>
            <CardDescription className="text-xs text-[#64748B]">
              Update your portal password for username{" "}
              <span className="font-mono">{user.username}</span>.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cur-pwd">Current Password</Label>
                <Input
                  id="cur-pwd"
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      currentPassword: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-pwd">New Password</Label>
                <Input
                  id="new-pwd"
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      newPassword: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="conf-pwd">Confirm New Password</Label>
                <Input
                  id="conf-pwd"
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      confirmPassword: e.target.value,
                    })
                  }
                />
              </div>
              <Button
                type="submit"
                disabled={changingPassword}
                className="bg-[#12345B] hover:bg-[#0E2947] text-white"
              >
                {changingPassword && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Book Appointment Modal */}
      <Dialog open={showBookModal} onOpenChange={setShowBookModal}>
        <DialogContent className="sm:max-w-lg border-[#E5EAF1] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#12345B]">
              Request Clinical Appointment
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B]">
              Creates a FHIR Appointment visible to your selected physician.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBookAppointment} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="appt-doc">Attending Physician</Label>
              <Select
                value={apptForm.practitionerId}
                onValueChange={(value) =>
                  setApptForm({ ...apptForm, practitionerId: value })
                }
              >
                <SelectTrigger id="appt-doc">
                  <SelectValue placeholder="Select physician" />
                </SelectTrigger>
                <SelectContent>
                  {practitioners.map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>
                      {doc.name} ({doc.specialty})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="appt-date">Date *</Label>
                <Input
                  id="appt-date"
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={apptForm.date}
                  onChange={(e) =>
                    setApptForm({ ...apptForm, date: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="appt-time">Time *</Label>
                <Input
                  id="appt-time"
                  type="time"
                  value={apptForm.time}
                  onChange={(e) =>
                    setApptForm({ ...apptForm, time: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="appt-type">Appointment Type</Label>
              <Select
                value={apptForm.appointmentType}
                onValueChange={(value) =>
                  setApptForm({ ...apptForm, appointmentType: value })
                }
              >
                <SelectTrigger id="appt-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="consultation">
                    Physician Consultation
                  </SelectItem>
                  <SelectItem value="follow-up">Follow-up Review</SelectItem>
                  <SelectItem value="lab-collection">
                    Pathology Sample Collection
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="appt-reason">Reason / Symptoms *</Label>
              <Textarea
                id="appt-reason"
                rows={2}
                value={apptForm.reason}
                onChange={(e) =>
                  setApptForm({ ...apptForm, reason: e.target.value })
                }
                placeholder="Describe symptoms or reason for this visit..."
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowBookModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={bookingLoading}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
              >
                {bookingLoading && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Submit Appointment Request
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ReportViewerModal
        report={viewingReport}
        open={!!viewingReport}
        onClose={() => setViewingReport(null)}
      />

      {paymentReport && (
        <PaymentModal
          isOpen={!!paymentReport}
          onClose={() => setPaymentReport(null)}
          onPaymentSuccess={async () => {
            setPaymentReport(null);
            await loadData();
          }}
          testResult={paymentReport}
          amount={299}
        />
      )}
    </AppShell>
  );
}
