"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FlaskConical, Clock, CheckCircle, LogOut, User, X, Upload, FileText, Send } from "lucide-react"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface LabDashboardProps {
  user: any
  onLogout: () => void
}

export function LabDashboard({ user, onLogout }: LabDashboardProps) {
  const [labRequests, setLabRequests] = useState<any[]>([])
  const [selectedRequest, setSelectedRequest] = useState<any>(null)
  const [showResultForm, setShowResultForm] = useState(false)
  const [testResults, setTestResults] = useState("")
  const [interpretation, setInterpretation] = useState("")
  const [additionalNotes, setAdditionalNotes] = useState("")

  useEffect(() => {
    // Load lab requests for this lab
    const allRequests = JSON.parse(localStorage.getItem("labRequests") || "[]")
    const thisLabRequests = allRequests.filter((r: any) => r.labId === user.id)
    setLabRequests(thisLabRequests)
  }, [user.id])

  const handleAcceptRequest = (request: any) => {
    // Update request status to accepted
    const updatedRequests = labRequests.map((req) => (req.id === request.id ? { ...req, status: "accepted" } : req))
    setLabRequests(updatedRequests)

    // Update in localStorage
    const allRequests = JSON.parse(localStorage.getItem("labRequests") || "[]")
    const updatedAllRequests = allRequests.map((req: any) =>
      req.id === request.id ? { ...req, status: "accepted" } : req,
    )
    localStorage.setItem("labRequests", JSON.stringify(updatedAllRequests))

    toast.success("Test request accepted")
  }

  const handleRejectRequest = (request: any) => {
    // Update request status to rejected
    const updatedRequests = labRequests.map((req) => (req.id === request.id ? { ...req, status: "rejected" } : req))
    setLabRequests(updatedRequests)

    // Update in localStorage
    const allRequests = JSON.parse(localStorage.getItem("labRequests") || "[]")
    const updatedAllRequests = allRequests.map((req: any) =>
      req.id === request.id ? { ...req, status: "rejected" } : req,
    )
    localStorage.setItem("labRequests", JSON.stringify(updatedAllRequests))

    toast.success("Test request rejected")
  }

  const handleStartProcessing = (request: any) => {
    // Update request status to in-progress
    const updatedRequests = labRequests.map((req) => (req.id === request.id ? { ...req, status: "in-progress" } : req))
    setLabRequests(updatedRequests)

    // Update in localStorage
    const allRequests = JSON.parse(localStorage.getItem("labRequests") || "[]")
    const updatedAllRequests = allRequests.map((req: any) =>
      req.id === request.id ? { ...req, status: "in-progress" } : req,
    )
    localStorage.setItem("labRequests", JSON.stringify(updatedAllRequests))

    toast.success("Test processing started")
  }

  const sendEmailNotification = async (patientEmail: string, patientName: string, testResult: any) => {
    // Mock email sending - in production, this would call the email service
    try {
      // Simulate email sending delay
      await new Promise((resolve) => setTimeout(resolve, 1000))

      console.log("Email sent to:", patientEmail)
      console.log("Test Result:", testResult)

      return true
    } catch (error) {
      console.error("Failed to send email:", error)
      return false
    }
  }

  const handleUploadResults = async () => {
    if (!testResults.trim()) {
      toast.error("Please enter test results")
      return
    }
    if (!interpretation.trim()) {
      toast.error("Please provide clinical interpretation")
      return
    }

    // Get patient information
    const allPatients = JSON.parse(localStorage.getItem("patients") || "[]")
    const patient = allPatients.find((p: any) => p.id === selectedRequest.patientId)

    // Create test result record
    const result = {
      id: `result-${Date.now()}`,
      requestId: selectedRequest.id,
      patientId: selectedRequest.patientId,
      patientName: selectedRequest.patientName,
      labId: user.id,
      labName: user.name,
      testName: selectedRequest.tests.join(", "),
      results: testResults,
      interpretation,
      additionalNotes,
      date: new Date().toISOString(),
      status: "completed",
      doctorId: selectedRequest.doctorId || null,
      doctorName: selectedRequest.doctorName || null,
    }

    // Save test result
    const existingResults = JSON.parse(localStorage.getItem("testResults") || "[]")
    existingResults.push(result)
    localStorage.setItem("testResults", JSON.stringify(existingResults))

    // Send email to patient if email exists
    if (patient?.email) {
      const emailSent = await sendEmailNotification(patient.email, patient.name, result)
      if (emailSent) {
        toast.success("Test results uploaded and email sent to patient!")
      } else {
        toast.success("Test results uploaded! (Email sending failed)")
      }
    } else {
      toast.success("Test results uploaded!")
    }

    // Create doctor notification
    if (selectedRequest.doctorId) {
      const doctorNotification = {
        id: `notification-${Date.now()}`,
        doctorId: selectedRequest.doctorId,
        doctorName: selectedRequest.doctorName,
        patientId: selectedRequest.patientId,
        patientName: selectedRequest.patientName,
        resultId: result.id,
        testName: selectedRequest.tests.join(", "),
        labName: user.name,
        message: `Test results are ready for ${selectedRequest.patientName}`,
        type: "test_result",
        status: "unread",
        date: new Date().toISOString(),
      }

      const existingNotifications = JSON.parse(localStorage.getItem("doctorNotifications") || "[]")
      existingNotifications.push(doctorNotification)
      localStorage.setItem("doctorNotifications", JSON.stringify(existingNotifications))
    }

    // Update request status to completed
    const updatedRequests = labRequests.map((req) =>
      req.id === selectedRequest.id ? { ...req, status: "completed" } : req,
    )
    setLabRequests(updatedRequests)

    // Update in localStorage
    const allRequests = JSON.parse(localStorage.getItem("labRequests") || "[]")
    const updatedAllRequests = allRequests.map((req: any) =>
      req.id === selectedRequest.id ? { ...req, status: "completed" } : req,
    )
    localStorage.setItem("labRequests", JSON.stringify(updatedAllRequests))

    // Reset form
    setShowResultForm(false)
    setSelectedRequest(null)
    setTestResults("")
    setInterpretation("")
    setAdditionalNotes("")
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="w-4 h-4" />
      case "accepted":
      case "in-progress":
        return <FlaskConical className="w-4 h-4" />
      case "completed":
        return <CheckCircle className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "accepted":
        return "bg-blue-100 text-blue-800"
      case "in-progress":
        return "bg-purple-100 text-purple-800"
      case "completed":
        return "bg-green-100 text-green-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
              <FlaskConical className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h1 className="text-xl font-semibold">Lab Dashboard</h1>
              <p className="text-sm text-gray-600">Welcome, {user.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-purple-50 text-purple-700">
              Lab ID: {user.fhirId}
            </Badge>
            <Button variant="outline" size="sm" onClick={onLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="requests" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="requests">Test Requests</TabsTrigger>
            <TabsTrigger value="in-progress">In Progress</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>

          <TabsContent value="requests" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Incoming Test Requests</h2>
              <Badge variant="outline">{labRequests.filter((r) => r.status === "pending").length} Pending</Badge>
            </div>

            {labRequests.filter((r) => r.status === "pending").length === 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-8">
                    <FlaskConical className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No pending test requests</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {labRequests
                  .filter((req) => req.status === "pending")
                  .map((request) => (
                    <Card key={request.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg flex items-center gap-2">
                              <User className="w-5 h-5" />
                              {request.patientName}
                            </CardTitle>
                            <CardDescription>
                              Requested by {request.doctorName} • {new Date(request.requestDate).toLocaleDateString()}
                            </CardDescription>
                          </div>
                          <Badge className={getStatusColor(request.status)}>
                            {getStatusIcon(request.status)}
                            {request.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {/* Original Complaint */}
                          <div className="bg-blue-50 p-3 rounded-md">
                            <h5 className="font-medium text-blue-800 mb-1">Patient's Original Complaint:</h5>
                            <p className="text-sm text-blue-700">{request.originalComplaint}</p>
                          </div>

                          {/* Clinical Reasoning */}
                          <div className="bg-yellow-50 p-3 rounded-md">
                            <h5 className="font-medium text-yellow-800 mb-1">Doctor's Clinical Reasoning:</h5>
                            <p className="text-sm text-yellow-700">{request.clinicalReasoning}</p>
                          </div>

                          {/* Requested Tests */}
                          <div>
                            <h4 className="font-medium mb-2">Requested Tests:</h4>
                            <div className="flex flex-wrap gap-2">
                              {request.tests.map((test: string, index: number) => (
                                <Badge key={index} variant="outline">
                                  {test}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleAcceptRequest(request)}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Accept Request
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRejectRequest(request)}
                              className="border-red-200 text-red-700 hover:bg-red-50"
                            >
                              <X className="w-4 h-4 mr-2" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="in-progress" className="space-y-4">
            <h2 className="text-2xl font-bold">Tests In Progress</h2>

            {labRequests.filter((r) => r.status === "accepted" || r.status === "in-progress").length === 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-8">
                    <FlaskConical className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No tests in progress</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {labRequests
                  .filter((req) => req.status === "accepted" || req.status === "in-progress")
                  .map((request) => (
                    <Card key={request.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg flex items-center gap-2">
                              <User className="w-5 h-5" />
                              {request.patientName}
                            </CardTitle>
                            <CardDescription>Requested by {request.doctorName}</CardDescription>
                          </div>
                          <Badge className={getStatusColor(request.status)}>
                            {getStatusIcon(request.status)}
                            {request.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div>
                            <h4 className="font-medium mb-2">Tests to Process:</h4>
                            <div className="flex flex-wrap gap-2">
                              {request.tests.map((test: string, index: number) => (
                                <Badge key={index} variant="outline">
                                  {test}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          <div className="flex gap-2">
                            {request.status === "accepted" && (
                              <Button size="sm" onClick={() => handleStartProcessing(request)}>
                                <FlaskConical className="w-4 h-4 mr-2" />
                                Start Processing
                              </Button>
                            )}
                            {request.status === "in-progress" && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedRequest(request)
                                  setShowResultForm(true)
                                }}
                              >
                                <Upload className="w-4 h-4 mr-2" />
                                Upload Results
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            <h2 className="text-2xl font-bold">Completed Tests</h2>

            {labRequests.filter((r) => r.status === "completed").length === 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-8">
                    <CheckCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No completed tests yet</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {labRequests
                  .filter((req) => req.status === "completed")
                  .map((request) => (
                    <Card key={request.id}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg flex items-center gap-2">
                              <User className="w-5 h-5" />
                              {request.patientName}
                            </CardTitle>
                            <CardDescription>
                              Completed • {new Date(request.requestDate).toLocaleDateString()}
                            </CardDescription>
                          </div>
                          <Badge className={getStatusColor(request.status)}>
                            {getStatusIcon(request.status)}
                            {request.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div>
                            <h4 className="font-medium mb-2">Completed Tests:</h4>
                            <div className="flex flex-wrap gap-2">
                              {request.tests.map((test: string, index: number) => (
                                <Badge key={index} variant="outline">
                                  {test}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          <div className="bg-green-50 p-3 rounded-md">
                            <p className="text-sm text-green-800">
                              ✅ Results uploaded and sent to both doctor and patient via email
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="reports" className="space-y-4">
            <h2 className="text-2xl font-bold">Lab Reports</h2>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Lab analytics and reports coming soon</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Results Upload Form Modal */}
      {showResultForm && selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>Upload Test Results</CardTitle>
              <CardDescription>Upload results for {selectedRequest.patientName}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Test Information</Label>
                <div className="bg-gray-50 p-3 rounded-md">
                  <p>
                    <strong>Patient:</strong> {selectedRequest.patientName}
                  </p>
                  <p>
                    <strong>Tests:</strong> {selectedRequest.tests.join(", ")}
                  </p>
                  <p>
                    <strong>Doctor:</strong> {selectedRequest.doctorName}
                  </p>
                </div>
              </div>

              <div>
                <Label htmlFor="results">Test Results *</Label>
                <Textarea
                  id="results"
                  value={testResults}
                  onChange={(e) => setTestResults(e.target.value)}
                  placeholder="Enter detailed test results, values, and observations..."
                  rows={6}
                  required
                />
              </div>

              <div>
                <Label htmlFor="interpretation">Clinical Interpretation *</Label>
                <Select onValueChange={setInterpretation}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select interpretation" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Normal - Within reference range">Normal - Within reference range</SelectItem>
                    <SelectItem value="Abnormal - Outside reference range">
                      Abnormal - Outside reference range
                    </SelectItem>
                    <SelectItem value="Critical - Requires immediate attention">
                      Critical - Requires immediate attention
                    </SelectItem>
                    <SelectItem value="Borderline - Monitor closely">Borderline - Monitor closely</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="Any additional notes, recommendations, or follow-up instructions..."
                  rows={3}
                />
              </div>

              <div className="bg-blue-50 p-3 rounded-md">
                <p className="text-sm text-blue-800">
                  📤 Results will be automatically sent to both the doctor and patient via email upon upload
                </p>
              </div>

              <div className="flex gap-2 pt-4">
                <Button onClick={handleUploadResults} className="flex-1">
                  <Send className="w-4 h-4 mr-2" />
                  Upload & Send Results
                </Button>
                <Button variant="outline" onClick={() => setShowResultForm(false)}>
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
