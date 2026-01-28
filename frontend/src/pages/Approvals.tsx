import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { approvalsApi, vehiclesApi, driversApi } from "../lib/api";
import { useIsTransportOfficer } from "../store/authStore";
import {
  CheckSquare, Clock, CheckCircle, XCircle, Search,
  Filter, Calendar, MapPin, User, Car, Eye, X, Users,
  AlertCircle, ChevronLeft, ChevronRight
} from "lucide-react";
import toast from "react-hot-toast";

interface ApprovalRequest {
  id: number;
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
    passengers_details: string;
    special_requirements: string;
    requester: {
      full_name: string;
      department_name: string;
      email: string;
    };
    vehicle_type_preference: { id: number; name: string; capacity: number } | null;
  };
  approval_type: "supervisor" | "transport";
  status: string;
  created_at: string;
}

interface Vehicle {
  id: number;
  registration_number: string;
  vehicle_type_name: string;
  capacity: number;
  status: string;
}

interface Driver {
  id: number;
  user: { full_name: string };
  phone: string;
  license_number: string;
  status: string;
}

export default function Approvals() {
  const queryClient = useQueryClient();
  const isTransportOfficer = useIsTransportOfficer();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [page, setPage] = useState(1);
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const [selectedDriver, setSelectedDriver] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["pendingApprovals", page, statusFilter],
    queryFn: async () => {
      const params: any = { page };
      if (statusFilter !== "all") {
        params.status = statusFilter;
      }
      const response = await approvalsApi.getPending(params);
      return response.data;
    },
  });

  const { data: availableVehicles = [] } = useQuery({
    queryKey: ["availableVehicles"],
    queryFn: async () => {
      const response = await vehiclesApi.getAll({ status: "available" });
      return response.data.results || response.data || [];
    },
    enabled: isTransportOfficer && showAssignModal,
  });

  const { data: availableDrivers = [] } = useQuery({
    queryKey: ["availableDrivers"],
    queryFn: async () => {
      const response = await driversApi.getAll({ status: "available" });
      return response.data.results || response.data || [];
    },
    enabled: isTransportOfficer && showAssignModal,
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => approvalsApi.approve(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pendingApprovals"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      toast.success("Request approved successfully");
      setSelectedApproval(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || "Failed to approve request");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      approvalsApi.reject(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pendingApprovals"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      toast.success("Request rejected");
      setSelectedApproval(null);
      setShowRejectModal(false);
      setRejectionReason("");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || "Failed to reject request");
    },
  });

  const assignMutation = useMutation({
    mutationFn: ({
      id,
      vehicleId,
      driverId,
    }: {
      id: number;
      vehicleId: number;
      driverId: number;
    }) => approvalsApi.assign(id, vehicleId, driverId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pendingApprovals"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      queryClient.invalidateQueries({ queryKey: ["availableVehicles"] });
      queryClient.invalidateQueries({ queryKey: ["availableDrivers"] });
      toast.success("Vehicle and driver assigned successfully");
      setSelectedApproval(null);
      setShowAssignModal(false);
      setSelectedVehicle("");
      setSelectedDriver("");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || "Failed to assign resources");
    },
  });

  const approvals = data?.results || data || [];
  const totalCount = data?.count || approvals.length;
  const pageSize = 10;
  const totalPages = Math.ceil(totalCount / pageSize);

  const filteredApprovals = approvals.filter((approval: ApprovalRequest) =>
    approval.request.request_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    approval.request.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
    approval.request.requester.full_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const handleApprove = (approval: ApprovalRequest) => {
    if (isTransportOfficer && approval.approval_type === "transport") {
      setSelectedApproval(approval);
      setShowAssignModal(true);
    } else {
      if (window.confirm("Are you sure you want to approve this request?")) {
        approveMutation.mutate(approval.id);
      }
    }
  };

  const handleReject = () => {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }
    if (selectedApproval) {
      rejectMutation.mutate({ id: selectedApproval.id, reason: rejectionReason });
    }
  };

  const handleAssign = () => {
    if (!selectedVehicle || !selectedDriver) {
      toast.error("Please select both a vehicle and driver");
      return;
    }
    if (selectedApproval) {
      assignMutation.mutate({
        id: selectedApproval.id,
        vehicleId: parseInt(selectedVehicle),
        driverId: parseInt(selectedDriver),
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pending Approvals</h1>
        <p className="text-gray-500 mt-1">
          {isTransportOfficer
            ? "Review and assign vehicles/drivers to approved requests"
            : "Review and approve transport requests from your team"}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
            <Clock className="w-6 h-6 text-yellow-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">
              {approvals.filter((a: ApprovalRequest) => a.status === "pending").length}
            </p>
            <p className="text-sm text-gray-500">Pending</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
            <CheckCircle className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">
              {approvals.filter((a: ApprovalRequest) => a.status === "approved").length}
            </p>
            <p className="text-sm text-gray-500">Approved Today</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
            <XCircle className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">
              {approvals.filter((a: ApprovalRequest) => a.status === "rejected").length}
            </p>
            <p className="text-sm text-gray-500">Rejected Today</p>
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
              placeholder="Search by request number, destination, or requester..."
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
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="all">All</option>
            </select>
          </div>
        </div>
      </div>

      {/* Approvals List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredApprovals.length === 0 ? (
        <div className="card p-12 text-center">
          <CheckSquare className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No pending approvals</h3>
          <p className="text-gray-500">
            {statusFilter === "pending"
              ? "All requests have been processed"
              : "No approvals match your filters"}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {filteredApprovals.map((approval: ApprovalRequest) => (
              <div
                key={approval.id}
                className="card p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-bold text-primary-600">
                        {approval.request.request_number}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          approval.approval_type === "supervisor"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {approval.approval_type === "supervisor"
                          ? "Supervisor Approval"
                          : "Transport Assignment"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <User className="w-4 h-4 text-gray-400" />
                        <span>{approval.request.requester.full_name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        <span>{approval.request.destination}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span>
                          {formatDate(approval.request.travel_date)} at{" "}
                          {approval.request.travel_time}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Users className="w-4 h-4 text-gray-400" />
                        <span>{approval.request.number_of_passengers} passengers</span>
                      </div>
                    </div>

                    <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                      <span className="font-medium">Purpose:</span>{" "}
                      {approval.request.purpose}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedApproval(approval)}
                      className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="View details"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                    {approval.status === "pending" && (
                      <>
                        <button
                          onClick={() => handleApprove(approval)}
                          disabled={approveMutation.isPending}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" />
                          {isTransportOfficer ? "Assign" : "Approve"}
                        </button>
                        <button
                          onClick={() => {
                            setSelectedApproval(approval);
                            setShowRejectModal(true);
                          }}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2"
                        >
                          <XCircle className="w-4 h-4" />
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {(page - 1) * pageSize + 1} to{" "}
                {Math.min(page * pageSize, totalCount)} of {totalCount} items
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

      {/* Details Modal */}
      {selectedApproval && !showRejectModal && !showAssignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Request Details</h2>
                <p className="text-primary-600 font-medium">
                  {selectedApproval.request.request_number}
                </p>
              </div>
              <button
                onClick={() => setSelectedApproval(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Requester Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Requester Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Name</p>
                    <p className="font-medium">{selectedApproval.request.requester.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Department</p>
                    <p className="font-medium">
                      {selectedApproval.request.requester.department_name}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-medium">{selectedApproval.request.requester.email}</p>
                  </div>
                </div>
              </div>

              {/* Trip Details */}
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Purpose</p>
                  <p className="font-medium text-gray-900">{selectedApproval.request.purpose}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Pickup Location</p>
                    <p className="font-medium">{selectedApproval.request.pickup_location}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Destination</p>
                    <p className="font-medium">{selectedApproval.request.destination}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Travel Date & Time</p>
                    <p className="font-medium">
                      {formatDate(selectedApproval.request.travel_date)} at{" "}
                      {selectedApproval.request.travel_time}
                    </p>
                  </div>
                  {selectedApproval.request.return_date && (
                    <div>
                      <p className="text-sm text-gray-500">Return Date & Time</p>
                      <p className="font-medium">
                        {formatDate(selectedApproval.request.return_date)} at{" "}
                        {selectedApproval.request.return_time}
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Passengers</p>
                    <p className="font-medium">{selectedApproval.request.number_of_passengers}</p>
                  </div>
                  {selectedApproval.request.vehicle_type_preference && (
                    <div>
                      <p className="text-sm text-gray-500">Preferred Vehicle</p>
                      <p className="font-medium">
                        {selectedApproval.request.vehicle_type_preference.name}
                      </p>
                    </div>
                  )}
                </div>

                {selectedApproval.request.passengers_details && (
                  <div>
                    <p className="text-sm text-gray-500">Passenger Details</p>
                    <p className="font-medium">{selectedApproval.request.passengers_details}</p>
                  </div>
                )}

                {selectedApproval.request.special_requirements && (
                  <div>
                    <p className="text-sm text-gray-500">Special Requirements</p>
                    <p className="font-medium">{selectedApproval.request.special_requirements}</p>
                  </div>
                )}
              </div>
            </div>

            {selectedApproval.status === "pending" && (
              <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => setSelectedApproval(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Close
                </button>
                <button
                  onClick={() => setShowRejectModal(true)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Reject
                </button>
                <button
                  onClick={() => handleApprove(selectedApproval)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  {isTransportOfficer ? "Assign Vehicle & Driver" : "Approve"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedApproval && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Reject Request</h2>
              <p className="text-gray-500 text-sm mt-1">
                {selectedApproval.request.request_number}
              </p>
            </div>
            <div className="p-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Rejection <span className="text-red-500">*</span>
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="Please provide a reason for rejecting this request..."
              />
            </div>
            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectionReason("");
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={rejectMutation.isPending || !rejectionReason.trim()}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {rejectMutation.isPending ? "Rejecting..." : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && selectedApproval && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Assign Vehicle & Driver</h2>
              <p className="text-gray-500 text-sm mt-1">
                {selectedApproval.request.request_number} - {selectedApproval.request.destination}
              </p>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-blue-800">
                  <AlertCircle className="w-5 h-5" />
                  <span className="font-medium">Request Requirements</span>
                </div>
                <div className="mt-2 text-sm text-blue-700 space-y-1">
                  <p>Passengers: {selectedApproval.request.number_of_passengers}</p>
                  {selectedApproval.request.vehicle_type_preference && (
                    <p>Preferred: {selectedApproval.request.vehicle_type_preference.name}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Car className="w-4 h-4 inline mr-1" />
                  Select Vehicle <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedVehicle}
                  onChange={(e) => setSelectedVehicle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">Choose a vehicle...</option>
                  {availableVehicles.map((vehicle: Vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.registration_number} - {vehicle.vehicle_type_name} (Capacity:{" "}
                      {vehicle.capacity})
                    </option>
                  ))}
                </select>
                {availableVehicles.length === 0 && (
                  <p className="text-sm text-yellow-600 mt-1">No available vehicles</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <User className="w-4 h-4 inline mr-1" />
                  Select Driver <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedDriver}
                  onChange={(e) => setSelectedDriver(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">Choose a driver...</option>
                  {availableDrivers.map((driver: Driver) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.user.full_name} - {driver.license_number}
                    </option>
                  ))}
                </select>
                {availableDrivers.length === 0 && (
                  <p className="text-sm text-yellow-600 mt-1">No available drivers</p>
                )}
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowAssignModal(false);
                  setSelectedVehicle("");
                  setSelectedDriver("");
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAssign}
                disabled={assignMutation.isPending || !selectedVehicle || !selectedDriver}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {assignMutation.isPending ? "Assigning..." : "Confirm Assignment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

