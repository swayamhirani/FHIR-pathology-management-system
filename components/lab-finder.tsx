"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { MapIntegration } from "@/components/map-integration";
import { BrandLogo } from "@/components/shared/brand-logo";

interface LabFinderProps {
  onBack: () => void;
}

export function LabFinder({ onBack }: LabFinderProps) {
  return (
    <div className="min-h-screen bg-[#F5F8FC] flex flex-col">
      <header className="bg-white border-b border-[#E5EAF1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back
            </Button>
            <div className="h-5 w-px bg-[#E5EAF1]" />
            <BrandLogo variant="light" size="sm" showSubtitle={false} />
          </div>
          <span className="text-xs font-medium text-[#64748B]">
            Pathology Lab Directory
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#12345B]">
            Pathology Laboratories Near You
          </h1>
          <p className="text-sm text-[#64748B]">
            Browse accredited diagnostic centers sorted by distance.
          </p>
        </div>
        <MapIntegration showLabSelection={false} />
      </main>
    </div>
  );
}
