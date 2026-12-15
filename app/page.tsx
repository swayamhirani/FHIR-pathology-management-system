"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  User,
  Stethoscope,
  FlaskConical,
  ShieldCheck,
  MapPin,
  Database,
  ArrowRight,
  FileCheck2,
  ClipboardList,
  Activity,
  CheckCircle2,
  Lock,
  Menu,
  X,
} from "lucide-react";
import { useAuth, PortalRole } from "@/lib/contexts/auth-context";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ClinicalImage } from "@/components/shared/clinical-image";
import { LoginModal } from "@/components/login-modal";
import { PatientRegistration } from "@/components/patient-registration";
import { PatientDashboard } from "@/components/patient-dashboard";
import { DoctorDashboard } from "@/components/doctor-dashboard";
import { LabDashboard } from "@/components/lab-dashboard";
import { PasswordReset } from "@/components/password-reset";
import { WorkflowDemo } from "@/components/workflow-demo";

export default function HomePage() {
  const { user, isLoading, login, logout } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [showWorkflowOverview, setShowWorkflowOverview] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<PortalRole>("patient");

  const handleOpenLogin = (role: PortalRole) => {
    setSelectedRole(role);
    setShowLogin(true);
  };

  const handleLoginSuccess = (
    userData: Parameters<typeof login>[0],
    token: string
  ) => {
    login(userData, token);
    setShowLogin(false);
  };

  const handleRegistrationSuccess = (
    userData: Parameters<typeof login>[0],
    token: string
  ) => {
    login(userData, token);
    setShowRegistration(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F5F8FC] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo variant="light" size="md" />
          <p className="text-sm text-[#64748B]">Loading clinical workspace...</p>
        </div>
      </div>
    );
  }

  if (showPasswordReset) {
    return <PasswordReset onBack={() => setShowPasswordReset(false)} />;
  }

  if (showRegistration) {
    return (
      <PatientRegistration
        onSuccess={handleRegistrationSuccess}
        onBack={() => setShowRegistration(false)}
      />
    );
  }

  if (showWorkflowOverview) {
    return <WorkflowDemo onBack={() => setShowWorkflowOverview(false)} />;
  }

  if (user) {
    switch (user.role) {
      case "patient":
        return <PatientDashboard user={user} onLogout={logout} />;
      case "doctor":
        return <DoctorDashboard user={user} onLogout={logout} />;
      case "lab":
        return <LabDashboard user={user} onLogout={logout} />;
    }
  }

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#172B4D] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-[#E5EAF1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <BrandLogo variant="light" size="md" />

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#64748B]">
            <button
              type="button"
              onClick={() => scrollToSection("portals")}
              className="hover:text-[#12345B] transition-colors"
            >
              Portals
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("features")}
              className="hover:text-[#12345B] transition-colors"
            >
              Platform Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("interoperability")}
              className="hover:text-[#12345B] transition-colors"
            >
              FHIR R4 Standard
            </button>
            <button
              type="button"
              onClick={() => setShowWorkflowOverview(true)}
              className="hover:text-[#12345B] transition-colors"
            >
              Clinical Workflow
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenLogin("patient")}
              className="border-[#E5EAF1] text-[#12345B] hover:bg-[#F5F8FC]"
            >
              Sign In
            </Button>
            <Button
              size="sm"
              onClick={() => setShowRegistration(true)}
              className="bg-[#12345B] hover:bg-[#0E2947] text-white"
            >
              Get Started
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden rounded-md p-2 text-[#172B4D] hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5EAF1] bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium text-[#172B4D]">
              <button
                type="button"
                onClick={() => scrollToSection("portals")}
                className="text-left py-1.5"
              >
                Portals
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("features")}
                className="text-left py-1.5"
              >
                Platform Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("interoperability")}
                className="text-left py-1.5"
              >
                FHIR R4 Standard
              </button>
            </div>
            <div className="flex gap-2 pt-2 border-t border-[#E5EAF1]">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleOpenLogin("patient");
                }}
              >
                Sign In
              </Button>
              <Button
                size="sm"
                className="flex-1 bg-[#12345B] text-white"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowRegistration(true);
                }}
              >
                Get Started
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-white border-b border-[#E5EAF1]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2563EB]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  HL7 FHIR R4 Compliant Pathology Platform
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#12345B] leading-[1.15]">
                  Modern Pathology Management. Connected Healthcare.
                </h1>

                <p className="text-base sm:text-lg text-[#64748B] leading-relaxed max-w-xl">
                  An integrated clinical diagnostics platform uniting patients,
                  attending physicians, and accredited pathology laboratories with
                  structured HL7 FHIR R4 records, specimen tracking, and
                  real-time diagnostic reporting.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button
                    size="lg"
                    onClick={() => setShowRegistration(true)}
                    className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white h-11 px-6 shadow-xs"
                  >
                    Get Started
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => scrollToSection("features")}
                    className="border-[#E5EAF1] text-[#12345B] hover:bg-[#F5F8FC] h-11 px-6"
                  >
                    Explore Platform
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#E5EAF1]">
                  <div>
                    <p className="text-sm font-semibold text-[#12345B]">
                      HL7 FHIR R4
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Validated JSONB Resources
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#12345B]">
                      3 Clinical Portals
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Patient, Doctor &amp; Lab LIMS
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#12345B]">
                      RBAC &amp; Audit
                    </p>
                    <p className="text-xs text-[#64748B]">
                      JWT Role Access Control
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative rounded-2xl border border-[#E5EAF1] bg-[#F5F8FC] p-2.5 shadow-sm">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
                    <ClinicalImage
                      src="/images/hero-pathology-lab.jpg"
                      alt="Modern clinical pathology laboratory with automated diagnostic analyzers"
                      fill
                      priority
                      className="object-cover"
                    />
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    <div className="flex items-center gap-2.5 rounded-lg bg-white border border-[#E5EAF1] px-3 py-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-50 text-[#2563EB]">
                        <Activity className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#172B4D] truncate">
                          End-to-End LIMS
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate">
                          Order to DiagnosticReport
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-lg bg-white border border-[#E5EAF1] px-3 py-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-50 text-[#16A36A]">
                        <Lock className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#172B4D] truncate">
                          FHIR R4 Schema
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate">
                          PostgreSQL + SQLAlchemy
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Role Portals */}
        <section id="portals" className="py-14 lg:py-18">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Role-Based Access
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#12345B]">
                Dedicated workspaces for every participant in care
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#64748B]">
                Select your role to sign in or register as a new patient. All
                three portals share live synchronized records through the FastAPI
                and PostgreSQL FHIR backend.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {/* Patient Portal Card */}
              <Card className="border-[#E5EAF1] bg-white shadow-xs hover:border-blue-300 transition-colors flex flex-col justify-between py-6">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                      <User className="h-5 w-5" />
                    </div>
                    <Badge
                      variant="outline"
                      className="border-blue-200 bg-blue-50 text-[#2563EB]"
                    >
                      Patient Portal
                    </Badge>
                  </div>
                  <CardTitle className="text-xl text-[#12345B]">
                    Patient Portal
                  </CardTitle>
                  <CardDescription className="text-[#64748B]">
                    Register health complaints, request appointments, track
                    prescribed lab orders, and access verified diagnostic
                    reports.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-xs text-[#64748B]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A36A] shrink-0" />
                      Book appointments &amp; locate nearby pathology labs
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A36A] shrink-0" />
                      Track real-time test status &amp; view reports
                    </li>
                  </ul>
                  <div className="flex flex-col gap-2 pt-2">
                    <Button
                      onClick={() => setShowRegistration(true)}
                      className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                    >
                      Register as New Patient
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleOpenLogin("patient")}
                      className="w-full border-[#E5EAF1] text-[#12345B] hover:bg-[#F5F8FC]"
                    >
                      Patient Login
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Doctor Interface Card */}
              <Card className="border-[#E5EAF1] bg-white shadow-xs hover:border-emerald-300 transition-colors flex flex-col justify-between py-6">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-[#16A36A]">
                      <Stethoscope className="h-5 w-5" />
                    </div>
                    <Badge
                      variant="outline"
                      className="border-emerald-200 bg-emerald-50 text-[#16A36A]"
                    >
                      Clinician Workspace
                    </Badge>
                  </div>
                  <CardTitle className="text-xl text-[#12345B]">
                    Doctor Interface
                  </CardTitle>
                  <CardDescription className="text-[#64748B]">
                    Review patient appointments and clinical history, order
                    pathology panels to partner labs, and evaluate diagnostic
                    reports.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-xs text-[#64748B]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A36A] shrink-0" />
                      Structured patient medical records &amp; FHIR views
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A36A] shrink-0" />
                      Create ServiceRequests &amp; prescribe medications
                    </li>
                  </ul>
                  <div className="pt-2">
                    <Button
                      onClick={() => handleOpenLogin("doctor")}
                      className="w-full bg-[#12345B] hover:bg-[#0E2947] text-white"
                    >
                      Sign In as Doctor
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Pathology Laboratory Card */}
              <Card className="border-[#E5EAF1] bg-white shadow-xs hover:border-slate-400 transition-colors flex flex-col justify-between py-6">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-[#12345B]">
                      <FlaskConical className="h-5 w-5" />
                    </div>
                    <Badge
                      variant="outline"
                      className="border-slate-300 bg-slate-100 text-[#12345B]"
                    >
                      Laboratory LIMS
                    </Badge>
                  </div>
                  <CardTitle className="text-xl text-[#12345B]">
                    Pathology Laboratory
                  </CardTitle>
                  <CardDescription className="text-[#64748B]">
                    Manage incoming physician test orders, log specimen
                    collection, record quantitative observations, and publish
                    DiagnosticReports.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-xs text-[#64748B]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A36A] shrink-0" />
                      Sample accessioning &amp; workflow status tracking
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A36A] shrink-0" />
                      LOINC-coded Observations &amp; DiagnosticReports
                    </li>
                  </ul>
                  <div className="pt-2">
                    <Button
                      onClick={() => handleOpenLogin("lab")}
                      className="w-full bg-[#12345B] hover:bg-[#0E2947] text-white"
                    >
                      Sign In as Laboratory
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Platform Features & Clinical Environment Showcase */}
        <section id="features" className="py-14 lg:py-18 bg-white border-y border-[#E5EAF1]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Platform Capabilities
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#12345B]">
                Built for clinical reliability and diagnostic precision
              </h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              <div className="rounded-xl border border-[#E5EAF1] bg-[#F5F8FC]/60 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#12345B] text-white mb-4">
                  <Database className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-[#172B4D]">
                  HL7 FHIR R4 Persistence
                </h3>
                <p className="mt-1.5 text-sm text-[#64748B]">
                  Every clinical record is validated via{" "}
                  <code className="font-mono text-xs text-[#12345B]">
                    fhir.resources
                  </code>{" "}
                  and persisted in PostgreSQL JSONB alongside indexed query
                  columns.
                </p>
              </div>

              <div className="rounded-xl border border-[#E5EAF1] bg-[#F5F8FC]/60 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2563EB] text-white mb-4">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-[#172B4D]">
                  Specimen-to-Report LIMS
                </h3>
                <p className="mt-1.5 text-sm text-[#64748B]">
                  Track orders from physician ServiceRequest through Specimen
                  collection, Observation entry, and finalized DiagnosticReport
                  sign-off.
                </p>
              </div>

              <div className="rounded-xl border border-[#E5EAF1] bg-[#F5F8FC]/60 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#16A36A] text-white mb-4">
                  <MapPin className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-[#172B4D]">
                  Geospatial Lab Discovery
                </h3>
                <p className="mt-1.5 text-sm text-[#64748B]">
                  Locate accredited pathology centers on an interactive map with
                  distance calculation, offered diagnostic panels, and
                  directions.
                </p>
              </div>

              <div className="rounded-xl border border-[#E5EAF1] bg-[#F5F8FC]/60 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E9A23B] text-white mb-4">
                  <FileCheck2 className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-[#172B4D]">
                  Role-Scoped Security
                </h3>
                <p className="mt-1.5 text-sm text-[#64748B]">
                  JWT bearer authentication and server-side RBAC isolate
                  patient, clinician, and laboratory operations with audit
                  trails.
                </p>
              </div>
            </div>

            {/* Two visual laboratory workflow cards */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-[#E5EAF1] bg-white overflow-hidden flex flex-col sm:flex-row">
                <div className="relative sm:w-48 h-44 sm:h-auto shrink-0 bg-slate-100">
                  <ClinicalImage
                    src="/images/sample-collection.jpg"
                    alt="Sterile color-coded blood collection vacutainer tubes in a clinical rack"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="p-5 flex flex-col justify-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                    Pre-Analytical Phase
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-[#12345B]">
                    Standardized Specimen Tracking
                  </h3>
                  <p className="mt-1.5 text-sm text-[#64748B]">
                    Each collected sample is linked to its patient and
                    ServiceRequest using FHIR Specimen identifiers, accession
                    timestamps, and processing status.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#E5EAF1] bg-white overflow-hidden flex flex-col sm:flex-row">
                <div className="relative sm:w-48 h-44 sm:h-auto shrink-0 bg-slate-100">
                  <ClinicalImage
                    src="/images/lab-equipment.jpg"
                    alt="Clinical microscope and automated hematology analyzer on a pathology lab bench"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="p-5 flex flex-col justify-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#16A36A]">
                    Analytical &amp; Reporting
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-[#12345B]">
                    Structured Observations &amp; Reports
                  </h3>
                  <p className="mt-1.5 text-sm text-[#64748B]">
                    Laboratories record quantitative values, reference
                    intervals, and clinical interpretations directly into
                    structured FHIR DiagnosticReports.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FHIR R4 Interoperability Section */}
        <section id="interoperability" className="py-14 lg:py-18">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 space-y-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                  Standards &amp; Interoperability
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#12345B]">
                  Native HL7 FHIR R4 Resource Architecture
                </h2>
                <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
                  Instead of proprietary schemas that lock clinical data in
                  silos, our FastAPI backend constructs, validates, and serves
                  standard FHIR R4 resources directly over REST endpoints.
                </p>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  {[
                    { name: "Patient", desc: "Demographics & MRN" },
                    { name: "Appointment", desc: "Consultation & Lab visits" },
                    { name: "ServiceRequest", desc: "Pathology test orders" },
                    { name: "Specimen", desc: "Sample collection metadata" },
                    { name: "Observation", desc: "LOINC analyte values" },
                    { name: "DiagnosticReport", desc: "Verified clinical summary" },
                  ].map((res) => (
                    <div
                      key={res.name}
                      className="rounded-lg border border-[#E5EAF1] bg-white px-3.5 py-2.5"
                    >
                      <p className="text-xs font-mono font-semibold text-[#12345B]">
                        {res.name}
                      </p>
                      <p className="text-[11px] text-[#64748B]">{res.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-[#E5EAF1] bg-white p-4 shadow-xs">
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl">
                    <ClinicalImage
                      src="/images/fhir-interoperability.svg"
                      alt="HL7 FHIR R4 clinical data exchange pipeline connecting Patient, Clinician, and Pathology Lab"
                      fill
                      className="object-contain"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#12345B] text-white border-t border-[#1E3A63]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-3">
              <BrandLogo variant="dark" size="sm" />
              <p className="text-xs text-blue-200 leading-relaxed">
                HL7 FHIR R4 compliant pathology information system built with
                Next.js, FastAPI, SQLAlchemy, and PostgreSQL.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-200 mb-3">
                Clinical Portals
              </h4>
              <ul className="space-y-2 text-sm text-blue-100">
                <li>
                  <button
                    type="button"
                    onClick={() => handleOpenLogin("patient")}
                    className="hover:text-white transition-colors"
                  >
                    Patient Sign In
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setShowRegistration(true)}
                    className="hover:text-white transition-colors"
                  >
                    Patient Registration
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleOpenLogin("doctor")}
                    className="hover:text-white transition-colors"
                  >
                    Doctor Interface
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleOpenLogin("lab")}
                    className="hover:text-white transition-colors"
                  >
                    Pathology Lab LIMS
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-200 mb-3">
                Standards &amp; Architecture
              </h4>
              <ul className="space-y-2 text-sm text-blue-100">
                <li>HL7 FHIR R4 (v4.0.1)</li>
                <li>LOINC &amp; SNOMED CT Coding</li>
                <li>JWT Role-Based Access Control</li>
                <li>PostgreSQL JSONB Persistence</li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-200 mb-3">
                Account Support
              </h4>
              <p className="text-xs text-blue-200 mb-3">
                Need to recover access to your patient or clinical account?
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPasswordReset(true)}
                className="border-blue-400/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                Reset Password
              </Button>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-blue-200">
            <p>
              © {new Date().getFullYear()} FHIR Pathology Information System.
              All clinical data handled under RBAC.
            </p>
            <p className="font-mono">FHIR R4 API · /fhir/*</p>
          </div>
        </div>
      </footer>

      {showLogin && (
        <LoginModal
          role={selectedRole}
          onClose={() => setShowLogin(false)}
          onLoginSuccess={handleLoginSuccess}
          onForgotPassword={() => {
            setShowLogin(false);
            setShowPasswordReset(true);
          }}
        />
      )}
    </div>
  );
}
