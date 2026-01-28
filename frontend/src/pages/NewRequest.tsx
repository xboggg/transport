import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { requestsApi, vehicleTypesApi, departmentsApi } from "../lib/api";
import { useAuthStore } from "../store/authStore";
import {
  FileText, Calendar, Clock, MapPin, Users, Car,
  Send, ArrowLeft, AlertCircle, CheckCircle
} from "lucide-react";
import toast from "react-hot-toast";

interface FormData {
  purpose: string;
  destination: string;
  pickup_location: string;
  travel_date: string;
  travel_time: string;
  return_date: string;
  return_time: string;
  number_of_passengers: number;
  passengers_details: string;
  vehicle_type_preference: string;
  special_requirements: string;
}

export default function NewRequest() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [formData, setFormData] = useState<FormData>({
    purpose: "",
    destination: "",
    pickup_location: "CAGD Head Office, Ministries",
    travel_date: "",
    travel_time: "08:00",
    return_date: "",
    return_time: "17:00",
    number_of_passengers: 1,
    passengers_details: "",
    vehicle_type_preference: "",
    special_requirements: "",
  });

  const [errors, setErrors] = useState<Partial<FormData>>({});

  const { data: vehicleTypes = [] } = useQuery({
    queryKey: ["vehicleTypes"],
    queryFn: async () => {
      const response = await vehicleTypesApi.getAll();
      return response.data.results || response.data || [];
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: FormData) => {
      // Transform field names to match backend
      const payload = {
        purpose: data.purpose,
        destination: data.destination,
        pickup_location: data.pickup_location,
        travel_date: data.travel_date,
        departure_time: data.travel_time,
        return_time: data.return_time || null,
        passengers_count: data.number_of_passengers,
        passenger_names: data.passengers_details,
        special_requirements: data.special_requirements,
      };
      return requestsApi.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myRequests"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      toast.success("Transport request submitted successfully!");
      navigate("/my-requests");
    },
    onError: (error: any) => {
      const message = error.response?.data?.detail || "Failed to submit request";
      toast.error(message);
    },
  });

  const validateForm = (): boolean => {
    const newErrors: Partial<FormData> = {};

    if (!formData.purpose.trim()) {
      newErrors.purpose = "Purpose is required";
    }
    if (!formData.destination.trim()) {
      newErrors.destination = "Destination is required";
    }
    if (!formData.pickup_location.trim()) {
      newErrors.pickup_location = "Pickup location is required";
    }
    if (!formData.travel_date) {
      newErrors.travel_date = "Travel date is required";
    }
    if (!formData.travel_time) {
      newErrors.travel_time = "Travel time is required";
    }
    if (formData.number_of_passengers < 1) {
      newErrors.number_of_passengers = "At least 1 passenger required" as any;
    }

    // Validate travel date is in the future
    const travelDateTime = new Date(`${formData.travel_date}T${formData.travel_time}`);
    if (travelDateTime <= new Date()) {
      newErrors.travel_date = "Travel date must be in the future";
    }

    // Validate return date is after travel date if provided
    if (formData.return_date) {
      const returnDateTime = new Date(`${formData.return_date}T${formData.return_time}`);
      if (returnDateTime <= travelDateTime) {
        newErrors.return_date = "Return date must be after travel date";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      createMutation.mutate(formData);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "number_of_passengers" ? parseInt(value) || 1 : value,
    }));
    // Clear error when field is changed
    if (errors[name as keyof FormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  // Get minimum date (tomorrow)
  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <h1 className="text-2xl font-bold text-gray-900">New Transport Request</h1>
        <p className="text-gray-500 mt-1">
          Fill out the form below to request transport services
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Requester Info */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-primary-600" />
            Requester Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name
              </label>
              <input
                type="text"
                value={user?.full_name || ""}
                disabled
                className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-700"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Department
              </label>
              <input
                type="text"
                value={user?.department_name || ""}
                disabled
                className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-700"
              />
            </div>
          </div>
        </div>

        {/* Trip Details */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary-600" />
            Trip Details
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Purpose of Trip <span className="text-red-500">*</span>
              </label>
              <textarea
                name="purpose"
                value={formData.purpose}
                onChange={handleChange}
                rows={3}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                  errors.purpose ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="Describe the purpose of this transport request..."
              />
              {errors.purpose && (
                <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {errors.purpose}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <MapPin className="w-4 h-4 inline mr-1" />
                  Pickup Location <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="pickup_location"
                  value={formData.pickup_location}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                    errors.pickup_location ? "border-red-500" : "border-gray-300"
                  }`}
                  placeholder="Enter pickup location"
                />
                {errors.pickup_location && (
                  <p className="text-sm text-red-500 mt-1">{errors.pickup_location}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <MapPin className="w-4 h-4 inline mr-1" />
                  Destination <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="destination"
                  value={formData.destination}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                    errors.destination ? "border-red-500" : "border-gray-300"
                  }`}
                  placeholder="Enter destination"
                />
                {errors.destination && (
                  <p className="text-sm text-red-500 mt-1">{errors.destination}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Schedule */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary-600" />
            Schedule
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Travel Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="travel_date"
                value={formData.travel_date}
                onChange={handleChange}
                min={getMinDate()}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                  errors.travel_date ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.travel_date && (
                <p className="text-sm text-red-500 mt-1">{errors.travel_date}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <Clock className="w-4 h-4 inline mr-1" />
                Departure Time <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                name="travel_time"
                value={formData.travel_time}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                  errors.travel_time ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.travel_time && (
                <p className="text-sm text-red-500 mt-1">{errors.travel_time}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Return Date
              </label>
              <input
                type="date"
                name="return_date"
                value={formData.return_date}
                onChange={handleChange}
                min={formData.travel_date || getMinDate()}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                  errors.return_date ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.return_date && (
                <p className="text-sm text-red-500 mt-1">{errors.return_date}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <Clock className="w-4 h-4 inline mr-1" />
                Return Time
              </label>
              <input
                type="time"
                name="return_time"
                value={formData.return_time}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>
        </div>

        {/* Passengers & Vehicle */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Car className="w-5 h-5 text-primary-600" />
            Passengers & Vehicle
          </h2>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Number of Passengers <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="number_of_passengers"
                  value={formData.number_of_passengers}
                  onChange={handleChange}
                  min="1"
                  max="50"
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                    errors.number_of_passengers ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.number_of_passengers && (
                  <p className="text-sm text-red-500 mt-1">{errors.number_of_passengers}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Preferred Vehicle Type
                </label>
                <select
                  name="vehicle_type_preference"
                  value={formData.vehicle_type_preference}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">Any available vehicle</option>
                  {vehicleTypes.map((type: any) => (
                    <option key={type.id} value={type.id}>
                      {type.name} (Capacity: {type.capacity})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Passenger Details
              </label>
              <textarea
                name="passengers_details"
                value={formData.passengers_details}
                onChange={handleChange}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="List names of other passengers (if any)..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Special Requirements
              </label>
              <textarea
                name="special_requirements"
                value={formData.special_requirements}
                onChange={handleChange}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="Any special requirements or notes..."
              />
            </div>
          </div>
        </div>

        {/* Approval Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <h3 className="font-medium text-blue-900">Approval Workflow</h3>
              <p className="text-sm text-blue-700 mt-1">
                Your request will be sent to your supervisor for approval, then to the
                Transport Officer for vehicle and driver assignment.
              </p>
            </div>
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="btn-primary flex items-center gap-2"
          >
            {createMutation.isPending ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                Submit Request
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

