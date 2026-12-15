"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Lock, AlertCircle, User, Stethoscope, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { loginUser } from "@/lib/api/auth";
import type { AuthUser, PortalRole } from "@/lib/contexts/auth-context";
import { BrandLogo } from "@/components/shared/brand-logo";

interface LoginModalProps {
  role: PortalRole;
  onClose: () => void;
  onLoginSuccess: (userData: AuthUser & { role: string }, token: string) => void;
  onForgotPassword?: () => void;
}

const ROLE_META: Record<
  PortalRole,
  {
    title: string;
    subtitle: string;
    Icon: React.ComponentType<{ className?: string }>;
    sampleAccounts?: Array<{ label: string; username: string; password: string }>;
  }
> = {
  patient: {
    title: "Patient Portal Sign In",
    subtitle: "Access your appointments, lab orders, and diagnostic reports.",
    Icon: User,
  },
  doctor: {
    title: "Clinician Sign In",
    subtitle: "Sign in to review patient records, appointments, and test orders.",
    Icon: Stethoscope,
    sampleAccounts: [
      { label: "Dr. Sarah Johnson", username: "dr.johnson", password: "doc123" },
      { label: "Dr. Michael Chen", username: "dr.chen", password: "doc123" },
    ],
  },
  lab: {
    title: "Laboratory LIMS Sign In",
    subtitle: "Access incoming service requests, specimens, and report publishing.",
    Icon: FlaskConical,
    sampleAccounts: [
      { label: "City Diagnostics Center", username: "citylab", password: "lab123" },
      { label: "HealthLab Express", username: "healthlab", password: "lab123" },
    ],
  },
};

export function LoginModal({
  role,
  onClose,
  onLoginSuccess,
  onForgotPassword,
}: LoginModalProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = ROLE_META[role];
  const RoleIcon = meta.Icon;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError("Please enter both username (or email) and password.");
      return;
    }

    setLoading(true);
    try {
      const backendRole = role === "lab" ? "lab_tech" : role;
      const res = await loginUser({
        username: username.trim(),
        password,
        role: backendRole,
      });
      toast.success(`Welcome back, ${res.user.name}`);
      onLoginSuccess(res.user, res.access_token);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Authentication failed.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md border-[#E5EAF1] bg-white p-0 overflow-hidden">
        <div className="bg-[#F8FAFC] border-b border-[#E5EAF1] px-6 py-4 flex items-center justify-between">
          <BrandLogo variant="light" size="sm" showSubtitle={false} />
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
            <RoleIcon className="h-4 w-4" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <DialogHeader className="text-left space-y-1">
            <DialogTitle className="text-xl font-semibold text-[#12345B]">
              {meta.title}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#64748B]">
              {meta.subtitle}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#DC4C4C]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {meta.sampleAccounts && (
            <div className="rounded-lg border border-[#E5EAF1] bg-[#F5F8FC] p-3 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Seeded Demo Accounts (Quick Fill)
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {meta.sampleAccounts.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => {
                      setUsername(acc.username);
                      setPassword(acc.password);
                      setError(null);
                    }}
                    className="flex items-center justify-between rounded-md border border-[#E5EAF1] bg-white px-2.5 py-1.5 text-left text-xs hover:border-[#2563EB] transition-colors"
                  >
                    <span className="font-medium text-[#172B4D]">
                      {acc.label}
                    </span>
                    <span className="font-mono text-[#64748B]">
                      {acc.username}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-username" className="text-sm font-medium text-[#172B4D]">
                Username or Email
              </Label>
              <Input
                id="login-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={
                  role === "patient"
                    ? "Enter your username or email"
                    : "Enter staff username"
                }
                autoComplete="username"
                disabled={loading}
                className="h-10 border-[#D8E1EC]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password" className="text-sm font-medium text-[#172B4D]">
                  Password
                </Label>
                {onForgotPassword && (
                  <button
                    type="button"
                    onClick={onForgotPassword}
                    className="text-xs font-medium text-[#2563EB] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                disabled={loading}
                className="h-10 border-[#D8E1EC]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 h-10 bg-[#12345B] hover:bg-[#0E2947] text-white"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 mr-2" />
                  Sign In
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="h-10 border-[#E5EAF1]"
            >
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
