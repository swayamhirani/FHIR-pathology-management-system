"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, User, Stethoscope, FileText, FlaskConical, CheckCircle, ArrowRight } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"

interface WorkflowDemoProps {
  onBack: () => void
}

export function WorkflowDemo({ onBack }: WorkflowDemoProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [patientData, setPatientData] = useState({
    name: "",
    age: "",
    phone: "",
    email: "",
    complaint: "",
    duration: "",
    severity: "",
    additionalSymptoms: [] as string[],
    medicalHistory: "",
  })

  const steps = [
    { id: 1, title: "Patient Visit", icon: User, description: "Patient visits doctor with health concerns" },
    { id: 2, title: "Doctor Consultation", icon: Stethoscope, description: "Doctor examines and diagnoses" },
    { id: 3, title: "Test Order", icon: FileText, description: "Doctor prescribes pathology tests" },
    { id: 4, title: "Lab Selection", icon: FlaskConical, description: "Patient selects nearby lab" },
    { id: 5, title: "Order Sent", icon: CheckCircle, description: "Test request sent to lab" },
    { id: 6, title: "Account Created", icon: User, description: "Patient account created in system" },
  ]

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-blue-600" />
                Patient Registration & Complaint
              </CardTitle>
              <CardDescription>Patient visits doctor with health concerns</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Patient Name</Label>
                  <Input
                    id="name"
                    value={patientData.name}
                    onChange={(e) => setPatientData({ ...patientData, name: e.target.value })}
                    placeholder="Enter patient name"
                  />
                </div>
                <div>
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    value={patientData.age}
                    onChange={(e) => setPatientData({ ...patientData, age: e.target.value })}
                    placeholder="Enter age"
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
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    value={patientData.email}
                    onChange={(e) => setPatientData({ ...patientData, email: e.target.value })}
                    placeholder="Enter email address"
                  />
                </div>
              </div>

              {/* Enhanced Chief Complaint Section */}
              <div className="space-y-4 border-t pt-4">
                <h4 className="font-medium text-lg">Chief Complaint & Symptoms</h4>

                <div>
                  <Label htmlFor="complaint">What brings you to the doctor today?</Label>
                  <Textarea
                    id="complaint"
                    value={patientData.complaint}
                    onChange={(e) => setPatientData({ ...patientData, complaint: e.target.value })}
                    placeholder="Describe your main health concern or symptoms (e.g., chest pain, fatigue, fever, routine checkup)"
                    rows={3}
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
                  <Label htmlFor="additional-symptoms">Any additional symptoms?</Label>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {[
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
                    ].map((symptom) => (
                      <div key={symptom} className="flex items-center space-x-2">
                        <Checkbox
                          id={symptom}
                          onCheckedChange={(checked) => {
                            const currentSymptoms = patientData.additionalSymptoms || []
                            if (checked) {
                              setPatientData({
                                ...patientData,
                                additionalSymptoms: [...currentSymptoms, symptom],
                              })
                            } else {
                              setPatientData({
                                ...patientData,
                                additionalSymptoms: currentSymptoms.filter((s) => s !== symptom),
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
                    value={patientData.medicalHistory || ""}
                    onChange={(e) => setPatientData({ ...patientData, medicalHistory: e.target.value })}
                    placeholder="Any previous medical conditions, surgeries, or medications (optional)"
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
                Doctor Consultation & Assessment
              </CardTitle>
              <CardDescription>Doctor reviews patient complaint and makes clinical assessment</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3">Patient Information & Chief Complaint</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p>
                      <strong>Name:</strong> {patientData.name || "John Doe"}
                    </p>
                    <p>
                      <strong>Age:</strong> {patientData.age || "34"}
                    </p>
                    <p>
                      <strong>Contact:</strong> {patientData.phone || "+1-555-1234"}
                    </p>
                  </div>
                  <div>
                    <p>
                      <strong>Duration:</strong> {patientData.duration || "2 weeks"}
                    </p>
                    <p>
                      <strong>Severity:</strong> {patientData.severity || "Moderate"}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <p>
                    <strong>Chief Complaint:</strong>
                  </p>
                  <p className="text-gray-700 bg-white p-2 rounded mt-1">
                    {patientData.complaint ||
                      "Patient reports persistent fatigue, occasional dizziness, and difficulty concentrating for the past 2 weeks. Also mentions feeling weak during daily activities."}
                  </p>
                </div>
                {(patientData.additionalSymptoms?.length > 0 ||
                  ["Fatigue", "Dizziness", "Sleep Issues"].length > 0) && (
                  <div className="mt-3">
                    <p>
                      <strong>Additional Symptoms:</strong>
                    </p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(patientData.additionalSymptoms || ["Fatigue", "Dizziness", "Sleep Issues"]).map(
                        (symptom, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {symptom}
                          </Badge>
                        ),
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <h4 className="font-medium">Clinical Assessment & Differential Diagnosis</h4>

                <div className="bg-yellow-50 p-4 rounded-lg">
                  <h5 className="font-medium text-yellow-800 mb-2">Possible Conditions to Rule Out:</h5>
                  <ul className="text-sm text-yellow-700 space-y-1">
                    <li>
                      • <strong>Anemia:</strong> Fatigue and weakness could indicate low hemoglobin
                    </li>
                    <li>
                      • <strong>Thyroid Dysfunction:</strong> Fatigue and concentration issues may suggest thyroid
                      problems
                    </li>
                    <li>
                      • <strong>Diabetes:</strong> Fatigue and weakness could be related to blood sugar issues
                    </li>
                    <li>
                      • <strong>Cardiovascular Issues:</strong> Dizziness may indicate heart or circulation problems
                    </li>
                    <li>
                      • <strong>Nutritional Deficiencies:</strong> B12, Iron, or Vitamin D deficiency
                    </li>
                  </ul>
                </div>

                <div className="bg-green-50 p-4 rounded-lg">
                  <h5 className="font-medium text-green-800 mb-2">Recommended Laboratory Tests:</h5>
                  <div className="text-sm text-green-700 space-y-2">
                    <p>
                      <strong>Based on patient's complaint of fatigue and dizziness:</strong>
                    </p>
                    <ul className="space-y-1 ml-4">
                      <li>
                        • <strong>Complete Blood Count (CBC):</strong> Check for anemia, infection, or blood disorders
                      </li>
                      <li>
                        • <strong>Comprehensive Metabolic Panel:</strong> Assess kidney function, electrolytes, and
                        glucose
                      </li>
                      <li>
                        • <strong>Thyroid Function Tests (TSH, T3, T4):</strong> Rule out hyperthyroidism or
                        hypothyroidism
                      </li>
                      <li>
                        • <strong>HbA1c:</strong> Screen for diabetes or prediabetes
                      </li>
                      <li>
                        • <strong>Vitamin B12 and Folate:</strong> Check for deficiencies causing fatigue
                      </li>
                      <li>
                        • <strong>Iron Studies:</strong> Assess for iron deficiency anemia
                      </li>
                      <li>
                        • <strong>Vitamin D:</strong> Low levels can cause fatigue and weakness
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-md">
                  <p className="text-sm text-gray-700">
                    <strong>Clinical Reasoning:</strong> The combination of fatigue, dizziness, and concentration
                    difficulties warrants a comprehensive metabolic workup to rule out common causes of these symptoms.
                    The duration of 2 weeks and moderate severity suggests the need for thorough investigation rather
                    than watchful waiting.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )

      case 3:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-purple-600" />
                Test Prescription
              </CardTitle>
              <CardDescription>Doctor creates FHIR ServiceRequest for pathology tests</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">FHIR ServiceRequest Created</h4>
                <div className="text-sm space-y-1">
                  <p>
                    <strong>Request ID:</strong> SR-2024-001
                  </p>
                  <p>
                    <strong>Patient:</strong> {patientData.name || "John Doe"}
                  </p>
                  <p>
                    <strong>Practitioner:</strong> Dr. Sarah Johnson
                  </p>
                  <p>
                    <strong>Status:</strong> Active
                  </p>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Prescribed Tests</h4>
                <div className="grid grid-cols-2 gap-2">
                  {["Complete Blood Count", "Lipid Profile", "HbA1c", "Thyroid Function Test"].map((test) => (
                    <Badge key={test} variant="outline" className="justify-start">
                      {test}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="bg-yellow-50 p-3 rounded-md">
                <p className="text-sm text-yellow-800">
                  <strong>Priority:</strong> Routine | <strong>Category:</strong> Laboratory
                </p>
              </div>
            </CardContent>
          </Card>
        )

      case 4:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-orange-600" />
                Lab Selection
              </CardTitle>
              <CardDescription>Patient uses map to find and select nearby pathology lab</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Location-Based Lab Search</h4>
                <p className="text-sm">Using OpenLayers integration and GeoSparse technology</p>
              </div>
              <div className="space-y-3">
                <h4 className="font-medium">Available Labs Near You</h4>
                <div className="space-y-2">
                  {[
                    { name: "City Diagnostics Center", distance: "0.8 km", rating: "4.5★" },
                    { name: "HealthLab Express", distance: "1.2 km", rating: "4.3★" },
                    { name: "MedTest Laboratory", distance: "2.1 km", rating: "4.7★" },
                  ].map((lab, index) => (
                    <div
                      key={index}
                      className={`p-3 border rounded-md ${index === 0 ? "bg-green-50 border-green-200" : "bg-gray-50"}`}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium">{lab.name}</p>
                          <p className="text-sm text-gray-600">{lab.distance} away</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm">{lab.rating}</p>
                          {index === 0 && <Badge className="bg-green-100 text-green-800">Selected</Badge>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )

      case 5:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                Order Sent to Lab
              </CardTitle>
              <CardDescription>Test request successfully transmitted to selected laboratory</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Order Confirmation</h4>
                <div className="text-sm space-y-1">
                  <p>
                    <strong>Lab:</strong> City Diagnostics Center
                  </p>
                  <p>
                    <strong>Appointment:</strong> Tomorrow, 10:00 AM
                  </p>
                  <p>
                    <strong>Reference:</strong> LAB-2024-001
                  </p>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">FHIR Resources Created</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span>ServiceRequest</span>
                    <Badge variant="outline">SR-2024-001</Badge>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span>Appointment</span>
                    <Badge variant="outline">APT-2024-001</Badge>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span>Task (Lab Processing)</span>
                    <Badge variant="outline">TSK-2024-001</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )

      case 6:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-blue-600" />
                Patient Account Created
              </CardTitle>
              <CardDescription>Complete FHIR Patient resource created in the system</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">FHIR Patient Resource</h4>
                <div className="text-sm space-y-1">
                  <p>
                    <strong>Patient ID:</strong> patient-{Math.random().toString(36).substr(2, 9)}
                  </p>
                  <p>
                    <strong>Name:</strong> {patientData.name || "John Doe"}
                  </p>
                  <p>
                    <strong>Status:</strong> Active
                  </p>
                  <p>
                    <strong>Portal Access:</strong> Enabled
                  </p>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Account Features</h4>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    "View Test Results",
                    "Track Appointments",
                    "Download Reports",
                    "Lab Notifications",
                    "Doctor Communication",
                    "Health Records",
                  ].map((feature) => (
                    <div key={feature} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-green-50 p-3 rounded-md">
                <p className="text-sm text-green-800">
                  ✅ Workflow Complete! Patient can now access their dashboard and track test progress.
                </p>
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
            <h1 className="text-xl font-semibold">Patient-Doctor-Pathology Workflow</h1>
            <p className="text-sm text-gray-600">Complete healthcare consultation and testing process</p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full ${
                    currentStep >= step.id ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-600"
                  }`}
                >
                  <step.icon className="w-5 h-5" />
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-16 h-1 mx-2 ${currentStep > step.id ? "bg-blue-600" : "bg-gray-200"}`} />
                )}
              </div>
            ))}
          </div>
          <div className="text-center">
            <h2 className="text-lg font-semibold">
              Step {currentStep} of {steps.length}: {steps[currentStep - 1]?.title}
            </h2>
            <p className="text-gray-600">{steps[currentStep - 1]?.description}</p>
          </div>
        </div>

        {/* Step Content */}
        <div className="max-w-2xl mx-auto mb-8">{renderStepContent()}</div>

        {/* Navigation */}
        <div className="flex justify-center gap-4">
          <Button variant="outline" onClick={handlePrevious} disabled={currentStep === 1}>
            Previous
          </Button>
          <Button onClick={handleNext} disabled={currentStep === steps.length}>
            {currentStep === steps.length ? "Complete" : "Next"}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  )
}
