"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ArrowLeft, MapPin, Clock, Star, Phone, Navigation } from "lucide-react"

interface LabFinderProps {
  onBack: () => void
}

export function LabFinder({ onBack }: LabFinderProps) {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [selectedLab, setSelectedLab] = useState<any>(null)

  // Mock lab data with coordinates
  const nearbyLabs = [
    {
      id: "1",
      name: "City Diagnostics Center",
      address: "123 Main Street, Downtown",
      distance: "0.8 km",
      rating: 4.5,
      phone: "+1-555-0123",
      coordinates: { lat: 40.7128, lng: -74.006 },
      services: ["Blood Tests", "Urine Analysis", "X-Ray", "ECG"],
      openHours: "8:00 AM - 8:00 PM",
      waitTime: "15-20 mins",
    },
    {
      id: "2",
      name: "HealthLab Express",
      address: "456 Oak Avenue, Midtown",
      distance: "1.2 km",
      rating: 4.3,
      phone: "+1-555-0456",
      coordinates: { lat: 40.7589, lng: -73.9851 },
      services: ["Blood Tests", "Pathology", "Radiology"],
      openHours: "7:00 AM - 9:00 PM",
      waitTime: "10-15 mins",
    },
    {
      id: "3",
      name: "MedTest Laboratory",
      address: "789 Pine Road, Uptown",
      distance: "2.1 km",
      rating: 4.7,
      phone: "+1-555-0789",
      coordinates: { lat: 40.7831, lng: -73.9712 },
      services: ["Specialized Tests", "Blood Tests", "Molecular Diagnostics"],
      openHours: "6:00 AM - 10:00 PM",
      waitTime: "20-25 mins",
    },
  ]

  useEffect(() => {
    // Get user's current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          })
        },
        (error) => {
          console.log("Location access denied:", error)
          // Use default location (NYC) for demo
          setUserLocation({ lat: 40.7128, lng: -74.006 })
        },
      )
    }
  }, [])

  const handleBookAppointment = (lab: any) => {
    // In real app, this would integrate with lab booking system
    console.log("Booking appointment at:", lab.name)
    alert(`Appointment booking request sent to ${lab.name}. You will receive a confirmation shortly.`)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-xl font-semibold">Find Nearby Pathology Labs</h1>
            <p className="text-sm text-gray-600">Discover labs near your location with real-time availability</p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Lab List */}
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input placeholder="Search labs by name or area..." className="flex-1" />
              <Button variant="outline">
                <Navigation className="w-4 h-4 mr-2" />
                Use GPS
              </Button>
            </div>

            <div className="space-y-4">
              {nearbyLabs.map((lab) => (
                <Card
                  key={lab.id}
                  className={`hover:shadow-md transition-shadow cursor-pointer ${
                    selectedLab?.id === lab.id ? "ring-2 ring-blue-500" : ""
                  }`}
                  onClick={() => setSelectedLab(lab)}
                >
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{lab.name}</CardTitle>
                        <CardDescription className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {lab.address}
                        </CardDescription>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="mb-1">
                          {lab.distance}
                        </Badge>
                        <div className="flex items-center gap-1 text-sm">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          {lab.rating}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {lab.openHours}
                        </div>
                        <div className="flex items-center gap-1">
                          <Phone className="w-4 h-4" />
                          {lab.phone}
                        </div>
                      </div>

                      <div>
                        <p className="text-sm font-medium mb-1">Services:</p>
                        <div className="flex flex-wrap gap-1">
                          {lab.services.map((service, index) => (
                            <Badge key={index} variant="secondary" className="text-xs">
                              {service}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-between items-center">
                        <div className="text-sm">
                          <span className="text-gray-600">Wait time: </span>
                          <span className="font-medium text-green-600">{lab.waitTime}</span>
                        </div>
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleBookAppointment(lab)
                          }}
                        >
                          Book Appointment
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Map Placeholder */}
          <div className="lg:sticky lg:top-6">
            <Card className="h-[600px]">
              <CardHeader>
                <CardTitle>Lab Locations</CardTitle>
                <CardDescription>Interactive map showing nearby pathology labs</CardDescription>
              </CardHeader>
              <CardContent className="h-full">
                <div className="w-full h-full bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 mb-2">Interactive Map</p>
                    <p className="text-sm text-gray-500">
                      OpenLayers integration would show:
                      <br />• Your current location
                      <br />• Nearby lab markers
                      <br />• Driving directions
                      <br />• Real-time traffic
                    </p>
                    {selectedLab && (
                      <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                        <p className="font-medium text-blue-900">{selectedLab.name}</p>
                        <p className="text-sm text-blue-700">{selectedLab.address}</p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
