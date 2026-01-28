import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tripsApi } from "../lib/api";
import {
  Route, Search, Filter, Eye, Calendar, MapPin,
  User, Car, Clock, CheckCircle, XCircle, Play,
  Square, ChevronLeft, ChevronRight, X, Users, Phone
} from "lucide-react";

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
    make: string;
    model: string;
  };
  driver: {
    id: number;
    user: { full_name: string; phone: string };
    license_number: string;
  };
  status: string;
  start_time: string | null;
  end_time: string | null;
  start_mileage: number | null;
  end_mileage: number | null;
  notes: string | null;
  created_at: string;
}

export default function Trips() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [viewingTrip, setViewingTrip] = useState<Trip | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["trips", page, statusFilter, dateFilter],
    queryFn: async () => {
      const params: any = { page };
      if (statusFilter !== "all") {
        params.status = statusFilter;
      }
      if (dateFilter) {
        params.date = dateFilter;
      }
      const response = await tripsApi.getAll(params);
      return response.data;
    },
  });

  const trips = data?.results || data || [];
  const totalCount = data?.count || trips.length;
  const pageSize = 10;
  const totalPages = Math.ceil(totalCount / pageSize);

  const filteredTrips = trips.filter((trip: Trip) =>
    trip.trip_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    trip.request.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
    trip.vehicle.registration_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    trip.driver.user.full_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "started":
      case "in_progress":
        return "bg-green-100 text-green-800";
      case "completed":
        return "bg-gray-100 text-gray-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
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
      case "cancelled":
        return <XCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Stats
  const scheduledCount = trips.filter((t: Trip) => t.status === "scheduled").length;
  const inProgressCount = trips.filter(
    (t: Trip) => t.status === "started" || t.status === "in_progress"
  ).length;
  const completedCount = trips.filter((t: Trip) => t.status === "completed").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Trip Management</h1>
        <p className="text-gray-500 mt-1">Monitor and manage all transport trips</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <Route className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{trips.length}</p>
            <p className="text-sm text-gray-500">Total Trips</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <Clock className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{scheduledCount}</p>
            <p className="text-sm text-gray-500">Scheduled</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
            <Play className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{inProgressCount}</p>
            <p className="text-sm text-gray-500">In Progress</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
            <CheckCircle className="w-6 h-6 text-gray-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{completedCount}</p>
            <p className="text-sm text-gray-500">Completed</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by trip number, destination, vehicle, or driver..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="all">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="started">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
        </div>
      </div>

      {/* Trips List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredTrips.length === 0 ? (
        <div className="card p-12 text-center">
          <Route className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No trips found</h3>
          <p className="text-gray-500">
            {searchTerm || statusFilter !== "all" || dateFilter
              ? "Try adjusting your search or filters"
              : "Trips will appear here once requests are assigned"}
          </p>
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Trip #
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Destination
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Date/Time
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Vehicle
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Driver
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Status
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredTrips.map((trip: Trip) => (
                    <tr key={trip.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-medium text-primary-600">
                          {trip.trip_number}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-900">{trip.request.destination}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <div>
                            <p className="text-gray-900">
                              {formatDate(trip.request.travel_date)}
                            </p>
                            <p className="text-xs text-gray-500">
                              {trip.request.travel_time}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Car className="w-4 h-4 text-gray-400" />
                          <div>
                            <p className="text-gray-900">
                              {trip.vehicle.registration_number}
                            </p>
                            <p className="text-xs text-gray-500">
                              {trip.vehicle.make} {trip.vehicle.model}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-900">{trip.driver.user.full_name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            trip.status
                          )}`}
                        >
                          {getStatusIcon(trip.status)}
                          {trip.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setViewingTrip(trip)}
                          className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="View details"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, totalCount)}{" "}
                of {totalCount} trips
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="px-4 py-2 text-sm">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Trip Details Modal */}
      {viewingTrip && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Trip Details</h2>
                <p className="text-primary-600 font-medium">{viewingTrip.trip_number}</p>
              </div>
              <button
                onClick={() => setViewingTrip(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Status */}
              <div className="flex items-center justify-center">
                <span
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(
                    viewingTrip.status
                  )}`}
                >
                  {getStatusIcon(viewingTrip.status)}
                  {viewingTrip.status.replace(/_/g, " ")}
                </span>
              </div>

              {/* Request Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-medium text-gray-900 mb-3">Request Information</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Request #</span>
                    <span className="font-medium">{viewingTrip.request.request_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Requester</span>
                    <span className="font-medium">{viewingTrip.request.requester.full_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Department</span>
                    <span className="font-medium">
                      {viewingTrip.request.requester.department_name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Purpose</span>
                    <span className="font-medium text-right max-w-[60%]">
                      {viewingTrip.request.purpose}
                    </span>
                  </div>
                </div>
              </div>

              {/* Trip Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> Pickup Location
                  </p>
                  <p className="font-medium">{viewingTrip.request.pickup_location}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> Destination
                  </p>
                  <p className="font-medium">{viewingTrip.request.destination}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <Calendar className="w-4 h-4" /> Travel Date/Time
                  </p>
                  <p className="font-medium">
                    {formatDate(viewingTrip.request.travel_date)} at{" "}
                    {viewingTrip.request.travel_time}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <Users className="w-4 h-4" /> Passengers
                  </p>
                  <p className="font-medium">{viewingTrip.request.number_of_passengers}</p>
                </div>
              </div>

              {/* Vehicle & Driver */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                    <Car className="w-4 h-4" /> Vehicle
                  </h4>
                  <p className="font-bold text-blue-800">
                    {viewingTrip.vehicle.registration_number}
                  </p>
                  <p className="text-sm text-blue-700">
                    {viewingTrip.vehicle.make} {viewingTrip.vehicle.model}
                  </p>
                  <p className="text-sm text-blue-600">{viewingTrip.vehicle.vehicle_type_name}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <h4 className="font-medium text-green-900 mb-2 flex items-center gap-2">
                    <User className="w-4 h-4" /> Driver
                  </h4>
                  <p className="font-bold text-green-800">{viewingTrip.driver.user.full_name}</p>
                  <p className="text-sm text-green-700 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {viewingTrip.driver.user.phone || "N/A"}
                  </p>
                  <p className="text-sm text-green-600">
                    License: {viewingTrip.driver.license_number}
                  </p>
                </div>
              </div>

              {/* Trip Progress */}
              {(viewingTrip.start_time || viewingTrip.end_time) && (
                <div className="border-t border-gray-200 pt-4">
                  <h3 className="font-medium text-gray-900 mb-3">Trip Progress</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Start Time</p>
                      <p className="font-medium">{formatDateTime(viewingTrip.start_time)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">End Time</p>
                      <p className="font-medium">{formatDateTime(viewingTrip.end_time)}</p>
                    </div>
                    {viewingTrip.start_mileage && (
                      <div>
                        <p className="text-sm text-gray-500">Start Mileage</p>
                        <p className="font-medium">
                          {viewingTrip.start_mileage.toLocaleString()} km
                        </p>
                      </div>
                    )}
                    {viewingTrip.end_mileage && (
                      <div>
                        <p className="text-sm text-gray-500">End Mileage</p>
                        <p className="font-medium">
                          {viewingTrip.end_mileage.toLocaleString()} km
                        </p>
                      </div>
                    )}
                    {viewingTrip.start_mileage && viewingTrip.end_mileage && (
                      <div className="col-span-2">
                        <p className="text-sm text-gray-500">Distance Traveled</p>
                        <p className="font-medium text-primary-600">
                          {(viewingTrip.end_mileage - viewingTrip.start_mileage).toLocaleString()}{" "}
                          km
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {viewingTrip.notes && (
                <div className="border-t border-gray-200 pt-4">
                  <h3 className="font-medium text-gray-900 mb-2">Notes</h3>
                  <p className="text-gray-600">{viewingTrip.notes}</p>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setViewingTrip(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

