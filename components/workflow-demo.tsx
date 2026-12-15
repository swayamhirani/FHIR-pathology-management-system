"use client";

import React, { useState } from "react";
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
  ArrowLeft,
  ArrowRight,
  User,
  Calendar,
  Stethoscope,
  FlaskConical,
  FileCheck2,
  ClipboardCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

interface WorkflowDemoProps {
  onBack: () => void;
}

const WORKFLOW_STAGES = [
  {
    id: 1,
    title: "Patient Registration & FHIR Patient",
    actor: "Patient Portal",
    resource: "FHIR Patient",
    icon: User,
    summary:
      "Patient registers personal details, chief complaint, symptoms, and medical history. Backend validates and persists a FHIR R4 Patient resource.",
  },
  {
    id: 2,
    title: "Appointment Scheduling",
    actor: "Patient Portal -> Doctor",
    resource: "FHIR Appointment",
    icon: Calendar,
    summary:
      "Patient books a consultation or lab visit slot. The appointment appears immediately in the assigned physician's schedule.",
  },
  {
    id: 3,
    title: "Clinical Assessment & Test Order",
    actor: "Doctor Interface",
    resource: "FHIR ServiceRequest",
    icon: Stethoscope,
    summary:
      "Physician reviews patient complaint and medical record, then issues a pathology ServiceRequest routed to an accredited laboratory.",
  },
  {
    id: 4,
    title: "Specimen Accessioning & Processing",
    actor: "Laboratory LIMS",
    resource: "FHIR Specimen",
    icon: FlaskConical,
    summary:
      "Laboratory accepts the order, logs specimen collection metadata, transitions status to in-progress, and records analyte observations.",
  },
  {
    id: 5,
    title: "Observations & DiagnosticReport",
    actor: "Laboratory LIMS",
    resource: "FHIR Observation + DiagnosticReport",
    icon: ClipboardCheck,
    summary:
      "Structured LOINC Observations and clinical interpretation are published into a finalized FHIR DiagnosticReport linked to the ServiceRequest.",
  },
  {
    id: 6,
    title: "Physician Review & Patient Access",
    actor: "Doctor & Patient Portals",
    resource: "FHIR DiagnosticReport",
    icon: FileCheck2,
    summary:
      "Both clinician and patient view the verified report in real time; the clinician can schedule follow-ups or prescribe medications.",
  },
];

export function WorkflowDemo({ onBack }: WorkflowDemoProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const activeStage =
    WORKFLOW_STAGES.find((s) => s.id === currentStep) || WORKFLOW_STAGES[0];
  const StageIcon = activeStage.icon;

  return (
    <div className="min-h-screen bg-[#F5F8FC] flex flex-col">
      <header className="bg-white border-b border-[#E5EAF1]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back to Home
            </Button>
            <div className="h-5 w-px bg-[#E5EAF1]" />
            <BrandLogo variant="light" size="sm" showSubtitle={false} />
          </div>
          <Badge variant="outline" className="border-blue-200 bg-blue-50 text-[#2563EB]">
            HL7 FHIR R4 Architecture
          </Badge>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#12345B]">
            End-to-End Clinical Pathology Workflow
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#64748B]">
            Explore how clinical data moves between Patient, Doctor, and
            Laboratory portals using standardized HL7 FHIR R4 resources.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {WORKFLOW_STAGES.map((stage) => {
            const Icon = stage.icon;
            const active = stage.id === currentStep;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setCurrentStep(stage.id)}
                className={`rounded-xl border p-3 text-left transition-all ${
                  active
                    ? "border-[#12345B] bg-[#12345B] text-white shadow-xs"
                    : "border-[#E5EAF1] bg-white text-[#172B4D] hover:border-blue-300"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-blue-200" : "text-[#2563EB]"
                    }`}
                  />
                  <span
                    className={`text-[11px] font-mono ${
                      active ? "text-blue-200" : "text-[#64748B]"
                    }`}
                  >
                    0{stage.id}
                  </span>
                </div>
                <p className="text-xs font-semibold leading-snug line-clamp-2">
                  {stage.title}
                </p>
              </button>
            );
          })}
        </div>

        <Card className="border-[#E5EAF1] bg-white shadow-xs">
          <CardHeader className="border-b border-[#E5EAF1]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#12345B] text-white">
                  <StageIcon className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-lg text-[#12345B]">
                    {activeStage.title}
                  </CardTitle>
                  <CardDescription className="text-[#64748B]">
                    {activeStage.actor}
                  </CardDescription>
                </div>
              </div>
              <Badge
                variant="outline"
                className="font-mono text-xs border-blue-200 bg-blue-50 text-[#2563EB]"
              >
                {activeStage.resource}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <p className="text-sm sm:text-base text-[#172B4D] leading-relaxed">
              {activeStage.summary}
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-[#E5EAF1]">
              <Button
                variant="outline"
                onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
                disabled={currentStep === 1}
              >
                Previous Stage
              </Button>
              <Button
                onClick={() =>
                  setCurrentStep((s) =>
                    Math.min(WORKFLOW_STAGES.length, s + 1)
                  )
                }
                disabled={currentStep === WORKFLOW_STAGES.length}
                className="bg-[#12345B] hover:bg-[#0E2947] text-white"
              >
                Next Stage
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
