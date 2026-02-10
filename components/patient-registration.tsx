"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowLeft, User, Stethoscope, CheckCircle, Copy } from "lucide-react"
import { toast } from "sonner"

interface PatientRegistrationProps {
  onSuccess: (userData: any) => void
  onBack: () => void
}

export function PatientRegistration({ onSuccess, onBack }: PatientRegistrationProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [patientData, setPatientData] = useState({
    // Personal Info
    firstName: "",
    lastName: "",
    age: "",
    phone: "",
    email: "",
    address: "",

    // Medical Info
    complaint: "",
    duration: "",
    severity: "",
    additionalSymptoms: [] as string[],
    medicalHistory: "",

    // Selected Doctor
    selectedDoctor: null as any,

    // Generated Credentials
    username: "",
    password: "",
  })

  const availableDoctors = [
    {
      id: "doc-001",
      name: "Dr. Sarah Johnson",
      specialty: "Internal Medicine",
      experience: "15 years",
      rating: 4.8,
      location: "Downtown Medical Center",
      availability: "Mon-Fri 9AM-5PM",
    },
    {
      id: "doc-002",
      name: "Dr. Michael Chen",
      specialty: "Family Medicine",
      experience: "12 years",
      rating: 4.7,
      location: "City Health Clinic",
      availability: "Mon-Sat 8AM-6PM",
    },
    {
      id: "doc-003",
      name: "Dr. Emily Davis",
      specialty: "General Practice",
      experience: "10 years",
      rating: 4.9,
      location: "Community Health Center",
      availability: "Tue-Sat 10AM-7PM",
    },
    {
      id: "doc-004",
      name: "Dr. Robert Wilson",
      specialty: "Internal Medicine",
      experience: "20 years",
      rating: 4.6,
      location: "Metro Medical Plaza",
      availability: "Mon-Thu 9AM-4PM",
    },
    {
      id: "doc-005",
      name: "Dr. Lisa Anderson",
      specialty: "Family Medicine",
      experience: "8 years",
      rating: 4.8,
      location: "Northside Clinic",
      availability: "Mon-Fri 8AM-5PM",
    },
  ]

  const commonSymptoms = [
    "Fever",
    "Headache",
    "Nausea",
    "Fatigue",
    "Dizziness",
    "Chest Pain",
    "Shortness of Breath",
    "Abdominal Pain",
    "Joint Pain",
    "Sleep Issues",
    "Weight Loss",
    "Weight Gain",
    "Cough",
    "Sore Throat",
    "Back Pain",
  ]

  const generateCredentials = () => {
    const username = `${patientData.firstName.toLowerCase()}${patientData.lastName.toLowerCase()}${Math.floor(Math.random() * 1000)}`
    const password = Math.random().toString(36).slice(-8)

    setPatientData((prev) => ({
      ...prev,
      username,
      password,
    }))
  }

  const handleNext = () => {
    if (
      currentStep === 1 &&
      (!patientData.firstName || !patientData.lastName || !patientData.email || !patientData.complaint)
    ) {
      toast.error("Please fill in all required fields")
      return
    }
    if (currentStep === 2 && !patientData.selectedDoctor) {
      toast.error("Please select a doctor")
      return
    }

    // Generate credentials when moving to step 3
    if (currentStep === 2) {
      const username = `${patientData.firstName.toLowerCase()}${patientData.lastName.toLowerCase()}${Math.floor(Math.random() * 1000)}`
      const password = Math.random().toString(36).slice(-8)

      setPatientData((prev) => ({
        ...prev,
        username,
        password,
      }))
    }

    setCurrentStep(currentStep + 1)
  }

  const handleComplete = async () => {
    try {
      // Create patient record in system
      const patientRecord = {
        id: `patient-${Date.now()}`,
        fhirId: `patient-${Math.random().toString(36).substr(2, 9)}`,
        name: `${patientData.firstName} ${patientData.lastName}`,
        email: patientData.email,
        phone: patientData.phone,
        age: patientData.age,
        address: patientData.address,
        complaint: patientData.complaint,
        symptoms: patientData.additionalSymptoms,
        duration: patientData.duration,
        severity: patientData.severity,
        medicalHistory: patientData.medicalHistory,
        assignedDoctor: patientData.selectedDoctor,
        username: patientData.username,
        password: patientData.password,
        role: "patient",
        registrationDate: new Date().toISOString(),
        status: "active",
      }

      // Store in localStorage (in real app, this would be API call)
      const existingPatients = JSON.parse(localStorage.getItem("patients") || "[]")
      existingPatients.push(patientRecord)
      localStorage.setItem("patients", JSON.stringify(existingPatients))

      // Create doctor request
      const doctorRequest = {
        id: `request-${Date.now()}`,
        patientId: patientRecord.id,
        patientName: patientRecord.name,
        doctorId: patientData.selectedDoctor.id,
        complaint: patientData.complaint,
        symptoms: patientData.additionalSymptoms,
        duration: patientData.duration,
        severity: patientData.severity,
        status: "pending",
        requestDate: new Date().toISOString(),
        priority: patientData.severity === "severe" ? "urgent" : "routine",
      }

      const existingRequests = JSON.parse(localStorage.getItem("doctorRequests") || "[]")
      existingRequests.push(doctorRequest)
      localStorage.setItem("doctorRequests", JSON.stringify(existingRequests))
      

      toast.success("Registration completed successfully!")
      onSuccess(patientRecord)
    } catch (error) {
      toast.error("Registration failed. Please try again.")
    }
  }

  const copyCredentials = () => {
    navigator.clipboard.writeText(`Username: ${patientData.username}\nPassword: ${patientData.password}`)
    toast.success("Credentials copied to clipboard!")
  }

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-blue-600" />
                Patient Information & Health Complaint
              </CardTitle>
              <CardDescription>Tell us about yourself and your health concerns</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Personal Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={patientData.firstName}
                    onChange={(e) => setPatientData({ ...patientData, firstName: e.target.value })}
                    placeholder="Enter first name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={patientData.lastName}
                    onChange={(e) => setPatientData({ ...patientData, lastName: e.target.value })}
                    placeholder="Enter last name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    value={patientData.age}
                    onChange={(e) => setPatientData({ ...patientData, age: e.target.value })}
                    placeholder="Enter age"
                    type="number"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={patientData.phone}
                    onChange={(e) => setPatientData({ ...patientData, phone: e.target.value })}
                    placeholder="Enter phone number"
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    value={patientData.email}
                    onChange={(e) => setPatientData({ ...patientData, email: e.target.value })}
                    placeholder="Enter email address"
                    type="email"
                    required
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={patientData.address}
                    onChange={(e) => setPatientData({ ...patientData, address: e.target.value })}
                    placeholder="Enter your address"
                  />
                </div>
              </div>

              {/* Health Complaint */}
              <div className="space-y-4 border-t pt-4">
                <h4 className="font-medium text-lg">Health Complaint & Symptoms</h4>

                <div>
                  <Label htmlFor="complaint">What health problem brings you here today? *</Label>
                  <Textarea
                    id="complaint"
                    value={patientData.complaint}
                    onChange={(e) => setPatientData({ ...patientData, complaint: e.target.value })}
                    placeholder="Describe your main health concern, symptoms, or reason for seeking medical care..."
                    rows={3}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="duration">How long have you had these symptoms?</Label>
                    <Select onValueChange={(value) => setPatientData({ ...patientData, duration: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select duration" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1-day">1 day</SelectItem>
                        <SelectItem value="2-3-days">2-3 days</SelectItem>
                        <SelectItem value="1-week">1 week</SelectItem>
                        <SelectItem value="2-weeks">2 weeks</SelectItem>
                        <SelectItem value="1-month">1 month</SelectItem>
                        <SelectItem value="3-months">3 months</SelectItem>
                        <SelectItem value="6-months">6 months or more</SelectItem>
                        <SelectItem value="routine">Routine checkup</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="severity">How would you rate the severity?</Label>
                    <Select onValueChange={(value) => setPatientData({ ...patientData, severity: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select severity" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mild">Mild (1-3)</SelectItem>
                        <SelectItem value="moderate">Moderate (4-6)</SelectItem>
                        <SelectItem value="severe">Severe (7-10)</SelectItem>
                        <SelectItem value="na">Not applicable</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Additional symptoms you're experiencing:</Label>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {commonSymptoms.map((symptom) => (
                      <div key={symptom} className="flex items-center space-x-2">
                        <Checkbox
                          id={symptom}
                          checked={patientData.additionalSymptoms.includes(symptom)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setPatientData({
                                ...patientData,
                                additionalSymptoms: [...patientData.additionalSymptoms, symptom],
                              })
                            } else {
                              setPatientData({
                                ...patientData,
                                additionalSymptoms: patientData.additionalSymptoms.filter((s) => s !== symptom),
                              })
                            }
                          }}
                        />
                        <Label htmlFor={symptom} className="text-sm">
                          {symptom}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <Label htmlFor="medical-history">Relevant Medical History</Label>
                  <Textarea
                    id="medical-history"
                    value={patientData.medicalHistory}
                    onChange={(e) => setPatientData({ ...patientData, medicalHistory: e.target.value })}
                    placeholder="Any previous medical conditions, surgeries, medications, or allergies..."
                    rows={2}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )

      case 2:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-green-600" />
                Select Your Doctor
              </CardTitle>
              <CardDescription>Choose from our available doctors based on your needs</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {availableDoctors.map((doctor) => (
                  <Card
                    key={doctor.id}
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      patientData.selectedDoctor?.id === doctor.id
                        ? "ring-2 ring-blue-500 bg-blue-50"
                        : "hover:bg-gray-50"
                    }`}
                    onClick={() => setPatientData({ ...patientData, selectedDoctor: doctor })}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{doctor.name}</h3>
                          <p className="text-sm text-gray-600 mb-2">{doctor.specialty}</p>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <p>
                              <strong>Experience:</strong> {doctor.experience}
                            </p>
                            <p>
                              <strong>Rating:</strong> ⭐ {doctor.rating}
                            </p>
                            <p>
                              <strong>Location:</strong> {doctor.location}
                            </p>
                            <p>
                              <strong>Available:</strong> {doctor.availability}
                            </p>
                          </div>
                        </div>
                        {patientData.selectedDoctor?.id === doctor.id && (
                          <CheckCircle className="w-6 h-6 text-blue-600" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )

      case 3:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-blue-600" />
                Your Account Credentials
              </CardTitle>
              <CardDescription>Save these credentials to access your patient portal</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Registration Summary */}
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-medium text-green-800 mb-2">Registration Summary</h4>
                <div className="text-sm text-green-700 space-y-1">
                  <p>
                    <strong>Name:</strong> {patientData.firstName} {patientData.lastName}
                  </p>
                  <p>
                    <strong>Email:</strong> {patientData.email}
                  </p>
                  <p>
                    <strong>Assigned Doctor:</strong> {patientData.selectedDoctor?.name}
                  </p>
                  <p>
                    <strong>Chief Complaint:</strong> {patientData.complaint}
                  </p>
                </div>
              </div>

              {/* Generated Credentials */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-medium text-blue-800">Your Login Credentials</h4>
                  <Button size="sm" variant="outline" onClick={copyCredentials}>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy
                  </Button>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-blue-700">Username:</span>
                    <span className="font-mono bg-white px-3 py-1 rounded border">
                      {patientData.username || "Generating..."}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-blue-700">Password:</span>
                    <span className="font-mono bg-white px-3 py-1 rounded border">
                      {patientData.password || "Generating..."}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-blue-600 mt-2">
                  ⚠️ Please save these credentials safely. You'll need them to log into your patient portal.
                </p>
              </div>

              {/* Next Steps */}
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="font-medium text-yellow-800 mb-2">What happens next?</h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>• Your request has been sent to {patientData.selectedDoctor?.name}</li>
                  <li>• The doctor will review your complaint and symptoms</li>
                  <li>• You'll receive test prescriptions in your patient portal</li>
                  <li>• You can then book appointments at nearby labs</li>
                  <li>• Test results will be uploaded directly to your portal</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
          <div>
            <h1 className="text-xl font-semibold">Patient Registration</h1>
            <p className="text-sm text-gray-600">Step {currentStep} of 3</p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center mb-4">
            {[1, 2, 3].map((step, index) => (
              <div key={step} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full ${
                    currentStep >= step ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {step}
                </div>
                {index < 2 && <div className={`w-16 h-1 mx-2 ${currentStep > step ? "bg-blue-600" : "bg-gray-200"}`} />}
              </div>
            ))}
          </div>
          <div className="text-center">
            <h2 className="text-lg font-semibold">
              {currentStep === 1 && "Personal Information & Health Complaint"}
              {currentStep === 2 && "Select Your Doctor"}
              {currentStep === 3 && "Account Creation"}
            </h2>
          </div>
        </div>

        {/* Step Content */}
        <div className="max-w-2xl mx-auto mb-8">{renderStep()}</div>

        {/* Navigation */}
        <div className="flex justify-center gap-4">
          {currentStep > 1 && (
            <Button variant="outline" onClick={() => setCurrentStep(currentStep - 1)}>
              Previous
            </Button>
          )}
          {currentStep < 3 ? (
            <Button onClick={handleNext}>Next</Button>
          ) : (
            <Button onClick={handleComplete} className="bg-green-600 hover:bg-green-700">
              Complete Registration & Login
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
