"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Mail, Key, CheckCircle } from "lucide-react"
import { toast } from "sonner"

interface PasswordResetProps {
  onBack: () => void
}

export function PasswordReset({ onBack }: PasswordResetProps) {
  const [step, setStep] = useState(1) // 1: Email, 2: Token, 3: New Password
  const [email, setEmail] = useState("")
  const [resetToken, setResetToken] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [generatedToken, setGeneratedToken] = useState("")

  const handleSendResetEmail = () => {
    if (!email.trim()) {
      toast.error("Please enter your email address")
      return
    }

    // Check if email exists in any user database
    const patients = JSON.parse(localStorage.getItem("patients") || "[]")
    const patient = patients.find((p: any) => p.email === email)

    if (patient) {
      // Generate reset token
      const token = Math.random().toString(36).substr(2, 8).toUpperCase()
      setGeneratedToken(token)

      // Store reset token with expiry
      const resetData = {
        email,
        token,
        userId: patient.id,
        userType: "patient",
        expiry: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
      }

      const existingResets = JSON.parse(localStorage.getItem("passwordResets") || "[]")
      existingResets.push(resetData)
      localStorage.setItem("passwordResets", JSON.stringify(existingResets))

      // In real app, send email here
      // For demo, we'll show the token
      toast.success("Reset token sent! Check your email.")
      setStep(2)
      return
    }

    // Check doctor credentials (mock data)
    const mockDoctors = [
      { email: "dr.johnson@hospital.com", id: "doc-001", name: "Dr. Sarah Johnson" },
      { email: "dr.chen@hospital.com", id: "doc-002", name: "Dr. Michael Chen" },
      { email: "dr.davis@hospital.com", id: "doc-003", name: "Dr. Emily Davis" },
      { email: "dr.wilson@hospital.com", id: "doc-004", name: "Dr. Robert Wilson" },
      { email: "dr.anderson@hospital.com", id: "doc-005", name: "Dr. Lisa Anderson" },
    ]

    const doctor = mockDoctors.find((d) => d.email === email)
    if (doctor) {
      const token = Math.random().toString(36).substr(2, 8).toUpperCase()
      setGeneratedToken(token)

      const resetData = {
        email,
        token,
        userId: doctor.id,
        userType: "doctor",
        expiry: Date.now() + 24 * 60 * 60 * 1000,
      }

      const existingResets = JSON.parse(localStorage.getItem("passwordResets") || "[]")
      existingResets.push(resetData)
      localStorage.setItem("passwordResets", JSON.stringify(existingResets))

      toast.success("Reset token sent! Check your email.")
      setStep(2)
      return
    }

    // Check lab credentials (mock data)
    const mockLabs = [
      { email: "admin@citydiagnostics.com", id: "lab-001", name: "City Diagnostics Center" },
      { email: "admin@healthlab.com", id: "lab-002", name: "HealthLab Express" },
      { email: "admin@medtest.com", id: "lab-003", name: "MedTest Laboratory" },
    ]

    const lab = mockLabs.find((l) => l.email === email)
    if (lab) {
      const token = Math.random().toString(36).substr(2, 8).toUpperCase()
      setGeneratedToken(token)

      const resetData = {
        email,
        token,
        userId: lab.id,
        userType: "lab",
        expiry: Date.now() + 24 * 60 * 60 * 1000,
      }

      const existingResets = JSON.parse(localStorage.getItem("passwordResets") || "[]")
      existingResets.push(resetData)
      localStorage.setItem("passwordResets", JSON.stringify(existingResets))

      toast.success("Reset token sent! Check your email.")
      setStep(2)
      return
    }

    toast.error("Email address not found in our system")
  }

  const handleVerifyToken = () => {
    if (!resetToken.trim()) {
      toast.error("Please enter the reset token")
      return
    }

    const resets = JSON.parse(localStorage.getItem("passwordResets") || "[]")
    const validReset = resets.find(
      (r: any) => r.email === email && r.token === resetToken.toUpperCase() && r.expiry > Date.now(),
    )

    if (validReset) {
      toast.success("Token verified! Please set your new password.")
      setStep(3)
    } else {
      toast.error("Invalid or expired reset token")
    }
  }

  const handleResetPassword = () => {
    if (!newPassword.trim() || !confirmPassword.trim()) {
      toast.error("Please fill in all password fields")
      return
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match")
      return
    }

    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long")
      return
    }

    const resets = JSON.parse(localStorage.getItem("passwordResets") || "[]")
    const validReset = resets.find(
      (r: any) => r.email === email && r.token === resetToken.toUpperCase() && r.expiry > Date.now(),
    )

    if (!validReset) {
      toast.error("Invalid reset session")
      return
    }

    // Update password based on user type
    if (validReset.userType === "patient") {
      const patients = JSON.parse(localStorage.getItem("patients") || "[]")
      const updatedPatients = patients.map((p: any) =>
        p.id === validReset.userId ? { ...p, password: newPassword } : p,
      )
      localStorage.setItem("patients", JSON.stringify(updatedPatients))
    }
    // For doctors and labs, we would update their password stores here
    // Since they use mock data, we'll just show success

    // Remove used reset token
    const remainingResets = resets.filter((r: any) => r.token !== resetToken.toUpperCase())
    localStorage.setItem("passwordResets", JSON.stringify(remainingResets))

    toast.success("Password reset successfully! You can now login with your new password.")
    setTimeout(() => {
      onBack()
    }, 2000)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <CardTitle>Reset Password</CardTitle>
              <CardDescription>
                {step === 1 && "Enter your email to receive a reset token"}
                {step === 2 && "Enter the reset token sent to your email"}
                {step === 3 && "Set your new password"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 1 && (
            <>
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your registered email"
                />
              </div>
              <Button onClick={handleSendResetEmail} className="w-full">
                <Mail className="w-4 h-4 mr-2" />
                Send Reset Token
              </Button>
            </>
          )}

          {step === 2 && (
            <>
              <div className="bg-blue-50 p-3 rounded-md">
                <p className="text-sm text-blue-800">
                  <strong>Demo Token:</strong> {generatedToken}
                </p>
                <p className="text-xs text-blue-600 mt-1">In production, this would be sent to your email address.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="token">Reset Token</Label>
                <Input
                  id="token"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Enter the reset token"
                />
              </div>
              <Button onClick={handleVerifyToken} className="w-full">
                <Key className="w-4 h-4 mr-2" />
                Verify Token
              </Button>
            </>
          )}

          {step === 3 && (
            <>
              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                />
              </div>
              <Button onClick={handleResetPassword} className="w-full">
                <CheckCircle className="w-4 h-4 mr-2" />
                Reset Password
              </Button>
            </>
          )}

          <div className="text-center">
            <Button variant="link" onClick={onBack} className="text-sm">
              Back to Login
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
