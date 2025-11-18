"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MapPin, Navigation, Phone, Star, Clock } from "lucide-react"

interface MapIntegrationProps {
  userLocation?: { lat: number; lng: number }
  onLabSelect?: (lab: any) => void
  showLabSelection?: boolean
}

export function MapIntegration({ userLocation, onLabSelect, showLabSelection = true }: MapIntegrationProps) {
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(userLocation || null)
  const [nearbyLabs, setNearbyLabs] = useState<any[]>([])
  const [selectedLab, setSelectedLab] = useState<any>(null)

  // Mock lab data with coordinates
  const allLabs = [
    {
      id: "lab-001",
      name: "City Diagnostics Center",
      address: "123 Main Street, Downtown",
      coordinates: { lat: 40.7128, lng: -74.006 },
      services: ["Blood Tests", "Urine Analysis", "X-Ray", "ECG"],
      phone: "+1-555-0123",
      rating: 4.5,
      openHours: "8:00 AM - 8:00 PM",
      waitTime: "15-20 mins",
      image: "/placeholder.svg?height=100&width=150",
    },
    {
      id: "lab-002",
      name: "HealthLab Express",
      address: "456 Oak Avenue, Midtown",
      coordinates: { lat: 40.7589, lng: -73.9851 },
      services: ["Blood Tests", "Pathology", "Radiology"],
      phone: "+1-555-0456",
      rating: 4.3,
      openHours: "7:00 AM - 9:00 PM",
      waitTime: "10-15 mins",
      image: "/placeholder.svg?height=100&width=150",
    },
    {
      id: "lab-003",
      name: "MedTest Laboratory",
      address: "789 Pine Road, Uptown",
      coordinates: { lat: 40.7831, lng: -73.9712 },
      services: ["Specialized Tests", "Blood Tests", "Molecular Diagnostics"],
      phone: "+1-555-0789",
      rating: 4.7,
      openHours: "6:00 AM - 10:00 PM",
      waitTime: "20-25 mins",
      image: "/placeholder.svg?height=100&width=150",
    },
    {
      id: "lab-004",
      name: "QuickTest Diagnostics",
      address: "321 Broadway, Central",
      coordinates: { lat: 40.7505, lng: -73.9934 },
      services: ["Rapid Tests", "Blood Work", "Imaging"],
      phone: "+1-555-0321",
      rating: 4.4,
      openHours: "24/7",
      waitTime: "5-10 mins",
      image: "/placeholder.svg?height=100&width=150",
    },
    {
      id: "lab-005",
      name: "Advanced Medical Labs",
      address: "654 Fifth Avenue, Uptown",
      coordinates: { lat: 40.7614, lng: -73.9776 },
      services: ["Genetic Testing", "Specialized Diagnostics", "Research Labs"],
      phone: "+1-555-0654",
      rating: 4.9,
      openHours: "9:00 AM - 6:00 PM",
      waitTime: "30-45 mins",
      image: "/placeholder.svg?height=100&width=150",
    },
  ]

  useEffect(() => {
    // Get user's current location if not provided
    if (!currentLocation && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          }
          setCurrentLocation(location)
          findNearbyLabs(location)
        },
        (error) => {
          console.log("Location access denied:", error)
          // Use default location (NYC) for demo
          const defaultLocation = { lat: 40.7128, lng: -74.006 }
          setCurrentLocation(defaultLocation)
          findNearbyLabs(defaultLocation)
        },
      )
    } else if (currentLocation) {
      findNearbyLabs(currentLocation)
    }
  }, [currentLocation])

  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371 // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLng = ((lng2 - lng1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  const findNearbyLabs = (location: { lat: number; lng: number }) => {
    const labsWithDistance = allLabs.map((lab) => ({
      ...lab,
      distance: calculateDistance(location.lat, location.lng, lab.coordinates.lat, lab.coordinates.lng),
    }))

    // Sort by distance and take closest 10
    const sortedLabs = labsWithDistance.sort((a, b) => a.distance - b.distance).slice(0, 10)
    setNearbyLabs(sortedLabs)
  }

  const handleLabSelect = (lab: any) => {
    setSelectedLab(lab)
    if (onLabSelect) {
      onLabSelect(lab)
    }
  }

  const getDirections = (lab: any) => {
    if (currentLocation) {
      const url = `https://www.google.com/maps/dir/${currentLocation.lat},${currentLocation.lng}/${lab.coordinates.lat},${lab.coordinates.lng}`
      window.open(url, "_blank")
    }
  }

  return (
    <div className="space-y-6">
      {/* Map Container */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            Nearby Pathology Labs
          </CardTitle>
          <CardDescription>Interactive map showing pathology labs near your location</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center relative overflow-hidden">
            {/* Mock Map Interface */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-green-50">
              {/* Mock map markers */}
              <div className="relative w-full h-full">
                {/* User location marker */}
                {currentLocation && (
                  <div
                    className="absolute w-4 h-4 bg-blue-600 rounded-full border-2 border-white shadow-lg transform -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: "50%",
                      top: "50%",
                    }}
                  >
                    <div className="absolute inset-0 bg-blue-600 rounded-full animate-ping opacity-75"></div>
                  </div>
                )}

                {/* Lab markers */}
                {nearbyLabs.slice(0, 5).map((lab, index) => (
                  <div
                    key={lab.id}
                    className={`absolute w-6 h-6 rounded-full border-2 border-white shadow-lg cursor-pointer transform -translate-x-1/2 -translate-y-1/2 ${
                      selectedLab?.id === lab.id ? "bg-red-600 scale-125" : "bg-red-500 hover:bg-red-600"
                    }`}
                    style={{
                      left: `${45 + index * 8}%`,
                      top: `${40 + (index % 2) * 20}%`,
                    }}
                    onClick={() => handleLabSelect(lab)}
                    title={lab.name}
                  >
                    <div className="flex items-center justify-center w-full h-full text-white text-xs font-bold">
                      {index + 1}
                    </div>
                  </div>
                ))}

                {/* Map controls */}
                <div className="absolute top-4 right-4 space-y-2">
                  <Button size="sm" variant="outline" className="bg-white">
                    <Navigation className="w-4 h-4" />
                  </Button>
                </div>

                {/* Map legend */}
                <div className="absolute bottom-4 left-4 bg-white p-2 rounded-lg shadow-lg text-xs">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                    <span>Your Location</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span>Pathology Labs</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Map overlay info */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center text-gray-600 bg-white bg-opacity-90 p-4 rounded-lg">
                <MapPin className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm font-medium">Interactive Map</p>
                <p className="text-xs">
                  OpenLayers integration would show:
                  <br />• Real-time lab locations
                  <br />• Turn-by-turn directions
                  <br />• Traffic conditions
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lab List */}
      <div className="grid gap-4">
        <h3 className="text-lg font-semibold">
          {nearbyLabs.length} Labs Found Near You
          {currentLocation && (
            <span className="text-sm font-normal text-gray-600 ml-2">
              (within {Math.max(...nearbyLabs.map((l) => l.distance)).toFixed(1)} km)
            </span>
          )}
        </h3>

        {nearbyLabs.map((lab, index) => (
          <Card
            key={lab.id}
            className={`hover:shadow-md transition-all cursor-pointer ${
              selectedLab?.id === lab.id ? "ring-2 ring-blue-500 bg-blue-50" : ""
            }`}
            onClick={() => handleLabSelect(lab)}
          >
            <CardContent className="p-4">
              <div className="flex gap-4">
                {/* Lab Image */}
                <div className="w-24 h-16 bg-gray-200 rounded-lg flex-shrink-0 overflow-hidden">
                  <img src={lab.image || "/placeholder.svg"} alt={lab.name} className="w-full h-full object-cover" />
                </div>

                {/* Lab Info */}
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-semibold text-lg">{lab.name}</h4>
                      <p className="text-sm text-gray-600 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {lab.address}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className="mb-1">
                        {lab.distance.toFixed(1)} km
                      </Badge>
                      <div className="flex items-center gap-1 text-sm">
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                        {lab.rating}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-gray-500" />
                      <span>{lab.openHours}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-gray-500" />
                      <span>{lab.phone}</span>
                    </div>
                  </div>

                  <div className="mb-3">
                    <p className="text-xs text-gray-600 mb-1">Services:</p>
                    <div className="flex flex-wrap gap-1">
                      {lab.services.slice(0, 3).map((service: string, idx: number) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {service}
                        </Badge>
                      ))}
                      {lab.services.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{lab.services.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {showLabSelection && (
                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleLabSelect(lab)
                        }}
                        className={selectedLab?.id === lab.id ? "bg-green-600 hover:bg-green-700" : ""}
                      >
                        {selectedLab?.id === lab.id ? "Selected" : "Select Lab"}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation()
                        getDirections(lab)
                      }}
                    >
                      <Navigation className="w-3 h-3 mr-1" />
                      Directions
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
