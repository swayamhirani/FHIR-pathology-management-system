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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Mail, Key, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/brand-logo";
import { requestPasswordReset, confirmPasswordReset } from "@/lib/api/auth";

interface PasswordResetProps {
  onBack: () => void;
}

export function PasswordReset({ onBack }: PasswordResetProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devNotice, setDevNotice] = useState<string | null>(null);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await requestPasswordReset(email.trim());
      if (res.emailSent) {
        toast.success("Reset token sent to your email address.");
      } else {
        toast.info(res.message);
      }
      if (res.devToken) {
        setDevNotice(
          `SMTP is not configured on this server. Development reset token: ${res.devToken}`
        );
      }
      setStep(2);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to initiate password reset.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!resetToken.trim() || !newPassword || !confirmPassword) {
      setError("Please fill in the reset token and new password fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    try {
      await confirmPasswordReset({
        email: email.trim(),
        token: resetToken.trim(),
        newPassword,
      });
      toast.success("Password updated successfully.");
      setStep(3);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to reset password.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-[#E5EAF1] bg-white shadow-xs">
        <CardHeader className="border-b border-[#E5EAF1] space-y-3">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back
            </Button>
            <BrandLogo variant="light" size="sm" showSubtitle={false} />
          </div>
          <div>
            <CardTitle className="text-xl text-[#12345B]">
              Reset Password
            </CardTitle>
            <CardDescription className="text-[#64748B]">
              {step === 1 && "Enter your account email to request a reset token."}
              {step === 2 && "Enter the reset token and choose a new password."}
              {step === 3 && "Your account password has been updated."}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="pt-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#DC4C4C]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="reset-email">Email Address</Label>
                <Input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  disabled={loading}
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-[#12345B] hover:bg-[#0E2947] text-white"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4 mr-2" />
                )}
                Request Reset Token
              </Button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleConfirmReset} className="space-y-4">
              {devNotice && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  {devNotice}
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="reset-token">Reset Token</Label>
                <Input
                  id="reset-token"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Enter reset token"
                  disabled={loading}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  disabled={loading}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  disabled={loading}
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-[#12345B] hover:bg-[#0E2947] text-white"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Key className="h-4 w-4 mr-2" />
                )}
                Reset Password
              </Button>
            </form>
          )}

          {step === 3 && (
            <div className="text-center space-y-4 py-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#16A36A]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm text-[#172B4D]">
                You can now return to the portal and sign in with your new
                password.
              </p>
              <Button
                onClick={onBack}
                className="w-full bg-[#12345B] hover:bg-[#0E2947] text-white"
              >
                Return to Home
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
