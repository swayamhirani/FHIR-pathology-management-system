"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  TestTube2,
  Activity,
  ClipboardCheck,
  Users,
  Settings,
  LogOut,
  CheckCircle2,
  Clock,
  FlaskConical,
  X,
  Upload,
  Eye,
  Plus,
  RefreshCw,
  Loader2,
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
import { PatientAvatar } from "@/components/shared/patient-avatar";
import { PatientDetailsView } from "@/components/shared/patient-details-view";
import {
  ReportViewerModal,
  PrintableReportData,
} from "@/components/shared/report-viewer-modal";
import type { AuthUser } from "@/lib/contexts/auth-context";
import {
  getServiceRequests,
  updateServiceRequestStatus,
  ServiceRequest,
} from "@/lib/api/service-requests";
import {
  getDiagnosticReports,
  uploadTestResults,
  DiagnosticReport,
} from "@/lib/api/diagnostic-reports";
import {
  getSpecimens,
  createSpecimen,
  updateSpecimenStatus,
  getObservations,
  createObservation,
  SpecimenRecord,
  ObservationRecord,
} from "@/lib/api/lims";
import {
  getPatients,
  getPatientRecords,
  PatientRecord,
  LongitudinalPatientRecords,
} from "@/lib/api/patients";
import { apiClient } from "@/lib/api/client";

interface LabDashboardProps {
  user: AuthUser;
  onLogout: () => void;
}

export function LabDashboard({ user, onLogout }: LabDashboardProps) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [specimens, setSpecimens] = useState<SpecimenRecord[]>([]);
  const [observations, setObservations] = useState<ObservationRecord[]>([]);
  const [reports, setReports] = useState<DiagnosticReport[]>([]);
  const [patients, setPatients] = useState<PatientRecord[]>([]);

  const [selectedPatientRecords, setSelectedPatientRecords] =
    useState<LongitudinalPatientRecords | null>(null);
  const [viewingReport, setViewingReport] =
    useState<PrintableReportData | null>(null);

  // Specimen accession modal
  const [showSpecimenModal, setShowSpecimenModal] = useState(false);
  const [specimenSubmitting, setSpecimenSubmitting] = useState(false);
  const [specimenForm, setSpecimenForm] = useState({
    patientId: "",
    serviceRequestId: "",
    typeDisplay: "Venous Blood (EDTA)",
    typeCode: "119297000",
    collectionSite: "Left Antecubital Vein",
    notes: "",
  });

  // Observation modal
  const [showObsModal, setShowObsModal] = useState(false);
  const [obsSubmitting, setObsSubmitting] = useState(false);
  const [obsForm, setObsForm] = useState({
    patientId: "",
    serviceRequestId: "",
    testCode: "718-7",
    testName: "Hemoglobin",
    value: "",
    unit: "g/dL",
    referenceLow: "12.0",
    referenceHigh: "16.0",
    interpretation: "N",
    interpretationDisplay: "Normal",
  });

  // DiagnosticReport upload modal
  const [showReportModal, setShowReportModal] = useState(false);
  const [activeRequestForReport, setActiveRequestForReport] =
    useState<ServiceRequest | null>(null);
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportForm, setReportForm] = useState({
    results: "",
    interpretation: "Normal - Within reference range",
    additionalNotes: "",
  });

  // Settings password change
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [changingPwd, setChangingPwd] = useState(false);

  const labScopeId = user.organizationId || user.fhirId;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [srList, specList, obsList, repList, patList] = await Promise.all([
        getServiceRequests({ labId: labScopeId }),
        getSpecimens({ labId: labScopeId }),
        getObservations(),
        getDiagnosticReports({ labId: labScopeId }),
        getPatients(),
      ]);
      setRequests(srList);
      setSpecimens(specList);
      setObservations(obsList);
      setReports(repList);
      setPatients(patList);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load laboratory LIMS data."
      );
    } finally {
      setLoading(false);
    }
  }, [labScopeId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRequestStatus = async (req: ServiceRequest, status: string) => {
    try {
      await updateServiceRequestStatus(req.id, status);
      toast.success(`Order ${req.fhirId} marked as ${status}.`);
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update request status."
      );
    }
  };

  const openSpecimenModalForRequest = (req?: ServiceRequest) => {
    setSpecimenForm({
      patientId: req?.patientId || patients[0]?.id || "",
      serviceRequestId: req?.id || "",
      typeDisplay: "Venous Blood (EDTA)",
      typeCode: "119297000",
      collectionSite: "Antecubital Vein",
      notes: "",
    });
    setShowSpecimenModal(true);
  };

  const handleCreateSpecimen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!specimenForm.patientId || !specimenForm.typeDisplay.trim()) {
      toast.error("Select a patient and specimen type.");
      return;
    }
    setSpecimenSubmitting(true);
    try {
      await createSpecimen({
        patientId: specimenForm.patientId,
        serviceRequestId: specimenForm.serviceRequestId || undefined,
        labId: labScopeId,
        typeCode: specimenForm.typeCode,
        typeDisplay: specimenForm.typeDisplay.trim(),
        collectionSite: specimenForm.collectionSite.trim() || undefined,
        notes: specimenForm.notes.trim() || undefined,
      });
      toast.success("Specimen accessioned as FHIR Specimen resource.");
      setShowSpecimenModal(false);
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to register specimen."
      );
    } finally {
      setSpecimenSubmitting(false);
    }
  };

  const handleSpecimenStatus = async (specId: string, status: string) => {
    try {
      await updateSpecimenStatus(specId, status);
      toast.success(`Specimen status updated to ${status}.`);
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update specimen."
      );
    }
  };

  const openObsModalForRequest = (req?: ServiceRequest) => {
    setObsForm({
      patientId: req?.patientId || patients[0]?.id || "",
      serviceRequestId: req?.id || "",
      testCode: "718-7",
      testName: req?.tests[0] || "Hemoglobin",
      value: "",
      unit: "g/dL",
      referenceLow: "12.0",
      referenceHigh: "16.0",
      interpretation: "N",
      interpretationDisplay: "Normal",
    });
    setShowObsModal(true);
  };

  const handleCreateObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obsForm.patientId || !obsForm.testName.trim() || !obsForm.value.trim()) {
      toast.error("Provide patient, analyte name, and measured value.");
      return;
    }
    setObsSubmitting(true);
    try {
      const numericVal = Number(obsForm.value);
      const isNumeric = !Number.isNaN(numericVal) && obsForm.value.trim() !== "";
      await createObservation({
        patientId: obsForm.patientId,
        labId: labScopeId,
        serviceRequestId: obsForm.serviceRequestId || undefined,
        testCode: obsForm.testCode || "33747-0",
        testName: obsForm.testName.trim(),
        valueQuantity: isNumeric
          ? { value: numericVal, unit: obsForm.unit, code: obsForm.unit }
          : undefined,
        valueString: !isNumeric ? obsForm.value.trim() : undefined,
        interpretation: obsForm.interpretation,
        interpretationDisplay: obsForm.interpretationDisplay,
        referenceLow: obsForm.referenceLow
          ? Number(obsForm.referenceLow)
          : undefined,
        referenceHigh: obsForm.referenceHigh
          ? Number(obsForm.referenceHigh)
          : undefined,
        unit: obsForm.unit,
      });
      toast.success("FHIR Observation recorded.");
      setShowObsModal(false);
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to record observation."
      );
    } finally {
      setObsSubmitting(false);
    }
  };

  const openReportModal = (req: ServiceRequest) => {
    const linkedObs = observations.filter((o) => o.serviceRequestId === req.id);
    const defaultSummary =
      linkedObs.length > 0
        ? linkedObs
            .map((o) =>
              o.valueQuantity
                ? `${o.testName}: ${o.valueQuantity.value} ${o.valueQuantity.unit || ""} (${o.interpretationDisplay || o.interpretation})`
                : `${o.testName}: ${o.valueString || ""}`
            )
            .join("\n")
        : "";

    setActiveRequestForReport(req);
    setReportForm({
      results: defaultSummary,
      interpretation: "Normal - Within reference range",
      additionalNotes: "",
    });
    setShowReportModal(true);
  };

  const handlePublishReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRequestForReport || !reportForm.results.trim()) {
      toast.error("Enter laboratory findings before publishing.");
      return;
    }
    setReportSubmitting(true);
    try {
      const linkedObsIds = observations
        .filter((o) => o.serviceRequestId === activeRequestForReport.id)
        .map((o) => o.id);

      const created = await uploadTestResults({
        requestId: activeRequestForReport.id,
        patientId: activeRequestForReport.patientId,
        labId: labScopeId,
        testName: activeRequestForReport.tests.join(", "),
        results: reportForm.results.trim(),
        interpretation: reportForm.interpretation,
        additionalNotes: reportForm.additionalNotes.trim() || undefined,
        observationIds: linkedObsIds,
      });

      toast.success(
        created.emailSent
          ? "DiagnosticReport published and email notification delivered."
          : "DiagnosticReport published to patient & doctor portals (SMTP email not configured)."
      );
      setShowReportModal(false);
      setActiveRequestForReport(null);
      await loadData();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to publish report."
      );
    } finally {
      setReportSubmitting(false);
    }
  };

  const openPatientDetails = async (patientId: string) => {
    try {
      const data = await getPatientRecords(patientId);
      setSelectedPatientRecords(data);
      setActiveTab("patients");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Unable to load patient details."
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

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const inProgressCount = requests.filter(
    (r) => r.status === "accepted" || r.status === "in-progress"
  ).length;
  const completedCount = requests.filter((r) => r.status === "completed").length;

  const navItems: NavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    {
      id: "requests",
      label: "Test Requests",
      icon: ClipboardList,
      badge: pendingCount + inProgressCount,
    },
    {
      id: "specimens",
      label: "Specimens",
      icon: TestTube2,
      badge: specimens.length,
    },
    {
      id: "observations",
      label: "Observations",
      icon: Activity,
      badge: observations.length,
    },
    {
      id: "reports",
      label: "Diagnostic Reports",
      icon: ClipboardCheck,
      badge: reports.length,
    },
    { id: "patients", label: "Patients", icon: Users },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "logout", label: "Logout", icon: LogOut },
  ];

  const toPrintable = (r: DiagnosticReport): PrintableReportData => ({
    id: r.id,
    fhirId: r.fhirId,
    testName: r.testName,
    patientName: r.patientName,
    patientFhirId: r.patientFhirId,
    labName: r.labName || user.name,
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

  const requestColumns: ColumnDef<ServiceRequest>[] = [
    {
      key: "fhirId",
      header: "Order ID",
      sortable: true,
      sortValue: (r) => r.fhirId,
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold text-[#12345B]">
            {r.fhirId}
          </p>
          <p className="text-[11px] text-[#64748B]">
            {r.requestDate
              ? new Date(r.requestDate).toLocaleDateString()
              : ""}
          </p>
        </div>
      ),
    },
    {
      key: "patientName",
      header: "Patient",
      sortable: true,
      sortValue: (r) => r.patientName,
      render: (r) => (
        <button
          type="button"
          onClick={() => openPatientDetails(r.patientId)}
          className="font-semibold text-[#2563EB] hover:underline text-left"
        >
          {r.patientName}
        </button>
      ),
    },
    {
      key: "tests",
      header: "Requested Panels",
      render: (r) => (
        <div>
          <p className="text-sm font-medium text-[#172B4D]">
            {r.tests.join(", ")}
          </p>
          <p className="text-xs text-[#64748B]">
            {r.doctorName || "Physician"}
          </p>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (r) => <StatusBadge status={r.priority || "routine"} />,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "actions",
      header: "LIMS Workflow",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {r.status === "pending" && (
            <>
              <Button
                size="sm"
                className="h-7 text-xs bg-[#16A36A] hover:bg-[#15803D] text-white"
                onClick={() => handleRequestStatus(r, "accepted")}
              >
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs text-[#DC4C4C] hover:bg-red-50"
                onClick={() => handleRequestStatus(r, "rejected")}
              >
                <X className="h-3.5 w-3.5 mr-1" />
                Reject
              </Button>
            </>
          )}
          {r.status === "accepted" && (
            <>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => openSpecimenModalForRequest(r)}
              >
                <TestTube2 className="h-3.5 w-3.5 mr-1 text-[#2563EB]" />
                Log Specimen
              </Button>
              <Button
                size="sm"
                className="h-7 text-xs bg-[#12345B] text-white"
                onClick={() => handleRequestStatus(r, "in-progress")}
              >
                <FlaskConical className="h-3.5 w-3.5 mr-1" />
                Start Processing
              </Button>
            </>
          )}
          {r.status === "in-progress" && (
            <>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => openObsModalForRequest(r)}
              >
                <Plus className="h-3.5 w-3.5 mr-1 text-[#2563EB]" />
                Add Observation
              </Button>
              <Button
                size="sm"
                className="h-7 text-xs bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                onClick={() => openReportModal(r)}
              >
                <Upload className="h-3.5 w-3.5 mr-1" />
                Publish Report
              </Button>
            </>
          )}
          {r.status === "completed" && (
            <span className="text-xs font-medium text-[#16A36A]">
              Report Issued
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <AppShell
      roleLabel="Laboratory LIMS"
      roleAccent="lab"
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
            Refresh Queue
          </Button>
          <Button
            size="sm"
            onClick={() => openObsModalForRequest()}
            className="bg-[#12345B] hover:bg-[#0E2947] text-white"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Record Observation
          </Button>
        </div>
      }
    >
      {/* DASHBOARD */}
      {activeTab === "dashboard" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Total Test Requests"
              value={requests.length}
              subtitle="Assigned FHIR ServiceRequests"
              icon={ClipboardList}
              tone="navy"
            />
            <StatCard
              title="Pending Acceptance"
              value={pendingCount}
              subtitle="Awaiting triage"
              icon={Clock}
              tone="warning"
            />
            <StatCard
              title="Tests In Progress"
              value={inProgressCount}
              subtitle={`${specimens.length} specimens logged`}
              icon={FlaskConical}
              tone="blue"
            />
            <StatCard
              title="Completed Tests"
              value={completedCount}
              subtitle={`${reports.length} DiagnosticReports`}
              icon={CheckCircle2}
              tone="success"
            />
          </div>

          {/* Incoming Queue & Sample Processing Overview */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#12345B]">
                  Active Laboratory Worklist
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab("requests")}
                  className="text-xs text-[#2563EB]"
                >
                  Open full queue
                </Button>
              </div>
              <DataTable
                data={requests}
                columns={requestColumns}
                keyExtractor={(r) => r.id}
                loading={loading}
                error={error}
                onRetry={loadData}
                pageSize={5}
                searchPlaceholder="Search orders by patient, test, or FHIR ID..."
                searchFilter={(r, q) =>
                  r.patientName.toLowerCase().includes(q) ||
                  r.fhirId.toLowerCase().includes(q) ||
                  r.tests.join(" ").toLowerCase().includes(q)
                }
                emptyIcon={FlaskConical}
                emptyTitle="No incoming test requests"
                emptyDescription="Physician-ordered ServiceRequests routed to your lab will appear here."
              />
            </div>

            <Card className="border-[#E5EAF1] bg-white shadow-xs h-fit">
              <CardHeader className="border-b border-[#E5EAF1]">
                <CardTitle className="text-base text-[#12345B]">
                  Sample Processing Overview
                </CardTitle>
                <CardDescription className="text-xs text-[#64748B]">
                  Recent FHIR Specimens &amp; Observations
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#64748B]">Accessioned Specimens</span>
                    <span className="font-semibold text-[#172B4D]">
                      {specimens.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#64748B]">Recorded Observations</span>
                    <span className="font-semibold text-[#172B4D]">
                      {observations.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#64748B]">Published Reports</span>
                    <span className="font-semibold text-[#16A36A]">
                      {reports.length}
                    </span>
                  </div>
                </div>

                <div className="border-t border-[#E5EAF1] pt-3 space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => openSpecimenModalForRequest()}
                  >
                    <TestTube2 className="h-4 w-4 mr-2 text-[#2563EB]" />
                    Accession New Specimen
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => openObsModalForRequest()}
                  >
                    <Activity className="h-4 w-4 mr-2 text-[#16A36A]" />
                    Record Lab Observation
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TEST REQUESTS */}
      {activeTab === "requests" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#12345B]">
              Pathology Test Requests
            </h2>
            <p className="text-xs text-[#64748B]">
              Accept orders, log specimens, record structured observations, and
              publish DiagnosticReports.
            </p>
          </div>
          <DataTable
            data={requests}
            columns={requestColumns}
            keyExtractor={(r) => r.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            searchPlaceholder="Search by patient, test panel, or status..."
            searchFilter={(r, q) =>
              r.patientName.toLowerCase().includes(q) ||
              r.fhirId.toLowerCase().includes(q) ||
              r.tests.join(" ").toLowerCase().includes(q) ||
              r.status.toLowerCase().includes(q)
            }
            emptyIcon={ClipboardList}
            emptyTitle="No test requests assigned"
          />
        </div>
      )}

      {/* SPECIMENS */}
      {activeTab === "specimens" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#12345B]">
                Specimen Tracking (FHIR Specimen)
              </h2>
              <p className="text-xs text-[#64748B]">
                Manage accession numbers, specimen types, and sample status.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => openSpecimenModalForRequest()}
              className="bg-[#12345B] hover:bg-[#0E2947] text-white"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Log Specimen
            </Button>
          </div>

          <DataTable
            data={specimens}
            keyExtractor={(s) => s.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            emptyIcon={TestTube2}
            emptyTitle="No specimens logged"
            emptyDescription="Accession a biological sample when an order is accepted."
            searchPlaceholder="Search by accession #, patient, or type..."
            searchFilter={(s, q) =>
              (s.accessionNumber || "").toLowerCase().includes(q) ||
              (s.patientName || "").toLowerCase().includes(q) ||
              (s.typeDisplay || "").toLowerCase().includes(q)
            }
            columns={[
              {
                key: "accession",
                header: "Accession / FHIR ID",
                render: (s) => (
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#12345B]">
                      {s.accessionNumber || s.fhirId}
                    </p>
                    <p className="text-[11px] font-mono text-[#64748B]">
                      {s.fhirId}
                    </p>
                  </div>
                ),
              },
              {
                key: "patient",
                header: "Patient",
                render: (s) => (
                  <span className="font-medium text-[#172B4D]">
                    {s.patientName || s.patientId}
                  </span>
                ),
              },
              {
                key: "type",
                header: "Specimen Type",
                render: (s) => (
                  <span className="text-sm text-[#172B4D]">
                    {s.typeDisplay || "Blood specimen"}
                  </span>
                ),
              },
              {
                key: "collected",
                header: "Collected",
                render: (s) => (
                  <span className="text-xs text-[#64748B]">
                    {s.collectedDateTime
                      ? new Date(s.collectedDateTime).toLocaleString()
                      : "-"}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (s) => <StatusBadge status={s.status} />,
              },
              {
                key: "actions",
                header: "Update",
                render: (s) => (
                  <div className="flex gap-1.5">
                    {s.status !== "unavailable" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() =>
                          handleSpecimenStatus(s.id, "unsatisfactory")
                        }
                      >
                        Flag Unsatisfactory
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* OBSERVATIONS */}
      {activeTab === "observations" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#12345B]">
                Laboratory Observations (FHIR Observation)
              </h2>
              <p className="text-xs text-[#64748B]">
                LOINC-coded analyte values and reference interpretations.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => openObsModalForRequest()}
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Record Observation
            </Button>
          </div>

          <DataTable
            data={observations}
            keyExtractor={(o) => o.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            emptyIcon={Activity}
            emptyTitle="No observations recorded"
            emptyDescription="Record quantitative or qualitative analyte measurements for in-progress tests."
            searchPlaceholder="Search by analyte name or LOINC code..."
            searchFilter={(o, q) =>
              o.testName.toLowerCase().includes(q) ||
              (o.testCode || "").toLowerCase().includes(q)
            }
            columns={[
              {
                key: "fhirId",
                header: "FHIR ID",
                render: (o) => (
                  <span className="font-mono text-xs text-[#12345B]">
                    {o.fhirId}
                  </span>
                ),
              },
              {
                key: "testName",
                header: "Analyte / LOINC",
                render: (o) => (
                  <div>
                    <p className="font-medium text-[#172B4D]">{o.testName}</p>
                    <p className="text-[11px] font-mono text-[#64748B]">
                      LOINC: {o.testCode || "33747-0"}
                    </p>
                  </div>
                ),
              },
              {
                key: "value",
                header: "Measured Value",
                render: (o) => (
                  <span className="font-mono text-sm font-semibold text-[#172B4D]">
                    {o.valueQuantity
                      ? `${o.valueQuantity.value} ${o.valueQuantity.unit || ""}`
                      : o.valueString || "-"}
                  </span>
                ),
              },
              {
                key: "interpretation",
                header: "Flag",
                render: (o) => (
                  <StatusBadge
                    status={o.interpretation || "N"}
                    label={o.interpretationDisplay || "Normal"}
                  />
                ),
              },
              {
                key: "effectiveDateTime",
                header: "Recorded",
                render: (o) => (
                  <span className="text-xs text-[#64748B]">
                    {o.effectiveDateTime
                      ? new Date(o.effectiveDateTime).toLocaleString()
                      : "-"}
                  </span>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* DIAGNOSTIC REPORTS */}
      {activeTab === "reports" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#12345B]">
              Diagnostic Reports Management
            </h2>
            <p className="text-xs text-[#64748B]">
              Published FHIR DiagnosticReports transmitted to clinicians and
              patients.
            </p>
          </div>
          <DataTable
            data={reports}
            keyExtractor={(r) => r.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            emptyIcon={ClipboardCheck}
            emptyTitle="No diagnostic reports published"
            searchPlaceholder="Search reports by patient or test..."
            searchFilter={(r, q) =>
              r.patientName.toLowerCase().includes(q) ||
              r.testName.toLowerCase().includes(q) ||
              r.fhirId.toLowerCase().includes(q)
            }
            columns={[
              {
                key: "fhirId",
                header: "Report ID",
                render: (r) => (
                  <span className="font-mono text-xs text-[#12345B]">
                    {r.fhirId}
                  </span>
                ),
              },
              {
                key: "patientName",
                header: "Patient",
                render: (r) => (
                  <span className="font-semibold text-[#172B4D]">
                    {r.patientName}
                  </span>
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
                key: "interpretation",
                header: "Interpretation",
                render: (r) => (
                  <StatusBadge
                    status={r.interpretation}
                    label={r.interpretation}
                  />
                ),
              },
              {
                key: "actions",
                header: "View",
                render: (r) => (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => setViewingReport(toPrintable(r))}
                  >
                    <Eye className="h-3.5 w-3.5 mr-1" />
                    Inspect
                  </Button>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* PATIENTS */}
      {activeTab === "patients" &&
        (selectedPatientRecords ? (
          <PatientDetailsView
            records={selectedPatientRecords}
            onBack={() => setSelectedPatientRecords(null)}
            title="Laboratory Patient Summary"
          />
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#12345B]">
                Patient Directory
              </h2>
              <p className="text-xs text-[#64748B]">
                Verify patient identification and ordered diagnostic history.
              </p>
            </div>
            <DataTable
              data={patients}
              keyExtractor={(p) => p.id}
              loading={loading}
              error={error}
              onRetry={loadData}
              onRowClick={(p) => openPatientDetails(p.id)}
              searchPlaceholder="Search patients by name or FHIR ID..."
              searchFilter={(p, q) =>
                `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
                p.fhirId.toLowerCase().includes(q)
              }
              emptyIcon={Users}
              emptyTitle="No patients found"
              columns={[
                {
                  key: "name",
                  header: "Patient",
                  render: (p) => (
                    <div className="flex items-center gap-3">
                      <PatientAvatar
                        name={`${p.firstName} ${p.lastName}`}
                        size="sm"
                      />
                      <div>
                        <p className="font-semibold text-[#172B4D]">
                          {p.firstName} {p.lastName}
                        </p>
                        <p className="text-xs font-mono text-[#64748B]">
                          {p.mrn || p.fhirId}
                        </p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: "gender",
                  header: "Gender",
                  render: (p) => (
                    <span className="capitalize text-xs text-[#64748B]">
                      {p.gender || "unknown"}
                    </span>
                  ),
                },
                {
                  key: "actions",
                  header: "Record",
                  render: (p) => (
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
                      View Record
                    </Button>
                  ),
                },
              ]}
            />
          </div>
        ))}

      {/* SETTINGS */}
      {activeTab === "settings" && (
        <Card className="border-[#E5EAF1] bg-white shadow-xs max-w-xl">
          <CardHeader className="border-b border-[#E5EAF1]">
            <CardTitle className="text-lg text-[#12345B]">
              Laboratory Account Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Current Password</Label>
                <Input
                  type="password"
                  value={pwdForm.currentPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, currentPassword: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>New Password</Label>
                <Input
                  type="password"
                  value={pwdForm.newPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, newPassword: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Confirm Password</Label>
                <Input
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

      {/* Specimen Modal */}
      <Dialog open={showSpecimenModal} onOpenChange={setShowSpecimenModal}>
        <DialogContent className="sm:max-w-lg border-[#E5EAF1] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#12345B]">
              Log Specimen Collection (FHIR Specimen)
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B]">
              Generates an accession number and persists a FHIR R4 Specimen.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSpecimen} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Patient *</Label>
              <Select
                value={specimenForm.patientId}
                onValueChange={(v) =>
                  setSpecimenForm({ ...specimenForm, patientId: v })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select patient" />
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
            <div className="space-y-1.5">
              <Label>Linked ServiceRequest (optional)</Label>
              <Select
                value={specimenForm.serviceRequestId}
                onValueChange={(v) =>
                  setSpecimenForm({ ...specimenForm, serviceRequestId: v })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select order" />
                </SelectTrigger>
                <SelectContent>
                  {requests.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.fhirId} — {r.patientName} ({r.tests.join(", ")})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Specimen Type *</Label>
                <Select
                  value={specimenForm.typeDisplay}
                  onValueChange={(v) =>
                    setSpecimenForm({ ...specimenForm, typeDisplay: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Venous Blood (EDTA)">
                      Venous Blood (EDTA)
                    </SelectItem>
                    <SelectItem value="Serum Separator Tube">
                      Serum Separator Tube
                    </SelectItem>
                    <SelectItem value="Urine Midstream">
                      Urine Midstream
                    </SelectItem>
                    <SelectItem value="Tissue Biopsy">Tissue Biopsy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Collection Site</Label>
                <Input
                  value={specimenForm.collectionSite}
                  onChange={(e) =>
                    setSpecimenForm({
                      ...specimenForm,
                      collectionSite: e.target.value,
                    })
                  }
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowSpecimenModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={specimenSubmitting}
                className="bg-[#12345B] hover:bg-[#0E2947] text-white"
              >
                {specimenSubmitting && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Accession Specimen
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Observation Modal */}
      <Dialog open={showObsModal} onOpenChange={setShowObsModal}>
        <DialogContent className="sm:max-w-lg border-[#E5EAF1] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#12345B]">
              Record Laboratory Observation (FHIR Observation)
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateObservation} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Patient *</Label>
                <Select
                  value={obsForm.patientId}
                  onValueChange={(v) =>
                    setObsForm({ ...obsForm, patientId: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select patient" />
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
              <div className="space-y-1.5">
                <Label>ServiceRequest</Label>
                <Select
                  value={obsForm.serviceRequestId}
                  onValueChange={(v) =>
                    setObsForm({ ...obsForm, serviceRequestId: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Optional order" />
                  </SelectTrigger>
                  <SelectContent>
                    {requests.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.fhirId} — {r.patientName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Analyte / Test Name *</Label>
                <Input
                  value={obsForm.testName}
                  onChange={(e) =>
                    setObsForm({ ...obsForm, testName: e.target.value })
                  }
                  placeholder="Hemoglobin"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>LOINC Code</Label>
                <Input
                  value={obsForm.testCode}
                  onChange={(e) =>
                    setObsForm({ ...obsForm, testCode: e.target.value })
                  }
                  placeholder="718-7"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Measured Value *</Label>
                <Input
                  value={obsForm.value}
                  onChange={(e) =>
                    setObsForm({ ...obsForm, value: e.target.value })
                  }
                  placeholder="13.8"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Unit</Label>
                <Input
                  value={obsForm.unit}
                  onChange={(e) =>
                    setObsForm({ ...obsForm, unit: e.target.value })
                  }
                  placeholder="g/dL"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Flag</Label>
                <Select
                  value={obsForm.interpretation}
                  onValueChange={(v) => {
                    const map: Record<string, string> = {
                      N: "Normal",
                      H: "High",
                      L: "Low",
                      A: "Abnormal",
                    };
                    setObsForm({
                      ...obsForm,
                      interpretation: v,
                      interpretationDisplay: map[v] || "Normal",
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="N">Normal (N)</SelectItem>
                    <SelectItem value="H">High (H)</SelectItem>
                    <SelectItem value="L">Low (L)</SelectItem>
                    <SelectItem value="A">Abnormal (A)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowObsModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={obsSubmitting}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
              >
                {obsSubmitting && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Save Observation
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Publish DiagnosticReport Modal */}
      <Dialog open={showReportModal} onOpenChange={setShowReportModal}>
        <DialogContent className="sm:max-w-xl border-[#E5EAF1] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#12345B]">
              Publish DiagnosticReport — {activeRequestForReport?.patientName}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B]">
              Panels: {activeRequestForReport?.tests.join(", ")} (
              {activeRequestForReport?.fhirId})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePublishReport} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Laboratory Results &amp; Findings *</Label>
              <Textarea
                rows={5}
                value={reportForm.results}
                onChange={(e) =>
                  setReportForm({ ...reportForm, results: e.target.value })
                }
                placeholder="Enter quantitative test results and reference ranges..."
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Clinical Interpretation *</Label>
              <Select
                value={reportForm.interpretation}
                onValueChange={(v) =>
                  setReportForm({ ...reportForm, interpretation: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Normal - Within reference range">
                    Normal - Within reference range
                  </SelectItem>
                  <SelectItem value="Borderline - Monitor closely">
                    Borderline - Monitor closely
                  </SelectItem>
                  <SelectItem value="Abnormal - Outside reference range">
                    Abnormal - Outside reference range
                  </SelectItem>
                  <SelectItem value="Critical - Requires immediate attention">
                    Critical - Requires immediate attention
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Additional Laboratory Notes</Label>
              <Textarea
                rows={2}
                value={reportForm.additionalNotes}
                onChange={(e) =>
                  setReportForm({
                    ...reportForm,
                    additionalNotes: e.target.value,
                  })
                }
                placeholder="Methodology or follow-up remarks..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowReportModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={reportSubmitting}
                className="bg-[#16A36A] hover:bg-[#15803D] text-white"
              >
                {reportSubmitting && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Publish DiagnosticReport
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
