"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { User, Stethoscope, FlaskConical, Shield, MapPin, Clock, Database, Sparkles, Heart, Award } from "lucide-react"
import { LoginModal } from "@/components/login-modal"
import { PatientRegistration } from "@/components/patient-registration"
import { PatientDashboard } from "@/components/patient-dashboard"
import { DoctorDashboard } from "@/components/doctor-dashboard"
import { LabDashboard } from "@/components/lab-dashboard"
import { PasswordReset } from "@/components/password-reset"

export default function HomePage() {
  const [showLogin, setShowLogin] = useState(false)
  const [showRegistration, setShowRegistration] = useState(false)
  const [showPasswordReset, setShowPasswordReset] = useState(false)
  const [selectedRole, setSelectedRole] = useState<"patient" | "doctor" | "lab" | null>(null)
  const [currentUser, setCurrentUser] = useState<any>(null)

  const handleLogin = (role: "patient" | "doctor" | "lab") => {
    setSelectedRole(role)
    setShowLogin(true)
  }

  const handleRegister = () => {
    setShowRegistration(true)
  }

  const handleLoginSuccess = (userData: any) => {
    setCurrentUser(userData)
    setShowLogin(false)
  }

  const handleRegistrationSuccess = (userData: any) => {
    setCurrentUser(userData)
    setShowRegistration(false)
  }

  const handleLogout = () => {
    setCurrentUser(null)
    setSelectedRole(null)
  }

  const handleForgotPassword = () => {
    setShowLogin(false)
    setShowPasswordReset(true)
  }

  if (showPasswordReset) {
    return <PasswordReset onBack={() => setShowPasswordReset(false)} />
  }

  if (showRegistration) {
    return <PatientRegistration onSuccess={handleRegistrationSuccess} onBack={() => setShowRegistration(false)} />
  }

  if (currentUser) {
    switch (currentUser.role) {
      case "patient":
        return <PatientDashboard user={currentUser} onLogout={handleLogout} />
      case "doctor":
        return <DoctorDashboard user={currentUser} onLogout={handleLogout} />
      case "lab":
        return <LabDashboard user={currentUser} onLogout={handleLogout} />
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Enhanced Header with Animation */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white">
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="relative container mx-auto px-4 py-16">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-white bg-opacity-20 rounded-full flex items-center justify-center backdrop-blur-sm">
                <Heart className="w-10 h-10 text-white animate-pulse" />
              </div>
            </div>
            <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
              FHIR Pathology Information System
            </h1>
            <p className="text-xl mb-8 text-blue-100 max-w-3xl mx-auto">
              Advanced healthcare data management with integrated pathology services, secure payments, and professional
              reporting
            </p>
            <div className="flex justify-center gap-4 flex-wrap">
              <Badge
                variant="outline"
                className="bg-white bg-opacity-20 text-white border-white border-opacity-30 backdrop-blur-sm px-4 py-2"
              >
                <Award className="w-4 h-4 mr-2" />
                FHIR R4 Compliant
              </Badge>
              <Badge
                variant="outline"
                className="bg-white bg-opacity-20 text-white border-white border-opacity-30 backdrop-blur-sm px-4 py-2"
              >
                <Shield className="w-4 h-4 mr-2" />
                HL7 Standards
              </Badge>
              <Badge
                variant="outline"
                className="bg-white bg-opacity-20 text-white border-white border-opacity-30 backdrop-blur-sm px-4 py-2"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Email Integration
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        {/* Main Portals with Enhanced Design */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card className="hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 border-0 bg-gradient-to-br from-blue-50 to-blue-100">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-20 h-20 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center mb-6 shadow-lg">
                <User className="w-10 h-10 text-white" />
              </div>
              <CardTitle className="text-2xl text-gray-800">Patient Portal</CardTitle>
              <CardDescription className="text-gray-600">
                Register with symptoms, select doctor, track health records, and manage prescriptions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg transform transition-all duration-200 hover:scale-105"
                onClick={handleRegister}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Register as New Patient
              </Button>
              <Button
                variant="outline"
                className="w-full hover:bg-blue-50 hover:border-blue-200 transition-all duration-200"
                onClick={() => handleLogin("patient")}
              >
                Login as Existing Patient
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 border-0 bg-gradient-to-br from-green-50 to-green-100">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-20 h-20 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center mb-6 shadow-lg">
                <Stethoscope className="w-10 h-10 text-white" />
              </div>
              <CardTitle className="text-2xl text-gray-800">Doctor Interface</CardTitle>
              <CardDescription className="text-gray-600">
                Review patient requests, prescribe tests & medicines, manage care and follow-ups
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-lg transform transition-all duration-200 hover:scale-105"
                onClick={() => handleLogin("doctor")}
              >
                <Heart className="w-4 h-4 mr-2" />
                Login as Doctor
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 border-0 bg-gradient-to-br from-purple-50 to-purple-100">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-20 h-20 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full flex items-center justify-center mb-6 shadow-lg">
                <FlaskConical className="w-10 h-10 text-white" />
              </div>
              <CardTitle className="text-2xl text-gray-800">Pathology Labs</CardTitle>
              <CardDescription className="text-gray-600">
                Receive requests, process tests, upload results with secure payment integration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-lg transform transition-all duration-200 hover:scale-105"
                onClick={() => handleLogin("lab")}
              >
                <FlaskConical className="w-4 h-4 mr-2" />
                Login as Lab
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced System Features */}
        <div className="bg-white rounded-2xl shadow-2xl p-10 mb-12">
          <h2 className="text-4xl font-bold text-center mb-12 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Advanced System Features
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center group">
              <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Database className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-3 text-gray-800">FHIR R4 Compliance</h3>
              <p className="text-gray-600">
                Full compliance with FHIR R4 standards using fhir.resources library for seamless healthcare data
                exchange
              </p>
            </div>
            <div className="text-center group">
              <div className="mx-auto w-16 h-16 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Clock className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-3 text-gray-800">Email Integration</h3>
              <p className="text-gray-600">
                Automatic email notifications for test results, medicine prescriptions, and password resets
              </p>
            </div>
            <div className="text-center group">
              <div className="mx-auto w-16 h-16 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <MapPin className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-3 text-gray-800">Interactive Maps</h3>
              <p className="text-gray-600">
                Location-based lab finder with integrated mapping, directions, and real-time availability
              </p>
            </div>
            <div className="text-center group">
              <div className="mx-auto w-16 h-16 bg-gradient-to-r from-orange-500 to-red-600 rounded-full flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-3 text-gray-800">Secure Payments</h3>
              <p className="text-gray-600">
                Integrated payment system with multiple payment options and professional report generation
              </p>
            </div>
          </div>
        </div>

        {/* New Features Highlight */}
        <div className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-2xl shadow-2xl p-10 text-white mb-12">
          <h2 className="text-3xl font-bold text-center mb-8">Latest Enhancements</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Medicine Prescriptions</h3>
              <p className="text-indigo-100">
                Doctors can now prescribe medicines after follow-ups with detailed dosage instructions
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                <Award className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Professional Reports</h3>
              <p className="text-indigo-100">
                Enhanced lab reports with professional formatting matching industry standards
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Payment Gateway</h3>
              <p className="text-indigo-100">
                Secure payment system for accessing test results with multiple payment options
              </p>
            </div>
          </div>
        </div>

        {/* Help Section */}
        <div className="text-center bg-white rounded-xl shadow-lg p-8">
          <h3 className="text-2xl font-bold text-gray-800 mb-4">Need Help?</h3>
          <p className="text-gray-600 mb-6">Forgot your password or need assistance accessing your account?</p>
          <Button
            variant="outline"
            onClick={() => setShowPasswordReset(true)}
            className="hover:bg-blue-50 hover:border-blue-200 transition-all duration-200"
          >
            <Shield className="w-4 h-4 mr-2" />
            Reset Password
          </Button>
        </div>
      </div>

      {showLogin && (
        <LoginModal
          role={selectedRole!}
          onClose={() => setShowLogin(false)}
          onLoginSuccess={handleLoginSuccess}
          onForgotPassword={handleForgotPassword}
        />
      )}
    </div>
  )
}
