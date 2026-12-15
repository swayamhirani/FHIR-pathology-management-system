"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  Users,
  FileText,
  ClipboardCheck,
  Pill,
  Calendar,
  UserCircle,
  Settings,
  LogOut,
  Plus,
  Eye,
  Stethoscope,
  Loader2,
  RefreshCw,
  Trash2,
  CheckCircle2,
  Clock,
  FlaskConical,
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
import { Checkbox } from "@/components/ui/checkbox";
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
import { PatientAvatar } from "@/components/shared/patient-avatar";
import { PatientDetailsView } from "@/components/shared/patient-details-view";
import {
  ReportViewerModal,
  PrintableReportData,
} from "@/components/shared/report-viewer-modal";
import { MapIntegration } from "@/components/map-integration";
import type { AuthUser } from "@/lib/contexts/auth-context";
import {
  getPatients,
  getPatientRecords,
  PatientRecord,
  LongitudinalPatientRecords,
} from "@/lib/api/patients";
import {
  getServiceRequests,
  createServiceRequest,
  ServiceRequest,
} from "@/lib/api/service-requests";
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
import { getNearbyLabs, Lab } from "@/lib/api/organizations";
import {
  getMedicationPrescriptions,
  createMedicationPrescription,
  MedicationPrescription,
  MedicineItem,
} from "@/lib/api/prescriptions-and-payments";
import { apiClient } from "@/lib/api/client";

interface DoctorDashboardProps {
  user: AuthUser;
  onLogout: () => void;
}

const AVAILABLE_PATHOLOGY_TESTS = [
  "Complete Blood Count (CBC)",
  "Lipid Profile",
  "HbA1c",
  "Thyroid Function Test (TSH, T3, T4)",
  "Liver Function Test",
  "Kidney Function Test",
  "Vitamin D",
  "Vitamin B12 & Folate",
  "Iron Studies",
  "Comprehensive Metabolic Panel",
  "Urine Analysis",
];

const COMMON_MEDICINES = [
  "Paracetamol",
  "Ibuprofen",
  "Amoxicillin",
  "Azithromycin",
  "Metformin",
  "Atorvastatin",
  "Lisinopril",
  "Omeprazole",
  "Levothyroxine",
  "Amlodipine",
  "Vitamin D3",
  "Ferrous Sulfate",
];

export function DoctorDashboard({ user, onLogout }: DoctorDashboardProps) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [reports, setReports] = useState<DiagnosticReport[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<MedicationPrescription[]>(
    []
  );
  const [labs, setLabs] = useState<Lab[]>([]);

  // Dedicated Patient Details View
  const [selectedPatientRecords, setSelectedPatientRecords] =
    useState<LongitudinalPatientRecords | null>(null);
  const [loadingPatientDetails, setLoadingPatientDetails] = useState(false);

  // Create ServiceRequest Modal
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderStep, setOrderStep] = useState<1 | 2>(1);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderForm, setOrderForm] = useState({
    patientId: "",
    tests: [] as string[],
    priority: "routine",
    clinicalReasoning: "",
    notes: "",
    selectedLab: null as Lab | null,
  });

  // Report viewer
  const [viewingReport, setViewingReport] =
    useState<PrintableReportData | null>(null);

  // Prescribe Medication Modal
  const [showRxModal, setShowRxModal] = useState(false);
  const [rxPatient, setRxPatient] = useState<{
    patientId: string;
    patientName: string;
    reportId?: string;
    testName?: string;
  } | null>(null);
  const [rxMedicines, setRxMedicines] = useState<MedicineItem[]>([]);
  const [rxDraft, setRxDraft] = useState<MedicineItem>({
    name: "",
    dosage: "",
    frequency: "Once daily",
    duration: "7 days",
    instructions: "",
  });
  const [rxNotes, setRxNotes] = useState("");
  const [rxSubmitting, setRxSubmitting] = useState(false);

  // Follow-up Appointment Modal
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [followUpTarget, setFollowUpTarget] = useState<{
    patientId: string;
    patientName: string;
  } | null>(null);
  const [followUpForm, setFollowUpForm] = useState({
    date: "",
    time: "10:30",
    reason: "",
    notes: "",
  });
  const [followUpSubmitting, setFollowUpSubmitting] = useState(false);

  // Password settings
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [changingPwd, setChangingPwd] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [patList, srList, repList, apptList, rxList, labList] =
        await Promise.all([
          getPatients(),
          getServiceRequests(),
          getDiagnosticReports(),
          getAppointments(),
          getMedicationPrescriptions(),
          getNearbyLabs(),
        ]);
      setPatients(patList);
      setServiceRequests(srList);
      setReports(repList);
      setAppointments(apptList);
      setPrescriptions(rxList);
      setLabs(labList);

      if (patList.length > 0 && !orderForm.patientId) {
        setOrderForm((prev) => ({ ...prev, patientId: patList[0].id }));
      }
      if (labList.length > 0 && !orderForm.selectedLab) {
        setOrderForm((prev) => ({ ...prev, selectedLab: labList[0] }));
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load clinical workspace data."
      );
    } finally {
      setLoading(false);
    }
  }, [orderForm.patientId, orderForm.selectedLab]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openPatientDetails = async (patientId: string) => {
    setLoadingPatientDetails(true);
    try {
      const data = await getPatientRecords(patientId);
      setSelectedPatientRecords(data);
      setActiveTab("patients");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Unable to load patient records."
      );
    } finally {
      setLoadingPatientDetails(false);
    }
  };

  const openOrderModalForPatient = (patient: PatientRecord) => {
    setOrderForm({
      patientId: patient.id,
      tests: [],
      priority: patient.severity === "severe" ? "urgent" : "routine",
      clinicalReasoning: patient.complaint || "",
      notes: "",
      selectedLab: labs[0] || null,
    });
    setOrderStep(1);
    setShowOrderModal(true);
  };

  const handleSubmitOrder = async () => {
    if (!orderForm.patientId) {
      toast.error("Please select a patient.");
      return;
    }
    if (orderForm.tests.length === 0) {
      toast.error("Select at least one pathology test.");
      return;
    }
    if (!orderForm.clinicalReasoning.trim()) {
      toast.error("Please provide clinical reasoning for the order.");
      return;
    }
    if (!orderForm.selectedLab) {
      toast.error("Please select a target pathology laboratory.");
      return;
    }

    setOrderSubmitting(true);
    try {
      const targetPatient = patients.find((p) => p.id === orderForm.patientId);
      await createServiceRequest({
        patientId: orderForm.patientId,
        practitionerId: user.practitionerId || user.fhirId,
        labId: orderForm.selectedLab.id,
        tests: orderForm.tests,
        priority: orderForm.priority,
        clinicalReasoning: orderForm.clinicalReasoning.trim(),
        notes: orderForm.notes.trim() || undefined,
        originalComplaint: targetPatient?.complaint || undefined,
      });
      toast.success(
        `Pathology ServiceRequest sent to ${orderForm.selectedLab.name}.`
      );
      setShowOrderModal(false);
      setOrderForm((prev) => ({
        ...prev,
        tests: [],
        clinicalReasoning: "",
        notes: "",
      }));
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to submit test order."
      );
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handleAddMedicineToDraft = () => {
    if (!rxDraft.name || !rxDraft.dosage.trim()) {
      toast.error("Specify both medicine name and dosage.");
      return;
    }
    setRxMedicines((prev) => [...prev, rxDraft]);
    setRxDraft({
      name: "",
      dosage: "",
      frequency: "Once daily",
      duration: "7 days",
      instructions: "",
    });
  };

  const handleSubmitPrescription = async () => {
    if (!rxPatient || rxMedicines.length === 0) {
      toast.error("Add at least one medication to prescribe.");
      return;
    }
    setRxSubmitting(true);
    try {
      await createMedicationPrescription({
        patientId: rxPatient.patientId,
        practitionerId: user.practitionerId || user.fhirId,
        diagnosticReportId: rxPatient.reportId,
        testName: rxPatient.testName,
        medicines: rxMedicines,
        notes: rxNotes.trim() || undefined,
      });
      toast.success(`Medication prescription issued for ${rxPatient.patientName}.`);
      setShowRxModal(false);
      setRxMedicines([]);
      setRxNotes("");
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save prescription."
      );
    } finally {
      setRxSubmitting(false);
    }
  };

  const handleCreateFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpTarget || !followUpForm.date || !followUpForm.reason.trim()) {
      toast.error("Provide appointment date and reason.");
      return;
    }
    setFollowUpSubmitting(true);
    try {
      const startIso = new Date(
        `${followUpForm.date}T${followUpForm.time}:00`
      ).toISOString();
      await createAppointment({
        patientId: followUpTarget.patientId,
        practitionerId: user.practitionerId || user.fhirId,
        startTime: startIso,
        appointmentType: "follow-up",
        reason: followUpForm.reason.trim(),
        notes: followUpForm.notes.trim() || undefined,
      });
      toast.success(`Follow-up scheduled for ${followUpTarget.patientName}.`);
      setShowFollowUpModal(false);
      setFollowUpForm({ date: "", time: "10:30", reason: "", notes: "" });
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to schedule follow-up."
      );
    } finally {
      setFollowUpSubmitting(false);
    }
  };

  const handleAppointmentDecision = async (id: string, status: string) => {
    try {
      await updateAppointmentStatus(id, status);
      toast.success(`Appointment marked as ${status}.`);
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update appointment."
      );
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !pwdForm.currentPassword ||
      !pwdForm.newPassword ||
      pwdForm.newPassword !== pwdForm.confirmPassword
    ) {
      toast.error("Verify current and matching new password.");
      return;
    }
    setChangingPwd(true);
    try {
      await apiClient("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        }),
      });
      toast.success("Password updated.");
      setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Password update failed."
      );
    } finally {
      setChangingPwd(false);
    }
  };

  const todayDateStr = new Date().toISOString().split("T")[0];
  const todaysAppointments = appointments.filter(
    (a) => a.startTime && a.startTime.startsWith(todayDateStr)
  );
  const pendingRequests = serviceRequests.filter(
    (r) => r.status === "pending" || r.status === "accepted" || r.status === "in-progress"
  );

  const navItems: NavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "patients", label: "Patients", icon: Users, badge: patients.length },
    {
      id: "service-requests",
      label: "Service Requests",
      icon: FileText,
      badge: pendingRequests.length,
    },
    {
      id: "diagnostic-reports",
      label: "Diagnostic Reports",
      icon: ClipboardCheck,
      badge: reports.length,
    },
    { id: "prescriptions", label: "Prescriptions", icon: Pill },
    {
      id: "appointments",
      label: "Appointments",
      icon: Calendar,
      badge: appointments.filter((a) => a.status === "booked").length,
    },
    { id: "profile", label: "Profile", icon: UserCircle },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "logout", label: "Logout", icon: LogOut },
  ];

  const toPrintable = (r: DiagnosticReport): PrintableReportData => ({
    id: r.id,
    fhirId: r.fhirId,
    testName: r.testName,
    patientName: r.patientName,
    patientFhirId: r.patientFhirId,
    labName: r.labName,
    doctorName: r.doctorName || user.name,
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

  const patientColumns: ColumnDef<PatientRecord>[] = [
    {
      key: "name",
      header: "Patient",
      sortable: true,
      sortValue: (p) => `${p.firstName} ${p.lastName}`,
      render: (p) => (
        <div className="flex items-center gap-3">
          <PatientAvatar name={`${p.firstName} ${p.lastName}`} size="sm" />
          <div>
            <p className="font-semibold text-[#172B4D]">
              {p.firstName} {p.lastName}
            </p>
            <p className="text-xs font-mono text-[#64748B]">{p.fhirId}</p>
          </div>
        </div>
      ),
    },
    {
      key: "complaint",
      header: "Chief Complaint",
      render: (p) => (
        <span className="text-xs text-[#172B4D] line-clamp-2 max-w-xs">
          {p.complaint || "No intake complaint"}
        </span>
      ),
    },
    {
      key: "severity",
      header: "Severity",
      render: (p) =>
        p.severity ? (
          <StatusBadge status={p.severity} />
        ) : (
          <span className="text-xs text-[#64748B]">—</span>
        ),
    },
    {
      key: "contact",
      header: "Contact",
      render: (p) => (
        <div className="text-xs text-[#64748B]">
          <p>{p.email || "—"}</p>
          <p>{p.phone || ""}</p>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Clinical Actions",
      render: (p) => (
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            onClick={(e) => {
              e.stopPropagation();
              openPatientDetails(p.id);
            }}
          >
            <Eye className="h-3.5 w-3.5 mr-1" />
            Records
          </Button>
          <Button
            size="sm"
            className="h-8 text-xs bg-[#12345B] hover:bg-[#0E2947] text-white"
            onClick={(e) => {
              e.stopPropagation();
              openOrderModalForPatient(p);
            }}
          >
            <FlaskConical className="h-3.5 w-3.5 mr-1" />
            Order Test
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AppShell
      roleLabel="Doctor Interface"
      roleAccent="doctor"
      userName={user.name}
      userEmail={user.email}
      fhirId={user.fhirId}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(tab) => {
        setSelectedPatientRecords(null);
        setActiveTab(tab);
      }}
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
            onClick={() => {
              setOrderStep(1);
              setShowOrderModal(true);
            }}
            className="bg-[#12345B] hover:bg-[#0E2947] text-white"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Order Pathology Test
          </Button>
        </div>
      }
    >
      {/* DASHBOARD */}
      {activeTab === "dashboard" && (
        <div className="space-y-6">
          <Card className="border-[#E5EAF1] bg-white shadow-xs">
            <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#16A36A]">
                  Clinical Care Workspace
                </p>
                <h2 className="text-2xl font-bold text-[#12345B]">
                  Welcome, {user.name}
                </h2>
                <p className="text-sm text-[#64748B]">
                  Manage patient consultations, order HL7 FHIR pathology
                  ServiceRequests, and review DiagnosticReports.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab("patients")}
                >
                  <Users className="h-4 w-4 mr-1.5 text-[#12345B]" />
                  Patient Directory
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setOrderStep(1);
                    setShowOrderModal(true);
                  }}
                  className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                >
                  <Plus className="h-4 w-4 mr-1.5" />
                  New ServiceRequest
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Total Patients"
              value={patients.length}
              subtitle="Registered FHIR Patients"
              icon={Users}
              tone="navy"
            />
            <StatCard
              title="Pending Service Requests"
              value={pendingRequests.length}
              subtitle="Active lab orders"
              icon={Clock}
              tone="warning"
            />
            <StatCard
              title="Completed Reports"
              value={reports.length}
              subtitle="DiagnosticReports ready"
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              title="Today's Appointments"
              value={todaysAppointments.length}
              subtitle={`${appointments.length} total scheduled`}
              icon={Calendar}
              tone="blue"
            />
          </div>

          {/* Appointments & Recent Patient Activity */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="border-[#E5EAF1] bg-white shadow-xs">
              <CardHeader className="border-b border-[#E5EAF1] flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base text-[#12345B]">
                    Upcoming Patient Appointments
                  </CardTitle>
                  <CardDescription className="text-xs text-[#64748B]">
                    Scheduled consultations &amp; follow-ups
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab("appointments")}
                  className="text-xs text-[#2563EB]"
                >
                  Manage
                </Button>
              </CardHeader>
              <CardContent className="pt-4">
                {appointments.length === 0 ? (
                  <p className="text-sm text-[#64748B] py-8 text-center">
                    No appointments scheduled yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {appointments.slice(0, 4).map((appt) => (
                      <div
                        key={appt.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[#E5EAF1] p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#172B4D] truncate">
                            {appt.patientName}
                          </p>
                          <p className="text-xs text-[#64748B] truncate">
                            {appt.startTime
                              ? new Date(appt.startTime).toLocaleString([], {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })
                              : ""}{" "}
                            • {appt.reason || appt.appointmentType}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge status={appt.status} />
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => openPatientDetails(appt.patientId)}
                          >
                            Chart
                          </Button>
                        </div>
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
                    Latest laboratory results returned by pathology labs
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
                    No diagnostic reports returned yet.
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
                            {rep.patientName} — {rep.testName}
                          </p>
                          <p className="text-xs text-[#64748B] truncate">
                            {rep.labName} • {rep.interpretation}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs shrink-0"
                          onClick={() => setViewingReport(toPrintable(rep))}
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Review
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Patient Management Preview + Quick Actions */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <DataTable
                data={patients}
                columns={patientColumns}
                keyExtractor={(p) => p.id}
                loading={loading}
                error={error}
                onRetry={loadData}
                pageSize={5}
                searchPlaceholder="Search patients by name, FHIR ID, or complaint..."
                searchFilter={(p, q) =>
                  `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
                  p.fhirId.toLowerCase().includes(q) ||
                  (p.complaint || "").toLowerCase().includes(q)
                }
                emptyIcon={Users}
                emptyTitle="No registered patients"
                emptyDescription="Patients appear here automatically once registered in the Patient Portal."
              />
            </div>

            <Card className="border-[#E5EAF1] bg-white shadow-xs h-fit">
              <CardHeader className="border-b border-[#E5EAF1]">
                <CardTitle className="text-base text-[#12345B]">
                  Quick Clinical Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-2.5">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    setOrderStep(1);
                    setShowOrderModal(true);
                  }}
                >
                  <FlaskConical className="h-4 w-4 mr-2 text-[#2563EB]" />
                  Create Pathology ServiceRequest
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("diagnostic-reports")}
                >
                  <ClipboardCheck className="h-4 w-4 mr-2 text-[#16A36A]" />
                  Review Diagnostic Reports
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("appointments")}
                >
                  <Calendar className="h-4 w-4 mr-2 text-[#12345B]" />
                  Manage Appointments
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("prescriptions")}
                >
                  <Pill className="h-4 w-4 mr-2 text-[#E9A23B]" />
                  Medication Prescriptions
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* PATIENTS DIRECTORY OR SELECTED PATIENT RECORD */}
      {activeTab === "patients" &&
        (loadingPatientDetails ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-[#64748B]">
            <Loader2 className="h-6 w-6 animate-spin text-[#2563EB]" />
            Loading longitudinal FHIR patient record...
          </div>
        ) : selectedPatientRecords ? (
          <PatientDetailsView
            records={selectedPatientRecords}
            onBack={() => setSelectedPatientRecords(null)}
            title="Patient Clinical Record & Medical History"
          />
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#12345B]">
                Registered Patients
              </h2>
              <p className="text-xs text-[#64748B]">
                Click Records to inspect full medical history, ServiceRequests,
                Observations, and DiagnosticReports.
              </p>
            </div>
            <DataTable
              data={patients}
              columns={patientColumns}
              keyExtractor={(p) => p.id}
              loading={loading}
              error={error}
              onRetry={loadData}
              onRowClick={(p) => openPatientDetails(p.id)}
              searchPlaceholder="Search by patient name, MRN, or complaint..."
              searchFilter={(p, q) =>
                `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
                p.fhirId.toLowerCase().includes(q) ||
                (p.complaint || "").toLowerCase().includes(q)
              }
              emptyIcon={Users}
              emptyTitle="No patients registered"
            />
          </div>
        ))}

      {/* SERVICE REQUESTS */}
      {activeTab === "service-requests" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#12345B]">
                Pathology Service Requests
              </h2>
              <p className="text-xs text-[#64748B]">
                Track every test order dispatched to partner laboratories.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => {
                setOrderStep(1);
                setShowOrderModal(true);
              }}
              className="bg-[#12345B] hover:bg-[#0E2947] text-white"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              New Test Order
            </Button>
          </div>

          <DataTable
            data={serviceRequests}
            keyExtractor={(sr) => sr.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            searchPlaceholder="Search by patient, test, or lab..."
            searchFilter={(sr, q) =>
              sr.patientName.toLowerCase().includes(q) ||
              sr.tests.join(" ").toLowerCase().includes(q) ||
              (sr.labName || "").toLowerCase().includes(q) ||
              sr.status.toLowerCase().includes(q)
            }
            emptyIcon={FileText}
            emptyTitle="No pathology service requests"
            emptyDescription="Create a new ServiceRequest to dispatch a pathology panel to a laboratory."
            columns={[
              {
                key: "fhirId",
                header: "FHIR ID",
                render: (sr) => (
                  <span className="font-mono text-xs text-[#12345B]">
                    {sr.fhirId}
                  </span>
                ),
              },
              {
                key: "patientName",
                header: "Patient",
                sortable: true,
                sortValue: (sr) => sr.patientName,
                render: (sr) => (
                  <button
                    type="button"
                    onClick={() => openPatientDetails(sr.patientId)}
                    className="font-semibold text-[#2563EB] hover:underline text-left"
                  >
                    {sr.patientName}
                  </button>
                ),
              },
              {
                key: "tests",
                header: "Ordered Tests",
                render: (sr) => (
                  <span className="text-sm text-[#172B4D]">
                    {sr.tests.join(", ")}
                  </span>
                ),
              },
              {
                key: "labName",
                header: "Assigned Lab",
                render: (sr) => (
                  <span className="text-sm text-[#64748B]">
                    {sr.labName || "Unassigned"}
                  </span>
                ),
              },
              {
                key: "priority",
                header: "Priority",
                render: (sr) => (
                  <StatusBadge status={sr.priority || "routine"} />
                ),
              },
              {
                key: "status",
                header: "Status",
                sortable: true,
                sortValue: (sr) => sr.status,
                render: (sr) => <StatusBadge status={sr.status} />,
              },
            ]}
          />
        </div>
      )}

      {/* DIAGNOSTIC REPORTS */}
      {activeTab === "diagnostic-reports" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#12345B]">
              Completed Diagnostic Reports
            </h2>
            <p className="text-xs text-[#64748B]">
              Review laboratory findings, issue medication prescriptions, or
              schedule patient follow-ups.
            </p>
          </div>
          <DataTable
            data={reports}
            keyExtractor={(r) => r.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            searchPlaceholder="Search reports by patient, test, or interpretation..."
            searchFilter={(r, q) =>
              r.patientName.toLowerCase().includes(q) ||
              r.testName.toLowerCase().includes(q) ||
              r.interpretation.toLowerCase().includes(q)
            }
            emptyIcon={ClipboardCheck}
            emptyTitle="No diagnostic reports available"
            emptyDescription="Completed reports uploaded by laboratories will appear here."
            columns={[
              {
                key: "patientName",
                header: "Patient",
                sortable: true,
                sortValue: (r) => r.patientName,
                render: (r) => (
                  <div>
                    <p className="font-semibold text-[#172B4D]">
                      {r.patientName}
                    </p>
                    <p className="text-xs font-mono text-[#64748B]">
                      {r.fhirId}
                    </p>
                  </div>
                ),
              },
              {
                key: "testName",
                header: "Panel",
                render: (r) => (
                  <span className="text-sm text-[#172B4D]">{r.testName}</span>
                ),
              },
              {
                key: "labName",
                header: "Laboratory",
                render: (r) => (
                  <span className="text-xs text-[#64748B]">{r.labName}</span>
                ),
              },
              {
                key: "interpretation",
                header: "Interpretation",
                render: (r) => <StatusBadge status={r.interpretation} label={r.interpretation} />,
              },
              {
                key: "actions",
                header: "Clinical Follow-up",
                render: (r) => (
                  <div className="flex flex-wrap items-center gap-1.5">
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
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={() => {
                        setRxPatient({
                          patientId: r.patientId,
                          patientName: r.patientName,
                          reportId: r.id,
                          testName: r.testName,
                        });
                        setShowRxModal(true);
                      }}
                    >
                      <Pill className="h-3.5 w-3.5 mr-1 text-[#2563EB]" />
                      Prescribe
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={() => {
                        setFollowUpTarget({
                          patientId: r.patientId,
                          patientName: r.patientName,
                        });
                        setShowFollowUpModal(true);
                      }}
                    >
                      <Calendar className="h-3.5 w-3.5 mr-1 text-[#16A36A]" />
                      Follow-up
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* PRESCRIPTIONS */}
      {activeTab === "prescriptions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#12345B]">
                Medication Prescriptions (FHIR MedicationRequest)
              </h2>
              <p className="text-xs text-[#64748B]">
                Issued medication orders linked to patient diagnostic reports.
              </p>
            </div>
            {patients.length > 0 && (
              <Button
                size="sm"
                onClick={() => {
                  setRxPatient({
                    patientId: patients[0].id,
                    patientName: `${patients[0].firstName} ${patients[0].lastName}`,
                  });
                  setShowRxModal(true);
                }}
                className="bg-[#12345B] hover:bg-[#0E2947] text-white"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                Issue Prescription
              </Button>
            )}
          </div>

          <DataTable
            data={prescriptions}
            keyExtractor={(m) => m.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            emptyIcon={Pill}
            emptyTitle="No medication prescriptions issued"
            emptyDescription="Issue prescriptions directly from a completed DiagnosticReport or click Issue Prescription."
            searchPlaceholder="Search prescriptions by patient or medicine..."
            searchFilter={(m, q) =>
              m.patientName.toLowerCase().includes(q) ||
              m.medicines.some((item) => item.name.toLowerCase().includes(q))
            }
            columns={[
              {
                key: "patientName",
                header: "Patient",
                render: (m) => (
                  <div>
                    <p className="font-semibold text-[#172B4D]">
                      {m.patientName}
                    </p>
                    <p className="text-xs font-mono text-[#64748B]">
                      {m.fhirId}
                    </p>
                  </div>
                ),
              },
              {
                key: "medicines",
                header: "Medications",
                render: (m) => (
                  <div className="space-y-1">
                    {m.medicines.map((item, idx) => (
                      <p key={idx} className="text-xs text-[#172B4D]">
                        <strong>{item.name}</strong> {item.dosage} •{" "}
                        {item.frequency} ({item.duration})
                      </p>
                    ))}
                  </div>
                ),
              },
              {
                key: "testName",
                header: "Linked Report",
                render: (m) => (
                  <span className="text-xs text-[#64748B]">
                    {m.testName || "Clinical Consultation"}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (m) => <StatusBadge status={m.status} />,
              },
              {
                key: "createdAt",
                header: "Date",
                render: (m) => (
                  <span className="text-xs text-[#64748B]">
                    {m.createdAt
                      ? new Date(m.createdAt).toLocaleDateString()
                      : "-"}
                  </span>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* APPOINTMENTS */}
      {activeTab === "appointments" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#12345B]">
                Appointments Schedule
              </h2>
              <p className="text-xs text-[#64748B]">
                Confirm, complete, or manage patient consultation requests.
              </p>
            </div>
            {patients.length > 0 && (
              <Button
                size="sm"
                onClick={() => {
                  setFollowUpTarget({
                    patientId: patients[0].id,
                    patientName: `${patients[0].firstName} ${patients[0].lastName}`,
                  });
                  setShowFollowUpModal(true);
                }}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                Schedule Follow-up
              </Button>
            )}
          </div>

          <DataTable
            data={appointments}
            keyExtractor={(a) => a.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            emptyIcon={Calendar}
            emptyTitle="No appointments scheduled"
            emptyDescription="Patient-requested consultations and doctor-scheduled follow-ups appear here."
            searchPlaceholder="Search by patient or reason..."
            searchFilter={(a, q) =>
              a.patientName.toLowerCase().includes(q) ||
              (a.reason || "").toLowerCase().includes(q)
            }
            columns={[
              {
                key: "patientName",
                header: "Patient",
                render: (a) => (
                  <button
                    type="button"
                    onClick={() => openPatientDetails(a.patientId)}
                    className="font-semibold text-[#2563EB] hover:underline text-left"
                  >
                    {a.patientName}
                  </button>
                ),
              },
              {
                key: "startTime",
                header: "Date & Time",
                sortable: true,
                sortValue: (a) => a.startTime,
                render: (a) => (
                  <span className="text-xs text-[#172B4D]">
                    {a.startTime
                      ? new Date(a.startTime).toLocaleString([], {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "-"}
                  </span>
                ),
              },
              {
                key: "reason",
                header: "Reason",
                render: (a) => (
                  <span className="text-xs text-[#64748B]">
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
                header: "Actions",
                render: (a) => (
                  <div className="flex items-center gap-1.5">
                    {a.status === "booked" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-[#16A36A]"
                        onClick={() =>
                          handleAppointmentDecision(a.id, "confirmed")
                        }
                      >
                        Confirm
                      </Button>
                    )}
                    {a.status !== "fulfilled" && a.status !== "cancelled" && (
                      <Button
                        size="sm"
                        className="h-7 text-xs bg-[#12345B] text-white"
                        onClick={() =>
                          handleAppointmentDecision(a.id, "fulfilled")
                        }
                      >
                        Complete
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* PROFILE */}
      {activeTab === "profile" && (
        <Card className="border-[#E5EAF1] bg-white shadow-xs max-w-2xl">
          <CardHeader className="border-b border-[#E5EAF1]">
            <CardTitle className="text-lg text-[#12345B] flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-[#16A36A]" />
              Clinician Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-4 text-sm">
            <div className="flex items-center gap-4">
              <PatientAvatar name={user.name} size="lg" tone="teal" />
              <div>
                <p className="text-lg font-bold text-[#172B4D]">{user.name}</p>
                <p className="text-xs font-mono text-[#64748B]">
                  Practitioner/{user.fhirId}
                </p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5EAF1]">
              <div>
                <p className="text-xs text-[#64748B]">Email</p>
                <p className="font-medium text-[#172B4D]">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Username</p>
                <p className="font-mono font-medium text-[#172B4D]">
                  {user.username}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* SETTINGS */}
      {activeTab === "settings" && (
        <Card className="border-[#E5EAF1] bg-white shadow-xs max-w-xl">
          <CardHeader className="border-b border-[#E5EAF1]">
            <CardTitle className="text-lg text-[#12345B]">
              Security Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="doc-cur-pwd">Current Password</Label>
                <Input
                  id="doc-cur-pwd"
                  type="password"
                  value={pwdForm.currentPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, currentPassword: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="doc-new-pwd">New Password</Label>
                <Input
                  id="doc-new-pwd"
                  type="password"
                  value={pwdForm.newPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, newPassword: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="doc-conf-pwd">Confirm Password</Label>
                <Input
                  id="doc-conf-pwd"
                  type="password"
                  value={pwdForm.confirmPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, confirmPassword: e.target.value })
                  }
                />
              </div>
              <Button
                type="submit"
                disabled={changingPwd}
                className="bg-[#12345B] hover:bg-[#0E2947] text-white"
              >
                {changingPwd && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Order Pathology Tests Modal */}
      <Dialog open={showOrderModal} onOpenChange={setShowOrderModal}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto border-[#E5EAF1] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#12345B]">
              {orderStep === 1
                ? "Create Pathology ServiceRequest"
                : "Select Target Pathology Laboratory"}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B]">
              {orderStep === 1
                ? "Select patient, diagnostic panels, priority, and clinical reasoning."
                : "Choose an accredited laboratory to process this FHIR ServiceRequest."}
            </DialogDescription>
          </DialogHeader>

          {orderStep === 1 ? (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="sr-patient">Patient *</Label>
                  <Select
                    value={orderForm.patientId}
                    onValueChange={(value) =>
                      setOrderForm({ ...orderForm, patientId: value })
                    }
                  >
                    <SelectTrigger id="sr-patient">
                      <SelectValue placeholder="Select patient" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.firstName} {p.lastName} ({p.fhirId})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sr-priority">Priority</Label>
                  <Select
                    value={orderForm.priority}
                    onValueChange={(value) =>
                      setOrderForm({ ...orderForm, priority: value })
                    }
                  >
                    <SelectTrigger id="sr-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="routine">Routine</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                      <SelectItem value="stat">STAT</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Pathology Panels *</Label>
                <div className="grid sm:grid-cols-2 gap-2.5 rounded-lg border border-[#E5EAF1] bg-[#F5F8FC] p-3.5 max-h-56 overflow-y-auto">
                  {AVAILABLE_PATHOLOGY_TESTS.map((test) => (
                    <div key={test} className="flex items-center space-x-2">
                      <Checkbox
                        id={`ord-${test}`}
                        checked={orderForm.tests.includes(test)}
                        onCheckedChange={(checked) => {
                          setOrderForm((prev) => ({
                            ...prev,
                            tests: checked
                              ? [...prev.tests, test]
                              : prev.tests.filter((t) => t !== test),
                          }));
                        }}
                      />
                      <Label
                        htmlFor={`ord-${test}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {test}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sr-reason">Clinical Reasoning *</Label>
                <Textarea
                  id="sr-reason"
                  rows={3}
                  value={orderForm.clinicalReasoning}
                  onChange={(e) =>
                    setOrderForm({
                      ...orderForm,
                      clinicalReasoning: e.target.value,
                    })
                  }
                  placeholder="Document clinical indication for these diagnostic tests..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setShowOrderModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (
                      !orderForm.patientId ||
                      orderForm.tests.length === 0 ||
                      !orderForm.clinicalReasoning.trim()
                    ) {
                      toast.error(
                        "Select a patient, at least one test, and clinical reasoning."
                      );
                      return;
                    }
                    setOrderStep(2);
                  }}
                  className="bg-[#12345B] hover:bg-[#0E2947] text-white"
                >
                  Next: Choose Laboratory
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <MapIntegration
                showLabSelection={true}
                onLabSelect={(lab) =>
                  setOrderForm((prev) => ({ ...prev, selectedLab: lab }))
                }
              />
              <div className="flex items-center justify-between pt-2 border-t border-[#E5EAF1]">
                <Button variant="outline" onClick={() => setOrderStep(1)}>
                  Back
                </Button>
                <Button
                  disabled={orderSubmitting || !orderForm.selectedLab}
                  onClick={handleSubmitOrder}
                  className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                >
                  {orderSubmitting && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  Send Order to{" "}
                  {orderForm.selectedLab?.name || "Selected Laboratory"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Prescribe Medication Modal */}
      <Dialog open={showRxModal} onOpenChange={setShowRxModal}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto border-[#E5EAF1] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#12345B]">
              Prescribe Medication — {rxPatient?.patientName}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B]">
              Creates a FHIR R4 MedicationRequest accessible in the Patient
              Portal.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {patients.length > 0 && (
              <div className="space-y-1.5">
                <Label>Patient</Label>
                <Select
                  value={rxPatient?.patientId || ""}
                  onValueChange={(val) => {
                    const p = patients.find((x) => x.id === val);
                    if (p) {
                      setRxPatient({
                        patientId: p.id,
                        patientName: `${p.firstName} ${p.lastName}`,
                      });
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {patients.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.firstName} {p.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="rounded-lg border border-[#E5EAF1] bg-[#F5F8FC] p-4 space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Medicine *</Label>
                  <Select
                    value={rxDraft.name}
                    onValueChange={(v) => setRxDraft({ ...rxDraft, name: v })}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Select medication" />
                    </SelectTrigger>
                    <SelectContent>
                      {COMMON_MEDICINES.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Dosage *</Label>
                  <Input
                    value={rxDraft.dosage}
                    onChange={(e) =>
                      setRxDraft({ ...rxDraft, dosage: e.target.value })
                    }
                    placeholder="500 mg"
                    className="bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Frequency</Label>
                  <Select
                    value={rxDraft.frequency}
                    onValueChange={(v) =>
                      setRxDraft({ ...rxDraft, frequency: v })
                    }
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Once daily">Once daily</SelectItem>
                      <SelectItem value="Twice daily">Twice daily</SelectItem>
                      <SelectItem value="Three times daily">
                        Three times daily
                      </SelectItem>
                      <SelectItem value="As needed">As needed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Duration</Label>
                  <Select
                    value={rxDraft.duration}
                    onValueChange={(v) =>
                      setRxDraft({ ...rxDraft, duration: v })
                    }
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5 days">5 days</SelectItem>
                      <SelectItem value="7 days">7 days</SelectItem>
                      <SelectItem value="14 days">14 days</SelectItem>
                      <SelectItem value="30 days">30 days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Input
                value={rxDraft.instructions || ""}
                onChange={(e) =>
                  setRxDraft({ ...rxDraft, instructions: e.target.value })
                }
                placeholder="Instructions (e.g., take after meals)"
                className="bg-white"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleAddMedicineToDraft}
              >
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                Add to Prescription
              </Button>
            </div>

            {rxMedicines.length > 0 && (
              <div className="space-y-2">
                {rxMedicines.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg border border-[#E5EAF1] px-3 py-2 text-sm"
                  >
                    <span>
                      <strong>{item.name}</strong> · {item.dosage} ·{" "}
                      {item.frequency} ({item.duration})
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setRxMedicines((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#DC4C4C]" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <Textarea
              rows={2}
              value={rxNotes}
              onChange={(e) => setRxNotes(e.target.value)}
              placeholder="Optional clinical notes..."
            />

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowRxModal(false)}>
                Cancel
              </Button>
              <Button
                disabled={rxSubmitting || rxMedicines.length === 0}
                onClick={handleSubmitPrescription}
                className="bg-[#12345B] hover:bg-[#0E2947] text-white"
              >
                {rxSubmitting && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Issue Prescription
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Follow-up Modal */}
      <Dialog open={showFollowUpModal} onOpenChange={setShowFollowUpModal}>
        <DialogContent className="sm:max-w-md border-[#E5EAF1] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#12345B]">
              Schedule Follow-up — {followUpTarget?.patientName}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateFollowUp} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date *</Label>
                <Input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={followUpForm.date}
                  onChange={(e) =>
                    setFollowUpForm({ ...followUpForm, date: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Time *</Label>
                <Input
                  type="time"
                  value={followUpForm.time}
                  onChange={(e) =>
                    setFollowUpForm({ ...followUpForm, time: e.target.value })
                  }
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Clinical Reason *</Label>
              <Textarea
                rows={2}
                value={followUpForm.reason}
                onChange={(e) =>
                  setFollowUpForm({ ...followUpForm, reason: e.target.value })
                }
                placeholder="Discuss diagnostic report findings..."
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowFollowUpModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={followUpSubmitting}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
              >
                {followUpSubmitting && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Schedule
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
    </AppShell>
  );
}
