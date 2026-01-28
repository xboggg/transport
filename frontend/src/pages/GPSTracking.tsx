import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { tripsApi, gpsApi } from "../lib/api";
import {
  MapPin, RefreshCw, Car, User, Navigation,
  Clock, Calendar, ChevronDown, Search, X, Maximize2
} from "lucide-react";

interface ActiveTrip {
  id: number;
  trip_number: string;
  vehicle: {
    id: number;
    registration_number: string;
    vehicle_type_name: string;
  };
  driver: {
    id: number;
    user: { full_name: string; phone: string };
  };
  request: {
    destination: string;
    pickup_location: string;
    travel_date: string;
    travel_time: string;
  };
  status: string;
  last_location?: {
    latitude: number;
    longitude: number;
    speed: number;
    heading: number;
    timestamp: string;
  };
}

// Default center: Accra, Ghana
const DEFAULT_CENTER = { lat: 5.6037, lng: -0.1870 };

export default function GPSTracking() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<Map<number, any>>(new Map());

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTrip, setSelectedTrip] = useState<ActiveTrip | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const { data: activeTrips = [], isLoading, refetch } = useQuery({
    queryKey: ["activeTrips"],
    queryFn: async () => {
      const response = await tripsApi.getActive();
      return response.data.results || response.data || [];
    },
    refetchInterval: autoRefresh ? 30000 : false, // Refresh every 30 seconds
  });

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Check if Leaflet is available
    if (typeof window !== "undefined" && (window as any).L) {
      const L = (window as any).L;

      const map = L.map(mapRef.current).setView(
        [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng],
        12
      );

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      mapInstanceRef.current = map;

      return () => {
        map.remove();
        mapInstanceRef.current = null;
      };
    }
  }, []);

  // Update markers when trips change
  useEffect(() => {
    if (!mapInstanceRef.current || typeof window === "undefined") return;
    const L = (window as any).L;
    if (!L) return;

    const map = mapInstanceRef.current;

    // Clear old markers
    markersRef.current.forEach((marker) => {
      map.removeLayer(marker);
    });
    markersRef.current.clear();

    // Add new markers
    activeTrips.forEach((trip: ActiveTrip) => {
      if (trip.last_location) {
        const { latitude, longitude } = trip.last_location;

        // Custom icon
        const icon = L.divIcon({
          className: "custom-marker",
          html: `
            <div class="relative">
              <div class="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center text-white shadow-lg border-2 border-white">
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/>
                </svg>
              </div>
              <div class="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-primary-600 rotate-45 border-r border-b border-white"></div>
            </div>
          `,
          iconSize: [40, 50],
          iconAnchor: [20, 50],
        });

        const marker = L.marker([latitude, longitude], { icon }).addTo(map);

        marker.bindPopup(`
          <div class="p-2 min-w-[200px]">
            <h4 class="font-bold text-gray-900">${trip.vehicle.registration_number}</h4>
            <p class="text-sm text-gray-600">${trip.driver.user.full_name}</p>
            <hr class="my-2" />
            <p class="text-xs text-gray-500">
              <strong>To:</strong> ${trip.request.destination}
            </p>
            <p class="text-xs text-gray-500">
              <strong>Speed:</strong> ${trip.last_location?.speed || 0} km/h
            </p>
          </div>
        `);

        marker.on("click", () => {
          setSelectedTrip(trip);
        });

        markersRef.current.set(trip.id, marker);
      }
    });

    // Fit bounds if there are markers
    if (markersRef.current.size > 0) {
      const bounds = L.latLngBounds(
        Array.from(markersRef.current.values()).map((m: any) => m.getLatLng())
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [activeTrips]);

  const filteredTrips = activeTrips.filter((trip: ActiveTrip) =>
    trip.vehicle.registration_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    trip.driver.user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    trip.request.destination.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const focusOnTrip = (trip: ActiveTrip) => {
    if (mapInstanceRef.current && trip.last_location) {
      mapInstanceRef.current.setView(
        [trip.last_location.latitude, trip.last_location.longitude],
        15
      );
      const marker = markersRef.current.get(trip.id);
      if (marker) {
        marker.openPopup();
      }
    }
    setSelectedTrip(trip);
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getDirectionArrow = (heading: number) => {
    return `rotate(${heading}deg)`;
  };

  return (
    <div className={`space-y-6 ${isFullscreen ? "fixed inset-0 z-50 bg-white p-4" : ""}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">GPS Tracking</h1>
          <p className="text-gray-500 mt-1">
            Real-time location of {activeTrips.length} active trips
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            Auto-refresh
          </label>
          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            title="Toggle fullscreen"
          >
            <Maximize2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className={`grid grid-cols-1 lg:grid-cols-4 gap-6 ${isFullscreen ? "h-[calc(100vh-120px)]" : ""}`}>
        {/* Sidebar - Vehicle List */}
        <div className="lg:col-span-1 space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search vehicles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Vehicle List */}
          <div className={`space-y-2 ${isFullscreen ? "overflow-y-auto max-h-[calc(100vh-250px)]" : "max-h-[500px] overflow-y-auto"}`}>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filteredTrips.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Car className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No active trips</p>
              </div>
            ) : (
              filteredTrips.map((trip: ActiveTrip) => (
                <div
                  key={trip.id}
                  onClick={() => focusOnTrip(trip)}
                  className={`card p-4 cursor-pointer transition-all hover:shadow-md ${
                    selectedTrip?.id === trip.id
                      ? "ring-2 ring-primary-500 bg-primary-50"
                      : ""
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                        <Car className="w-5 h-5 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">
                          {trip.vehicle.registration_number}
                        </p>
                        <p className="text-sm text-gray-500">
                          {trip.driver.user.full_name}
                        </p>
                      </div>
                    </div>
                    {trip.last_location && (
                      <div
                        className="w-6 h-6 text-primary-600"
                        style={{ transform: getDirectionArrow(trip.last_location.heading || 0) }}
                      >
                        <Navigation className="w-full h-full" />
                      </div>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <span className="truncate">{trip.request.destination}</span>
                    </div>
                    {trip.last_location && (
                      <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                        <span>{trip.last_location.speed || 0} km/h</span>
                        <span>Updated {formatTime(trip.last_location.timestamp)}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Map */}
        <div className="lg:col-span-3">
          <div className={`card overflow-hidden ${isFullscreen ? "h-full" : "h-[600px]"}`}>
            {/* Map Container */}
            <div ref={mapRef} className="w-full h-full" />

            {/* Leaflet CSS and JS */}
            <link
              rel="stylesheet"
              href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
            />
            <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

            {/* No active trips overlay */}
            {!isLoading && activeTrips.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100/80">
                <div className="text-center">
                  <MapPin className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No Active Trips
                  </h3>
                  <p className="text-gray-500">
                    Vehicle locations will appear here when trips are in progress
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Selected Trip Details Panel */}
      {selectedTrip && (
        <div className="fixed bottom-4 right-4 w-80 card shadow-2xl z-40">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="font-bold text-gray-900">{selectedTrip.trip_number}</h3>
            <button
              onClick={() => setSelectedTrip(null)}
              className="p-1 hover:bg-gray-100 rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <Car className="w-5 h-5 text-primary-600" />
              <div>
                <p className="font-medium">{selectedTrip.vehicle.registration_number}</p>
                <p className="text-sm text-gray-500">
                  {selectedTrip.vehicle.vehicle_type_name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-primary-600" />
              <div>
                <p className="font-medium">{selectedTrip.driver.user.full_name}</p>
                <p className="text-sm text-gray-500">{selectedTrip.driver.user.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-primary-600" />
              <div>
                <p className="text-sm text-gray-500">Destination</p>
                <p className="font-medium">{selectedTrip.request.destination}</p>
              </div>
            </div>
            {selectedTrip.last_location && (
              <div className="pt-3 border-t border-gray-100">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-gray-500">Speed</p>
                    <p className="font-medium">{selectedTrip.last_location.speed} km/h</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Heading</p>
                    <p className="font-medium">{selectedTrip.last_location.heading}??</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-gray-500">Coordinates</p>
                    <p className="font-medium text-xs">
                      {selectedTrip.last_location.latitude.toFixed(6)},{" "}
                      {selectedTrip.last_location.longitude.toFixed(6)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Custom styles for markers */}
      <style>{`
        .custom-marker {
          background: transparent;
          border: none;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 8px;
        }
        .leaflet-popup-content {
          margin: 0;
        }
      `}</style>
    </div>
  );
}

