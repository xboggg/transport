export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone?: string;
  staff_id?: string;
  department?: string;
  department_name?: string;
  role: "staff" | "supervisor" | "transport_officer" | "driver" | "fleet_manager" | "admin";
  supervisor?: string;
  supervisor_name?: string;
  is_available?: boolean;
  is_active?: boolean;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
}

export interface VehicleType {
  id: string;
  name: string;
  description?: string;
  is_active: boolean;
}

export interface Vehicle {
  id: string;
  plate_number: string;
  make: string;
  model: string;
  year: number;
  vehicle_type?: string;
  vehicle_type_name?: string;
  color?: string;
  capacity: number;
  fuel_type: "petrol" | "diesel" | "electric" | "hybrid";
  current_mileage: number;
  status: "available" | "in_use" | "maintenance" | "retired";
  assigned_driver?: string;
  assigned_driver_name?: string;
  gps_device_id?: string;
  image?: string;
  notes?: string;
  is_active: boolean;
}

export interface Driver {
  id: string;
  user: User;
  license_number: string;
  license_class: string;
  license_expiry: string;
  status: "available" | "on_trip" | "off_duty" | "on_leave";
  years_of_experience?: number;
  is_active: boolean;
  is_license_expired?: boolean;
}

export interface TransportRequest {
  id: string;
  request_number: string;
  requester: string;
  requester_name: string;
  department?: string;
  department_name?: string;
  purpose: string;
  destination: string;
  pickup_location: string;
  travel_date: string;
  departure_time: string;
  return_time?: string;
  trip_type: "one_way" | "round_trip" | "multi_stop";
  passengers_count: number;
  passenger_names?: string;
  priority: "normal" | "high" | "urgent";
  requires_overnight: boolean;
  estimated_distance_km?: number;
  special_requirements?: string;
  status: string;
  current_approver?: string;
  current_approver_name?: string;
  approval_level: number;
  rejection_reason?: string;
  cancellation_reason?: string;
  submitted_at?: string;
  approved_at?: string;
  created_at: string;
}

export interface Trip {
  id: string;
  trip_number: string;
  request: TransportRequest;
  vehicle: Vehicle;
  driver: Driver;
  assigned_by_name?: string;
  status: "scheduled" | "driver_assigned" | "started" | "completed" | "cancelled";
  actual_departure?: string;
  actual_arrival?: string;
  start_mileage?: number;
  end_mileage?: number;
  total_distance?: number;
  driver_notes?: string;
  issues_reported?: string;
  assigned_at: string;
  started_at?: string;
  completed_at?: string;
}

export interface Notification {
  id: string;
  notification_type: string;
  title: string;
  message: string;
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface GPSLog {
  id: string;
  vehicle: string;
  trip?: string;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  timestamp: string;
}
