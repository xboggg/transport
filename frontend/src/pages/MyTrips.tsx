import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tripsApi } from "../lib/api";
import {
  Route, Calendar, MapPin, Clock, User, Car,
  Play, Square, CheckCircle, Phone, X, Navigation
} from "lucide-react";
import toast from "react-hot-toast";

interface Trip {
  id: number;
  trip_number: string;
  request: {
    id: number;
    request_number: string;
    purpose: string;
    destination: string;
    pickup_location: string;
    travel_date: string;
    travel_time: string;
    return_date: string | null;
    return_time: string | null;
    number_of_passengers: number;
    requester: {
      full_name: string;
      department_name: string;
      phone: string;
    };
  };
  vehicle: {
    id: number;
    registration_number: string;
    vehicle_type_name: string;
    current_mileage: number;
  };
  status: string;
  start_time: string | null;
  end_time: string | null;
  start_mileage: number | null;
  end_mileage: number | null;
}

export default function MyTrips() {
  const queryClient = useQueryClient();
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [showStartModal, setShowStartModal] = useState(false);
  const [showEndModal, setShowEndModal] = useState(false);
  const [startMileage, setStartMileage] = useState("");
  const [endMileage, setEndMileage] = useState("");
  const [notes, setNotes] = useState("");

  const { data: trips = [], isLoading } = useQuery({
    queryKey: ["myTrips"],
    queryFn: async () => {
      const response = await tripsApi.getMyTrips();
      return response.data.results || response.data || [];
    },
  });

  const startTripMutation = useMutation({
    mutationFn: ({ id, mileage }: { id: number; mileage: number }) =>
      tripsApi.start(id, mileage),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myTrips"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      toast.success("Trip started successfully!");
      setShowStartModal(false);
      setSelectedTrip(null);
      setStartMileage("");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || "Failed to start trip");
    },
  });

  const completeTripMutation = useMutation({
    mutationFn: ({
      id,
      mileage,
      notes,
    }: {
      id: number;
      mileage: number;
      notes: string;
    }) => tripsApi.complete(id, mileage, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myTrips"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      toast.success("Trip completed successfully!");
      setShowEndModal(false);
      setSelectedTrip(null);
      setEndMileage("");
      setNotes("");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || "Failed to complete trip");
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "started":
      case "in_progress":
        return "bg-green-100 text-green-800";
      case "completed":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "scheduled":
        return <Clock className="w-4 h-4" />;
      case "started":
      case "in_progress":
        return <Play className="w-4 h-4" />;
      case "completed":
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-GB", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const isToday = (dateStr: string) => {
    const today = new Date().toISOString().split("T")[0];
    return dateStr === today;
  };

  const scheduledTrips = trips.filter((t: Trip) => t.status === "scheduled");
  const activeTrips = trips.filter(
    (t: Trip) => t.status === "started" || t.status === "in_progress"
  );
  const completedTrips = trips.filter((t: Trip) => t.status === "completed");

  const handleStartTrip = (trip: Trip) => {
    setSelectedTrip(trip);
    setStartMileage(trip.vehicle.current_mileage.toString());
    setShowStartModal(true);
  };

  const handleEndTrip = (trip: Trip) => {
    setSelectedTrip(trip);
    setEndMileage(trip.start_mileage?.toString() || "");
    setShowEndModal(true);
  };

  const confirmStartTrip = () => {
    if (!selectedTrip || !startMileage) return;
    startTripMutation.mutate({
      id: selectedTrip.id,
      mileage: parseInt(startMileage),
    });
  };

  const confirmEndTrip = () => {
    if (!selectedTrip || !endMileage) return;
    completeTripMutation.mutate({
      id: selectedTrip.id,
      mileage: parseInt(endMileage),
      notes,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Trips</h1>
        <p className="text-gray-500 mt-1">View and manage your assigned trips</p>
      </div>

      {/* Active Trip Alert */}
      {activeTrips.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <Navigation className="w-6 h-6 text-green-600 animate-pulse" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-green-900">Trip In Progress</h3>
              <p className="text-sm text-green-700">
                {activeTrips[0].request.destination}
              </p>
            </div>
            <button
              onClick={() => handleEndTrip(activeTrips[0])}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2"
            >
              <Square className="w-4 h-4" />
              End Trip
            </button>
          </div>
        </div>
      )}

      {/* Today's Scheduled Trips */}
      {scheduledTrips.filter((t: Trip) => isToday(t.request.travel_date)).length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Today's Trips</h2>
          <div className="space-y-4">
            {scheduledTrips
              .filter((t: Trip) => isToday(t.request.travel_date))
              .map((trip: Trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  onStart={() => handleStartTrip(trip)}
                  canStart={activeTrips.length === 0}
                />
              ))}
          </div>
        </div>
      )}

      {/* Upcoming Trips */}
      {scheduledTrips.filter((t: Trip) => !isToday(t.request.travel_date)).length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Upcoming Trips</h2>
          <div className="space-y-4">
            {scheduledTrips
              .filter((t: Trip) => !isToday(t.request.travel_date))
              .map((trip: Trip) => (
                <TripCard key={trip.id} trip={trip} />
              ))}
          </div>
        </div>
      )}

      {/* Completed Trips */}
      {completedTrips.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Completed Trips ({completedTrips.length})
          </h2>
          <div className="space-y-4">
            {completedTrips.slice(0, 5).map((trip: Trip) => (
              <TripCard key={trip.id} trip={trip} />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {trips.length === 0 && (
        <div className="card p-12 text-center">
          <Route className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Assigned Trips</h3>
          <p className="text-gray-500">
            You will see your assigned trips here once they are scheduled
          </p>
        </div>
      )}

      {/* Start Trip Modal */}
      {showStartModal && selectedTrip && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Start Trip</h2>
              <button
                onClick={() => {
                  setShowStartModal(false);
                  setSelectedTrip(null);
                }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="font-medium text-blue-900">{selectedTrip.trip_number}</p>
                <p className="text-sm text-blue-700">{selectedTrip.request.destination}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Starting Mileage (km) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={startMileage}
                  onChange={(e) => setStartMileage(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Enter current odometer reading"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Vehicle's last recorded mileage: {selectedTrip.vehicle.current_mileage.toLocaleString()} km
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowStartModal(false);
                  setSelectedTrip(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmStartTrip}
                disabled={!startMileage || startTripMutation.isPending}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
              >
                {startTripMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Starting...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Start Trip
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End Trip Modal */}
      {showEndModal && selectedTrip && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Complete Trip</h2>
              <button
                onClick={() => {
                  setShowEndModal(false);
                  setSelectedTrip(null);
                }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="font-medium text-green-900">{selectedTrip.trip_number}</p>
                <p className="text-sm text-green-700">{selectedTrip.request.destination}</p>
                <p className="text-xs text-green-600 mt-1">
                  Started at: {selectedTrip.start_mileage?.toLocaleString()} km
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ending Mileage (km) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={endMileage}
                  onChange={(e) => setEndMileage(e.target.value)}
                  min={selectedTrip.start_mileage || 0}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Enter current odometer reading"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Trip Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Any issues or notes about the trip..."
                />
              </div>

              {endMileage && selectedTrip.start_mileage && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-sm text-gray-600">
                    Distance traveled:{" "}
                    <span className="font-bold text-gray-900">
                      {(parseInt(endMileage) - selectedTrip.start_mileage).toLocaleString()} km
                    </span>
                  </p>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowEndModal(false);
                  setSelectedTrip(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmEndTrip}
                disabled={!endMileage || completeTripMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
              >
                {completeTripMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Completing...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Complete Trip
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Trip Card Component
function TripCard({
  trip,
  onStart,
  canStart = false,
}: {
  trip: Trip;
  onStart?: () => void;
  canStart?: boolean;
}) {
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-GB", {
      weekday: "short",
      day: "2-digit",
      month: "short",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "started":
      case "in_progress":
        return "bg-green-100 text-green-800";
      case "completed":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "scheduled":
        return <Clock className="w-4 h-4" />;
      case "started":
      case "in_progress":
        return <Play className="w-4 h-4" />;
      case "completed":
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between mb-3">
        <div>
          <span className="font-bold text-primary-600">{trip.trip_number}</span>
          <span
            className={`ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
              trip.status
            )}`}
          >
            {getStatusIcon(trip.status)}
            {trip.status.replace(/_/g, " ")}
          </span>
        </div>
        {onStart && trip.status === "scheduled" && (
          <button
            onClick={onStart}
            disabled={!canStart}
            className="px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-1"
            title={!canStart ? "Complete your current trip first" : "Start trip"}
          >
            <Play className="w-4 h-4" />
            Start
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
        <div className="flex items-center gap-2 text-gray-600">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span>
            {formatDate(trip.request.travel_date)} at {trip.request.travel_time}
          </span>
        </div>
        <div className="flex items-center gap-2 text-gray-600">
          <Car className="w-4 h-4 text-gray-400" />
          <span>{trip.vehicle.registration_number}</span>
        </div>
        <div className="flex items-center gap-2 text-gray-600">
          <MapPin className="w-4 h-4 text-gray-400" />
          <span>{trip.request.pickup_location}</span>
        </div>
        <div className="flex items-center gap-2 text-gray-600">
          <MapPin className="w-4 h-4 text-red-400" />
          <span>{trip.request.destination}</span>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-600">
              {trip.request.requester.full_name}
            </span>
          </div>
          {trip.request.requester.phone && (
            <a
              href={`tel:${trip.request.requester.phone}`}
              className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700"
            >
              <Phone className="w-4 h-4" />
              Call
            </a>
          )}
        </div>
        <p className="text-xs text-gray-500 mt-1">
          {trip.request.number_of_passengers} passenger(s) ??? {trip.request.requester.department_name}
        </p>
      </div>

      {trip.status === "completed" && trip.start_mileage && trip.end_mileage && (
        <div className="mt-3 pt-3 border-t border-gray-100 text-sm text-gray-600">
          <span>Distance: {(trip.end_mileage - trip.start_mileage).toLocaleString()} km</span>
        </div>
      )}
    </div>
  );
}

