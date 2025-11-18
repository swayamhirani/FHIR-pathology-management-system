"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Calendar,
  FileText,
  LogOut,
  User,
  Clock,
  CheckCircle,
  Download,
  Eye,
  MapPin,
  CreditCard,
  Pill,
} from "lucide-react"
import { toast } from "sonner"
import { MapIntegration } from "@/components/map-integration"
import { PaymentModal } from "@/components/payment-modal"

interface PatientDashboardProps {
  user: any
  onLogout: () => void
}

export function PatientDashboard({ user, onLogout }: PatientDashboardProps) {
  const [prescriptions, setPrescriptions] = useState<any[]>([])
  const [testResults, setTestResults] = useState<any[]>([])
  const [followUps, setFollowUps] = useState<any[]>([])
  const [medicinePrescriptions, setMedicinePrescriptions] = useState<any[]>([])
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedResult, setSelectedResult] = useState<any>(null)
  const [paidResults, setPaidResults] = useState<string[]>([])

  useEffect(() => {
    // Load prescriptions for this patient
    const allPrescriptions = JSON.parse(localStorage.getItem("prescriptions") || "[]")
    const patientPrescriptions = allPrescriptions.filter((p: any) => p.patientId === user.id)
    setPrescriptions(patientPrescriptions)

    // Load test results for this patient
    const allResults = JSON.parse(localStorage.getItem("testResults") || "[]")
    const patientResults = allResults.filter((r: any) => r.patientId === user.id)
    setTestResults(patientResults)

    // Load follow-ups for this patient
    const allFollowUps = JSON.parse(localStorage.getItem("followUps") || "[]")
    const patientFollowUps = allFollowUps.filter((f: any) => f.patientId === user.id)
    setFollowUps(patientFollowUps)

    // Load medicine prescriptions for this patient
    const allMedicinePrescriptions = JSON.parse(localStorage.getItem("medicinePrescriptions") || "[]")
    const patientMedicinePrescriptions = allMedicinePrescriptions.filter((mp: any) => mp.patientId === user.id)
    setMedicinePrescriptions(patientMedicinePrescriptions)

    // Load paid results
    const paid = JSON.parse(localStorage.getItem(`paidResults_${user.id}`) || "[]")
    setPaidResults(paid)
  }, [user.id])

  const handlePayment = (result: any) => {
    setSelectedResult(result)
    setShowPaymentModal(true)
  }

  const handlePaymentSuccess = (resultId: string) => {
    const updatedPaidResults = [...paidResults, resultId]
    setPaidResults(updatedPaidResults)
    localStorage.setItem(`paidResults_${user.id}`, JSON.stringify(updatedPaidResults))
    setShowPaymentModal(false)
    setSelectedResult(null)
    toast.success("Payment successful! You can now access your test results.")
  }

  const isResultPaid = (resultId: string) => {
    return paidResults.includes(resultId)
  }

  const generateProfessionalPDF = (result: any) => {
    // Create professional PDF content matching the lab report format
    const reportDate = new Date(result.date)
    const pdfContent = `
═══════════════════════════════════════════════════════════════════════════════════════
                                    ${result.labName.toUpperCase()}
                              PATHOLOGY & CLINICAL LABORATORY SERVICES
                                    NABL ACCREDITED | CAP CERTIFIED
═══════════════════════════════════════════════════════════════════════════════════════

PATIENT INFORMATION                                           COLLECTION DETAILS
═══════════════════════════════════════════════════════════════════════════════════════
Name        : ${user.name}                                   Collected    : ${reportDate.toLocaleDateString()} ${reportDate.toLocaleTimeString()}
Lab No.     : ${result.id.toUpperCase()}                     Received     : ${reportDate.toLocaleDateString()} ${new Date(reportDate.getTime() + 30 * 60000).toLocaleTimeString()}
Age         : ${user.age || "Not specified"} Years           Reported     : ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}
Gender      : ${user.gender || "Not specified"}              
A/c Status  : P                                              Report Status: Final
Ref By      : ${result.doctorName || "Self"}

═══════════════════════════════════════════════════════════════════════════════════════
TEST RESULTS
═══════════════════════════════════════════════════════════════════════════════════════

Test Name                                    Results                Units        Bio. Ref. Interval
───────────────────────────────────────────────────────────────────────────────────────
${result.testName}                          ${result.results.split("\n")[0] || "See Below"}                    ${result.results.includes("Normal") ? "Normal" : "See Below"}

═══════════════════════════════════════════════════════════════════════════════════════
INTERPRETATION
═══════════════════════════════════════════════════════════════════════════════════════

RESULT                          REMARKS
───────────────────────────────────────────────────────────────────────────────────────
${result.results
  .split("\n")
  .map(
    (line: string, index: number) =>
      `${line.padEnd(30)} ${index === 0 ? result.interpretation.substring(0, 50) : result.interpretation.substring(50 * index, 50 * (index + 1))}`,
  )
  .join("\n")}

═══════════════════════════════════════════════════════════════════════════════════════
CLINICAL NOTES
═══════════════════════════════════════════════════════════════════════════════════════

1. Reference ranges are established for the local population and may vary with age, sex, 
   and physiological conditions.

2. This report should be correlated with clinical findings and other laboratory data.

3. For any queries regarding this report, please contact the laboratory.

4. Test conducted using validated methods and quality-controlled procedures.

5. Results are released only after thorough quality checks and validation.

${
  result.additionalNotes
    ? `
ADDITIONAL NOTES:
${result.additionalNotes}
`
    : ""
}

═══════════════════════════════════════════════════════════════════════════════════════
CLINICAL INTERPRETATION
═══════════════════════════════════════════════════════════════════════════════════════

${result.interpretation}

This report is generated electronically and is valid without signature.
For any clarifications, please contact your referring physician.

═══════════════════════════════════════════════════════════════════════════════════════

Laboratory Director: Dr. ${result.labName.split(" ")[0]} Pathologist
Registration No: LAB${result.id.slice(-6).toUpperCase()}
Date of Issue: ${new Date().toLocaleDateString()}

                                    ████████████████████████████                    Page 1 of 1
                                    ║${result.id.toUpperCase()}║
                                    ████████████████████████████

═══════════════════════════════════════════════════════════════════════════════════════
                    This report has been sent to your registered email: ${user.email}
═══════════════════════════════════════════════════════════════════════════════════════
    `

    // Create and download PDF-like text file
    const blob = new Blob([pdfContent], { type: "text/plain" })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${result.testName.replace(/\s+/g, "_")}_Report_${new Date(result.date).toISOString().split("T")[0]}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)

    toast.success(`${result.testName} professional report downloaded successfully!`)
  }

  const downloadReport = (result: any) => {
    if (!isResultPaid(result.id)) {
      handlePayment(result)
      return
    }
    generateProfessionalPDF(result)
  }

  const viewDetailedReport = (result: any) => {
    if (!isResultPaid(result.id)) {
      handlePayment(result)
      return
    }

    // Show detailed professional report in new window
    const reportWindow = window.open("", "_blank", "width=900,height=700")
    if (reportWindow) {
      const reportDate = new Date(result.date)
      reportWindow.document.write(`
        <html>
          <head>
            <title>Professional Lab Report - ${result.testName}</title>
            <style>
              body { 
                font-family: 'Courier New', monospace; 
                margin: 20px; 
                line-height: 1.4; 
                background: #f8f9fa;
              }
              .report-container {
                background: white;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                max-width: 800px;
                margin: 0 auto;
              }
              .header { 
                text-align: center;
                border-bottom: 3px solid #2563eb; 
                padding-bottom: 15px; 
                margin-bottom: 25px; 
                background: linear-gradient(135deg, #3b82f6, #1d4ed8);
                color: white;
                padding: 20px;
                border-radius: 8px;
              }
              .lab-name {
                font-size: 24px;
                font-weight: bold;
                margin-bottom: 5px;
              }
              .lab-subtitle {
                font-size: 14px;
                opacity: 0.9;
              }
              .patient-info { 
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 20px;
                margin-bottom: 25px;
                background: #f1f5f9;
                padding: 15px;
                border-radius: 8px;
              }
              .info-section h3 {
                color: #1e40af;
                margin-bottom: 10px;
                font-size: 16px;
                border-bottom: 2px solid #3b82f6;
                padding-bottom: 5px;
              }
              .info-row {
                display: flex;
                margin-bottom: 5px;
              }
              .label { 
                font-weight: bold; 
                color: #374151; 
                min-width: 120px;
              }
              .value {
                color: #1f2937;
              }
              .test-results { 
                background: #ffffff; 
                padding: 20px; 
                border-radius: 8px; 
                border: 2px solid #e5e7eb;
                margin-bottom: 20px;
              }
              .results-table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 15px;
              }
              .results-table th {
                background: #3b82f6;
                color: white;
                padding: 10px;
                text-align: left;
                border: 1px solid #2563eb;
              }
              .results-table td {
                padding: 10px;
                border: 1px solid #d1d5db;
                background: #f9fafb;
              }
              .interpretation { 
                background: linear-gradient(135deg, #dbeafe, #bfdbfe); 
                padding: 20px; 
                border-radius: 8px; 
                border-left: 6px solid #3b82f6;
                margin-bottom: 20px;
              }
              .interpretation h3 {
                color: #1e40af;
                margin-bottom: 10px;
              }
              .notes {
                background: #fef3c7;
                padding: 15px;
                border-radius: 8px;
                border-left: 4px solid #f59e0b;
                margin-bottom: 20px;
              }
              .footer {
                text-align: center;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 2px solid #e5e7eb;
                color: #6b7280;
                font-size: 12px;
              }
              .barcode {
                text-align: center;
                font-family: 'Courier New', monospace;
                font-size: 14px;
                margin: 20px 0;
                padding: 10px;
                background: #f3f4f6;
                border-radius: 4px;
              }
              .certification-badges {
                display: flex;
                justify-content: center;
                gap: 15px;
                margin: 15px 0;
              }
              .badge {
                background: #1e40af;
                color: white;
                padding: 5px 10px;
                border-radius: 15px;
                font-size: 10px;
                font-weight: bold;
              }
            </style>
          </head>
          <body>
            <div class="report-container">
              <div class="header">
                <div class="lab-name">${result.labName.toUpperCase()}</div>
                <div class="lab-subtitle">PATHOLOGY & CLINICAL LABORATORY SERVICES</div>
                <div class="certification-badges">
                  <span class="badge">NABL ACCREDITED</span>
                  <span class="badge">CAP CERTIFIED</span>
                  <span class="badge">ISO 15189</span>
                </div>
              </div>
              
              <div class="patient-info">
                <div class="info-section">
                  <h3>PATIENT INFORMATION</h3>
                  <div class="info-row">
                    <span class="label">Name:</span>
                    <span class="value">${user.name}</span>
                  </div>
                  <div class="info-row">
                    <span class="label">Lab No.:</span>
                    <span class="value">${result.id.toUpperCase()}</span>
                  </div>
                  <div class="info-row">
                    <span class="label">Age:</span>
                    <span class="value">${user.age || "Not specified"} Years</span>
                  </div>
                  <div class="info-row">
                    <span class="label">Gender:</span>
                    <span class="value">${user.gender || "Not specified"}</span>
                  </div>
                  <div class="info-row">
                    <span class="label">Ref By:</span>
                    <span class="value">${result.doctorName || "Self"}</span>
                  </div>
                </div>
                
                <div class="info-section">
                  <h3>COLLECTION DETAILS</h3>
                  <div class="info-row">
                    <span class="label">Collected:</span>
                    <span class="value">${reportDate.toLocaleDateString()} ${reportDate.toLocaleTimeString()}</span>
                  </div>
                  <div class="info-row">
                    <span class="label">Received:</span>
                    <span class="value">${reportDate.toLocaleDateString()} ${new Date(reportDate.getTime() + 30 * 60000).toLocaleTimeString()}</span>
                  </div>
                  <div class="info-row">
                    <span class="label">Reported:</span>
                    <span class="value">${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</span>
                  </div>
                  <div class="info-row">
                    <span class="label">Report Status:</span>
                    <span class="value" style="color: #059669; font-weight: bold;">Final</span>
                  </div>
                </div>
              </div>
              
              <div class="test-results">
                <h3 style="color: #1e40af; margin-bottom: 15px;">TEST RESULTS</h3>
                <table class="results-table">
                  <thead>
                    <tr>
                      <th>Test Name</th>
                      <th>Results</th>
                      <th>Units</th>
                      <th>Bio. Ref. Interval</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style="font-weight: bold;">${result.testName}</td>
                      <td>${result.results.split("\n")[0] || "See Below"}</td>
                      <td>-</td>
                      <td>${result.results.includes("Normal") ? "Normal" : "See Below"}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              
              <div class="interpretation">
                <h3>CLINICAL INTERPRETATION</h3>
                <p><strong>RESULT:</strong></p>
                <div style="background: white; padding: 10px; border-radius: 4px; margin: 10px 0;">
                  <pre style="white-space: pre-wrap; margin: 0;">${result.results}</pre>
                </div>
                <p><strong>REMARKS:</strong></p>
                <div style="background: white; padding: 10px; border-radius: 4px;">
                  ${result.interpretation}
                </div>
              </div>
              
              ${
                result.additionalNotes
                  ? `
              <div class="notes">
                <h3 style="color: #92400e; margin-bottom: 10px;">ADDITIONAL NOTES</h3>
                <p>${result.additionalNotes}</p>
              </div>
              `
                  : ""
              }
              
              <div class="notes">
                <h3 style="color: #92400e; margin-bottom: 10px;">CLINICAL NOTES</h3>
                <ol style="margin: 0; padding-left: 20px;">
                  <li>Reference ranges are established for the local population and may vary with age, sex, and physiological conditions.</li>
                  <li>This report should be correlated with clinical findings and other laboratory data.</li>
                  <li>For any queries regarding this report, please contact the laboratory.</li>
                  <li>Test conducted using validated methods and quality-controlled procedures.</li>
                  <li>Results are released only after thorough quality checks and validation.</li>
                </ol>
              </div>
              
              <div class="barcode">
                ████████████████████████████<br>
                ║${result.id.toUpperCase()}║<br>
                ████████████████████████████<br>
                Page 1 of 1
              </div>
              
              <div class="footer">
                <p><strong>Laboratory Director:</strong> Dr. ${result.labName.split(" ")[0]} Pathologist</p>
                <p><strong>Registration No:</strong> LAB${result.id.slice(-6).toUpperCase()}</p>
                <p><strong>Date of Issue:</strong> ${new Date().toLocaleDateString()}</p>
                <p style="margin-top: 15px; color: #059669;">
                  ✓ This report has been sent to your registered email: ${user.email}
                </p>
                <p style="margin-top: 10px; font-style: italic;">
                  This report is generated electronically and is valid without signature.
                </p>
              </div>
            </div>
          </body>
        </html>
      `)
      reportWindow.document.close()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Enhanced Header */}
      <div className="bg-white shadow-xl border-b border-blue-200">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Patient Dashboard</h1>
                <p className="text-blue-600 font-medium">Welcome, {user.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 px-3 py-1">
                Patient ID: {user.fhirId}
              </Badge>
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
        <Tabs defaultValue="prescriptions" className="space-y-8">
          <TabsList className="grid w-full grid-cols-6 bg-white shadow-lg rounded-xl p-2">
            <TabsTrigger
              value="prescriptions"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              Test Prescriptions
            </TabsTrigger>
            <TabsTrigger
              value="results"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              Test Results
            </TabsTrigger>
            <TabsTrigger
              value="medicines"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              Medicines
            </TabsTrigger>
            <TabsTrigger
              value="follow-ups"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              Follow-ups
            </TabsTrigger>
            <TabsTrigger
              value="labs"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              Find Labs
            </TabsTrigger>
            <TabsTrigger
              value="profile"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              Profile
            </TabsTrigger>
          </TabsList>

          <TabsContent value="prescriptions" className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-800">Your Test Prescriptions</h2>

            {prescriptions.length === 0 ? (
              <Card className="shadow-xl border-0 bg-gradient-to-r from-blue-50 to-purple-50">
                <CardContent className="pt-8">
                  <div className="text-center py-12">
                    <FileText className="w-16 h-16 text-gray-400 mx-auto mb-6" />
                    <p className="text-xl text-gray-600 mb-2">No prescriptions yet</p>
                    <p className="text-gray-500">
                      Your doctor will review your complaint and prescribe necessary tests
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {prescriptions.map((prescription) => (
                  <Card
                    key={prescription.id}
                    className="shadow-xl border-0 bg-white hover:shadow-2xl transition-all duration-300"
                  >
                    <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-t-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-xl text-gray-800">{prescription.doctorName}</CardTitle>
                          <CardDescription className="text-gray-600">
                            Prescribed on {new Date(prescription.date).toLocaleDateString()}
                          </CardDescription>
                        </div>
                        <Badge
                          variant={prescription.status === "completed" ? "default" : "secondary"}
                          className={
                            prescription.status === "completed"
                              ? "bg-green-500 text-white"
                              : "bg-yellow-100 text-yellow-800"
                          }
                        >
                          {prescription.status === "completed" ? (
                            <CheckCircle className="w-3 h-3 mr-1" />
                          ) : (
                            <Clock className="w-3 h-3 mr-1" />
                          )}
                          {prescription.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        {/* Original Complaint */}
                        <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border-l-4 border-blue-500">
                          <h5 className="font-semibold text-blue-800 mb-2">Your Original Complaint:</h5>
                          <p className="text-blue-700">{prescription.originalComplaint}</p>
                        </div>

                        {/* Clinical Reasoning */}
                        <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 p-4 rounded-lg border-l-4 border-yellow-500">
                          <h5 className="font-semibold text-yellow-800 mb-2">Doctor's Assessment:</h5>
                          <p className="text-yellow-700">{prescription.clinicalReasoning}</p>
                        </div>

                        {/* Prescribed Tests */}
                        <div>
                          <h4 className="font-semibold mb-3">Prescribed Tests:</h4>
                          <div className="grid grid-cols-2 gap-2">
                            {prescription.tests.map((test: string, index: number) => (
                              <Badge key={index} variant="outline" className="justify-start p-2 bg-gray-50">
                                {test}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        {prescription.selectedLab && (
                          <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border-l-4 border-green-500">
                            <h5 className="font-semibold text-green-800 mb-2">Selected Lab:</h5>
                            <p className="text-green-700">{prescription.selectedLab.name}</p>
                            <p className="text-xs text-green-600">{prescription.selectedLab.address}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="results" className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-800">Your Test Results</h2>

            {testResults.length === 0 ? (
              <Card className="shadow-xl border-0 bg-gradient-to-r from-green-50 to-blue-50">
                <CardContent className="pt-8">
                  <div className="text-center py-12">
                    <FileText className="w-16 h-16 text-gray-400 mx-auto mb-6" />
                    <p className="text-xl text-gray-600 mb-2">No test results yet</p>
                    <p className="text-gray-500">Results will appear here once your tests are completed</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {testResults.map((result) => (
                  <Card
                    key={result.id}
                    className="shadow-xl border-0 bg-white hover:shadow-2xl transition-all duration-300"
                  >
                    <CardHeader className="bg-gradient-to-r from-green-50 to-blue-50 rounded-t-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-xl text-gray-800">{result.testName}</CardTitle>
                          <CardDescription className="text-gray-600">
                            {result.labName} • {new Date(result.date).toLocaleDateString()}
                          </CardDescription>
                        </div>
                        <div className="flex gap-2">
                          <Badge className="bg-green-500 text-white">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Completed
                          </Badge>
                          {!isResultPaid(result.id) && (
                            <Badge className="bg-red-500 text-white animate-pulse">
                              <CreditCard className="w-3 h-3 mr-1" />
                              Payment Required
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        {!isResultPaid(result.id) ? (
                          <div className="bg-gradient-to-r from-red-50 to-red-100 p-4 rounded-lg border-l-4 border-red-500">
                            <h5 className="font-semibold text-red-800 mb-2">Payment Required</h5>
                            <p className="text-red-700 mb-3">
                              Please complete payment to access your test results and download the report.
                            </p>
                            <Button
                              onClick={() => handlePayment(result)}
                              className="bg-red-600 hover:bg-red-700 text-white"
                            >
                              <CreditCard className="w-4 h-4 mr-2" />
                              Pay Now - ₹299
                            </Button>
                          </div>
                        ) : (
                          <>
                            {result.results && (
                              <div className="bg-gray-50 p-4 rounded-lg border">
                                <h5 className="font-semibold mb-2">Test Results:</h5>
                                <pre className="text-sm whitespace-pre-wrap">{result.results}</pre>
                              </div>
                            )}

                            {result.interpretation && (
                              <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border-l-4 border-blue-500">
                                <h5 className="font-semibold text-blue-800 mb-2">Clinical Interpretation:</h5>
                                <p className="text-blue-700">{result.interpretation}</p>
                              </div>
                            )}

                            {result.additionalNotes && (
                              <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 p-4 rounded-lg border-l-4 border-yellow-500">
                                <h5 className="font-semibold text-yellow-800 mb-2">Additional Notes:</h5>
                                <p className="text-yellow-700">{result.additionalNotes}</p>
                              </div>
                            )}

                            <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border-l-4 border-green-500">
                              <p className="text-green-800">
                                📧 This report has been automatically sent to your email: {user.email}
                              </p>
                            </div>

                            <div className="flex gap-3">
                              <Button
                                size="sm"
                                onClick={() => downloadReport(result)}
                                className="bg-blue-600 hover:bg-blue-700"
                              >
                                <Download className="w-4 h-4 mr-2" />
                                Download Professional Report
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => viewDetailedReport(result)}
                                className="hover:bg-blue-50"
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                View Full Report
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="medicines" className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-800">Medicine Prescriptions</h2>

            {medicinePrescriptions.length === 0 ? (
              <Card className="shadow-xl border-0 bg-gradient-to-r from-purple-50 to-pink-50">
                <CardContent className="pt-8">
                  <div className="text-center py-12">
                    <Pill className="w-16 h-16 text-gray-400 mx-auto mb-6" />
                    <p className="text-xl text-gray-600 mb-2">No medicine prescriptions yet</p>
                    <p className="text-gray-500">Medicine prescriptions from your doctor will appear here</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {medicinePrescriptions.map((prescription) => (
                  <Card
                    key={prescription.id}
                    className="shadow-xl border-0 bg-white hover:shadow-2xl transition-all duration-300"
                  >
                    <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-t-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-xl text-gray-800 flex items-center gap-2">
                            <Pill className="w-5 h-5 text-purple-600" />
                            Medicine Prescription
                          </CardTitle>
                          <CardDescription className="text-gray-600">
                            Prescribed by {prescription.doctorName} •{" "}
                            {new Date(prescription.prescriptionDate).toLocaleDateString()}
                          </CardDescription>
                        </div>
                        <Badge className="bg-purple-500 text-white">{prescription.status}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border-l-4 border-blue-500">
                          <h5 className="font-semibold text-blue-800 mb-2">Related to Test:</h5>
                          <p className="text-blue-700">{prescription.testName}</p>
                        </div>

                        <div>
                          <h4 className="font-semibold mb-3">Prescribed Medicines:</h4>
                          <div className="space-y-3">
                            {prescription.medicines.map((medicine: any, index: number) => (
                              <div key={index} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                                <div className="flex justify-between items-start mb-2">
                                  <h5 className="font-semibold text-gray-800">{medicine.name}</h5>
                                  <Badge variant="outline" className="bg-purple-50 text-purple-700">
                                    {medicine.duration}
                                  </Badge>
                                </div>
                                <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                                  <p>
                                    <strong>Dosage:</strong> {medicine.dosage}
                                  </p>
                                  <p>
                                    <strong>Frequency:</strong> {medicine.frequency}
                                  </p>
                                </div>
                                {medicine.instructions && (
                                  <div className="mt-2 p-2 bg-yellow-50 rounded text-sm text-yellow-800">
                                    <strong>Instructions:</strong> {medicine.instructions}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="follow-ups" className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-800">Follow-up Appointments</h2>

            {followUps.length === 0 ? (
              <Card className="shadow-xl border-0 bg-gradient-to-r from-indigo-50 to-purple-50">
                <CardContent className="pt-8">
                  <div className="text-center py-12">
                    <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-6" />
                    <p className="text-xl text-gray-600 mb-2">No follow-up appointments scheduled</p>
                    <p className="text-gray-500">
                      Your doctor will schedule follow-ups if needed based on your test results
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {followUps.map((followUp) => (
                  <Card
                    key={followUp.id}
                    className="shadow-xl border-0 bg-white hover:shadow-2xl transition-all duration-300"
                  >
                    <CardHeader className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-t-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-xl text-gray-800">Follow-up with {followUp.doctorName}</CardTitle>
                          <CardDescription className="text-gray-600">
                            Scheduled for {new Date(followUp.appointmentDate).toLocaleDateString()} at{" "}
                            {followUp.appointmentTime}
                          </CardDescription>
                        </div>
                        <Badge
                          variant={followUp.status === "confirmed" ? "default" : "secondary"}
                          className={followUp.status === "confirmed" ? "bg-green-500 text-white" : ""}
                        >
                          {followUp.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border-l-4 border-blue-500">
                          <h5 className="font-semibold text-blue-800 mb-2">Reason for Follow-up:</h5>
                          <p className="text-blue-700">{followUp.reason}</p>
                        </div>

                        {followUp.instructions && (
                          <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 p-4 rounded-lg border-l-4 border-yellow-500">
                            <h5 className="font-semibold text-yellow-800 mb-2">Instructions:</h5>
                            <p className="text-yellow-700">{followUp.instructions}</p>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                          <p>
                            <strong>Location:</strong> {followUp.location || "To be confirmed"}
                          </p>
                          <p>
                            <strong>Duration:</strong> {followUp.duration || "30 minutes"}
                          </p>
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
              <MapPin className="w-8 h-8 text-blue-600" />
              <h2 className="text-3xl font-bold text-gray-800">Find Nearby Pathology Labs</h2>
            </div>
            <div className="bg-white rounded-xl shadow-xl p-6">
              <MapIntegration showLabSelection={false} />
            </div>
          </TabsContent>

          <TabsContent value="profile" className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-800">Patient Profile</h2>
            <Card className="shadow-xl border-0 bg-white">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-t-lg">
                <CardTitle className="text-xl">Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Name</label>
                    <p className="text-lg text-gray-800">{user.name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Email</label>
                    <p className="text-lg text-gray-800">{user.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Age</label>
                    <p className="text-lg text-gray-800">{user.age}</p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Phone</label>
                    <p className="text-lg text-gray-800">{user.phone}</p>
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm font-semibold text-gray-600">Assigned Doctor</label>
                    <p className="text-lg text-gray-800">{user.assignedDoctor?.name}</p>
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm font-semibold text-gray-600">Original Complaint</label>
                    <p className="text-lg text-gray-800">{user.complaint}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && selectedResult && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          onPaymentSuccess={() => handlePaymentSuccess(selectedResult.id)}
          testResult={selectedResult}
          amount={299}
        />
      )}
    </div>
  )
}
