"use client";

import React, { useState } from "react";
import { Menu, X, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/shared/brand-logo";
import { PatientAvatar } from "@/components/shared/patient-avatar";
import { cn } from "@/lib/utils";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
}

interface AppShellProps {
  roleLabel: string;
  roleAccent?: "patient" | "doctor" | "lab";
  userName: string;
  userEmail?: string;
  fhirId?: string;
  navItems: NavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  onLogout: () => void;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

const ROLE_BADGE_CLASS: Record<"patient" | "doctor" | "lab", string> = {
  patient: "bg-blue-50 text-[#2563EB] border-blue-200",
  doctor: "bg-emerald-50 text-[#16A36A] border-emerald-200",
  lab: "bg-slate-100 text-[#12345B] border-slate-300",
};

export function AppShell({
  roleLabel,
  roleAccent = "patient",
  userName,
  userEmail,
  fhirId,
  navItems,
  activeTab,
  onTabChange,
  onLogout,
  headerActions,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelectTab = (id: string) => {
    if (id === "logout") {
      onLogout();
      return;
    }
    onTabChange(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E5EAF1]">
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#E5EAF1]">
        <BrandLogo variant="light" size="sm" />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-md p-1.5 text-[#64748B] hover:bg-slate-100"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-[#E5EAF1]">
        <div className="flex items-center gap-3">
          <PatientAvatar
            name={userName}
            size="md"
            tone={roleAccent === "doctor" ? "teal" : roleAccent === "lab" ? "navy" : "blue"}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#172B4D]">
              {userName}
            </p>
            {userEmail && (
              <p className="truncate text-xs text-[#64748B]">{userEmail}</p>
            )}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium",
              ROLE_BADGE_CLASS[roleAccent]
            )}
          >
            {roleLabel}
          </span>
          {fhirId && (
            <span
              className="truncate font-mono text-[11px] text-[#64748B]"
              title={fhirId}
            >
              {fhirId}
            </span>
          )}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Dashboard navigation">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#12345B] text-white shadow-xs"
                  : "text-[#475569] hover:bg-[#F5F8FC] hover:text-[#12345B]"
              )}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-blue-200" : "text-[#64748B]"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && Number(item.badge) > 0 && (
                <span
                  className={cn(
                    "ml-2 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
                    isActive
                      ? "bg-[#2563EB] text-white"
                      : "bg-blue-50 text-[#2563EB]"
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#E5EAF1] p-3 space-y-2">
        <div className="flex items-center gap-2 rounded-lg bg-[#F5F8FC] px-3 py-2 text-[11px] text-[#64748B]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#16A36A] shrink-0" />
          <span>HL7 FHIR R4 Connected</span>
        </div>
        <Button
          variant="ghost"
          onClick={onLogout}
          className="w-full justify-start text-[#64748B] hover:bg-red-50 hover:text-[#DC4C4C]"
        >
          <LogOut className="h-4 w-4 mr-2.5" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F8FC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#12345B]/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-[#E5EAF1] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-md p-2 text-[#172B4D] hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                {roleLabel}
              </p>
              <h1 className="truncate text-base sm:text-lg font-semibold text-[#172B4D]">
                {navItems.find((n) => n.id === activeTab)?.label || "Dashboard"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerActions}
            <Button
              variant="outline"
              size="sm"
              onClick={onLogout}
              className="hidden sm:inline-flex border-[#E5EAF1] text-[#172B4D] hover:bg-red-50 hover:text-[#DC4C4C] hover:border-red-200"
            >
              <LogOut className="h-4 w-4 mr-1.5" />
              Logout
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
