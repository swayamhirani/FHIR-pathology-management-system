"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Stethoscope, FileText, LogOut, MapPin, Send, Bell, Calendar, Eye, Plus, Trash2, Pill } from "lucide-react"
import { toast } from "sonner"
import { MapIntegration } from "@/components/map-integration"

interface DoctorDashboardProps {
  user: any
  onLogout: () => void
}

interface Medicine {
  name: string
  dosage: string
  frequency: string
  duration: string
  instructions: string
}

export function DoctorDashboard({ user, onLogout }: DoctorDashboardProps) {
  const [patientRequests, setPatientRequests] = useState<any[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [selectedPatient, setSelectedPatient] = useState<any>(null)
  const [showPrescriptionForm, setShowPrescriptionForm] = useState(false)
  const [showLabSelection, setShowLabSelection] = useState(false)
  const [showFollowUpForm, setShowFollowUpForm] = useState(false)
  const [showMedicineForm, setShowMedicineForm] = useState(false)
  const [selectedTests, setSelectedTests] = useState<string[]>([])
  const [clinicalReasoning, setClinicalReasoning] = useState("")
  const [selectedLab, setSelectedLab] = useState<any>(null)
  const [selectedResult, setSelectedResult] = useState<any>(null)
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [currentMedicine, setCurrentMedicine] = useState<Medicine>({
    name: "",
    dosage: "",
    frequency: "",
    duration: "",
    instructions: "",
  })

  // Follow-up form state
  const [followUpData, setFollowUpData] = useState({
    reason: "",
    appointmentDate: "",
    appointmentTime: "",
    instructions: "",
    location: "",
    duration: "30 minutes",
  })

  const availableTests = [
    "Complete Blood Count (CBC)",
    "Lipid Profile",
    "HbA1c",
    "Thyroid Function Test (TSH, T3, T4)",
    "Liver Function Test",
    "Kidney Function Test",
    "Vitamin D",
    "Vitamin B12 & Folate",
    "Iron Studies",
    "Comprehensive Metabolic Panel",
    "Urine Analysis",
    "ECG",
    "Chest X-Ray",
  ]

  const commonMedicines = [
    "Paracetamol",
    "Ibuprofen",
    "Aspirin",
    "Amoxicillin",
    "Azithromycin",
    "Metformin",
    "Atorvastatin",
    "Lisinopril",
    "Omeprazole",
    "Levothyroxine",
    "Amlodipine",
    "Simvastatin",
    "Losartan",
    "Gabapentin",
    "Sertraline",
  ]

  useEffect(() => {
    // Load patient requests for this doctor
    const allRequests = JSON.parse(localStorage.getItem("doctorRequests") || "[]")
    const doctorRequests = allRequests.filter((r: any) => r.doctorId === user.id)
    setPatientRequests(doctorRequests)

    // Load notifications for this doctor
    const allNotifications = JSON.parse(localStorage.getItem("doctorNotifications") || "[]")
    const doctorNotifications = allNotifications.filter((n: any) => n.doctorId === user.id)
    setNotifications(doctorNotifications)
  }, [user.id])

  const handlePrescribeTests = () => {
    if (selectedTests.length === 0) {
      toast.error("Please select at least one test")
      return
    }
    if (!clinicalReasoning.trim()) {
      toast.error("Please provide clinical reasoning")
      return
    }
    setShowLabSelection(true)
  }

  const handleLabSelect = (lab: any) => {
    setSelectedLab(lab)
  }

  const handleSendToLab = () => {
    if (!selectedLab) {
      toast.error("Please select a lab")
      return
    }

    // Create prescription record
    const prescription = {
      id: `prescription-${Date.now()}`,
      patientId: selectedPatient.patientId,
      patientName: selectedPatient.patientName,
      doctorId: user.id,
      doctorName: user.name,
      tests: selectedTests,
      clinicalReasoning,
      originalComplaint: selectedPatient.complaint,
      selectedLab,
      status: "pending",
      date: new Date().toISOString(),
      priority: selectedPatient.severity === "severe" ? "urgent" : "routine",
    }

    // Save prescription
    const existingPrescriptions = JSON.parse(localStorage.getItem("prescriptions") || "[]")
    existingPrescriptions.push(prescription)
    localStorage.setItem("prescriptions", JSON.stringify(existingPrescriptions))

    // Create lab request
    const labRequest = {
      id: `lab-request-${Date.now()}`,
      prescriptionId: prescription.id,
      patientId: selectedPatient.patientId,
      patientName: selectedPatient.patientName,
      doctorId: user.id,
      doctorName: user.name,
      labId: selectedLab.id,
      labName: selectedLab.name,
      tests: selectedTests,
      clinicalReasoning,
      originalComplaint: selectedPatient.complaint,
      status: "pending",
      requestDate: new Date().toISOString(),
      priority: prescription.priority,
    }

    // Save lab request
    const existingLabRequests = JSON.parse(localStorage.getItem("labRequests") || "[]")
    existingLabRequests.push(labRequest)
    localStorage.setItem("labRequests", JSON.stringify(existingLabRequests))

    // Update patient request status
    const updatedRequests = patientRequests.map((req) =>
      req.id === selectedPatient.id ? { ...req, status: "processed" } : req,
    )
    setPatientRequests(updatedRequests)

    // Update in localStorage
    const allRequests = JSON.parse(localStorage.getItem("doctorRequests") || "[]")
    const updatedAllRequests = allRequests.map((req: any) =>
      req.id === selectedPatient.id ? { ...req, status: "processed" } : req,
    )
    localStorage.setItem("doctorRequests", JSON.stringify(updatedAllRequests))

    toast.success(`Test request sent to ${selectedLab.name}`)

    // Reset form
    setShowPrescriptionForm(false)
    setShowLabSelection(false)
    setSelectedPatient(null)
    setSelectedTests([])
    setClinicalReasoning("")
    setSelectedLab(null)
  }

  const handleAddMedicine = () => {
    if (!currentMedicine.name || !currentMedicine.dosage || !currentMedicine.frequency || !currentMedicine.duration) {
      toast.error("Please fill in all required medicine fields")
      return
    }

    setMedicines([...medicines, currentMedicine])
    setCurrentMedicine({
      name: "",
      dosage: "",
      frequency: "",
      duration: "",
      instructions: "",
    })
  }

  const handleRemoveMedicine = (index: number) => {
    setMedicines(medicines.filter((_, i) => i !== index))
  }

  const handlePrescribeMedicines = () => {
    if (medicines.length === 0) {
      toast.error("Please add at least one medicine")
      return
    }

    // Get patient info from the result
    const allResults = JSON.parse(localStorage.getItem("testResults") || "[]")
    const result = allResults.find((r: any) => r.id === selectedResult.resultId)

    const medicinePrescription = {
      id: `medicine-prescription-${Date.now()}`,
      patientId: result?.patientId,
      patientName: result?.patientName,
      doctorId: user.id,
      doctorName: user.name,
      resultId: selectedResult.resultId,
      testName: selectedResult.testName,
      medicines: medicines,
      prescriptionDate: new Date().toISOString(),
      status: "active",
      followUpRequired: followUpData.reason ? true : false,
    }

    // Save medicine prescription
    const existingMedicinePrescriptions = JSON.parse(localStorage.getItem("medicinePrescriptions") || "[]")
    existingMedicinePrescriptions.push(medicinePrescription)
    localStorage.setItem("medicinePrescriptions", JSON.stringify(existingMedicinePrescriptions))

    toast.success(`Medicine prescription created for ${result?.patientName}`)

    // Reset form
    setShowMedicineForm(false)
    setMedicines([])
    setCurrentMedicine({
      name: "",
      dosage: "",
      frequency: "",
      duration: "",
      instructions: "",
    })
  }

  const handleScheduleFollowUp = () => {
    if (!followUpData.reason.trim() || !followUpData.appointmentDate || !followUpData.appointmentTime) {
      toast.error("Please fill in all required fields")
      return
    }

    // Get patient info from the result
    const allResults = JSON.parse(localStorage.getItem("testResults") || "[]")
    const result = allResults.find((r: any) => r.id === selectedResult.resultId)

    const followUp = {
      id: `followup-${Date.now()}`,
      patientId: result?.patientId,
      patientName: result?.patientName,
      doctorId: user.id,
      doctorName: user.name,
      resultId: selectedResult.resultId,
      testName: selectedResult.testName,
      reason: followUpData.reason,
      appointmentDate: followUpData.appointmentDate,
      appointmentTime: followUpData.appointmentTime,
      instructions: followUpData.instructions,
      location: followUpData.location || user.location || "Doctor's Office",
      duration: followUpData.duration,
      status: "scheduled",
      createdDate: new Date().toISOString(),
    }

    // Save follow-up
    const existingFollowUps = JSON.parse(localStorage.getItem("followUps") || "[]")
    existingFollowUps.push(followUp)
    localStorage.setItem("followUps", JSON.stringify(existingFollowUps))

    // Mark notification as read
    const updatedNotifications = notifications.map((n) => (n.id === selectedResult.id ? { ...n, status: "read" } : n))
    setNotifications(updatedNotifications)

    // Update in localStorage
    const allNotifications = JSON.parse(localStorage.getItem("doctorNotifications") || "[]")
    const updatedAllNotifications = allNotifications.map((n: any) =>
      n.id === selectedResult.id ? { ...n, status: "read" } : n,
    )
    localStorage.setItem("doctorNotifications", JSON.stringify(updatedAllNotifications))

    toast.success(`Follow-up scheduled for ${result?.patientName}`)

    // Reset form
    setShowFollowUpForm(false)
    setSelectedResult(null)
    setFollowUpData({
      reason: "",
      appointmentDate: "",
      appointmentTime: "",
      instructions: "",
      location: "",
      duration: "30 minutes",
    })
  }

  const viewTestResult = (notification: any) => {
    // Get the actual test result
    const allResults = JSON.parse(localStorage.getItem("testResults") || "[]")
    const result = allResults.find((r: any) => r.id === notification.resultId)

    if (result) {
      // Show detailed result in modal or new window
      const reportWindow = window.open("", "_blank", "width=800,height=600")
      if (reportWindow) {
        reportWindow.document.write(`
          <html>
            <head>
              <title>Test Result - ${result.testName}</title>
              <style>
                body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
                .header { border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
                .section { margin-bottom: 20px; }
                .label { font-weight: bold; color: #333; }
                .results { background: #f5f5f5; padding: 15px; border-radius: 5px; }
                .interpretation { background: #e8f4fd; padding: 15px; border-radius: 5px; border-left: 4px solid #2196F3; }
              </style>
            </head>
            <body>
              <div class="header">
                <h1>TEST RESULT REVIEW</h1>
                <p><span class="label">Lab:</span> ${result.labName}</p>
                <p><span class="label">Date:</span> ${new Date(result.date).toLocaleDateString()}</p>
              </div>
              
              <div class="section">
                <h2>Patient Information</h2>
                <p><span class="label">Name:</span> ${result.patientName}</p>
                <p><span class="label">Patient ID:</span> ${result.patientId}</p>
              </div>
              
              <div class="section">
                <h2>Test: ${result.testName}</h2>
              </div>
              
              <div class="section">
                <h3>Results:</h3>
                <div class="results">
                  <pre>${result.results}</pre>
                </div>
              </div>
              
              <div class="section">
                <h3>Clinical Interpretation:</h3>
                <div class="interpretation">
                  ${result.interpretation}
                </div>
              </div>
              
              ${
                result.additionalNotes
                  ? `
              <div class="section">
                <h3>Additional Notes:</h3>
                <p>${result.additionalNotes}</p>
              </div>
              `
                  : ""
              }
              
              <div class="section" style="margin-top: 40px; border-top: 1px solid #ccc; padding-top: 20px;">
                <p><small>Report generated on: ${new Date().toLocaleString()}</small></p>
              </div>
            </body>
          </html>
        `)
        reportWindow.document.close()
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
      {/* Enhanced Header */}
      <div className="bg-white shadow-lg border-b border-green-200">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
                <Stethoscope className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Doctor Dashboard</h1>
                <p className="text-green-600 font-medium">Welcome, {user.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 px-3 py-1">
                Doctor ID: {user.fhirId}
              </Badge>
              {notifications.filter((n) => n.status === "unread").length > 0 && (
                <Badge className="bg-red-500 text-white shadow-lg animate-pulse">
                  <Bell className="w-3 h-3 mr-1" />
                  {notifications.filter((n) => n.status === "unread").length} New
                </Badge>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={onLogout}
                className="hover:bg-red-50 hover:text-red-600 hover:border-red-200"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="requests" className="space-y-8">
          <TabsList className="grid w-full grid-cols-5 bg-white shadow-lg rounded-xl p-2">
            <TabsTrigger
              value="requests"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-blue-600 data-[state=active]:text-white"
            >
              Patient Requests
            </TabsTrigger>
            <TabsTrigger
              value="results"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-blue-600 data-[state=active]:text-white"
            >
              Test Results
            </TabsTrigger>
            <TabsTrigger
              value="labs"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-blue-600 data-[state=active]:text-white"
            >
              Find Labs
            </TabsTrigger>
            <TabsTrigger
              value="prescriptions"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-blue-600 data-[state=active]:text-white"
            >
              Prescriptions
            </TabsTrigger>
            <TabsTrigger
              value="reports"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-blue-600 data-[state=active]:text-white"
            >
              Reports
            </TabsTrigger>
          </TabsList>

          <TabsContent value="requests" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-bold text-gray-800">Patient Requests</h2>
              <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 px-3 py-1">
                {patientRequests.filter((r) => r.status === "pending").length} Pending
              </Badge>
            </div>

            {patientRequests.length === 0 ? (
              <Card className="shadow-xl border-0 bg-gradient-to-r from-blue-50 to-purple-50">
                <CardContent className="pt-8">
                  <div className="text-center py-12">
                    <FileText className="w-16 h-16 text-gray-400 mx-auto mb-6" />
                    <p className="text-xl text-gray-600 mb-2">No patient requests yet</p>
                    <p className="text-gray-500">New patient requests will appear here</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {patientRequests.map((request) => (
                  <Card key={request.id} className="hover:shadow-2xl transition-all duration-300 border-0 bg-white">
                    <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-t-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-xl text-gray-800">{request.patientName}</CardTitle>
                          <CardDescription className="text-gray-600">
                            Request received: {new Date(request.requestDate).toLocaleDateString()}
                          </CardDescription>
                        </div>
                        <div className="flex gap-2">
                          <Badge
                            variant="outline"
                            className={
                              request.severity === "severe"
                                ? "border-red-300 text-red-700 bg-red-50"
                                : request.severity === "moderate"
                                  ? "border-yellow-300 text-yellow-700 bg-yellow-50"
                                  : "border-green-300 text-green-700 bg-green-50"
                            }
                          >
                            {request.severity} severity
                          </Badge>
                          <Badge
                            variant={request.status === "processed" ? "default" : "secondary"}
                            className={request.status === "processed" ? "bg-green-500" : ""}
                          >
                            {request.status}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        {/* Patient Complaint */}
                        <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border-l-4 border-blue-500">
                          <h5 className="font-semibold text-blue-800 mb-2">Patient's Chief Complaint:</h5>
                          <p className="text-blue-700">{request.complaint}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <span className="text-sm text-blue-600 bg-blue-200 px-2 py-1 rounded">
                              Duration: {request.duration}
                            </span>
                            {request.symptoms && request.symptoms.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {request.symptoms.map((symptom: string, index: number) => (
                                  <Badge key={index} variant="outline" className="text-xs bg-blue-100 border-blue-200">
                                    {symptom}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-3">
                          {request.status === "pending" ? (
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedPatient(request)
                                setShowPrescriptionForm(true)
                              }}
                              className="bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white shadow-lg"
                            >
                              <FileText className="w-4 h-4 mr-2" />
                              Prescribe Tests
                            </Button>
                          ) : (
                            <Badge className="bg-green-100 text-green-800 px-3 py-1">Tests Prescribed</Badge>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="results" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-bold text-gray-800">Test Results & Notifications</h2>
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 px-3 py-1">
                {notifications.filter((n) => n.status === "unread").length} Unread
              </Badge>
            </div>

            {notifications.length === 0 ? (
              <Card className="shadow-xl border-0 bg-gradient-to-r from-green-50 to-blue-50">
                <CardContent className="pt-8">
                  <div className="text-center py-12">
                    <Bell className="w-16 h-16 text-gray-400 mx-auto mb-6" />
                    <p className="text-xl text-gray-600 mb-2">No test result notifications yet</p>
                    <p className="text-gray-500">Test results will appear here when available</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {notifications.map((notification) => (
                  <Card
                    key={notification.id}
                    className="hover:shadow-2xl transition-all duration-300 border-0 bg-white"
                  >
                    <CardHeader className="bg-gradient-to-r from-green-50 to-blue-50 rounded-t-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-xl flex items-center gap-3">
                            <Bell className="w-6 h-6 text-blue-600" />
                            {notification.patientName} - {notification.testName}
                          </CardTitle>
                          <CardDescription className="text-gray-600">
                            Results from {notification.labName} • {new Date(notification.date).toLocaleDateString()}
                          </CardDescription>
                        </div>
                        <div className="flex gap-2">
                          <Badge
                            variant={notification.status === "unread" ? "default" : "secondary"}
                            className={notification.status === "unread" ? "bg-blue-500 text-white" : ""}
                          >
                            {notification.status}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border-l-4 border-green-500">
                          <h5 className="font-semibold text-green-800 mb-2">Test Results Available:</h5>
                          <p className="text-green-700">{notification.message}</p>
                        </div>

                        <div className="flex gap-3">
                          <Button
                            size="sm"
                            onClick={() => viewTestResult(notification)}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            View Results
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedResult(notification)
                              setShowFollowUpForm(true)
                            }}
                            className="hover:bg-purple-50 hover:border-purple-200"
                          >
                            <Calendar className="w-4 h-4 mr-2" />
                            Schedule Follow-up
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedResult(notification)
                              setShowMedicineForm(true)
                            }}
                            className="hover:bg-green-50 hover:border-green-200"
                          >
                            <Pill className="w-4 h-4 mr-2" />
                            Prescribe Medicine
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="labs" className="space-y-6">
            <div className="flex items-center gap-3 mb-6">
              <MapPin className="w-8 h-8 text-green-600" />
              <h2 className="text-3xl font-bold text-gray-800">Find Pathology Labs for Patients</h2>
            </div>
            <div className="bg-white rounded-xl shadow-xl p-6">
              <MapIntegration onLabSelect={handleLabSelect} showLabSelection={true} />
            </div>
          </TabsContent>

          <TabsContent value="prescriptions" className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-800">Recent Prescriptions</h2>
            <Card className="shadow-xl border-0 bg-gradient-to-r from-purple-50 to-pink-50">
              <CardContent className="pt-8">
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-gray-400 mx-auto mb-6" />
                  <p className="text-xl text-gray-600">Prescription history will appear here</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports" className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-800">Patient Reports</h2>
            <Card className="shadow-xl border-0 bg-gradient-to-r from-indigo-50 to-cyan-50">
              <CardContent className="pt-8">
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-gray-400 mx-auto mb-6" />
                  <p className="text-xl text-gray-600">Patient reports will appear here</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Medicine Prescription Form Modal */}
      {showMedicineForm && selectedResult && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <CardHeader className="bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-t-lg">
              <CardTitle className="flex items-center gap-2">
                <Pill className="w-6 h-6" />
                Prescribe Medicines
              </CardTitle>
              <CardDescription className="text-green-100">
                Prescribe medicines for {selectedResult.patientName}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">
                <h5 className="font-semibold text-blue-800 mb-2">Test Results Summary:</h5>
                <p className="text-blue-700">{selectedResult.testName} results are available for review</p>
              </div>

              {/* Add Medicine Form */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-4">Add Medicine</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="medicine-name">Medicine Name *</Label>
                    <Select onValueChange={(value) => setCurrentMedicine({ ...currentMedicine, name: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select medicine" />
                      </SelectTrigger>
                      <SelectContent>
                        {commonMedicines.map((medicine) => (
                          <SelectItem key={medicine} value={medicine}>
                            {medicine}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="dosage">Dosage *</Label>
                    <Input
                      id="dosage"
                      value={currentMedicine.dosage}
                      onChange={(e) => setCurrentMedicine({ ...currentMedicine, dosage: e.target.value })}
                      placeholder="e.g., 500mg, 1 tablet"
                    />
                  </div>
                  <div>
                    <Label htmlFor="frequency">Frequency *</Label>
                    <Select onValueChange={(value) => setCurrentMedicine({ ...currentMedicine, frequency: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Once daily">Once daily</SelectItem>
                        <SelectItem value="Twice daily">Twice daily</SelectItem>
                        <SelectItem value="Three times daily">Three times daily</SelectItem>
                        <SelectItem value="Four times daily">Four times daily</SelectItem>
                        <SelectItem value="As needed">As needed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="duration">Duration *</Label>
                    <Select onValueChange={(value) => setCurrentMedicine({ ...currentMedicine, duration: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select duration" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="3 days">3 days</SelectItem>
                        <SelectItem value="5 days">5 days</SelectItem>
                        <SelectItem value="7 days">7 days</SelectItem>
                        <SelectItem value="10 days">10 days</SelectItem>
                        <SelectItem value="14 days">14 days</SelectItem>
                        <SelectItem value="1 month">1 month</SelectItem>
                        <SelectItem value="3 months">3 months</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="mt-4">
                  <Label htmlFor="instructions">Instructions</Label>
                  <Textarea
                    id="instructions"
                    value={currentMedicine.instructions}
                    onChange={(e) => setCurrentMedicine({ ...currentMedicine, instructions: e.target.value })}
                    placeholder="Special instructions (e.g., take with food, before meals, etc.)"
                    rows={2}
                  />
                </div>
                <Button onClick={handleAddMedicine} className="mt-4 bg-green-600 hover:bg-green-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Medicine
                </Button>
              </div>

              {/* Medicine List */}
              {medicines.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-4">Prescribed Medicines</h4>
                  <div className="space-y-3">
                    {medicines.map((medicine, index) => (
                      <div
                        key={index}
                        className="bg-white p-4 rounded-lg border border-gray-200 flex justify-between items-start"
                      >
                        <div className="flex-1">
                          <h5 className="font-medium text-gray-800">{medicine.name}</h5>
                          <p className="text-sm text-gray-600">
                            {medicine.dosage} • {medicine.frequency} • {medicine.duration}
                          </p>
                          {medicine.instructions && (
                            <p className="text-sm text-blue-600 mt-1">{medicine.instructions}</p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRemoveMedicine(index)}
                          className="text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handlePrescribeMedicines}
                  className="flex-1 bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700"
                >
                  <Pill className="w-4 h-4 mr-2" />
                  Prescribe Medicines
                </Button>
                <Button variant="outline" onClick={() => setShowMedicineForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Existing modals remain the same but with enhanced styling */}
      {/* Prescription Form Modal */}
      {showPrescriptionForm && selectedPatient && !showLabSelection && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <CardHeader className="bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-t-lg">
              <CardTitle>Prescribe Tests for {selectedPatient.patientName}</CardTitle>
              <CardDescription className="text-green-100">
                Review patient complaint and prescribe appropriate tests
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Patient Information */}
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border-l-4 border-blue-500">
                <h4 className="font-semibold text-blue-800 mb-3">Patient Information & Complaint</h4>
                <div className="text-sm space-y-2">
                  <p>
                    <strong>Name:</strong> {selectedPatient.patientName}
                  </p>
                  <p>
                    <strong>Complaint:</strong> {selectedPatient.complaint}
                  </p>
                  <p>
                    <strong>Duration:</strong> {selectedPatient.duration}
                  </p>
                  <p>
                    <strong>Severity:</strong> {selectedPatient.severity}
                  </p>
                  {selectedPatient.symptoms && selectedPatient.symptoms.length > 0 && (
                    <div>
                      <strong>Symptoms:</strong>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedPatient.symptoms.map((symptom: string, index: number) => (
                          <Badge key={index} variant="outline" className="text-xs bg-blue-100 border-blue-200">
                            {symptom}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Test Selection */}
              <div>
                <Label className="text-lg font-semibold">Select Tests to Prescribe</Label>
                <div className="grid grid-cols-2 gap-3 mt-3 max-h-64 overflow-y-auto border rounded-lg p-4 bg-gray-50">
                  {availableTests.map((test) => (
                    <div key={test} className="flex items-center space-x-2">
                      <Checkbox
                        id={test}
                        checked={selectedTests.includes(test)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedTests([...selectedTests, test])
                          } else {
                            setSelectedTests(selectedTests.filter((t) => t !== test))
                          }
                        }}
                      />
                      <Label htmlFor={test} className="text-sm">
                        {test}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Clinical Reasoning */}
              <div>
                <Label htmlFor="clinical-reasoning" className="text-lg font-semibold">
                  Clinical Reasoning *
                </Label>
                <Textarea
                  id="clinical-reasoning"
                  value={clinicalReasoning}
                  onChange={(e) => setClinicalReasoning(e.target.value)}
                  placeholder="Explain why these tests are necessary based on the patient's complaint and symptoms..."
                  rows={4}
                  required
                  className="mt-2"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handlePrescribeTests}
                  className="flex-1 bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700"
                >
                  Next: Select Lab
                </Button>
                <Button variant="outline" onClick={() => setShowPrescriptionForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Lab Selection Modal */}
      {showLabSelection && selectedPatient && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-7xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <CardHeader className="bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-t-lg">
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-6 h-6" />
                Select Lab for {selectedPatient.patientName}
              </CardTitle>
              <CardDescription className="text-orange-100">
                Choose a nearby lab to send the test request
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Prescription Summary */}
              <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border-l-4 border-green-500">
                <h4 className="font-semibold text-green-800 mb-3">Prescription Summary</h4>
                <div className="text-sm text-green-700 space-y-1">
                  <p>
                    <strong>Patient:</strong> {selectedPatient.patientName}
                  </p>
                  <p>
                    <strong>Tests:</strong> {selectedTests.join(", ")}
                  </p>
                  <p>
                    <strong>Clinical Reasoning:</strong> {clinicalReasoning}
                  </p>
                </div>
              </div>

              {/* Map Integration */}
              <MapIntegration onLabSelect={handleLabSelect} showLabSelection={true} />

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleSendToLab}
                  className="flex-1 bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700"
                  disabled={!selectedLab}
                >
                  <Send className="w-4 h-4 mr-2" />
                  Send Request to {selectedLab?.name || "Selected Lab"}
                </Button>
                <Button variant="outline" onClick={() => setShowLabSelection(false)}>
                  Back
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Follow-up Form Modal */}
      {showFollowUpForm && selectedResult && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <CardHeader className="bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-t-lg">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-6 h-6" />
                Schedule Follow-up Appointment
              </CardTitle>
              <CardDescription className="text-purple-100">
                Schedule follow-up for {selectedResult.patientName}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border-l-4 border-blue-500">
                <h5 className="font-semibold text-blue-800 mb-2">Test Results Summary:</h5>
                <p className="text-blue-700">{selectedResult.testName} results are available for review</p>
              </div>

              <div>
                <Label htmlFor="reason" className="text-lg font-semibold">
                  Reason for Follow-up *
                </Label>
                <Textarea
                  id="reason"
                  value={followUpData.reason}
                  onChange={(e) => setFollowUpData({ ...followUpData, reason: e.target.value })}
                  placeholder="Explain why a follow-up is needed based on the test results..."
                  rows={3}
                  required
                  className="mt-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date" className="font-semibold">
                    Appointment Date *
                  </Label>
                  <Input
                    id="date"
                    type="date"
                    value={followUpData.appointmentDate}
                    onChange={(e) => setFollowUpData({ ...followUpData, appointmentDate: e.target.value })}
                    min={new Date().toISOString().split("T")[0]}
                    required
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="time" className="font-semibold">
                    Appointment Time *
                  </Label>
                  <Input
                    id="time"
                    type="time"
                    value={followUpData.appointmentTime}
                    onChange={(e) => setFollowUpData({ ...followUpData, appointmentTime: e.target.value })}
                    required
                    className="mt-2"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="instructions" className="font-semibold">
                  Instructions for Patient
                </Label>
                <Textarea
                  id="instructions"
                  value={followUpData.instructions}
                  onChange={(e) => setFollowUpData({ ...followUpData, instructions: e.target.value })}
                  placeholder="Any specific instructions or preparations for the follow-up visit..."
                  rows={2}
                  className="mt-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="location" className="font-semibold">
                    Location
                  </Label>
                  <Input
                    id="location"
                    value={followUpData.location}
                    onChange={(e) => setFollowUpData({ ...followUpData, location: e.target.value })}
                    placeholder="Doctor's office, clinic, etc."
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="duration" className="font-semibold">
                    Duration
                  </Label>
                  <Select
                    value={followUpData.duration}
                    onValueChange={(value) => setFollowUpData({ ...followUpData, duration: value })}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15 minutes">15 minutes</SelectItem>
                      <SelectItem value="30 minutes">30 minutes</SelectItem>
                      <SelectItem value="45 minutes">45 minutes</SelectItem>
                      <SelectItem value="1 hour">1 hour</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleScheduleFollowUp}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700"
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  Schedule Follow-up
                </Button>
                <Button variant="outline" onClick={() => setShowFollowUpForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
