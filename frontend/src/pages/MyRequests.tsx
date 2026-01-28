import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { requestsApi } from "../lib/api";
import {
  FileText, Plus, Search, Filter, Calendar, MapPin,
  Clock, CheckCircle, XCircle, AlertCircle, Eye,
  ChevronLeft, ChevronRight, X, Car, User
} from "lucide-react";
import toast from "react-hot-toast";

interface TransportRequest {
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
  status: string;
  status_display: string;
  created_at: string;
  supervisor_approval_date: string | null;
  transport_approval_date: string | null;
  rejection_reason: string | null;
  assigned_vehicle: { registration_number: string; vehicle_type_name: string } | null;
  assigned_driver: { full_name: string; phone: string } | null;
}

export default function MyRequests() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedRequest, setSelectedRequest] = useState<TransportRequest | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["myRequests", page, statusFilter],
    queryFn: async () => {
      const params: any = { page };
      if (statusFilter !== "all") {
        params.status = statusFilter;
      }
      const response = await requestsApi.getMyRequests(params);
      return response.data;
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => requestsApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myRequests"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      toast.success("Request cancelled successfully");
      setSelectedRequest(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || "Failed to cancel request");
    },
  });

  const requests = data?.results || data || [];
  const totalCount = data?.count || requests.length;
  const pageSize = 10;
  const totalPages = Math.ceil(totalCount / pageSize);

  const filteredRequests = requests.filter((req: TransportRequest) =>
    req.request_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    req.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
    req.purpose.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800";
      case "pending_supervisor":
      case "pending_transport":
        return "bg-yellow-100 text-yellow-800";
      case "rejected":
      case "cancelled":
        return "bg-red-100 text-red-800";
      case "completed":
        return "bg-blue-100 text-blue-800";
      case "assigned":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
      case "completed":
        return <CheckCircle className="w-4 h-4" />;
      case "rejected":
      case "cancelled":
        return <XCircle className="w-4 h-4" />;
      case "pending_supervisor":
      case "pending_transport":
        return <Clock className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const formatStatus = (status: string) => {
    return status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const canCancel = (status: string) => {
    return ["pending_supervisor", "pending_transport"].includes(status);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Transport Requests</h1>
          <p className="text-gray-500 mt-1">View and manage your transport requests</p>
        </div>
        <Link to="/new-request" className="btn-primary flex items-center gap-2 w-fit">
          <Plus className="w-5 h-5" />
          New Request
        </Link>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by request number, destination, or purpose..."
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
              <option value="pending_supervisor">Pending Supervisor</option>
              <option value="pending_transport">Pending Transport</option>
              <option value="approved">Approved</option>
              <option value="assigned">Assigned</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Requests List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="card p-12 text-center">
          <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No requests found</h3>
          <p className="text-gray-500 mb-6">
            {searchTerm || statusFilter !== "all"
              ? "Try adjusting your search or filters"
              : "Create your first transport request to get started"}
          </p>
          {!searchTerm && statusFilter === "all" && (
            <Link to="/new-request" className="btn-primary inline-flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Create Request
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Request #
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Destination
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Travel Date
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">
                      Created
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredRequests.map((request: TransportRequest) => (
                    <tr key={request.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-medium text-primary-600">
                          {request.request_number}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-900">{request.destination}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-900">
                            {formatDate(request.travel_date)}
                          </span>
                          <span className="text-gray-500 text-sm">
                            {request.travel_time}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            request.status
                          )}`}
                        >
                          {getStatusIcon(request.status)}
                          {formatStatus(request.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-sm">
                        {formatDate(request.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setSelectedRequest(request)}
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
                Showing {(page - 1) * pageSize + 1} to{" "}
                {Math.min(page * pageSize, totalCount)} of {totalCount} requests
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="px-4 py-2 text-sm text-gray-700">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Request Details Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Request Details
                </h2>
                <p className="text-primary-600 font-medium">
                  {selectedRequest.request_number}
                </p>
              </div>
              <button
                onClick={() => setSelectedRequest(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Status */}
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${getStatusColor(
                    selectedRequest.status
                  )}`}
                >
                  {getStatusIcon(selectedRequest.status)}
                  {formatStatus(selectedRequest.status)}
                </span>
                {selectedRequest.rejection_reason && (
                  <span className="text-sm text-red-600">
                    Reason: {selectedRequest.rejection_reason}
                  </span>
                )}
              </div>

              {/* Trip Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-gray-500">Purpose</p>
                  <p className="font-medium text-gray-900">{selectedRequest.purpose}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-gray-500">Number of Passengers</p>
                  <p className="font-medium text-gray-900">
                    {selectedRequest.number_of_passengers}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> Pickup Location
                  </p>
                  <p className="font-medium text-gray-900">
                    {selectedRequest.pickup_location}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> Destination
                  </p>
                  <p className="font-medium text-gray-900">{selectedRequest.destination}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <Calendar className="w-4 h-4" /> Travel Date & Time
                  </p>
                  <p className="font-medium text-gray-900">
                    {formatDate(selectedRequest.travel_date)} at{" "}
                    {selectedRequest.travel_time}
                  </p>
                </div>
                {selectedRequest.return_date && (
                  <div className="space-y-1">
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <Calendar className="w-4 h-4" /> Return Date & Time
                    </p>
                    <p className="font-medium text-gray-900">
                      {formatDate(selectedRequest.return_date)} at{" "}
                      {selectedRequest.return_time}
                    </p>
                  </div>
                )}
              </div>

              {/* Assignment Info */}
              {selectedRequest.assigned_vehicle && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h3 className="font-medium text-green-900 mb-3 flex items-center gap-2">
                    <Car className="w-5 h-5" />
                    Assignment Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-green-700">Vehicle</p>
                      <p className="font-medium text-green-900">
                        {selectedRequest.assigned_vehicle.registration_number}
                      </p>
                      <p className="text-sm text-green-700">
                        {selectedRequest.assigned_vehicle.vehicle_type_name}
                      </p>
                    </div>
                    {selectedRequest.assigned_driver && (
                      <div>
                        <p className="text-sm text-green-700">Driver</p>
                        <p className="font-medium text-green-900">
                          {selectedRequest.assigned_driver.full_name}
                        </p>
                        <p className="text-sm text-green-700">
                          {selectedRequest.assigned_driver.phone}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Approval Timeline */}
              <div className="border-t border-gray-200 pt-4">
                <h3 className="font-medium text-gray-900 mb-3">Approval Timeline</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        selectedRequest.supervisor_approval_date
                          ? "bg-green-100 text-green-600"
                          : selectedRequest.status === "rejected"
                          ? "bg-red-100 text-red-600"
                          : "bg-yellow-100 text-yellow-600"
                      }`}
                    >
                      {selectedRequest.supervisor_approval_date ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : selectedRequest.status === "rejected" ? (
                        <XCircle className="w-4 h-4" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Supervisor Approval</p>
                      <p className="text-sm text-gray-500">
                        {selectedRequest.supervisor_approval_date
                          ? `Approved on ${formatDate(
                              selectedRequest.supervisor_approval_date
                            )}`
                          : selectedRequest.status === "rejected"
                          ? "Rejected"
                          : "Pending"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        selectedRequest.transport_approval_date
                          ? "bg-green-100 text-green-600"
                          : selectedRequest.status === "pending_transport"
                          ? "bg-yellow-100 text-yellow-600"
                          : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {selectedRequest.transport_approval_date ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : selectedRequest.status === "pending_transport" ? (
                        <Clock className="w-4 h-4" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Transport Assignment</p>
                      <p className="text-sm text-gray-500">
                        {selectedRequest.transport_approval_date
                          ? `Assigned on ${formatDate(
                              selectedRequest.transport_approval_date
                            )}`
                          : selectedRequest.status === "pending_transport"
                          ? "Pending assignment"
                          : "Awaiting supervisor approval"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setSelectedRequest(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Close
              </button>
              {canCancel(selectedRequest.status) && (
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        "Are you sure you want to cancel this request?"
                      )
                    ) {
                      cancelMutation.mutate(selectedRequest.id);
                    }
                  }}
                  disabled={cancelMutation.isPending}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {cancelMutation.isPending ? "Cancelling..." : "Cancel Request"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

