import axios from "axios";
import { useAuthStore } from "../store/authStore";

const API_URL = import.meta.env.VITE_API_URL || "/api/v1";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = useAuthStore.getState().refreshToken;
        if (refreshToken) {
          const response = await axios.post(`${API_URL}/auth/refresh/`, {
            refresh: refreshToken,
          });

          const { access } = response.data;
          useAuthStore.getState().setAccessToken(access);

          originalRequest.headers.Authorization = `Bearer ${access}`;
          return api(originalRequest);
        }
      } catch {
        useAuthStore.getState().logout();
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    api.post("/auth/login/", { email, password }),

  register: (data: {
    email: string;
    password: string;
    password_confirm: string;
    first_name: string;
    last_name: string;
    department?: string;
  }) => api.post("/auth/register/", data),

  logout: (refresh: string) => api.post("/auth/logout/", { refresh }),

  getProfile: () => api.get("/auth/profile/"),

  changePassword: (old_password: string, new_password: string, new_password_confirm: string) =>
    api.post("/auth/change-password/", { old_password, new_password, new_password_confirm }),
};

// Departments API
export const departmentsApi = {
  getAll: () => api.get("/departments/"),
  create: (data: { name: string; code: string }) => api.post("/departments/", data),
  update: (id: number, data: { name?: string; code?: string; is_active?: boolean }) =>
    api.patch(`/departments/${id}/`, data),
  delete: (id: number) => api.delete(`/departments/${id}/`),
};

// Vehicles API
export const vehiclesApi = {
  getAll: (params?: Record<string, unknown>) => api.get("/vehicles/", { params }),
  getById: (id: number) => api.get(`/vehicles/${id}/`),
  getAvailable: (date?: string) => api.get("/vehicles/available/", { params: { date } }),
  create: (data: Record<string, unknown>) => api.post("/vehicles/", data),
  update: (id: number, data: Record<string, unknown>) => api.patch(`/vehicles/${id}/`, data),
  delete: (id: number) => api.delete(`/vehicles/${id}/`),
  updateMileage: (id: number, mileage: number) =>
    api.post(`/vehicles/${id}/update_mileage/`, { mileage }),
};

// Vehicle Types API
export const vehicleTypesApi = {
  getAll: () => api.get("/vehicle-types/"),
  create: (data: { name: string; description?: string; capacity?: number }) =>
    api.post("/vehicle-types/", data),
  update: (id: number, data: { name?: string; description?: string; is_active?: boolean }) =>
    api.patch(`/vehicle-types/${id}/`, data),
  delete: (id: number) => api.delete(`/vehicle-types/${id}/`),
};

// Drivers API
export const driversApi = {
  getAll: (params?: Record<string, unknown>) => api.get("/drivers/", { params }),
  getById: (id: number) => api.get(`/drivers/${id}/`),
  getAvailable: (date?: string) => api.get("/drivers/available/", { params: { date } }),
  create: (data: Record<string, unknown>) => api.post("/drivers/", data),
  update: (id: number, data: Record<string, unknown>) => api.patch(`/drivers/${id}/`, data),
  delete: (id: number) => api.delete(`/drivers/${id}/`),
};

// Transport Requests API
export const requestsApi = {
  getAll: (params?: Record<string, unknown>) => api.get("/requests/", { params }),
  getMyRequests: (params?: Record<string, unknown>) =>
    api.get("/requests/my_requests/", { params }),
  getById: (id: number) => api.get(`/requests/${id}/`),
  create: (data: Record<string, unknown>) => api.post("/requests/", data),
  update: (id: number, data: Record<string, unknown>) => api.patch(`/requests/${id}/`, data),
  submit: (id: number) => api.post(`/requests/${id}/submit/`),
  cancel: (id: number, reason?: string) => api.post(`/requests/${id}/cancel/`, { reason }),
};

// Approvals API
export const approvalsApi = {
  getPending: (params?: Record<string, unknown>) => api.get("/approvals/", { params }),
  approve: (id: number, comments?: string) => api.post(`/approvals/${id}/approve/`, { comments }),
  reject: (id: number, reason: string) => api.post(`/approvals/${id}/reject/`, { reason }),
  assign: (id: number, vehicleId: number, driverId: number) =>
    api.post(`/approvals/${id}/assign/`, { vehicle_id: vehicleId, driver_id: driverId }),
};

// Trips API
export const tripsApi = {
  getAll: (params?: Record<string, unknown>) => api.get("/trips/", { params }),
  getMyTrips: () => api.get("/trips/my_trips/"),
  getActive: () => api.get("/trips/active/"),
  getById: (id: number) => api.get(`/trips/${id}/`),
  assign: (requestId: number, vehicleId: number, driverId: number) =>
    api.post("/trips/assign/", { request_id: requestId, vehicle_id: vehicleId, driver_id: driverId }),
  start: (id: number, startMileage: number) =>
    api.post(`/trips/${id}/start/`, { start_mileage: startMileage }),
  complete: (id: number, endMileage: number, notes?: string) =>
    api.post(`/trips/${id}/complete/`, { end_mileage: endMileage, notes }),
};

// GPS API
export const gpsApi = {
  getLogs: (params?: { vehicle?: number; trip?: number }) => api.get("/gps-logs/", { params }),
  getLatest: (vehicleId: number) => api.get("/gps-logs/latest/", { params: { vehicle: vehicleId } }),
  getTrack: (params: { vehicle?: number; trip?: number }) =>
    api.get("/gps-logs/track/", { params }),
  createLog: (data: {
    vehicle: number;
    trip?: number;
    latitude: number;
    longitude: number;
    speed?: number;
    heading?: number;
    timestamp: string;
  }) => api.post("/gps-logs/", data),
};

// Fuel Logs API
export const fuelLogsApi = {
  getAll: (params?: { vehicle?: number }) => api.get("/fuel-logs/", { params }),
  create: (data: Record<string, unknown>) => api.post("/fuel-logs/", data),
};

// Maintenance API
export const maintenanceApi = {
  getAll: (params?: { vehicle?: number; status?: string }) =>
    api.get("/maintenance/", { params }),
  getUpcoming: () => api.get("/maintenance/upcoming/"),
  create: (data: Record<string, unknown>) => api.post("/maintenance/", data),
  update: (id: number, data: Record<string, unknown>) => api.patch(`/maintenance/${id}/`, data),
};

// Notifications API
export const notificationsApi = {
  getAll: () => api.get("/notifications/"),
  markAsRead: (id: number) => api.post(`/notifications/${id}/read/`),
  markAllAsRead: () => api.post("/notifications/read_all/"),
};

// Dashboard API
export const dashboardApi = {
  getStats: () => api.get("/dashboard/"),
};

// Admin APIs
export const adminApi = {
  getUsers: (params?: { role?: string; is_active?: boolean }) =>
    api.get("/users/", { params }),
  getUser: (id: number) => api.get(`/users/${id}/`),
  updateUser: (id: number, data: Record<string, unknown>) =>
    api.patch(`/users/${id}/`, data),
  activateUser: (id: number) => api.post(`/users/${id}/activate/`),
  deactivateUser: (id: number) => api.post(`/users/${id}/deactivate/`),
};

export default api;

