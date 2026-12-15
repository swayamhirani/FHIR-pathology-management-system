"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  MapPin,
  Navigation,
  Phone,
  Star,
  Clock,
  Search,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { getNearbyLabs, Lab } from "@/lib/api/organizations";

interface MapIntegrationProps {
  userLocation?: { lat: number; lng: number };
  onLabSelect?: (lab: Lab) => void;
  showLabSelection?: boolean;
}

export function MapIntegration({
  userLocation,
  onLabSelect,
  showLabSelection = true,
}: MapIntegrationProps) {
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(
    userLocation || { lat: 40.7128, lng: -74.006 }
  );
  const [labs, setLabs] = useState<Lab[]>([]);
  const [selectedLab, setSelectedLab] = useState<Lab | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLabs = useCallback(async (lat: number, lng: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getNearbyLabs(lat, lng);
      setLabs(data);
      if (data.length > 0) {
        setSelectedLab((prev) => prev || data[0]);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load pathology laboratories."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLabs(coords.lat, coords.lng);
  }, [coords.lat, coords.lng, fetchLabs]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {
        // Keep current fallback coordinates if user declines geolocation
      }
    );
  };

  const handleSelect = (lab: Lab) => {
    setSelectedLab(lab);
    onLabSelect?.(lab);
  };

  const openDirections = (lab: Lab) => {
    const url = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${coords.lat}%2C${coords.lng}%3B${lab.coordinates.lat}%2C${lab.coordinates.lng}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const focusLat = selectedLab?.coordinates.lat ?? coords.lat;
  const focusLng = selectedLab?.coordinates.lng ?? coords.lng;
  const bbox = `${focusLng - 0.03}%2C${focusLat - 0.02}%2C${focusLng + 0.03}%2C${focusLat + 0.02}`;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${focusLat}%2C${focusLng}`;

  const filteredLabs = labs.filter((lab) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      lab.name.toLowerCase().includes(q) ||
      lab.address.toLowerCase().includes(q) ||
      lab.services.some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 space-y-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter labs by name, city, or test service..."
              className="pl-9 border-[#E5EAF1]"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleUseGps}
            className="border-[#E5EAF1]"
          >
            <Navigation className="h-4 w-4 mr-1.5 text-[#2563EB]" />
            GPS
          </Button>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
            Loading registered laboratories...
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-[#DC4C4C] flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : filteredLabs.length === 0 ? (
          <div className="rounded-lg border border-[#E5EAF1] bg-white p-6 text-center text-sm text-[#64748B]">
            No matching pathology laboratories found.
          </div>
        ) : (
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {filteredLabs.map((lab) => {
              const isSelected = selectedLab?.id === lab.id;
              return (
                <Card
                  key={lab.id}
                  onClick={() => handleSelect(lab)}
                  className={`cursor-pointer transition-all py-4 gap-3 ${
                    isSelected
                      ? "border-[#2563EB] bg-blue-50/40 ring-1 ring-[#2563EB]"
                      : "border-[#E5EAF1] bg-white hover:border-slate-300"
                  }`}
                >
                  <CardContent className="px-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#12345B]">
                          {lab.name}
                        </p>
                        <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          {lab.address}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        {lab.distanceKm !== undefined && (
                          <Badge variant="outline" className="text-[11px] mb-1">
                            {lab.distanceKm} km
                          </Badge>
                        )}
                        <div className="flex items-center justify-end gap-1 text-xs text-[#172B4D]">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {lab.rating}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {lab.openHours}
                      </span>
                      {lab.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {lab.phone}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {lab.services.slice(0, 4).map((svc) => (
                        <Badge
                          key={svc}
                          variant="secondary"
                          className="text-[11px] font-normal"
                        >
                          {svc}
                        </Badge>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {showLabSelection && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelect(lab);
                          }}
                          className={
                            isSelected
                              ? "h-7 text-xs bg-[#16A36A] hover:bg-[#15803D] text-white"
                              : "h-7 text-xs bg-[#12345B] text-white"
                          }
                        >
                          {isSelected && (
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                          )}
                          {isSelected ? "Selected" : "Select Lab"}
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDirections(lab);
                        }}
                      >
                        <Navigation className="h-3 w-3 mr-1" />
                        Directions
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div className="lg:col-span-6">
        <Card className="border-[#E5EAF1] bg-white shadow-xs h-full">
          <CardHeader className="border-b border-[#E5EAF1] pb-3">
            <CardTitle className="text-base text-[#12345B] flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#2563EB]" />
              {selectedLab ? selectedLab.name : "Laboratory Map"}
            </CardTitle>
            <CardDescription className="text-xs text-[#64748B]">
              {selectedLab
                ? `${selectedLab.address} (${focusLat.toFixed(4)}, ${focusLng.toFixed(4)})`
                : "Interactive OpenStreetMap view of accredited pathology laboratories"}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="w-full h-[360px] rounded-xl overflow-hidden border border-[#E5EAF1] bg-[#F5F8FC]">
              <iframe
                title="Pathology Laboratory Location Map"
                src={osmEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
