"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { toast } from "sonner"

interface LoginModalProps {
  role: "patient" | "doctor" | "lab"
  onClose: () => void
  onLoginSuccess: (userData: any) => void
  onForgotPassword?: () => void
}

export function LoginModal({ role, onClose, onLoginSuccess, onForgotPassword }: LoginModalProps) {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")

  const handleLogin = () => {
    if (role === "patient") {
      // Check registered patients
      const patients = JSON.parse(localStorage.getItem("patients") || "[]")
      const patient = patients.find((p: any) => p.username === username && p.password === password)

      if (patient) {
        onLoginSuccess(patient)
        toast.success("Login successful!")
        return
      }
    }

    // Mock authentication for doctors and labs with proper ID mapping
    const mockUsers = {
      doctor: [
        { username: "dr.johnson", password: "doc123", id: "doc-001", name: "Dr. Sarah Johnson" },
        { username: "dr.chen", password: "doc123", id: "doc-002", name: "Dr. Michael Chen" },
        { username: "dr.davis", password: "doc123", id: "doc-003", name: "Dr. Emily Davis" },
        { username: "dr.wilson", password: "doc123", id: "doc-004", name: "Dr. Robert Wilson" },
        { username: "dr.anderson", password: "doc123", id: "doc-005", name: "Dr. Lisa Anderson" },
      ],
      lab: [
        { username: "citylab", password: "lab123", id: "lab-001", name: "City Diagnostics Center" },
        { username: "healthlab", password: "lab123", id: "lab-002", name: "HealthLab Express" },
        { username: "medtest", password: "lab123", id: "lab-003", name: "MedTest Laboratory" },
      ],
    }

    if (role !== "patient") {
      const user = mockUsers[role]?.find((u: any) => u.username === username && u.password === password)
      if (user) {
        onLoginSuccess({
          ...user,
          role,
          fhirId: `${role}-${user.id}`,
        })
        toast.success("Login successful!")
        return
      }
    }

    toast.error("Invalid credentials")
  }

  const demoCredentials = {
    patient: { username: "Register first to get credentials", password: "" },
    doctor: [
      { username: "dr.johnson", password: "doc123", name: "Dr. Sarah Johnson" },
      { username: "dr.chen", password: "doc123", name: "Dr. Michael Chen" },
      { username: "dr.davis", password: "doc123", name: "Dr. Emily Davis" },
      { username: "dr.wilson", password: "doc123", name: "Dr. Robert Wilson" },
      { username: "dr.anderson", password: "doc123", name: "Dr. Lisa Anderson" },
    ],
    lab: [
      { username: "citylab", password: "lab123", name: "City Diagnostics Center" },
      { username: "healthlab", password: "lab123", name: "HealthLab Express" },
      { username: "medtest", password: "lab123", name: "MedTest Laboratory" },
    ],
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="capitalize">{role} Login</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-4">
              <p className="text-sm text-blue-800 mb-2">Available {role} credentials:</p>
              {role === "patient" ? (
                <p className="text-xs text-blue-700">Register first to get your credentials</p>
              ) : (
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {demoCredentials[role].map((cred: any, index: number) => (
                    <div key={index} className="text-xs text-blue-700 bg-white p-2 rounded">
                      <p>
                        <strong>{cred.name}</strong>
                      </p>
                      <p>Username: {cred.username}</p>
                      <p>Password: {cred.password}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleLogin} className="flex-1">
              Login
            </Button>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>

          {onForgotPassword && (
            <div className="text-center">
              <Button variant="link" onClick={onForgotPassword} className="text-sm text-blue-600">
                Forgot your password?
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
